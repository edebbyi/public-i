"""Validate city configs and site.json for launch readiness.

Usage:
  python scripts/check_config.py              # check all cities, exit 1 on errors
  python scripts/check_config.py --warn-only  # print warnings, always exit 0
  python scripts/check_config.py --city detroit
  python scripts/check_config.py --glossary-report  # write reports/glossary_review.md
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

# Allow running directly from project root or scripts/ directory
_HERE = Path(__file__).resolve().parent
_ROOT = _HERE.parent
sys.path.insert(0, str(_HERE))
from common import CITIES_DIR, ROOT, list_cities, LANG_NAMES

SITE_JSON = ROOT / "site.json"


# ---------------------------------------------------------------------------
# Field checks
# ---------------------------------------------------------------------------

def _check_site_json(issues: list[str]) -> None:
    if not SITE_JSON.exists():
        issues.append("site.json missing")
        return
    with open(SITE_JSON, encoding="utf-8") as f:
        s = json.load(f)
    for field in ("repo_url", "contact_signal_url"):
        if not s.get(field):
            issues.append(f"site.json: '{field}' is empty")
    if not s.get("partners"):
        issues.append("site.json: 'partners' list is empty (add partner orgs or leave a note)")


def _check_city(city_id: str) -> list[str]:
    path = CITIES_DIR / f"{city_id}.json"
    with open(path, encoding="utf-8") as f:
        cfg = json.load(f)
    issues: list[str] = []
    prefix = f"{city_id}"

    # site_url
    if not cfg.get("site_url"):
        issues.append(f"{prefix}: 'site_url' is empty")

    # call_targets — phones
    for i, ct in enumerate(cfg.get("call_targets", [])):
        label = ct.get("label", {}).get("en", f"target {i}")
        if not ct.get("phone"):
            issues.append(f"{prefix}: call_targets[{i}] '{label}' has no phone number")

    # tips contact channels
    tips = cfg.get("tips", {})
    if not any([tips.get("signal_url"), tips.get("whatsapp_number"), tips.get("email")]):
        issues.append(f"{prefix}: tips — no contact channel set (signal_url, whatsapp_number, or email)")

    # glossary entries
    glossary = cfg.get("glossary", {})
    for lang in cfg.get("languages", []):
        if lang == "en":
            continue
        entries = glossary.get(lang, {})
        if not entries or not isinstance(entries, dict):
            issues.append(f"{prefix}: glossary.{lang} is empty — seed ALPR terms for native speaker review")
        else:
            # Check for entries still flagged as needing review
            needs_review = [k for k, v in entries.items()
                            if isinstance(v, dict) and v.get("_needs_review")]
            if needs_review:
                issues.append(
                    f"{prefix}: glossary.{lang} has {len(needs_review)} term(s) needing native speaker review: "
                    + ", ".join(needs_review)
                )

    # watch items — flag unverified items with stale checked dates
    for item in cfg.get("watch", []):
        if not item.get("verified") and item.get("checked"):
            issues.append(
                f"{prefix}: watch item '{item['id']}' is unverified (last checked: {item['checked']}) — verify before showing publicly"
            )

    return issues


def _glossary_report(cities: list[str]) -> str:
    lines = ["# Glossary Review Checklist", "",
             "Terms below need sign-off from a native speaker before the LLM uses them.",
             "Edit the city JSON to change `\"_needs_review\": true` to `false` once approved.", ""]
    any_found = False
    for city_id in cities:
        path = CITIES_DIR / f"{city_id}.json"
        with open(path, encoding="utf-8") as f:
            cfg = json.load(f)
        glossary = cfg.get("glossary", {})
        for lang, entries in glossary.items():
            if lang.startswith("_"):  # skip _glossary_instructions and other meta keys
                continue
            if not entries or not isinstance(entries, dict):
                lines.append(f"## {city_id} / {lang}  _(glossary empty — add terms)_")
                lines.append("")
                any_found = True
                continue
            needs = {k: v for k, v in entries.items()
                     if isinstance(v, dict) and v.get("_needs_review")}
            if needs:
                any_found = True
                lang_name = LANG_NAMES.get(lang, lang)
                lines.append(f"## {city_id} / {lang_name}")
                lines.append("")
                lines.append("| English term | Draft translation | Notes |")
                lines.append("|---|---|---|")
                for en_term, val in needs.items():
                    draft = val.get("translation", "")
                    note = val.get("note", "")
                    lines.append(f"| {en_term} | {draft} | {note} |")
                lines.append("")
    if not any_found:
        lines.append("All glossary entries have been reviewed. Great work!")
    return "\n".join(lines)


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main() -> None:
    ap = argparse.ArgumentParser(description="Validate city configs for launch readiness.")
    ap.add_argument("--city", help="Check only this city (default: all)")
    ap.add_argument("--warn-only", action="store_true",
                    help="Print warnings but always exit 0 (used in CI)")
    ap.add_argument("--glossary-report", action="store_true",
                    help="Write reports/glossary_review.md and exit")
    args = ap.parse_args()

    cities = [args.city] if args.city else list_cities()

    if args.glossary_report:
        report_dir = ROOT / "reports"
        report_dir.mkdir(exist_ok=True)
        out = report_dir / "glossary_review.md"
        out.write_text(_glossary_report(cities), encoding="utf-8")
        print(f"Wrote {out}")
        return

    all_issues: list[str] = []

    _check_site_json(all_issues)

    for city_id in cities:
        path = CITIES_DIR / f"{city_id}.json"
        if not path.exists():
            all_issues.append(f"{city_id}: config file not found")
            continue
        all_issues.extend(_check_city(city_id))

    if not all_issues:
        print(f"check_config: all {len(cities)} city config(s) look good.")
        return

    print(f"check_config: {len(all_issues)} issue(s) found:\n")
    for issue in all_issues:
        print(f"  {'WARNING' if args.warn_only else 'ERROR'}: {issue}")

    if not args.warn_only:
        print(f"\n{len(all_issues)} issue(s) must be resolved before deploy.")
        sys.exit(1)
    else:
        print(f"\n{len(all_issues)} issue(s) noted (--warn-only: not blocking).")


if __name__ == "__main__":
    main()
