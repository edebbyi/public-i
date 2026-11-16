#!/usr/bin/env python3
"""Track what happened after each flagged vote and report impact metrics.

PublicEye adds a row to data/<city>/outcomes.csv for every surveillance item
it flags before a vote. After the meeting, an organizer fills in turnout,
public comments, and the result. --report rolls this up across all cities
for grant reports. No names or personal data are recorded.

    python scripts/outcomes.py --city detroit      # add rows for newly flagged items
    python scripts/outcomes.py --report            # metrics across every city → reports/metrics.md

Pilot usage lives in data/<city>/pilot_log.csv, filled in by organizers after each
workshop or chat drop: how many people were reached and how many tried it. The
site itself never counts visitors.

result values: pending | passed | amended | tabled | rejected | withdrawn
"""
from __future__ import annotations

import argparse
import csv
from collections import Counter
from datetime import date

from common import ROOT, CityPaths, add_city_arg, list_cities, load_config, read_json

FIELDS = ["finding_id", "body", "event_type", "meeting_date", "flagged_on", "alert_sent_on",
          "turnout", "public_comments", "result", "notes"]
PILOT_FIELDS = ["date", "chapter", "setting", "people_reached", "people_tried_it", "languages", "feedback"]
RESULTS = {"pending", "passed", "amended", "tabled", "rejected", "withdrawn"}
FLAG_TYPES = {"alpr_contract", "alpr_expansion", "data_sharing", "other_surveillance"}


def read_rows(P: CityPaths) -> list[dict]:
    if not P.outcomes.exists():
        return []
    with open(P.outcomes, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def write_rows(P: CityPaths, rows: list[dict]) -> None:
    P.outcomes.parent.mkdir(parents=True, exist_ok=True)
    with open(P.outcomes, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        for r in rows:
            w.writerow({k: r.get(k, "") for k in FIELDS})


def ensure_rows(P: CityPaths, mark_sent: set[str] | None = None, today: date | None = None) -> list[dict]:
    """Add a row for each approved, dated surveillance agenda item not yet tracked."""
    today = today or date.today()
    feed = read_json(P.feed, {"findings": []})
    rows = read_rows(P)
    have = {r["finding_id"]: r for r in rows}
    added = 0
    for f in feed["findings"]:
        if f["event_type"] not in FLAG_TYPES or not f.get("meeting_date"):
            continue
        if f["id"] not in have:
            r = {"finding_id": f["id"], "body": f.get("body", ""), "event_type": f["event_type"],
                 "meeting_date": f["meeting_date"], "flagged_on": today.isoformat(), "result": "pending"}
            rows.append(r)
            have[f["id"]] = r
            added += 1
    for fid in mark_sent or ():
        if fid in have and not have[fid].get("alert_sent_on"):
            have[fid]["alert_sent_on"] = today.isoformat()
    write_rows(P, rows)
    if added:
        print(f"  + {added} new item(s) to track in data/{P.id}/outcomes.csv")
    return rows


def pilot_rows(P: CityPaths) -> list[dict]:
    """Usage is counted by organizers at sessions, never by tracking the site."""
    path = P.data / "pilot_log.csv"
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        with open(path, "w", newline="", encoding="utf-8") as f:
            csv.writer(f).writerow(PILOT_FIELDS)
        return []
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def as_int(v) -> int:
    try:
        return int(str(v).strip() or 0)
    except ValueError:
        return 0


def report() -> str:
    from build_feed import parse_date
    lines = ["# PublicEye impact metrics", "", f"Generated {date.today().isoformat()}", ""]
    total = Counter()
    for cid in list_cities():
        P = CityPaths(cid)
        feed = read_json(P.feed)
        rows = read_rows(P)
        if not feed and not rows:
            continue
        cfg = load_config(cid)
        res = Counter((r.get("result") or "pending").strip().lower() for r in rows)
        before = sum(1 for r in rows if (m := parse_date(r["meeting_date"])) and r.get("flagged_on")
                     and date.fromisoformat(r["flagged_on"]) < m)
        c = Counter(
            flagged=len(rows), flagged_before_vote=before,
            alerts_sent=sum(1 for r in rows if r.get("alert_sent_on")),
            turnout=sum(as_int(r.get("turnout")) for r in rows),
            public_comments=sum(as_int(r.get("public_comments")) for r in rows),
            stopped=res["rejected"] + res["withdrawn"], delayed=res["tabled"], amended=res["amended"],
            passed=res["passed"], pending=res["pending"])
        pilot = pilot_rows(P)
        c["pilot_sessions"] = len(pilot)
        c["people_reached"] = sum(as_int(r.get("people_reached")) for r in pilot)
        c["people_tried"] = sum(as_int(r.get("people_tried_it")) for r in pilot)
        c["feedback_notes"] = sum(1 for r in pilot if (r.get("feedback") or "").strip())
        t = (feed or {}).get("totals", {})
        for k in ("immigration_searches", "federal_searches", "out_of_state_searches", "unjustified_searches"):
            c[k] = t.get(k, 0)
        c["cameras_mapped"] = t.get("cameras", 0)
        total.update(c)
        sample = " (SAMPLE DATA)" if (feed or {}).get("sample") else ""
        lines += [f"## {cfg['city']['display_name']}{sample}", "", table(c), ""]
    lines += ["## All cities", "", table(total), ""]
    return "\n".join(lines)


LABELS = [("pilot_sessions", "Pilot sessions (workshops, chats, meetings)"),
          ("people_reached", "People reached"),
          ("people_tried", "People who used it themselves"),
          ("feedback_notes", "Feedback notes collected"),
          ("flagged", "Surveillance agenda items flagged"),
          ("flagged_before_vote", "…flagged before the vote"),
          ("alerts_sent", "Vote alerts sent to organizers"),
          ("turnout", "People who turned out"),
          ("public_comments", "Public comments given"),
          ("stopped", "Items stopped (rejected or withdrawn)"),
          ("delayed", "Items delayed (tabled)"),
          ("amended", "Items amended"),
          ("passed", "Items passed"),
          ("pending", "Results not yet recorded"),
          ("cameras_mapped", "ALPR cameras mapped"),
          ("immigration_searches", "Immigration-related searches found in logs"),
          ("federal_searches", "Federal agency searches found in logs"),
          ("out_of_state_searches", "Out-of-state searches found in logs"),
          ("unjustified_searches", "Searches with no case number or a vague reason")]


def table(c: Counter) -> str:
    return "\n".join(["| Metric | Count |", "|---|---:|"] + [f"| {lab} | {c.get(k, 0)} |" for k, lab in LABELS])


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    add_city_arg(ap)
    ap.add_argument("--report", action="store_true", help="write reports/metrics.md for all cities")
    args = ap.parse_args()
    if args.report:
        md = report()
        out = ROOT / "reports" / "metrics.md"
        out.parent.mkdir(exist_ok=True)
        out.write_text(md, encoding="utf-8")
        print(md)
        print(f"\n✓ wrote {out.relative_to(ROOT)}")
        return
    P = CityPaths(args.city)
    pilot_rows(P)
    rows = ensure_rows(P)
    bad = [r["finding_id"] for r in rows if (r.get("result") or "pending").lower() not in RESULTS]
    if bad:
        print(f"  ! unknown result value for {bad}. Use one of: {', '.join(sorted(RESULTS))}")
    print(f"✓ {len(rows)} tracked item(s). Fill in turnout / public_comments / result after each meeting.")
    print(f"✓ Log each pilot session in data/{P.id}/pilot_log.csv (counts only, no names).")


if __name__ == "__main__":
    main()
