"""Idempotent seed. Creates only structural data (roles, permissions, hours, default settings,
service list, message templates). NO testimonials, NO fake reviews, NO invented phone number.
Optional fictional demo customers are created only when SEED_DEMO_DATA=true and are clearly labelled.

Usage:  python -m app.scripts.seed
"""
from __future__ import annotations

import os
import sys
from decimal import Decimal

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..db import new_session
from ..models import (BlogCategory, ClinicLocation, ClinicSettings, Customer, OpeningHours, Permission, Pet, Role,
                      RolePermission, Service, User, UserRole, WhatsAppTemplate)
from ..permissions import PERMISSIONS, ROLE_NAMES, ROLE_PERMISSIONS
from ..schemas.auth import password_problems
from ..services.auth import hash_password

SERVICES = [
    {"name": "Consultations", "slug": "consultations", "description": "A check-up and discussion about your pet's health, behaviour or any concerns you have.", "duration_minutes": 30},
    {"name": "Vaccinations", "slug": "vaccinations", "description": "Vaccination visits for dogs and cats. Ask the clinic which schedule suits your pet.", "duration_minutes": 30},
    {"name": "Surgery", "slug": "surgery", "description": "Surgical consultations and procedures. Please book a consultation first so the vet can advise.", "duration_minutes": 60},
    {"name": "Grooming", "slug": "grooming", "description": "Bathing and basic grooming care.", "duration_minutes": 60},
    {"name": "Diagnostics", "slug": "diagnostics", "description": "Diagnostic consultations. The clinic will tell you which tests are available for your pet's situation.", "duration_minutes": 30},
    {"name": "Home Visits", "slug": "home-visits", "description": "Home visit requests. Availability depends on your area; the clinic will confirm.", "duration_minutes": 60},
]
TEMPLATES = [
    {"key": "booking_confirmed", "title": "Booking confirmed", "body": "Hello {{customerName}}, your appointment for {{petName}} ({{service}}) on {{date}} at {{time}} is confirmed. Reference: {{reference}}. — {{clinicName}}"},
    {"key": "booking_cancelled", "title": "Booking cancelled", "body": "Hello {{customerName}}, your appointment {{reference}} for {{petName}} on {{date}} at {{time}} has been cancelled. Please contact us to rebook. — {{clinicName}}"},
    {"key": "reminder", "title": "Appointment reminder", "body": "Reminder: {{petName}} has an appointment ({{service}}) on {{date}} at {{time}}. Reference: {{reference}}. — {{clinicName}}"},
    {"key": "follow_up", "title": "Follow-up", "body": "Hello {{customerName}}, we hope {{petName}} is doing well after the visit. Let us know if you have any questions. — {{clinicName}}"},
]
CATEGORIES = [{"name": "Pet Care Tips", "slug": "pet-care-tips"}, {"name": "Clinic News", "slug": "clinic-news"}]


def seed_access(db: Session) -> None:
    perms: dict[str, Permission] = {}
    for key in PERMISSIONS:
        p = db.execute(select(Permission).where(Permission.key == key)).scalar_one_or_none()
        if p is None:
            p = Permission(key=key)
            db.add(p)
        perms[key] = p
    db.flush()
    for name in ROLE_NAMES:
        role = db.execute(select(Role).where(Role.name == name)).scalar_one_or_none()
        if role is None:
            role = Role(name=name)
            db.add(role)
            db.flush()
        db.execute(delete(RolePermission).where(RolePermission.role_id == role.id))
        for key in ROLE_PERMISSIONS[name]:
            db.add(RolePermission(role_id=role.id, permission_id=perms[key].id))
        db.flush()


def seed_clinic(db: Session) -> None:
    if db.execute(select(ClinicSettings).where(ClinicSettings.singleton.is_(True))).scalar_one_or_none() is None:
        db.add(ClinicSettings(singleton=True, email="petlifecare23@gmail.com"))
    # Approximate map centre only — admin must verify/adjust the pin. is_verified stays false.
    if db.execute(select(ClinicLocation).where(ClinicLocation.singleton.is_(True))).scalar_one_or_none() is None:
        db.add(ClinicLocation(singleton=True, latitude=Decimal("31.4004"), longitude=Decimal("74.2146"), is_verified=False))
    for d in range(7):
        if db.execute(select(OpeningHours).where(OpeningHours.day_of_week == d)).scalar_one_or_none() is None:
            db.add(OpeningHours(day_of_week=d, opens_at="14:00", closes_at="22:00", is_closed=False))
    for i, s in enumerate(SERVICES):
        if db.execute(select(Service).where(Service.slug == s["slug"])).scalar_one_or_none() is None:
            db.add(Service(**s, sort_order=i))
    for t in TEMPLATES:
        if db.execute(select(WhatsAppTemplate).where(WhatsAppTemplate.key == t["key"])).scalar_one_or_none() is None:
            db.add(WhatsAppTemplate(**t))
    for c in CATEGORIES:
        if db.execute(select(BlogCategory).where(BlogCategory.slug == c["slug"])).scalar_one_or_none() is None:
            db.add(BlogCategory(**c))
    db.flush()


def seed_admin(db: Session) -> None:
    email, pw = os.environ.get("SEED_ADMIN_EMAIL"), os.environ.get("SEED_ADMIN_PASSWORD")
    if not (email and pw):
        print("No SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD set: no admin user created. Run `python -m app.scripts.create_admin`.")
        return
    problems = password_problems(pw)
    if problems:
        raise RuntimeError("SEED_ADMIN_PASSWORD is too weak: " + ", ".join(problems))
    email = email.lower()
    if db.execute(select(User).where(User.email == email)).scalar_one_or_none() is None:
        role = db.execute(select(Role).where(Role.name == "SUPER_ADMIN")).scalar_one()
        user = User(email=email, full_name="Clinic Administrator", password_hash=hash_password(pw))
        user.roles.append(UserRole(role_id=role.id))
        db.add(user)
        print(f"Created super admin {email}")


def seed_demo(db: Session) -> None:
    for i in range(1, 4):
        phone = f"92300000000{i}"
        c = db.execute(select(Customer).where(Customer.phone == phone)).scalar_one_or_none()
        if c is None:
            c = Customer(full_name=f"FICTIONAL TEST OWNER {i}", phone=phone, notes="Fictional demo record. Delete before going live.")
            db.add(c)
            db.flush()
        if db.execute(select(Pet).where(Pet.customer_id == c.id)).scalars().first() is None:
            db.add(Pet(customer_id=c.id, name=f"Test Pet {i}", species="DOG" if i % 2 else "CAT", care_notes="Fictional demo data."))
    print("Fictional demo customers created (SEED_DEMO_DATA=true).")


def main() -> int:
    db = new_session()
    try:
        seed_access(db)
        seed_clinic(db)
        seed_admin(db)
        if os.environ.get("SEED_DEMO_DATA") == "true":
            seed_demo(db)
        db.commit()
        return 0
    except Exception as exc:  # noqa: BLE001
        db.rollback()
        print(exc, file=sys.stderr)
        return 1
    finally:
        db.close()


if __name__ == "__main__":
    sys.exit(main())
