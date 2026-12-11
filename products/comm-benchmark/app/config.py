"""Runtime configuration and shared constants.

Settings are read from the environment on every call so tests (and the CLI)
can change them without re-importing modules.
"""
from __future__ import annotations

import os
from dataclasses import dataclass

APP_VERSION = "0.1.0"

# Extensible vocabularies. Add "es" locale text without code changes elsewhere.
SUPPORTED_LOCALES = ("en", "es")
DOMAINS = ("mathematics", "physics", "economics", "computer_science", "general_science")
AUDIENCE_LEVELS = ("beginner", "intermediate", "advanced")
ROLES = ("admin", "researcher", "reviewer")
AUTHOR_TYPES = ("human", "model", "synthetic-fixture")

# Preference-pair bases that a human reviewer may state. Quiz scores are NOT a
# valid basis: comprehension results and pairwise preference are different
# constructs and must not be converted automatically.
PAIR_BASES = ("reviewer_judgment", "accuracy_review", "pairwise_human_preference")

RANDOMIZATION_VERSION = "block-v1"


@dataclass(frozen=True)
class Settings:
    database_url: str
    mode: str  # 'local' (no login, loopback only) | 'public' (login, CSRF/origin checks, secure cookies; fail-closed)
    secret_key: str | None
    allowed_hosts: tuple[str, ...]
    max_body_bytes: int
    session_hours: int
    login_max_attempts: int
    login_window_seconds: int
    join_max_per_hour: int
    required_approvals: int
    target_reviews: int  # independent reviews to collect per candidate (>=2 for agreement metrics)
    min_n_per_condition: int
    min_concepts: int
    min_participants: int


def is_public(settings: "Settings | None" = None) -> bool:
    return (settings or get_settings()).mode == "public"


def get_settings() -> Settings:
    return Settings(
        database_url=os.environ.get("COMM_BENCH_DATABASE_URL", "sqlite:///./data/benchmark.db"),
        mode=os.environ.get("COMM_BENCH_MODE", "local").strip().lower(),
        secret_key=os.environ.get("COMM_BENCH_SECRET_KEY") or None,
        allowed_hosts=tuple(h.strip() for h in os.environ.get(
            "COMM_BENCH_ALLOWED_HOSTS", "localhost,127.0.0.1,[::1],testserver").split(",") if h.strip()),
        max_body_bytes=int(os.environ.get("COMM_BENCH_MAX_BODY_BYTES", "2000000")),
        session_hours=int(os.environ.get("COMM_BENCH_SESSION_HOURS", "8")),
        login_max_attempts=int(os.environ.get("COMM_BENCH_LOGIN_MAX_ATTEMPTS", "5")),
        login_window_seconds=int(os.environ.get("COMM_BENCH_LOGIN_WINDOW_SECONDS", "900")),
        join_max_per_hour=int(os.environ.get("COMM_BENCH_JOIN_MAX_PER_HOUR", "30")),
        required_approvals=int(os.environ.get("COMM_BENCH_REQUIRED_APPROVALS", "1")),
        target_reviews=int(os.environ.get("COMM_BENCH_TARGET_REVIEWS", os.environ.get("COMM_BENCH_REQUIRED_APPROVALS", "1"))),
        # Below these thresholds results are always labelled exploratory.
        min_n_per_condition=int(os.environ.get("COMM_BENCH_MIN_N", "30")),
        min_concepts=int(os.environ.get("COMM_BENCH_MIN_CONCEPTS", "6")),
        min_participants=int(os.environ.get("COMM_BENCH_MIN_PARTICIPANTS", "20")),
    )
