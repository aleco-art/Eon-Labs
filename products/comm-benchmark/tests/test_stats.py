import math
import random

from app import stats


def test_describe_handles_empty_and_tiny():
    assert stats.describe([])["mean"] is None
    one = stats.describe([50.0])
    assert one["n"] == 1 and one["ci95"] is None
    two = stats.describe([40.0, 60.0])
    assert two["mean"] == 50 and two["ci95"][1] - two["ci95"][0] > 200   # n=2: interval is honestly huge


def test_t_critical_values():
    assert abs(stats.t_crit(2) - 4.303) < 1e-3
    assert abs(stats.t_crit(10) - 2.228) < 0.01
    assert abs(stats.t_crit(30) - 2.042) < 0.005
    assert abs(stats.t_crit(1000) - 1.962) < 0.005


def test_hedges_g_known_value_and_degenerate():
    a, b = [60.0, 70, 80, 90], [50.0, 60, 70, 80]
    g = stats.hedges_g(a, b)
    d = 10 / math.sqrt(((3 * 166.6667) + (3 * 166.6667)) / 6)
    assert abs(g - d * (1 - 3 / (4 * 8 - 9))) < 1e-3
    assert stats.hedges_g([1.0], [2.0, 3.0]) is None
    assert stats.hedges_g([5.0, 5.0], [5.0, 5.0]) is None


def _rows(effect, n_part=20, n_conc=8, seed=1):
    rng = random.Random(seed)
    pe = {p: rng.gauss(0, 5) for p in range(n_part)}
    ce = {c: rng.gauss(0, 5) for c in range(n_conc)}
    rows = []
    for p in range(n_part):
        for c in range(n_conc):
            cond = "new" if (p + c) % 2 else "base"
            rows.append((f"p{p}", f"c{c}", cond, 50 + pe[p] + ce[c] + (effect if cond == "new" else 0) + rng.gauss(0, 8)))
    return rows


def test_cluster_bootstrap_is_deterministic_and_covers_truth():
    rows = _rows(effect=10)
    r1 = stats.cluster_bootstrap_diff(rows, "new", "base", n_boot=800, seed=3)
    r2 = stats.cluster_bootstrap_diff(rows, "new", "base", n_boot=800, seed=3)
    assert r1 == r2
    assert r1["ci95"][0] < 10 < r1["ci95"][1] + 3
    assert r1["ci95"][0] > 0                      # a real +10 effect is detected here


def test_cluster_bootstrap_null_ci_includes_zero_and_tiny_data_returns_none():
    r = stats.cluster_bootstrap_diff(_rows(effect=0, seed=4), "new", "base", n_boot=800, seed=3)
    assert r["ci95"][0] < 0 < r["ci95"][1]
    assert stats.cluster_bootstrap_diff([("p", "c", "new", 1.0), ("p", "c", "base", 2.0)], "new", "base") is None


def test_evidence_status_never_confirmatory_without_plan_or_size():
    kw = dict(min_n=30, min_participants=20, min_concepts=6)
    assert stats.evidence_status({}, 0, 0, True, **kw)["status"] == "insufficient"
    assert stats.evidence_status({"a": 1, "b": 50}, 10, 5, True, **kw)["status"] == "insufficient"
    small = stats.evidence_status({"a": 10, "b": 10}, 5, 3, True, **kw)
    assert small["status"] == "exploratory" and len(small["reasons"]) == 3
    unlocked = stats.evidence_status({"a": 100, "b": 100}, 50, 10, False, **kw)
    assert unlocked["status"] == "exploratory"
    assert stats.evidence_status({"a": 100, "b": 100}, 50, 10, True, **kw)["status"] == "meets_confirmatory_thresholds"


def test_sample_size_matches_textbook_and_design_effect():
    n = stats.estimate_sample_size(15, 5)["n_per_condition"]   # 2*((1.96+0.8416)*3)^2 = 141.3
    assert n == 142
    assert stats.estimate_sample_size(15, 5, design_effect=2)["n_per_condition"] == 283
    try:
        stats.estimate_sample_size(0, 5)
        assert False
    except ValueError:
        pass


def test_calibration():
    c = stats.calibration([80, 90], [50, 70])
    assert c["overconfidence"] == 25 and stats.calibration([], []) is None
