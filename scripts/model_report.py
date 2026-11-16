#!/usr/bin/env python3
"""Community-trained model loop: measure the local model against volunteer
review decisions, and export those decisions as training data.

Every time a volunteer approves, rejects, or corrects a finding in review.py,
that's a labeled example from someone who knows the community. This script turns
those labels into:
  * reports/model_eval.md — how often the model was right (precision), how often
    its quotes matched the source, and how often translations needed fixing,
    per city and language
  * training/{train,valid}.jsonl — chat-format data for fine-tuning a smaller,
    specialized local model (see training/README.md)
  * optionally, a head-to-head test of any local model on the same labeled
    excerpts (--eval-model), so you can show a fine-tuned model beats the base one

    python scripts/model_report.py
    python scripts/model_report.py --eval-model publiceye-agenda:latest
    python scripts/model_report.py --eval-model qwen2.5:1.5b-instruct --backend ollama
"""
from __future__ import annotations

import argparse
import json
import random
from collections import Counter, defaultdict
from datetime import date

from audit_records import EXTRACT_SCHEMA, EXTRACT_SYSTEM, translate_system
from common import ROOT, CityPaths, LANG_NAMES, list_cities, load_config, read_json
from llm import LLM

TRAIN_DIR = ROOT / "training"
KEEP = ["event_type", "agency", "vendor", "amount_usd", "meeting_date", "risk_level", "evidence_quote"]


def labeled_examples(city: str):
    """Group LLM agenda findings by the excerpt they came from. An excerpt is a
    positive example (its approved findings) or a negative one (all rejected)."""
    data = read_json(CityPaths(city).findings, {"findings": []})
    by_chunk = defaultdict(list)
    for f in data["findings"]:
        if f.get("method", "").startswith("llm") and f.get("source_excerpt") and f["status"] in ("approved", "rejected"):
            by_chunk[f["source_excerpt"]].append(f)
    for excerpt, fs in by_chunk.items():
        gold = [{**{k: f.get(k, "") or "" for k in KEEP}, "summary_en": f["summaries"].get("en", "")}
                for f in fs if f["status"] == "approved"]
        yield excerpt, gold, fs


def metrics(city: str, cfg: dict) -> dict:
    data = read_json(CityPaths(city).findings, {"findings": []})
    llm_f = [f for f in data["findings"] if f.get("method", "").startswith("llm")]
    decided = [f for f in llm_f if f["status"] in ("approved", "rejected")]
    approved = [f for f in data["findings"] if f["status"] == "approved"]
    m = {"agenda_findings": len(llm_f), "reviewed": len(decided),
         "approved": sum(f["status"] == "approved" for f in decided),
         "quote_checks": Counter(f.get("quote_check", "?") for f in llm_f),
         "translations": {}}
    m["precision"] = m["approved"] / len(decided) if decided else None
    for lang in cfg["languages"]:
        if lang == "en":
            continue
        n = sum(1 for f in approved if f["summaries"].get(lang))
        fixed = sum(1 for f in approved if lang in f.get("edited_langs", []))
        m["translations"][lang] = {"approved": n, "human_fixed": fixed,
                                   "accepted_as_is": (n - fixed) / n if n else None}
    return m


def export(cities: list[str]) -> dict:
    rows, n_pos, n_neg, n_tr = [], 0, 0, 0
    for city in cities:
        cfg = load_config(city)
        for excerpt, gold, _ in labeled_examples(city):
            rows.append({"messages": [
                {"role": "system", "content": EXTRACT_SYSTEM},
                {"role": "user", "content": f"DOCUMENT TEXT:\n{excerpt}"},
                {"role": "assistant", "content": json.dumps({"findings": gold}, ensure_ascii=False)}]})
            n_pos += bool(gold)
            n_neg += not gold
        data = read_json(CityPaths(city).findings, {"findings": []})
        for f in data["findings"]:
            if f["status"] != "approved" or not f["summaries"].get("en"):
                continue
            for lang in cfg["languages"]:
                if lang != "en" and f["summaries"].get(lang):
                    rows.append({"messages": [
                        {"role": "system", "content": translate_system(lang, cfg.get("glossary"))},
                        {"role": "user", "content": f"TEXT: {f['summaries']['en']}"},
                        {"role": "assistant", "content": json.dumps({"text": f["summaries"][lang]}, ensure_ascii=False)}]})
                    n_tr += 1
    random.Random(7).shuffle(rows)
    cut = max(1, len(rows) // 10) if len(rows) >= 10 else 0
    TRAIN_DIR.mkdir(exist_ok=True)
    for name, part in (("valid", rows[:cut]), ("train", rows[cut:])):
        with open(TRAIN_DIR / f"{name}.jsonl", "w", encoding="utf-8") as fh:
            for r in part:
                fh.write(json.dumps(r, ensure_ascii=False) + "\n")
    return {"total": len(rows), "extraction_pos": n_pos, "extraction_neg": n_neg, "translation": n_tr,
            "train": len(rows) - cut, "valid": cut}


def head_to_head(cities, model, backend) -> dict:
    """Re-run a local model on every human-labeled excerpt and score it."""
    llm = LLM({"model": model, "temperature": 0}, backend=backend)
    llm.check()
    tp = fp = fn = tn = 0
    for city in cities:
        for excerpt, gold, _ in labeled_examples(city):
            pred = llm.json_chat(EXTRACT_SYSTEM, f"DOCUMENT TEXT:\n{excerpt}", EXTRACT_SCHEMA).get("findings", [])
            pred_types = {p.get("event_type") for p in pred if p.get("event_type") != "not_relevant"}
            gold_types = {g["event_type"] for g in gold}
            if gold_types:
                hit = len(pred_types & gold_types)
                tp += hit
                fn += len(gold_types - pred_types)
                fp += len(pred_types - gold_types)
            else:
                (fp, tn) = (fp + len(pred_types), tn + (not pred_types))
    prec = tp / (tp + fp) if tp + fp else None
    rec = tp / (tp + fn) if tp + fn else None
    return {"model": llm.label, "tp": tp, "fp": fp, "fn": fn, "tn_excerpts": tn, "precision": prec, "recall": rec}


def pct(x):
    return "—" if x is None else f"{x:.0%}"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--eval-model", help="also score this local model on the labeled excerpts")
    ap.add_argument("--backend", choices=["ollama", "llamacpp", "mock"], default="ollama")
    args = ap.parse_args()

    cities = [c for c in list_cities() if CityPaths(c).findings.exists()]
    out = ["# PublicEye model report", "", f"Generated {date.today().isoformat()}", "",
           "Labels come from local volunteers reviewing every finding before it is published.", ""]
    for city in cities:
        cfg = load_config(city)
        m = metrics(city, cfg)
        sample = " (SAMPLE DATA)" if read_json(CityPaths(city).findings, {}).get("sample") else ""
        out += [f"## {cfg['city']['display_name']}{sample}", "",
                "| Measure | Value |", "|---|---:|",
                f"| Agenda findings proposed by the local model | {m['agenda_findings']} |",
                f"| Reviewed by a volunteer | {m['reviewed']} |",
                f"| Precision (approved ÷ reviewed) | {pct(m['precision'])} |",
                f"| Quotes matching the source exactly | {m['quote_checks'].get('exact', 0)} of {m['agenda_findings']} |"]
        for lang, t in m["translations"].items():
            out.append(f"| {LANG_NAMES[lang]} translations accepted without edits | "
                       f"{pct(t['accepted_as_is'])} ({t['approved'] - t['human_fixed']} of {t['approved']}) |")
        out.append("")
    ex = export(cities)
    out += ["## Community training set", "",
            f"- {ex['extraction_pos']} agenda excerpt(s) with confirmed surveillance items",
            f"- {ex['extraction_neg']} excerpt(s) a volunteer marked as false alarms (negative examples)",
            f"- {ex['translation']} reviewed translations",
            f"- written to training/train.jsonl ({ex['train']}) and training/valid.jsonl ({ex['valid']})", ""]
    if args.eval_model:
        r = head_to_head(cities, args.eval_model, args.backend)
        out += ["## Head-to-head on volunteer-labeled excerpts", "",
                "| Model | Precision | Recall | Correct | False alarms | Missed |", "|---|---:|---:|---:|---:|---:|",
                f"| {r['model']} | {pct(r['precision'])} | {pct(r['recall'])} | {r['tp']} | {r['fp']} | {r['fn']} |", ""]
    md = "\n".join(out)
    (ROOT / "reports").mkdir(exist_ok=True)
    (ROOT / "reports" / "model_eval.md").write_text(md, encoding="utf-8")
    print(md)
    print("✓ wrote reports/model_eval.md and training/*.jsonl")


if __name__ == "__main__":
    main()
