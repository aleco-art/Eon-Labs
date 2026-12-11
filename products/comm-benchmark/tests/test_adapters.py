import json

import pytest

from app import adapters, seed
from app.models import Concept


def test_mock_adapter_is_deterministic_and_labelled(seeded):
    c = seeded.get(Concept, "cs-big-o")
    g1 = adapters.MockAdapter().generate(c, None, 1, 100)
    assert g1 == adapters.MockAdapter().generate(c, None, 1, 100)
    assert "MOCK" in g1.text and g1.provenance["mock"] is True and g1.provenance["training_allowed"] is False


def test_http_adapter_needs_explicit_config_and_blocks_remote_by_default(monkeypatch):
    with pytest.raises(RuntimeError, match="configure"):
        adapters.OpenAICompatibleAdapter()
    with pytest.raises(RuntimeError, match="loopback"):
        adapters.OpenAICompatibleAdapter("https://api.example.com/v1", "m")
    adapters.OpenAICompatibleAdapter("https://api.example.com/v1", "m", allow_remote=True)
    a = adapters.OpenAICompatibleAdapter("http://127.0.0.1:9999/v1", "local-model")
    assert a.base_url.endswith("/v1")


def test_http_adapter_builds_request_and_parses_response(seeded, monkeypatch):
    c = seeded.get(Concept, "cs-big-o")
    a = adapters.OpenAICompatibleAdapter("http://localhost:1/v1", "local-model", temperature=0.0)
    body = a.build_request(c, "Be clear.", 7, 64)
    assert body["messages"][0] == {"role": "system", "content": "Be clear."} and body["seed"] == 7 and body["max_tokens"] == 64
    assert "Audience level: beginner" in body["messages"][-1]["content"]

    class Resp:
        def __enter__(self): return self
        def __exit__(self, *x): return False
        def read(self): return json.dumps({"model": "local-model-rev1", "choices": [{"message": {"content": " An explanation. "}}]}).encode()
    seen = {}
    monkeypatch.setattr(adapters.urllib.request, "urlopen", lambda req, timeout: (seen.setdefault("url", req.full_url), Resp())[1])
    g = a.generate(c, None, 1, 64)
    assert seen["url"] == "http://localhost:1/v1/chat/completions" and g.text == "An explanation." and g.model_version == "local-model-rev1"
    assert g.provenance["training_allowed"] is False            # rights must be set deliberately by a human
