# Training entry points (SFT, then optional DPO)

**Status: no model has been trained in this repository.** The benchmark needs no GPU and no
training dependencies. These scripts exist so that, once there is real approved data and a GPU,
the path from exports to a LoRA adapter is defined, reproducible and leak-checked.

| What | State |
|---|---|
| Pre-flight (format validation, train-split-only check, provenance alignment, synthetic guard, dataset hashes) | implemented and tested (`tests/test_training_preflight.py`) |
| `--execute` training loop (TRL `SFTTrainer` / `DPOTrainer` + PEFT LoRA) | written against the documented API, **never run here**; verify against the TRL version you install |
| Compute cost / GPU hours | left `null` in `run_manifest.json` for you to fill from real billing |

## Use

```bash
pip install -e ".[training]"                         # heavy; GPU recommended
python -m app.cli export-sft --out exports           # approved, rights-cleared, train split only
python -m training.sft --data exports/sft.jsonl      # dry run: validates, prints plan + dataset hash
# edit training/configs/sft_lora.json: set base_model to a small open-weight model whose license you have checked
python -m training.sft --data exports/sft.jsonl --execute
python -m app.cli export-dpo --out exports
python -m training.dpo --data exports/dpo.jsonl --init-from <sft model> --execute
```

Rules enforced before any run: train-split records only; every record has aligned provenance;
synthetic fixtures are refused unless `--allow-synthetic` (smoke tests); the base model must be
chosen explicitly (the config ships with a placeholder).

## Evaluation protocol (milestone C)

Compare **unchanged baseline**, **prompt-only baseline** and **post-trained** model on the
locked held-out concepts with identical inference settings (token budget, temperature, seed),
through the same blinded human comprehension experiment. Record model versions, prompts,
seeds and dataset hashes (the report does). Report factual-error rates and regressions, not only
mean gains.
