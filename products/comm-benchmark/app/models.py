"""SQLAlchemy models. Names follow the data contracts in the handoff."""
from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import (
    JSON, Boolean, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class Base(DeclarativeBase):
    pass


class Concept(Base):
    __tablename__ = "concepts"
    id: Mapped[str] = mapped_column(String(80), primary_key=True)
    family_id: Mapped[str] = mapped_column(String(80), index=True)
    source_id: Mapped[str | None] = mapped_column(String(120), nullable=True)  # for source-level leakage control
    locale: Mapped[str] = mapped_column(String(10), default="en")
    domain: Mapped[str] = mapped_column(String(40))
    audience_level: Mapped[str] = mapped_column(String(20))
    title: Mapped[str] = mapped_column(String(200), default="")
    prompt: Mapped[str] = mapped_column(Text)
    reference_facts: Mapped[list] = mapped_column(JSON, default=list)
    quiz_items: Mapped[list] = mapped_column(JSON, default=list)
    rubric_version: Mapped[str] = mapped_column(String(40), default="rubric-v1")
    source_license: Mapped[str] = mapped_column(String(200))
    is_synthetic: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    candidates: Mapped[list["Candidate"]] = relationship(back_populates="concept")


class FamilySplit(Base):
    """Train/dev/test split decided per concept *family* (and linked sources)."""
    __tablename__ = "family_splits"
    family_id: Mapped[str] = mapped_column(String(80), primary_key=True)
    split: Mapped[str] = mapped_column(String(10))  # train | dev | test
    locked: Mapped[bool] = mapped_column(Boolean, default=False)
    assigned_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)


class Candidate(Base):
    __tablename__ = "candidates"
    id: Mapped[str] = mapped_column(String(80), primary_key=True)
    concept_id: Mapped[str] = mapped_column(ForeignKey("concepts.id"), index=True)
    text: Mapped[str] = mapped_column(Text)
    model_id: Mapped[str] = mapped_column(String(120))
    model_version: Mapped[str] = mapped_column(String(120), default="")
    condition: Mapped[str] = mapped_column(String(120))  # e.g. baseline | prompt-only | post-trained
    author_type: Mapped[str] = mapped_column(String(30), default="model")
    generation_config: Mapped[dict] = mapped_column(JSON, default=dict)
    provenance: Mapped[dict] = mapped_column(JSON, default=dict)
    review_status: Mapped[str] = mapped_column(String(20), default="pending")  # pending|approved|rejected
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    concept: Mapped[Concept] = relationship(back_populates="candidates")
    reviews: Mapped[list["Review"]] = relationship(back_populates="candidate")


class Review(Base):
    """Factual-accuracy review. Deliberately independent of participant preference."""
    __tablename__ = "reviews"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    candidate_id: Mapped[str] = mapped_column(ForeignKey("candidates.id"), index=True)
    reviewer_id: Mapped[str] = mapped_column(String(80))
    factual_errors: Mapped[list] = mapped_column(JSON, default=list)  # list[str]
    accuracy_score: Mapped[int] = mapped_column(Integer)  # 0-100
    rubric_version: Mapped[str] = mapped_column(String(40))
    approval_status: Mapped[str] = mapped_column(String(20))  # approved | rejected | needs_changes
    notes: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    candidate: Mapped[Candidate] = relationship(back_populates="reviews")
    __table_args__ = (UniqueConstraint("candidate_id", "reviewer_id", name="uq_review_once"),)


class PreferencePair(Base):
    """Human-judged chosen/rejected pair. Never derived automatically from quiz scores."""
    __tablename__ = "preference_pairs"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    concept_id: Mapped[str] = mapped_column(ForeignKey("concepts.id"), index=True)
    chosen_candidate_id: Mapped[str] = mapped_column(ForeignKey("candidates.id"))
    rejected_candidate_id: Mapped[str] = mapped_column(ForeignKey("candidates.id"))
    reviewer_id: Mapped[str] = mapped_column(String(80))
    basis: Mapped[str] = mapped_column(String(40))
    rationale: Mapped[str] = mapped_column(Text, default="")
    evidence: Mapped[dict] = mapped_column(JSON, default=dict)  # context only, never a label
    approval_status: Mapped[str] = mapped_column(String(20), default="pending")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)


class Experiment(Base):
    __tablename__ = "experiments"
    id: Mapped[str] = mapped_column(String(80), primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    seed: Mapped[int] = mapped_column(Integer)
    randomization_version: Mapped[str] = mapped_column(String(20))
    status: Mapped[str] = mapped_column(String(20), default="draft")  # draft|active|closed
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)
    primary_metric: Mapped[str] = mapped_column(String(40), default="quiz_score")
    reference_condition: Mapped[str | None] = mapped_column(String(120), nullable=True)
    min_meaningful_effect: Mapped[float | None] = mapped_column(Float, nullable=True)  # quiz points (0-100)
    retention_delay_hours: Mapped[int] = mapped_column(Integer, default=24)
    analysis_locked_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    analysis_plan: Mapped[str] = mapped_column(Text, default="")
    join_code: Mapped[str | None] = mapped_column(String(40), nullable=True)  # invite secret in the participant link
    max_participants: Mapped[int | None] = mapped_column(Integer, nullable=True)
    participant_info: Mapped[dict | None] = mapped_column(JSON, nullable=True)  # contact, compensation, minutes, debrief
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    activated_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    concepts: Mapped[list["ExperimentConcept"]] = relationship(back_populates="experiment", cascade="all, delete-orphan")


class ExperimentConcept(Base):
    __tablename__ = "experiment_concepts"
    experiment_id: Mapped[str] = mapped_column(ForeignKey("experiments.id"), primary_key=True)
    concept_id: Mapped[str] = mapped_column(ForeignKey("concepts.id"), primary_key=True)
    quiz_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)  # frozen at activation
    candidate_ids: Mapped[list] = mapped_column(JSON, default=list)  # frozen at activation
    experiment: Mapped[Experiment] = relationship(back_populates="concepts")


class Participant(Base):
    __tablename__ = "participants"
    id: Mapped[str] = mapped_column(String(40), primary_key=True)  # pseudonymous token; no PII stored
    experiment_id: Mapped[str] = mapped_column(ForeignKey("experiments.id"), index=True)
    consented_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    withdrawn_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=False)


class Assignment(Base):
    __tablename__ = "assignments"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    participant_id: Mapped[str] = mapped_column(ForeignKey("participants.id"), index=True)  # pseudonymous_participant_id
    experiment_id: Mapped[str] = mapped_column(ForeignKey("experiments.id"), index=True)
    concept_id: Mapped[str] = mapped_column(ForeignKey("concepts.id"))
    candidate_id: Mapped[str] = mapped_column(ForeignKey("candidates.id"))
    assigned_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    randomization_version: Mapped[str] = mapped_column(String(20))
    arrival_index: Mapped[int] = mapped_column(Integer)  # position within (experiment, concept)
    read_started_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    read_finished_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    __table_args__ = (
        UniqueConstraint("participant_id", "experiment_id", "concept_id", name="uq_one_candidate_per_concept"),
        UniqueConstraint("experiment_id", "concept_id", "arrival_index", name="uq_arrival_slot"),
    )


class Observation(Base):
    __tablename__ = "observations"
    assignment_id: Mapped[int] = mapped_column(ForeignKey("assignments.id"), primary_key=True)
    quiz_answers: Mapped[dict] = mapped_column(JSON, default=dict)
    quiz_score: Mapped[float | None] = mapped_column(Float, nullable=True)  # objective items only, 0-100
    naturalness_1_5: Mapped[int] = mapped_column(Integer)
    clarity_1_5: Mapped[int] = mapped_column(Integer)
    confidence_0_100: Mapped[int] = mapped_column(Integer)
    reading_seconds: Mapped[float] = mapped_column(Float)
    optional_feedback: Mapped[str] = mapped_column(Text, default="")
    retention_score_nullable: Mapped[float | None] = mapped_column(Float, nullable=True)
    retention_answers: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    submitted_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    retention_submitted_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)


class SubjectiveItem(Base):
    """Open-ended answer queued for blinded human scoring (reviewer never sees the condition)."""
    __tablename__ = "subjective_items"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    assignment_id: Mapped[int] = mapped_column(ForeignKey("assignments.id"), index=True)
    item_id: Mapped[str] = mapped_column(String(40))
    answer_text: Mapped[str] = mapped_column(Text)
    points_possible: Mapped[float] = mapped_column(Float)
    points_awarded: Mapped[float | None] = mapped_column(Float, nullable=True)
    reviewer_id: Mapped[str | None] = mapped_column(String(80), nullable=True)
    scored_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    __table_args__ = (UniqueConstraint("assignment_id", "item_id", name="uq_subjective_once"),)


class User(Base):
    """Researcher / reviewer / admin account. Participants never have accounts."""
    __tablename__ = "users"
    username: Mapped[str] = mapped_column(String(80), primary_key=True)
    role: Mapped[str] = mapped_column(String(20))  # admin | researcher | reviewer
    password_hash: Mapped[str] = mapped_column(String(300))
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)


class AuditEvent(Base):
    """Who did what: logins, data exports, experiment state changes, withdrawals."""
    __tablename__ = "audit_events"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, index=True)
    actor: Mapped[str] = mapped_column(String(80))
    action: Mapped[str] = mapped_column(String(60), index=True)
    detail: Mapped[str] = mapped_column(Text, default="")
