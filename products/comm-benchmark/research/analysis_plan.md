# Analysis plan template (copy into the experiment's "analysis plan" field and LOCK before activating)

* **Primary outcome:** objective quiz score (0–100), items scored by `app/scoring.py`, key hash frozen at activation.
* **Reference condition:** (e.g. `baseline`).  **Contrasts:** each other condition minus reference.
* **Minimum meaningful effect:** __ quiz points (justify: e.g. equivalent to one extra correct item on a 4-item quiz = 25 points; or smallest effect worth the training cost).
* **Estimator:** difference in condition means with 95% crossed-cluster bootstrap CI over participants and concepts; Hedges' g as a secondary scale-free size. Claim "meaningful improvement" only if the CI lower bound ≥ the minimum meaningful effect.
* **Sample size:** __ observations per condition, derived from pilot pooled SD __ with design effect __ (`python -m app.cli sample-size --sd .. --min-effect ..`).
* **Exclusions (decided now, applied blind):** e.g. reading time < 5 s; incomplete quizzes. List counts excluded per condition.
* **Stopping rule:** fixed n; no peeking-based stopping.
* **Secondary outcomes (descriptive):** retention, naturalness, clarity, calibration, reading time, length.
* **Safety outcomes:** factual-error rate and concept-level regressions vs reference are always reported.
* **Multiplicity:** one primary contrast per non-reference condition; adjust (Holm) if more than one is claimed.
* **Population / generalization:** English, adult volunteers, concepts from the five initial domains.

Evidence labels used by the software: `insufficient`, `exploratory`, `meets_confirmatory_thresholds`.
The last label only means the *size thresholds and locked plan* are satisfied; it is not a finding.
