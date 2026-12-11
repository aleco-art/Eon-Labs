from datetime import timedelta

import pytest

from app import seed, service
from app.db import init_db, make_engine, make_session_factory
from app.models import Assignment, Concept, Observation, SubjectiveItem, utcnow
from app.schemas import ConceptIn, ExperimentIn, ObservationIn, ReviewIn
from app.service import WorkflowError
from tests.helpers import QUIZ, mk_cand, mk_concept


def two_arm_experiment(db, n_concepts=2, **kw):
    ids = []
    for i in range(n_concepts):
        mk_concept(db, f"w{i}")
        mk_cand(db, f"w{i}-a", f"w{i}", condition="base")
        mk_cand(db, f"w{i}-b", f"w{i}", condition="new")
        ids.append(f"w{i}")
    exp = service.create_experiment(db, ExperimentIn(id="e1", name="Exp one", concept_ids=ids, reference_condition="base",
                                                     min_meaningful_effect=10, retention_delay_hours=kw.get("delay", 0)))
    service.activate_experiment(db, exp)
    return exp


def finish(db, p, a, answers=None):
    service.start_reading(a)
    service.finish_reading(a)
    return service.submit_observation(db, a, ObservationIn(
        quiz_answers=answers or {"q1": 1, "q2": "4"}, naturalness_1_5=4, clarity_1_5=4, confidence_0_100=60))


# ------------------------------------------------------------------ review policy
def test_review_threshold_rejection_and_self_review(db, monkeypatch):
    mk_concept(db, "r")
    c = mk_cand(db, "r1", "r", approved=False, contributor="author-1")
    with pytest.raises(WorkflowError):
        service.add_review(db, ReviewIn(candidate_id="r1", reviewer_id="author-1", accuracy_score=90, approval_status="approved"))
    monkeypatch.setenv("COMM_BENCH_REQUIRED_APPROVALS", "2")
    service.add_review(db, ReviewIn(candidate_id="r1", reviewer_id="a", accuracy_score=90, approval_status="approved"))
    assert c.review_status == "pending"                       # one approval is not enough
    service.add_review(db, ReviewIn(candidate_id="r1", reviewer_id="b", accuracy_score=92, approval_status="approved"))
    assert c.review_status == "approved"
    service.add_review(db, ReviewIn(candidate_id="r1", reviewer_id="c", accuracy_score=20, approval_status="rejected",
                                    factual_errors=["wrong"]))
    assert c.review_status == "rejected"                      # any rejection vetoes
    with pytest.raises(WorkflowError):
        service.add_review(db, ReviewIn(candidate_id="r1", reviewer_id="a", accuracy_score=90, approval_status="approved"))


def test_cannot_approve_while_listing_errors():
    with pytest.raises(ValueError):
        ReviewIn(candidate_id="x", reviewer_id="a", accuracy_score=50, approval_status="approved", factual_errors=["bad"])


# ------------------------------------------------------------------ activation & quiz key
def test_activation_needs_two_approved_candidates_from_two_conditions(db):
    mk_concept(db, "s")
    mk_cand(db, "s1", "s", condition="base")
    mk_cand(db, "s2", "s", condition="base")
    exp = service.create_experiment(db, ExperimentIn(id="e0", name="E zero", concept_ids=["s"]))
    with pytest.raises(WorkflowError, match="different conditions"):
        service.activate_experiment(db, exp)
    mk_cand(db, "s3", "s", condition="new", approved=False)
    with pytest.raises(WorkflowError):                        # unapproved candidates do not count
        service.activate_experiment(db, exp)


def test_quiz_key_frozen_once_assignments_exist(db):
    exp = two_arm_experiment(db, 1)
    p = service.join_experiment(db, exp, True)
    service.next_assignment(db, p)
    changed = [dict(QUIZ[0], answer=0), QUIZ[1]]
    with pytest.raises(WorkflowError, match="frozen"):
        service.upsert_concept(db, ConceptIn(id="w0", family_id="fam-w0", domain="mathematics", audience_level="beginner",
                                             prompt="Explain this thing to me please.", reference_facts=["A fact."],
                                             quiz_items=changed, source_license="CC0"))
    # editing non-key fields is still allowed
    service.upsert_concept(db, ConceptIn(id="w0", family_id="fam-w0", domain="mathematics", audience_level="beginner",
                                         prompt="Explain this thing to me please, kindly.", reference_facts=["A fact."],
                                         quiz_items=QUIZ, source_license="CC0"))


def test_tampered_key_refuses_to_score(db):
    exp = two_arm_experiment(db, 1)
    p = service.join_experiment(db, exp, True)
    a = service.next_assignment(db, p)
    db.get(Concept, "w0").quiz_items = [QUIZ[0]]      # key edited behind the service's back
    with pytest.raises(WorkflowError, match="quiz key changed"):
        finish(db, p, a)


# ------------------------------------------------------------------ assignments
def test_one_candidate_per_concept_per_participant_and_resume(db):
    exp = two_arm_experiment(db, 3)
    p = service.join_experiment(db, exp, True)
    a1 = service.next_assignment(db, p)
    assert service.next_assignment(db, p).id == a1.id         # unfinished concept is resumed, never re-rolled
    finish(db, p, a1)
    seen = {a1.concept_id}
    for _ in range(2):
        a = service.next_assignment(db, p)
        assert a.concept_id not in seen
        seen.add(a.concept_id)
        finish(db, p, a)
    assert service.next_assignment(db, p) is None
    rows = db.query(Assignment).filter_by(participant_id=p.id).all()
    assert len({r.concept_id for r in rows}) == len(rows) == 3


def test_assignments_reproducible_across_independent_databases(tmp_path):
    outcomes = []
    for suffix in ("one", "two"):
        engine = make_engine(f"sqlite:///{tmp_path / suffix}.db")
        init_db(engine)
        s = make_session_factory(engine)()
        exp = two_arm_experiment(s, 2)
        got = {}
        for _ in range(8):
            p = service.join_experiment(s, exp, True)
            while (a := service.next_assignment(s, p)):
                got[(a.concept_id, a.arrival_index)] = a.candidate_id
                finish(s, p, a)
        outcomes.append(got)
        s.close()
    assert outcomes[0] == outcomes[1] and len(outcomes[0]) == 16
    for cid in ("w0", "w1"):                                    # balanced: 4 vs 4
        arms = [v for (c, _), v in outcomes[0].items() if c == cid]
        assert abs(arms.count(f"{cid}-a") - arms.count(f"{cid}-b")) <= 1


def test_consent_required_and_experiment_must_be_active(db):
    mk_concept(db, "z")
    mk_cand(db, "z1", "z", condition="base")
    mk_cand(db, "z2", "z", condition="new")
    exp = service.create_experiment(db, ExperimentIn(id="e9", name="Draft one", concept_ids=["z"]))
    with pytest.raises(WorkflowError):
        service.join_experiment(db, exp, True)                  # still a draft
    service.activate_experiment(db, exp)
    with pytest.raises(WorkflowError, match="consent"):
        service.join_experiment(db, exp, False)


# ------------------------------------------------------------------ observations
def test_duplicate_submission_is_ignored_first_wins(db):
    exp = two_arm_experiment(db, 1)
    p = service.join_experiment(db, exp, True)
    a = service.next_assignment(db, p)
    o1, created1 = finish(db, p, a, {"q1": 1, "q2": "4"})
    o2, created2 = finish(db, p, a, {"q1": 0, "q2": "9"})
    assert created1 and not created2 and o2.quiz_score == 100.0 and o1 is o2
    assert db.query(Observation).count() == 1


def test_quiz_requires_reading_first(db):
    exp = two_arm_experiment(db, 1)
    p = service.join_experiment(db, exp, True)
    a = service.next_assignment(db, p)
    with pytest.raises(WorkflowError, match="read"):
        service.submit_observation(db, a, ObservationIn(quiz_answers={}, naturalness_1_5=3, clarity_1_5=3, confidence_0_100=5))


def test_reading_time_is_server_measured_and_capped(db):
    exp = two_arm_experiment(db, 1)
    p = service.join_experiment(db, exp, True)
    a = service.next_assignment(db, p)
    a.read_started_at = utcnow() - timedelta(seconds=42)
    service.finish_reading(a)
    assert 41 < service.reading_seconds(a) < 44
    a.read_started_at = utcnow() - timedelta(days=2)
    assert service.reading_seconds(a) == 3600


def test_observation_validation_ranges():
    for bad in ({"naturalness_1_5": 0}, {"clarity_1_5": 6}, {"confidence_0_100": 101}):
        base = dict(quiz_answers={}, naturalness_1_5=3, clarity_1_5=3, confidence_0_100=50) | bad
        with pytest.raises(ValueError):
            ObservationIn(**base)


def test_open_answers_are_queued_and_scored_blind(db):
    quiz = QUIZ + [{"id": "q3", "type": "open", "question": "Why?", "rubric": "mention X", "points": 2}]
    mk_concept(db, "o0", quiz=quiz)
    mk_cand(db, "o0-a", "o0", condition="base")
    mk_cand(db, "o0-b", "o0", condition="new")
    exp = service.create_experiment(db, ExperimentIn(id="eo", name="Open one", concept_ids=["o0"]))
    service.activate_experiment(db, exp)
    p = service.join_experiment(db, exp, True)
    a = service.next_assignment(db, p)
    obs, _ = finish(db, p, a, {"q1": 1, "q2": "4", "q3": "because of X"})
    item = db.query(SubjectiveItem).one()
    assert obs.quiz_score == 100.0 and item.points_awarded is None
    with pytest.raises(WorkflowError):
        service.score_subjective(db, item.id, "rev", 5)         # above max
    service.score_subjective(db, item.id, "rev", 1.5)
    with pytest.raises(WorkflowError):
        service.score_subjective(db, item.id, "rev2", 2)        # already scored


# ------------------------------------------------------------------ retention & withdrawal
def test_retention_is_separate_and_respects_delay(db):
    exp = two_arm_experiment(db, 1, delay=24)
    p = service.join_experiment(db, exp, True)
    a = service.next_assignment(db, p)
    obs, _ = finish(db, p, a)
    with pytest.raises(WorkflowError, match="not available"):
        service.submit_retention(db, a, {"q1": 1})
    obs.submitted_at = utcnow() - timedelta(hours=25)
    o, created = service.submit_retention(db, a, {"q1": 1})
    assert created and o.retention_score_nullable == 50.0 and o.quiz_score == 100.0
    assert service.submit_retention(db, a, {"q1": 0})[1] is False


def test_withdrawal_deletes_all_participant_data(db):
    exp = two_arm_experiment(db, 2)
    p = service.join_experiment(db, exp, True)
    other = service.join_experiment(db, exp, True)
    finish(db, p, service.next_assignment(db, p))
    finish(db, other, service.next_assignment(db, other))
    counts = service.withdraw_participant(db, p.id)
    assert counts["observations"] == 1
    assert db.query(Assignment).filter_by(participant_id=p.id).count() == 0
    assert db.query(Observation).count() == 1                    # the other participant is untouched
    with pytest.raises(WorkflowError):
        service.get_participant(db, p.id)
