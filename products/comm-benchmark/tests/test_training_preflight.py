import json

import pytest

from app import exports
from training import common, dpo, sft
from tests.helpers import mk_cand, mk_concept
from app import splits, service
from app.schemas import PairIn


def make_exports(db, tmp_path):
    for i in range(8):
        mk_concept(db, f"t{i}", family=f"tf{i}", synthetic=True)
    splits.make_split(db)
    train = [f"t{i}" for i in range(8) if splits.split_of(db, f"tf{i}") == "train"]
    for cid in train[:2]:
        mk_cand(db, cid + "-w", cid, author="human", contributor="w")
        mk_cand(db, cid + "-m", cid, author="model", contributor="m")
        service.add_pair(db, PairIn(concept_id=cid, chosen_candidate_id=cid + "-w", rejected_candidate_id=cid + "-m",
                                    reviewer_id="judge", basis="reviewer_judgment"))
    db.commit()
    s = exports.export_sft(db, include_synthetic=True)
    d = exports.export_dpo(db, include_synthetic=True)
    return exports.write_result(s, tmp_path / "sft.jsonl")[0], exports.write_result(d, tmp_path / "dpo.jsonl")[0]


def test_dry_run_passes_with_synthetic_flag_and_refuses_without(db, tmp_path):
    sft_path, dpo_path = make_exports(db, tmp_path)
    cfg = str(tmp_path / "cfg.json")
    (tmp_path / "cfg.json").write_text(json.dumps({"base_model": common.PLACEHOLDER}))
    assert sft.main(["--data", str(sft_path), "--config", cfg, "--allow-synthetic"]) == 0
    assert dpo.main(["--data", str(dpo_path), "--config", cfg, "--allow-synthetic"]) == 0
    assert sft.main(["--data", str(sft_path), "--config", cfg]) == 2          # synthetic guard


def test_execute_refuses_without_model_choice_or_gpu_deps(db, tmp_path):
    sft_path, _ = make_exports(db, tmp_path)
    cfg = tmp_path / "cfg.json"
    cfg.write_text(json.dumps({"base_model": common.PLACEHOLDER}))
    assert sft.main(["--data", str(sft_path), "--config", str(cfg), "--allow-synthetic", "--execute"]) == 2


def test_preflight_rejects_non_train_and_misaligned_provenance(db, tmp_path):
    sft_path, _ = make_exports(db, tmp_path)
    prov = sft_path.with_name(sft_path.stem + ".provenance.jsonl")
    rows = [json.loads(x) for x in prov.read_text().splitlines()]
    cfg = {"base_model": "x"}
    rows[0]["split"] = "test"
    prov.write_text("".join(json.dumps(r) + "\n" for r in rows))
    with pytest.raises(common.PreflightError, match="train split"):
        common.preflight("sft", sft_path, prov, cfg, allow_synthetic=True)
    prov.write_text("")
    with pytest.raises(common.PreflightError, match="line up"):
        common.preflight("sft", sft_path, prov, cfg, allow_synthetic=True)


def test_preflight_rejects_malformed_and_empty(tmp_path):
    bad = tmp_path / "sft.jsonl"
    bad.write_text(json.dumps({"messages": [{"role": "assistant", "content": "x"}]}) + "\n")
    with pytest.raises(common.PreflightError):
        common.preflight("sft", bad, None, {})
    bad.write_text("")
    with pytest.raises(common.PreflightError, match="empty"):
        common.preflight("sft", bad, None, {})
