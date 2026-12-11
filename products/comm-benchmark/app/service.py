"""Experiment workflow logic shared by the web app, CLI and tests."""
from __future__ import annotations

import hashlib
import json
import secrets
from datetime import timedelta

from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from . import scoring
from .config import RANDOMIZATION_VERSION, get_settings, is_public
from .models import (
    Assignment, Candidate, Concept, Experiment, ExperimentConcept, Observation, Participant,
    PreferencePair, Review, SubjectiveItem, utcnow,
)
from .randomization import choose_candidate, concept_order
from .schemas import (
    CandidateIn, ConceptIn, ExperimentIn, ObservationIn, PairIn, ReviewIn,
)


class WorkflowError(ValueError):
    """A rule of the research protocol was violated (shown to the user as-is)."""


def canonical_hash(obj) -> str:
    return hashlib.sha256(json.dumps(obj, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def quiz_hash(quiz_items: list) -> str:
    return canonical_hash(quiz_items)


# ---------------------------------------------------------------- concepts
def upsert_concept(session: Session, data: ConceptIn) -> Concept:
    payload = data.model_dump()
    existing = session.get(Concept, data.id)
    if existing:
        locked = session.scalar(select(func.count()).select_from(Assignment).where(Assignment.concept_id == data.id))
        if locked and quiz_hash(existing.quiz_items) != quiz_hash(payload["quiz_items"]):
            raise WorkflowError("quiz items are frozen: participants already have assignments for this concept")
        for k, v in payload.items():
            setattr(existing, k, v)
        session.flush()
        return existing
    c = Concept(**payload)
    session.add(c)
    session.flush()
    return c


# -------------------------------------------------------------- candidates
def import_candidate(session: Session, data: CandidateIn) -> Candidate:
    if session.get(Concept, data.concept_id) is None:
        raise WorkflowError(f"unknown concept {data.concept_id!r}")
    existing = session.get(Candidate, data.id)
    if existing:
        if existing.text != data.text:
            raise WorkflowError(f"candidate {data.id!r} already exists with different text; use a new id")
        return existing
    # Candidates added after an experiment froze its arms are simply not part of it.
    cand = Candidate(
        id=data.id, concept_id=data.concept_id, text=data.text, model_id=data.model_id,
        model_version=data.model_version, condition=data.condition or data.model_id,
        author_type=data.author_type, generation_config=data.generation_config,
        provenance=data.provenance, review_status="pending",
    )
    session.add(cand)
    session.flush()
    return cand


def import_candidates_jsonl(session: Session, lines: list[str]) -> tuple[int, list[str]]:
    ok, errors = 0, []
    for i, line in enumerate(lines, 1):
        if not line.strip():
            continue
        try:
            import_candidate(session, CandidateIn(**json.loads(line)))
            ok += 1
        except Exception as e:  # report every bad line, keep going
            errors.append(f"line {i}: {e}")
    return ok, errors


def refresh_review_status(session: Session, cand: Candidate) -> str:
    reviews = session.scalars(select(Review).where(Review.candidate_id == cand.id)).all()
    approvals = {r.reviewer_id for r in reviews if r.approval_status == "approved"}
    if any(r.approval_status == "rejected" for r in reviews):
        status = "rejected"
    elif len(approvals) >= get_settings().required_approvals:
        status = "approved"
    else:
        status = "pending"
    cand.review_status = status
    return status


def add_review(session: Session, data: ReviewIn) -> Review:
    cand = session.get(Candidate, data.candidate_id)
    if cand is None:
        raise WorkflowError("unknown candidate")
    contributor = (cand.provenance or {}).get("contributor_id")
    if contributor and contributor == data.reviewer_id:
        raise WorkflowError("reviewers cannot review their own contributions")
    prev = session.scalar(select(Review).where(Review.candidate_id == data.candidate_id,
                                               Review.reviewer_id == data.reviewer_id))
    if prev:
        raise WorkflowError("this reviewer has already reviewed this candidate")
    r = Review(**data.model_dump())
    session.add(r)
    session.flush()
    refresh_review_status(session, cand)
    return r


def add_pair(session: Session, data: PairIn) -> PreferencePair:
    ch, rj = session.get(Candidate, data.chosen_candidate_id), session.get(Candidate, data.rejected_candidate_id)
    if not ch or not rj:
        raise WorkflowError("unknown candidate in pair")
    if ch.concept_id != data.concept_id or rj.concept_id != data.concept_id:
        raise WorkflowError("both candidates must belong to the pair's concept")
    p = PreferencePair(**data.model_dump(), approval_status="approved")
    session.add(p)
    session.flush()
    return p


# ------------------------------------------------------------- experiments
def create_experiment(session: Session, data: ExperimentIn) -> Experiment:
    if session.get(Experiment, data.id):
        raise WorkflowError(f"experiment {data.id!r} already exists")
    for cid in data.concept_ids:
        if session.get(Concept, cid) is None:
            raise WorkflowError(f"unknown concept {cid!r}")
    exp = Experiment(
        id=data.id, name=data.name, seed=data.seed, randomization_version=RANDOMIZATION_VERSION,
        reference_condition=data.reference_condition, min_meaningful_effect=data.min_meaningful_effect,
        retention_delay_hours=data.retention_delay_hours, is_demo=data.is_demo, analysis_plan=data.analysis_plan,
        join_code=data.join_code or (secrets.token_urlsafe(12) if is_public() else None),   # invite-only links when public
        max_participants=data.max_participants, participant_info=data.participant_info or None,
    )
    exp.concepts = [ExperimentConcept(concept_id=cid) for cid in dict.fromkeys(data.concept_ids)]
    session.add(exp)
    session.flush()
    return exp


def lock_analysis(session: Session, exp: Experiment) -> None:
    if exp.status != "draft":
        raise WorkflowError("analysis plan must be locked while the experiment is still a draft")
    if not exp.analysis_plan.strip() or exp.min_meaningful_effect is None or not exp.reference_condition:
        raise WorkflowError("lock requires an analysis plan, a reference condition and a minimum meaningful effect")
    exp.analysis_locked_at = utcnow()


def activate_experiment(session: Session, exp: Experiment) -> None:
    """Freeze quiz keys and arms. Only approved candidates take part."""
    if exp.status != "draft":
        raise WorkflowError("only draft experiments can be activated")
    for ec in exp.concepts:
        concept = session.get(Concept, ec.concept_id)
        cands = session.scalars(select(Candidate).where(
            Candidate.concept_id == ec.concept_id, Candidate.review_status == "approved")).all()
        if len(cands) < 2:
            raise WorkflowError(f"concept {ec.concept_id!r} needs >= 2 approved candidates (has {len(cands)})")
        if len({c.condition for c in cands}) < 2:
            raise WorkflowError(f"concept {ec.concept_id!r} needs candidates from >= 2 different conditions")
        ec.quiz_hash = quiz_hash(concept.quiz_items)
        ec.candidate_ids = sorted(c.id for c in cands)
    exp.status = "active"
    exp.activated_at = utcnow()


def close_experiment(exp: Experiment) -> None:
    exp.status = "closed"


# ------------------------------------------------------------ participants
def join_experiment(session: Session, exp: Experiment, consent: bool, simulated: bool = False) -> Participant:
    if exp.status != "active":
        raise WorkflowError("this experiment is not open for participation")
    if not consent:
        raise WorkflowError("explicit consent is required to participate")
    if exp.max_participants is not None:
        n = session.scalar(select(func.count()).select_from(Participant).where(
            Participant.experiment_id == exp.id, Participant.withdrawn_at.is_(None)))
        if n >= exp.max_participants:
            raise WorkflowError("this study has reached its number of participants; thank you for your interest")
    pid = "p-" + secrets.token_urlsafe(9).replace("_", "x").replace("-", "y").lower()
    p = Participant(id=pid, experiment_id=exp.id, is_simulated=simulated)
    session.add(p)
    session.flush()
    return p


def get_participant(session: Session, pid: str) -> Participant:
    p = session.get(Participant, pid)
    if p is None or p.withdrawn_at is not None:
        raise WorkflowError("unknown or withdrawn participant")
    return p


def next_assignment(session: Session, p: Participant) -> Assignment | None:
    """Return the participant's open assignment, or create one for the next unseen concept."""
    exp = session.get(Experiment, p.experiment_id)
    if exp.status != "active":
        raise WorkflowError("this experiment is not open for participation")
    mine = session.scalars(select(Assignment).where(Assignment.participant_id == p.id)).all()
    submitted = set(session.scalars(select(Observation.assignment_id).where(
        Observation.assignment_id.in_([a.id for a in mine] or [-1]))))
    for a in sorted(mine, key=lambda a: a.id):
        if a.id not in submitted:
            return a  # resume unfinished concept; never re-roll it
    done = {a.concept_id for a in mine}
    ecs = {ec.concept_id: ec for ec in exp.concepts}
    for cid in concept_order(exp.seed, exp.id, p.id, list(ecs)):
        if cid in done:
            continue
        for _attempt in range(5):  # retry on concurrent arrival-index collision
            idx = session.scalar(select(func.count()).select_from(Assignment).where(
                Assignment.experiment_id == exp.id, Assignment.concept_id == cid))
            cand_id = choose_candidate(exp.seed, exp.id, cid, idx, ecs[cid].candidate_ids)
            a = Assignment(participant_id=p.id, experiment_id=exp.id, concept_id=cid, candidate_id=cand_id,
                           randomization_version=exp.randomization_version, arrival_index=idx)
            try:
                with session.begin_nested():
                    session.add(a)
                    session.flush()
                return a
            except IntegrityError:
                continue
        raise WorkflowError("could not allocate an assignment; please retry")
    return None


def owned_assignment(session: Session, p: Participant, aid: int) -> Assignment:
    a = session.get(Assignment, aid)
    if a is None or a.participant_id != p.id:
        raise WorkflowError("assignment not found")
    return a


def start_reading(a: Assignment) -> None:
    if a.read_started_at is None:
        a.read_started_at = utcnow()


def finish_reading(a: Assignment) -> None:
    start_reading(a)
    if a.read_finished_at is None:
        a.read_finished_at = utcnow()


def reading_seconds(a: Assignment, cap: float = 3600.0) -> float:
    if a.read_started_at is None or a.read_finished_at is None:
        return 0.0
    return min(cap, max(0.0, (a.read_finished_at - a.read_started_at).total_seconds()))


def submit_observation(session: Session, a: Assignment, data: ObservationIn) -> tuple[Observation, bool]:
    """Idempotent: a second submission returns the stored observation and (obs, False)."""
    existing = session.get(Observation, a.id)
    if existing:
        return existing, False
    if a.read_finished_at is None:
        raise WorkflowError("please read the explanation before taking the quiz")
    concept = session.get(Concept, a.concept_id)
    ec = session.get(ExperimentConcept, (a.experiment_id, a.concept_id))
    if ec.quiz_hash and ec.quiz_hash != quiz_hash(concept.quiz_items):
        raise WorkflowError("quiz key changed after activation; refusing to score against an altered key")
    result = scoring.score_quiz(concept.quiz_items, {k: v for k, v in data.quiz_answers.items()})
    obs = Observation(
        assignment_id=a.id, quiz_answers=data.quiz_answers, quiz_score=result.score,
        naturalness_1_5=data.naturalness_1_5, clarity_1_5=data.clarity_1_5,
        confidence_0_100=data.confidence_0_100, reading_seconds=reading_seconds(a),
        optional_feedback=data.optional_feedback.strip(),
    )
    try:
        with session.begin_nested():
            session.add(obs)
            for item in result.pending_subjective:
                session.add(SubjectiveItem(assignment_id=a.id, **item))
            session.flush()
    except IntegrityError:  # lost a double-submit race
        return session.get(Observation, a.id), False
    return obs, True


def retention_available_at(session: Session, a: Assignment):
    obs = session.get(Observation, a.id)
    exp = session.get(Experiment, a.experiment_id)
    return obs.submitted_at + timedelta(hours=exp.retention_delay_hours) if obs else None


def submit_retention(session: Session, a: Assignment, answers: dict) -> tuple[Observation, bool]:
    obs = session.get(Observation, a.id)
    if obs is None:
        raise WorkflowError("complete the main assessment first")
    if obs.retention_submitted_at is not None:
        return obs, False
    if utcnow() < retention_available_at(session, a):
        raise WorkflowError("the delayed retention assessment is not available yet")
    concept = session.get(Concept, a.concept_id)
    obs.retention_score_nullable = scoring.score_quiz(concept.quiz_items, answers).score
    obs.retention_answers = answers
    obs.retention_submitted_at = utcnow()
    return obs, True


def score_subjective(session: Session, item_id: int, reviewer_id: str, points: float) -> SubjectiveItem:
    it = session.get(SubjectiveItem, item_id)
    if it is None:
        raise WorkflowError("unknown item")
    if points < 0 or points > it.points_possible:
        raise WorkflowError(f"points must be between 0 and {it.points_possible}")
    if it.scored_at is not None:
        raise WorkflowError("already scored")
    it.points_awarded, it.reviewer_id, it.scored_at = points, reviewer_id, utcnow()
    return it


def withdraw_participant(session: Session, pid: str) -> dict:
    """Withdrawal: delete all of the participant's responses; keep a tombstone (no data)."""
    p = session.get(Participant, pid)
    if p is None:
        raise WorkflowError("unknown participant")
    aids = list(session.scalars(select(Assignment.id).where(Assignment.participant_id == pid)))
    counts = {"assignments": len(aids)}
    if aids:
        counts["subjective_items"] = session.execute(delete(SubjectiveItem).where(SubjectiveItem.assignment_id.in_(aids))).rowcount
        counts["observations"] = session.execute(delete(Observation).where(Observation.assignment_id.in_(aids))).rowcount
        session.execute(delete(Assignment).where(Assignment.id.in_(aids)))
    p.withdrawn_at = utcnow()
    return counts
