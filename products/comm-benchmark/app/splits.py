"""Leakage-safe train/dev/test splitting by concept family *and* linked source.

Families that share a `source_id` are merged into one group, so a source can
never straddle train and test. The test split can be locked; once locked it is
never changed and new groups go to train/dev only.
"""
from __future__ import annotations

import hashlib
from collections import defaultdict

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Concept, FamilySplit

SPLITS = ("train", "dev", "test")


class LeakageError(RuntimeError):
    pass


def _groups(session: Session) -> list[list[str]]:
    """Connected components of families linked through shared source_id."""
    concepts = session.scalars(select(Concept)).all()
    parent: dict[str, str] = {}

    def find(x):
        parent.setdefault(x, x)
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a, b):
        parent[find(a)] = find(b)

    by_source: dict[str, list[str]] = defaultdict(list)
    for c in concepts:
        find(c.family_id)
        if c.source_id:
            by_source[c.source_id].append(c.family_id)
    for fams in by_source.values():
        for f in fams[1:]:
            union(fams[0], f)
    comps: dict[str, list[str]] = defaultdict(list)
    for fam in list(parent):
        comps[find(fam)].append(fam)
    return [sorted(v) for v in comps.values()]


def _h(salt: str, key: str) -> int:
    return int(hashlib.sha256(f"{salt}|{key}".encode()).hexdigest(), 16)


def make_split(session: Session, salt: str = "split-v1", test_frac: float = 0.2,
               dev_frac: float = 0.15) -> dict[str, str]:
    """Assign every not-yet-assigned family to a split. Existing assignments are kept."""
    existing = {fs.family_id: fs for fs in session.scalars(select(FamilySplit))}
    locked_test = any(fs.locked and fs.split == "test" for fs in existing.values())
    new_groups = []
    for grp in _groups(session):
        assigned = {existing[f].split for f in grp if f in existing}
        if len(assigned) > 1:
            raise LeakageError(f"families {grp} are linked by a shared source but sit in splits {sorted(assigned)}")
        if assigned:  # propagate to unassigned members of an already-assigned group
            s = assigned.pop()
            for f in grp:
                if f not in existing:
                    session.add(FamilySplit(family_id=f, split=s, locked=locked_test and s == "test"))
        else:
            new_groups.append(grp)
    ranked = sorted(new_groups, key=lambda g: _h(salt, g[0]))
    n = len(ranked)
    if not existing and not locked_test:
        # initial split: guarantee a non-empty test set whenever there are >= 3 groups
        n_test = max(1, round(test_frac * n)) if n >= 3 else 0
        n_dev = round(dev_frac * n) if n >= 6 else 0
    else:
        n_test = 0 if locked_test else round(test_frac * n)
        n_dev = round(dev_frac * n)
    for i, grp in enumerate(ranked):
        s = "test" if i < n_test else "dev" if i < n_test + n_dev else "train"
        for f in grp:
            session.add(FamilySplit(family_id=f, split=s))
    session.flush()
    return {fs.family_id: fs.split for fs in session.scalars(select(FamilySplit))}


def lock_test_set(session: Session) -> int:
    rows = session.scalars(select(FamilySplit).where(FamilySplit.split == "test")).all()
    for r in rows:
        r.locked = True
    session.flush()
    return len(rows)


def split_of(session: Session, family_id: str) -> str | None:
    fs = session.get(FamilySplit, family_id)
    return fs.split if fs else None


def check_leakage(session: Session) -> list[str]:
    """Return human-readable violations (empty list = clean)."""
    problems = []
    concepts = session.scalars(select(Concept)).all()
    splits = {fs.family_id: fs.split for fs in session.scalars(select(FamilySplit))}
    by_source: dict[str, set[str]] = defaultdict(set)
    for c in concepts:
        if c.source_id and c.family_id in splits:
            by_source[c.source_id].add(splits[c.family_id])
    for src, ss in by_source.items():
        if len(ss) > 1:
            problems.append(f"source {src!r} appears in splits {sorted(ss)}")
    return problems
