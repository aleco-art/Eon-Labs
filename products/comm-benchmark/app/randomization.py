"""Reproducible, blinded randomization (version `block-v1`).

Design: for every (experiment, concept) the n-th arriving participant gets the
candidate at position n of a permuted block containing each candidate exactly
once. This keeps arms balanced (counts differ by at most 1) while being a pure
function of (seed, experiment_id, concept_id, arrival_index, candidate ids), so
any assignment can be re-derived and audited. A participant is assigned one
candidate per concept, ever, so competing explanations are never both shown
before comprehension testing.

All randomness comes from SHA-256, not from `random`, so results do not depend
on the Python version.
"""
from __future__ import annotations

import hashlib

from .config import RANDOMIZATION_VERSION  # noqa: F401  (re-exported for callers)


def _rand_below(key: str, counter: int, n: int) -> int:
    digest = hashlib.sha256(f"{key}|{counter}".encode()).digest()
    return int.from_bytes(digest, "big") % n  # bias ~2**-250: negligible


def shuffled(items: list[str], key: str) -> list[str]:
    """Deterministic Fisher-Yates shuffle keyed by `key`."""
    out = list(items)
    for i in range(len(out) - 1, 0, -1):
        j = _rand_below(key, i, i + 1)
        out[i], out[j] = out[j], out[i]
    return out


def choose_candidate(seed: int, experiment_id: str, concept_id: str,
                     arrival_index: int, candidate_ids: list[str]) -> str:
    cands = sorted(candidate_ids)
    if not cands:
        raise ValueError("no candidates to assign")
    k = len(cands)
    block, pos = divmod(arrival_index, k)
    perm = shuffled(cands, f"{RANDOMIZATION_VERSION}|{seed}|{experiment_id}|{concept_id}|block{block}")
    return perm[pos]


def concept_order(seed: int, experiment_id: str, participant_id: str, concept_ids: list[str]) -> list[str]:
    """Per-participant presentation order of concepts (also reproducible)."""
    return shuffled(sorted(concept_ids), f"{RANDOMIZATION_VERSION}|{seed}|{experiment_id}|order|{participant_id}")
