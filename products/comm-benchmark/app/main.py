"""FastAPI app: researcher pages + participant assessment flow (server-rendered)."""
from __future__ import annotations

import json
import logging
import secrets
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import quote

from fastapi import APIRouter, Depends, FastAPI, File, Form, Request, UploadFile
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse, Response
from starlette.middleware.sessions import SessionMiddleware
from starlette.middleware.trustedhost import TrustedHostMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import ValidationError
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import accounts, exports, service, splits
from .analysis import build_results
from .config import APP_VERSION, AUDIENCE_LEVELS, DOMAINS, PAIR_BASES, SUPPORTED_LOCALES, get_settings, is_public
from .db import init_db, make_engine, make_session_factory
from .models import (
    Assignment, Candidate, Concept, Experiment, FamilySplit, Observation, Participant, PreferencePair,
    Review, SubjectiveItem, User, AuditEvent,
)
from .randomization import shuffled
from .pilot import build_pilot, render_pilot_markdown
from .report import render_report
from .schemas import (
    CandidateIn, ConceptIn, ExperimentIn, ObservationIn, PairIn, ReviewIn,
)
from .security import RateLimiter, SecurityMiddleware, client_key
from .service import WorkflowError

BASE = Path(__file__).parent
templates = Jinja2Templates(directory=str(BASE / "templates"))
log = logging.getLogger("comm_benchmark")


@dataclass
class UserCtx:
    username: str
    role: str
    local: bool = False  # local mode: no login, loopback only


class LoginRequired(Exception):
    def __init__(self, next_url: str = "/"):
        self.next_url = next_url


class Forbidden(Exception):
    pass


def safe_next(url: str | None) -> str:
    """Only same-site relative paths (prevents open redirects)."""
    return url if url and url.startswith("/") and not url.startswith("//") and "\\" not in url and "\n" not in url else "/"


def fmt_errors(e: Exception) -> str:
    if isinstance(e, ValidationError):
        return "; ".join(f"{'.'.join(str(x) for x in err['loc'])}: {err['msg']}" for err in e.errors())
    return str(e)


def create_app(database_url: str | None = None) -> FastAPI:
    cfg = get_settings()
    if cfg.mode not in ("local", "public"):
        raise RuntimeError("COMM_BENCH_MODE must be 'local' or 'public'")
    if is_public(cfg):  # fail closed: refuse to serve participants with weak or missing security config
        if not cfg.secret_key or len(cfg.secret_key) < 32:
            raise RuntimeError("public mode needs COMM_BENCH_SECRET_KEY of at least 32 characters (e.g. `python -c \"import secrets;print(secrets.token_urlsafe(48))\"`)")
        if "COMM_BENCH_ALLOWED_HOSTS" not in __import__("os").environ:
            raise RuntimeError("public mode needs COMM_BENCH_ALLOWED_HOSTS (comma-separated public host names)")
        if any(h in ("*", "") for h in cfg.allowed_hosts):
            raise RuntimeError("COMM_BENCH_ALLOWED_HOSTS must not contain '*'")
    app = FastAPI(title="Human Communication Benchmark", version=APP_VERSION, docs_url=None, redoc_url=None, openapi_url=None)
    app.add_middleware(SessionMiddleware, secret_key=cfg.secret_key or secrets.token_urlsafe(32), session_cookie="cb_session",
                       max_age=cfg.session_hours * 3600, same_site="lax", https_only=is_public(cfg))
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=list(cfg.allowed_hosts))
    app.add_middleware(SecurityMiddleware, public=is_public(cfg), max_body=cfg.max_body_bytes, hsts=is_public(cfg))
    login_limiter = RateLimiter(cfg.login_max_attempts, cfg.login_window_seconds)
    user_limiter = RateLimiter(cfg.login_max_attempts * 2, cfg.login_window_seconds)
    join_limiter = RateLimiter(cfg.join_max_per_hour, 3600)
    app.state.limiters = {"login": login_limiter, "user": user_limiter, "join": join_limiter}
    engine = make_engine(database_url)
    init_db(engine)
    app.state.engine = engine
    app.state.session_factory = make_session_factory(engine)
    app.mount("/static", StaticFiles(directory=str(BASE / "static")), name="static")

    def get_db(request: Request):
        s = request.app.state.session_factory()
        try:
            yield s
            s.commit()
        except Exception:
            s.rollback()
            raise
        finally:
            s.close()

    def current_user(request: Request, db: Session = Depends(get_db)) -> UserCtx:
        if not is_public():
            return UserCtx("local", "admin", local=True)
        name = request.session.get("user")
        u = db.get(User, name) if name else None
        if u is None or not u.active:
            request.session.clear()
            raise LoginRequired(request.url.path + (("?" + request.url.query) if request.url.query else ""))
        ctx = UserCtx(u.username, u.role)
        request.state.user = ctx
        return ctx

    def roles(*allowed: str):
        def dep(request: Request, user: UserCtx = Depends(current_user)) -> UserCtx:
            if user.role not in allowed:
                raise Forbidden()
            request.state.user = user
            return user
        return dep

    researcher_user = roles("researcher", "admin")
    reviewer_user = roles("reviewer", "researcher", "admin")
    admin_user = roles("admin")

    def act(db: Session, request: Request, action: str, detail: str = "") -> None:
        u = getattr(request.state, "user", None)
        accounts.audit(db, u.username if u else "-", action, detail)

    def render(request: Request, name: str, status: int = 200, **ctx):
        u = getattr(request.state, "user", None)
        ctx.update(app_version=APP_VERSION, path=request.url.path, public=is_public(),
                   user=u, role=(u.role if u else None))
        return templates.TemplateResponse(request, name, ctx, status_code=status)

    @app.exception_handler(ValueError)
    async def value_error(request: Request, exc: ValueError):
        return render(request, "message.html", 400, title="Request not accepted", message=fmt_errors(exc),
                      participant=request.url.path.startswith(("/p/", "/join/")))

    @app.exception_handler(LoginRequired)
    async def login_required(request: Request, exc: LoginRequired):
        if request.method != "GET":
            return Response("login required", status_code=401)
        return RedirectResponse("/login?next=" + quote(exc.next_url, safe="/"), 303)

    @app.exception_handler(Forbidden)
    async def forbidden(request: Request, exc: Forbidden):
        return render(request, "message.html", 403, title="Not allowed", message="Your account does not have access to this page.")

    @app.exception_handler(Exception)
    async def unexpected(request: Request, exc: Exception):
        log.exception("unhandled error on %s %s", request.method, request.url.path)  # details stay in the server log
        return render(request, "message.html", 500, title="Something went wrong",
                      message="An unexpected error occurred. Your answers may not have been saved; please try again. "
                              "If it keeps happening, contact the study team.",
                      participant=request.url.path.startswith(("/p/", "/join/")))

    R = APIRouter(dependencies=[Depends(researcher_user)])   # researchers and admins
    V = APIRouter(dependencies=[Depends(reviewer_user)])     # blinded review pages: reviewers too
    A = APIRouter(dependencies=[Depends(admin_user)])
    P = APIRouter()                                          # participants: no accounts, bearer-code URLs

    # ------------------------------------------------------------ dashboard
    @R.get("/", response_class=HTMLResponse)
    def dashboard(request: Request, db: Session = Depends(get_db)):
        def count(model, *where):
            return db.scalar(select(func.count()).select_from(model).where(*where)) or 0
        exps = db.scalars(select(Experiment).order_by(Experiment.created_at.desc())).all()
        stats = {
            "concepts": count(Concept), "synthetic_concepts": count(Concept, Concept.is_synthetic.is_(True)),
            "candidates": count(Candidate),
            "pending": count(Candidate, Candidate.review_status == "pending"),
            "approved": count(Candidate, Candidate.review_status == "approved"),
            "rejected": count(Candidate, Candidate.review_status == "rejected"),
            "subjective_pending": count(SubjectiveItem, SubjectiveItem.scored_at.is_(None)),
            "pairs": count(PreferencePair),
        }
        exp_rows = []
        for e in exps:
            n_real = db.scalar(select(func.count()).select_from(Observation).join(Assignment, Observation.assignment_id == Assignment.id)
                               .join(Participant, Assignment.participant_id == Participant.id)
                               .where(Assignment.experiment_id == e.id, Participant.is_simulated.is_(False))) or 0
            n_sim = db.scalar(select(func.count()).select_from(Observation).join(Assignment, Observation.assignment_id == Assignment.id)
                              .join(Participant, Assignment.participant_id == Participant.id)
                              .where(Assignment.experiment_id == e.id, Participant.is_simulated.is_(True))) or 0
            exp_rows.append((e, n_real, n_sim))
        return render(request, "dashboard.html", stats=stats, exps=exp_rows, researcher=True,
                      leakage=splits.check_leakage(db))

    # ------------------------------------------------------------- concepts
    @R.get("/concepts", response_class=HTMLResponse)
    def concepts(request: Request, db: Session = Depends(get_db)):
        rows = []
        for c in db.scalars(select(Concept).order_by(Concept.domain, Concept.id)):
            n = db.scalar(select(func.count()).select_from(Candidate).where(Candidate.concept_id == c.id))
            rows.append((c, n, splits.split_of(db, c.family_id)))
        return render(request, "concepts.html", rows=rows, researcher=True)

    def _form_ctx(c: Concept | None, error: str | None = None, values: dict | None = None):
        return dict(c=c, values=values, error=error, domains=DOMAINS, levels=AUDIENCE_LEVELS,
                    locales=SUPPORTED_LOCALES, researcher=True)

    @R.get("/concepts/new", response_class=HTMLResponse)
    def concept_new(request: Request):
        return render(request, "concept_form.html", **_form_ctx(None))

    @R.get("/concepts/{cid}/edit", response_class=HTMLResponse)
    def concept_edit(request: Request, cid: str, db: Session = Depends(get_db)):
        c = db.get(Concept, cid)
        if not c:
            raise ValueError("unknown concept")
        return render(request, "concept_form.html", **_form_ctx(c))

    @R.post("/concepts/save")
    def concept_save(request: Request, db: Session = Depends(get_db),
                     id: str = Form(...), family_id: str = Form(...), source_id: str = Form(""), locale: str = Form("en"),
                     domain: str = Form(...), audience_level: str = Form(...), title: str = Form(""),
                     prompt: str = Form(...), reference_facts: str = Form(...), quiz_items: str = Form(...),
                     rubric_version: str = Form("rubric-v1"), source_license: str = Form(...),
                     is_synthetic: str = Form("")):
        values = dict(id=id, family_id=family_id, source_id=source_id or None, locale=locale, domain=domain,
                      audience_level=audience_level, title=title, prompt=prompt,
                      reference_facts=[ln.strip() for ln in reference_facts.splitlines() if ln.strip()],
                      rubric_version=rubric_version, source_license=source_license, is_synthetic=bool(is_synthetic))
        try:
            values["quiz_items"] = json.loads(quiz_items)
            service.upsert_concept(db, ConceptIn(**values))
        except (ValueError, ValidationError) as e:  # re-show the form with the message and the user's input
            db.rollback()
            existing = db.get(Concept, id)
            raw = {**values, "reference_facts": reference_facts, "quiz_items": quiz_items}
            return render(request, "concept_form.html", 400, **_form_ctx(existing, fmt_errors(e), raw))
        return RedirectResponse(f"/concepts/{id}", 303)

    @R.get("/concepts/{cid}", response_class=HTMLResponse)
    def concept_view(request: Request, cid: str, db: Session = Depends(get_db)):
        c = db.get(Concept, cid)
        if not c:
            raise ValueError("unknown concept")
        cands = db.scalars(select(Candidate).where(Candidate.concept_id == cid).order_by(Candidate.id)).all()
        return render(request, "concept_view.html", c=c, cands=cands, split=splits.split_of(db, c.family_id), researcher=True)

    # ----------------------------------------------------------- candidates
    @R.get("/candidates", response_class=HTMLResponse)
    def candidates(request: Request, db: Session = Depends(get_db), status: str = "", msg: str = ""):
        q = select(Candidate).order_by(Candidate.concept_id, Candidate.id)
        if status:
            q = q.where(Candidate.review_status == status)
        return render(request, "candidates.html", cands=db.scalars(q).all(), msg=msg, researcher=True)

    @R.post("/candidates/import")
    async def candidates_import(request: Request, db: Session = Depends(get_db), file: UploadFile = File(...)):
        text = (await file.read(get_settings().max_body_bytes + 1)).decode("utf-8", errors="replace")
        ok, errors = service.import_candidates_jsonl(db, text.splitlines())
        act(db, request, 'candidates_imported', f'{ok} ok, {len(errors)} rejected')
        msg = f"Imported {ok} candidates." + (f" {len(errors)} rejected: " + " | ".join(errors[:5]) if errors else "")
        return RedirectResponse("/candidates?msg=" + quote(msg), 303)

    @R.get("/candidates/{cid}", response_class=HTMLResponse)
    def candidate_view(request: Request, cid: str, db: Session = Depends(get_db)):
        c = db.get(Candidate, cid)
        if not c:
            raise ValueError("unknown candidate")
        reviews = db.scalars(select(Review).where(Review.candidate_id == cid).order_by(Review.id)).all()
        return render(request, "candidate_view.html", c=c, reviews=reviews, concept=db.get(Concept, c.concept_id), researcher=True)

    @V.get("/review", response_class=HTMLResponse)
    def review_next(request: Request, db: Session = Depends(get_db), reviewer: str = "", user: UserCtx = Depends(reviewer_user)):
        reviewer = reviewer if user.local else user.username   # logged-in identity cannot be spoofed
        """Blinded factual review: no model, condition or provenance is shown."""
        cand = None
        if reviewer:
            target = get_settings().target_reviews
            counts = dict(db.execute(select(Review.candidate_id, func.count()).group_by(Review.candidate_id)).all())
            open_ = db.scalars(select(Candidate).where(Candidate.review_status != "rejected")).all()
            mine = set(db.scalars(select(Review.candidate_id).where(Review.reviewer_id == reviewer)))
            pool = [c for c in open_ if counts.get(c.id, 0) < target and c.id not in mine
                    and (c.provenance or {}).get("contributor_id") != reviewer]
            order = shuffled(sorted(c.id for c in pool), f"review|{reviewer}")
            cand = db.get(Candidate, order[0]) if order else None
        return render(request, "review.html", reviewer=reviewer, cand=cand,
                      concept=db.get(Concept, cand.concept_id) if cand else None, researcher=True,
                      remaining=(len(order) if reviewer and cand else 0))

    @V.post("/review")
    def review_submit(request: Request, db: Session = Depends(get_db), candidate_id: str = Form(...),
                      user: UserCtx = Depends(reviewer_user), reviewer_id: str = Form(""), accuracy_score: int = Form(...), approval_status: str = Form(...),
                      factual_errors: str = Form(""), notes: str = Form("")):
        reviewer_id = reviewer_id if user.local else user.username
        service.add_review(db, ReviewIn(
            candidate_id=candidate_id, reviewer_id=reviewer_id, accuracy_score=accuracy_score,
            approval_status=approval_status, notes=notes,
            factual_errors=[ln.strip() for ln in factual_errors.splitlines() if ln.strip()],
            rubric_version=db.get(Concept, db.get(Candidate, candidate_id).concept_id).rubric_version))
        return RedirectResponse(f"/review?reviewer={reviewer_id}", 303)

    # ---------------------------------------------------------- experiments
    @R.get("/experiments", response_class=HTMLResponse)
    def experiments(request: Request, db: Session = Depends(get_db)):
        return render(request, "experiments.html", exps=db.scalars(select(Experiment).order_by(Experiment.created_at.desc())).all(),
                      researcher=True)

    @R.get("/experiments/new", response_class=HTMLResponse)
    def experiment_new(request: Request, db: Session = Depends(get_db)):
        eligible = []
        for c in db.scalars(select(Concept).order_by(Concept.id)):
            n = db.scalar(select(func.count()).select_from(Candidate).where(Candidate.concept_id == c.id, Candidate.review_status == "approved"))
            eligible.append((c, n))
        return render(request, "experiment_form.html", eligible=eligible, researcher=True)

    @R.post("/experiments")
    async def experiment_create(request: Request, db: Session = Depends(get_db)):
        f = await request.form()
        eff = f.get("min_meaningful_effect")
        service.create_experiment(db, ExperimentIn(
            id=f.get("id", ""), name=f.get("name", ""), seed=int(f.get("seed") or 20270101),
            concept_ids=f.getlist("concept_ids"), reference_condition=(f.get("reference_condition") or None),
            min_meaningful_effect=float(eff) if eff else None,
            retention_delay_hours=int(f.get("retention_delay_hours") or 24), is_demo=bool(f.get("is_demo")),
            analysis_plan=f.get("analysis_plan", ""),
            max_participants=int(f.get("max_participants")) if f.get("max_participants") else None,
            participant_info={k: str(f.get(k, "")).strip()[:1500] for k in
                              ("organisation", "contact", "compensation", "minutes", "debrief_extra") if str(f.get(k, "")).strip()}))
        act(db, request, "experiment_created", str(f.get("id")))
        return RedirectResponse(f"/experiments/{f.get('id')}", 303)

    def _exp(db: Session, eid: str) -> Experiment:
        e = db.get(Experiment, eid)
        if not e:
            raise ValueError("unknown experiment")
        return e

    @R.get("/experiments/{eid}", response_class=HTMLResponse)
    def experiment_view(request: Request, eid: str, db: Session = Depends(get_db)):
        e = _exp(db, eid)
        n_part = db.scalar(select(func.count()).select_from(Participant).where(Participant.experiment_id == eid)) or 0
        join_url = f"{request.base_url}join/{eid}" + (f"?k={e.join_code}" if e.join_code else "")
        return render(request, "experiment_view.html", e=e, n_part=n_part, join_url=join_url, researcher=True,
                      concepts=[db.get(Concept, ec.concept_id) for ec in e.concepts])

    @R.post("/experiments/{eid}/{action}")
    def experiment_action(request: Request, eid: str, action: str, db: Session = Depends(get_db)):
        e = _exp(db, eid)
        act(db, request, f'experiment_{action}', eid)
        if action == "lock":
            service.lock_analysis(db, e)
        elif action == "activate":
            service.activate_experiment(db, e)
        elif action == "close":
            service.close_experiment(e)
        else:
            raise ValueError("unknown action")
        return RedirectResponse(f"/experiments/{eid}", 303)

    @R.get("/experiments/{eid}/results", response_class=HTMLResponse)
    def results(request: Request, eid: str, db: Session = Depends(get_db)):
        e = _exp(db, eid)
        return render(request, "results.html", e=e, r=build_results(db, e), researcher=True)

    @R.get("/experiments/{eid}/pilot", response_class=HTMLResponse)
    def pilot(request: Request, eid: str, db: Session = Depends(get_db)):
        e = _exp(db, eid)
        return render(request, "pilot.html", e=e, r=build_pilot(db, e), researcher=True)

    @R.get("/experiments/{eid}/pilot.md")
    def pilot_md(request: Request, eid: str, db: Session = Depends(get_db)):
        act(db, request, 'export_pilot_report', eid)
        e = _exp(db, eid)
        return _download(render_pilot_markdown(build_pilot(db, e)), f"pilot-{e.id}.md", "text/markdown")

    @R.get("/experiments/{eid}/results.json")
    def results_json(request: Request, eid: str, db: Session = Depends(get_db)):
        act(db, request, 'view_results_json', eid)
        return JSONResponse(build_results(db, _exp(db, eid)))

    # ------------------------------------------------------------ subjective
    @V.get("/subjective", response_class=HTMLResponse)
    def subjective(request: Request, db: Session = Depends(get_db), reviewer: str = "", user: UserCtx = Depends(reviewer_user)):
        reviewer = reviewer if user.local else user.username
        """Blinded: shows question, rubric and the answer only."""
        items = db.scalars(select(SubjectiveItem).where(SubjectiveItem.scored_at.is_(None)).order_by(SubjectiveItem.id)).all()
        order = shuffled([str(i.id) for i in items], f"subj|{reviewer}")
        by_id = {str(i.id): i for i in items}
        rows = []
        for iid in order[:20]:
            it = by_id[iid]
            a = db.get(Assignment, it.assignment_id)
            q = next(x for x in db.get(Concept, a.concept_id).quiz_items if x["id"] == it.item_id)
            rows.append((it, q))
        return render(request, "subjective.html", rows=rows, reviewer=reviewer, total=len(items), researcher=True)

    @V.post("/subjective/{item_id}")
    def subjective_score(item_id: int, db: Session = Depends(get_db), user: UserCtx = Depends(reviewer_user),
                         reviewer_id: str = Form(""), points: float = Form(...)):
        reviewer_id = reviewer_id if user.local else user.username
        service.score_subjective(db, item_id, reviewer_id, points)
        return RedirectResponse(f"/subjective?reviewer={reviewer_id}", 303)

    # --------------------------------------------------------------- pairs
    @R.get("/pairs", response_class=HTMLResponse)
    def pairs(request: Request, db: Session = Depends(get_db), msg: str = ""):
        approved = db.scalars(select(Candidate).where(Candidate.review_status == "approved").order_by(Candidate.concept_id, Candidate.id)).all()
        return render(request, "pairs.html", pairs=db.scalars(select(PreferencePair).order_by(PreferencePair.id)).all(),
                      approved=approved, bases=PAIR_BASES, msg=msg, researcher=True)

    @R.post("/pairs")
    def pair_create(db: Session = Depends(get_db), chosen: str = Form(...), rejected: str = Form(...),
                    reviewer_id: str = Form(...), basis: str = Form(...), rationale: str = Form("")):
        ch = db.get(Candidate, chosen)
        if not ch:
            raise ValueError("unknown candidate")
        service.add_pair(db, PairIn(concept_id=ch.concept_id, chosen_candidate_id=chosen, rejected_candidate_id=rejected,
                                    reviewer_id=reviewer_id, basis=basis, rationale=rationale))
        return RedirectResponse("/pairs?msg=Pair%20saved", 303)

    # -------------------------------------------------------------- exports
    @R.get("/exports", response_class=HTMLResponse)
    def exports_page(request: Request, db: Session = Depends(get_db), msg: str = ""):
        info = {}
        for syn in (False, True):
            try:
                info[syn] = {"sft": exports.export_sft(db, syn).summary(), "dpo": exports.export_dpo(db, syn).summary()}
            except splits.LeakageError as e:
                info[syn] = {"error": str(e)}
        fam = db.scalars(select(FamilySplit).order_by(FamilySplit.split, FamilySplit.family_id)).all()
        return render(request, "exports.html", info=info, fam=fam, msg=msg, dataset_hash=exports.dataset_hash(db),
                      exps=db.scalars(select(Experiment).order_by(Experiment.id)).all(), researcher=True)

    @R.post("/exports/split")
    def exports_split(db: Session = Depends(get_db), lock: str = Form("")):
        splits.make_split(db)
        if lock:
            splits.lock_test_set(db)
        return RedirectResponse("/exports?msg=Split%20updated", 303)

    def _download(text: str, name: str, mime: str = "application/x-ndjson"):
        return Response(text, media_type=mime, headers={"Content-Disposition": f'attachment; filename="{name}"'})

    @R.get("/exports/sft.jsonl")
    def dl_sft(request: Request, db: Session = Depends(get_db), include_synthetic: int = 0):
        act(db, request, 'export_sft', f"synthetic={include_synthetic}")
        res = exports.export_sft(db, bool(include_synthetic))
        return _download("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in res.records),
                         "sft" + (".SYNTHETIC" if include_synthetic else "") + ".jsonl")

    @R.get("/exports/sft.provenance.jsonl")
    def dl_sft_prov(request: Request, db: Session = Depends(get_db), include_synthetic: int = 0):
        act(db, request, 'export_sft_provenance', f"synthetic={include_synthetic}")
        res = exports.export_sft(db, bool(include_synthetic))
        return _download("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in res.provenance),
                         "sft" + (".SYNTHETIC" if include_synthetic else "") + ".provenance.jsonl")

    @R.get("/exports/dpo.jsonl")
    def dl_dpo(request: Request, db: Session = Depends(get_db), include_synthetic: int = 0):
        act(db, request, 'export_dpo', f"synthetic={include_synthetic}")
        res = exports.export_dpo(db, bool(include_synthetic))
        return _download("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in res.records),
                         "dpo" + (".SYNTHETIC" if include_synthetic else "") + ".jsonl")

    @R.get("/exports/dpo.provenance.jsonl")
    def dl_dpo_prov(request: Request, db: Session = Depends(get_db), include_synthetic: int = 0):
        act(db, request, 'export_dpo_provenance', f"synthetic={include_synthetic}")
        res = exports.export_dpo(db, bool(include_synthetic))
        return _download("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in res.provenance),
                         "dpo" + (".SYNTHETIC" if include_synthetic else "") + ".provenance.jsonl")

    @R.get("/exports/observations.csv")
    def dl_obs(request: Request, experiment_id: str, db: Session = Depends(get_db), include_feedback: int = 0):
        act(db, request, 'export_observations', f"{experiment_id} feedback={include_feedback}")
        e = _exp(db, experiment_id)
        rows = exports.observation_rows(db, e.id, salt=e.id, include_feedback=bool(include_feedback), include_simulated=e.is_demo)
        return _download(exports.observations_csv(rows), f"observations-{e.id}{'.DEMO' if e.is_demo else ''}.csv", "text/csv")

    @R.get("/exports/report.md")
    def dl_report(request: Request, experiment_id: str, db: Session = Depends(get_db)):
        act(db, request, 'export_report', experiment_id)
        e = _exp(db, experiment_id)
        return _download(render_report(db, e), f"report-{e.id}.md", "text/markdown")

    # ============================================================ participant
    def _progress(db: Session, p: Participant, a: Assignment) -> tuple[int, int]:
        order = db.scalars(select(Assignment.id).where(Assignment.participant_id == p.id).order_by(Assignment.id)).all()
        return order.index(a.id) + 1, len(db.get(Experiment, p.experiment_id).concepts)

    def _pp(db: Session, pid: str) -> Participant:
        return service.get_participant(db, pid)

    def _check_invite(e: Experiment, code: str | None) -> None:
        if e.join_code and not secrets.compare_digest((code or "").encode(), e.join_code.encode()):
            raise WorkflowError("This study link is not valid. Please use the exact link you were sent.")

    @P.get("/join/{eid}", response_class=HTMLResponse)
    def join_page(request: Request, eid: str, k: str = "", db: Session = Depends(get_db)):
        e = _exp(db, eid)
        _check_invite(e, k)
        return render(request, "join.html", e=e, k=k, info=e.participant_info or {}, participant=True)

    @P.post("/join/{eid}")
    def join(request: Request, eid: str, db: Session = Depends(get_db), consent: str = Form(""), k: str = Form("")):
        ip = client_key(request)
        if join_limiter.blocked(ip):
            raise WorkflowError("Too many sign-ups from this connection. Please try again later.")
        e = _exp(db, eid)
        _check_invite(e, k)
        join_limiter.hit(ip)
        p = service.join_experiment(db, e, consent=bool(consent))
        return RedirectResponse(f"/p/{p.id}", 303)

    @P.get("/about", response_class=HTMLResponse)
    def about(request: Request):
        return render(request, "about.html", info={}, participant=True)

    @P.get("/p/{pid}", response_class=HTMLResponse)
    def home(request: Request, pid: str, db: Session = Depends(get_db)):
        p = _pp(db, pid)
        e = db.get(Experiment, p.experiment_id)
        mine = db.scalars(select(Assignment).where(Assignment.participant_id == pid)).all()
        done = db.scalar(select(func.count()).select_from(Observation).where(Observation.assignment_id.in_([a.id for a in mine] or [-1]))) or 0
        return render(request, "p_home.html", p=p, e=e, total=len(e.concepts), done=done, info=e.participant_info or {}, participant=True)

    @P.post("/p/{pid}/next")
    def next_(pid: str, db: Session = Depends(get_db)):
        a = service.next_assignment(db, _pp(db, pid))
        return RedirectResponse(f"/p/{pid}/a/{a.id}/read" if a else f"/p/{pid}", 303)

    @P.get("/p/{pid}/a/{aid}/read", response_class=HTMLResponse)
    def read(request: Request, pid: str, aid: int, db: Session = Depends(get_db)):
        p = _pp(db, pid)
        a = service.owned_assignment(db, p, aid)
        if db.get(Observation, a.id):
            return RedirectResponse(f"/p/{pid}/a/{aid}/done", 303)
        if a.read_finished_at is not None:  # no re-reading once the quiz has been reached
            return RedirectResponse(f"/p/{pid}/a/{aid}/quiz", 303)
        service.start_reading(a)
        n, total = _progress(db, p, a)
        return render(request, "p_read.html", p=p, a=a, n=n, total=total, concept=db.get(Concept, a.concept_id),
                      text=db.get(Candidate, a.candidate_id).text, participant=True)

    @P.post("/p/{pid}/a/{aid}/read")
    def read_done(pid: str, aid: int, db: Session = Depends(get_db)):
        a = service.owned_assignment(db, _pp(db, pid), aid)
        service.finish_reading(a)
        return RedirectResponse(f"/p/{pid}/a/{aid}/quiz", 303)

    @P.get("/p/{pid}/a/{aid}/quiz", response_class=HTMLResponse)
    def quiz(request: Request, pid: str, aid: int, db: Session = Depends(get_db)):
        p = _pp(db, pid)
        a = service.owned_assignment(db, p, aid)
        if db.get(Observation, a.id):
            return RedirectResponse(f"/p/{pid}/a/{aid}/done", 303)
        if a.read_finished_at is None:
            return RedirectResponse(f"/p/{pid}/a/{aid}/read", 303)
        concept = db.get(Concept, a.concept_id)
        n, total = _progress(db, p, a)
        return render(request, "p_quiz.html", p=p, a=a, n=n, total=total, concept=concept, items=_public_items(concept), participant=True)

    def _public_items(concept: Concept):
        """Quiz items without keys/rubrics."""
        return [{k: v for k, v in q.items() if k in ("id", "type", "question", "options")} for q in concept.quiz_items]

    @P.post("/p/{pid}/a/{aid}/quiz")
    async def quiz_submit(request: Request, pid: str, aid: int, db: Session = Depends(get_db)):
        a = service.owned_assignment(db, _pp(db, pid), aid)
        f = await request.form()
        concept = db.get(Concept, a.concept_id)
        answers = {q["id"]: str(f.get(f"q_{q['id']}", "")).strip() for q in concept.quiz_items if str(f.get(f"q_{q['id']}", "")).strip()}
        data = ObservationIn(quiz_answers=answers, naturalness_1_5=f.get("naturalness") or 0, clarity_1_5=f.get("clarity") or 0,
                             confidence_0_100=f.get("confidence") or 0, optional_feedback=str(f.get("feedback", "")))
        service.submit_observation(db, a, data)  # duplicate submissions are ignored, first one wins
        return RedirectResponse(f"/p/{pid}/a/{aid}/done", 303)

    @P.get("/p/{pid}/a/{aid}/done", response_class=HTMLResponse)
    def done(request: Request, pid: str, aid: int, db: Session = Depends(get_db)):
        p = _pp(db, pid)
        service.owned_assignment(db, p, aid)
        return render(request, "p_done.html", p=p, participant=True)

    @P.get("/p/{pid}/retention", response_class=HTMLResponse)
    def retention_list(request: Request, pid: str, db: Session = Depends(get_db)):
        p = _pp(db, pid)
        rows = []
        for a in db.scalars(select(Assignment).where(Assignment.participant_id == pid).order_by(Assignment.id)):
            o = db.get(Observation, a.id)
            if o:
                from .models import utcnow
                rows.append((a, db.get(Concept, a.concept_id), o, service.retention_available_at(db, a) <= utcnow()))
        return render(request, "p_retention_list.html", p=p, rows=rows, participant=True)

    @P.get("/p/{pid}/a/{aid}/retention", response_class=HTMLResponse)
    def retention(request: Request, pid: str, aid: int, db: Session = Depends(get_db)):
        from .models import utcnow
        p = _pp(db, pid)
        a = service.owned_assignment(db, p, aid)
        o = db.get(Observation, a.id)
        if o is None:
            raise WorkflowError("complete the main assessment first")
        if o.retention_submitted_at is not None:
            return render(request, "message.html", title="Already submitted", message="Thank you, this follow-up was already submitted.", participant=True)
        if utcnow() < service.retention_available_at(db, a):
            raise WorkflowError(f"this follow-up opens at {service.retention_available_at(db, a):%Y-%m-%d %H:%M} UTC")
        concept = db.get(Concept, a.concept_id)
        return render(request, "p_quiz.html", p=p, a=a, concept=concept, items=_public_items(concept), retention=True, participant=True)

    @P.post("/p/{pid}/a/{aid}/retention")
    async def retention_submit(request: Request, pid: str, aid: int, db: Session = Depends(get_db)):
        a = service.owned_assignment(db, _pp(db, pid), aid)
        f = await request.form()
        concept = db.get(Concept, a.concept_id)
        answers = {q["id"]: str(f.get(f"q_{q['id']}", "")).strip() for q in concept.quiz_items if str(f.get(f"q_{q['id']}", "")).strip()}
        service.submit_retention(db, a, answers)
        return RedirectResponse(f"/p/{pid}/a/{aid}/done", 303)

    @P.get("/p/{pid}/withdraw", response_class=HTMLResponse)
    def withdraw_page(request: Request, pid: str, db: Session = Depends(get_db)):
        return render(request, "p_withdraw.html", p=_pp(db, pid), participant=True)

    @P.post("/p/{pid}/withdraw", response_class=HTMLResponse)
    def withdraw(request: Request, pid: str, db: Session = Depends(get_db)):
        _pp(db, pid)
        counts = service.withdraw_participant(db, pid)
        accounts.audit(db, "participant", "participant_withdrawn", f"{pid} {counts}")
        return render(request, "message.html", title="Your data was deleted",
                      message="Your responses have been deleted and you have been withdrawn. Data already included in an "
                              "exported dataset before withdrawal cannot be recalled; see the privacy notice.", participant=True)

    # ------------------------------------------------------------ login
    @P.get("/login", response_class=HTMLResponse)
    def login_page(request: Request, next: str = ""):
        if not is_public():
            return RedirectResponse("/", 303)
        return render(request, "login.html", next=safe_next(next), error=None)

    @P.post("/login")
    def login(request: Request, db: Session = Depends(get_db), username: str = Form(""), password: str = Form(""),
              next: str = Form("")):
        if not is_public():
            return RedirectResponse("/", 303)
        ip, uname = client_key(request), username.strip().lower()[:80]
        for lim, key in ((login_limiter, ip), (user_limiter, uname)):
            if lim.blocked(key):
                accounts.audit(db, uname or "-", "login_blocked", f"ip={ip}")
                db.commit()
                return render(request, "login.html", 429, next=safe_next(next),
                              error=f"Too many failed attempts. Try again in about {max(1, lim.retry_after(key) // 60)} minutes.")
        u = accounts.authenticate(db, uname, password)
        if u is None:
            login_limiter.hit(ip)
            user_limiter.hit(uname)
            accounts.audit(db, uname or "-", "login_failed", f"ip={ip}")
            db.commit()
            return render(request, "login.html", 401, next=safe_next(next), error="Wrong username or password.")
        login_limiter.reset(ip)
        user_limiter.reset(uname)
        request.session.clear()                     # new session on login (no fixation)
        request.session["user"] = u.username
        accounts.audit(db, u.username, "login", f"ip={ip}")
        return RedirectResponse(safe_next(next), 303)

    @P.post("/logout")
    def logout(request: Request, db: Session = Depends(get_db)):
        name = request.session.get("user")
        request.session.clear()
        if name:
            accounts.audit(db, name, "logout")
        return RedirectResponse("/login" if is_public() else "/", 303)

    @A.get("/audit", response_class=HTMLResponse)
    def audit_page(request: Request, db: Session = Depends(get_db)):
        rows = db.scalars(select(AuditEvent).order_by(AuditEvent.id.desc()).limit(300)).all()
        return render(request, "audit.html", rows=rows)

    app.include_router(R)
    app.include_router(V)
    app.include_router(A)
    app.include_router(P)
    return app


def app_factory() -> FastAPI:  # for `uvicorn app.main:app_factory --factory`
    return create_app()
