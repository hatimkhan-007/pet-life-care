"""Public (unauthenticated) API: site content, services, slots, bookings, blog, reviews, contact."""
from __future__ import annotations

from typing import Any, Optional

from fastapi import APIRouter, Depends, Request
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from ..db import get_db
from ..models import Appointment, BlogPost, ContactMessage, Holiday, MediaAsset, Review, Service
from ..schemas.booking import ChangeRequestBody, ContactBody, LookupBody, PublicBooking, PublicReviewBody, SlotsQuery
from ..security import lookup_limiter, public_write_limiter
from ..services import booking
from ..services.audit import audit
from ..services.media import public_media_url
from ..services.notify import notify_staff
from ..services.settings import get_hours, get_location, get_settings
from ..utils.errors import bad_request, not_found
from ..utils.phone import whatsapp_link
from ..utils.serialize import jsonable
from ..utils.time import utcnow
from ..validation import parse_query

router = APIRouter()

_write_limit = Depends(public_write_limiter.dependency())
_lookup_limit = Depends(lookup_limiter.dependency())


def _media_url(asset: Optional[MediaAsset]) -> Optional[str]:
    return public_media_url(asset.filename) if asset else None


def _public_asset(db: Session, asset_id: Optional[str]) -> Optional[MediaAsset]:
    if not asset_id:
        return None
    return db.execute(select(MediaAsset).where(MediaAsset.id == asset_id, MediaAsset.is_public.is_(True))).scalar_one_or_none()


@router.get("/site")
def site(db: Session = Depends(get_db)) -> dict[str, Any]:
    """Only fields safe for the public. No customer data, no internal notes."""
    s, loc, hours = get_settings(db), get_location(db), get_hours(db)
    vet_photo, logo = _public_asset(db, s.vet_photo_asset_id), _public_asset(db, s.logo_asset_id)
    holidays = db.execute(
        select(Holiday).where(Holiday.date >= utcnow().date()).order_by(Holiday.date).limit(20)
    ).scalars().all()
    return {
        "clinicName": s.clinic_name, "tagline": s.tagline, "email": s.email, "phone": s.phone,
        "currency": s.currency, "timezone": s.timezone,
        "whatsapp": {
            "number": s.whatsapp_number,
            "link": whatsapp_link(s.whatsapp_number, f"Hello {s.clinic_name}, I would like some information."),
        } if s.whatsapp_number else None,
        "social": s.social, "heroHeading": s.hero_heading, "heroSubtext": s.hero_subtext, "aboutText": s.about_text,
        "vet": {
            "name": s.vet_name, "title": s.vet_title, "bio": s.vet_bio, "photoUrl": _media_url(vet_photo),
            "isIllustration": s.vet_photo_is_illustration or vet_photo is None,
        },
        "logoUrl": _media_url(logo),
        "location": {
            "label": loc.label, "address": loc.address, "latitude": float(loc.latitude), "longitude": float(loc.longitude),
            "zoom": loc.zoom, "isVerified": loc.is_verified,
        },
        "hours": [{"dayOfWeek": h.day_of_week, "opensAt": h.opens_at, "closesAt": h.closes_at, "isClosed": h.is_closed} for h in hours],
        "holidays": [{"date": h.date.isoformat(), "reason": h.reason} for h in holidays],
    }


@router.get("/services")
def services(db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    rows = db.execute(
        select(Service).where(Service.is_published.is_(True), Service.deleted_at.is_(None))
        .order_by(Service.sort_order, Service.name).options(joinedload(Service.image))
    ).scalars().all()
    currency = get_settings(db).currency
    return [
        {
            "id": r.id, "name": r.name, "slug": r.slug, "description": r.description,
            "price": float(r.price) if r.price is not None else None, "currency": currency,
            "durationMinutes": r.duration_minutes, "bookable": r.is_active, "imageUrl": _media_url(r.image) or r.image_url,
        }
        for r in rows
    ]


@router.get("/slots")
def slots(q: SlotsQuery = Depends(parse_query(SlotsQuery)), db: Session = Depends(get_db)) -> dict[str, Any]:
    return {"date": q.date, "slots": booking.available_slots(db, q.service_id, q.date)}


@router.post("/bookings", status_code=201, dependencies=[_write_limit])
def create_booking(request: Request, body: PublicBooking, db: Session = Depends(get_db)) -> dict[str, Any]:
    a = booking.create_public_booking(db, body)
    audit(request, "booking.created", "Appointment", a.id, {"reference": a.reference, "source": "WEBSITE"}, actor={"email": "public"})
    return booking.booking_summary(a, get_settings(db).timezone)


def _find_owned(db: Session, reference: str, phone: str) -> Appointment:
    """Customer self-service lookup: needs BOTH the reference and the phone used at booking."""
    a = db.execute(select(Appointment).where(Appointment.reference == reference)).scalar_one_or_none()
    if a is None or a.customer.phone != phone:
        raise not_found("No booking found with those details")
    return a


@router.post("/bookings/lookup", dependencies=[_lookup_limit])
def lookup_booking(body: LookupBody, db: Session = Depends(get_db)) -> dict[str, Any]:
    a = _find_owned(db, body.reference, body.phone)
    return booking.booking_summary(a, get_settings(db).timezone)


@router.post("/bookings/change-request", dependencies=[_lookup_limit])
def change_request(body: ChangeRequestBody, db: Session = Depends(get_db)) -> dict[str, Any]:
    a = _find_owned(db, body.reference, body.phone)
    if a.status not in ("PENDING", "CONFIRMED"):
        raise bad_request("This booking can no longer be changed")
    a.change_request_type = body.type
    a.change_requested_at = utcnow()
    a.change_requested_start_at = body.requested_starts_at
    a.change_request_note = body.note
    db.commit()
    notify_staff(db, "CHANGE_REQUEST", f"{body.type} requested for {a.reference} by {a.customer.full_name}", a.id)
    return {
        **booking.booking_summary(a, get_settings(db).timezone),
        "message": "Your request was sent. The clinic will confirm shortly.",
    }


@router.get("/blog")
def blog_list(db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    posts = db.execute(
        select(BlogPost)
        .where(BlogPost.status == "PUBLISHED", BlogPost.deleted_at.is_(None), BlogPost.published_at <= utcnow())
        .order_by(BlogPost.published_at.desc()).limit(50)
        .options(joinedload(BlogPost.category), joinedload(BlogPost.cover))
    ).scalars().all()
    return [
        {
            "title": p.title, "slug": p.slug, "excerpt": p.excerpt, "publishedAt": jsonable(p.published_at),
            "category": p.category.name if p.category else None, "coverUrl": _media_url(p.cover) or p.cover_url,
        }
        for p in posts
    ]


@router.get("/blog/{slug}")
def blog_post(slug: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    p = db.execute(
        select(BlogPost).where(BlogPost.slug == slug, BlogPost.status == "PUBLISHED", BlogPost.deleted_at.is_(None))
        .options(joinedload(BlogPost.category), joinedload(BlogPost.cover))
    ).scalar_one_or_none()
    if p is None:
        raise not_found("Article not found")
    return {
        "title": p.title, "slug": p.slug, "excerpt": p.excerpt, "content": p.content, "publishedAt": jsonable(p.published_at),
        "category": p.category.name if p.category else None, "coverUrl": _media_url(p.cover) or p.cover_url,
        "seoTitle": p.seo_title, "seoDescription": p.seo_description,
    }


@router.get("/reviews")
def reviews_list(db: Session = Depends(get_db)) -> dict[str, Any]:
    """Only APPROVED reviews; never e-mail addresses."""
    rows = db.execute(select(Review).where(Review.status == "APPROVED").order_by(Review.created_at.desc()).limit(50)).scalars().all()
    avg, count = db.execute(
        select(func.avg(Review.rating), func.count(Review.id)).where(Review.status == "APPROVED", Review.is_sample.is_(False))
    ).one()
    return {
        "summary": {"count": count, "average": round(float(avg) * 10) / 10 if avg is not None else None},
        "reviews": [
            {
                "id": r.id, "authorName": r.author_name, "rating": r.rating, "body": r.body, "verified": r.is_verified,
                "createdAt": jsonable(r.created_at), "isSample": r.is_sample,
            }
            for r in rows
        ],
    }


@router.post("/reviews", status_code=201, dependencies=[_write_limit])
def create_review(body: PublicReviewBody, db: Session = Depends(get_db)) -> dict[str, str]:
    appointment_id: Optional[str] = None
    verified = False
    if body.reference:
        a = db.execute(select(Appointment).where(Appointment.reference == body.reference)).scalar_one_or_none()
        if a is not None and a.status == "COMPLETED" and a.review is None:
            appointment_id, verified = a.id, True
    db.add(Review(
        author_name=body.author_name, author_email=body.author_email, rating=body.rating, body=body.body,
        appointment_id=appointment_id, is_verified=verified, status="PENDING",
    ))
    db.commit()
    return {"message": "Thank you! Your review will appear after the clinic approves it."}


@router.post("/contact", status_code=201, dependencies=[_write_limit])
def contact(request: Request, body: ContactBody, db: Session = Depends(get_db)) -> dict[str, str]:
    m = ContactMessage(
        name=body.name, email=body.email, phone=body.phone, subject=body.subject, message=body.message,
        ip=request.client.host if request.client else None,
    )
    db.add(m)
    db.commit()
    notify_staff(db, "CONTACT_MESSAGE", f"New message from {m.name}")
    return {"message": "Thanks, we received your message and will reply soon."}
