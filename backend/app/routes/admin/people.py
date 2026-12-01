"""Customers and pets (admin)."""
from __future__ import annotations

import re
from datetime import date
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from ...db import get_db
from ...deps import Auth, requires
from ...models import Appointment, Customer, Pet
from ...schemas.admin import CustomerBody, ListQuery, PetBody, PetListQuery
from ...services.audit import audit
from ...utils.errors import conflict, not_found
from ...utils.serialize import jsonable
from ...utils.time import utcnow
from ...validation import parse_query

router = APIRouter()
ACTIVE = ("PENDING", "CONFIRMED")


def _contains(column: Any, term: str) -> Any:
    """Case-insensitive 'contains' with LIKE wildcards in user input escaped."""
    escaped = term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return column.ilike(f"%{escaped}%", escape="\\")


def _count(db: Session, model: Any, *conditions: Any) -> int:
    return db.scalar(select(func.count()).select_from(model).where(*conditions)) or 0


def _strip_notes(auth: Auth, pet: dict[str, Any]) -> dict[str, Any]:
    """Staff without the clinical-notes permission never see careNotes."""
    if not auth.can("pets:notes"):
        pet.pop("careNotes", None)
    return pet


def _pet_data(auth: Auth, body: PetBody) -> dict[str, Any]:
    data = body.model_dump()
    data["date_of_birth"] = date.fromisoformat(data["date_of_birth"]) if data["date_of_birth"] else None
    if not auth.can("pets:notes"):
        data.pop("care_notes")  # staff without clinical-notes permission cannot overwrite them
    return data


# ───────────────────────────── Customers ─────────────────────────────


@router.get("/customers")
def list_customers(
    auth: Auth = Depends(requires("customers:read")),
    f: ListQuery = Depends(parse_query(ListQuery)),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    conditions: list[Any] = [Customer.deleted_at.is_(None)]
    if f.q:
        digits = re.sub(r"\D", "", f.q)
        clauses = [_contains(Customer.full_name, f.q), _contains(Customer.email, f.q)]
        if digits:
            clauses.append(Customer.phone.contains(digits, autoescape=True))
        conditions.append(or_(*clauses))
    total = _count(db, Customer, *conditions)
    pets_n = select(func.count()).select_from(Pet).where(Pet.customer_id == Customer.id).correlate(Customer).scalar_subquery()
    appts_n = (select(func.count()).select_from(Appointment).where(Appointment.customer_id == Customer.id)
               .correlate(Customer).scalar_subquery())
    rows = db.execute(
        select(Customer, pets_n, appts_n).where(*conditions).order_by(Customer.created_at.desc())
        .offset((f.page - 1) * f.page_size).limit(f.page_size)
    ).all()
    items = [{**c.as_dict(), "_count": {"pets": p, "appointments": a}} for c, p, a in rows]
    return jsonable({"total": total, "page": f.page, "pageSize": f.page_size, "items": items})


@router.get("/customers/{customer_id}")
def get_customer(
    customer_id: UUID, auth: Auth = Depends(requires("customers:read")), db: Session = Depends(get_db)
) -> dict[str, Any]:
    c = db.execute(select(Customer).where(Customer.id == str(customer_id), Customer.deleted_at.is_(None))).scalar_one_or_none()
    if c is None:
        raise not_found("Customer not found")
    pets = db.execute(select(Pet).where(Pet.customer_id == c.id, Pet.deleted_at.is_(None))).scalars().all()
    appts = db.execute(
        select(Appointment).where(Appointment.customer_id == c.id)
        .options(joinedload(Appointment.service), joinedload(Appointment.pet))
        .order_by(Appointment.starts_at.desc()).limit(20)
    ).scalars().all()
    return jsonable({
        **c.as_dict(),
        "pets": [{"id": p.id, "name": p.name, "species": p.species, "breed": p.breed, "gender": p.gender} for p in pets],
        "appointments": [{**a.as_dict(), "service": {"name": a.service.name}, "pet": {"name": a.pet.name}} for a in appts],
    })


@router.post("/customers", status_code=201)
def create_customer(
    body: CustomerBody, request: Request, auth: Auth = Depends(requires("customers:write")), db: Session = Depends(get_db)
) -> dict[str, Any]:
    if db.execute(select(Customer).where(Customer.phone == body.phone)).scalar_one_or_none():
        raise conflict("A customer with this phone number already exists", "DUPLICATE_PHONE")
    c = Customer(**body.model_dump())
    db.add(c)
    db.commit()
    audit(request, "customer.created", "Customer", c.id, auth=auth)
    return jsonable(c.as_dict())


@router.put("/customers/{customer_id}")
def update_customer(
    customer_id: UUID, body: CustomerBody, request: Request,
    auth: Auth = Depends(requires("customers:write")), db: Session = Depends(get_db),
) -> dict[str, Any]:
    cid = str(customer_id)
    c = db.get(Customer, cid)
    if c is None:
        raise not_found("Customer not found")
    if db.execute(select(Customer).where(Customer.phone == body.phone, Customer.id != cid)).scalars().first():
        raise conflict("Another customer already uses this phone number", "DUPLICATE_PHONE")
    for key, value in body.model_dump().items():
        setattr(c, key, value)
    db.commit()
    audit(request, "customer.updated", "Customer", cid, auth=auth)
    return jsonable(c.as_dict())


@router.delete("/customers/{customer_id}", status_code=204)
def delete_customer(
    customer_id: UUID, request: Request, auth: Auth = Depends(requires("customers:write")), db: Session = Depends(get_db)
) -> Response:
    cid = str(customer_id)
    c = db.get(Customer, cid)
    if c is None:
        raise not_found("Customer not found")
    if _count(db, Appointment, Appointment.customer_id == cid, Appointment.status.in_(ACTIVE)):
        raise conflict("Cancel this customer's active appointments first")
    c.deleted_at = utcnow()  # soft delete keeps history
    c.status = "INACTIVE"
    db.commit()
    audit(request, "customer.deleted", "Customer", cid, auth=auth)
    return Response(status_code=204)


# ───────────────────────────── Pets ─────────────────────────────


@router.get("/pets")
def list_pets(
    auth: Auth = Depends(requires("pets:read")),
    f: PetListQuery = Depends(parse_query(PetListQuery)),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    conditions: list[Any] = [Pet.deleted_at.is_(None)]
    if f.customer_id:
        conditions.append(Pet.customer_id == f.customer_id)
    if f.q:
        conditions.append(_contains(Pet.name, f.q))
    total = _count(db, Pet, *conditions)
    rows = db.execute(
        select(Pet).where(*conditions).options(joinedload(Pet.customer)).order_by(Pet.created_at.desc())
        .offset((f.page - 1) * f.page_size).limit(f.page_size)
    ).scalars().all()
    items = [_strip_notes(auth, {**p.as_dict(), "customer": {"id": p.customer.id, "fullName": p.customer.full_name}}) for p in rows]
    return jsonable({"total": total, "page": f.page, "pageSize": f.page_size, "items": items})


@router.get("/pets/{pet_id}")
def get_pet(pet_id: UUID, auth: Auth = Depends(requires("pets:read")), db: Session = Depends(get_db)) -> dict[str, Any]:
    p = db.execute(
        select(Pet).where(Pet.id == str(pet_id), Pet.deleted_at.is_(None)).options(joinedload(Pet.customer))
    ).scalar_one_or_none()
    if p is None:
        raise not_found("Pet not found")
    appts = db.execute(
        select(Appointment).where(Appointment.pet_id == p.id).options(joinedload(Appointment.service))
        .order_by(Appointment.starts_at.desc()).limit(20)
    ).scalars().all()
    return jsonable(_strip_notes(auth, {
        **p.as_dict(),
        "customer": {"id": p.customer.id, "fullName": p.customer.full_name},
        "appointments": [{**a.as_dict(), "service": {"name": a.service.name}} for a in appts],
    }))


@router.post("/pets", status_code=201)
def create_pet(
    body: PetBody, request: Request, auth: Auth = Depends(requires("pets:write")), db: Session = Depends(get_db)
) -> dict[str, Any]:
    p = Pet(**_pet_data(auth, body))
    db.add(p)
    db.commit()
    audit(request, "pet.created", "Pet", p.id, auth=auth)
    return jsonable(_strip_notes(auth, p.as_dict()))


@router.put("/pets/{pet_id}")
def update_pet(
    pet_id: UUID, body: PetBody, request: Request, auth: Auth = Depends(requires("pets:write")), db: Session = Depends(get_db)
) -> dict[str, Any]:
    p = db.get(Pet, str(pet_id))
    if p is None:
        raise not_found("Pet not found")
    for key, value in _pet_data(auth, body).items():
        setattr(p, key, value)
    db.commit()
    audit(request, "pet.updated", "Pet", p.id, auth=auth)
    return jsonable(_strip_notes(auth, p.as_dict()))


@router.delete("/pets/{pet_id}", status_code=204)
def delete_pet(
    pet_id: UUID, request: Request, auth: Auth = Depends(requires("pets:write")), db: Session = Depends(get_db)
) -> Response:
    pid = str(pet_id)
    p = db.get(Pet, pid)
    if p is None:
        raise not_found("Pet not found")
    if _count(db, Appointment, Appointment.pet_id == pid, Appointment.status.in_(ACTIVE)):
        raise conflict("Cancel this pet's active appointments first")
    p.deleted_at = utcnow()
    db.commit()
    audit(request, "pet.deleted", "Pet", pid, auth=auth)
    return Response(status_code=204)
