from collections import Counter

from app.randomization import choose_candidate, concept_order, shuffled

CANDS = ["c-a", "c-b", "c-c"]


def seq(seed, n, cands=CANDS):
    return [choose_candidate(seed, "exp1", "concept1", i, cands) for i in range(n)]


def test_reproducible_and_order_independent_of_input_order():
    assert seq(1, 30) == seq(1, 30)
    assert seq(1, 30) == seq(1, 30, list(reversed(CANDS)))


def test_balanced_in_every_block():
    s = seq(5, 30)
    for b in range(10):
        assert sorted(s[b * 3:(b + 1) * 3]) == CANDS
    assert set(Counter(s).values()) == {10}


def test_seed_and_concept_change_the_sequence():
    assert seq(1, 60) != seq(2, 60)
    other = [choose_candidate(1, "exp1", "concept2", i, CANDS) for i in range(60)]
    assert seq(1, 60) != other


def test_not_trivially_alternating():
    # across many blocks the first slot should not always be the same candidate
    firsts = {seq(9, 90)[i] for i in range(0, 90, 3)}
    assert len(firsts) > 1


def test_concept_order_is_a_stable_permutation():
    ids = [f"k{i}" for i in range(8)]
    o1 = concept_order(3, "e", "p-1", ids)
    assert sorted(o1) == ids and o1 == concept_order(3, "e", "p-1", ids)
    assert o1 != concept_order(3, "e", "p-2", ids)
    assert shuffled([], "k") == []
