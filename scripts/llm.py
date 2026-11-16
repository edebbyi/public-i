"""Tiny local-only LLM client: Ollama, llama.cpp server, or a deterministic mock.

Hard rule from the PRD: zero cloud inference. The client refuses to talk to
any host that isn't on this machine or the local network.
"""
from __future__ import annotations

import ipaddress
import json
import re
import socket
from urllib.parse import urlparse

import requests


class CloudEndpointRefused(RuntimeError):
    pass


def assert_local(url: str) -> None:
    host = urlparse(url).hostname or ""
    if host in ("localhost",):
        return
    try:
        infos = socket.getaddrinfo(host, None)
    except socket.gaierror as e:
        raise CloudEndpointRefused(f"Cannot resolve LLM host '{host}': {e}")
    for info in infos:
        ip = ipaddress.ip_address(info[4][0])
        if not (ip.is_loopback or ip.is_private or ip.is_link_local):
            raise CloudEndpointRefused(
                f"LLM endpoint {url} resolves to public address {ip}. "
                "PublicEye only runs models on local hardware.")


class LLM:
    def __init__(self, cfg: dict, backend: str | None = None):
        self.cfg = cfg
        self.backend = backend or cfg.get("backend", "ollama")
        self.base = cfg.get("base_url", "http://localhost:11434").rstrip("/")
        self.model = cfg.get("model", "qwen2.5:3b-instruct")
        self.timeout = cfg.get("timeout_s", 300)
        if self.backend != "mock":
            assert_local(self.base)

    @property
    def label(self) -> str:
        return "mock" if self.backend == "mock" else f"{self.backend}:{self.model}"

    def check(self) -> None:
        """Fail early with a helpful message if the local server isn't up."""
        if self.backend == "mock":
            return
        try:
            if self.backend == "ollama":
                tags = requests.get(f"{self.base}/api/tags", timeout=5).json()
                names = {m["name"] for m in tags.get("models", [])}
                if self.model not in names and f"{self.model}:latest" not in names:
                    raise SystemExit(f"Model '{self.model}' not pulled. Run:  ollama pull {self.model}")
            else:
                requests.get(f"{self.base}/v1/models", timeout=5).raise_for_status()
        except requests.RequestException as e:
            raise SystemExit(f"Local LLM server not reachable at {self.base} ({e}).\n"
                             "Start it with `ollama serve` (or llama.cpp's `llama-server`).")

    def json_chat(self, system: str, user: str, schema: dict) -> dict:
        if self.backend == "mock":
            return _mock(system, user, schema)
        if self.backend == "ollama":
            body = {"model": self.model, "stream": False, "format": schema,
                    "messages": [{"role": "system", "content": system},
                                 {"role": "user", "content": user}],
                    "options": {"temperature": self.cfg.get("temperature", 0),
                                "num_ctx": self.cfg.get("num_ctx", 8192)}}
            r = requests.post(f"{self.base}/api/chat", json=body, timeout=self.timeout)
            r.raise_for_status()
            text = r.json()["message"]["content"]
        else:  # llama.cpp server, OpenAI-compatible
            body = {"model": self.model, "temperature": self.cfg.get("temperature", 0),
                    "messages": [{"role": "system", "content": system},
                                 {"role": "user", "content": user}],
                    "response_format": {"type": "json_schema",
                                        "json_schema": {"name": "out", "schema": schema}}}
            r = requests.post(f"{self.base}/v1/chat/completions", json=body, timeout=self.timeout)
            r.raise_for_status()
            text = r.json()["choices"][0]["message"]["content"]
        return _parse_json(text)


def _parse_json(text: str) -> dict:
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        m = re.search(r"\{.*\}", text, re.S)
        if m:
            return json.loads(m.group(0))
        raise


# ---------- mock backend: lets you test the whole pipeline without a model ----------
_MOCK_HIT = re.compile(r"(flock|license plate|alpr|lpr\b)", re.I)


def _mock(system: str, user: str, schema: dict) -> dict:
    props = schema.get("properties", {})
    if "redacted_text" in props:  # tips.py
        c = user.split("COMMENT:", 1)[-1].strip()
        return {"redacted_text": c, "english_text": c, "language": "en", "themes": ["privacy"],
                "stance": "concerned", "quote": c[:200]}
    if "text" in props:  # translation call
        lang = re.search(r"into ([A-Za-z ]+?)\.", system)
        src = user.split("TEXT:", 1)[-1].strip()
        return {"text": f"[mock {lang.group(1) if lang else '?'}] {src}"}
    doc = user.split("DOCUMENT TEXT:", 1)[-1]
    findings = []
    for sent in re.split(r"(?<=[.!?])\s+", doc):
        if _MOCK_HIT.search(sent):
            sent = " ".join(sent.split())
            findings.append({
                "event_type": "alpr_contract", "action": "new_contract", "agency": "Police Department", "vendor": "Flock Safety",
                "amount_usd": "", "meeting_date": "", "risk_level": "medium",
                "evidence_quote": sent[:300],
                "summary_en": "[mock] The agenda includes a license plate camera item."})
            break
    return {"findings": findings}
