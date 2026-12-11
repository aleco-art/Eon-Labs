import random

import numpy as np
import pytest

from app import reliability as rel


def test_alpha_known_values():
    assert rel.cronbach_alpha(np.array([[1, 1], [1, 0], [0, 0], [0, 1]])) == pytest.approx(0.0)   # hand-computed
    assert rel.cronbach_alpha(np.array([[1, 1, 1], [0, 0, 0], [1, 1, 1], [0, 0, 0]])) == pytest.approx(1.0)
    assert rel.cronbach_alpha(np.ones((5, 3))) is None            # no variance
    assert rel.cronbach_alpha(np.array([[1, 0]])) is None          # one respondent
    assert rel.cronbach_alpha(np.array([[1], [0], [1]])) is None   # one item


def latent(n, k, seed=0, slope=1.5):
    rng = random.Random(seed)
    theta = [rng.gauss(0, 1) for _ in range(n)]
    diff = [rng.gauss(0, 0.5) for _ in range(k)]
    return np.array([[1.0 if rng.random() < 1 / (1 + np.exp(-(slope * t - d))) else 0.0 for d in diff] for t in theta])


def test_reliability_detects_real_signal_and_noise():
    good = rel.quiz_reliability(latent(200, 5), list("abcde"))
    assert good["alpha"] > 0.5 and good["alpha_ci95"][0] < good["alpha"] < good["alpha_ci95"][1]
    assert all(i["discrimination_r"] > 0.2 for i in good["items"])
    rng = np.random.default_rng(1)
    noise = rel.quiz_reliability((rng.random((200, 5)) < 0.5).astype(float), list("abcde"))
    assert abs(noise["alpha"]) < 0.25


def test_small_n_refuses_to_report_alpha_and_flags_imprecision():
    r = rel.quiz_reliability(latent(8, 4), list("abcd"))
    assert r["alpha"] is None and "insufficient" in r["alpha_label"] and r["reason"]
    mid = rel.quiz_reliability(latent(20, 4), list("abcd"))
    assert mid["alpha"] is not None and "imprecise" in mid["alpha_label"]


def test_item_flags():
    m = np.column_stack([np.ones(40), np.zeros(40), np.tile([1.0, 0.0], 20), np.tile([0.0, 1.0], 20)])
    m[:, 2] = np.tile([1.0, 0.0], 20)
    m[:, 3] = np.tile([0.0, 1.0], 20)            # perfectly anti-correlated with item 2
    flags = {i["item_id"]: i["flags"] for i in rel.quiz_reliability(m, ["easy", "hard", "x", "y"])["items"]}
    assert any("too easy" in f for f in flags["easy"])
    assert any("too hard" in f for f in flags["hard"])
    assert any("negative" in f for f in flags["x"]) and any("negative" in f for f in flags["y"])


def test_cohens_kappa_known_values():
    a = [1, 1, 0, 0, 1, 0, 1, 0]
    b = [1, 1, 0, 0, 0, 1, 1, 0]
    k = rel.cohens_kappa(a, b)
    assert k["percent_agreement"] == 0.75 and k["kappa"] == pytest.approx(0.5)
    assert rel.cohens_kappa([1, 1, 1], [1, 1, 1])["kappa"] is None           # no variation: undefined, not 1.0
    assert rel.cohens_kappa([1, 0, 1, 0], [0, 1, 0, 1])["kappa"] == pytest.approx(-1.0)
    assert rel.cohens_kappa([], [])["kappa"] is None
    with pytest.raises(ValueError):
        rel.cohens_kappa([1], [1, 0])


def test_fleiss_kappa():
    assert rel.fleiss_kappa(np.array([[2, 0], [0, 2], [2, 0], [0, 2]])) == pytest.approx(1.0)
    assert rel.fleiss_kappa(np.array([[2, 0], [1, 2]])) is None               # unequal raters
    # Wikipedia worked example (10 subjects, 14 raters, 5 categories): kappa = 0.210
    t = np.array([[0, 0, 0, 0, 14], [0, 2, 6, 4, 2], [0, 0, 3, 5, 6], [0, 3, 9, 2, 0], [2, 2, 8, 1, 1],
                  [7, 7, 0, 0, 0], [3, 2, 6, 3, 0], [2, 5, 3, 2, 2], [6, 5, 2, 1, 0], [0, 2, 2, 3, 7]])
    assert rel.fleiss_kappa(t) == pytest.approx(0.210, abs=0.001)


def R(cand, rev, status, score=90, errs=0):
    return dict(candidate_id=cand, reviewer_id=rev, approval_status=status, accuracy_score=score, n_errors=errs)


def test_reviewer_agreement_pairs_disagreements_and_thin_data():
    assert "reason" in rel.reviewer_agreement([R("c1", "a", "approved")])
    reviews = []
    for i in range(12):
        reviews += [R(f"c{i}", "a", "approved" if i % 3 else "rejected"),
                    R(f"c{i}", "b", "approved" if i % 3 else "rejected")]
    reviews += [R("c-dis", "a", "approved"), R("c-dis", "b", "needs_changes", 60, 2)]
    out = rel.reviewer_agreement(reviews)
    assert out["disagreements"] == ["c-dis"]
    pair = out["pairs"][0]
    assert pair["n"] == 13 and pair["kappa"] < 1 and pair["ci95"] is not None
    assert out["fleiss"]["raters_per_subject"] == 2 and out["error_count_disagreements"] == ["c-dis"]
    thin = rel.reviewer_agreement(reviews[:6])
    assert thin["pairs"][0]["note"].startswith("imprecise")


def test_icc_and_design_effect():
    rng = random.Random(3)
    clustered = [[m + rng.gauss(0, 2) for _ in range(8)] for m in (rng.gauss(50, 15) for _ in range(30))]
    c = rel.icc_oneway(clustered)
    assert c["icc"] > 0.5 and c["design_effect"] > 3
    flat = rel.icc_oneway([[rng.gauss(50, 10) for _ in range(8)] for _ in range(60)])
    assert abs(flat["icc"]) < 0.15 and flat["design_effect"] >= 1
    assert rel.icc_oneway([[1.0], [2.0]]) is None


def test_planning_inputs():
    rows = [(f"p{p}", f"c{c}", "a" if (p + c) % 2 else "b", 50.0 + 10 * ((p * 7 + c * 3) % 5)) for p in range(10) for c in range(6)]
    plan = rel.planning_inputs(rows)
    assert plan["pooled_sd"] > 0 and plan["design_effect_used"] >= 1
    assert rel.planning_inputs([])["pooled_sd"] is None
