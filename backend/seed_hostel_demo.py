from app.database import SessionLocal
from app import models

HOSTELS = [
    ("Sample Boys Hostel A", "Boys", 3, "DEMO data"),
    ("Sample Girls Hostel B", "Girls", 2, "DEMO data"),
]
TYPES = [("Single", 1), ("Double", 2), ("Triple", 3)]


def main():
    db = SessionLocal()
    try:
        for name, htype, floors, info in HOSTELS:
            h = db.query(models.WardenHostel).filter(models.WardenHostel.name == name).first()
            if not h:
                h = models.WardenHostel(name=name, hostel_type=htype, address="Sample campus address",
                                        floors=floors, info=info, contact_phone="")
                db.add(h)
                db.flush()
            for floor in range(1, floors + 1):
                for i in range(1, 5):
                    no = f"{floor}0{i}"
                    exists = db.query(models.WardenRoom).filter(
                        models.WardenRoom.hostel_id == h.id, models.WardenRoom.room_no == no).first()
                    if exists:
                        continue
                    rtype, cap = TYPES[(i - 1) % 3]
                    db.add(models.WardenRoom(hostel_id=h.id, room_no=no, floor=floor, room_type=rtype,
                                             capacity=cap, is_active=(i != 4), notes="Sample room"))
        db.commit()
        print("Sample hostel data added.")
    finally:
        db.close()


if __name__ == "__main__":
    main()