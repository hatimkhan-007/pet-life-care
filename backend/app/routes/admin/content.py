"""Services, blog, reviews, contact messages and in-app notifications (admin)."""
from __future__ import annotations

import re
import unicodedata
from decimal import Decimal
from typing import Any, Optional, Type
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request, Response
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from ...db import get_db
from ...deps import Auth, requires
from ...models import Appointment, BlogCategory, BlogPost, ContactMessage, Notification, Review, Service
from ...schemas.admin import BlogBody, CategoryBody, MessageStatusBody, ReviewModerationBody, ServiceBody
from ...services.audit import audit
from ...utils.errors import AppError, conflict, not_found
from ...utils.serialize import jsonable
from ...utils.time import utcnow

router = APIRouter()
ACTIVE = ("PENDING", "CONFIRMED")
REVIEW_STATUSES = ("PENDING", "APPROVED", "REJECTED")


def slugify(s: str) -> str:
    s = unicodedata.normalize("NFKD", s.lower())
    s = re.sub(r"[^\w\s-]", "", s, flags=re.ASCII).strip()
    s = re.sub(r"[\s_]+", "-", s)
    s = re.sub(r"-+", "-", s)
    return s[:100] or "item"


def unique_slug(db: Session, model: Type[Service] | Type[BlogPost], base: str, ignore_id: Optional[str] = None) -> str:
    """`base`, then `base-2`, `base-3`... until no other row uses it."""
    slug, n = base, 1
    while True:
        q = select(model.id).where(model.slug == slug)
        if ignore_id:
            q = q.where(model.id != ignore_id)
        if db.execute(q.limit(1)).first() is None:
            return slug
        n += 1
        slug = f"{base}-{n}"


def _service_data(body: ServiceBody) -> dict[str, Any]:
    data = body.model_dump(exclude={"slug"})
    data["price"] = Decimal(str(data["price"])) if data["price"] is not None else None
    return data


def _active_appointments(db: Session, column: Any, value: str) -> int:
    return db.scalar(select(func.count()).select_from(Appointment).where(column == value, Appointment.status.in_(ACTIVE))) or 0


# ───────────────────────────── Services ─────────────────────────────


@router.get("/services")
def list_services(auth: Auth = Depends(requires("services:manage")), db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    rows = db.execute(select(Service).where(Service.deleted_at.is_(None)).order_by(Service.sort_order, Service.name)).scalars()
    return [jsonable(s.as_dict()) for s in rows]


@router.post("/services", status_code=201)
def create_service(
    body: ServiceBody, request: Request, auth: Auth = Depends(requires("services:manage")), db: Session = Depends(get_db)
) -> dict[str, Any]:
    s = Service(**_service_data(body), slug=unique_slug(db, Service, body.slug or slugify(body.name)))
    db.add(s)
    db.commit()
    audit(request, "service.created", "Service", s.id, auth=auth)
    return jsonable(s.as_dict())


@router.put("/services/{service_id}")
def update_service(
    service_id: UUID, body: ServiceBody, request: Request,
    auth: Auth = Depends(requires("services:manage")), db: Session = Depends(get_db),
) -> dict[str, Any]:
    sid = str(service_id)
    s = db.get(Service, sid)
    if s is None:
        raise not_found("Service not found")
    for key, value in _service_data(body).items():
        setattr(s, key, value)
    s.slug = unique_slug(db, Service, body.slug or slugify(body.name), sid)
    db.commit()
    audit(request, "service.updated", "Service", sid, auth=auth)
    return jsonable(s.as_dict())


@router.delete("/services/{service_id}", status_code=204)
def delete_service(
    service_id: UUID, request: Request, auth: Auth = Depends(requires("services:manage")), db: Session = Depends(get_db)
) -> Response:
    sid = str(service_id)
    s = db.get(Service, sid)
    if s is None:
        raise not_found("Service not found")
    if _active_appointments(db, Appointment.service_id, sid):
        raise conflict("This service has upcoming appointments. Deactivate it instead.")
    s.deleted_at, s.is_active, s.is_published = utcnow(), False, False
    db.commit()
    audit(request, "service.deleted", "Service", sid, auth=auth)
    return Response(status_code=204)


# ───────────────────────────── Blog ─────────────────────────────


@router.get("/blog")
def list_blog(auth: Auth = Depends(requires("blog:manage")), db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    rows = db.execute(
        select(BlogPost).where(BlogPost.deleted_at.is_(None)).options(joinedload(BlogPost.category))
        .order_by(BlogPost.updated_at.desc())
    ).scalars()
    return [jsonable({**p.as_dict(), "category": p.category.as_dict() if p.category else None}) for p in rows]


@router.get("/blog/categories")
def list_categories(auth: Auth = Depends(requires("blog:manage")), db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    return [c.as_dict() for c in db.execute(select(BlogCategory).order_by(BlogCategory.name)).scalars()]


@router.post("/blog/categories", status_code=201)
def create_category(
    body: CategoryBody, request: Request, auth: Auth = Depends(requires("blog:manage")), db: Session = Depends(get_db)
) -> dict[str, Any]:
    c = BlogCategory(name=body.name, slug=body.slug or slugify(body.name), description=body.description)
    db.add(c)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise conflict("A category with this name or slug already exists") from None
    audit(request, "blog_category.created", "BlogCategory", c.id, auth=auth)
    return c.as_dict()


@router.post("/blog", status_code=201)
def create_blog(
    body: BlogBody, request: Request, auth: Auth = Depends(requires("blog:manage")), db: Session = Depends(get_db)
) -> dict[str, Any]:
    p = BlogPost(
        **body.model_dump(exclude={"slug"}), slug=unique_slug(db, BlogPost, body.slug or slugify(body.title)),
        author_id=auth.user_id, published_at=utcnow() if body.status == "PUBLISHED" else None,
    )
    db.add(p)
    db.commit()
    audit(request, "blog.created", "BlogPost", p.id, auth=auth)
    return jsonable(p.as_dict())


@router.put("/blog/{post_id}")
def update_blog(
    post_id: UUID, body: BlogBody, request: Request, auth: Auth = Depends(requires("blog:manage")), db: Session = Depends(get_db)
) -> dict[str, Any]:
    pid = str(post_id)
    cur = db.execute(select(BlogPost).where(BlogPost.id == pid, BlogPost.deleted_at.is_(None))).scalar_one_or_none()
    if cur is None:
        raise not_found("Article not found")
    for key, value in body.model_dump(exclude={"slug"}).items():
        setattr(cur, key, value)
    cur.slug = unique_slug(db, BlogPost, body.slug or cur.slug, pid)
    cur.published_at = (cur.published_at or utcnow()) if body.status == "PUBLISHED" else None
    db.commit()
    audit(request, "blog.updated", "BlogPost", pid, auth=auth)
    return jsonable(cur.as_dict())


@router.delete("/blog/{post_id}", status_code=204)
def delete_blog(
    post_id: UUID, request: Request, auth: Auth = Depends(requires("blog:manage")), db: Session = Depends(get_db)
) -> Response:
    pid = str(post_id)
    p = db.get(BlogPost, pid)
    if p is None:
        raise not_found("Article not found")
    p.deleted_at, p.status = utcnow(), "DRAFT"
    db.commit()
    audit(request, "blog.deleted", "BlogPost", pid, auth=auth)
    return Response(status_code=204)


# ───────────────────────────── Reviews & messages ─────────────────────────────


@router.get("/reviews")
def list_reviews(
    status: Optional[str] = Query(None),
    auth: Auth = Depends(requires("reviews:moderate")),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    q = select(Review).order_by(Review.created_at.desc()).limit(200)
    if status:
        if status not in REVIEW_STATUSES:
            raise AppError(422, "VALIDATION_ERROR", "Please check the highlighted fields",
                           [{"field": "status", "message": "Unknown status"}])
        q = q.where(Review.status == status)
    return [jsonable(r.as_dict()) for r in db.execute(q).scalars()]


@router.patch("/reviews/{review_id}")
def moderate_review(
    review_id: UUID, body: ReviewModerationBody, request: Request,
    auth: Auth = Depends(requires("reviews:moderate")), db: Session = Depends(get_db),
) -> dict[str, Any]:
    r = db.get(Review, str(review_id))
    if r is None:
        raise not_found("Review not found")
    r.status, r.moderated_by_id, r.moderated_at = body.status, auth.user_id, utcnow()
    db.commit()
    audit(request, "review.moderated", "Review", r.id, {"status": r.status}, auth=auth)
    return jsonable(r.as_dict())


@router.get("/messages")
def list_messages(auth: Auth = Depends(requires("messages:manage")), db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    rows = db.execute(select(ContactMessage).order_by(ContactMessage.created_at.desc()).limit(200)).scalars()
    return [jsonable(m.as_dict()) for m in rows]


@router.patch("/messages/{message_id}")
def update_message(
    message_id: UUID, body: MessageStatusBody,
    auth: Auth = Depends(requires("messages:manage")), db: Session = Depends(get_db),
) -> dict[str, Any]:
    m = db.get(ContactMessage, str(message_id))
    if m is None:
        raise not_found("Message not found")
    m.status = body.status
    db.commit()
    return jsonable(m.as_dict())


@router.get("/notifications")
def list_notifications(auth: Auth = Depends(requires("dashboard:read")), db: Session = Depends(get_db)) -> list[dict[str, Any]]:
    rows = db.execute(
        select(Notification).where(Notification.channel == "IN_APP").order_by(Notification.created_at.desc()).limit(30)
    ).scalars()
    return [jsonable(n.as_dict()) for n in rows]
