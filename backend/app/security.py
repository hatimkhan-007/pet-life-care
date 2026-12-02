"""Security middleware (headers, body-size cap, Origin guard) and in-memory rate limiting."""
from __future__ import annotations

import threading
import time
from collections import defaultdict, deque
from typing import Callable

from starlette.requests import Request
from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from .config import Env
from .utils.errors import AppError

MAX_JSON_BYTES = 100 * 1024
SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}


def error_body(code: str, message: str) -> dict:
    return {"error": {"code": code, "message": message}}


def client_ip(request: Request) -> str:
    # uvicorn's --proxy-headers (see Dockerfile) already resolves X-Forwarded-For when TRUST_PROXY > 0.
    return request.client.host if request.client else "unknown"


class SecurityHeadersMiddleware:
    """Equivalent of the former helmet() configuration."""

    def __init__(self, app: ASGIApp, env: Env) -> None:
        self.app, self.env = app, env

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            return await self.app(scope, receive, send)

        async def send_wrapper(message: Message) -> None:
            if message["type"] == "http.response.start":
                headers = message.setdefault("headers", [])
                existing = {k.lower() for k, _ in headers}
                extra = {
                    b"content-security-policy": b"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
                    b"x-content-type-options": b"nosniff",
                    b"referrer-policy": b"no-referrer",
                    b"x-frame-options": b"DENY",
                    # uploaded public images are loaded by the SPA origin
                    b"cross-origin-resource-policy": b"cross-origin",
                }
                if self.env.is_prod:
                    extra[b"strict-transport-security"] = b"max-age=15552000; includeSubDomains"
                for k, v in extra.items():
                    if k not in existing:
                        headers.append((k, v))
            await send(message)

        await self.app(scope, receive, send_wrapper)


class BodyLimitMiddleware:
    """Rejects JSON bodies over 100 kB (multipart uploads have their own limit in the media route)."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http" or scope["method"] in SAFE_METHODS:
            return await self.app(scope, receive, send)
        headers = {k.decode().lower(): v.decode() for k, v in scope["headers"]}
        if headers.get("content-type", "").startswith("multipart/"):
            return await self.app(scope, receive, send)
        too_large = JSONResponse(error_body("PAYLOAD_TOO_LARGE", "Request body too large"), status_code=413)
        length = headers.get("content-length")
        if length and length.isdigit() and int(length) > MAX_JSON_BYTES:
            return await too_large(scope, receive, send)

        received = 0
        exceeded = False

        async def limited_receive() -> Message:
            nonlocal received, exceeded
            message = await receive()
            if message["type"] == "http.request":
                received += len(message.get("body", b""))
                if received > MAX_JSON_BYTES:
                    exceeded = True
                    return {"type": "http.request", "body": b"", "more_body": False}
            return message

        started = False

        async def guarded_send(message: Message) -> None:
            nonlocal started
            if message["type"] == "http.response.start":
                started = True
            await send(message)

        await self.app(scope, limited_receive, guarded_send)
        if exceeded and not started:
            await too_large(scope, receive, send)


class OriginGuardMiddleware:
    """Rejects state-changing requests whose Origin is not on the allowlist (defence-in-depth CSRF layer)."""

    def __init__(self, app: ASGIApp, env: Env) -> None:
        self.app, self.allowed = app, set(env.cors_origins)

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] == "http" and scope["method"] not in SAFE_METHODS:
            origin = next((v.decode() for k, v in scope["headers"] if k.lower() == b"origin"), None)
            if origin and origin.rstrip("/") not in self.allowed:
                resp = JSONResponse(error_body("FORBIDDEN", "Origin not allowed"), status_code=403)
                return await resp(scope, receive, send)
        await self.app(scope, receive, send)


class RateLimiter:
    """Sliding-window limiter keyed by client IP (in-memory; use a shared store if you run several workers)."""

    def __init__(self, window_s: float, limit: int, message: str) -> None:
        self.window_s, self.limit, self.message = window_s, limit, message
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, key: str) -> bool:
        now = time.monotonic()
        with self._lock:
            q = self._hits[key]
            while q and now - q[0] > self.window_s:
                q.popleft()
            if len(q) >= self.limit:
                return False
            q.append(now)
            return True

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()

    def dependency(self) -> Callable[[Request], None]:
        def dep(request: Request) -> None:
            if not self.check(client_ip(request)):
                raise AppError(429, "RATE_LIMITED", self.message)
        return dep


class GlobalRateLimitMiddleware:
    def __init__(self, app: ASGIApp, limiter: RateLimiter) -> None:
        self.app, self.limiter = app, limiter

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] == "http":
            ip = scope["client"][0] if scope.get("client") else "unknown"
            if not self.limiter.check(ip):
                resp = JSONResponse(error_body("RATE_LIMITED", self.limiter.message), status_code=429)
                return await resp(scope, receive, send)
        await self.app(scope, receive, send)


MIN = 60.0
global_limiter = RateLimiter(15 * MIN, 600, "Too many requests, please slow down.")
login_limiter = RateLimiter(15 * MIN, 10, "Too many sign-in attempts. Try again in 15 minutes.")
public_write_limiter = RateLimiter(60 * MIN, 20, "Too many submissions from this network. Please try again later.")
lookup_limiter = RateLimiter(15 * MIN, 15, "Too many lookups. Please try again later.")
geocode_limiter = RateLimiter(MIN, 10, "Geocoding rate limit reached.")
password_reset_limiter = RateLimiter(60 * MIN, 5, "Too many reset requests.")

ALL_LIMITERS = (global_limiter, login_limiter, public_write_limiter, lookup_limiter, geocode_limiter, password_reset_limiter)
