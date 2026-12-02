"""Dashboard, settings, location, media, users and audit log (admin)."""
from __future__ import annotations

import re
from datetime import date
from decimal import Decimal
from typing import Any, Optional
from uuid import UUID

from fastapi import APIRouter, Body, Depends, File, Form, Request, Response, UploadFile
from pydantic import ValidationError
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session, joinedload

from ...config import get_env
from ...db import get_db
from ...deps import Auth, requires
from ...integrations.email import email_configured
from ...integrations.geocode import geocode
from ...integrations.whatsapp import whatsapp_api_configured
from ...models import (Appointment, AuditLog, ContactMessage, Customer, Holiday, MediaAsset, OpeningHours, Role,
                       Service, Session as AuthSession, User, UserRole, WhatsAppTemplate)
from ...schemas.admin import (AuditQuery, GeocodeQuery, HolidayBody, LocationBody, SettingsBody, UserCreateBody,
                              UserUpdateBody, WhatsAppTemplateBody, validate_opening_hours)
from ...security import geocode_limiter
from ...services.audit import audit
from ...services.auth import hash_password
from ...services.media import public_media_url, save_image
from ...services.settings import get_location, get_settings
from ...utils.errors import AppError, bad_request, conflict, not_found
from ...utils.serialize import jsonable
from ...utils.time import add_days, local_date_string, utcnow, zoned_to_utc
from ...validation import parse_query, validation_app_error

router = APIRouter()
ACTIVE = ("PENDING", "CONFIRMED")
# Settings columns that may be cleared with null; any other null is ignored (the old zod schema rejected them).
NULLABLE_SETTINGS = {"email", "phone", "whatsapp_number", "vet_title", "vet_bio", "vet_photo_asset_id", "logo_asset_id",
                     "about_text", "daily_booking_limit"}


def _count(db: Session, model: Any, *conditions: Any) -> int:
    return db.scalar(select(func.count()).select_from(model).where(*conditions)) or 0


# ───────────────────────────── Dashboard ─────────────────────────────


@router.get("/dashboard")
def dashboard(auth: Auth = Depends(requires("dashboard:read")), db: Session = Depends(get_db)) -> dict[str, Any]:
    tz = get_settings(db).timezone
    today = local_date_string(utcnow(), tz)
    t0, t1 = zoned_to_utc(today, "00:00", tz), zoned_to_utc(add_days(today, 1), "00:00", tz)
    d30 = zoned_to_utc(add_days(today, -29), "00:00", tz)

    today_count = _count(db, Appointment, Appointment.starts_at >= t0, Appointment.starts_at < t1, Appointment.status.in_(ACTIVE))
    pending = _count(db, Appointment, Appointment.status == "PENDING")
    change_requests = _count(db, Appointment, Appointment.change_request_type.is_not(None), Appointment.status.in_(ACTIVE))
    customers = _count(db, Customer, Customer.deleted_at.is_(None))
    new_messages = _count(db, ContactMessage, ContactMessage.status == "NEW")

    recent = db.execute(
        select(Appointment.starts_at, Service.name).join(Service, Service.id == Appointment.service_id).where(Appointment.starts_at >= d30)
    ).all()
    by_status = db.execute(select(Appointment.status, func.count()).group_by(Appointment.status)).all()
    upcoming = db.execute(
        select(Appointment)
        .where(Appointment.starts_at >= utcnow(), Appointment.status.in_(ACTIVE))
        .order_by(Appointment.starts_at.asc()).limit(8)
        .options(joinedload(Appointment.pet), joinedload(Appointment.service), joinedload(Appointment.customer))
    ).scalars().all()

    per_day: dict[str, int] = {add_days(today, -i): 0 for i in range(29, -1, -1)}
    per_service: dict[str, int] = {}
    for starts_at, service_name in recent:
        d = local_date_string(starts_at, tz)
        if d in per_day:
            per_day[d] += 1
        per_service[service_name] = per_service.get(service_name, 0) + 1

    return jsonable({
        "today": today_count, "pending": pending, "changeRequests": change_requests, "customers": customers,
        "newMessages": new_messages,
        "appointmentsPerDay": [{"date": d, "count": c} for d, c in per_day.items()],
        "byService": sorted(({"name": n, "count": c} for n, c in per_service.items()), key=lambda x: -x["count"]),
        "byStatus": [{"status": s, "count": c} for s, c in by_status],
        "upcoming": [
            {"id": a.id, "startsAt": a.starts_at, "status": a.status, "pet": a.pet.name, "service": a.service.name,
             "customer": a.customer.full_name}
            for a in upcoming
        ],
    })


# ───────────────────────────── Settings ─────────────────────────────


@router.get("/settings")
def read_settings(auth: Auth = Depends(requires("settings:manage")), db: Session = Depends(get_db)) -> dict[str, Any]:
    settings = get_settings(db)
    hours = db.execute(select(OpeningHours).order_by(OpeningHours.day_of_week)).scalars().all()
    holidays = db.execute(select(Holiday).order_by(Holiday.date)).scalars().all()
    templates = db.execute(select(WhatsAppTemplate).order_by(WhatsAppTemplate.key)).scalars().all()
    return jsonable({
        "settings": settings.as_dict(),
        "hours": [h.as_dict() for h in hours],
        "holidays": [{**h.as_dict(), "date": h.date.isoformat()} for h in holidays],
        "templates": [t.as_dict() for t in templates],
        "integrations": {"whatsappApi": whatsapp_api_configured(), "email": email_configured()},
    })


@router.put("/settings")
def update_settings(
    body: SettingsBody, request: Request, auth: Auth = Depends(requires("settings:manage")), db: Session = Depends(get_db)
) -> dict[str, Any]:
    settings = get_settings(db)
    data = body.model_dump(exclude_unset=True)
    if "social" in data:
        data["social"] = {k: v for k, v in (data["social"] or {}).items() if v}
    changed = []
    for key, value in data.items():
        if value is None and key not in NULLABLE_SETTINGS:
            continue
        setattr(settings, key, value)
        changed.append(key)
    db.commit()
    audit(request, "settings.updated", "ClinicSettings", settings.id, {"fields": changed}, auth=auth)
    return jsonable(settings.as_dict())


@router.put("/settings/hours")
def update_hours(
    request: Request, body: list[dict[str, Any]] = Body(...),
    auth: Auth = Depends(requires("settings:manage")), db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    try:
        days = validate_opening_hours(body)
    except ValidationError as exc:
        raise validation_app_error(exc) from None
    except ValueError as exc:
        raise AppError(422, "VALIDATION_ERROR", "Please check the highlighted fields", [{"field": "", "message": str(exc)}]) from None
    existing = {h.day_of_week: h for h in db.execute(select(OpeningHours)).scalars()}
    for d in days:
        row = existing.get(d.day_of_week)
        if row is None:
            row = OpeningHours(day_of_week=d.day_of_week)
            db.add(row)
        row.opens_at, row.closes_at, row.is_closed = d.opens_at, d.closes_at, d.is_closed
        row.break_start, row.break_end = d.break_start or None, d.break_end or None
    db.commit()
    audit(request, "settings.hours_updated", "OpeningHours", None, auth=auth)
    rows = db.execute(select(OpeningHours).order_by(OpeningHours.day_of_week)).scalars().all()
    return jsonable([h.as_dict() for h in rows])


@router.post("/settings/holidays", status_code=201)
def add_holiday(
    body: HolidayBody, request: Request, auth: Auth = Depends(requires("settings:manage")), db: Session = Depends(get_db)
) -> dict[str, Any]:
    day = date.fromisoformat(body.date)
    if db.execute(select(Holiday).where(Holiday.date == day)).scalar_one_or_none():
        raise conflict("That date is already a holiday")
    h = Holiday(date=day, reason=body.reason or None)
    db.add(h)
    db.commit()
    audit(request, "settings.holiday_added", "Holiday", h.id, {"date": body.date}, auth=auth)
    return jsonable({**h.as_dict(), "date": body.date})


@router.delete("/settings/holidays/{holiday_id}", status_code=204)
def remove_holiday(
    holiday_id: UUID, request: Request, auth: Auth = Depends(requires("settings:manage")), db: Session = Depends(get_db)
) -> Response:
    h = db.get(Holiday, str(holiday_id))
    if h is None:
        raise not_found("Holiday not found")
    db.delete(h)
    db.commit()
    audit(request, "settings.holiday_removed", "Holiday", str(holiday_id), auth=auth)
    return Response(status_code=204)


@router.put("/settings/whatsapp-templates/{key}")
def upsert_template(
    key: str, body: WhatsAppTemplateBody, request: Request,
    auth: Auth = Depends(requires("whatsapp:manage")), db: Session = Depends(get_db),
) -> dict[str, Any]:
    clean = re.sub(r"[^a-z_]", "", key)
    t = db.execute(select(WhatsAppTemplate).where(WhatsAppTemplate.key == clean)).scalar_one_or_none()
    if t is None:
        t = WhatsAppTemplate(key=clean, title=body.title, body=body.body, is_active=body.is_active)
        db.add(t)
    else:
        t.title, t.body, t.is_active = body.title, body.body, body.is_active
    db.commit()
    audit(request, "whatsapp.template_updated", "WhatsAppTemplate", t.id, {"key": clean}, auth=auth)
    return jsonable(t.as_dict())


# ───────────────────────────── Location ─────────────────────────────


def _location_out(loc: Any) -> dict[str, Any]:
    return {**jsonable(loc.as_dict()), "latitude": float(loc.latitude), "longitude": float(loc.longitude)}


@router.get("/location")
def read_location(auth: Auth = Depends(requires("location:manage")), db: Session = Depends(get_db)) -> dict[str, Any]:
    return _location_out(get_location(db))


@router.put("/location")
def update_location(
    body: LocationBody, request: Request, auth: Auth = Depends(requires("location:manage")), db: Session = Depends(get_db)
) -> dict[str, Any]:
    loc = get_location(db)
    loc.label, loc.address, loc.zoom, loc.is_verified = body.label, body.address, body.zoom, body.is_verified
    loc.latitude, loc.longitude = Decimal(str(body.latitude)), Decimal(str(body.longitude))
    db.commit()
    audit(request, "location.updated", "ClinicLocation", loc.id,
          {"latitude": body.latitude, "longitude": body.longitude, "verified": body.is_verified}, auth=auth)
    return _location_out(loc)


@router.get("/location/geocode", dependencies=[Depends(geocode_limiter.dependency())])
def geocode_address(
    auth: Auth = Depends(requires("location:manage")), query: GeocodeQuery = Depends(parse_query(GeocodeQuery))
) -> list[dict[str, Any]]:
    try:
        return geocode(query.q)
    except Exception:  # noqa: BLE001
        raise AppError(502, "GEOCODER_UNAVAILABLE",
                       "Address search is unavailable right now. You can drag the map marker instead.") from None


# ───────────────────────────── Media ─────────────────────────────


@router.get("/media")
def list_media(auth: Auth = Depends(requires("media:manage")), db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    rows = db.execute(select(MediaAsset).order_by(MediaAsset.created_at.desc()).limit(100)).scalars()
    return [{**jsonable(a.as_dict()), "url": public_media_url(a.filename)} for a in rows]


@router.post("/media", status_code=201)
def upload_media(
    request: Request, file: UploadFile = File(None), altText: Optional[str] = Form(None),
    auth: Auth = Depends(requires("media:manage")), db: Session = Depends(get_db),
) -> dict[str, Any]:
    if file is None:
        raise bad_request("No file uploaded")
    env = get_env()
    max_bytes = int(env.MAX_UPLOAD_MB * 1024 * 1024)
    data = file.file.read(max_bytes + 1)  # never buffer more than the limit
    a = save_image(db, data=data, original_name=file.filename or "upload", content_type=file.content_type or "",
                   upload_dir=env.UPLOAD_DIR, max_bytes=max_bytes, uploaded_by_id=auth.user_id, alt_text=altText)
    audit(request, "media.uploaded", "MediaAsset", a.id, {"name": a.original_name}, auth=auth)
    return {**jsonable(a.as_dict()), "url": public_media_url(a.filename)}


# ───────────────────────────── Users ─────────────────────────────


def _user_out(u: User) -> dict[str, Any]:
    return jsonable({
        "id": u.id, "email": u.email, "fullName": u.full_name, "phone": u.phone, "isActive": u.is_active,
        "lastLoginAt": u.last_login_at, "createdAt": u.created_at, "roles": u.role_names,
    })


def _roles_by_name(db: Session, names: list[str]) -> list[Role]:
    return list(db.execute(select(Role).where(Role.name.in_(names))).scalars())


@router.get("/users")
def list_users(auth: Auth = Depends(requires("users:manage")), db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    users = db.execute(
        select(User).where(User.deleted_at.is_(None)).order_by(User.created_at.asc())
        .options(joinedload(User.roles).joinedload(UserRole.role))
    ).unique().scalars().all()
    return [_user_out(u) for u in users]


@router.post("/users", status_code=201)
def create_user(
    body: UserCreateBody, request: Request, auth: Auth = Depends(requires("users:manage")), db: Session = Depends(get_db)
) -> dict[str, Any]:
    if db.execute(select(User).where(User.email == body.email)).scalar_one_or_none():
        raise conflict("A user with this e-mail already exists")
    u = User(email=body.email, full_name=body.full_name, phone=body.phone, password_hash=hash_password(body.password))
    db.add(u)
    db.flush()
    for r in _roles_by_name(db, list(body.roles)):
        db.add(UserRole(user_id=u.id, role_id=r.id))
    db.commit()
    db.refresh(u)
    audit(request, "user.created", "User", u.id, {"roles": list(body.roles)}, auth=auth)
    return _user_out(u)


@router.put("/users/{user_id}")
def update_user(
    user_id: UUID, body: UserUpdateBody, request: Request,
    auth: Auth = Depends(requires("users:manage")), db: Session = Depends(get_db),
) -> dict[str, Any]:
    uid = str(user_id)
    data = body.model_dump(exclude_unset=True)
    roles, password = data.get("roles"), data.get("password")
    if uid == auth.user_id and (data.get("is_active") is False or (roles and "SUPER_ADMIN" not in roles)):
        raise bad_request("You cannot deactivate or demote your own account")
    u = db.execute(select(User).where(User.id == uid, User.deleted_at.is_(None))).scalar_one_or_none()
    if u is None:
        raise not_found("User not found")
    if data.get("full_name") is not None:
        u.full_name = data["full_name"]
    if data.get("is_active") is not None:
        u.is_active = data["is_active"]
    if password:
        u.password_hash = hash_password(password)
    if roles:
        u.roles.clear()
        db.flush()
        for r in _roles_by_name(db, list(roles)):
            u.roles.append(UserRole(user_id=uid, role_id=r.id))
    if data.get("is_active") is False or password or roles:
        db.execute(update(AuthSession).where(AuthSession.user_id == uid, AuthSession.revoked_at.is_(None))
                   .values(revoked_at=utcnow()))
    db.commit()
    db.refresh(u)
    audit(request, "user.updated", "User", uid, {"fields": list(data.keys())}, auth=auth)
    return _user_out(u)


# ───────────────────────────── Audit log (read-only) ─────────────────────────────


@router.get("/audit")
def list_audit(
    auth: Auth = Depends(requires("audit:read")), f: AuditQuery = Depends(parse_query(AuditQuery)),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    conds = []
    if f.entity_type:
        conds.append(AuditLog.entity_type == f.entity_type)
    if f.actor_id:
        conds.append(AuditLog.actor_id == f.actor_id)
    total = _count(db, AuditLog, *conds)
    rows = db.execute(
        select(AuditLog).where(*conds).order_by(AuditLog.created_at.desc()).offset((f.page - 1) * f.page_size).limit(f.page_size)
    ).scalars()
    return jsonable({"total": total, "page": f.page, "pageSize": f.page_size, "items": [r.as_dict() for r in rows]})
