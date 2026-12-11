"""Optional model adapters for generating candidate explanations.

* `MockAdapter` is deterministic, offline and clearly labelled mock.
* `OpenAICompatibleAdapter` talks to an OpenAI-style /chat/completions endpoint
  that YOU configure explicitly. It refuses non-loopback hosts unless
  `allow_remote=True` is passed, so nothing paid is called by accident.
Nothing here is invoked by the web app.
"""
from __future__ import annotations

import json
import os
import urllib.parse
import urllib.request
from dataclasses import dataclass
from typing import Protocol

from .exports import build_user_prompt
from .models import Concept


@dataclass
class Generation:
    text: str
    model_id: str
    model_version: str
    generation_config: dict
    provenance: dict


class Adapter(Protocol):
    def generate(self, concept: Concept, system_prompt: str | None, seed: int, max_tokens: int) -> Generation: ...


class MockAdapter:
    model_id = "mock-adapter"
    model_version = "0"

    def generate(self, concept: Concept, system_prompt: str | None = None, seed: int = 0, max_tokens: int = 256) -> Generation:
        facts = " ".join(concept.reference_facts[: max(1, min(len(concept.reference_facts), 2 + seed % 2))])
        text = (f"[MOCK OUTPUT — not a real model] {concept.title or concept.id}: {facts} "
                f"(written for a {concept.audience_level} audience).")
        return Generation(text, self.model_id, self.model_version,
                          {"seed": seed, "max_tokens": max_tokens, "system_prompt": system_prompt},
                          {"mock": True, "author_type": "model", "training_allowed": False,
                           "commercial_use_allowed": False, "note": "mock adapter output; never use for training"})


class OpenAICompatibleAdapter:
    def __init__(self, base_url: str | None = None, model: str | None = None, api_key: str | None = None,
                 allow_remote: bool = False, temperature: float = 0.0, timeout: float = 120.0):
        self.base_url = (base_url or os.environ.get("COMM_BENCH_ADAPTER_URL") or "").rstrip("/")
        self.model = model or os.environ.get("COMM_BENCH_ADAPTER_MODEL") or ""
        self.api_key = api_key or os.environ.get("COMM_BENCH_ADAPTER_API_KEY")
        self.temperature, self.timeout = temperature, timeout
        if not self.base_url or not self.model:
            raise RuntimeError("configure COMM_BENCH_ADAPTER_URL and COMM_BENCH_ADAPTER_MODEL explicitly")
        host = urllib.parse.urlparse(self.base_url).hostname or ""
        if host not in ("localhost", "127.0.0.1", "::1") and not allow_remote:
            raise RuntimeError(f"{host!r} is not a loopback host; pass allow_remote=True (--allow-remote) only after "
                               "approving any cost and data-sharing implications")

    @property
    def model_id(self) -> str:
        return self.model

    def build_request(self, concept: Concept, system_prompt: str | None, seed: int, max_tokens: int) -> dict:
        msgs = ([{"role": "system", "content": system_prompt}] if system_prompt else [])
        msgs.append({"role": "user", "content": build_user_prompt(concept)})
        return {"model": self.model, "messages": msgs, "temperature": self.temperature,
                "max_tokens": max_tokens, "seed": seed}

    def generate(self, concept: Concept, system_prompt: str | None = None, seed: int = 0, max_tokens: int = 512) -> Generation:
        body = self.build_request(concept, system_prompt, seed, max_tokens)
        headers = {"Content-Type": "application/json"}
        if self.api_key:
            headers["Authorization"] = f"Bearer {self.api_key}"
        req = urllib.request.Request(self.base_url + "/chat/completions", json.dumps(body).encode(), headers)
        with urllib.request.urlopen(req, timeout=self.timeout) as resp:  # noqa: S310 (explicit, user-configured URL)
            data = json.loads(resp.read())
        text = data["choices"][0]["message"]["content"].strip()
        return Generation(text, self.model, data.get("model", ""), {k: v for k, v in body.items() if k != "messages"}
                          | {"system_prompt": system_prompt},
                          {"adapter": "openai-compatible", "author_type": "model",
                           "training_allowed": False, "commercial_use_allowed": False,
                           "note": "set rights flags manually after checking the model's terms"})
