#!/usr/bin/env bash
# Fresh-clone convenience: create venv, install, seed SYNTHETIC demo data, serve on 127.0.0.1:8000.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -d .venv ] || python3 -m venv .venv
. .venv/bin/activate
pip install -q -e ".[dev]"
python -m app.cli demo --participants 24     # SYNTHETIC fixtures + simulated null-effect demo experiment
echo "Open http://127.0.0.1:8000  (researcher)  and /join/<experiment-id> (participant)"
exec python -m app.cli serve
