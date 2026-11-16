#!/usr/bin/env python3
"""Generate SYNTHETIC test fixtures for one city so the whole pipeline can run
without real records or a network connection. Everything here is invented and
labeled as such; none of it describes a real agency, meeting, or vehicle.

    python tests/make_fixtures.py --city detroit
Writes tests/fixtures/<city>/overpass/*.json and tests/fixtures/<city>/records/<body>/*
"""
import argparse
import csv
import json
import random
import sys
from datetime import date, datetime, timedelta
from pathlib import Path

from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from common import load_config  # noqa: E402

FILLER = [
    "Approval of minutes from the previous regular meeting.",
    "Resolution to approve the purchase of road salt for the winter season from the lowest responsible bidder.",
    "Public hearing on the proposed zoning amendment for the commercial district.",
    "Report from the Parks and Recreation Director on summer youth programming.",
    "Resolution approving payment of bills and payroll.",
    "Request to approve a special event permit for the holiday parade.",
    "Water main replacement project, change order number two.",
]
ITEMS = {
    7: ("NEW BUSINESS - Item 12. Resolution to approve a two-year agreement with Flock Safety for "
        "the installation of 14 additional automated license plate reader cameras at city entry points, "
        "in the amount of $143,500, to be paid from the drug forfeiture fund. Submitted by the Chief of Police."),
    11: ("CONSENT AGENDA - Item 19. Approve a Memorandum of Understanding allowing the Police Department "
         "to share license plate reader data with participating agencies through the National Lookup network, "
         "including federal partners."),
}


def overpass(cfg, out: Path, rng):
    out.mkdir(parents=True, exist_ok=True)
    s, w, n, e = cfg["bbox"]
    els, lines = [], {}
    for i, lm in enumerate(cfg["landmarks"]):
        if lm["kind"] == "corridor":
            # a synthetic straight street across the box
            if i % 2:
                lat = s + (n - s) * rng.uniform(.3, .7)
                line = [[lat + rng.uniform(-.01, .01), w + (e - w) * k / 3] for k in range(4)]
            else:
                lon = w + (e - w) * rng.uniform(.3, .7)
                line = [[s + (n - s) * k / 3, lon + rng.uniform(-.01, .01)] for k in range(4)]
            lines[lm["id"]] = line
            json.dump({"elements": [{"type": "way", "id": i, "geometry": [{"lat": a, "lon": o} for a, o in line]}]},
                      open(out / f"landmark_{lm['id']}.json", "w"))
        else:
            k, v = lm["osm"]["tag"]
            json.dump({"elements": [{"type": "node", "id": i, "lat": (s + n) / 2 + rng.uniform(-.01, .01),
                                     "lon": (w + e) / 2 + rng.uniform(-.01, .01),
                                     "tags": {k: v, "name": f"SAMPLE {lm['osm'].get('name_contains', '')}"}}]},
                      open(out / f"landmark_{lm['id']}.json", "w"))
    pts = []
    for line in lines.values():
        for _ in range(rng.randint(4, 12)):
            j = rng.randrange(len(line) - 1)
            t = rng.random()
            (a1, o1), (a2, o2) = line[j], line[j + 1]
            pts.append((a1 + t * (a2 - a1) + rng.uniform(-.0008, .0008), o1 + t * (o2 - o1) + rng.uniform(-.0008, .0008)))
    pts += [(rng.uniform(s, n), rng.uniform(w, e)) for _ in range(rng.randint(8, 20))]
    for i, (lat, lon) in enumerate(pts):
        els.append({"type": "node", "id": 900000 + i, "lat": lat, "lon": lon, "tags": {
            "man_made": "surveillance", "surveillance:type": "ALPR", "manufacturer": "Flock Safety",
            "operator": rng.choice(["Sample City PD", "Sample County Sheriff"])}})
    json.dump({"osm3s": {"timestamp_osm_base": "SAMPLE"}, "elements": els}, open(out / "cameras.json", "w"), indent=1)


def agenda_pdf(path: Path, meeting: date, rng):
    path.parent.mkdir(parents=True, exist_ok=True)
    c = canvas.Canvas(str(path), pagesize=letter)
    for page in range(1, 15):
        c.setFont("Helvetica-Bold", 11)
        c.drawString(54, 750, "SYNTHETIC TEST FIXTURE - SAMPLE PUBLIC BODY - NOT A REAL DOCUMENT")
        c.setFont("Helvetica", 10)
        if page == 1:
            c.drawString(54, 730, f"Regular Meeting Agenda - {meeting:%B} {meeting.day}, {meeting.year} - 7:00 PM")
        lines = ([ITEMS[page]] if page in ITEMS else []) + rng.sample(FILLER, 4)
        y = 700
        for text in lines:
            t = c.beginText(54, y)
            cur = ""
            for wd in text.split():
                if len(cur) + len(wd) > 95:
                    t.textLine(cur); cur = wd; y -= 14
                else:
                    cur = f"{cur} {wd}".strip()
            t.textLine(cur)
            c.drawText(t)
            y -= 34
        c.drawString(54, 40, f"Page {page}")
        c.showPage()
    c.save()


def audit_csv(path: Path, home: str, rng):
    orgs = [(f"Sample City PD {home}", 0.62), (f"Sample County Sheriff {home}", 0.15),
            ("Dallas TX PD (sample)", 0.05), ("Harris County TX SO (sample)", 0.03),
            ("Toledo OH PD (sample)", 0.04), ("ICE ERO (sample)", 0.03), ("HSI (sample)", 0.02),
            ("FBI (sample)", 0.02), (f"Sample Township PD {home}", 0.04)]
    reasons = ["stolen vehicle", "investigation", "inv", "missing person", "warrant", "suspicious vehicle"]
    start = datetime(2026, 8, 1)
    with open(path, "w", newline="") as f:
        wr = csv.writer(f)
        wr.writerow(["Name", "Org Name", "Time", "License Plate", "Case Number", "Reason", "Networks Searched"])
        for _ in range(420):
            org = rng.choices([o for o, _ in orgs], weights=[p for _, p in orgs])[0]
            reason = rng.choice(reasons)
            if "ICE" in org or "HSI" in org:
                reason = rng.choice(["ICE", "immigration", "ERO case", "inv"])
            elif rng.random() < 0.01:
                reason = "immigration violation"
            t = start + timedelta(minutes=rng.randrange(0, 60 * 24 * 90))
            plate = "".join(rng.choice("ABCDEFGHJKLMNPRSTUVWXYZ0123456789") for _ in range(7))
            case = f"26-{rng.randrange(10000, 99999)}" if rng.random() > 0.2 else ""
            wr.writerow([f"Officer {rng.randrange(100, 999)}", org, t.strftime("%Y-%m-%d %H:%M:%S"), plate,
                         case, reason, rng.randrange(1, 4000)])


def census(cfg, out: Path, rng):
    """A 6x6 grid of fake tracts with made-up populations. Labelled SAMPLE."""
    out.mkdir(parents=True, exist_ok=True)
    s, w, n, e = cfg["bbox"]
    tracts, k = [], 6
    for i in range(k):
        for j in range(k):
            x0, x1 = w + (e - w) * i / k, w + (e - w) * (i + 1) / k
            y0, y1 = s + (n - s) * j / k, s + (n - s) * (j + 1) / k
            total = rng.randint(1500, 6000)
            fb = int(total * min(0.6, max(0.01, rng.gauss(0.05 + 0.08 * i, 0.04))))
            tracts.append({"geoid": f"SAMPLE{i}{j}", "total": total, "foreign_born": fb,
                           "polys": [[[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]]]})
    json.dump({"year": "SAMPLE", "sample": True, "tracts": tracts}, open(out / "tracts.json", "w"))
    lines = []
    for t in range(1, 12):
        lat = s + (n - s) * t / 12
        lines.append([[w + (e - w) * q / 20, lat] for q in range(21)])
        lon = w + (e - w) * t / 12
        lines.append([[lon, s + (n - s) * q / 20] for q in range(21)])
    json.dump({"types": "SAMPLE", "lines": lines}, open(out / "roads.json", "w"))


def large_agenda_pdf(path: Path, meeting: date, rng, pages: int = 100):
    """Generate a large PDF with many pages for performance testing."""
    path.parent.mkdir(parents=True, exist_ok=True)
    c = canvas.Canvas(str(path), pagesize=letter)
    for page in range(1, pages + 1):
        c.setFont("Helvetica-Bold", 11)
        c.drawString(54, 750, "SYNTHETIC LARGE TEST FIXTURE - PERFORMANCE TEST ONLY")
        c.setFont("Helvetica", 10)
        if page == 1:
            c.drawString(54, 730, f"Regular Meeting Agenda - {meeting:%B} {meeting.day}, {meeting.year} - 7:00 PM")
        lines = ([ITEMS[7]] if page == 7 else []) + rng.sample(FILLER, 4)
        y = 700
        for text in lines:
            t = c.beginText(54, y)
            cur = ""
            for wd in text.split():
                if len(cur) + len(wd) > 95:
                    t.textLine(cur); cur = wd; y -= 14
                else:
                    cur = f"{cur} {wd}".strip()
            t.textLine(cur)
            c.drawText(t)
            y -= 34
        c.drawString(54, 40, f"Page {page}")
        c.showPage()
    c.save()


def large_audit_csv(path: Path, home: str, rng, rows: int = 10_000):
    """Generate a large CSV with many rows for performance testing."""
    orgs = [(f"Sample City PD {home}", 0.62), (f"Sample County Sheriff {home}", 0.15),
            ("Dallas TX PD (sample)", 0.05), ("Harris County TX SO (sample)", 0.03),
            ("Toledo OH PD (sample)", 0.04), ("ICE ERO (sample)", 0.03), ("HSI (sample)", 0.02),
            ("FBI (sample)", 0.02), (f"Sample Township PD {home}", 0.04)]
    reasons = ["stolen vehicle", "investigation", "inv", "missing person", "warrant", "suspicious vehicle"]
    start = datetime(2026, 8, 1)
    with open(path, "w", newline="") as f:
        wr = csv.writer(f)
        wr.writerow(["Name", "Org Name", "Time", "License Plate", "Case Number", "Reason", "Networks Searched"])
        for _ in range(rows):
            org = rng.choices([o for o, _ in orgs], weights=[p for _, p in orgs])[0]
            reason = rng.choice(reasons)
            if "ICE" in org or "HSI" in org:
                reason = rng.choice(["ICE", "immigration", "ERO case", "inv"])
            elif rng.random() < 0.01:
                reason = "immigration violation"
            t = start + timedelta(minutes=rng.randrange(0, 60 * 24 * 90))
            plate = "".join(rng.choice("ABCDEFGHJKLMNPRSTUVWXYZ0123456789") for _ in range(7))
            case = f"26-{rng.randrange(10000, 99999)}" if rng.random() > 0.2 else ""
            wr.writerow([f"Officer {rng.randrange(100, 999)}", org, t.strftime("%Y-%m-%d %H:%M:%S"), plate,
                         case, reason, rng.randrange(1, 4000)])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--city", default="inkster")
    ap.add_argument("--days-ahead", type=int, default=6, help="sample meeting is this many days from today")
    ap.add_argument("--large", action="store_true",
                    help="Generate large fixtures for performance testing (100-page PDF, 10k-row CSV)")
    a = ap.parse_args()
    cfg = load_config(a.city)
    rng = random.Random(f"publiceye-{a.city}")
    root = Path(__file__).parent / "fixtures" / a.city
    overpass(cfg, root / "overpass", rng)
    first_body = cfg["bodies"][0]["id"]
    if a.large:
        suffix = "LARGE"
        large_agenda_pdf(root / "records" / first_body / f"{suffix}_agenda.pdf",
                         date.today() + timedelta(days=a.days_ahead), rng, pages=100)
        large_audit_csv(root / "records" / first_body / f"{suffix}_alpr_network_audit.csv",
                        cfg["city"]["state"], rng, rows=10_000)
        print(f"✓ LARGE synthetic fixtures (100-page PDF, 10k-row CSV) → {root}")
    else:
        agenda_pdf(root / "records" / first_body / "SAMPLE_agenda.pdf", date.today() + timedelta(days=a.days_ahead), rng)
        audit_csv(root / "records" / first_body / "SAMPLE_alpr_network_audit.csv", cfg["city"]["state"], rng)
        print(f"✓ synthetic fixtures → {root}")
    census(cfg, root / "census", rng)


if __name__ == "__main__":
    main()
