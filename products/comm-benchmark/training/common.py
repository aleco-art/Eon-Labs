"""Shared pre-flight checks for the SFT / DPO entry points (no heavy imports here)."""
from __future__ import annotations

import hashlib
import json
import platform
import subprocess
import time
from pathlib import Path

from app.exports import validate_dpo_record, validate_sft_record

PLACEHOLDER = "REPLACE_WITH_OPEN_WEIGHT_MODEL"


class PreflightError(RuntimeError):
    pass


def sha256_file(path: Path) -> str:
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def load_config(path: str | Path) -> dict:
    return json.loads(Path(path).read_text())


def preflight(kind: str, data: Path, provenance: Path | None, cfg: dict, allow_synthetic: bool = False) -> dict:
    """Validate the dataset against the trainer format and the leakage rules; return a plan."""
    data = Path(data)
    if not data.exists():
        raise PreflightError(f"{data} not found; create it with `python -m app.cli export-{kind}`")
    validate = validate_sft_record if kind == "sft" else validate_dpo_record
    n = 0
    for i, line in enumerate(data.read_text().splitlines(), 1):
        if line.strip():
            try:
                validate(json.loads(line))
            except Exception as e:
                raise PreflightError(f"{data}:{i}: {e}") from e
            n += 1
    if n == 0:
        raise PreflightError("dataset is empty (no approved, rights-cleared, train-split records yet)")
    synthetic = "SYNTHETIC" in data.name
    if provenance is None:
        provenance = data.with_name(data.stem + ".provenance.jsonl")
    if not Path(provenance).exists():
        raise PreflightError(f"provenance file {provenance} is required (records must be traceable)")
    prov = [json.loads(x) for x in Path(provenance).read_text().splitlines() if x.strip()]
    if len(prov) != n:
        raise PreflightError("provenance file does not line up with the dataset")
    bad = [p["record_id"] for p in prov if p.get("split") != "train"]
    if bad:
        raise PreflightError(f"records outside the train split (leakage risk): {bad[:3]}")
    synthetic = synthetic or any(p.get("synthetic") for p in prov)
    if synthetic and not allow_synthetic:
        raise PreflightError("dataset contains SYNTHETIC fixtures; pass --allow-synthetic for smoke tests only")
    return {"kind": kind, "records": n, "dataset_sha256": sha256_file(data), "provenance_sha256": sha256_file(Path(provenance)),
            "synthetic": synthetic, "base_model": cfg.get("base_model"), "config": cfg}


def require_runtime(cfg: dict, allow_cpu: bool = False) -> None:
    if cfg.get("base_model", PLACEHOLDER) == PLACEHOLDER:
        raise PreflightError("choose an appropriately licensed open-weight base model in the config first")
    try:
        import torch  # noqa: F401
        import transformers, peft, trl, datasets  # noqa: F401,E401
    except ImportError as e:
        raise PreflightError(f"training extras missing ({e.name}); install with: pip install -e '.[training]'") from e
    import torch
    if not torch.cuda.is_available() and not allow_cpu:
        raise PreflightError("no CUDA GPU detected; not training (pass --allow-cpu only for a tiny smoke test)")


def environment_info() -> dict:
    info = {"python": platform.python_version(), "platform": platform.platform()}
    try:
        info["git_commit"] = subprocess.run(["git", "rev-parse", "HEAD"], capture_output=True, text=True, timeout=5).stdout.strip()
        import torch, transformers, peft, trl
        info.update(torch=torch.__version__, transformers=transformers.__version__, peft=peft.__version__, trl=trl.__version__,
                    gpu=torch.cuda.get_device_name(0) if torch.cuda.is_available() else None)
    except Exception:
        pass
    return info


def write_manifest(out_dir: Path, plan: dict, started: float, extra: dict | None = None) -> Path:
    """Run record. `compute_cost_usd` is left for the operator: we never invent a number."""
    manifest = dict(plan) | {"environment": environment_info(), "wall_seconds": round(time.time() - started, 1),
                             "compute_cost_usd": None, "gpu_hours": None,
                             "note": "fill in compute_cost_usd / gpu_hours from your provider's billing"} | (extra or {})
    path = Path(out_dir) / "run_manifest.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(manifest, indent=2))
    return path
