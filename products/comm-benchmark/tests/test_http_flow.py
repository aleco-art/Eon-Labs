"""End-to-end HTTP workflow: researcher setup -> blinded participant flow -> results -> exports."""
import json
import re

import pytest
from fastapi.testclient import TestClient

from app import seed, splits
from app.main import create_app
from app.models import Observation

CONCEPTS = ["math-add-fractions", "econ-opportunity-cost", "cs-big-o"]
LEAKY = ["fixture-baseline", "fixture-scaffolded", "synthetic-fixture", "model_id", "condition"]


@pytest.fixture
def study(web):
    client, factory = web
    with factory() as s:
        seed.load_fixtures(s)
        seed.auto_review_synthetic(s)
        splits.make_split(s)
        s.commit()
    r = client.post("/experiments", data={
        "id": "pilot-1", "name": "Pilot one", "seed": "42", "concept_ids": CONCEPTS, "reference_condition": "fixture-baseline",
        "min_meaningful_effect": "10", "retention_delay_hours": "0", "is_demo": "1",
        "analysis_plan": "Primary: quiz score. Contrast: scaffolded minus baseline."})
    assert r.status_code == 303
    assert client.post("/experiments/pilot-1/lock").status_code == 303
    assert client.post("/experiments/pilot-1/activate").status_code == 303
    return client, factory


def join(client):
    r = client.post("/join/pilot-1", data={"consent": "1"})
    assert r.status_code == 303
    return r.headers["location"].rsplit("/", 1)[1]


def do_one_concept(client, pid, answers=None, check_blinding=True):
    r = client.post(f"/p/{pid}/next")
    assert r.status_code == 303
    base = r.headers["location"].removesuffix("/read")
    page = client.get(base + "/read")
    assert page.status_code == 200
    if check_blinding:
        for word in LEAKY:
            assert word not in page.text, word
    assert client.get(base + "/quiz").headers["location"].endswith("/read")      # cannot skip reading
    assert client.post(base + "/read").status_code == 303
    assert client.get(base + "/read").headers["location"].endswith("/quiz")      # cannot re-read
    quiz = client.get(base + "/quiz")
    assert quiz.status_code == 200
    for word in LEAKY + ["accepted", "tolerance", '"answer"']:
        assert word not in quiz.text, word
    form = {"naturalness": "4", "clarity": "5", "confidence": "70", "feedback": "fine"}
    form.update(answers or {"q_q1": "1", "q_q2": "0.8333", "q_q3": "12"})
    r = client.post(base + "/quiz", data=form)
    assert r.status_code == 303 and r.headers["location"].endswith("/done")
    return base, form


def test_full_participant_flow_duplicates_and_blinding(study):
    client, factory = study
    assert "/join/pilot-1" in client.get("/experiments/pilot-1").text
    assert client.post("/join/pilot-1", data={}).status_code == 400                # consent required
    pid = join(client)
    base, form = do_one_concept(client, pid)
    again = client.post(base + "/quiz", data=dict(form, naturalness="1"))         # duplicate submission
    assert again.status_code == 303
    with factory() as s:
        assert s.query(Observation).count() == 1
        assert s.query(Observation).one().naturalness_1_5 == 4                     # first one wins
    for _ in range(len(CONCEPTS) - 1):
        do_one_concept(client, pid, check_blinding=True)
    assert client.post(f"/p/{pid}/next").headers["location"] == f"/p/{pid}"       # all done
    assert "All done" in client.get(f"/p/{pid}").text
    with factory() as s:
        assert s.query(Observation).count() == 3


def test_other_participants_cannot_open_my_assignment(study):
    client, _ = study
    a, b = join(client), join(client)
    base, _ = do_one_concept(client, a)
    foreign = base.replace(a, b) + "/read"
    assert client.get(foreign).status_code == 400
    assert client.get("/p/p-doesnotexist").status_code == 400


def test_results_empty_then_tiny_sample_labelled_exploratory_and_demo(study):
    client, _ = study
    html = client.get("/experiments/pilot-1/results").text
    assert "No observations yet" in html and "DEMO" in html
    for _ in range(2):
        pid = join(client)
        for _ in CONCEPTS:
            do_one_concept(client, pid)
    html = client.get("/experiments/pilot-1/results").text
    assert "exploratory" in html and "Hedges" in html and "95% CI" in html
    data = client.get("/experiments/pilot-1/results.json").json()
    assert data["n_participants"] == 2 and data["n_observations"] == 6
    c = data["contrasts"][0]
    assert c["evidence"]["status"] == "exploratory"           # n far below thresholds, even with a locked plan
    assert c["meets_min_meaningful_effect"] in (None, False)


def test_withdrawal_over_http_deletes_data(study):
    client, factory = study
    pid = join(client)
    do_one_concept(client, pid)
    assert "permanently deletes" in client.get(f"/p/{pid}/withdraw").text
    assert "deleted" in client.post(f"/p/{pid}/withdraw").text
    with factory() as s:
        assert s.query(Observation).count() == 0
    assert client.get(f"/p/{pid}").status_code == 400


def test_retention_flow(study):
    client, factory = study
    pid = join(client)
    base, _ = do_one_concept(client, pid)
    assert "answer now" in client.get(f"/p/{pid}/retention").text        # delay is 0 h in this study
    page = client.get(base + "/retention")
    assert page.status_code == 200 and "Follow-up" in page.text and "naturalness" not in page.text
    assert client.post(base + "/retention", data={"q_q1": "1"}).status_code == 303
    with factory() as s:
        assert s.query(Observation).one().retention_score_nullable is not None


def test_researcher_pages_render(study):
    client, _ = study
    for path in ["/", "/concepts", "/concepts/new", "/concepts/math-derivative", "/concepts/math-derivative/edit", "/candidates",
                 "/candidates/cs-big-o-a", "/review?reviewer=zed", "/experiments", "/experiments/new", "/experiments/pilot-1",
                 "/subjective?reviewer=zed", "/pairs", "/exports"]:
        r = client.get(path)
        assert r.status_code == 200, path
        assert "<h1" in r.text
    assert "Synthetic fixtures present" in client.get("/").text            # demo data is never presented as research data


def test_blinded_review_page_hides_condition(web):
    client, factory = web
    with factory() as s:
        seed.load_fixtures(s)
        s.commit()
    html = client.get("/review?reviewer=zed").text
    for word in ["fixture-baseline", "fixture-scaffolded", "synthetic-fixture", "fixture-author", "CC0-1.0"]:
        assert word not in html
    cid = re.search(r'name="candidate_id" value="([^"]+)"', html).group(1)
    r = client.post("/review", data={"candidate_id": cid, "reviewer_id": "zed", "accuracy_score": "90", "approval_status": "approved"})
    assert r.status_code == 303
    assert client.post("/review", data={"candidate_id": cid, "reviewer_id": "zed", "accuracy_score": "90",
                                        "approval_status": "approved"}).status_code == 400   # duplicate review


def test_concept_editor_validates_and_freezes(web):
    client, _ = web
    good = {"id": "t1", "family_id": "tf", "locale": "en", "domain": "mathematics", "audience_level": "beginner", "title": "T",
            "prompt": "Explain addition to a child please.", "reference_facts": "Adding combines quantities.",
            "quiz_items": json.dumps([{"id": "q1", "type": "mcq", "question": "1+1?", "options": ["1", "2"], "answer": 1}]),
            "rubric_version": "rubric-v1", "source_license": "CC0"}
    assert client.post("/concepts/save", data=good).status_code == 303
    bad = client.post("/concepts/save", data=dict(good, id="t2", domain="medicine"))
    assert bad.status_code == 400 and "domain" in bad.text
    bad = client.post("/concepts/save", data=dict(good, id="t3", quiz_items="not json"))
    assert bad.status_code == 400
    bad = client.post("/concepts/save", data=dict(good, id="t4", quiz_items=json.dumps(
        [{"id": "q1", "type": "mcq", "question": "1+1?", "options": ["1", "2"], "answer": 7}])))
    assert bad.status_code == 400 and "out of range" in bad.text


def test_exports_over_http(study):
    client, factory = study
    pid = join(client)
    for _ in CONCEPTS:
        do_one_concept(client, pid)
    csv = client.get("/exports/observations.csv?experiment_id=pilot-1")
    assert csv.status_code == 200 and "anon_participant" in csv.text and pid not in csv.text and "fine" not in csv.text
    assert "fine" in client.get("/exports/observations.csv?experiment_id=pilot-1&include_feedback=1").text
    rep = client.get("/exports/report.md?experiment_id=pilot-1")
    assert "DEMO" in rep.text and "dataset hash" in rep.text
    assert client.get("/exports/sft.jsonl").text == ""                      # synthetic data never exported by default
    syn = client.get("/exports/sft.jsonl?include_synthetic=1")
    assert "SYNTHETIC" in syn.headers["content-disposition"]
    for line in syn.text.splitlines():
        assert set(json.loads(line)) == {"messages"}
    prov = [json.loads(x) for x in client.get("/exports/sft.provenance.jsonl?include_synthetic=1").text.splitlines()]
    assert prov and all(p["split"] == "train" for p in prov)                # held-out and unassigned never appear


def test_optional_researcher_auth(tmp_path, monkeypatch):
    monkeypatch.setenv("COMM_BENCH_RESEARCHER_TOKEN", "s3cret")
    client = TestClient(create_app(f"sqlite:///{tmp_path / 'a.db'}"), follow_redirects=False)
    assert client.get("/").status_code == 401
    assert client.get("/", auth=("me", "wrong")).status_code == 401
    assert client.get("/", auth=("me", "s3cret")).status_code == 200
    assert client.get("/join/nope").status_code in (400, 404)                # participant routes need no researcher login


def test_pilot_pages_and_second_review_queue(study, monkeypatch):
    client, factory = study
    assert client.get("/experiments/pilot-1/pilot").status_code == 200
    md = client.get("/experiments/pilot-1/pilot.md")
    assert md.status_code == 200 and "DEMO" in md.text and "Verdict" in md.text
    # with target_reviews=2 an approved candidate is still offered to a *different* reviewer, never twice to the same one
    monkeypatch.setenv("COMM_BENCH_TARGET_REVIEWS", "2")
    seen_by_fixture = client.get("/review?reviewer=synthetic-fixture-reviewer").text
    assert "No pending candidates" in seen_by_fixture
    page = client.get("/review?reviewer=second-reviewer").text
    assert 'name="candidate_id"' in page
    monkeypatch.delenv("COMM_BENCH_TARGET_REVIEWS")
    assert "No pending candidates" in client.get("/review?reviewer=second-reviewer").text   # default: approved ones are done
