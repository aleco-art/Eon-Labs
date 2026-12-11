import random
from datetime import timedelta

import pytest

from app import pilot, service
from app.models import Participant, utcnow
from app.schemas import ExperimentIn, ObservationIn, ReviewIn
from tests.helpers import mk_cand, mk_concept

QUIZ4 = [{"id": f"q{i}", "type": "mcq", "question": f"Question {i}?", "options": ["no", "yes"], "answer": 1, "points": 1}
         for i in range(1, 5)]


def run_pilot(db, n_part=40, n_conc=3, ability_effect=True, seed=1, second_review=False):
    ids = []
    for i in range(n_conc):
        mk_concept(db, f"p{i}", quiz=QUIZ4)
        mk_cand(db, f"p{i}-a", f"p{i}", condition="base")
        mk_cand(db, f"p{i}-b", f"p{i}", condition="new")
        if second_review:
            for c in ("a", "b"):
                service.add_review(db, ReviewIn(candidate_id=f"p{i}-{c}", reviewer_id="rev-2", accuracy_score=92, approval_status="approved"))
        ids.append(f"p{i}")
    exp = service.create_experiment(db, ExperimentIn(id="pil", name="Pilot", concept_ids=ids, reference_condition="base",
                                                     min_meaningful_effect=10, retention_delay_hours=0))
    service.activate_experiment(db, exp)
    rng = random.Random(seed)
    for _ in range(n_part):
        p = service.join_experiment(db, exp, True)
        theta = rng.gauss(0, 1)
        while (a := service.next_assignment(db, p)):
            a.read_started_at = utcnow() - timedelta(seconds=60)
            service.finish_reading(a)
            a.read_finished_at = a.read_started_at + timedelta(seconds=rng.uniform(20, 60))
            ans = {}
            for q in QUIZ4:
                pr = 1 / (1 + 2.718 ** (-(2.6 * theta))) if ability_effect else 0.5
                ans[q["id"]] = 1 if rng.random() < pr else 0
            service.submit_observation(db, a, ObservationIn(quiz_answers=ans, naturalness_1_5=3, clarity_1_5=3, confidence_0_100=50))
    db.flush()
    return exp


def gate(r, name):
    return next(g for g in r["gate_results"] if g["gate"] == name)


def test_real_signal_passes_reliability_gates_but_missing_reviews_block_verdict(db):
    exp = run_pilot(db)
    r = pilot.build_pilot(db, exp)
    assert gate(r, "participants")["status"] == "pass" and gate(r, "completion")["status"] == "pass"
    assert gate(r, "quiz reliability")["status"] == "pass"
    assert gate(r, "reviewer coverage")["status"] == "fail"          # only one reviewer so far
    assert gate(r, "reviewer agreement")["status"] == "insufficient"
    assert r["verdict"].startswith("not ready") and r["sample_size"]["n_per_condition"] > 0
    assert r["respondents"] == {"p0": 40, "p1": 40, "p2": 40}


def test_second_reviews_fix_coverage_and_all_unanimous_kappa_is_not_faked(db):
    exp = run_pilot(db, second_review=True)
    r = pilot.build_pilot(db, exp)
    assert gate(r, "reviewer coverage")["status"] == "pass"
    # both reviewers approved everything: kappa is undefined, so the gate must say so rather than pass
    assert gate(r, "reviewer agreement")["status"] == "insufficient"
    assert r["reviewer_agreement"]["pairs"][0]["percent_agreement"] == 1.0


def test_noise_responses_fail_reliability_and_generate_actions(db):
    exp = run_pilot(db, ability_effect=False, seed=5)
    r = pilot.build_pilot(db, exp)
    assert gate(r, "quiz reliability")["status"] == "fail"
    assert any("low reliability" in a and "-v2" in a for a in r["actions"])


def test_too_small_pilot_is_insufficient_not_pass(db):
    exp = run_pilot(db, n_part=4)
    r = pilot.build_pilot(db, exp)
    assert gate(r, "participants")["status"] == "fail"
    assert gate(r, "quiz reliability")["status"] == "insufficient"
    assert all(v["alpha"] is None for v in r["reliability"].values())
    assert r["verdict"].startswith("not ready")


def test_empty_experiment_is_handled(db):
    mk_concept(db, "e0", quiz=QUIZ4)
    mk_cand(db, "e0-a", "e0", condition="base")
    mk_cand(db, "e0-b", "e0", condition="new")
    exp = service.create_experiment(db, ExperimentIn(id="empty", name="Empty one", concept_ids=["e0"]))
    service.activate_experiment(db, exp)
    r = pilot.build_pilot(db, exp)
    assert r["sample"]["participants"] == 0 and gate(r, "completion")["status"] == "insufficient"
    assert r["sample_size"] is None
    md = pilot.render_pilot_markdown(r)
    assert "not ready" in md and "Verdict" in md


def test_custom_gates_and_markdown(db):
    exp = run_pilot(db, n_part=24)
    r = pilot.build_pilot(db, exp, pilot.PilotGates(min_participants=20, min_respondents_per_concept=20))
    assert gate(r, "participants")["status"] == "pass"
    md = pilot.render_pilot_markdown(r)
    for needle in ("Quiz reliability per concept", "Item analysis", "Reviewer agreement", "Suggested n per condition", "Decision aid"):
        assert needle in md


def test_withdrawn_participants_are_excluded_and_counted(db):
    exp = run_pilot(db, n_part=6)
    pid = db.query(Participant).first().id
    service.withdraw_participant(db, pid)
    db.flush()
    r = pilot.build_pilot(db, exp)
    assert r["sample"]["withdrawn"] == 1 and r["sample"]["participants"] == 5
