"""Drives the real participant flow in headless Chromium against a live local server (skips if unavailable)."""
import shutil
import socket
import subprocess
import threading
import time
from pathlib import Path

import pytest
import uvicorn

from app import seed, splits
from app.main import create_app

NODE = shutil.which("node")


def _has_playwright() -> bool:
    if not NODE:
        return False
    return subprocess.run([NODE, "-e", "require('playwright')"], capture_output=True).returncode == 0


@pytest.mark.skipif(not _has_playwright(), reason="node + playwright not available")
@pytest.mark.parametrize("mode", ["local", "public"])
def test_participant_flow_in_a_real_browser(tmp_path, monkeypatch, mode):
    monkeypatch.setenv("COMM_BENCH_MODE", mode)
    if mode == "public":
        monkeypatch.setenv("COMM_BENCH_SECRET_KEY", "s" * 48)
        monkeypatch.setenv("COMM_BENCH_ALLOWED_HOSTS", "127.0.0.1,localhost")
    app = create_app(f"sqlite:///{tmp_path / 'b.db'}")
    with app.state.session_factory() as s:
        seed.load_fixtures(s)
        seed.auto_review_synthetic(s)
        splits.make_split(s)
        s.commit()
        exp = seed.create_demo_experiment(s, ["math-add-fractions", "cs-big-o"])
        s.commit()
        join = f"/join/{exp.id}" + (f"?k={exp.join_code}" if exp.join_code else "")
    sock = socket.socket()
    sock.bind(("127.0.0.1", 0))
    port = sock.getsockname()[1]
    sock.close()
    server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=port, log_level="warning"))
    t = threading.Thread(target=server.run, daemon=True)
    t.start()
    for _ in range(100):
        if server.started:
            break
        time.sleep(0.05)
    try:
        # public mode sets Secure cookies, which Chromium still accepts for http://127.0.0.1 (a secure context)
        r = subprocess.run([NODE, str(Path(__file__).parent / "browser" / "smoke.js"), f"http://127.0.0.1:{port}", join],
                           capture_output=True, text=True, timeout=120)
        assert r.returncode == 0, r.stdout + r.stderr
        assert "browser smoke OK" in r.stdout
    finally:
        server.should_exit = True
        t.join(timeout=5)
