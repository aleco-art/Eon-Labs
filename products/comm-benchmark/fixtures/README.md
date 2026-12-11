# Fixtures (SYNTHETIC)

`concepts.json` (12 concepts, 5 domains) and `candidates.jsonl` (2 explanations each) were
**written for this repository** to exercise the software. They are not model outputs, not
participant data and not evidence about any model.

* Every concept has `is_synthetic: true`; every candidate has `author_type: "synthetic-fixture"`.
* The two conditions (`fixture-baseline`, `fixture-scaffolded`) differ in style only. The
  names carry no claim that one communicates better.
* Training exports exclude them unless you pass `--include-synthetic`, and then the files are
  named `*.SYNTHETIC.*`.
* To use real data, import your own concepts/candidates (see the top-level README) and leave
  these out, or delete them before running a study.
