import json

import pytest

from app import exports, service, splits
from app.schemas import PairIn
from tests.helpers import mk_cand, mk_concept


def setup_data(db):
    mk_concept(db, "k1", family="f1")
    for i in range(2, 9):
        mk_concept(db, f"k{i}", family=f"f{i}")
    splits.make_split(db)
    db.flush()
    return next(c for c in ["k1"] + [f"k{i}" for i in range(2, 9)] if splits.split_of(db, "f" + c[1:]) == "train")


def test_sft_filters_each_reason(db):
    k = setup_data(db)
    mk_cand(db, "ok", k)
    mk_cand(db, "unapproved", k, approved=False)
    mk_cand(db, "model-out", k, author="model")
    mk_cand(db, "no-rights", k, rights=False)
    res = exports.export_sft(db)
    assert [p["candidate_id"] for p in res.provenance] == ["ok"]
    assert res.excluded["candidate_not_approved"] == 1
    assert res.excluded["not_human_authored"] == 1
    assert res.excluded["missing_training_or_commercial_rights"] == 1


def test_sft_record_format_and_provenance_is_separate(db, tmp_path):
    k = setup_data(db)
    mk_cand(db, "ok", k)
    res = exports.export_sft(db)
    rec = res.records[0]
    assert set(rec) == {"messages"} and [m["role"] for m in rec["messages"]] == ["user", "assistant"]
    assert "Audience level: beginner" in rec["messages"][0]["content"]
    path, prov = exports.write_result(res, tmp_path / "sft.jsonl")
    assert exports.validate_jsonl_file(path, "sft") == 1
    p = json.loads(prov.read_text())
    assert p["candidate_id"] == "ok" and "provenance" not in json.loads(path.read_text())


def test_synthetic_excluded_by_default_and_filenames_flagged(db, tmp_path):
    mk_concept(db, "syn", family="fs", synthetic=True)
    for i in range(6):
        mk_concept(db, f"r{i}", family=f"fr{i}")
    splits.make_split(db)
    # force the synthetic family into train so only the synthetic flag excludes it
    db.get(splits.FamilySplit, "fs").split = "train"
    mk_cand(db, "s1", "syn", author="synthetic-fixture")
    assert exports.export_sft(db).excluded["synthetic_fixture"] == 1
    res = exports.export_sft(db, include_synthetic=True)
    assert len(res.records) == 1 and res.provenance[0]["synthetic"] is True
    path, _ = exports.write_result(res, tmp_path / "sft.jsonl")
    assert "SYNTHETIC" in path.name


def pair(db, chosen, rejected, reviewer, concept, basis="reviewer_judgment"):
    return service.add_pair(db, PairIn(concept_id=concept, chosen_candidate_id=chosen, rejected_candidate_id=rejected,
                                       reviewer_id=reviewer, basis=basis))


def test_dpo_requirements(db):
    k = setup_data(db)
    mk_cand(db, "w", k, contributor="writer-1")
    mk_cand(db, "l", k, author="model", contributor="model-run-9")
    pair(db, "w", "l", "judge-1", k)
    pair(db, "w", "l", "writer-1", k)                          # not independent of the chosen text's author
    res = exports.export_dpo(db)
    assert len(res.records) == 1 and res.excluded["reviewer_not_independent"] == 1
    rec = res.records[0]
    assert set(rec) == {"prompt", "chosen", "rejected"} and rec["chosen"][0]["content"] != rec["rejected"][0]["content"]
    exports.validate_dpo_record(rec)
    assert res.provenance[0]["basis"] == "reviewer_judgment"


def test_dpo_excludes_unapproved_candidates(db):
    k = setup_data(db)
    mk_cand(db, "w", k)
    mk_cand(db, "u", k, approved=False, author="model", contributor="m")
    pair(db, "w", "u", "judge-1", k)
    assert exports.export_dpo(db).excluded["candidate_not_approved"] == 1


def test_quiz_scores_cannot_be_a_preference_basis():
    with pytest.raises(ValueError):
        PairIn(concept_id="c", chosen_candidate_id="a", rejected_candidate_id="b", reviewer_id="r", basis="quiz_score")
    with pytest.raises(ValueError):
        PairIn(concept_id="c", chosen_candidate_id="a", rejected_candidate_id="a", reviewer_id="r", basis="reviewer_judgment")


def test_validators_reject_malformed_records():
    for bad in ({"messages": [{"role": "assistant", "content": "x"}]},
                {"messages": [{"role": "user", "content": "q"}, {"role": "user", "content": "q"}]},
                {"messages": [{"role": "user", "content": "q"}, {"role": "assistant", "content": " "}]},
                {"messages": [{"role": "user", "content": "q"}, {"role": "assistant", "content": "a"}], "extra": 1}):
        with pytest.raises(exports.ExportError):
            exports.validate_sft_record(bad)
    same = [{"role": "assistant", "content": "a"}]
    with pytest.raises(exports.ExportError):
        exports.validate_dpo_record({"prompt": [{"role": "user", "content": "q"}], "chosen": same, "rejected": same})


def test_dataset_hash_changes_when_content_changes(db):
    setup_data(db)
    h1 = exports.dataset_hash(db)
    assert h1 == exports.dataset_hash(db)
    mk_concept(db, "extra", family="fx")
    assert exports.dataset_hash(db) != h1
