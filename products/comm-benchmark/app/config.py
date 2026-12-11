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
AUTHOR_TYPES = ("human", "model", "synthetic-fixture")

# Preference-pair bases that a human reviewer may state. Quiz scores are NOT a
# valid basis: comprehension results and pairwise preference are different
# constructs and must not be converted automatically.
PAIR_BASES = ("reviewer_judgment", "accuracy_review", "pairwise_human_preference")

RANDOMIZATION_VERSION = "block-v1"


@dataclass(frozen=True)
class Settings:
    database_url: str
    researcher_token: str | None
    required_approvals: int
    target_reviews: int  # independent reviews to collect per candidate (>=2 for agreement metrics)
    min_n_per_condition: int
    min_concepts: int
    min_participants: int


def get_settings() -> Settings:
    return Settings(
        database_url=os.environ.get("COMM_BENCH_DATABASE_URL", "sqlite:///./data/benchmark.db"),
        researcher_token=os.environ.get("COMM_BENCH_RESEARCHER_TOKEN") or None,
        required_approvals=int(os.environ.get("COMM_BENCH_REQUIRED_APPROVALS", "1")),
        target_reviews=int(os.environ.get("COMM_BENCH_TARGET_REVIEWS", os.environ.get("COMM_BENCH_REQUIRED_APPROVALS", "1"))),
        # Below these thresholds results are always labelled exploratory.
        min_n_per_condition=int(os.environ.get("COMM_BENCH_MIN_N", "30")),
        min_concepts=int(os.environ.get("COMM_BENCH_MIN_CONCEPTS", "6")),
        min_participants=int(os.environ.get("COMM_BENCH_MIN_PARTICIPANTS", "20")),
    )
