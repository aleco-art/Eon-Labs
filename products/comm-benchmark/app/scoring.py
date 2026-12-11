"""Objective quiz scoring against a predeclared key.

Open items are never scored here; they are returned as `pending_subjective`
so they can be queued for blinded human review.
"""
from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass, field

_ARTICLES = {"a", "an", "the", "el", "la", "los", "las", "un", "una"}


def normalize_text(s: object) -> str:
    s = unicodedata.normalize("NFKD", str(s)).lower()
    s = "".join(ch for ch in s if not unicodedata.combining(ch))
    s = re.sub(r"[^\w\s]", " ", s)
    words = [w for w in s.split() if w not in _ARTICLES]
    return " ".join(words)


def parse_number(raw: object) -> float | None:
    """Parse '3/4', '0.75', '0,75', '1e3', ' 12 '. Returns None if not numeric."""
    if isinstance(raw, bool):
        return None
    if isinstance(raw, (int, float)):
        return float(raw)
    s = str(raw).strip().replace(" ", "")
    if not s:
        return None
    if re.fullmatch(r"[+-]?\d+/\d+", s):
        a, b = s.split("/")
        return None if float(b) == 0 else float(a) / float(b)
    if s.count(",") == 1 and "." not in s:  # decimal comma (e.g. Spanish locale)
        s = s.replace(",", ".")
    s = s.replace(",", "")
    try:
        return float(s)
    except ValueError:
        return None


@dataclass
class ItemResult:
    item_id: str
    kind: str
    earned: float
    possible: float
    correct: bool | None  # None for subjective
    needs_review: bool = False


@dataclass
class QuizScore:
    objective_earned: float
    objective_possible: float
    score: float | None  # 0-100 over objective items; None if no objective items
    items: list[ItemResult] = field(default_factory=list)
    pending_subjective: list[dict] = field(default_factory=list)


def score_item(item: dict, response: object) -> ItemResult:
    kind, pts, iid = item["type"], float(item.get("points", 1)), item["id"]
    if kind == "open":
        return ItemResult(iid, kind, 0.0, pts, None, needs_review=True)
    answered = response is not None and str(response).strip() != ""
    ok = False
    if answered:
        if kind == "mcq":
            try:
                ok = int(response) == int(item["answer"])
            except (TypeError, ValueError):
                ok = False
        elif kind == "numeric":
            val = parse_number(response)
            ok = val is not None and abs(val - float(item["answer"])) <= float(item.get("tolerance", 0)) + 1e-12
        elif kind == "short_text":
            got = normalize_text(response)
            accepted = [normalize_text(a) for a in item["accepted"]]
            if item.get("match", "exact") == "contains_any":
                ok = any(a and a in got for a in accepted)
            else:
                ok = got in accepted
        else:
            raise ValueError(f"unknown quiz item type {kind!r}")
    return ItemResult(iid, kind, pts if ok else 0.0, pts, ok)


def score_quiz(quiz_items: list[dict], answers: dict) -> QuizScore:
    results, pending = [], []
    for item in quiz_items:
        raw = answers.get(item["id"])
        r = score_item(item, raw)
        results.append(r)
        if r.needs_review and raw is not None and str(raw).strip():
            pending.append({"item_id": item["id"], "answer_text": str(raw), "points_possible": r.possible})
    obj = [r for r in results if not r.needs_review]
    possible = sum(r.possible for r in obj)
    earned = sum(r.earned for r in obj)
    return QuizScore(earned, possible, (100.0 * earned / possible) if possible else None, results, pending)
