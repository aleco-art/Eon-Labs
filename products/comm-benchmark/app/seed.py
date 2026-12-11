"""Fixture loading and the clearly-labelled null-effect simulator.

Everything created here is synthetic. The simulator gives *every* condition the
same success probability, so any "difference" in its output is pure noise and
the output cannot be mistaken for a finding.
"""
from __future__ import annotations

import json
import random
from datetime import timedelta
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from . import service
from .models import Candidate, Concept, Experiment, utcnow
from .schemas import CandidateIn, ConceptIn, ExperimentIn, ObservationIn, ReviewIn

FIXTURE_DIR = Path(__file__).resolve().parent.parent / "fixtures"
FIXTURE_REVIEWER = "synthetic-fixture-reviewer"
DEMO_EXPERIMENT_ID = "demo-simulated"


def load_fixtures(session: Session, fixture_dir: Path = FIXTURE_DIR) -> dict:
    concepts = json.loads((fixture_dir / "concepts.json").read_text())
    for c in concepts:
        service.upsert_concept(session, ConceptIn(**c))
    ok, errors = service.import_candidates_jsonl(session, (fixture_dir / "candidates.jsonl").read_text().splitlines())
    if errors:
        raise ValueError("; ".join(errors))
    return {"concepts": len(concepts), "candidates": ok}


def auto_review_synthetic(session: Session) -> int:
    """Mark synthetic-fixture candidates approved so the demo can run.

    These are NOT real expert reviews; the reviewer id and notes say so.
    """
    n = 0
    for cand in session.scalars(select(Candidate).where(Candidate.author_type == "synthetic-fixture")):
        if cand.review_status == "approved":
            continue
        service.add_review(session, ReviewIn(
            candidate_id=cand.id, reviewer_id=FIXTURE_REVIEWER, accuracy_score=100, approval_status="approved",
            notes="SYNTHETIC auto-approval for demo/testing only. Not a real factual review."))
        n += 1
    return n


def create_demo_experiment(session: Session, concept_ids: list[str] | None = None, seed: int = 7) -> Experiment:
    if concept_ids is None:
        concept_ids = [c.id for c in session.scalars(select(Concept).where(Concept.is_synthetic.is_(True)).order_by(Concept.id))]
    exp = service.create_experiment(session, ExperimentIn(
        id=DEMO_EXPERIMENT_ID, name="DEMO (simulated participants, null effect)", seed=seed, concept_ids=concept_ids,
        reference_condition="fixture-baseline", min_meaningful_effect=10, retention_delay_hours=0, is_demo=True,
        analysis_plan="Demo only. No hypothesis; simulator applies the same success probability to every condition."))
    service.activate_experiment(session, exp)
    return exp


def _answer(item: dict, rng: random.Random, p_correct: float):
    t = item["type"]
    good = rng.random() < p_correct
    if t == "mcq":
        wrong = [i for i in range(len(item["options"])) if i != item["answer"]]
        return item["answer"] if good else rng.choice(wrong)
    if t == "numeric":
        return item["answer"] if good else item["answer"] + rng.choice([-2, -1, 1, 2]) + 0.5
    if t == "short_text":
        return item["accepted"][0] if good else "not sure"
    return "SIMULATED open-ended answer."


def simulate_participants(session: Session, exp: Experiment, n: int, seed: int = 99, p_correct: float = 0.6) -> int:
    if not exp.is_demo:
        raise service.WorkflowError("refusing to simulate participants for a non-demo experiment")
    rng = random.Random(seed)
    done = 0
    for _ in range(n):
        p = service.join_experiment(session, exp, consent=True, simulated=True)
        while True:
            a = service.next_assignment(session, p)
            if a is None:
                break
            concept = session.get(Concept, a.concept_id)
            t0 = utcnow() - timedelta(seconds=300)
            a.read_started_at, a.read_finished_at = t0, t0 + timedelta(seconds=rng.uniform(15, 90))
            answers = {q["id"]: _answer(q, rng, p_correct) for q in concept.quiz_items}
            service.submit_observation(session, a, ObservationIn(
                quiz_answers=answers, naturalness_1_5=rng.randint(2, 5), clarity_1_5=rng.randint(2, 5),
                confidence_0_100=rng.randint(30, 95), optional_feedback=""))
        done += 1
    return done
