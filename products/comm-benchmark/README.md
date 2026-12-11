# Human Communication Benchmark (milestone A: local benchmark)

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
pytest                                   # 65 tests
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
`privacy.md` (consent, withdrawal, retention, rights), `dataset_card.md` (template). Training: `training/README.md`.

## Limitations and privacy boundaries

* Local MVP: **no authentication** by default (optional shared password via `COMM_BENCH_RESEARCHER_TOKEN` is convenience, not security),
  no CSRF protection, no TLS. Do not expose it, and do not run it with external participants until authentication,
  authorization, a security review, a real consent form and GDPR obligations are in place.
* Pseudonymous codes only; no names/emails/IPs stored; free text may still contain personal data.
* The demo experiment uses a **null-effect simulator**: every condition has the same success probability. Its output demonstrates
  the pipeline, not any finding. `fixture-baseline` / `fixture-scaffolded` differ only in writing style and make no claim.
* Statistics are deliberately simple (numpy only): bootstrap with few participants/concepts is unreliable; a confirmatory
  analysis should add a mixed-effects model with crossed random effects, reviewed by a statistician.
* Quiz reliability (KR-20) and reviewer agreement (kappa) are not computed yet: milestone B work.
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

Milestone B pilot (consent form, ≥2 reviewers/candidate, item analysis, kappa, pilot SD → sample size); add auth/CSRF before any
external use; Spanish locale content; then C (training on real approved data) and D (reproducible report, dataset card, buyer interviews).
