"""Pydantic data contracts (validation at every boundary: forms, JSONL, CLI)."""
from __future__ import annotations

import re
from typing import Annotated, Literal, Union

from pydantic import BaseModel, Field, field_validator, model_validator

from .config import AUDIENCE_LEVELS, AUTHOR_TYPES, DOMAINS, PAIR_BASES, SUPPORTED_LOCALES

SLUG = re.compile(r"^[a-z0-9][a-z0-9_.\-]{0,78}$")


def _slug(v: str, what: str) -> str:
    if not SLUG.match(v):
        raise ValueError(f"{what} must be a lowercase slug (letters, digits, - _ .), got {v!r}")
    return v


class McqItem(BaseModel):
    id: str
    type: Literal["mcq"]
    question: str = Field(min_length=3)
    options: list[str] = Field(min_length=2)
    answer: int  # index into options; the predeclared key
    points: float = Field(default=1, gt=0)

    @model_validator(mode="after")
    def _check(self):
        if not 0 <= self.answer < len(self.options):
            raise ValueError(f"item {self.id}: answer index out of range")
        return self


class NumericItem(BaseModel):
    id: str
    type: Literal["numeric"]
    question: str = Field(min_length=3)
    answer: float
    tolerance: float = Field(default=0.0, ge=0)
    points: float = Field(default=1, gt=0)


class ShortTextItem(BaseModel):
    id: str
    type: Literal["short_text"]
    question: str = Field(min_length=3)
    accepted: list[str] = Field(min_length=1)
    match: Literal["exact", "contains_any"] = "exact"
    points: float = Field(default=1, gt=0)


class OpenItem(BaseModel):
    """Subjective: never auto-scored; queued for blinded human review."""
    id: str
    type: Literal["open"]
    question: str = Field(min_length=3)
    rubric: str = Field(min_length=3)
    points: float = Field(default=2, gt=0)


QuizItem = Annotated[Union[McqItem, NumericItem, ShortTextItem, OpenItem], Field(discriminator="type")]


class ConceptIn(BaseModel):
    id: str
    family_id: str
    source_id: str | None = None
    locale: str = "en"
    domain: str
    audience_level: str
    title: str = ""
    prompt: str = Field(min_length=10)
    reference_facts: list[str] = Field(min_length=1)
    quiz_items: list[QuizItem] = Field(min_length=1)
    rubric_version: str = "rubric-v1"
    source_license: str = Field(min_length=2)
    is_synthetic: bool = False

    @field_validator("id")
    @classmethod
    def _id(cls, v):
        return _slug(v, "id")

    @field_validator("family_id")
    @classmethod
    def _fam(cls, v):
        return _slug(v, "family_id")

    @field_validator("locale")
    @classmethod
    def _loc(cls, v):
        if v not in SUPPORTED_LOCALES:
            raise ValueError(f"locale must be one of {SUPPORTED_LOCALES}")
        return v

    @field_validator("domain")
    @classmethod
    def _dom(cls, v):
        if v not in DOMAINS:
            raise ValueError(f"domain must be one of {DOMAINS} (no medical/legal content in the initial dataset)")
        return v

    @field_validator("audience_level")
    @classmethod
    def _aud(cls, v):
        if v not in AUDIENCE_LEVELS:
            raise ValueError(f"audience_level must be one of {AUDIENCE_LEVELS}")
        return v

    @model_validator(mode="after")
    def _quiz(self):
        ids = [q.id for q in self.quiz_items]
        if len(set(ids)) != len(ids):
            raise ValueError("quiz item ids must be unique within a concept")
        if not any(q.type != "open" for q in self.quiz_items):
            raise ValueError("at least one objective (non-open) quiz item is required for the primary metric")
        return self


class CandidateIn(BaseModel):
    id: str
    concept_id: str
    text: str = Field(min_length=20)
    model_id: str = Field(min_length=1)
    model_version: str = ""
    condition: str | None = None
    author_type: str = "model"
    generation_config: dict = Field(default_factory=dict)
    provenance: dict = Field(default_factory=dict)

    @field_validator("id", "concept_id")
    @classmethod
    def _ids(cls, v):
        return _slug(v, "id")

    @field_validator("author_type")
    @classmethod
    def _author(cls, v):
        if v not in AUTHOR_TYPES:
            raise ValueError(f"author_type must be one of {AUTHOR_TYPES}")
        return v


class ReviewIn(BaseModel):
    candidate_id: str
    reviewer_id: str = Field(min_length=1, max_length=80)
    factual_errors: list[str] = Field(default_factory=list)
    accuracy_score: int = Field(ge=0, le=100)
    rubric_version: str = "rubric-v1"
    approval_status: Literal["approved", "rejected", "needs_changes"]
    notes: str = ""

    @model_validator(mode="after")
    def _consistent(self):
        if self.approval_status == "approved" and self.factual_errors:
            raise ValueError("cannot approve a candidate while listing factual errors; use needs_changes or rejected")
        return self


class PairIn(BaseModel):
    concept_id: str
    chosen_candidate_id: str
    rejected_candidate_id: str
    reviewer_id: str = Field(min_length=1, max_length=80)
    basis: str
    rationale: str = ""
    evidence: dict = Field(default_factory=dict)

    @field_validator("basis")
    @classmethod
    def _basis(cls, v):
        if v not in PAIR_BASES:
            raise ValueError(f"basis must be one of {PAIR_BASES}; quiz scores cannot be used as a preference label")
        return v

    @model_validator(mode="after")
    def _diff(self):
        if self.chosen_candidate_id == self.rejected_candidate_id:
            raise ValueError("chosen and rejected must differ")
        return self


class ExperimentIn(BaseModel):
    id: str
    name: str = Field(min_length=2)
    seed: int = 20270101
    concept_ids: list[str] = Field(min_length=1)
    reference_condition: str | None = None
    min_meaningful_effect: float | None = Field(default=None, gt=0)
    retention_delay_hours: int = Field(default=24, ge=0)
    is_demo: bool = False
    analysis_plan: str = ""
    join_code: str | None = Field(default=None, min_length=8, max_length=40)
    max_participants: int | None = Field(default=None, ge=1)
    participant_info: dict[str, str] = Field(default_factory=dict)

    @field_validator("id")
    @classmethod
    def _id(cls, v):
        return _slug(v, "id")


class ObservationIn(BaseModel):
    quiz_answers: dict[str, str | int | float]

    @field_validator("quiz_answers")
    @classmethod
    def _cap(cls, v):
        if len(v) > 50 or any(len(str(x)) > 2000 for x in v.values()):
            raise ValueError("answers too long or too many")
        return v

    naturalness_1_5: int = Field(ge=1, le=5)
    clarity_1_5: int = Field(ge=1, le=5)
    confidence_0_100: int = Field(ge=0, le=100)
    optional_feedback: str = Field(default="", max_length=2000)
