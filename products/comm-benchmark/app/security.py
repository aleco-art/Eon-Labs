"""Security building blocks: password hashing, rate limiting, request-hardening middleware.

Threat model and limits are in research/security.md. Summary of what is here:
* scrypt password hashes (stdlib), constant-time verification, dummy hash for unknown users
* sliding-window rate limiter (in-memory, per process)
* middleware: body-size cap, same-origin check for state-changing requests, security headers
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import os
import secrets
import time
from collections import defaultdict, deque
from urllib.parse import urlparse

from starlette.responses import PlainTextResponse

MIN_PASSWORD_LENGTH = 12
_SCRYPT = dict(n=2 ** 14, r=8, p=1, dklen=32)


class WeakPassword(ValueError):
    pass


def check_password_strength(pw: str, username: str = "") -> None:
    if len(pw) < MIN_PASSWORD_LENGTH:
        raise WeakPassword(f"password must be at least {MIN_PASSWORD_LENGTH} characters")
    if username and username.lower() in pw.lower():
        raise WeakPassword("password must not contain the username")
    if len(set(pw)) < 5:
        raise WeakPassword("password is too repetitive")


def hash_password(pw: str) -> str:
    salt = os.urandom(16)
    dk = hashlib.scrypt(pw.encode(), salt=salt, **_SCRYPT)
    return "scrypt$%d$%d$%d$%s$%s" % (_SCRYPT["n"], _SCRYPT["r"], _SCRYPT["p"],
                                       base64.b64encode(salt).decode(), base64.b64encode(dk).decode())


def verify_password(pw: str, stored: str) -> bool:
    try:
        scheme, n, r, p, salt, dk = stored.split("$")
        if scheme != "scrypt":
            return False
        calc = hashlib.scrypt(pw.encode(), salt=base64.b64decode(salt), n=int(n), r=int(r), p=int(p),
                              dklen=len(base64.b64decode(dk)))
        return hmac.compare_digest(calc, base64.b64decode(dk))
    except Exception:
        return False


DUMMY_HASH = hash_password(secrets.token_hex(8))  # verified against when the user does not exist (timing)


class RateLimiter:
    """Allow at most `limit` events per `window` seconds per key. In-memory, per process."""

    def __init__(self, limit: int, window: float, clock=time.monotonic):
        self.limit, self.window, self.clock = limit, window, clock
        self.events: dict[str, deque] = defaultdict(deque)

    def _prune(self, key: str) -> deque:
        q, now = self.events[key], self.clock()
        while q and now - q[0] > self.window:
            q.popleft()
        return q

    def blocked(self, key: str) -> bool:
        return len(self._prune(key)) >= self.limit

    def hit(self, key: str) -> None:
        self._prune(key).append(self.clock())

    def reset(self, key: str) -> None:
        self.events.pop(key, None)

    def retry_after(self, key: str) -> int:
        q = self._prune(key)
        return max(1, int(self.window - (self.clock() - q[0]))) if q else 0


def client_key(request) -> str:
    return request.client.host if request.client else "unknown"


SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}

CSP = ("default-src 'none'; style-src 'self'; img-src 'self' data:; font-src 'self'; form-action 'self'; "
       "base-uri 'none'; frame-ancestors 'none'; connect-src 'self'")


class SecurityMiddleware:
    """Pure-ASGI middleware: body cap, same-origin check on unsafe methods, response headers."""

    def __init__(self, app, public: bool, max_body: int, hsts: bool):
        self.app, self.public, self.max_body, self.hsts = app, public, max_body, hsts

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        headers = {k.decode().lower(): v.decode("latin-1") for k, v in scope["headers"]}
        method = scope["method"]
        deny = None
        try:
            if int(headers.get("content-length", "0")) > self.max_body:
                deny = PlainTextResponse("request too large", 413)
        except ValueError:
            deny = PlainTextResponse("bad content-length", 400)
        if deny is None and method not in SAFE_METHODS and not self._same_origin(headers):
            deny = PlainTextResponse("cross-site request blocked", 403)
        if deny is not None:
            return await deny(scope, receive, self._wrap(send))
        return await self.app(scope, receive, self._wrap(send))

    def _same_origin(self, h: dict) -> bool:
        """CSRF defence for unsafe methods. Fetch Metadata first (set by the browser, not by page scripts),
        then Origin/Referer. Note: browsers legitimately send `Origin: null` on same-site form posts when
        the page's referrer policy is no-referrer, so "null" alone is only rejected when there is no
        Fetch Metadata to vouch for the request."""
        site = h.get("sec-fetch-site")
        if site in ("cross-site", "same-site"):
            return False
        host, origin = h.get("host", ""), h.get("origin")
        if origin and origin != "null" and urlparse(origin).netloc != host:
            return False
        if site in ("same-origin", "none"):
            return True
        # No Fetch Metadata (old browser, script, test client).
        if origin == "null":
            return False
        src = origin or h.get("referer")
        if not src:
            # Browsers send Origin on every POST. No Origin at all is not a browser form post: allowed in
            # local mode (scripts, tests), refused in public mode.
            return not self.public
        return urlparse(src).netloc == host

    def _wrap(self, send):
        async def inner(message):
            if message["type"] == "http.response.start":
                hdrs = [(k, v) for k, v in message.get("headers", [])]
                names = {k.lower() for k, _ in hdrs}
                add = {b"content-security-policy": CSP.encode(), b"x-content-type-options": b"nosniff",
                       b"referrer-policy": b"same-origin", b"x-frame-options": b"DENY",
                       b"permissions-policy": b"camera=(), microphone=(), geolocation=()",
                       b"cross-origin-opener-policy": b"same-origin"}
                if b"cache-control" not in names:
                    add[b"cache-control"] = b"no-store"
                if self.hsts:
                    add[b"strict-transport-security"] = b"max-age=31536000; includeSubDomains"
                hdrs += [(k, v) for k, v in add.items() if k not in names]
                message = dict(message, headers=hdrs)
            await send(message)
        return inner
