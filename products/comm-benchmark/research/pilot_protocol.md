# Pilot protocol (milestone B) — draft for team review

**Purpose of the pilot:** decide whether the *measurement* is good enough to run a confirmatory study, and
size that study. The pilot is **not** designed to show that any model is better. Do not report its
condition contrast as a finding, and do not power the confirmatory study on its observed effect.

> Not legal advice. Before recruiting anyone: ethics review (if you are affiliated with an institution),
> a lawful basis and DPIA assessment under GDPR, a final consent form, authentication in front of the
> researcher pages, and a security review (`privacy.md`). The local app alone is not sufficient.

## 0. Fix before any data (write into the experiment's analysis plan and lock it)
| Decision | Default | Your value |
|---|---|---|
| Concepts per pilot experiment | ≤ 6 (≈ 20 min per participant) | |
| Pilot participants | 30–40 (gate: ≥ 30) | |
| Respondents per concept (reliability) | ≥ 20 (gate), 30+ preferred | |
| Quiz reliability floor (Cronbach α per concept) | ≥ 0.60 for a pilot (short quizzes); aim ≥ 0.70 in v2 | |
| Reviewer agreement floor (κ) | ≥ 0.60, ≥ 2 independent reviewers per candidate | |
| Completion rate | ≥ 80 % finish all concepts | |
| Fast-reading flag | reads < 5 s; ≤ 10 % of reads | |
| Minimum meaningful effect (quiz points, 0–100) | justify, e.g. 10 | |
| Retention delay | 24–72 h | |
| Compensation | fair hourly rate, paid regardless of score or completion of the retention step | |

Thresholds can be changed, but only **before** looking at pilot data, and the change is recorded.

## 1. Materials freeze
1. Concepts, reference facts and quiz keys written by a domain expert who is **not** the author of the explanations under test.
2. Candidates for ≥ 2 conditions per concept (baseline + one other), model id/version/config/prompts recorded.
3. Items: 3–5 objective items per concept covering distinct facts (α needs ≥ 2, ideally ≥ 4); no item answerable
   from the question alone; distractors plausible; each open item has a rubric.
4. Dry run on a throwaway database (`COMM_BENCH_DATABASE_URL=sqlite:///./data/dryrun.db`) with team members; their data are discarded.

## 2. Reviewer calibration (before the participant pilot)
* 2–3 reviewers, set `COMM_BENCH_TARGET_REVIEWS=2` (or 3) so every candidate is queued for that many *different* reviewers.
* Round 1: all reviewers independently review ~10 candidates through `/review` (blinded). Compute κ with `pilot-report`.
* Discuss every disagreement against the reference facts; amend `rubric_v1.md` wording (bump to `rubric-v2`), **not** the reviews already filed.
* Round 2: fresh candidates, independent again. Proceed when κ ≥ floor and percent agreement is reported alongside it
  (κ is unstable when almost every candidate is approved; if prevalence is extreme say so and rely on agreement + adjudication).
* Disagreements on a candidate that will be shown to participants are adjudicated by a third reviewer; any rejection vetoes.
* Reviewers never review texts they authored (enforced) and do not see condition/model (blinded page).

## 3. Cognitive interviews (n ≈ 5, qualitative, optional but recommended)
Participants read one explanation and answer the quiz while thinking aloud. Fix ambiguous wording, keys that
penalise correct answers (e.g. unit/format issues), and instructions. Revised items get **new concept ids**
(`<id>-v2`, same `family_id`, so the split is unchanged). Interview notes are not stored in this app.

## 4. Pilot run
* Recruit adults fluent in English through a channel you control; no screening on sensitive traits; record nothing beyond the app's fields.
* Create the experiment from the UI, fill the plan from §0, **lock the plan, then activate** (freezes keys and arms).
* Share `/join/<experiment-id>`. Each participant reads one explanation per concept and takes the quiz; the retention link
  becomes available after the delay. Remind participants once; a retention reminder must not depend on their score.
* Monitor only operational metrics during collection (completion, errors). Do not look at condition contrasts; do not add
  participants "until it looks good".
* Handle withdrawals immediately (`/p/<code>/withdraw` or by researcher request); log the date.

## 5. Analysis and decision
```bash
python -m app.cli pilot-report <experiment-id> --min-effect 10      # or /experiments/<id>/pilot
```
Read the gates in this order: feasibility (participants, completion, reading time) → quiz reliability and item flags →
reviewer coverage and agreement → variance/design-effect → sample-size table.
* **All gates pass:** write the confirmatory plan (`analysis_plan.md`) using the n from the sensitivity table at the *predeclared*
  minimum effect, round up, add a margin for dropouts, lock it, and register held-out concepts (`split`, `--lock-test`).
* **Any gate fails:** fix the cause, re-pilot the changed materials. Typical fixes: add/reword items (α), remove floor/ceiling or
  negative-discrimination items, sharpen the rubric (κ), shorten the task (completion).
* **Insufficient:** collect more pilot data; do not interpret.
* Pilot data are **not pooled** into the confirmatory analysis when items or texts changed. Pilot participants should not be
  recruited again for the confirmatory study.

## 6. What the pilot can and cannot establish
Can: whether quizzes discriminate between people, whether reviewers agree, how long tasks take, variance and clustering inputs
for sizing, bugs and wording problems. Cannot: that one condition communicates better, that results generalise beyond these
concepts, participants and locale, or anything causal about ratings.

## 7. Outputs to keep
Pilot report (Markdown, with dataset hash and thresholds), the locked plan, list of revised items with reasons, reviewer
calibration notes, count of withdrawals, and the decision (go / revise / stop) with date and names.

## Checklist
- [ ] Ethics / legal basis / DPIA decision recorded
- [ ] Public mode configured (`research/security.md` checklist), TLS in front, backups, deletion procedure in place
- [ ] Final consent text loaded (see `consent_form_template.md`); sharing consent separated from participation consent
- [ ] Thresholds, minimum meaningful effect, retention delay written in the locked plan
- [ ] Two independent blinded reviews per candidate; κ and agreement computed; disagreements adjudicated
- [ ] Dry run on throwaway DB; no pilot data from team members in the real DB
- [ ] Payment process works and is independent of performance
- [ ] Withdrawal contact and process tested
- [ ] `pilot-report` run, decision recorded, revised items versioned as new concept ids
