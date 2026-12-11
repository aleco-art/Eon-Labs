"""Accounts (researchers, reviewers, admins) and the audit log. Participants have no accounts."""
from __future__ import annotations

import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from .config import ROLES
from .models import AuditEvent, User, utcnow
from .security import DUMMY_HASH, check_password_strength, hash_password, verify_password

USERNAME = re.compile(r"^[a-z0-9][a-z0-9_.\-]{2,40}$")


class AccountError(ValueError):
    pass


def audit(db: Session, actor: str, action: str, detail: str = "") -> None:
    db.add(AuditEvent(actor=actor or "-", action=action, detail=detail[:1000]))


def create_user(db: Session, username: str, password: str, role: str) -> User:
    username = username.strip().lower()
    if not USERNAME.match(username):
        raise AccountError("username must be 3-41 chars: lowercase letters, digits, . _ -")
    if role not in ROLES:
        raise AccountError(f"role must be one of {ROLES}")
    if db.get(User, username):
        raise AccountError("user already exists")
    check_password_strength(password, username)
    u = User(username=username, role=role, password_hash=hash_password(password))
    db.add(u)
    audit(db, "cli", "user_created", f"{username} ({role})")
    db.flush()
    return u


def set_password(db: Session, username: str, password: str) -> None:
    u = db.get(User, username.strip().lower())
    if not u:
        raise AccountError("unknown user")
    check_password_strength(password, u.username)
    u.password_hash = hash_password(password)
    audit(db, "cli", "password_changed", u.username)


def set_active(db: Session, username: str, active: bool) -> None:
    u = db.get(User, username.strip().lower())
    if not u:
        raise AccountError("unknown user")
    u.active = active
    audit(db, "cli", "user_enabled" if active else "user_disabled", u.username)


def authenticate(db: Session, username: str, password: str) -> User | None:
    """Constant-ish time: always runs one scrypt verification, whether or not the user exists."""
    u = db.get(User, (username or "").strip().lower())
    ok = verify_password(password or "", u.password_hash if u else DUMMY_HASH)
    if u and ok and u.active:
        u.last_login_at = utcnow()
        return u
    return None


def list_users(db: Session) -> list[User]:
    return list(db.scalars(select(User).order_by(User.username)))
