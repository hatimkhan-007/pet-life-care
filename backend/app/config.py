"""Environment configuration, validated once at start-up (mirrors the former zod schema)."""
from __future__ import annotations
from dotenv import load_dotenv
import os
import re
from functools import lru_cache
from typing import Literal, Mapping, Optional

from pydantic import BaseModel, Field, ValidationError, field_validator


class Env(BaseModel):
    APP_ENV: Literal["development", "test", "production"] = "development"
    PORT: int = Field(4000, ge=1, le=65535)
    DATABASE_URL: str = Field(min_length=1)
    SESSION_SECRET: str = Field(min_length=32)
    FRONTEND_URL: str = "http://localhost:5173"
    BACKEND_URL: str = "http://localhost:4000"
    # Extra allowed CORS origins, comma separated.
    CORS_ORIGINS: str = ""
    COOKIE_SECURE: bool = False
    TRUST_PROXY: int = Field(0, ge=0)
    UPLOAD_DIR: str = "./uploads"
    MAX_UPLOAD_MB: float = Field(5, ge=0.1, le=20)
    SESSION_TTL_HOURS: float = Field(12, ge=1, le=24 * 30)

    # Optional integrations: everything below may stay empty.
    WHATSAPP_PHONE_NUMBER: Optional[str] = None
    WHATSAPP_ACCESS_TOKEN: Optional[str] = None
    WHATSAPP_PHONE_NUMBER_ID: Optional[str] = None
    EMAIL_HOST: Optional[str] = None
    EMAIL_PORT: Optional[int] = None
    EMAIL_USER: Optional[str] = None
    EMAIL_PASSWORD: Optional[str] = None
    EMAIL_FROM: Optional[str] = None
    GEOCODER_USER_AGENT: str = "PetLifeCare/1.0 (admin geocoding)"

    SEED_ADMIN_EMAIL: Optional[str] = None
    SEED_ADMIN_PASSWORD: Optional[str] = None

    @field_validator("COOKIE_SECURE", mode="before")
    @classmethod
    def _bool(cls, v: object) -> bool:
        return str(v).strip().lower() == "true"

    @field_validator("FRONTEND_URL", "BACKEND_URL")
    @classmethod
    def _url(cls, v: str) -> str:
        if not re.match(r"^https?://", v):
            raise ValueError("must be a valid http(s) URL")
        return v

    # ---- derived values -------------------------------------------------
    @property
    def is_prod(self) -> bool:
        return self.APP_ENV == "production"

    @property
    def cookie_secure(self) -> bool:
        return True if self.is_prod else self.COOKIE_SECURE

    @property
    def cors_origins(self) -> list[str]:
        extra = [s.strip() for s in self.CORS_ORIGINS.split(",") if s.strip()]
        return [o.rstrip("/") for o in [self.FRONTEND_URL, *extra]]

    @property
    def sqlalchemy_url(self) -> str:
        """SQLAlchemy needs the driver in the scheme; accept plain postgresql:// URLs too."""
        url = self.DATABASE_URL
        if url.startswith("postgresql://"):
            return "postgresql+psycopg://" + url[len("postgresql://"):]
        if url.startswith("postgres://"):
            return "postgresql+psycopg://" + url[len("postgres://"):]
        return url



def load_env(source: Optional[Mapping[str, str]] = None) -> Env:
    """Load and validate environment variables from .env and system environment."""
    if source is None:
        from pathlib import Path

        env_file = Path(__file__).resolve().parent.parent / ".env"
        load_dotenv(dotenv_path=env_file, override=False)
        raw = dict(os.environ)
    else:
        raw = dict(source)

    cleaned = {
        k: v for k, v in raw.items()
        if k in Env.model_fields and v != ""
    }

    try:
        env = Env(**cleaned)
    except ValidationError as exc:
        msg = "\n".join(
            f"  - {'.'.join(str(p) for p in e['loc'])}: {e['msg']}"
            for e in exc.errors()
        )
        raise RuntimeError(
            f"Invalid environment configuration:\n{msg}"
        ) from None

    if env.is_prod and re.search(
        r"change[-_ ]?me|example|secret", env.SESSION_SECRET, re.I
    ):
        raise RuntimeError(
            "SESSION_SECRET looks like a placeholder; "
            "generate a random value for production."
        )

    return env



@lru_cache(maxsize=1)
def get_env() -> Env:
    return load_env()
