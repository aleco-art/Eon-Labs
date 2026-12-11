# Human Communication Benchmark (milestone A: local benchmark · milestone B tooling: pilot)

A local research tool for measuring **how well model explanations communicate knowledge to people**:
create explanation tasks, compare candidate explanations, run blinded human comprehension
experiments, review factual accuracy separately from preference, and export approved training data.

> **Status:** working local MVP. There are **no real participants, no real results, no trained model and no
> validated findings.** Everything bundled is synthetic and labelled so. Not production-ready (see Limitations).

## Quick start (exact commands)

Requires Python 3.11+. From the repository root:

```bash
cd products/comm-benchmark
python3 -m venv .venv && . .venv/bin/activate
pip install -e ".[dev]"
pytest                                   # full suite incl. security + real-browser smoke test (browser test skips if node/playwright missing)
python -m app.cli demo --participants 24 # SYNTHETIC fixtures + simulated null-effect demo experiment
python -m app.cli serve                  # http://127.0.0.1:8000
```

(`scripts/run_local.sh` does all of the above.) The database is `data/benchmark.db` (SQLite, git-ignored).
Open `http://127.0.0.1:8000` (researcher) and `http://127.0.0.1:8000/join/demo-simulated` (participant view
of the demo experiment). Config: copy `.env.example`; nothing is required.

## Workflow

1. **Concept** (`/concepts`): id, family, locale, domain, audience level, prompt, reference facts, quiz with a
   predeclared key (mcq / numeric / short text / open), rubric version, source license. Keys freeze once participants
   have assignments.
2. **Candidates** (`/candidates`): import JSONL, or `python -m app.cli generate --adapter mock|http`.
3. **Blinded factual review** (`/review`): reviewers see text + reference facts only. Candidates need
   `COMM_BENCH_REQUIRED_APPROVALS` approvals (default 1; use 2 for real studies); any rejection vetoes.
4. **Experiment** (`/experiments/new`): choose concepts, reference condition, minimum meaningful effect, analysis plan.
   *Lock* the plan, then *Activate* (freezes quiz-key hashes and arms; needs ≥2 approved candidates from ≥2 conditions per concept).
5. **Participants** open `/join/<experiment-id>`: consent → read (timed server-side, cannot be re-read) → quiz + naturalness,
   clarity, confidence, optional feedback. One explanation per concept per participant; condition labels never shown;
   duplicate submissions are ignored (first wins). Delayed **retention** quiz at `/p/<code>/retention`. **Withdrawal** deletes data.
6. **Open answers** (`/subjective`) are scored blind and never enter the primary score.
7. **Results** (`/experiments/<id>/results`): n, means, SD, CIs, Hedges' g, crossed participant×concept cluster-bootstrap
   contrast vs reference, factual-error rates and regressions, calibration, a sample-size planning aid. Empty and tiny
   samples are handled; anything below thresholds or without a locked plan is **exploratory**.
8. **Exports** (`/exports` or CLI): anonymized observations CSV, reproducible Markdown report (model/version/config,
   seed, dataset hash), **SFT** and **DPO** JSONL with separate provenance files.

CLI: `python -m app.cli --help` (seed, import-concepts, import-candidates, generate, split, check-leakage, export-sft,
export-dpo, export-observations, report, sample-size, serve).

## Pilot (milestone B): is the measurement good enough?

Protocol: `research/pilot_protocol.md` (thresholds to fix beforehand, reviewer calibration, cognitive interviews, run, decision),
`research/consent_form_template.md`, `research/reviewer_calibration.md`.

```bash
export COMM_BENCH_TARGET_REVIEWS=2            # queue each candidate for 2 different blinded reviewers
python -m app.cli pilot-report <experiment-id> --min-effect 10     # or open /experiments/<id>/pilot
```
It reports, per concept, quiz reliability (Cronbach α = KR-20, bootstrap CI) and item analysis (difficulty, corrected item-total
correlation, floor/ceiling and negative-discrimination flags); reviewer agreement (Cohen's κ per reviewer pair, Fleiss κ,
percent agreement, accuracy-score spread, disagreement list); feasibility (completion, withdrawals, fast reads); pooled SD,
ICC by participant and concept with the implied design effect; and a sample-size table at the **predeclared** minimum
meaningful effect. Gates give pass / fail / insufficient and a verdict. This is a decision aid: coefficients on pilot-sized
data are imprecise (CIs are shown), κ is reported as *not estimable* when raters never disagree or never vary, and the
observed condition effect is deliberately not used for powering. Revised items go in as new concept ids (`<id>-v2`, same family).

## Randomization, scoring, leakage (what is guaranteed)

* **Randomization `block-v1`**: permuted blocks per (experiment, concept); a pure SHA-256 function of
  (seed, experiment, concept, arrival index, candidate ids) → reproducible, balanced to ±1, independent of Python version.
* **Scoring**: objective items only (mcq, numeric with tolerance and `3/4` / `0,75` parsing, normalized short text); score 0–100
  over objective points; no objective items → no score (never fabricated).
* **Leakage**: splits are per concept *family*, and families sharing a `source_id` are merged. Test split can be locked.
  Exports take **train-split concepts only**, approved candidates only, and refuse to run if a source straddles splits.
* **SFT** requires human authorship + recorded training and commercial-use rights; **DPO** requires human-judged pairs, both
  texts approved, a reviewer who is not a contributor, and a basis that is not a quiz score. Quiz performance is never
  converted to preference automatically. Formats follow TRL conversational formats (**not yet run against TRL here**; validate
  with your trainer version).

## Replacing mock data with real data

1. Don't use the fixtures: skip `seed`/`demo`, or delete `data/benchmark.db`.
2. Write concepts as JSON (see `fixtures/concepts.json` for the schema) with `is_synthetic: false`, a real `source_license`, and a
   quiz key written *before* seeing any responses → `python -m app.cli import-concepts my_concepts.json`.
3. Import candidates (`condition` = e.g. `baseline`, `prompt-only`, `post-trained`; include `model_id`, `model_version`,
   `generation_config`; `provenance` with `contributor_id`, `training_allowed`, `commercial_use_allowed`, `license`) →
   `import-candidates`. Optional real model: set `COMM_BENCH_ADAPTER_URL`/`MODEL` and run `generate --adapter http`
   (loopback only unless you add `--allow-remote` after approving cost and data sharing; nothing is called by default).
4. Get ≥2 independent blinded reviews per candidate, `split`, lock the analysis plan, activate, collect, `report`.

## Research protocol and policies

`research/protocol.md` (design, constructs), `analysis_plan.md` (predeclaration template), `rubric_v1.md`,
`privacy.md` (consent, withdrawal, retention, rights), `security.md` (public deployment), `participant_guide.md` (plain-English study explanation, recruitment text), `dataset_card.md` (template). Training: `training/README.md`.

## Limitations and privacy boundaries

* **Two modes.** `local` (default) has no login and refuses non-loopback hosts. `public` (`COMM_BENCH_MODE=public`) adds accounts
  (admin / researcher / reviewer), scrypt passwords, signed cookies, login rate limiting, same-origin (CSRF) checks, invite-code join links,
  participant caps, security headers and an audit log, and refuses to start without a strong secret and explicit allowed hosts.
  See `research/security.md` (setup, reverse proxy, limits). **There is no built-in TLS**: put it behind HTTPS.
* Not externally security-reviewed or pen-tested. No 2FA, no email password reset (CLI only), in-memory per-process rate limits.
  A real consent form, ethics approval and GDPR obligations remain yours (`research/privacy.md`).
* Pseudonymous codes only; no names/emails/IPs stored; free text may still contain personal data.
* The demo experiment uses a **null-effect simulator**: every condition has the same success probability. Its output demonstrates
  the pipeline, not any finding. `fixture-baseline` / `fixture-scaffolded` differ only in writing style and make no claim.
* Statistics are deliberately simple (numpy only): bootstrap with few participants/concepts is unreliable; a confirmatory
  analysis should add a mixed-effects model with crossed random effects, reviewed by a statistician.
* Pilot metrics are implemented and tested on simulated data only; **no real pilot has been run**. The default gate thresholds are conventions to be fixed in your pilot plan, not validated standards. Design effects use one-way ICCs, not a crossed mixed model.
* The join page has one consent checkbox; add a separate optional-sharing consent before using data for anything beyond the study.
* Training scripts: pre-flight tested; the training loop has not been run (no GPU here). No compute cost has been recorded.

## Layout

```
app/        FastAPI app, models, service logic, scoring, randomization, splits, stats, exports, report, CLI, templates
research/   protocol, analysis plan, rubric, privacy policy, dataset card template
training/   SFT/DPO entry points (dry-run tested), configs
fixtures/   SYNTHETIC demo concepts and candidates
scripts/    run_local.sh
tests/      pytest suite (unit + end-to-end HTTP)
```

## Next steps

Run the milestone B pilot following `research/pilot_protocol.md` (needs real concepts, ≥2 expert reviewers, consenting participants); add auth/CSRF before any
external use; Spanish locale content; then C (training on real approved data) and D (reproducible report, dataset card, buyer interviews).

## Running for participants (public mode)

```bash
export COMM_BENCH_MODE=public COMM_BENCH_SECRET_KEY=$(python -c "import secrets;print(secrets.token_urlsafe(48))")
export COMM_BENCH_ALLOWED_HOSTS=study.example.org COMM_BENCH_TRUSTED_PROXY=1
python -m app.cli create-user alice --role admin       # prompts for a password (12+ chars)
python -m app.cli serve --host 127.0.0.1 --port 8000   # reverse proxy with TLS in front
```
Researchers sign in at `/login`; participants never need an account: they open the experiment's invite link (`/join/<id>?k=<code>`),
which shows a plain-English explanation of the study (`/about`) before consent.
