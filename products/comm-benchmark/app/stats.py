"""Small-sample-honest statistics (numpy only).

* Descriptives use t-based 95% CIs.
* Condition contrasts report Hedges' g and a crossed cluster bootstrap CI
  (participants x concepts), because observations are not independent.
* Evidence status is never "confirmatory" unless the analysis plan was locked
  AND sample-size thresholds are met. Everything else is labelled exploratory.
"""
from __future__ import annotations

import math
from statistics import NormalDist

import numpy as np

_T95_SMALL = {1: 12.706, 2: 4.303}


def z_crit(conf: float = 0.95) -> float:
    return NormalDist().inv_cdf(0.5 + conf / 2)


def t_crit(df: int, conf: float = 0.95) -> float:
    """Student-t critical value (exact for df<=2 at 95%, Cornish-Fisher otherwise)."""
    if df < 1:
        return float("nan")
    if df in _T95_SMALL and abs(conf - 0.95) < 1e-9:
        return _T95_SMALL[df]
    z = z_crit(conf)
    return (z + (z**3 + z) / (4 * df) + (5 * z**5 + 16 * z**3 + 3 * z) / (96 * df**2)
            + (3 * z**7 + 19 * z**5 + 17 * z**3 - 15 * z) / (384 * df**3))


def describe(values: list[float]) -> dict:
    a = np.asarray([v for v in values if v is not None], dtype=float)
    n = int(a.size)
    if n == 0:
        return {"n": 0, "mean": None, "sd": None, "ci95": None}
    mean = float(a.mean())
    if n < 2:
        return {"n": n, "mean": mean, "sd": None, "ci95": None}
    sd = float(a.std(ddof=1))
    h = t_crit(n - 1) * sd / math.sqrt(n)
    return {"n": n, "mean": mean, "sd": sd, "ci95": [mean - h, mean + h]}


def hedges_g(a: list[float], b: list[float]) -> float | None:
    a, b = np.asarray(a, float), np.asarray(b, float)
    na, nb = a.size, b.size
    if na < 2 or nb < 2:
        return None
    sp2 = ((na - 1) * a.var(ddof=1) + (nb - 1) * b.var(ddof=1)) / (na + nb - 2)
    if sp2 <= 0:
        return None
    d = (a.mean() - b.mean()) / math.sqrt(sp2)
    j = 1 - 3 / (4 * (na + nb) - 9)
    return float(d * j)


def cluster_bootstrap_diff(rows: list[tuple[str, str, str, float]], cond_a: str, cond_b: str,
                           n_boot: int = 2000, seed: int = 12345) -> dict | None:
    """Crossed-cluster bootstrap of mean(cond_a) - mean(cond_b).

    rows: (participant_id, concept_id, condition, value). Participants and
    concepts are resampled independently with replacement; an observation's
    weight is (times its participant drawn) x (times its concept drawn).
    """
    rows = [r for r in rows if r[2] in (cond_a, cond_b) and r[3] is not None]
    ia = [i for i, r in enumerate(rows) if r[2] == cond_a]
    ib = [i for i, r in enumerate(rows) if r[2] == cond_b]
    if len(ia) < 2 or len(ib) < 2:
        return None
    pids = sorted({r[0] for r in rows})
    cids = sorted({r[1] for r in rows})
    pidx = {p: i for i, p in enumerate(pids)}
    cidx = {c: i for i, c in enumerate(cids)}
    P = np.array([pidx[r[0]] for r in rows])
    C = np.array([cidx[r[1]] for r in rows])
    v = np.array([r[3] for r in rows], float)
    is_a = np.array([r[2] == cond_a for r in rows])
    rng = np.random.default_rng(seed)
    diffs = []
    for _ in range(n_boot):
        wp = np.bincount(rng.integers(0, len(pids), len(pids)), minlength=len(pids))
        wc = np.bincount(rng.integers(0, len(cids), len(cids)), minlength=len(cids))
        w = wp[P] * wc[C]
        wa, wb = w * is_a, w * (~is_a)
        if wa.sum() == 0 or wb.sum() == 0:
            continue
        diffs.append((wa @ v) / wa.sum() - (wb @ v) / wb.sum())
    if len(diffs) < n_boot * 0.5:
        return None
    lo, hi = np.percentile(diffs, [2.5, 97.5])
    point = float(v[is_a].mean() - v[~is_a].mean())
    return {"diff": point, "ci95": [float(lo), float(hi)], "n_boot": len(diffs),
            "n_participants": len(pids), "n_concepts": len(cids), "method": "crossed cluster bootstrap (percentile)"}


def evidence_status(n_per_condition: dict[str, int], n_participants: int, n_concepts: int,
                    analysis_locked: bool, min_n: int, min_participants: int, min_concepts: int) -> dict:
    reasons = []
    if not n_per_condition or min(n_per_condition.values()) < 2:
        return {"status": "insufficient", "reasons": ["fewer than 2 observations in at least one condition"]}
    if min(n_per_condition.values()) < min_n:
        reasons.append(f"smallest condition has n={min(n_per_condition.values())} < {min_n}")
    if n_participants < min_participants:
        reasons.append(f"{n_participants} participants < {min_participants}")
    if n_concepts < min_concepts:
        reasons.append(f"{n_concepts} concepts < {min_concepts}")
    if not analysis_locked:
        reasons.append("analysis plan not locked before data collection")
    if reasons:
        return {"status": "exploratory", "reasons": reasons}
    return {"status": "meets_confirmatory_thresholds",
            "reasons": ["thresholds met; a confirmatory claim still requires the predeclared analysis, "
                        "held-out concepts and unseen participants"]}


def estimate_sample_size(sd: float, min_effect: float, alpha: float = 0.05, power: float = 0.8,
                         design_effect: float = 1.0) -> dict:
    """Per-condition n for a two-group mean comparison (normal approximation).

    `sd` should come from pilot data (pooled SD of the primary metric);
    `design_effect` (>=1) inflates n for participant/concept clustering.
    """
    if sd <= 0 or min_effect <= 0:
        raise ValueError("sd and min_effect must be positive")
    za, zb = z_crit(1 - alpha), NormalDist().inv_cdf(power)
    n = 2 * ((za + zb) * sd / min_effect) ** 2 * design_effect
    return {"n_per_condition": math.ceil(n), "assumptions": {
        "sd": sd, "min_effect": min_effect, "alpha": alpha, "power": power, "design_effect": design_effect,
        "note": "normal approximation; re-estimate from pilot variance; clustering handled only via design_effect"}}


def calibration(confidences: list[float], scores: list[float]) -> dict | None:
    """Confidence (0-100) vs quiz score (0-100): overconfidence and mean absolute gap."""
    pairs = [(c, s) for c, s in zip(confidences, scores) if c is not None and s is not None]
    if not pairs:
        return None
    c = np.array([p[0] for p in pairs], float)
    s = np.array([p[1] for p in pairs], float)
    return {"n": len(pairs), "mean_confidence": float(c.mean()), "mean_score": float(s.mean()),
            "overconfidence": float((c - s).mean()), "mean_abs_gap": float(np.abs(c - s).mean())}
