"""Parameter-efficient (LoRA) SFT on approved human demonstrations.

    python -m training.sft --data exports/sft.jsonl --config training/configs/sft_lora.json            # dry run (default)
    python -m training.sft --data exports/sft.jsonl --config training/configs/sft_lora.json --execute  # needs GPU + extras

STATUS: the pre-flight/dry-run path is tested. The `--execute` path below follows the
documented TRL/PEFT API but has NOT been run in this repository (no GPU here). Check it
against the TRL version you install before relying on it. No training has been performed.
"""
from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

from training.common import PreflightError, load_config, preflight, require_runtime, write_manifest


def run(args) -> int:
    cfg = load_config(args.config)
    plan = preflight("sft", Path(args.data), Path(args.provenance) if args.provenance else None, cfg, args.allow_synthetic)
    print(json.dumps({k: v for k, v in plan.items() if k != "config"}, indent=2))
    if not args.execute:
        print("dry run OK (nothing trained). Add --execute on a GPU machine to train.")
        return 0
    require_runtime(cfg, args.allow_cpu)
    from datasets import load_dataset
    from peft import LoraConfig
    from trl import SFTConfig, SFTTrainer

    started = time.time()
    out = Path(args.out)
    ds = load_dataset("json", data_files=str(args.data))["train"]
    lora = LoraConfig(r=cfg["lora_r"], lora_alpha=cfg["lora_alpha"], lora_dropout=cfg["lora_dropout"],
                      target_modules="all-linear", task_type="CAUSAL_LM")
    targs = SFTConfig(output_dir=str(out), num_train_epochs=cfg["epochs"], learning_rate=cfg["learning_rate"],
                      per_device_train_batch_size=cfg["batch_size"], gradient_accumulation_steps=cfg["grad_accum"],
                      seed=cfg["seed"], logging_steps=5, save_strategy="no", report_to=[])
    trainer = SFTTrainer(model=cfg["base_model"], args=targs, train_dataset=ds, peft_config=lora)
    trainer.train()
    trainer.save_model(str(out / "adapter"))
    print("manifest:", write_manifest(out, plan, started))
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--data", required=True)
    ap.add_argument("--provenance")
    ap.add_argument("--config", default="training/configs/sft_lora.json")
    ap.add_argument("--out", default="runs/sft")
    ap.add_argument("--execute", action="store_true")
    ap.add_argument("--allow-synthetic", action="store_true")
    ap.add_argument("--allow-cpu", action="store_true")
    try:
        return run(ap.parse_args(argv))
    except PreflightError as e:
        print(f"pre-flight failed: {e}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
