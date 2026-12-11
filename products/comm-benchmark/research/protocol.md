# Research protocol (v0.1 draft — for review before any real participant)

## Question
Do explanations produced under different conditions (unchanged baseline, prompt-only baseline,
post-trained model) differ in how well **people understand and retain** the concept, without
losing factual accuracy?

## Constructs and measures (kept separate on purpose)
| Construct | Measure | Who judges | Role |
|---|---|---|---|
| Comprehension | objective quiz score 0–100 against a key declared before data collection | automatic | **primary** |
| Retention | same quiz after a delay (`retention_delay_hours`) | automatic | secondary |
| Factual accuracy | reviewer-counted factual errors + 0–100 score vs reference facts | blinded expert reviewers | secondary; also a release gate |
| Perceived naturalness / clarity | 1–5 ratings | participant | secondary, descriptive only |
| Confidence calibration | confidence 0–100 vs quiz score | participant + automatic | secondary |
| Length, reading time | words; server-measured seconds | automatic | secondary |
| Pairwise preference | human reviewer judgment (`PreferencePair`) | reviewer | only for DPO data; never derived from quiz scores |

Open-ended answers are queued for blinded human scoring and do **not** enter the primary score.

## Design
* Between-participant per concept: each participant sees exactly **one** explanation per concept
  and never a competing explanation for it before the quiz.
* Randomization: `block-v1`, a pure function of (seed, experiment, concept, arrival index,
  candidate ids). Arms are balanced to within 1 per concept. Participants never see condition labels.
* Reading and quiz are separate screens; the text cannot be re-read after continuing.
* Candidate texts are factually reviewed *before* the experiment; only approved candidates enter it.
  Quiz keys and arms are frozen at activation (hash recorded).
* Concepts are split by **family and source** into train/dev/test before any training; the test
  split can be locked. Training exports contain train-split concepts only.

## Analysis
Predeclare and lock in the experiment record before data collection (see `analysis_plan.md`).
Contrasts use a crossed participant×concept cluster bootstrap. Anything below the sample thresholds,
or without a locked plan, is labelled **exploratory**. No causal claims from uncontrolled ratings.
Sample size is estimated from pilot variance and a predeclared minimum meaningful effect.

## Stages
1. **Pilot** (milestone B, see `pilot_protocol.md`): consenting participants; check quiz reliability (item analysis,
   Cronbach's alpha / KR-20), reviewer agreement (≥2 reviewers per candidate; Cohen's kappa on
   approve/reject), estimate SD and effect sizes, then size the confirmatory study.
2. **Confirmatory** on locked held-out concepts and unseen participants, with the plan locked.

## Not in scope
No medical or legal advice content. No inference of sensitive traits or cognitive diagnoses.
No participant-facing use until authentication, consent text, security review and GDPR
requirements (`privacy.md`) are met.
