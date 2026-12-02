"""Admin appointment management: list, detail, create, status, reschedule, notes, WhatsApp link."""
from __future__ import annotations

import re
import uuid
from typing import Any, Optional

from fastapi import APIRouter, Depends, Request
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload, selectinload

from ...db import get_db
from ...deps import Auth, requires
from ...models import Appointment, AppointmentNote, Customer, Pet
from ...schemas.admin import (AppointmentCreateBody, AppointmentListQuery, AppointmentRescheduleBody, AppointmentStatusBody,
                              NoteBody)
from ...schemas.booking import BookingCustomer, BookingPet, PublicBooking
from ...services import booking
from ...services.audit import audit
from ...services.notify import notify_customer_email, notify_customer_whatsapp
from ...services.settings import get_settings
from ...utils.errors import not_found
from ...utils.phone import whatsapp_link
from ...utils.serialize import jsonable
from ...utils.time import add_days, zoned_to_utc
from ...validation import parse_query

router = APIRouter()


def _customer(a: Appointment, auth: Auth) -> dict[str, Any]:
    """Full customer, or just {id, fullName} for staff without customers:read."""
    if auth.can("customers:read"):
        return a.customer.as_dict()
    return {"id": a.customer.id, "fullName": a.customer.full_name}


def _pet(a: Appointment) -> dict[str, Any]:
    return {"id": a.pet.id, "name": a.pet.name, "species": a.pet.species, "breed": a.pet.breed}


def _detail(a: Appointment, auth: Auth) -> dict[str, Any]:
    """Appointment with customer, pet, service and notes (newest first)."""
    return jsonable({
        **a.as_dict(),
        "customer": _customer(a, auth),
        "pet": _pet(a),
        "service": {"id": a.service.id, "name": a.service.name, "durationMinutes": a.service.duration_minutes},
        "notes": [{**n.as_dict(), "author": {"fullName": n.author.full_name} if n.author else None} for n in a.notes],
    })


def _mutated(a: Appointment, auth: Auth) -> dict[str, Any]:
    """Appointment with customer, pet and service (no notes), as returned after a change."""
    return jsonable({**a.as_dict(), "customer": _customer(a, auth), "pet": _pet(a), "service": a.service.as_dict()})


def _valid_uuid(value: str) -> str:
    try:
        return str(uuid.UUID(value))
    except ValueError:
        raise not_found("Appointment not found") from None


_LOAD = (
    joinedload(Appointment.customer), joinedload(Appointment.pet), joinedload(Appointment.service),
    selectinload(Appointment.notes).joinedload(AppointmentNote.author),
)


@router.get("")
def list_appointments(
    f: AppointmentListQuery = Depends(parse_query(AppointmentListQuery)),
    auth: Auth = Depends(requires("appointments:read")),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    tz = get_settings(db).timezone
    conds = []
    if f.status:
        conds.append(Appointment.status == f.status)
    if f.from_:
        conds.append(Appointment.starts_at >= zoned_to_utc(f.from_, "00:00", tz))
    if f.to:
        conds.append(Appointment.starts_at < zoned_to_utc(add_days(f.to, 1), "00:00", tz))
    if f.q:
        conds.append(or_(
            Appointment.reference.contains(f.q.upper(), autoescape=True),
            Appointment.customer.has(Customer.full_name.icontains(f.q, autoescape=True)),
            Appointment.pet.has(Pet.name.icontains(f.q, autoescape=True)),
        ))
    total = db.execute(select(func.count()).select_from(Appointment).where(*conds)).scalar_one()
    rows = db.execute(
        select(Appointment).where(*conds).order_by(Appointment.starts_at.desc())
        .offset((f.page - 1) * f.page_size).limit(f.page_size).options(*_LOAD)
    ).scalars().all()
    return {"total": total, "page": f.page, "pageSize": f.page_size, "items": [_detail(a, auth) for a in rows]}


@router.get("/{appointment_id}")
def get_appointment(appointment_id: str, auth: Auth = Depends(requires("appointments:read")), db: Session = Depends(get_db)) -> dict[str, Any]:
    a = db.execute(select(Appointment).where(Appointment.id == _valid_uuid(appointment_id)).options(*_LOAD)).unique().scalar_one_or_none()
    if a is None:
        raise not_found("Appointment not found")
    return _detail(a, auth)


@router.post("", status_code=201)
def create_appointment(
    request: Request, body: AppointmentCreateBody, auth: Auth = Depends(requires("appointments:write")), db: Session = Depends(get_db)
) -> dict[str, Any]:
    customer = db.execute(select(Customer).where(Customer.id == body.customer_id, Customer.deleted_at.is_(None))).scalar_one_or_none()
    pet = db.execute(
        select(Pet).where(Pet.id == body.pet_id, Pet.customer_id == body.customer_id, Pet.deleted_at.is_(None))
    ).scalar_one_or_none()
    if customer is None or pet is None:
        raise not_found("Customer or pet not found")
    created = booking.create_public_booking(db, PublicBooking(
        customer=BookingCustomer(full_name=customer.full_name, phone=customer.phone),
        pet=BookingPet(name=pet.name, species=pet.species),
        service_id=body.service_id, starts_at=body.starts_at, notes=body.notes,
    ))
    # With clinic-wide auto-confirm the booking is already CONFIRMED (CONFIRMED -> CONFIRMED is not a valid transition).
    a = booking.set_status(db, created.id, "CONFIRMED") if body.auto_confirm and created.status != "CONFIRMED" else created
    audit(request, "appointment.created", "Appointment", a.id, {"reference": a.reference, "source": "ADMIN"}, auth=auth)
    return _mutated(a, auth)


@router.patch("/{appointment_id}/status")
def change_status(
    request: Request, appointment_id: str, body: AppointmentStatusBody,
    auth: Auth = Depends(requires("appointments:write")), db: Session = Depends(get_db),
) -> dict[str, Any]:
    appointment_id = _valid_uuid(appointment_id)
    before = db.get(Appointment, appointment_id)
    previous: Optional[str] = before.status if before else None  # captured before set_status mutates the same row object
    a = booking.set_status(db, appointment_id, body.status)
    if body.note:
        db.add(AppointmentNote(appointment_id=a.id, author_id=auth.user_id, body=body.note))
        db.commit()
    audit(request, "appointment.status_changed", "Appointment", a.id, {"from": previous, "to": a.status}, auth=auth)
    if a.status in ("CONFIRMED", "CANCELLED", "REJECTED"):
        settings = get_settings(db)
        msg = booking.render_whatsapp_message(db, "booking_confirmed" if a.status == "CONFIRMED" else "booking_cancelled", a)
        if msg:
            notify_customer_whatsapp(db, a.customer.phone, msg, "APPOINTMENT_STATUS", a.id)
        notify_customer_email(
            db, a.customer.email, f"Booking {a.reference}: {a.status.lower()}",
            f"Hello {a.customer.full_name}, your booking {a.reference} is now {a.status.lower()}.\n{settings.clinic_name}",
            "APPOINTMENT_STATUS", a.id,
        )
    return _mutated(a, auth)


@router.patch("/{appointment_id}/reschedule")
def reschedule(
    request: Request, appointment_id: str, body: AppointmentRescheduleBody,
    auth: Auth = Depends(requires("appointments:write")), db: Session = Depends(get_db),
) -> dict[str, Any]:
    a = booking.reschedule(db, _valid_uuid(appointment_id), body.starts_at)
    audit(request, "appointment.rescheduled", "Appointment", a.id, {"startsAt": a.starts_at}, auth=auth)
    return _mutated(a, auth)


@router.post("/{appointment_id}/notes", status_code=201)
def add_note(
    request: Request, appointment_id: str, body: NoteBody,
    auth: Auth = Depends(requires("appointments:write")), db: Session = Depends(get_db),
) -> dict[str, Any]:
    appointment_id = _valid_uuid(appointment_id)
    if db.get(Appointment, appointment_id) is None:
        raise not_found("Appointment not found")
    note = AppointmentNote(appointment_id=appointment_id, author_id=auth.user_id, body=body.body)
    db.add(note)
    db.commit()
    audit(request, "appointment.note_added", "Appointment", appointment_id, auth=auth)
    return note.as_dict()


@router.get("/{appointment_id}/whatsapp-link")
def whatsapp_click_to_chat(
    request: Request, appointment_id: str,
    auth: Auth = Depends(requires("appointments:read", "whatsapp:manage")), db: Session = Depends(get_db),
) -> dict[str, str]:
    """Click-to-Chat link with the saved template pre-filled; works with no API credentials."""
    a = db.get(Appointment, _valid_uuid(appointment_id))
    if a is None:
        raise not_found("Appointment not found")
    key = re.sub(r"[^a-z_]", "", request.query_params.get("template", "booking_confirmed"))
    text = booking.render_whatsapp_message(db, key, a) or ""
    return {"link": whatsapp_link(a.customer.phone, text or None), "text": text}
