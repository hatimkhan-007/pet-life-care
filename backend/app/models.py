"""SQLAlchemy models.

The tables and columns are exactly the ones created by alembic/sql/0001_init.sql, so the database
column names (camelCase) are also the JSON field names used by the API. Python attributes are
snake_case; `Model.as_dict()` serialises a row using the column names.
"""
from __future__ import annotations

import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Any, Optional

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Integer, Numeric, Text, func
from sqlalchemy.dialects.postgresql import ENUM, JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base
from .utils.serialize import jsonable
from .utils.time import utcnow

UUIDT = UUID(as_uuid=False)
TS = DateTime(timezone=True)

APPOINTMENT_STATUSES = ("PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "REJECTED", "NO_SHOW")
PET_SPECIES = ("DOG", "CAT", "BIRD", "RABBIT", "OTHER")


def _enum(name: str, *values: str) -> ENUM:
    return ENUM(*values, name=name, create_type=False)


AppointmentStatusT = _enum("AppointmentStatus", *APPOINTMENT_STATUSES)
ChangeRequestTypeT = _enum("ChangeRequestType", "CANCEL", "RESCHEDULE")
PetSpeciesT = _enum("PetSpecies", *PET_SPECIES)
PetGenderT = _enum("PetGender", "MALE", "FEMALE", "UNKNOWN")
RecordStatusT = _enum("RecordStatus", "ACTIVE", "INACTIVE")
PublishStatusT = _enum("PublishStatus", "DRAFT", "PUBLISHED")
ReviewStatusT = _enum("ReviewStatus", "PENDING", "APPROVED", "REJECTED")
MessageStatusT = _enum("MessageStatus", "NEW", "READ", "ARCHIVED")
NotificationChannelT = _enum("NotificationChannel", "EMAIL", "WHATSAPP", "IN_APP")
NotificationStatusT = _enum("NotificationStatus", "PENDING", "SENT", "FAILED", "SKIPPED")


def _uuid() -> str:
    return str(uuid.uuid4())


def pk() -> Mapped[str]:
    return mapped_column("id", UUIDT, primary_key=True, default=_uuid, server_default=func.gen_random_uuid())


def created_at() -> Mapped[datetime]:
    return mapped_column("createdAt", TS, nullable=False, default=utcnow, server_default=func.now())


def updated_at() -> Mapped[datetime]:
    return mapped_column("updatedAt", TS, nullable=False, default=utcnow, onupdate=utcnow)


def fk(column: str, target: str, name: str, *, nullable: bool = False, ondelete: Optional[str] = None) -> Mapped[Any]:
    return mapped_column(name, UUIDT, ForeignKey(f"{target}.id", ondelete=ondelete), nullable=nullable)


class Model(Base):
    __abstract__ = True

    def as_dict(self, exclude: tuple[str, ...] = ()) -> dict[str, Any]:
        """Serialise column values keyed by DB column name (== API field name)."""
        out: dict[str, Any] = {}
        for col in self.__table__.columns:
            if col.name in exclude:
                continue
            key = self.__mapper__.get_property_by_column(col).key
            out[col.name] = jsonable(getattr(self, key))
        return out


# ───────────────────────── Identity & access ─────────────────────────


class User(Model):
    __tablename__ = "User"
    id: Mapped[str] = pk()
    email: Mapped[str] = mapped_column("email", Text, unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column("passwordHash", Text, nullable=False)
    full_name: Mapped[str] = mapped_column("fullName", Text, nullable=False)
    phone: Mapped[Optional[str]] = mapped_column("phone", Text)
    is_active: Mapped[bool] = mapped_column("isActive", Boolean, nullable=False, default=True)
    failed_logins: Mapped[int] = mapped_column("failedLogins", Integer, nullable=False, default=0)
    locked_until: Mapped[Optional[datetime]] = mapped_column("lockedUntil", TS)
    last_login_at: Mapped[Optional[datetime]] = mapped_column("lastLoginAt", TS)
    created_at: Mapped[datetime] = created_at()
    updated_at: Mapped[datetime] = updated_at()
    deleted_at: Mapped[Optional[datetime]] = mapped_column("deletedAt", TS)

    roles: Mapped[list["UserRole"]] = relationship(back_populates="user", cascade="all, delete-orphan")

    @property
    def role_names(self) -> list[str]:
        return [ur.role.name for ur in self.roles]


class Role(Model):
    __tablename__ = "Role"
    id: Mapped[str] = pk()
    name: Mapped[str] = mapped_column("name", Text, unique=True, nullable=False)
    description: Mapped[Optional[str]] = mapped_column("description", Text)
    created_at: Mapped[datetime] = created_at()

    permissions: Mapped[list["RolePermission"]] = relationship(back_populates="role", cascade="all, delete-orphan")


class Permission(Model):
    __tablename__ = "Permission"
    id: Mapped[str] = pk()
    key: Mapped[str] = mapped_column("key", Text, unique=True, nullable=False)
    description: Mapped[Optional[str]] = mapped_column("description", Text)


class RolePermission(Model):
    __tablename__ = "RolePermission"
    role_id: Mapped[str] = mapped_column("roleId", UUIDT, ForeignKey("Role.id", ondelete="CASCADE"), primary_key=True)
    permission_id: Mapped[str] = mapped_column("permissionId", UUIDT, ForeignKey("Permission.id", ondelete="CASCADE"), primary_key=True)

    role: Mapped[Role] = relationship(back_populates="permissions")
    permission: Mapped[Permission] = relationship()


class UserRole(Model):
    __tablename__ = "UserRole"
    user_id: Mapped[str] = mapped_column("userId", UUIDT, ForeignKey("User.id", ondelete="CASCADE"), primary_key=True)
    role_id: Mapped[str] = mapped_column("roleId", UUIDT, ForeignKey("Role.id", ondelete="RESTRICT"), primary_key=True)

    user: Mapped[User] = relationship(back_populates="roles")
    role: Mapped[Role] = relationship()


class Session(Model):
    """Server-side browser session. Only the SHA-256 of the cookie token is stored."""
    __tablename__ = "Session"
    id: Mapped[str] = pk()
    user_id: Mapped[str] = fk("userId", "User", "userId", ondelete="CASCADE")
    token_hash: Mapped[str] = mapped_column("tokenHash", Text, unique=True, nullable=False)
    csrf_hash: Mapped[str] = mapped_column("csrfHash", Text, nullable=False)
    user_agent: Mapped[Optional[str]] = mapped_column("userAgent", Text)
    ip: Mapped[Optional[str]] = mapped_column("ip", Text)
    expires_at: Mapped[datetime] = mapped_column("expiresAt", TS, nullable=False)
    revoked_at: Mapped[Optional[datetime]] = mapped_column("revokedAt", TS)
    created_at: Mapped[datetime] = created_at()
    last_seen_at: Mapped[datetime] = mapped_column("lastSeenAt", TS, nullable=False, default=utcnow, server_default=func.now())

    user: Mapped[User] = relationship()


class PasswordResetToken(Model):
    __tablename__ = "PasswordResetToken"
    id: Mapped[str] = pk()
    user_id: Mapped[str] = fk("userId", "User", "userId", ondelete="CASCADE")
    token_hash: Mapped[str] = mapped_column("tokenHash", Text, unique=True, nullable=False)
    expires_at: Mapped[datetime] = mapped_column("expiresAt", TS, nullable=False)
    used_at: Mapped[Optional[datetime]] = mapped_column("usedAt", TS)
    created_at: Mapped[datetime] = created_at()


# ───────────────────────── Media ─────────────────────────


class MediaAsset(Model):
    __tablename__ = "MediaAsset"
    id: Mapped[str] = pk()
    filename: Mapped[str] = mapped_column("filename", Text, unique=True, nullable=False)
    original_name: Mapped[str] = mapped_column("originalName", Text, nullable=False)
    mime_type: Mapped[str] = mapped_column("mimeType", Text, nullable=False)
    size_bytes: Mapped[int] = mapped_column("sizeBytes", Integer, nullable=False)
    is_public: Mapped[bool] = mapped_column("isPublic", Boolean, nullable=False, default=True)
    alt_text: Mapped[Optional[str]] = mapped_column("altText", Text)
    uploaded_by_id: Mapped[Optional[str]] = fk("uploadedById", "User", "uploadedById", nullable=True, ondelete="SET NULL")
    created_at: Mapped[datetime] = created_at()


# ───────────────────────── Customers, pets, services ─────────────────────────


class Customer(Model):
    __tablename__ = "Customer"
    id: Mapped[str] = pk()
    full_name: Mapped[str] = mapped_column("fullName", Text, nullable=False)
    # Digits-only international format (e.g. 923001234567). Unique identity of a customer.
    phone: Mapped[str] = mapped_column("phone", Text, unique=True, nullable=False)
    email: Mapped[Optional[str]] = mapped_column("email", Text)
    address: Mapped[Optional[str]] = mapped_column("address", Text)
    status: Mapped[str] = mapped_column("status", RecordStatusT, nullable=False, default="ACTIVE")
    notes: Mapped[Optional[str]] = mapped_column("notes", Text)  # internal, staff only
    created_at: Mapped[datetime] = created_at()
    updated_at: Mapped[datetime] = updated_at()
    deleted_at: Mapped[Optional[datetime]] = mapped_column("deletedAt", TS)

    pets: Mapped[list["Pet"]] = relationship(back_populates="customer")
    appointments: Mapped[list["Appointment"]] = relationship(back_populates="customer")


class Pet(Model):
    __tablename__ = "Pet"
    id: Mapped[str] = pk()
    customer_id: Mapped[str] = fk("customerId", "Customer", "customerId", ondelete="RESTRICT")
    name: Mapped[str] = mapped_column("name", Text, nullable=False)
    species: Mapped[str] = mapped_column("species", PetSpeciesT, nullable=False)
    breed: Mapped[Optional[str]] = mapped_column("breed", Text)
    date_of_birth: Mapped[Optional[date]] = mapped_column("dateOfBirth", Date)
    estimated_age_months: Mapped[Optional[int]] = mapped_column("estimatedAgeMonths", Integer)
    gender: Mapped[str] = mapped_column("gender", PetGenderT, nullable=False, default="UNKNOWN")
    photo_asset_id: Mapped[Optional[str]] = fk("photoAssetId", "MediaAsset", "photoAssetId", nullable=True, ondelete="SET NULL")
    care_notes: Mapped[Optional[str]] = mapped_column("careNotes", Text)  # private clinical notes
    created_at: Mapped[datetime] = created_at()
    updated_at: Mapped[datetime] = updated_at()
    deleted_at: Mapped[Optional[datetime]] = mapped_column("deletedAt", TS)

    customer: Mapped[Customer] = relationship(back_populates="pets")
    photo: Mapped[Optional[MediaAsset]] = relationship(foreign_keys=[photo_asset_id])
    appointments: Mapped[list["Appointment"]] = relationship(back_populates="pet")


class Service(Model):
    __tablename__ = "Service"
    id: Mapped[str] = pk()
    name: Mapped[str] = mapped_column("name", Text, nullable=False)
    slug: Mapped[str] = mapped_column("slug", Text, unique=True, nullable=False)
    description: Mapped[str] = mapped_column("description", Text, nullable=False)
    image_asset_id: Mapped[Optional[str]] = fk("imageAssetId", "MediaAsset", "imageAssetId", nullable=True, ondelete="SET NULL")
    image_url: Mapped[Optional[str]] = mapped_column("imageUrl", Text)
    price: Mapped[Optional[Decimal]] = mapped_column("price", Numeric(10, 2))
    duration_minutes: Mapped[int] = mapped_column("durationMinutes", Integer, nullable=False, default=30)
    is_active: Mapped[bool] = mapped_column("isActive", Boolean, nullable=False, default=True)  # false => cannot be booked
    is_published: Mapped[bool] = mapped_column("isPublished", Boolean, nullable=False, default=True)  # false => hidden from public site
    sort_order: Mapped[int] = mapped_column("sortOrder", Integer, nullable=False, default=0)
    created_at: Mapped[datetime] = created_at()
    updated_at: Mapped[datetime] = updated_at()
    deleted_at: Mapped[Optional[datetime]] = mapped_column("deletedAt", TS)

    image: Mapped[Optional[MediaAsset]] = relationship(foreign_keys=[image_asset_id])


# ───────────────────────── Appointments ─────────────────────────


class Appointment(Model):
    __tablename__ = "Appointment"
    id: Mapped[str] = pk()
    reference: Mapped[str] = mapped_column("reference", Text, unique=True, nullable=False)
    customer_id: Mapped[str] = fk("customerId", "Customer", "customerId", ondelete="RESTRICT")
    pet_id: Mapped[str] = fk("petId", "Pet", "petId", ondelete="RESTRICT")
    service_id: Mapped[str] = fk("serviceId", "Service", "serviceId", ondelete="RESTRICT")
    starts_at: Mapped[datetime] = mapped_column("startsAt", TS, nullable=False)
    ends_at: Mapped[datetime] = mapped_column("endsAt", TS, nullable=False)
    status: Mapped[str] = mapped_column("status", AppointmentStatusT, nullable=False, default="PENDING")
    customer_notes: Mapped[Optional[str]] = mapped_column("customerNotes", Text)
    source: Mapped[str] = mapped_column("source", Text, nullable=False, default="WEBSITE")

    # Customer-initiated change requests (staff must action them)
    change_request_type: Mapped[Optional[str]] = mapped_column("changeRequestType", ChangeRequestTypeT)
    change_requested_at: Mapped[Optional[datetime]] = mapped_column("changeRequestedAt", TS)
    change_requested_start_at: Mapped[Optional[datetime]] = mapped_column("changeRequestedStartAt", TS)
    change_request_note: Mapped[Optional[str]] = mapped_column("changeRequestNote", Text)

    confirmed_at: Mapped[Optional[datetime]] = mapped_column("confirmedAt", TS)
    completed_at: Mapped[Optional[datetime]] = mapped_column("completedAt", TS)
    cancelled_at: Mapped[Optional[datetime]] = mapped_column("cancelledAt", TS)
    created_at: Mapped[datetime] = created_at()
    updated_at: Mapped[datetime] = updated_at()

    customer: Mapped[Customer] = relationship(back_populates="appointments")
    pet: Mapped[Pet] = relationship(back_populates="appointments")
    service: Mapped[Service] = relationship()
    notes: Mapped[list["AppointmentNote"]] = relationship(
        back_populates="appointment", order_by="AppointmentNote.created_at.desc()", cascade="all, delete-orphan"
    )
    review: Mapped[Optional["Review"]] = relationship(back_populates="appointment", uselist=False)


class AppointmentNote(Model):
    __tablename__ = "AppointmentNote"
    id: Mapped[str] = pk()
    appointment_id: Mapped[str] = fk("appointmentId", "Appointment", "appointmentId", ondelete="CASCADE")
    author_id: Mapped[Optional[str]] = fk("authorId", "User", "authorId", nullable=True, ondelete="SET NULL")
    body: Mapped[str] = mapped_column("body", Text, nullable=False)
    created_at: Mapped[datetime] = created_at()

    appointment: Mapped[Appointment] = relationship(back_populates="notes")
    author: Mapped[Optional[User]] = relationship()


# ───────────────────────── Clinic configuration ─────────────────────────


class ClinicSettings(Model):
    __tablename__ = "ClinicSettings"
    id: Mapped[str] = pk()
    # Always true; the unique index guarantees exactly one settings row.
    singleton: Mapped[bool] = mapped_column("singleton", Boolean, unique=True, nullable=False, default=True)

    clinic_name: Mapped[str] = mapped_column("clinicName", Text, nullable=False, default="Pet Life Care")
    tagline: Mapped[str] = mapped_column("tagline", Text, nullable=False, default="Compassionate veterinary care for every member of your family.")
    email: Mapped[Optional[str]] = mapped_column("email", Text)
    phone: Mapped[Optional[str]] = mapped_column("phone", Text)  # display format, as entered
    whatsapp_number: Mapped[Optional[str]] = mapped_column("whatsappNumber", Text)  # digits only, international
    logo_asset_id: Mapped[Optional[str]] = fk("logoAssetId", "MediaAsset", "logoAssetId", nullable=True)
    social: Mapped[dict] = mapped_column("social", JSONB, nullable=False, default=dict)

    vet_name: Mapped[str] = mapped_column("vetName", Text, nullable=False, default="Dr. Umair Khan")
    vet_title: Mapped[Optional[str]] = mapped_column("vetTitle", Text)
    vet_bio: Mapped[Optional[str]] = mapped_column("vetBio", Text)
    vet_photo_asset_id: Mapped[Optional[str]] = fk("vetPhotoAssetId", "MediaAsset", "vetPhotoAssetId", nullable=True)
    vet_photo_is_illustration: Mapped[bool] = mapped_column("vetPhotoIsIllustration", Boolean, nullable=False, default=True)

    hero_heading: Mapped[str] = mapped_column(
        "heroHeading", Text, nullable=False, default="Compassionate Veterinary Care For Every Member Of Your Family."
    )
    hero_subtext: Mapped[str] = mapped_column(
        "heroSubtext", Text, nullable=False,
        default="Gentle, honest veterinary care for your dogs, cats and small pets — at our clinic on Raiwind Road, Lahore.",
    )
    about_text: Mapped[Optional[str]] = mapped_column("aboutText", Text)
    homepage: Mapped[dict] = mapped_column("homepage", JSONB, nullable=False, default=dict)

    timezone: Mapped[str] = mapped_column("timezone", Text, nullable=False, default="Asia/Karachi")
    currency: Mapped[str] = mapped_column("currency", Text, nullable=False, default="PKR")
    slot_interval_minutes: Mapped[int] = mapped_column("slotIntervalMinutes", Integer, nullable=False, default=30)
    auto_confirm: Mapped[bool] = mapped_column("autoConfirm", Boolean, nullable=False, default=False)
    daily_booking_limit: Mapped[Optional[int]] = mapped_column("dailyBookingLimit", Integer)  # null = unlimited
    min_notice_minutes: Mapped[int] = mapped_column("minNoticeMinutes", Integer, nullable=False, default=60)
    max_advance_days: Mapped[int] = mapped_column("maxAdvanceDays", Integer, nullable=False, default=60)

    updated_at: Mapped[datetime] = updated_at()
    created_at: Mapped[datetime] = created_at()


class ClinicLocation(Model):
    __tablename__ = "ClinicLocation"
    id: Mapped[str] = pk()
    singleton: Mapped[bool] = mapped_column("singleton", Boolean, unique=True, nullable=False, default=True)
    label: Mapped[str] = mapped_column("label", Text, nullable=False, default="Pet Life Care")
    address: Mapped[str] = mapped_column(
        "address", Text, nullable=False, default="Raiwind Road, near Riphah International University, Lahore, Pakistan"
    )
    latitude: Mapped[Decimal] = mapped_column("latitude", Numeric(9, 6), nullable=False)
    longitude: Mapped[Decimal] = mapped_column("longitude", Numeric(9, 6), nullable=False)
    zoom: Mapped[int] = mapped_column("zoom", Integer, nullable=False, default=15)
    marker_style: Mapped[str] = mapped_column("markerStyle", Text, nullable=False, default="clinic")
    # false until an administrator confirms the pin sits exactly on the clinic.
    is_verified: Mapped[bool] = mapped_column("isVerified", Boolean, nullable=False, default=False)
    updated_at: Mapped[datetime] = updated_at()
    created_at: Mapped[datetime] = created_at()


class OpeningHours(Model):
    __tablename__ = "OpeningHours"
    id: Mapped[str] = pk()
    day_of_week: Mapped[int] = mapped_column("dayOfWeek", Integer, unique=True, nullable=False)  # 0 = Sunday
    opens_at: Mapped[str] = mapped_column("opensAt", Text, nullable=False, default="14:00")
    closes_at: Mapped[str] = mapped_column("closesAt", Text, nullable=False, default="22:00")
    is_closed: Mapped[bool] = mapped_column("isClosed", Boolean, nullable=False, default=False)
    break_start: Mapped[Optional[str]] = mapped_column("breakStart", Text)
    break_end: Mapped[Optional[str]] = mapped_column("breakEnd", Text)


class Holiday(Model):
    __tablename__ = "Holiday"
    id: Mapped[str] = pk()
    date: Mapped[date] = mapped_column("date", Date, unique=True, nullable=False)
    reason: Mapped[Optional[str]] = mapped_column("reason", Text)
    created_at: Mapped[datetime] = created_at()


# ───────────────────────── Content ─────────────────────────


class BlogCategory(Model):
    __tablename__ = "BlogCategory"
    id: Mapped[str] = pk()
    name: Mapped[str] = mapped_column("name", Text, unique=True, nullable=False)
    slug: Mapped[str] = mapped_column("slug", Text, unique=True, nullable=False)
    description: Mapped[Optional[str]] = mapped_column("description", Text)


class BlogPost(Model):
    __tablename__ = "BlogPost"
    id: Mapped[str] = pk()
    title: Mapped[str] = mapped_column("title", Text, nullable=False)
    slug: Mapped[str] = mapped_column("slug", Text, unique=True, nullable=False)
    excerpt: Mapped[str] = mapped_column("excerpt", Text, nullable=False)
    content: Mapped[str] = mapped_column("content", Text, nullable=False)  # Markdown
    cover_asset_id: Mapped[Optional[str]] = fk("coverAssetId", "MediaAsset", "coverAssetId", nullable=True, ondelete="SET NULL")
    cover_url: Mapped[Optional[str]] = mapped_column("coverUrl", Text)
    category_id: Mapped[Optional[str]] = fk("categoryId", "BlogCategory", "categoryId", nullable=True, ondelete="SET NULL")
    author_id: Mapped[Optional[str]] = fk("authorId", "User", "authorId", nullable=True, ondelete="SET NULL")
    status: Mapped[str] = mapped_column("status", PublishStatusT, nullable=False, default="DRAFT")
    published_at: Mapped[Optional[datetime]] = mapped_column("publishedAt", TS)
    seo_title: Mapped[Optional[str]] = mapped_column("seoTitle", Text)
    seo_description: Mapped[Optional[str]] = mapped_column("seoDescription", Text)
    created_at: Mapped[datetime] = created_at()
    updated_at: Mapped[datetime] = updated_at()
    deleted_at: Mapped[Optional[datetime]] = mapped_column("deletedAt", TS)

    category: Mapped[Optional[BlogCategory]] = relationship()
    author: Mapped[Optional[User]] = relationship()
    cover: Mapped[Optional[MediaAsset]] = relationship(foreign_keys=[cover_asset_id])


class Review(Model):
    __tablename__ = "Review"
    id: Mapped[str] = pk()
    author_name: Mapped[str] = mapped_column("authorName", Text, nullable=False)
    author_email: Mapped[Optional[str]] = mapped_column("authorEmail", Text)  # private
    rating: Mapped[int] = mapped_column("rating", Integer, nullable=False)
    body: Mapped[str] = mapped_column("body", Text, nullable=False)
    status: Mapped[str] = mapped_column("status", ReviewStatusT, nullable=False, default="PENDING")
    # true only when linked to a COMPLETED appointment via its booking reference.
    is_verified: Mapped[bool] = mapped_column("isVerified", Boolean, nullable=False, default=False)
    appointment_id: Mapped[Optional[str]] = fk("appointmentId", "Appointment", "appointmentId", nullable=True, ondelete="SET NULL")
    moderated_by_id: Mapped[Optional[str]] = fk("moderatedById", "User", "moderatedById", nullable=True, ondelete="SET NULL")
    moderated_at: Mapped[Optional[datetime]] = mapped_column("moderatedAt", TS)
    is_sample: Mapped[bool] = mapped_column("isSample", Boolean, nullable=False, default=False)  # seeded fictional data
    created_at: Mapped[datetime] = created_at()

    appointment: Mapped[Optional[Appointment]] = relationship(back_populates="review")


class Notification(Model):
    __tablename__ = "Notification"
    id: Mapped[str] = pk()
    channel: Mapped[str] = mapped_column("channel", NotificationChannelT, nullable=False)
    type: Mapped[str] = mapped_column("type", Text, nullable=False)  # e.g. APPOINTMENT_RECEIVED
    recipient: Mapped[Optional[str]] = mapped_column("recipient", Text)
    subject: Mapped[Optional[str]] = mapped_column("subject", Text)
    body: Mapped[str] = mapped_column("body", Text, nullable=False)
    status: Mapped[str] = mapped_column("status", NotificationStatusT, nullable=False, default="PENDING")
    error: Mapped[Optional[str]] = mapped_column("error", Text)
    appointment_id: Mapped[Optional[str]] = mapped_column("appointmentId", UUIDT)
    read_at: Mapped[Optional[datetime]] = mapped_column("readAt", TS)  # for IN_APP
    created_at: Mapped[datetime] = created_at()
    sent_at: Mapped[Optional[datetime]] = mapped_column("sentAt", TS)


class AuditLog(Model):
    """Append-only (enforced by database triggers)."""
    __tablename__ = "AuditLog"
    id: Mapped[str] = pk()
    actor_id: Mapped[Optional[str]] = fk("actorId", "User", "actorId", nullable=True)
    actor_email: Mapped[Optional[str]] = mapped_column("actorEmail", Text)
    action: Mapped[str] = mapped_column("action", Text, nullable=False)
    entity_type: Mapped[str] = mapped_column("entityType", Text, nullable=False)
    entity_id: Mapped[Optional[str]] = mapped_column("entityId", Text)
    metadata_: Mapped[dict] = mapped_column("metadata", JSONB, nullable=False, default=dict)
    ip: Mapped[Optional[str]] = mapped_column("ip", Text)
    user_agent: Mapped[Optional[str]] = mapped_column("userAgent", Text)
    created_at: Mapped[datetime] = created_at()


class ContactMessage(Model):
    __tablename__ = "ContactMessage"
    id: Mapped[str] = pk()
    name: Mapped[str] = mapped_column("name", Text, nullable=False)
    email: Mapped[str] = mapped_column("email", Text, nullable=False)
    phone: Mapped[Optional[str]] = mapped_column("phone", Text)
    subject: Mapped[Optional[str]] = mapped_column("subject", Text)
    message: Mapped[str] = mapped_column("message", Text, nullable=False)
    status: Mapped[str] = mapped_column("status", MessageStatusT, nullable=False, default="NEW")
    ip: Mapped[Optional[str]] = mapped_column("ip", Text)
    created_at: Mapped[datetime] = created_at()


class WhatsAppTemplate(Model):
    __tablename__ = "WhatsAppTemplate"
    id: Mapped[str] = pk()
    key: Mapped[str] = mapped_column("key", Text, unique=True, nullable=False)
    title: Mapped[str] = mapped_column("title", Text, nullable=False)
    # supports {{customerName}}, {{petName}}, {{service}}, {{date}}, {{time}}, {{reference}}, {{clinicName}}
    body: Mapped[str] = mapped_column("body", Text, nullable=False)
    is_active: Mapped[bool] = mapped_column("isActive", Boolean, nullable=False, default=True)
    updated_at: Mapped[datetime] = updated_at()
    created_at: Mapped[datetime] = created_at()
