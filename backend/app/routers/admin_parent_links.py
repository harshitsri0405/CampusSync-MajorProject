from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from .. import models
from ..database import get_db
from .admin_common import log_activity, require_admin

router = APIRouter(prefix="/api/admin/parent-links", tags=["admin-parent-links"])

PL, PP, SP = models.ParentWardLink, models.ParentProfile, models.StudentProfile


@router.get("")
def list_links(status: str = Query("pending", pattern="^(pending|approved|rejected|all)$"),
               admin=Depends(require_admin), db: Session = Depends(get_db)):
    q = db.query(PL, PP, SP).join(PP, PP.id == PL.parent_profile_id).join(SP, SP.id == PL.student_profile_id)
    if status != "all":
        q = q.filter(PL.status == status)
    rows = q.order_by(PL.created_at.desc()).limit(200).all()
    return {"items": [{
        "id": str(l.id), "status": l.status, "requested_on": l.created_at.isoformat() if l.created_at else None,
        "parent_name": p.parent_name, "ward_name": s.name, "college_id": s.college_id,
        "course": s.course, "semester": s.semester,
        # details already on the student record, so the admin can check the parent's identity
        "father_name": s.father_name, "mother_name": s.mother_name, "parent_contact": s.parent_contact,
    } for l, p, s in rows]}


def _decide(link_id: str, new_status: str, admin, db: Session):
    import uuid
    try:
        key = uuid.UUID(link_id)
    except ValueError:
        raise HTTPException(status_code=404, detail="Request not found.")
    link = db.query(PL).filter(PL.id == key).first()
    if not link:
        raise HTTPException(status_code=404, detail="Request not found.")
    link.status = new_status
    link.reviewed_by = admin.username
    link.reviewed_at = datetime.utcnow()
    db.commit()
    log_activity(db, admin, f"Parent link {new_status}", str(link.id))
    return {"message": f"Request {new_status}."}


@router.post("/{link_id}/approve")
def approve(link_id: str, admin=Depends(require_admin), db: Session = Depends(get_db)):
    return _decide(link_id, "approved", admin, db)


@router.post("/{link_id}/reject")
def reject(link_id: str, admin=Depends(require_admin), db: Session = Depends(get_db)):
    return _decide(link_id, "rejected", admin, db)