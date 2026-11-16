#!/usr/bin/env python3
"""Human review gate. Nothing the model found reaches the public site until a
person reads the source quote and approves it.

    python scripts/review.py            # review pending findings one by one
    python scripts/review.py --list     # table of everything and its status
    python scripts/review.py --all      # re-review approved/rejected ones too
"""
from __future__ import annotations

import argparse
import textwrap

from common import ACTIONS, LANG_NAMES, default_ask, add_city_arg, load_city, read_json, write_json

WARN = {"not_found": "⚠  QUOTE NOT FOUND IN SOURCE — likely a model error",
        "missing": "⚠  NO QUOTE GIVEN",
        "approximate": "~  quote only approximately matches the source"}


def show(f, i, n, langs):
    print("\n" + "=" * 72)
    print(f"[{i}/{n}] {f['event_type']}  ·  risk: {f['risk_level']}  ·  status: {f['status']}")
    loc = f"{f['source_file']}" + (f", page {f['page']}" if f.get("page") else "")
    print(f"source: {loc}   body: {f.get('body', '-')}   method: {f['method']}")
    if f.get("page"):
        print(f"action: {f.get('action', 'other')}   →   our ask: {f.get('ask') or default_ask(f.get('action', ''))}"
              + ("" if f.get("ask") else "  (default — press v to change)"))
    for k in ("agency", "vendor", "amount_usd", "meeting_date", "date_range"):
        if f.get(k):
            print(f"{k}: {f[k]}")
    print("\nEVIDENCE:")
    print(textwrap.indent(textwrap.fill(f.get("evidence_quote", ""), 68), "  │ "))
    if f.get("quote_check") in WARN:
        print("  " + WARN[f["quote_check"]])
    print()
    for lang in langs:
        txt = f["summaries"].get(lang, "(missing)")
        print(textwrap.fill(txt, 72, initial_indent=f"  {LANG_NAMES[lang]:>14}: ",
                            subsequent_indent=" " * 18))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--list", action="store_true")
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--approve-sample", action="store_true",
                    help="approve everything, ONLY allowed on synthetic sample data (for demos)")
    add_city_arg(ap)
    args = ap.parse_args()

    cfg, P = load_city(args)
    FINDINGS_PATH = P.findings
    langs = cfg["languages"]
    data = read_json(FINDINGS_PATH)
    if not data or not data["findings"]:
        raise SystemExit(f"No findings yet for {P.id}. Run scripts/audit_records.py --city {P.id} first.")
    findings = data["findings"]

    if args.approve_sample:
        if not data.get("sample"):
            raise SystemExit("--approve-sample only works on sample data. Real findings need a human.")
        for f in findings:
            f["status"] = "approved"
            if f.get("page"):
                f["action"] = f.get("action") or "other"
                f["ask"] = f.get("ask") or default_ask(f["action"])
        write_json(FINDINGS_PATH, data)
        print(f"✓ approved {len(findings)} SAMPLE findings for {P.id}")
        return

    if args.list:
        for f in findings:
            print(f"{f['status']:>9}  {f['id']}  {f['risk_level']:>6}  {f['event_type']:<20} "
                  f"{f['source_file']}{' p.' + str(f['page']) if f.get('page') else ''}")
        return

    todo = [f for f in findings if args.all or f["status"] == "pending"]
    if not todo:
        print("Nothing pending. Use --all to revisit decisions.")
        return
    print("Keys: [a]pprove  [r]eject  [e]dit a summary  [k] change risk  [t] change action  "
          "[v] set our ask (oppose/support/watch)  [s]kip  [q]uit")
    for i, f in enumerate(todo, 1):
        while True:
            show(f, i, len(todo), langs)
            c = input("\n> ").strip().lower()[:1]
            if c == "a":
                if f.get("quote_check") in ("not_found", "missing"):
                    if input("Quote didn't match the source. Approve anyway? (yes/no) ").strip() != "yes":
                        continue
                f["status"] = "approved"
                if f.get("page"):
                    f["action"] = f.get("action") or "other"
                    f["ask"] = f.get("ask") or default_ask(f["action"])
                f["decided_on"] = __import__("datetime").date.today().isoformat()
                break
            if c == "r":
                f["status"] = "rejected"
                f["decided_on"] = __import__("datetime").date.today().isoformat()
                f["reviewer_note"] = input("Reason (optional): ").strip()
                break
            if c == "e":
                lang = input(f"Which language? {'/'.join(langs)}: ").strip()
                if lang in langs:
                    f.setdefault("original_summaries", {}).setdefault(lang, f["summaries"].get(lang, ""))
                    f["summaries"][lang] = input("New text: ").strip()
                    f["edited"] = True
                    f["edited_langs"] = sorted(set(f.get("edited_langs", [])) | {lang})
                continue
            if c == "t":
                act = input(f"Action ({'/'.join(ACTIONS)}): ").strip()
                if act in ACTIONS:
                    f["action"] = act
                continue
            if c == "v":
                ask = input("Our ask (oppose/support/watch): ").strip()
                if ask in ("oppose", "support", "watch"):
                    f["ask"] = ask
                continue
            if c == "k":
                lvl = input("Risk (low/medium/high): ").strip()
                if lvl in ("low", "medium", "high"):
                    f["risk_level"] = lvl
                continue
            if c == "s":
                break
            if c == "q":
                write_json(FINDINGS_PATH, data)
                print("Saved.")
                return
        write_json(FINDINGS_PATH, data)  # save after every decision
    approved = sum(f["status"] == "approved" for f in findings)
    print(f"\n✓ Saved. {approved} approved finding(s) will be published by build_feed.py --city {P.id}.")


if __name__ == "__main__":
    main()
