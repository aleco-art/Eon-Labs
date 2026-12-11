# CLAUDE.md — comm-benchmark

Local research benchmark for human comprehension of model explanations. See README.md.

## Commands
* Install: `python3 -m venv .venv && . .venv/bin/activate && pip install -e ".[dev]"`
* Test: `pytest` (all must pass; tests use temp SQLite files, no network)
* Demo data: `python -m app.cli demo` · Serve: `python -m app.cli serve`

## Rules (from the founder brief)
* Never fabricate experimental evidence. Synthetic fixtures (`is_synthetic`, author_type `synthetic-fixture`) and the
  simulator (`is_demo` experiments, `is_simulated` participants) must stay clearly labelled; real exports exclude them by default.
* No paid API calls, deployment, compute purchase or personal-data upload without explicit user approval. Adapters are opt-in, loopback-only by default.
* Keep separate: comprehension (quiz), factual accuracy (blinded reviewers), preference (human pairs). Never derive DPO pairs from quiz scores.
* Hide condition labels from participants and from review/open-answer pages (tests assert this).
* Never train on or export held-out/unassigned concepts; splits are by family + source. Don't weaken `exports._guard`/`_eligible_split`.
* Claim only what was run: training loop is untested; stats are exploratory below thresholds.
* Pilot metrics must say "insufficient"/"not estimable" rather than invent a number; never power a study on a pilot's observed effect.
* Security: public mode must stay fail-closed; keep the same-origin check, CSP and `tests/test_security.py` passing. Participant pages must stay plain English (`tests/test_participant_content.py`).
* No secrets in the repo (`.env` is ignored). No medical/legal content in the initial dataset.

## Map
`app/service.py` workflow · `scoring.py` · `randomization.py` · `splits.py` · `stats.py` · `analysis.py` (results) · `exports.py` · `report.py` ·
`main.py` routes · `templates/` · `cli.py` · `reliability.py` + `pilot.py` (milestone B metrics, gates, pilot report) · `security.py` (middleware, hashing, rate limits) · `accounts.py` (users, audit) · `seed.py` (fixtures + null-effect simulator) · `training/` (pre-flight + TRL/PEFT entry points).
