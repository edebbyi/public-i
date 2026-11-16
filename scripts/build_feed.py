#!/usr/bin/env python3
"""Assemble site/data/<city>/public_feed.json from cameras, landmarks, APPROVED
findings and VERIFIED watch items, then refresh site/cities.json.

The feed is the only thing the public site reads. It contains aggregate counts
and reviewed plain-language summaries. No plates, no names, no raw logs.

    python scripts/build_feed.py --city detroit
"""
from __future__ import annotations

import argparse
import re
from datetime import date, datetime

from common import SITE, add_city_arg, load_city, read_json, write_json

PUBLIC_FIELDS = ["id", "event_type", "action", "ask", "risk_level", "body", "source_file", "page", "meeting_date",
                 "amount_usd", "agency", "vendor", "count", "total_searches", "date_range", "summaries", "breakdown"]
# Agenda items that are worth mobilizing people before the vote.
ALERT_TYPES = {"alpr_contract", "alpr_expansion", "data_sharing", "other_surveillance"}
# ...plus any agenda item whose action is a vote worth turning out for, including removals.
ALERT_ACTIONS = {"new_contract", "renewal", "expansion", "removal", "data_sharing", "policy", "funding"}


def parse_date(s: str):
    s = re.sub(r"\s+", " ", (s or "").strip())
    for fmt in ("%B %d, %Y", "%b %d, %Y", "%m/%d/%Y", "%Y-%m-%d", "%A, %B %d, %Y"):
        try:
            return datetime.strptime(s, fmt).date()
        except ValueError:
            pass
    return None


def placement_summary(P):
    r = read_json(P.data / "placement.json")
    if not r:
        return None
    return {"groups": [{k: g[k] for k in ("fb_low", "fb_high", "per_10km_road", "cameras", "tracts")} for g in r["groups"]],
            "ratio": r.get("ratio_top_vs_bottom"), "acs_year": r.get("acs_year"),
            "chart": f"{P.site_rel}/cards/placement.png"}


def voices(P) -> dict:
    """Approved community comments. Only quotes an organizer explicitly marked
    publishable appear; everything else is counts."""
    from collections import Counter
    tips = [t for t in read_json(P.data / "tips.json", {"tips": []})["tips"] if t["status"] == "approved"]
    return {"count": len(tips),
            "stances": dict(Counter(t["stance"] for t in tips)),
            "themes": dict(Counter(th for t in tips for th in t["themes"]).most_common()),
            "quotes": [{"text": t["quote"], "english": t["english_text"] if t["language"] != "en" else "",
                        "language": t["language"], "area": t["area"]}
                       for t in tips if t.get("publish_quote")][:12]}


def refresh_city_index() -> list[dict]:
    cities = []
    for feed_path in sorted((SITE / "data").glob("*/public_feed.json")):
        f = read_json(feed_path)
        nxt = (f.get("alerts") or [None])[0]
        cities.append({"id": f["city_id"], "display_name": f["city"]["display_name"], "name": f["city"]["name"],
                       "languages": f["languages"], "sample": f.get("sample", False),
                       "lead": f.get("lead"), "cameras": f["totals"]["cameras"],
                       "next_vote": {k: nxt[k] for k in ("date", "days_until", "action", "ask")} if nxt else None,
                       "alerts": len(f.get("alerts", []))})
    site_cfg = read_json(SITE.parent / "site.json", {}) or {}
    write_json(SITE / "cities.json", {"site": {k: v for k, v in site_cfg.items() if not k.startswith("_")},
                                      "cities": cities})
    return cities


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    add_city_arg(ap)
    ap.add_argument("--today", help="pretend today is YYYY-MM-DD (testing alerts)")
    args = ap.parse_args()
    cfg, P = load_city(args)
    langs = cfg["languages"]
    today = date.fromisoformat(args.today) if args.today else date.today()

    cams = read_json(P.cameras, {"features": [], "metadata": {}})
    lms = read_json(P.landmarks, {"landmarks": []})
    fnd = read_json(P.findings, {"findings": []})
    sample = bool(cams.get("metadata", {}).get("sample") or lms.get("sample") or fnd.get("sample"))

    approved = [f for f in fnd["findings"] if f.get("status") == "approved"]
    pending = sum(f.get("status") == "pending" for f in fnd["findings"])
    card = lambda lang, name: f"{P.site_rel}/cards/{lang}/{name}.png"  # noqa: E731

    findings = []
    for f in sorted(approved, key=lambda f: ({"high": 0, "medium": 1, "low": 2}[f["risk_level"]], f["id"])):
        pub = {k: f.get(k) for k in PUBLIC_FIELDS if f.get(k) not in (None, "")}
        missing = [lang for lang in langs if not f["summaries"].get(lang)]
        if missing:
            print(f"  ! {f['id']} has no summary in {missing}; English will be shown instead.")
        pub["cards"] = {lang: card(lang, f"finding-{f['id']}") for lang in langs}
        findings.append(pub)

    def count(etype):
        return sum(f.get("count", 1) for f in approved if f["event_type"] == etype)

    # ---- upcoming votes → alerts
    window = cfg.get("alert_window_days", 21)
    alerts = []
    for f in findings:
        d = parse_date(f.get("meeting_date"))
        if (f["event_type"] in ALERT_TYPES or f.get("action") in ALERT_ACTIONS) and d and 0 <= (d - today).days <= window:
            alerts.append({"finding_id": f["id"], "date": d.isoformat(), "days_until": (d - today).days,
                           "body": f.get("body", ""), "event_type": f["event_type"],
                           "action": f.get("action", "other"), "ask": f.get("ask", "oppose"),
                           "risk_level": f["risk_level"], "summaries": f["summaries"],
                           "cards": {lang: card(lang, f"alert-{f['id']}") for lang in langs}})
    alerts.sort(key=lambda a: a["date"])

    # The headline: who is searching our cameras. Immigration first, then federal, else camera count.
    lead = {"kind": "cameras", "count": len(cams["features"])}
    for kind in ("immigration_search", "federal_search"):
        hits = [f for f in approved if f["event_type"] == kind]
        if hits and sum(f.get("count", 0) for f in hits):
            top = hits[0].get("breakdown", {}).get("by_agency", {})
            lead = {"kind": kind, "count": sum(f.get("count", 0) for f in hits),
                    "total_searches": sum(f.get("total_searches", 0) for f in hits),
                    "date_range": hits[0].get("date_range", ""), "agencies": list(top)[:3]}
            break

    dates = sorted({d for f in approved if (d := parse_date(f.get("meeting_date"))) and d >= today})

    # ---- watch items: only verified ones, unless this is a sample build
    watch = []
    for w in cfg.get("watch", []):
        if w.get("verified") or sample:
            watch.append({k: w.get(k) for k in ("id", "label", "status", "checked", "source_name", "source_url")}
                         | {"unverified": not w.get("verified")})
        else:
            print(f"  · watch item '{w['id']}' not published (verified=false in cities/{P.id}.json)")

    city = cfg["city"]["display_name"]
    feed = {
        "generated_at": datetime.now().isoformat(timespec="minutes"),
        "city_id": P.id,
        "sample": sample,
        "city": cfg["city"],
        "languages": langs,
        "bodies": {b["id"]: b["label"] for b in cfg.get("bodies", [])},
        "lead": lead,
        "totals": {
            "cameras": len(cams["features"]),
            "immigration_searches": count("immigration_search"),
            "federal_searches": count("federal_search"),
            "out_of_state_searches": count("out_of_state_search"),
            "unjustified_searches": count("no_justification"),
            "agenda_items": sum(1 for f in approved if f.get("page")),
        },
        "camera_operators": sorted({p.get("operator") or p.get("manufacturer") or p.get("brand")
                                    for p in (x["properties"] for x in cams["features"])} - {None}),
        "landmarks": [{k: lm.get(k) for k in ("id", "kind", "radius_m", "label", "camera_count",
                                              "nearest_m", "operators")} for lm in lms["landmarks"]],
        "findings": findings,
        "alerts": alerts,
        "next_meeting": dates[0].isoformat() if dates else None,
        "watch": watch,
        "placement": placement_summary(P),
        "partners": cfg.get("partners", []),
        "tips": {k: v for k, v in (cfg.get("tips") or {}).items() if v},
        "voices": voices(P),
        "call_script": {lang: cfg["call_script"][lang].replace("{city}", city) for lang in langs},
        "call_script_support": {lang: cfg.get("call_script_support", {}).get(lang, "").replace("{city}", city)
                                for lang in langs},
        "call_targets": [{"label": t["label"], "phone": re.sub(r"[^\d+]", "", t.get("phone", ""))}
                         for t in cfg["call_targets"]],
        "cards": {"summary": {lang: card(lang, "summary") for lang in langs},
                  "handout": f"{P.site_rel}/cards/handout.pdf"},
        "sources": {"cameras": cams.get("metadata", {}).get("source", "OpenStreetMap"),
                    "cameras_as_of": cams.get("metadata", {}).get("fetched_at"),
                    "records_model": fnd.get("model")},
        "external_map_url": cfg.get("external_map_url"),
        "site_url": cfg.get("site_url", ""),
    }
    write_json(P.feed, feed)
    t = feed["totals"]
    print(f"✓ {P.site_rel}/public_feed.json: {t['cameras']} cameras, {len(findings)} approved findings, "
          f"{len(alerts)} vote alert(s) ({pending} still pending review)"
          + ("  [SAMPLE DATA]" if sample else ""))
    if not any(x["phone"] for x in feed["call_targets"]):
        print(f"  ! No verified phone numbers in cities/{P.id}.json call_targets — dial buttons are hidden.")
    cities = refresh_city_index()
    print(f"✓ site/cities.json: {', '.join(c['id'] for c in cities)}")


if __name__ == "__main__":
    main()
