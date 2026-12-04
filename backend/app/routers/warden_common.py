from fastapi import Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models
from ..database import get_db
from .auth import get_current_user
from .faculty_common import require_faculty

from datetime import datetime, timezone
DEMO_OPEN_GATE = True   # DEMO ONLY: any faculty can open Hostel with any ID/password. Set to False after the demo.
def require_warden(faculty=Depends(require_faculty), db: Session = Depends(get_db)):
    if DEMO_OPEN_GATE:
        return faculty
    acc = db.query(models.WardenAccount).filter(
        models.WardenAccount.faculty_profile_id == faculty.id,
        models.WardenAccount.is_active.is_(True),
    ).first()
    if not acc:
        raise HTTPException(status_code=403, detail="Hostel access is limited to wardens.")
    ses = db.query(models.WardenSession).filter(
        models.WardenSession.faculty_profile_id == faculty.id
    ).first()
    if not ses or ses.expires_at <= datetime.now(timezone.utc):
        raise HTTPException(status_code=403, detail="Warden verification required.")
    return faculty


def require_admin_user(user: models.User = Depends(get_current_user)):
    if user.role != models.RoleEnum.admin:
        raise HTTPException(status_code=403, detail="Only administrators can do this.")
    return user