"""Pilot measurement quality: quiz reliability, item analysis, reviewer agreement, variance components.

Everything returns plain numbers/dicts and says "insufficient" instead of guessing when data are
too thin. Confidence intervals are percentile bootstraps over respondents/subjects (seeded), and
are wide on pilot-sized data by design: report them.
"""
from __future__ import annotations

import itertools
import math
from collections import Counter, defaultdict

import numpy as np

MIN_RESPONDENTS = 10          # below this a coefficient is not reported at all
IMPRECISE_BELOW = 30          # below this it is reported but flagged imprecise


# ------------------------------------------------------------------ quiz reliability
def cronbach_alpha(matrix: np.ndarray) -> float | None:
    """Cronbach's alpha (= KR-20 for 0/1 items). matrix: respondents x items."""
    m = np.asarray(matrix, float)
    if m.ndim != 2 or m.shape[0] < 2 or m.shape[1] < 2:
        return None
    total_var = m.sum(axis=1).var(ddof=1)
    if total_var <= 0:
        return None
    k = m.shape[1]
    return float(k / (k - 1) * (1 - m.var(axis=0, ddof=1).sum() / total_var))


def bootstrap_ci(stat, n_units: int, n_boot: int = 1000, seed: int = 1) -> list[float] | None:
    """Percentile CI for stat(index_array) resampling units with replacement."""
    rng = np.random.default_rng(seed)
    vals = []
    for _ in range(n_boot):
        v = stat(rng.integers(0, n_units, n_units))
        if v is not None and not math.isnan(v):
            vals.append(v)
    if len(vals) < n_boot * 0.5:
        return None
    lo, hi = np.percentile(vals, [2.5, 97.5])
    return [float(lo), float(hi)]


def interpret_alpha(a: float | None) -> str:
    if a is None:
        return "not estimable"
    return "good" if a >= 0.8 else "acceptable" if a >= 0.7 else "marginal" if a >= 0.6 else "poor"


def quiz_reliability(matrix: np.ndarray, item_ids: list[str], seed: int = 1) -> dict:
    """Alpha with CI plus per-item difficulty, corrected item-total correlation and flags."""
    m = np.asarray(matrix, float)
    n, k = (m.shape if m.ndim == 2 else (0, 0))
    out = {"n_respondents": int(n), "n_items": int(k), "alpha": None, "alpha_ci95": None, "alpha_label": "insufficient",
           "items": []}
    if n < MIN_RESPONDENTS or k < 2:
        out["reason"] = (f"needs >= {MIN_RESPONDENTS} respondents and >= 2 objective items (have {n}, {k})")
        out["items"] = _item_stats(m, item_ids) if n >= 2 else []
        return out
    a = cronbach_alpha(m)
    out["alpha"] = a
    out["alpha_ci95"] = bootstrap_ci(lambda idx: cronbach_alpha(m[idx]), n, seed=seed)
    out["alpha_label"] = interpret_alpha(a) + (" (imprecise: n<%d)" % IMPRECISE_BELOW if n < IMPRECISE_BELOW else "")
    if a is None:
        out["reason"] = "no variance in total scores"
    out["items"] = _item_stats(m, item_ids)
    return out


def _item_stats(m: np.ndarray, item_ids: list[str]) -> list[dict]:
    n, k = m.shape
    stats = []
    totals = m.sum(axis=1)
    for j, iid in enumerate(item_ids):
        p = float(m[:, j].mean())
        rest = totals - m[:, j]
        r = None
        if k >= 2 and m[:, j].std() > 0 and rest.std() > 0:
            r = float(np.corrcoef(m[:, j], rest)[0, 1])
        flags = []
        if n >= MIN_RESPONDENTS:
            if p >= 0.95:
                flags.append("too easy (p >= .95)")
            if p <= 0.05:
                flags.append("too hard (p <= .05)")
            if r is not None and r < 0:
                flags.append("negative discrimination: check the key and wording")
            elif r is not None and r < 0.15:
                flags.append("weak discrimination (r < .15)")
            if r is None and 0.05 < p < 0.95:
                flags.append("discrimination not estimable")
        stats.append({"item_id": iid, "difficulty_p": p, "discrimination_r": r, "flags": flags})
    return stats


# ------------------------------------------------------------------ rater agreement
def cohens_kappa(a: list, b: list) -> dict:
    if len(a) != len(b):
        raise ValueError("paired ratings must have equal length")
    n = len(a)
    if n == 0:
        return {"n": 0, "kappa": None, "percent_agreement": None}
    po = sum(x == y for x, y in zip(a, b)) / n
    ca, cb = Counter(a), Counter(b)
    pe = sum(ca[c] * cb[c] for c in set(ca) | set(cb)) / (n * n)
    kappa = None if pe >= 1 else (po - pe) / (1 - pe)
    return {"n": n, "kappa": kappa, "percent_agreement": po}


def fleiss_kappa(table: np.ndarray) -> float | None:
    """table: subjects x categories counts; every row must sum to the same number of raters (>=2)."""
    t = np.asarray(table, float)
    if t.ndim != 2 or t.shape[0] < 2:
        return None
    n_r = t.sum(axis=1)
    if n_r.min() < 2 or n_r.min() != n_r.max():
        return None
    n = n_r[0]
    p_j = t.sum(axis=0) / t.sum()
    p_i = ((t * t).sum(axis=1) - n) / (n * (n - 1))
    pe = float((p_j ** 2).sum())
    if pe >= 1:
        return None
    return float((p_i.mean() - pe) / (1 - pe))


def interpret_kappa(k: float | None) -> str:  # Landis & Koch (1977) bands, a convention not a test
    if k is None:
        return "not estimable"
    return ("poor" if k < 0 else "slight" if k < 0.2 else "fair" if k < 0.4 else "moderate" if k < 0.6
            else "substantial" if k < 0.8 else "almost perfect")


def reviewer_agreement(reviews: list[dict], seed: int = 1) -> dict:
    """reviews: dicts with candidate_id, reviewer_id, approval_status, accuracy_score, n_errors.

    Decisions are binarised (approved vs not approved: the decision that gates participant exposure).
    """
    by_cand: dict[str, dict[str, dict]] = defaultdict(dict)
    for r in reviews:
        by_cand[r["candidate_id"]][r["reviewer_id"]] = r
    multi = {c: v for c, v in by_cand.items() if len(v) >= 2}
    out = {"n_candidates": len(by_cand), "n_with_2plus_reviews": len(multi), "pairs": [], "fleiss": None,
           "disagreements": [], "accuracy_score": None}
    if not multi:
        out["reason"] = "no candidate has two or more independent reviews"
        return out
    reviewers = sorted({rid for v in multi.values() for rid in v})
    for r1, r2 in itertools.combinations(reviewers, 2):
        shared = [c for c, v in multi.items() if r1 in v and r2 in v]
        if not shared:
            continue
        a = [multi[c][r1]["approval_status"] == "approved" for c in shared]
        b = [multi[c][r2]["approval_status"] == "approved" for c in shared]
        k = cohens_kappa(a, b)
        k.update(reviewer_a=r1, reviewer_b=r2, label=interpret_kappa(k["kappa"]),
                 ci95=(bootstrap_ci(lambda idx: cohens_kappa([a[i] for i in idx], [b[i] for i in idx])["kappa"], len(a), seed=seed)
                       if len(a) >= MIN_RESPONDENTS else None),
                 note=("imprecise: fewer than %d shared candidates" % MIN_RESPONDENTS) if len(a) < MIN_RESPONDENTS else "")
        out["pairs"].append(k)
    # Fleiss over subjects that have the modal number of reviewers (others are counted but not used)
    sizes = Counter(len(v) for v in multi.values())
    modal = max(sizes, key=lambda s: (sizes[s], s))
    used = [v for v in multi.values() if len(v) == modal]
    table = np.array([[sum(r["approval_status"] != "approved" for r in v.values()),
                       sum(r["approval_status"] == "approved" for r in v.values())] for v in used])
    fk = fleiss_kappa(table)
    out["fleiss"] = {"kappa": fk, "label": interpret_kappa(fk), "raters_per_subject": modal, "n_subjects": len(used),
                     "n_subjects_not_used": len(multi) - len(used)}
    out["disagreements"] = sorted(c for c, v in multi.items()
                                  if len({r["approval_status"] == "approved" for r in v.values()}) > 1)
    diffs, scores = [], []
    for v in multi.values():
        s = [r["accuracy_score"] for r in v.values()]
        diffs.append(max(s) - min(s))
        scores.append(s)
    out["accuracy_score"] = {"mean_range_between_reviewers": float(np.mean(diffs)), "max_range": float(np.max(diffs)),
                             "n_candidates": len(diffs)}
    err_dis = [c for c, v in multi.items() if len({r["n_errors"] for r in v.values()}) > 1]
    out["error_count_disagreements"] = sorted(err_dis)
    return out


# ------------------------------------------------------------------ variance components (for planning)
def icc_oneway(groups: list[list[float]]) -> dict | None:
    """ICC(1) from one-way ANOVA with unequal group sizes, and the implied design effect.

    Groups = clusters (e.g. all of one participant's scores). Needs >= 2 groups with >= 2 values.
    """
    g = [np.asarray(x, float) for x in groups if len(x) >= 1]
    k = len(g)
    N = sum(len(x) for x in g)
    if k < 2 or N <= k or sum(len(x) >= 2 for x in g) < 2:
        return None
    grand = np.concatenate(g).mean()
    ssb = sum(len(x) * (x.mean() - grand) ** 2 for x in g)
    ssw = sum(((x - x.mean()) ** 2).sum() for x in g)
    msb, msw = ssb / (k - 1), ssw / (N - k)
    n0 = (N - sum(len(x) ** 2 for x in g) / N) / (k - 1)
    denom = msb + (n0 - 1) * msw
    if denom <= 0:
        return None
    icc = float((msb - msw) / denom)
    icc_c = max(0.0, icc)                          # negative estimates are noise; don't deflate the design effect
    m = N / k
    return {"icc": icc, "n_clusters": k, "mean_cluster_size": float(m), "design_effect": float(1 + (m - 1) * icc_c)}


def planning_inputs(rows: list[tuple[str, str, str, float]]) -> dict:
    """rows: (participant, concept, condition, quiz_score). Pooled within-condition SD and clustering."""
    vals = [r[3] for r in rows if r[3] is not None]
    by_cond = defaultdict(list)
    for r in rows:
        if r[3] is not None:
            by_cond[r[2]].append(r[3])
    sds = [(len(v) - 1, np.var(v, ddof=1)) for v in by_cond.values() if len(v) >= 2]
    pooled_sd = float(math.sqrt(sum(d * v for d, v in sds) / sum(d for d, _ in sds))) if sds else None
    by_p, by_c = defaultdict(list), defaultdict(list)
    for p, c, _, v in rows:
        if v is not None:
            by_p[p].append(v)
            by_c[c].append(v)
    icc_p, icc_c = icc_oneway(list(by_p.values())), icc_oneway(list(by_c.values()))
    # conservative: the larger of the two design effects (crossed clustering is not additive here, see docs)
    des = [x["design_effect"] for x in (icc_p, icc_c) if x]
    return {"n": len(vals), "pooled_sd": pooled_sd, "icc_participant": icc_p, "icc_concept": icc_c,
            "design_effect_used": (max(des) if des else None),
            "note": "ICC(1) by one-way ANOVA; design effect = 1 + (m-1)*ICC using the larger of participant/concept. "
                    "A crossed mixed model is the proper tool for the confirmatory analysis."}
