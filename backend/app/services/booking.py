"""Booking engine: slot lookup, atomic creation, status changes, rescheduling."""
from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any, Optional

from sqlalchemy import func, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..domain.slots import DayHours, Interval, SlotInput, generate_slots, is_slot_available
from ..domain.template import render_template
from ..domain.transitions import ACTIVE_STATUSES, can_transition
from ..models import Appointment, Customer, Holiday, OpeningHours, Pet, Service, WhatsAppTemplate
from ..schemas.booking import PublicBooking
from ..utils.crypto import generate_reference
from ..utils.errors import AppError, bad_request, conflict, not_found
from ..utils.time import (add_days, day_of_week, format_local, iso, local_date_string, midnight_utc, utcnow, zoned_to_utc)
from .notify import notify_customer_email, notify_staff
from .settings import get_settings

BOOKING_LOCK_KEY = 727001


def slot_taken() -> AppError:
    return conflict("Sorry, that time was just taken. Please choose another slot.", "SLOT_TAKEN")


def slot_input_for(db: Session, service_id: str, date: str, exclude_appointment_id: Optional[str] = None) -> tuple[SlotInput, Service]:
    """Builds the slot-engine input from DB state for one local date."""
    settings = get_settings(db)
    service = db.execute(
        select(Service).where(Service.id == service_id, Service.is_active.is_(True), Service.deleted_at.is_(None))
    ).scalar_one_or_none()
    if service is None:
        raise not_found("Service not available")
    tz = settings.timezone
    day_start, day_end = zoned_to_utc(date, "00:00", tz), zoned_to_utc(add_days(date, 1), "00:00", tz)
    hours = db.execute(select(OpeningHours).where(OpeningHours.day_of_week == day_of_week(date))).scalar_one_or_none()
    holiday = db.execute(select(Holiday).where(Holiday.date == midnight_utc(date).date())).scalar_one_or_none()
    q = select(Appointment.starts_at, Appointment.ends_at).where(
        Appointment.status.in_(ACTIVE_STATUSES), Appointment.starts_at >= day_start, Appointment.starts_at < day_end
    )
    if exclude_appointment_id:
        q = q.where(Appointment.id != exclude_appointment_id)
    busy = [Interval(s, e) for s, e in db.execute(q).all()]
    day_hours = (
        DayHours(hours.opens_at, hours.closes_at, hours.is_closed, hours.break_start, hours.break_end) if hours else None
    )
    return (
        SlotInput(
            date=date, hours=day_hours, is_holiday=holiday is not None, duration_minutes=service.duration_minutes,
            interval_minutes=settings.slot_interval_minutes, timezone=tz, now=utcnow(),
            min_notice_minutes=settings.min_notice_minutes, max_advance_days=settings.max_advance_days, busy=busy,
            daily_booking_limit=settings.daily_booking_limit,
        ),
        service,
    )


def available_slots(db: Session, service_id: str, date: str) -> list[dict[str, str]]:
    si, _ = slot_input_for(db, service_id, date)
    return generate_slots(si)


def is_exclusion_violation(exc: BaseException) -> bool:
    orig = getattr(exc, "orig", exc)
    if getattr(orig, "sqlstate", None) == "23P01":
        return True
    msg = str(exc)
    return "Appointment_no_overlap_excl" in msg or "23P01" in msg or "exclusion constraint" in msg.lower()


def _local_date(starts_at: datetime, tz: str) -> str:
    return local_date_string(starts_at, tz)


def create_public_booking(db: Session, data: PublicBooking) -> Appointment:
    """Creates a booking atomically. Three layers stop double-booking:
    1) slot re-validation inside the transaction, 2) pg_advisory_xact_lock serialising bookings,
    3) the database EXCLUDE constraint (final guarantee, mapped to SLOT_TAKEN)."""
    starts_at = data.starts_at
    settings = get_settings(db)
    try:
        db.execute(text("SELECT pg_advisory_xact_lock(:k)"), {"k": BOOKING_LOCK_KEY})
        si, service = slot_input_for(db, data.service_id, _local_date(starts_at, settings.timezone))
        if not is_slot_available(si, starts_at):
            raise slot_taken()
        c = data.customer
        customer = db.execute(select(Customer).where(Customer.phone == c.phone)).scalar_one_or_none()
        if customer is None:
            customer = Customer(full_name=c.full_name, phone=c.phone, email=c.email, address=c.address)
            db.add(customer)
        else:
            customer.full_name = c.full_name
            if c.email:
                customer.email = c.email
            if c.address:
                customer.address = c.address
        db.flush()
        # Re-use an existing pet with the same name for this customer (case-insensitive) instead of duplicating.
        p = data.pet
        pet = db.execute(
            select(Pet).where(Pet.customer_id == customer.id, Pet.deleted_at.is_(None),
                              func.lower(Pet.name) == p.name.lower(), Pet.species == p.species)
        ).scalars().first()
        if pet is None:
            pet = Pet(customer_id=customer.id, name=p.name, species=p.species, breed=p.breed,
                      estimated_age_months=p.estimated_age_months)
            db.add(pet)
            db.flush()
        status = "CONFIRMED" if settings.auto_confirm else "PENDING"
        appt = Appointment(
            reference=generate_reference(), customer_id=customer.id, pet_id=pet.id, service_id=service.id,
            starts_at=starts_at, ends_at=starts_at + timedelta(minutes=service.duration_minutes), status=status,
            customer_notes=data.notes, confirmed_at=utcnow() if status == "CONFIRMED" else None,
        )
        db.add(appt)
        db.commit()
    except AppError:
        db.rollback()
        raise
    except IntegrityError as exc:
        db.rollback()
        if is_exclusion_violation(exc):
            raise slot_taken() from exc
        raise
    except Exception:
        db.rollback()
        raise

    when = format_local(appt.starts_at, settings.timezone)
    notify_staff(db, "APPOINTMENT_RECEIVED",
                 f"New booking {appt.reference}: {appt.pet.name} ({appt.service.name}) on {when['date']} at {when['time']}", appt.id)
    notify_customer_email(
        db, appt.customer.email, f"Your Pet Life Care booking {appt.reference}",
        f"Hello {appt.customer.full_name},\n\nWe received your request for {appt.pet.name} ({appt.service.name}) on "
        f"{when['date']} at {when['time']}. Status: {appt.status}.\nYour reference: {appt.reference}\n\n{settings.clinic_name}",
        "APPOINTMENT_RECEIVED", appt.id,
    )
    return appt


def set_status(db: Session, appointment_id: str, to: str) -> Appointment:
    """Change an appointment's status following the allowed state machine."""
    a = db.get(Appointment, appointment_id)
    if a is None:
        raise not_found("Appointment not found")
    if not can_transition(a.status, to):
        raise bad_request(f"Cannot change a {a.status.lower()} appointment to {to.lower()}")
    now = utcnow()
    if to == "CONFIRMED":
        a.confirmed_at = now
    if to == "COMPLETED":
        a.completed_at = now
    if to in ("CANCELLED", "REJECTED"):
        a.cancelled_at = now
    a.status = to
    a.change_request_type = None
    a.change_requested_at = None
    a.change_requested_start_at = None
    a.change_request_note = None
    db.commit()
    return a


def reschedule(db: Session, appointment_id: str, starts_at: datetime) -> Appointment:
    a = db.get(Appointment, appointment_id)
    if a is None:
        raise not_found("Appointment not found")
    if a.status not in ACTIVE_STATUSES:
        raise bad_request("Only pending or confirmed appointments can be rescheduled")
    settings = get_settings(db)
    try:
        db.execute(text("SELECT pg_advisory_xact_lock(:k)"), {"k": BOOKING_LOCK_KEY})
        si, _ = slot_input_for(db, a.service_id, _local_date(starts_at, settings.timezone), exclude_appointment_id=a.id)
        if not is_slot_available(si, starts_at):
            raise slot_taken()
        a.starts_at = starts_at
        a.ends_at = starts_at + timedelta(minutes=a.service.duration_minutes)
        a.change_request_type = None
        a.change_requested_at = None
        a.change_requested_start_at = None
        a.change_request_note = None
        db.commit()
        return a
    except AppError:
        db.rollback()
        raise
    except IntegrityError as exc:
        db.rollback()
        if is_exclusion_violation(exc):
            raise slot_taken() from exc
        raise


def booking_summary(a: Appointment, tz: str) -> dict[str, Any]:
    return {
        "reference": a.reference, "status": a.status, "startsAt": iso(a.starts_at), "endsAt": iso(a.ends_at),
        "service": a.service.name, "petName": a.pet.name, "changeRequested": a.change_request_type,
        "display": format_local(a.starts_at, tz),
    }


def render_whatsapp_message(db: Session, template_key: str, a: Appointment) -> Optional[str]:
    t = db.execute(select(WhatsAppTemplate).where(WhatsAppTemplate.key == template_key)).scalar_one_or_none()
    s = get_settings(db)
    if t is None or not t.is_active:
        return None
    when = format_local(a.starts_at, s.timezone)
    return render_template(t.body, {
        "customerName": a.customer.full_name, "petName": a.pet.name, "service": a.service.name,
        "date": when["date"], "time": when["time"], "reference": a.reference, "clinicName": s.clinic_name,
    })
