"""Application factory. Run with:  uvicorn app.main:app --port 4000"""
from __future__ import annotations

import logging
import threading
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import delete, text
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.staticfiles import StaticFiles

from .config import Env, get_env
from .db import get_engine, new_session
from .models import PasswordResetToken, Session
from .security import (BodyLimitMiddleware, GlobalRateLimitMiddleware, OriginGuardMiddleware, SecurityHeadersMiddleware,
                       error_body, global_limiter)
from .utils.errors import AppError
from .utils.time import utcnow
from .validation import format_errors

log = logging.getLogger("plc")


class UploadFiles(StaticFiles):
    """Public uploads: static, no directory listing, nosniff, never executed."""

    async def get_response(self, path, scope):
        resp = await super().get_response(path, scope)
        resp.headers["X-Content-Type-Options"] = "nosniff"
        resp.headers["Cache-Control"] = "public, max-age=86400"
        return resp


def _housekeeping(stop: threading.Event) -> None:
    """Purge expired sessions / reset tokens hourly."""
    while not stop.wait(3600):
        db = new_session()
        try:
            now = utcnow()
            db.execute(delete(Session).where(Session.expires_at < now))
            db.execute(delete(PasswordResetToken).where(PasswordResetToken.expires_at < now))
            db.commit()
        except Exception as exc:  # noqa: BLE001
            db.rollback()
            log.warning("housekeeping failed: %s", exc)
        finally:
            db.close()


def create_app(env: Optional[Env] = None) -> FastAPI:
    env = env or get_env()
    stop = threading.Event()

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        if env.APP_ENV != "test":
            threading.Thread(target=_housekeeping, args=(stop,), daemon=True).start()
        yield
        stop.set()

    app = FastAPI(
        title="Pet Life Care API", version="1.0.0", lifespan=lifespan,
        docs_url=None if env.is_prod else "/api/docs", redoc_url=None,
        openapi_url=None if env.is_prod else "/api/openapi.json",
    )

    # Middleware: the last one added is the outermost.
    app.add_middleware(OriginGuardMiddleware, env=env)
    app.add_middleware(BodyLimitMiddleware)
    app.add_middleware(GlobalRateLimitMiddleware, limiter=global_limiter)
    app.add_middleware(
        CORSMiddleware, allow_origins=env.cors_origins, allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"], allow_headers=["Content-Type", "X-CSRF-Token"], max_age=600,
    )
    app.add_middleware(SecurityHeadersMiddleware, env=env)

    # ── Errors ──
    @app.exception_handler(AppError)
    async def _app_error(_req: Request, exc: AppError):
        body = {"code": exc.code, "message": exc.message}
        if exc.details is not None:
            body["details"] = exc.details
        return JSONResponse({"error": body}, status_code=exc.status)

    @app.exception_handler(RequestValidationError)
    async def _validation(_req: Request, exc: RequestValidationError):
        errors = exc.errors()
        if any(e.get("type") == "json_invalid" for e in errors):
            return JSONResponse(error_body("BAD_JSON", "Malformed JSON"), status_code=400)
        return JSONResponse(
            {"error": {"code": "VALIDATION_ERROR", "message": "Please check the highlighted fields", "details": format_errors(errors)}},
            status_code=422,
        )

    @app.exception_handler(StarletteHTTPException)
    async def _http(_req: Request, exc: StarletteHTTPException):
        if exc.status_code == 404:
            return JSONResponse(error_body("NOT_FOUND", "Route not found"), status_code=404)
        if exc.status_code == 405:
            return JSONResponse(error_body("METHOD_NOT_ALLOWED", "Method not allowed"), status_code=405)
        return JSONResponse(error_body("HTTP_ERROR", str(exc.detail)), status_code=exc.status_code)

    @app.exception_handler(Exception)
    async def _unhandled(_req: Request, exc: Exception):
        log.exception("Unhandled error", exc_info=exc)  # never leak internals to the client
        return JSONResponse(error_body("INTERNAL", "Something went wrong. Please try again."), status_code=500)

    # ── Uploads ──
    upload_dir = Path(env.UPLOAD_DIR).resolve()
    upload_dir.mkdir(parents=True, exist_ok=True)
    app.mount("/uploads", UploadFiles(directory=str(upload_dir), html=False, check_dir=False), name="uploads")

    # ── Routes ──
    from .routes import auth as auth_routes, public as public_routes
    from .routes.admin import router as admin_router

    @app.get("/api/v1/health")
    def health():
        try:
            with get_engine().connect() as conn:
                conn.execute(text("SELECT 1"))
            return {"status": "ok"}
        except Exception:  # noqa: BLE001
            return JSONResponse({"status": "degraded"}, status_code=503)

    app.include_router(public_routes.router, prefix="/api/v1/public")
    app.include_router(auth_routes.router, prefix="/api/v1/auth")
    app.include_router(admin_router, prefix="/api/v1/admin")
    return app


def __getattr__(name: str):
    # `uvicorn app.main:app` builds the app lazily so that importing this module never needs a database.
    if name == "app":
        instance = create_app()
        globals()["app"] = instance
        return instance
    raise AttributeError(name)
