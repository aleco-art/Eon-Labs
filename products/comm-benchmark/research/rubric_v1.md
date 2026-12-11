# Review rubric `rubric-v1`

## Factual review (blinded: you do not see model, condition or provenance)
Compare the explanation only with the concept's **reference facts** and your own domain knowledge.
* List each distinct factual error as one line. Errors of fact only: not style, length or tone.
* `accuracy_score` 0–100: 100 = no errors and no misleading simplifications; deduct for each error
  by severity (a wrong key claim ≫ a loosely worded aside). Calibrate with a second reviewer on the pilot.
* Decision: **approved** (no factual errors; may be shown to participants / used for training),
  **needs_changes** (fixable), **rejected** (unsalvageable or unsafe). Any rejection vetoes.
* You cannot approve while listing errors, review your own contribution, or review twice.
* Do not judge which explanation "teaches better": comprehension is measured with participants.

## Open-answer scoring (blinded)
Score only against the item rubric. You see the question, rubric and answer, nothing else.

## Human demonstrations (SFT) — extra requirements
Written by a consenting, compensated contributor with explicit training and commercial-use
rights recorded in `provenance` (`training_allowed`, `commercial_use_allowed`, `contributor_id`, `license`).
Original work only; no copying of copyrighted text.

## Preference pairs (DPO)
A reviewer other than either text's contributor states which of two approved texts is better and
why (`basis`: reviewer_judgment | accuracy_review | pairwise_human_preference). Quiz results may be
attached as context only; they are never the label.
