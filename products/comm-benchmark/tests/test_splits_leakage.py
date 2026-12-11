import pytest

from app import exports, splits
from app.models import Concept, FamilySplit
from tests.helpers import mk_cand, mk_concept


def build(db, n=10):
    for i in range(n):
        mk_concept(db, f"c{i}", family=f"f{i // 2}")        # two concepts per family
        mk_cand(db, f"x{i}", f"c{i}")
    db.commit()


def test_families_are_never_split_and_test_set_exists(db):
    build(db)
    m = splits.make_split(db)
    assert set(m.values()) <= {"train", "dev", "test"} and "test" in m.values()
    for c in db.query(Concept):
        assert splits.split_of(db, c.family_id) == m[c.family_id]
    assert splits.check_leakage(db) == []


def test_shared_source_forces_one_split(db):
    for i in range(9):
        mk_concept(db, f"c{i}", family=f"f{i}", source="book-1" if i in (0, 4, 7) else None)
    m = splits.make_split(db)
    assert len({m["f0"], m["f4"], m["f7"]}) == 1


def test_split_is_deterministic_and_idempotent(db):
    build(db)
    a = splits.make_split(db)
    assert splits.make_split(db) == a


def test_locked_test_set_is_frozen_and_new_families_avoid_it(db):
    build(db)
    before = splits.make_split(db)
    test_before = {f for f, s in before.items() if s == "test"}
    splits.lock_test_set(db)
    for i in range(10, 30):
        mk_concept(db, f"c{i}", family=f"new{i}")
    after = splits.make_split(db)
    assert {f for f, s in after.items() if s == "test"} == test_before


def test_new_concept_inherits_family_split(db):
    build(db)
    m = splits.make_split(db)
    mk_concept(db, "late", family="f0")
    assert splits.make_split(db)["f0"] == m["f0"]


def test_conflicting_source_link_is_detected(db):
    mk_concept(db, "a", family="fa", source="s")
    mk_concept(db, "b", family="fb")
    db.add_all([FamilySplit(family_id="fa", split="train"), FamilySplit(family_id="fb", split="test")])
    db.flush()
    mk_concept(db, "c", family="fb", source="s")        # now source s spans train and test
    db.flush()
    assert splits.check_leakage(db)
    with pytest.raises(splits.LeakageError):
        splits.make_split(db)
    with pytest.raises(splits.LeakageError):
        exports.export_sft(db)


def test_exports_exclude_heldout_and_unassigned(db):
    build(db)
    m = splits.make_split(db)
    mk_concept(db, "unassigned", family="zzz")
    mk_cand(db, "xu", "unassigned")
    res = exports.export_sft(db)
    exported = {p["concept_id"] for p in res.provenance}
    assert exported and all(m[db.get(Concept, c).family_id] == "train" for c in exported)
    assert "unassigned" not in exported
    assert res.excluded["held_out_split"] > 0 and res.excluded["split_unassigned"] == 1
    heldout = {c.id for c in db.query(Concept) if m.get(c.family_id) == "test"}
    assert heldout and not heldout & exported
