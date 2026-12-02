from __future__ import annotations

from typing import Literal, Optional

from pydantic import Field, field_validator, model_validator

from ..permissions import ROLE_NAMES
from ..utils.time import valid_timezone
from .auth import StrongPassword
from .common import (ApiModel, DateStr, Email, Hhmm, OffsetDateTime, OptEmail, Pagination, Phone, Slug, Uuid, nullable_text,
                     opt_text, text)
from .booking import Species

RoleName = Literal["SUPER_ADMIN", "ADMIN", "RECEPTIONIST", "VETERINARIAN"]
assert set(ROLE_NAMES) == {"SUPER_ADMIN", "ADMIN", "RECEPTIONIST", "VETERINARIAN"}
Status = Literal["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "REJECTED", "NO_SHOW"]


class ServiceBody(ApiModel):
    name: text(2, 100)
    slug: Optional[Slug] = None
    description: text(10, 2000)
    price: Optional[float] = Field(None, ge=0, le=10_000_000)
    duration_minutes: int = Field(30, ge=5, le=480)
    is_active: bool = True
    is_published: bool = True
    sort_order: int = Field(0, ge=0, le=10_000)
    image_asset_id: Optional[Uuid] = None


class CustomerBody(ApiModel):
    full_name: text(2, 100)
    phone: Phone
    email: OptEmail = None
    address: nullable_text(300) = None
    notes: nullable_text(2000) = None
    status: Literal["ACTIVE", "INACTIVE"] = "ACTIVE"


class PetBody(ApiModel):
    customer_id: Uuid
    name: text(1, 60)
    species: Species
    breed: nullable_text(80) = None
    date_of_birth: Optional[DateStr] = None
    estimated_age_months: Optional[int] = Field(None, ge=0, le=600)
    gender: Literal["MALE", "FEMALE", "UNKNOWN"] = "UNKNOWN"
    care_notes: nullable_text(5000) = None
    photo_asset_id: Optional[Uuid] = None


class AppointmentStatusBody(ApiModel):
    status: Literal["CONFIRMED", "REJECTED", "CANCELLED", "COMPLETED", "NO_SHOW"]
    note: opt_text(500) = None


class AppointmentRescheduleBody(ApiModel):
    starts_at: OffsetDateTime


class AppointmentCreateBody(ApiModel):
    customer_id: Uuid
    pet_id: Uuid
    service_id: Uuid
    starts_at: OffsetDateTime
    notes: opt_text(1000) = None
    auto_confirm: bool = True


class NoteBody(ApiModel):
    body: text(1, 2000)


class AppointmentListQuery(Pagination):
    status: Optional[Status] = None
    from_: Optional[DateStr] = Field(None, alias="from")
    to: Optional[DateStr] = None
    q: Optional[str] = Field(None, max_length=100)

    @field_validator("q")
    @classmethod
    def _strip(cls, v: Optional[str]) -> Optional[str]:
        return v.strip() if v else v


class ListQuery(Pagination):
    q: Optional[str] = Field(None, max_length=100)

    @field_validator("q")
    @classmethod
    def _strip(cls, v: Optional[str]) -> Optional[str]:
        return v.strip() if v else v


class PetListQuery(ListQuery):
    customer_id: Optional[Uuid] = None


class BlogBody(ApiModel):
    title: text(3, 160)
    slug: Optional[Slug] = None
    excerpt: text(10, 400)
    content: text(20, 50_000)
    category_id: Optional[Uuid] = None
    status: Literal["DRAFT", "PUBLISHED"] = "DRAFT"
    cover_asset_id: Optional[Uuid] = None
    seo_title: nullable_text(70) = None
    seo_description: nullable_text(170) = None


class CategoryBody(ApiModel):
    name: text(2, 60)
    slug: Optional[Slug] = None
    description: nullable_text(300) = None


class ReviewModerationBody(ApiModel):
    status: Literal["APPROVED", "REJECTED", "PENDING"]


class MessageStatusBody(ApiModel):
    status: Literal["NEW", "READ", "ARCHIVED"]


class SocialLinks(ApiModel):
    facebook: Optional[str] = None
    instagram: Optional[str] = None
    youtube: Optional[str] = None
    linkedin: Optional[str] = None

    @field_validator("facebook", "instagram", "youtube", "linkedin")
    @classmethod
    def _url(cls, v: Optional[str]) -> Optional[str]:
        if v and not (v.startswith("http://") or v.startswith("https://")):
            raise ValueError("Invalid URL")
        return v


class SettingsBody(ApiModel):
    """All fields optional (PATCH-like PUT). Use model_dump(exclude_unset=True) to get what was sent."""
    clinic_name: Optional[text(2, 100)] = None
    tagline: Optional[text(0, 200)] = None
    email: OptEmail = None
    phone: Optional[str] = Field(None, max_length=30)
    whatsapp_number: Optional[Phone] = None
    vet_name: Optional[text(2, 100)] = None
    vet_title: nullable_text(200) = None
    vet_bio: nullable_text(3000) = None
    vet_photo_asset_id: Optional[Uuid] = None
    vet_photo_is_illustration: Optional[bool] = None
    logo_asset_id: Optional[Uuid] = None
    hero_heading: Optional[text(5, 160)] = None
    hero_subtext: Optional[text(5, 400)] = None
    about_text: nullable_text(5000) = None
    social: Optional[SocialLinks] = None
    timezone: Optional[str] = None
    currency: Optional[str] = Field(None, pattern=r"^[A-Z]{3}$")
    slot_interval_minutes: Optional[int] = None
    auto_confirm: Optional[bool] = None
    daily_booking_limit: Optional[int] = Field(None, ge=1, le=500)
    min_notice_minutes: Optional[int] = Field(None, ge=0, le=60 * 24 * 14)
    max_advance_days: Optional[int] = Field(None, ge=1, le=365)

    @field_validator("whatsapp_number", mode="before")
    @classmethod
    def _blank_wa(cls, v):
        return None if isinstance(v, str) and not v.strip() else v

    @field_validator("timezone")
    @classmethod
    def _tz(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not valid_timezone(v):
            raise ValueError("Unknown timezone")
        return v

    @field_validator("slot_interval_minutes")
    @classmethod
    def _interval(cls, v: Optional[int]) -> Optional[int]:
        if v is not None and v not in (10, 15, 20, 30, 45, 60):
            raise ValueError("Choose 10, 15, 20, 30, 45 or 60")
        return v


class OpeningHoursDay(ApiModel):
    day_of_week: int = Field(ge=0, le=6)
    opens_at: Hhmm
    closes_at: Hhmm
    is_closed: bool
    break_start: Optional[Hhmm] = None
    break_end: Optional[Hhmm] = None

    @model_validator(mode="after")
    def _check(self) -> "OpeningHoursDay":
        if not self.is_closed and not self.closes_at > self.opens_at:
            raise ValueError("Closing time must be after opening time")
        has_s, has_e = bool(self.break_start), bool(self.break_end)
        if (has_s or has_e) and not (has_s and has_e and self.break_end > self.break_start):  # type: ignore[operator]
            raise ValueError("Break needs a valid start and end")
        return self


class OpeningHoursBody(ApiModel):
    """The route receives a bare JSON array; validate it with `validate_opening_hours(list)`."""


def validate_opening_hours(items: list) -> list[OpeningHoursDay]:
    from pydantic import TypeAdapter
    days = TypeAdapter(list[OpeningHoursDay]).validate_python(items)
    if len(days) != 7:
        raise ValueError("Exactly 7 days are required")
    return days


class HolidayBody(ApiModel):
    date: DateStr
    reason: nullable_text(200) = None


class LocationBody(ApiModel):
    label: text(2, 100)
    address: text(5, 300)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    zoom: int = Field(15, ge=3, le=19)
    is_verified: bool = False


class GeocodeQuery(ApiModel):
    q: str = Field(min_length=3, max_length=200)

    @field_validator("q")
    @classmethod
    def _strip(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 3:
            raise ValueError("String should have at least 3 characters")
        return v


class WhatsAppTemplateBody(ApiModel):
    title: text(2, 100)
    body: text(5, 1000)
    is_active: bool = True


class UserCreateBody(ApiModel):
    email: Email
    full_name: text(2, 100)
    phone: Optional[Phone] = None
    password: StrongPassword
    roles: list[RoleName] = Field(min_length=1)


class UserUpdateBody(ApiModel):
    full_name: Optional[text(2, 100)] = None
    is_active: Optional[bool] = None
    roles: Optional[list[RoleName]] = Field(None, min_length=1)
    password: Optional[StrongPassword] = None


class AuditQuery(ApiModel):
    entity_type: Optional[str] = Field(None, max_length=50)
    actor_id: Optional[Uuid] = None
    page: int = Field(1, ge=1)
    page_size: int = Field(50, ge=1, le=100)
