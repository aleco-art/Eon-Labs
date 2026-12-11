"""Public-mode security: authentication, authorization, CSRF/origin, headers, limits, invites, audit."""
import json
import re

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app import accounts, cli, seed, splits
from app.db import ensure_columns, init_db, make_engine
from app.main import create_app
from app.models import AuditEvent, Observation
from app.models import Candidate, Review
from app.security import RateLimiter, WeakPassword, check_password_strength, hash_password, verify_password

KEY = "k" * 48
ORIGIN = {"Origin": "https://testserver"}
PW = "correct horse battery"


@pytest.fixture
def pub(tmp_path, monkeypatch):
    monkeypatch.setenv("COMM_BENCH_MODE", "public")
    monkeypatch.setenv("COMM_BENCH_SECRET_KEY", KEY)
    monkeypatch.setenv("COMM_BENCH_ALLOWED_HOSTS", "testserver")
    app = create_app(f"sqlite:///{tmp_path / 'pub.db'}")
    client = TestClient(app, base_url="https://testserver", follow_redirects=False, headers=ORIGIN)
    with app.state.session_factory() as s:
        accounts.create_user(s, "alice", PW, "admin")
        accounts.create_user(s, "rita", PW + "1", "researcher")
        accounts.create_user(s, "ravi", PW + "2", "reviewer")
        seed.load_fixtures(s)
        seed.auto_review_synthetic(s)
        splits.make_split(s)
        s.commit()
    return client, app.state.session_factory


def login(client, user="alice", pw=PW, **kw):
    return client.post("/login", data={"username": user, "password": pw, **kw})


# ------------------------------------------------------------------ fail-closed startup
@pytest.mark.parametrize("env,msg", [
    ({"COMM_BENCH_MODE": "public"}, "SECRET_KEY"),
    ({"COMM_BENCH_MODE": "public", "COMM_BENCH_SECRET_KEY": "short"}, "SECRET_KEY"),
    ({"COMM_BENCH_MODE": "public", "COMM_BENCH_SECRET_KEY": KEY}, "ALLOWED_HOSTS"),
    ({"COMM_BENCH_MODE": "public", "COMM_BENCH_SECRET_KEY": KEY, "COMM_BENCH_ALLOWED_HOSTS": "*"}, "'\\*'"),
    ({"COMM_BENCH_MODE": "oops"}, "local' or 'public"),
])
def test_public_mode_refuses_weak_configuration(tmp_path, monkeypatch, env, msg):
    for k, v in env.items():
        monkeypatch.setenv(k, v)
    with pytest.raises(RuntimeError, match=msg):
        create_app(f"sqlite:///{tmp_path / 'x.db'}")


def test_local_serve_refuses_non_loopback(tmp_path):
    with pytest.raises(SystemExit, match="non-loopback"):
        cli.main(["--database-url", f"sqlite:///{tmp_path / 'c.db'}", "serve", "--host", "0.0.0.0"])


# ------------------------------------------------------------------ authentication
def test_researcher_pages_need_login_but_participant_pages_do_not(pub):
    client, _ = pub
    r = client.get("/")
    assert r.status_code == 303 and r.headers["location"].startswith("/login?next=")
    for path in ("/concepts", "/experiments", "/exports", "/exports/sft.jsonl", "/candidates", "/review", "/subjective", "/audit"):
        assert client.get(path).status_code == 303, path
    assert client.post("/review", data={}).status_code == 401
    assert client.get("/about").status_code == 200 and client.get("/login").status_code == 200
    assert client.get("/docs").status_code == 404 and client.get("/openapi.json").status_code == 404


def test_login_logout_cookie_flags_and_session(pub):
    client, _ = pub
    r = login(client)
    assert r.status_code == 303
    cookie = r.headers["set-cookie"].lower()
    assert "httponly" in cookie and "secure" in cookie and "samesite=lax" in cookie
    assert client.get("/").status_code == 200
    assert client.post("/logout").status_code == 303
    assert client.get("/").status_code == 303                       # session really ended


def test_wrong_password_and_unknown_user_look_identical(pub):
    client, _ = pub
    a = login(client, "alice", "wrong-password-123")
    b = login(client, "nobody", "wrong-password-123")
    assert a.status_code == b.status_code == 401
    assert re.sub(r"\s+", " ", a.text) == re.sub(r"\s+", " ", b.text)
    assert "Wrong username or password" in a.text


def test_lockout_after_repeated_failures_even_for_correct_password(pub, monkeypatch):
    client, _ = pub
    for _ in range(5):
        assert login(client, "alice", "bad-password-xyz").status_code == 401
    r = login(client, "alice", PW)
    assert r.status_code == 429 and "Too many" in r.text
    assert client.get("/").status_code == 303


def test_disabled_account_loses_access_immediately(pub):
    client, factory = pub
    login(client, "rita", PW + "1")
    assert client.get("/concepts").status_code == 200
    with factory() as s:
        accounts.set_active(s, "rita", False)
        s.commit()
    assert client.get("/concepts").status_code == 303
    assert login(client, "rita", PW + "1").status_code == 401


def test_next_redirect_cannot_leave_the_site(pub):
    client, _ = pub
    assert login(client, next="//evil.example/x").headers["location"] == "/"
    client.post("/logout")
    assert login(client, next="/concepts").headers["location"] == "/concepts"
    client.post("/logout")
    assert login(client, next="https://evil.example").headers["location"] == "/"


def test_password_hashing_and_policy():
    h = hash_password("a long enough passphrase")
    assert h != "a long enough passphrase" and verify_password("a long enough passphrase", h)
    assert not verify_password("another passphrase!!", h) and not verify_password("x", "garbage")
    assert hash_password("a long enough passphrase") != h               # per-user salt
    for bad in ("short", "aaaaaaaaaaaaaaaa", "has-alice-inside-1"):
        with pytest.raises(WeakPassword):
            check_password_strength(bad, "alice")


def test_rate_limiter_window():
    t = [0.0]
    rl = RateLimiter(3, 60, clock=lambda: t[0])
    for _ in range(3):
        rl.hit("ip")
    assert rl.blocked("ip") and not rl.blocked("other")
    t[0] = 61
    assert not rl.blocked("ip")


# ------------------------------------------------------------------ authorization
def test_reviewers_only_see_blinded_pages_and_cannot_spoof_identity(pub):
    client, factory = pub
    login(client, "ravi", PW + "2")
    for path in ("/", "/concepts", "/candidates", "/candidates/cs-big-o-a", "/experiments", "/exports", "/exports/sft.jsonl", "/pairs", "/audit"):
        assert client.get(path).status_code == 403, path
    page = client.get("/review?reviewer=someone-else")
    assert page.status_code == 200
    html = page.text
    for leak in ("fixture-baseline", "fixture-scaffolded", "synthetic-fixture"):
        assert leak not in html
    assert "/concepts" not in html and "Dashboard" not in html          # nav is reduced to the blinded pages
    monkey_target = "cs-big-o-a"
    with factory() as s:
        s.query(Review).filter_by(candidate_id=monkey_target).delete()
        c = s.get(Candidate, monkey_target)
        c.review_status = "pending"
        s.commit()
    r = client.post("/review", data={"candidate_id": monkey_target, "reviewer_id": "someone-else", "accuracy_score": "90",
                                     "approval_status": "approved"})
    assert r.status_code == 303
    with factory() as s:
        who = {x.reviewer_id for x in s.query(Review).filter_by(candidate_id=monkey_target)}
    assert who == {"ravi"}                                            # taken from the login, not the form


def test_researcher_cannot_read_audit_but_admin_can(pub):
    client, _ = pub
    login(client, "rita", PW + "1")
    assert client.get("/concepts").status_code == 200 and client.get("/audit").status_code == 403
    client.post("/logout")
    login(client, "alice")
    assert client.get("/audit").status_code == 200


# ------------------------------------------------------------------ CSRF / origin / host / size / headers
def test_cross_site_posts_are_blocked(pub):
    client, _ = pub
    login(client)
    assert client.post("/logout", headers={"Origin": "https://evil.example"}).status_code == 403
    assert client.post("/logout", headers={"Sec-Fetch-Site": "cross-site"}).status_code == 403
    assert client.post("/logout", headers={"Origin": "null"}).status_code == 403      # no fetch metadata to vouch for it
    assert client.post("/logout", headers={"Origin": "https://evil.example", "Sec-Fetch-Site": "same-origin"}).status_code == 403
    assert client.post("/logout", headers={"Sec-Fetch-Site": "same-site"}).status_code == 403
    assert client.post("/experiments/x/close", headers={"Origin": "https://evil.example", "Referer": "https://evil.example/"}).status_code == 403
    assert client.get("/").status_code == 200                          # still logged in; nothing was executed


def test_real_browser_same_origin_post_with_null_origin_is_allowed(pub):
    """Regression: with a no-referrer policy browsers send `Origin: null` on same-site form posts."""
    client, _ = pub
    r = client.post("/login", data={"username": "alice", "password": PW},
                    headers={"Origin": "null", "Sec-Fetch-Site": "same-origin"})
    assert r.status_code == 303 and r.headers["location"] == "/"


def test_public_mode_rejects_posts_without_origin(pub):
    client, _ = pub
    login(client)
    r = client.post("/logout", headers={"Origin": ""})
    assert r.status_code in (403, 303)                                  # empty Origin header treated as missing
    c2 = TestClient(client.app, base_url="https://testserver", follow_redirects=False)   # no default Origin header
    assert c2.post("/login", data={"username": "alice", "password": PW}).status_code == 403


def test_unknown_host_header_rejected(pub):
    client, _ = pub
    assert client.get("/about", headers={"Host": "evil.example"}).status_code == 400


def test_oversized_body_rejected(tmp_path, monkeypatch):
    monkeypatch.setenv("COMM_BENCH_MAX_BODY_BYTES", "1000")
    client = TestClient(create_app(f"sqlite:///{tmp_path / 'b.db'}"), follow_redirects=False)
    assert client.post("/candidates/import", files={"file": ("x.jsonl", b"x" * 5000)}).status_code == 413


def test_security_headers_everywhere(pub):
    client, _ = pub
    for path in ("/about", "/login", "/static/style.css"):
        h = client.get(path).headers
        assert "default-src 'none'" in h["content-security-policy"] and "frame-ancestors 'none'" in h["content-security-policy"]
        assert h["x-content-type-options"] == "nosniff" and h["referrer-policy"] == "same-origin" and h["x-frame-options"] == "DENY"
        assert "max-age" in h["strict-transport-security"]
    assert client.get("/about").headers["cache-control"] == "no-store"


def test_no_inline_styles_or_scripts_that_the_csp_would_block(pub):
    client, _ = pub
    login(client)
    for path in ("/", "/concepts", "/experiments/new", "/about", "/login"):
        body = client.get(path).text
        assert "<script" not in body and not re.search(r'\sstyle="', body), path


def test_unexpected_errors_do_not_leak_details(tmp_path, monkeypatch):
    app = create_app(f"sqlite:///{tmp_path / 'e.db'}")
    import app.main as m
    monkeypatch.setattr(m.service, "get_participant", lambda *a: (_ for _ in ()).throw(RuntimeError("secret-internal-detail")))
    client = TestClient(app, raise_server_exceptions=False)
    r = client.get("/p/p-whatever")
    assert r.status_code == 500 and "secret-internal-detail" not in r.text and "Something went wrong" in r.text


# ------------------------------------------------------------------ participant protections
def make_experiment(client, **extra):
    data = {"id": "sec-1", "name": "Security study", "seed": "1", "concept_ids": ["cs-big-o", "math-add-fractions"],
            "reference_condition": "fixture-baseline", "min_meaningful_effect": "10", "retention_delay_hours": "0",
            "analysis_plan": "plan", "contact": "team@example.org", "compensation": "A 10 euro voucher.", "minutes": "15"} | extra
    assert client.post("/experiments", data=data).status_code == 303
    client.post("/experiments/sec-1/lock")
    assert client.post("/experiments/sec-1/activate").status_code == 303


def invite(factory):
    with factory() as s:
        from app.models import Experiment
        return s.get(Experiment, "sec-1").join_code


def test_invite_code_is_generated_and_required(pub):
    client, factory = pub
    login(client)
    make_experiment(client)
    code = invite(factory)
    assert code and len(code) >= 12
    assert f"?k={code}" in client.get("/experiments/sec-1").text
    client.post("/logout")
    assert client.get("/join/sec-1").status_code == 400
    assert client.get("/join/sec-1?k=wrong").status_code == 400
    assert client.post("/join/sec-1", data={"consent": "1"}).status_code == 400
    assert client.post("/join/sec-1", data={"consent": "1", "k": "wrong"}).status_code == 400
    assert client.get(f"/join/sec-1?k={code}").status_code == 200
    r = client.post("/join/sec-1", data={"consent": "1", "k": code})
    assert r.status_code == 303 and r.headers["location"].startswith("/p/p-")


def test_participant_cap_and_join_rate_limit(pub, monkeypatch):
    client, factory = pub
    login(client)
    make_experiment(client, max_participants="2")
    code = invite(factory)
    client.post("/logout")
    ok = [client.post("/join/sec-1", data={"consent": "1", "k": code}) for _ in range(3)]
    assert [r.status_code for r in ok] == [303, 303, 400] and "number of participants" in ok[2].text   # third: study full


def test_join_rate_limit(pub):
    client, factory = pub
    login(client)
    make_experiment(client)
    code = invite(factory)
    client.post("/logout")
    client.app.state.limiters["join"].limit = 2
    r = [client.post("/join/sec-1", data={"consent": "1", "k": code}) for _ in range(3)]
    assert [x.status_code for x in r] == [303, 303, 400] and "Too many sign-ups" in r[2].text


def test_participants_cannot_reach_each_other_or_researcher_pages(pub):
    client, factory = pub
    login(client)
    make_experiment(client)
    code = invite(factory)
    client.post("/logout")
    a = client.post("/join/sec-1", data={"consent": "1", "k": code}).headers["location"]
    b = client.post("/join/sec-1", data={"consent": "1", "k": code}).headers["location"]
    nxt = client.post(a + "/next").headers["location"]
    assert client.get(nxt).status_code == 200
    assert client.get(nxt.replace(a, b)).status_code == 400            # someone else's code cannot open it
    assert client.get("/p/p-aaaaaaaaaaaa").status_code == 400
    assert client.get("/concepts").status_code == 303


# ------------------------------------------------------------------ audit trail
def test_audit_records_logins_exports_and_state_changes_but_no_secrets(pub):
    client, factory = pub
    login(client, "alice", "nope-nope-nope-1")
    login(client)
    make_experiment(client)
    client.get("/exports/sft.jsonl?include_synthetic=1")
    client.get("/exports/observations.csv?experiment_id=sec-1")
    html = client.get("/audit").text
    for needle in ("login_failed", "login", "experiment_created", "experiment_activate", "export_sft", "export_observations"):
        assert needle in html
    with factory() as s:
        blob = " ".join(f"{e.actor} {e.action} {e.detail}" for e in s.query(AuditEvent))
    assert PW not in blob and "nope-nope" not in blob


def test_withdrawal_is_audited_and_deletes(pub):
    client, factory = pub
    login(client)
    make_experiment(client)
    code = invite(factory)
    client.post("/logout")
    loc = client.post("/join/sec-1", data={"consent": "1", "k": code}).headers["location"]
    client.post(loc + "/withdraw")
    with factory() as s:
        assert any(e.action == "participant_withdrawn" for e in s.query(AuditEvent))


# ------------------------------------------------------------------ migration helper
def test_additive_migration_for_older_databases(tmp_path):
    engine = make_engine(f"sqlite:///{tmp_path / 'old.db'}")
    init_db(engine)
    with engine.begin() as c:
        c.execute(text("ALTER TABLE experiments DROP COLUMN join_code"))
        c.execute(text("ALTER TABLE experiments DROP COLUMN participant_info"))
    assert sorted(ensure_columns(engine)) == ["experiments.join_code", "experiments.participant_info"]
    assert ensure_columns(engine) == []


def test_database_file_is_owner_only(tmp_path):
    engine = make_engine(f"sqlite:///{tmp_path / 'data' / 'p.db'}")
    init_db(engine)
    assert (tmp_path / "data" / "p.db").stat().st_mode & 0o077 == 0
    assert (tmp_path / "data").stat().st_mode & 0o077 == 0
