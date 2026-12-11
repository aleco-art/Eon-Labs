"""Command line: `python -m app.cli <command>` (or `comm-benchmark <command>`)."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from sqlalchemy import select

import getpass
import os

from . import accounts, exports, seed, service, splits
from .adapters import MockAdapter, OpenAICompatibleAdapter
from .db import init_db, make_engine, make_session_factory
from .models import Candidate, Concept, Experiment
from .pilot import PilotGates, build_pilot, render_pilot_markdown
from .report import render_report
from .schemas import CandidateIn
from .stats import estimate_sample_size


def _session(args):
    engine = make_engine(args.database_url)
    init_db(engine)
    return make_session_factory(engine)()


def cmd_init_db(args, s):
    print("database ready")


def cmd_seed(args, s):
    info = seed.load_fixtures(s)
    print(f"loaded SYNTHETIC fixtures: {info}")
    if args.auto_review:
        n = seed.auto_review_synthetic(s)
        print(f"added {n} SYNTHETIC auto-approvals (reviewer {seed.FIXTURE_REVIEWER}); not real reviews")
    if args.split:
        splits.make_split(s)
        print("family splits assigned")


def cmd_demo(args, s):
    """Fixtures + synthetic approvals + split + demo experiment with simulated participants."""
    seed.load_fixtures(s)
    seed.auto_review_synthetic(s)
    splits.make_split(s)
    exp = s.get(Experiment, seed.DEMO_EXPERIMENT_ID) or seed.create_demo_experiment(s)
    n = seed.simulate_participants(s, exp, args.participants, seed=args.seed)
    print(f"DEMO experiment '{exp.id}' with {n} SIMULATED null-effect participants. Not evidence.")


def cmd_import_candidates(args, s):
    ok, errors = service.import_candidates_jsonl(s, Path(args.file).read_text().splitlines())
    print(f"imported {ok} candidates")
    for e in errors:
        print("  rejected:", e, file=sys.stderr)
    return 1 if errors else 0


def cmd_import_concepts(args, s):
    from .schemas import ConceptIn
    data = json.loads(Path(args.file).read_text())
    for c in (data if isinstance(data, list) else [data]):
        service.upsert_concept(s, ConceptIn(**c))
    print("imported concepts")


def cmd_generate(args, s):
    adapter = (MockAdapter() if args.adapter == "mock"
               else OpenAICompatibleAdapter(allow_remote=args.allow_remote))
    concepts = ([s.get(Concept, args.concept)] if args.concept else s.scalars(select(Concept)).all())
    for c in concepts:
        g = adapter.generate(c, args.system_prompt, args.seed, args.max_tokens)
        prov = dict(g.provenance, prompt_hash=service.canonical_hash(args.system_prompt or ""))
        service.import_candidate(s, CandidateIn(
            id=f"{c.id}-{args.condition}", concept_id=c.id, text=g.text, model_id=g.model_id,
            model_version=g.model_version, condition=args.condition, author_type="model",
            generation_config=g.generation_config, provenance=prov))
        print("generated", f"{c.id}-{args.condition}")


def cmd_split(args, s):
    m = splits.make_split(s)
    if args.lock_test:
        print(f"locked {splits.lock_test_set(s)} test families")
    print(json.dumps(m, indent=2))


def cmd_check_leakage(args, s):
    problems = splits.check_leakage(s)
    print("clean" if not problems else "\n".join(problems))
    return 1 if problems else 0


def _export(fn, kind, args, s):
    res = fn(s, include_synthetic=args.include_synthetic)
    path, prov = exports.write_result(res, Path(args.out) / f"{kind}.jsonl")
    n = exports.validate_jsonl_file(path, kind)
    print(f"{path} ({n} records validated), provenance -> {prov}")
    print("excluded:", dict(res.excluded) or "none")
    if res.synthetic:
        print("WARNING: includes SYNTHETIC fixtures; for smoke tests only.")


def cmd_export_sft(args, s):
    _export(exports.export_sft, "sft", args, s)


def cmd_export_dpo(args, s):
    _export(exports.export_dpo, "dpo", args, s)


def cmd_export_observations(args, s):
    e = s.get(Experiment, args.experiment)
    rows = exports.observation_rows(s, e.id, salt=e.id, include_feedback=args.include_feedback, include_simulated=e.is_demo)
    out = Path(args.out) / f"observations-{e.id}{'.DEMO' if e.is_demo else ''}.csv"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(exports.observations_csv(rows))
    print(f"{out} ({len(rows)} rows)")


def cmd_report(args, s):
    e = s.get(Experiment, args.experiment)
    out = Path(args.out) / f"report-{e.id}.md"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(render_report(s, e))
    print(out)


def cmd_pilot_report(args, s):
    e = s.get(Experiment, args.experiment)
    gates = PilotGates(min_participants=args.min_participants, min_respondents_per_concept=args.min_respondents,
                       alpha_min=args.alpha_min, kappa_min=args.kappa_min, min_reviews_per_candidate=args.min_reviews)
    r = build_pilot(s, e, gates, args.min_effect)
    out = Path(args.out) / f"pilot-{e.id}.md"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(render_pilot_markdown(r))
    print(out)
    print("verdict:", r["verdict"])
    for g in r["gate_results"]:
        print(f"  [{g['status']:^12}] {g['gate']}: {g['detail']}")


def cmd_sample_size(args, s):
    print(json.dumps(estimate_sample_size(args.sd, args.min_effect, args.alpha, args.power, args.design_effect), indent=2))


def _read_password(args) -> str:
    if args.password_stdin:
        return sys.stdin.readline().rstrip("\n")
    pw = getpass.getpass("Password (min 12 characters): ")
    if pw != getpass.getpass("Repeat password: "):
        raise SystemExit("passwords do not match")
    return pw


def cmd_create_user(args, s):
    accounts.create_user(s, args.username, _read_password(args), args.role)
    print(f"created {args.role} {args.username.lower()}")


def cmd_set_password(args, s):
    accounts.set_password(s, args.username, _read_password(args))
    print("password changed")


def cmd_set_active(args, s):
    accounts.set_active(s, args.username, args.enable)
    print(("enabled " if args.enable else "disabled ") + args.username)


def cmd_list_users(args, s):
    for u in accounts.list_users(s):
        print(f"{u.username:24} {u.role:11} {'active' if u.active else 'DISABLED':9} last login: {u.last_login_at or 'never'}")


def cmd_serve(args, s):
    import uvicorn
    from .config import get_settings, is_public
    cfg = get_settings()
    loopback = args.host in ("127.0.0.1", "localhost", "::1")
    if not is_public(cfg) and not loopback:
        raise SystemExit("refusing to listen on a non-loopback address in local mode (no login). "
                         "For participants set COMM_BENCH_MODE=public (see research/security.md).")
    if is_public(cfg):
        print("PUBLIC mode: logins required, invite links enforced. Put it behind a TLS reverse proxy; do not expose this port directly.")
        if not accounts.list_users(s):
            print("WARNING: no researcher accounts yet; run `python -m app.cli create-user <name> --role admin`")
    uvicorn.run("app.main:app_factory", factory=True, host=args.host, port=args.port, server_header=False,
                proxy_headers=bool(os.environ.get("COMM_BENCH_TRUSTED_PROXY")),
                forwarded_allow_ips=os.environ.get("COMM_BENCH_TRUSTED_PROXY"))


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="comm-benchmark", description=__doc__)
    ap.add_argument("--database-url", default=None, help="default: $COMM_BENCH_DATABASE_URL or sqlite:///./data/benchmark.db")
    sub = ap.add_subparsers(dest="cmd", required=True)

    def add(name, fn, help_):
        p = sub.add_parser(name, help=help_)
        p.set_defaults(fn=fn)
        return p

    add("init-db", cmd_init_db, "create tables")
    p = add("seed", cmd_seed, "load SYNTHETIC fixtures")
    p.add_argument("--auto-review", action="store_true", help="add SYNTHETIC approvals so the demo can run")
    p.add_argument("--split", action="store_true")
    p = add("demo", cmd_demo, "fixtures + synthetic approvals + split + simulated null-effect demo experiment")
    p.add_argument("--participants", type=int, default=24)
    p.add_argument("--seed", type=int, default=99)
    p = add("import-concepts", cmd_import_concepts, "import concepts from JSON"); p.add_argument("file")
    p = add("import-candidates", cmd_import_candidates, "import candidates from JSONL"); p.add_argument("file")
    p = add("generate", cmd_generate, "generate candidates with an adapter (mock by default)")
    p.add_argument("--adapter", choices=["mock", "http"], default="mock")
    p.add_argument("--allow-remote", action="store_true", help="permit a non-loopback adapter URL (cost/data-sharing approved)")
    p.add_argument("--concept"); p.add_argument("--condition", required=True)
    p.add_argument("--system-prompt"); p.add_argument("--seed", type=int, default=0); p.add_argument("--max-tokens", type=int, default=512)
    p = add("split", cmd_split, "assign concept families to train/dev/test")
    p.add_argument("--lock-test", action="store_true")
    add("check-leakage", cmd_check_leakage, "verify no source straddles splits")
    for name, fn in (("export-sft", cmd_export_sft), ("export-dpo", cmd_export_dpo)):
        p = add(name, fn, f"write {name[7:]} jsonl + provenance (train split, approved only)")
        p.add_argument("--out", default="exports"); p.add_argument("--include-synthetic", action="store_true")
    p = add("export-observations", cmd_export_observations, "anonymized observations CSV")
    p.add_argument("experiment"); p.add_argument("--out", default="exports"); p.add_argument("--include-feedback", action="store_true")
    p = add("report", cmd_report, "reproducible Markdown report")
    p.add_argument("experiment"); p.add_argument("--out", default="exports")
    p = add("pilot-report", cmd_pilot_report, "pilot gates: quiz reliability, reviewer agreement, variance, sample size")
    p.add_argument("experiment"); p.add_argument("--out", default="exports")
    p.add_argument("--min-effect", type=float, help="minimum meaningful effect (quiz points); default: the experiment's")
    p.add_argument("--min-participants", type=int, default=30); p.add_argument("--min-respondents", type=int, default=20)
    p.add_argument("--alpha-min", type=float, default=0.6); p.add_argument("--kappa-min", type=float, default=0.6)
    p.add_argument("--min-reviews", type=int, default=2)
    p = add("sample-size", cmd_sample_size, "per-condition n from pilot SD and minimum meaningful effect")
    p.add_argument("--sd", type=float, required=True); p.add_argument("--min-effect", type=float, required=True)
    p.add_argument("--alpha", type=float, default=0.05); p.add_argument("--power", type=float, default=0.8)
    p.add_argument("--design-effect", type=float, default=1.0)
    for name, fn, h in (("create-user", cmd_create_user, "create a researcher/reviewer/admin account"),
                        ("set-password", cmd_set_password, "change a user's password")):
        p = add(name, fn, h)
        p.add_argument("username")
        if name == "create-user":
            p.add_argument("--role", choices=["admin", "researcher", "reviewer"], required=True)
        p.add_argument("--password-stdin", action="store_true", help="read the password from stdin (scripts); default prompts")
    for name, enable in (("disable-user", False), ("enable-user", True)):
        p = add(name, cmd_set_active, f"{name.split('-')[0]} an account"); p.add_argument("username"); p.set_defaults(enable=enable)
    add("list-users", cmd_list_users, "list accounts")
    p = add("serve", cmd_serve, "run the local web app")
    p.add_argument("--host", default="127.0.0.1"); p.add_argument("--port", type=int, default=8000)

    args = ap.parse_args(argv)
    s = _session(args)
    try:
        rc = args.fn(args, s) or 0
        s.commit()
        return rc
    except Exception:
        s.rollback()
        raise
    finally:
        s.close()


if __name__ == "__main__":
    raise SystemExit(main())
