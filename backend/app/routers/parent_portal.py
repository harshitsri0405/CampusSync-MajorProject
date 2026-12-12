import math
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import and_, func, or_
from sqlalchemy.orm import Session

from app import models
from app.database import get_db
from app.routers.auth import get_current_user

router = APIRouter(prefix="/api/parent", tags=["parent"])

REQUIRED = 75.0
AR, SP, PL = models.AttendanceRecord, models.StudentProfile, models.ParentWardLink


def _pct(present: int, total: int) -> float:
    return round(present * 100 / total, 1) if total else 0.0


def require_parent(user=Depends(get_current_user), db: Session = Depends(get_db)):
    if user.role != models.RoleEnum.parent:
        raise HTTPException(status_code=403, detail="This section is for parents only.")
    prof = db.query(models.ParentProfile).filter(models.ParentProfile.user_id == user.id).first()
    if not prof:
        raise HTTPException(status_code=403, detail="Parent profile not found.")
    return prof


def _link(db: Session, parent):
    return db.query(PL).filter(PL.parent_profile_id == parent.id).order_by(PL.created_at.desc()).first()


def _ward(db: Session, parent):
    """Returns the ward only when the college has approved the link."""
    link = _link(db, parent)
    if not link:
        raise HTTPException(status_code=403, detail="No ward is linked to this account.")
    if link.status == "pending":
        raise HTTPException(status_code=403, detail="Your request is awaiting approval from the college administration.")
    if link.status != "approved":
        raise HTTPException(status_code=403, detail="Your request was not approved. Please contact the college administration.")
    student = db.query(SP).filter(SP.id == link.student_profile_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Ward not found.")
    return student


def _att_counts(db: Session, sid, start=None, end=None):
    q = db.query(AR.subject, AR.status, func.count(AR.id)).filter(AR.student_profile_id == sid)
    if start:
        q = q.filter(AR.date >= start)
    if end:
        q = q.filter(AR.date <= end)
    per = defaultdict(lambda: {"present": 0, "total": 0})
    for subject, status, n in q.group_by(AR.subject, AR.status).all():
        per[subject]["total"] += n
        if status == "present":
            per[subject]["present"] += n
    total = sum(v["total"] for v in per.values())
    present = sum(v["present"] for v in per.values())
    return per, total, present


def _fees(db: Session, s):
    FI, FP = models.FeeItem, models.FeePayment
    if not (s.course and s.semester):
        return [], {"total": 0, "paid": 0, "due": 0, "overdue": 0}
    items = db.query(FI).filter(FI.course == s.course, FI.semester == s.semester).order_by(FI.due_date).all()
    paid_map = dict(
        db.query(FP.fee_item_id, func.coalesce(func.sum(FP.amount), 0))
        .filter(FP.student_profile_id == s.id)
        .group_by(FP.fee_item_id)
        .all()
    )
    today = date.today()
    out, total, paid_all, overdue = [], 0, 0, 0
    for i in items:
        paid = int(paid_map.get(i.id, 0))
        due = max(i.amount - paid, 0)
        if due == 0:
            status = "paid"
        elif i.due_date < today:
            status = "overdue"
            overdue += due
        elif paid > 0:
            status = "partial"
        else:
            status = "pending"
        total += i.amount
        paid_all += min(paid, i.amount)
        out.append({"name": i.name, "amount": i.amount, "paid": paid, "due": due,
                    "due_date": i.due_date.isoformat(), "status": status})
    return out, {"total": total, "paid": paid_all, "due": max(total - paid_all, 0), "overdue": overdue}


def _notices(db: Session, s, limit: int = 40):
    N = models.Notice
    dept = (s.department or "").strip().lower()
    return (
        db.query(N)
        .filter(or_(N.category.in_(("college", "event")),
                    and_(N.category == "department", func.lower(N.department) == dept)))
        .order_by(N.posted_on.desc(), N.created_at.desc())
        .limit(limit)
        .all()
    )


def _notice_out(n):
    return {"id": str(n.id), "category": n.category, "title": n.title, "body": n.body,
            "posted_by": n.posted_by, "posted_on": n.posted_on.isoformat(), "is_important": n.is_important,
            "event_date": n.event_date.isoformat() if n.event_date else None,
            "event_time": n.event_time.strftime("%H:%M") if n.event_time else None, "venue": n.venue}


@router.get("/ward")
def ward_status(parent=Depends(require_parent), db: Session = Depends(get_db)):
    link = _link(db, parent)
    if not link:
        return {"status": "none"}
    s = db.query(SP).filter(SP.id == link.student_profile_id).first()
    if link.status != "approved" or not s:
        return {"status": link.status, "college_id": s.college_id if s else None}
    return {"status": "approved", "ward": {
        "name": s.name, "college_id": s.college_id, "course": s.course, "department": s.department,
        "semester": s.semester, "admission_year": s.admission_year}}


@router.get("/overview")
def overview(parent=Depends(require_parent), db: Session = Depends(get_db)):
    s = _ward(db, parent)
    _, total, present = _att_counts(db, s.id)
    _, fee_sum = _fees(db, s)
    pct = _pct(present, total)
    return {
        "ward": {"name": s.name, "college_id": s.college_id, "course": s.course, "semester": s.semester},
        "attendance": {"percentage": pct, "total": total, "present": present,
                       "at_risk": total > 0 and pct < REQUIRED, "required": REQUIRED},
        "fees": fee_sum,
        "notices": [_notice_out(n) for n in _notices(db, s, 3)],
    }


@router.get("/attendance")
def attendance(parent=Depends(require_parent), db: Session = Depends(get_db)):
    s = _ward(db, parent)
    per, total, present = _att_counts(db, s.id)
    pct = _pct(present, total)
    subjects = [{"subject": k, "present": v["present"], "total": v["total"],
                 "percentage": _pct(v["present"], v["total"]),
                 "status": "ok" if _pct(v["present"], v["total"]) >= REQUIRED else "low"}
                for k, v in sorted(per.items())]
    recent = db.query(AR).filter(AR.student_profile_id == s.id).order_by(AR.date.desc(), AR.subject).limit(30).all()
    return {"total": total, "present": present, "absent": total - present, "percentage": pct,
            "required": REQUIRED, "at_risk": total > 0 and pct < REQUIRED, "subjects": subjects,
            "recent": [{"date": r.date.isoformat(), "subject": r.subject, "status": r.status} for r in recent]}


@router.get("/results")
def results(parent=Depends(require_parent), db: Session = Depends(get_db)):
    s = _ward(db, parent)
    RR = models.ResultRecord
    rows = (db.query(RR).filter(RR.student_profile_id == s.id, RR.published.is_(True))
            .order_by(RR.semester, RR.subject).all())
    sems = defaultdict(list)
    for r in rows:
        total = None
        if r.external_marks is not None:
            total = round((r.internal_marks or 0) + r.external_marks, 1)
        sems[r.semester].append({"subject": r.subject, "credits": r.credits, "internal": r.internal_marks,
                                 "external": r.external_marks, "total": total})
    out = []
    for sem in sorted(sems):
        done = [x for x in sems[sem] if x["total"] is not None]
        pct = round(sum(x["total"] for x in done) / len(done), 1) if done else None
        out.append({"semester": sem, "percentage": pct, "subjects": sems[sem]})
    return {"semesters": out}


@router.get("/fees")
def fees(parent=Depends(require_parent), db: Session = Depends(get_db)):
    s = _ward(db, parent)
    items, summary = _fees(db, s)
    FP, FI = models.FeePayment, models.FeeItem
    pays = (db.query(FP, FI.name).join(FI, FI.id == FP.fee_item_id)
            .filter(FP.student_profile_id == s.id).order_by(FP.paid_on.desc()).limit(20).all())
    return {"summary": summary, "items": items,
            "payments": [{"receipt_no": p.receipt_no, "fee_name": name, "amount": p.amount,
                          "paid_on": p.paid_on.isoformat(), "mode": p.mode} for p, name in pays]}


@router.get("/notices")
def notices(parent=Depends(require_parent), db: Session = Depends(get_db)):
    s = _ward(db, parent)
    return {"items": [_notice_out(n) for n in _notices(db, s)]}


@router.get("/digest")
def weekly_digest(parent=Depends(require_parent), db: Session = Depends(get_db)):
    """Rule-based weekly summary written in plain English from the ward's real records."""
    s = _ward(db, parent)
    today = date.today()
    now = datetime.now(timezone.utc)
    week_ago = now - timedelta(days=7)
    first = ((s.name or "Your ward").split() or ["Your ward"])[0]
    sections, alerts, watches = [], 0, 0

    def add(key, title, status, points):
        nonlocal alerts, watches
        alerts += status == "alert"
        watches += status == "watch"
        sections.append({"key": key, "title": title, "status": status, "points": points})

    # ---- Attendance ----
    _, t_total, t_pres = _att_counts(db, s.id, today - timedelta(days=6), today)
    _, p_total, p_pres = _att_counts(db, s.id, today - timedelta(days=13), today - timedelta(days=7))
    per_all, a_total, a_pres = _att_counts(db, s.id)
    pts, status = [], "good"
    if t_total == 0:
        pts.append("No attendance was recorded this week.")
    else:
        pts.append(f"{first} attended {t_pres} of {t_total} classes this week ({_pct(t_pres, t_total)}%).")
        if p_total:
            diff = round(_pct(t_pres, t_total) - _pct(p_pres, p_total), 1)
            if diff >= 3:
                pts.append(f"That is up {diff} points from last week.")
            elif diff <= -3:
                pts.append(f"That is down {abs(diff)} points from last week.")
                status = "watch"
            else:
                pts.append("This is about the same as last week.")
    if a_total:
        overall = _pct(a_pres, a_total)
        pts.append(f"Overall attendance is {overall}% (required: {REQUIRED:.0f}%).")
        if overall < REQUIRED:
            need = max(math.ceil((REQUIRED * a_total - 100 * a_pres) / (100 - REQUIRED)), 1)
            pts.append(f"{first} needs to attend the next {need} classes in a row to reach {REQUIRED:.0f}%.")
            status = "alert"
        low = sorted(k for k, v in per_all.items() if v["total"] and _pct(v["present"], v["total"]) < REQUIRED)
        if low:
            pts.append("Subjects below the requirement: " + ", ".join(low) + ".")
            status = status if status == "alert" else "watch"
    add("attendance", "Attendance", status, pts)

    # ---- Assignments and exams ----
    if s.course and s.semester:
        A, S = models.Assignment, models.AssignmentSubmission
        assigns = db.query(A).filter(A.course == s.course, A.semester == s.semester).all()
        subs = {x.assignment_id: x for x in db.query(S).filter(S.student_profile_id == s.id).all()}
        overdue = [a for a in assigns if a.id not in subs and now - timedelta(days=30) <= a.due_at < now]
        upcoming = [a for a in assigns if a.id not in subs and now <= a.due_at <= now + timedelta(days=7)]
        done_week = [x for x in subs.values() if x.submitted_at and x.submitted_at >= week_ago]
        graded_week = [x for x in subs.values() if x.graded_at and x.graded_at >= week_ago]
        pts, status = [], "good"
        pts.append(f"{len(done_week)} assignment(s) submitted this week." if done_week else "No assignment was submitted this week.")
        if graded_week:
            pts.append(f"{len(graded_week)} assignment(s) were graded this week.")
        if overdue:
            pts.append(f"{len(overdue)} assignment(s) are overdue (last 30 days): " + ", ".join(sorted({a.subject for a in overdue})) + ".")
            status = "alert"
        if upcoming:
            pts.append(f"{len(upcoming)} assignment(s) are due in the next 7 days.")
            status = status if status == "alert" else "watch"
        if not assigns:
            pts = ["No assignments have been given to this class yet."]
        add("assignments", "Assignments", status, pts)

        E = models.ExamScheduleEntry
        exams = (db.query(E).filter(E.course == s.course, E.semester == s.semester,
                                    E.exam_date >= today, E.exam_date <= today + timedelta(days=14))
                 .order_by(E.exam_date).all())
        if exams:
            add("exams", "Upcoming exams", "watch",
                [f"{e.subject} ({e.exam_type}) on {e.exam_date.strftime('%d %b %Y')}" for e in exams[:5]])
        else:
            add("exams", "Upcoming exams", "good", ["No exams are scheduled in the next 14 days."])

    # ---- Fees ----
    items, fsum = _fees(db, s)
    pts, status = [], "good"
    if not items:
        pts.append("No fee record is available yet.")
    elif fsum["due"] == 0:
        pts.append("All fees are paid. Nothing is due.")
    else:
        pts.append(f"Total fee due: Rs. {fsum['due']:,}.")
        soon = [i for i in items if i["due"] and i["status"] != "overdue"
                and date.fromisoformat(i["due_date"]) <= today + timedelta(days=7)]
        if fsum["overdue"]:
            pts.append(f"Rs. {fsum['overdue']:,} is overdue.")
            status = "alert"
        if soon:
            pts.append(f"{len(soon)} payment(s) fall due in the next 7 days.")
            status = status if status == "alert" else "watch"
    add("fees", "Fees", status, pts)

    # ---- Notices ----
    recent = [n for n in _notices(db, s) if n.is_important and n.posted_on >= today - timedelta(days=7)]
    add("notices", "Important notices", "watch" if recent else "good",
        [n.title for n in recent[:5]] if recent else ["No important notices this week."])

    if alerts:
        headline = f"{first} needs attention in {alerts} area(s) this week."
        overall_status = "alert"
    elif watches:
        headline = f"A few things to keep an eye on for {first}."
        overall_status = "watch"
    else:
        headline = f"A steady week for {first}. Everything looks on track."
        overall_status = "good"

    return {"ward_name": s.name, "from": (today - timedelta(days=6)).isoformat(), "to": today.isoformat(),
            "headline": headline, "overall_status": overall_status, "sections": sections,
            "note": "This digest is generated automatically from your ward's attendance, assignment, exam and fee records."}