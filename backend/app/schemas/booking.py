from __future__ import annotations

from typing import Literal, Optional

from pydantic import Field, field_validator, model_validator

from .common import (ApiModel, DateStr, OffsetDateTime, OptEmail, OptPhone, Phone, Uuid, Email, opt_text, text)

Species = Literal["DOG", "CAT", "BIRD", "RABBIT", "OTHER"]


class SlotsQuery(ApiModel):
    service_id: Uuid
    date: DateStr


class BookingCustomer(ApiModel):
    full_name: text(2, 100)
    phone: Phone
    email: OptEmail = None
    address: opt_text(300) = None


class BookingPet(ApiModel):
    name: text(1, 60)
    species: Species
    breed: opt_text(80) = None
    estimated_age_months: Optional[int] = Field(None, ge=0, le=600)


class PublicBooking(ApiModel):
    customer: BookingCustomer
    pet: BookingPet
    service_id: Uuid
    starts_at: OffsetDateTime
    notes: opt_text(1000) = None
    # Honeypot: real users leave this empty.
    website: Optional[str] = Field(None, max_length=0)


class LookupBody(ApiModel):
    reference: str
    phone: Phone

    @field_validator("reference")
    @classmethod
    def _ref(cls, v: str) -> str:
        return v.strip().upper()


class ChangeRequestBody(LookupBody):
    type: Literal["CANCEL", "RESCHEDULE"]
    requested_starts_at: Optional[OffsetDateTime] = None
    note: opt_text(500) = None

    @model_validator(mode="after")
    def _needs_time(self) -> "ChangeRequestBody":
        if self.type == "RESCHEDULE" and self.requested_starts_at is None:
            raise ValueError("Choose a new time")
        return self


class ContactBody(ApiModel):
    name: text(2, 100)
    email: Email
    phone: OptPhone = None
    subject: opt_text(150) = None
    message: text(10, 3000)
    website: Optional[str] = Field(None, max_length=0)


class PublicReviewBody(ApiModel):
    author_name: text(2, 80)
    author_email: OptEmail = None
    rating: int = Field(ge=1, le=5)
    body: text(10, 1500)
    reference: opt_text(40) = None
    website: Optional[str] = Field(None, max_length=0)

    @field_validator("reference")
    @classmethod
    def _ref(cls, v: Optional[str]) -> Optional[str]:
        return v.upper() if v else v
