"""Singleton clinic settings / location helpers (created on first access)."""
from __future__ import annotations

from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from ..models import ClinicLocation, ClinicSettings, OpeningHours

# Approximate map centre only; NOT a verified clinic pin.
DEFAULT_LOCATION = {"latitude": Decimal("31.4004"), "longitude": Decimal("74.2146")}


def get_settings(db: Session) -> ClinicSettings:
    row = db.execute(select(ClinicSettings).where(ClinicSettings.singleton.is_(True))).scalar_one_or_none()
    if row is None:
        db.execute(insert(ClinicSettings).values(singleton=True).on_conflict_do_nothing(index_elements=["singleton"]))
        db.commit()
        row = db.execute(select(ClinicSettings).where(ClinicSettings.singleton.is_(True))).scalar_one()
    return row


def get_location(db: Session) -> ClinicLocation:
    row = db.execute(select(ClinicLocation).where(ClinicLocation.singleton.is_(True))).scalar_one_or_none()
    if row is None:
        db.add(ClinicLocation(singleton=True, **DEFAULT_LOCATION))
        db.commit()
        row = db.execute(select(ClinicLocation).where(ClinicLocation.singleton.is_(True))).scalar_one()
    return row


def get_hours(db: Session) -> list[OpeningHours]:
    return list(db.execute(select(OpeningHours).order_by(OpeningHours.day_of_week)).scalars())
