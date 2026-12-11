"""Results for one experiment: descriptives, contrasts, factual-error regressions.

Participant-reported perception (naturalness/clarity/confidence) and the
objective quiz are kept apart from reviewer-judged factual accuracy.
"""
from __future__ import annotations

from collections import defaultdict

import numpy as np
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import stats
from .config import get_settings
from .models import Assignment, Candidate, Experiment, Observation, Participant, Review, SubjectiveItem


def _words(text: str) -> int:
    return len(text.split())


def build_results(session: Session, exp: Experiment) -> dict:
    cfg = get_settings()
    q = (select(Observation, Assignment, Candidate, Participant)
         .join(Assignment, Observation.assignment_id == Assignment.id)
         .join(Candidate, Assignment.candidate_id == Candidate.id)
         .join(Participant, Assignment.participant_id == Participant.id)
         .where(Assignment.experiment_id == exp.id, Participant.withdrawn_at.is_(None)))
    rows = [r for r in session.execute(q).all() if exp.is_demo or not r[3].is_simulated]

    by_cond: dict[str, list] = defaultdict(list)
    for obs, a, cand, p in rows:
        by_cond[cand.condition].append((obs, a, cand, p))

    conditions = {}
    for cond, items in sorted(by_cond.items()):
        scored = [o for o, *_ in items if o.quiz_score is not None]
        conditions[cond] = {
            "n_observations": len(items),
            "n_participants": len({p.id for *_, p in items}),
            "n_concepts": len({a.concept_id for _, a, *_ in items}),
            "quiz_score": stats.describe([o.quiz_score for o in scored]),
            "retention_score": stats.describe([o.retention_score_nullable for o, *_ in items
                                               if o.retention_score_nullable is not None]),
            "naturalness_1_5": stats.describe([o.naturalness_1_5 for o, *_ in items]),
            "clarity_1_5": stats.describe([o.clarity_1_5 for o, *_ in items]),
            "reading_seconds": stats.describe([o.reading_seconds for o, *_ in items]),
            "response_words": stats.describe([_words(c.text) for *_, c, _ in items]),
            "calibration": stats.calibration([o.confidence_0_100 for o in scored], [o.quiz_score for o in scored]),
        }

    # --- reviewer-judged factual accuracy (separate from participant preference)
    factual: dict[str, dict] = {}
    cand_ids_by_cond: dict[str, set] = defaultdict(set)
    for cond, items in by_cond.items():
        cand_ids_by_cond[cond] = {c.id for *_, c, _ in items}
    err_by_cand: dict[str, float] = {}
    for cond, cids in cand_ids_by_cond.items():
        reviews = session.scalars(select(Review).where(Review.candidate_id.in_(list(cids) or ["-"]))).all()
        per_cand: dict[str, list] = defaultdict(list)
        for r in reviews:
            per_cand[r.candidate_id].append(r)
        for cid, rs in per_cand.items():
            err_by_cand[cid] = float(np.mean([len(r.factual_errors) for r in rs]))
        n_rev = len(per_cand)
        factual[cond] = {
            "n_candidates_in_use": len(cids), "n_candidates_reviewed": n_rev,
            "mean_factual_errors_per_candidate": (float(np.mean([err_by_cand[c] for c in per_cand])) if n_rev else None),
            "share_with_any_error": (float(np.mean([err_by_cand[c] > 0 for c in per_cand])) if n_rev else None),
            "mean_accuracy_score": (float(np.mean([r.accuracy_score for r in reviews])) if reviews else None),
        }

    ref = exp.reference_condition
    contrasts, regressions = [], {"factual": [], "quiz": []}
    triples = [(p.id, a.concept_id, cand.condition, o.quiz_score) for o, a, cand, p in rows if o.quiz_score is not None]
    n_part = len({t[0] for t in triples})
    n_conc = len({t[1] for t in triples})
    if ref and ref in conditions:
        for cond in conditions:
            if cond == ref:
                continue
            a_vals = [t[3] for t in triples if t[2] == cond]
            b_vals = [t[3] for t in triples if t[2] == ref]
            boot = stats.cluster_bootstrap_diff(triples, cond, ref, seed=exp.seed)
            ev = stats.evidence_status(
                {cond: len(a_vals), ref: len(b_vals)}, n_part, n_conc, exp.analysis_locked_at is not None,
                cfg.min_n_per_condition, cfg.min_participants, cfg.min_concepts)
            contrasts.append({
                "condition": cond, "reference": ref, "metric": "quiz_score",
                "n_condition": len(a_vals), "n_reference": len(b_vals),
                "mean_diff": (float(np.mean(a_vals) - np.mean(b_vals)) if a_vals and b_vals else None),
                "hedges_g": stats.hedges_g(a_vals, b_vals), "cluster_bootstrap": boot, "evidence": ev,
                "meets_min_meaningful_effect": (None if boot is None or exp.min_meaningful_effect is None
                                                else boot["ci95"][0] >= exp.min_meaningful_effect),
            })
        # regressions: concept-level comparison against the reference condition
        cands_by_concept: dict[tuple, set] = defaultdict(set)
        for _, a, cand, _p in rows:
            cands_by_concept[(a.concept_id, cand.condition)].add(cand.id)
        for cid in sorted({k[0] for k in cands_by_concept}):
            for cond in conditions:
                if cond == ref:
                    continue
                ce = [err_by_cand[c] for c in cands_by_concept.get((cid, cond), ()) if c in err_by_cand]
                re_ = [err_by_cand[c] for c in cands_by_concept.get((cid, ref), ()) if c in err_by_cand]
                if ce and re_ and np.mean(ce) > np.mean(re_) + 1e-9:
                    regressions["factual"].append({"concept_id": cid, "condition": cond,
                                                   "errors": float(np.mean(ce)), "reference_errors": float(np.mean(re_))})
                qa = [t[3] for t in triples if t[1] == cid and t[2] == cond]
                qb = [t[3] for t in triples if t[1] == cid and t[2] == ref]
                if qa and qb and np.mean(qa) < np.mean(qb) - 1e-9:
                    regressions["quiz"].append({"concept_id": cid, "condition": cond, "mean": float(np.mean(qa)),
                                                "reference_mean": float(np.mean(qb)), "n": len(qa), "n_reference": len(qb)})

    pooled_sd = None
    if len(conditions) >= 2:
        vals = [np.asarray([o.quiz_score for o, *_ in by_cond[c] if o.quiz_score is not None], float) for c in conditions]
        vals = [v for v in vals if v.size >= 2]
        if vals:
            pooled_sd = float(np.sqrt(sum((v.size - 1) * v.var(ddof=1) for v in vals) / sum(v.size - 1 for v in vals)))
    sample_size = None
    if pooled_sd and exp.min_meaningful_effect:
        sample_size = stats.estimate_sample_size(pooled_sd, exp.min_meaningful_effect, design_effect=1.5)
        sample_size["note"] = ("planning aid from observed SD with an assumed design effect of 1.5 for clustering; "
                               "not a confirmatory power analysis")

    pending = session.scalar(select(func.count()).select_from(SubjectiveItem)
                             .join(Assignment, SubjectiveItem.assignment_id == Assignment.id)
                             .where(Assignment.experiment_id == exp.id, SubjectiveItem.scored_at.is_(None)))
    return {
        "experiment_id": exp.id, "is_demo": exp.is_demo, "reference_condition": ref,
        "n_observations": len(rows), "n_participants": len({p.id for *_, p in rows}),
        "conditions": conditions, "factual_accuracy": factual, "contrasts": contrasts,
        "regressions": regressions, "pooled_sd_quiz": pooled_sd, "sample_size_estimate": sample_size,
        "subjective_pending": pending or 0,
        "analysis_locked": exp.analysis_locked_at is not None,
        "min_thresholds": {"n_per_condition": cfg.min_n_per_condition, "participants": cfg.min_participants,
                           "concepts": cfg.min_concepts},
    }
