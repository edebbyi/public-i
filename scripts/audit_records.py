#!/usr/bin/env python3
"""Offline auditor for council agendas (PDF/TXT) and ALPR search logs (CSV).

Design, in one breath:
  * Agendas: a cheap keyword pre-filter finds the few pages that matter in a
    400-page packet, then a small local model extracts structured findings.
    Every finding must carry a verbatim quote, which we check against the
    source text; quotes that don't match are flagged for the reviewer.
  * Search logs: detection is done by rules, not the model, because counts
    must be exact. Plate numbers and officer names are never read into memory
    beyond the row being classified, and never written anywhere.
  * The model then only translates the plain-English summaries.
  * Nothing is public until a human approves it with review.py.

    python scripts/audit_records.py --city detroit                 # data/detroit/records/**
    python scripts/audit_records.py --city detroit --backend mock  # test without a model
    python scripts/audit_records.py --records tests/fixtures/records --backend mock --sample

Records layout: data/<city>/records/<body id>/agenda.pdf  (body ids are in cities/<city>.json).
Files placed directly in records/ are filed under the city's first body.
"""
from __future__ import annotations

import argparse
import csv
import difflib
import hashlib
import io
import re
import sys
import time
from collections import Counter
from datetime import datetime
from pathlib import Path

from common import LANG_NAMES, add_city_arg, distance_to_landmark_m, load_city, read_json, write_json
from llm import LLM

# ------------------------------------------------------------------ agendas

PREFILTER = re.compile(
    r"(flock|license[\s-]*plate|\balpr\b|\blpr\b|plate[\s-]*reader|falcon|raven\b|condor\b|"
    r"vigilant|motorola solutions|axon|real[\s-]*time crime|surveillance|"
    r"camera|data[\s-]*sharing|memorandum of understanding|\bmou\b|287\(g\)|"
    r"immigration|\bice\b|homeland security|fusion center)", re.I)

EVENT_TYPES = ["alpr_contract", "alpr_expansion", "data_sharing", "federal_search",
               "immigration_search", "out_of_state_search", "other_surveillance", "not_relevant"]

EXTRACT_SCHEMA = {
    "type": "object",
    "properties": {"findings": {"type": "array", "items": {
        "type": "object",
        "properties": {
            "event_type": {"type": "string", "enum": EVENT_TYPES},
            "agency": {"type": "string"},
            "vendor": {"type": "string"},
            "amount_usd": {"type": "string"},
            "meeting_date": {"type": "string"},
            "risk_level": {"type": "string", "enum": ["low", "medium", "high"]},
            "action": {"type": "string", "enum": ["new_contract", "renewal", "expansion", "removal",
                                                  "data_sharing", "policy", "funding", "other"]},
            "evidence_quote": {"type": "string"},
            "summary_en": {"type": "string"}},
        "required": ["event_type", "action", "agency", "vendor", "amount_usd", "meeting_date",
                     "risk_level", "evidence_quote", "summary_en"]}}},
    "required": ["findings"]}

EXTRACT_SYSTEM = """You audit city government documents for a neighborhood watchdog group.
Find items about license plate reader cameras (ALPR, LPR, Flock Safety, Motorola/Vigilant),
other surveillance tech, data sharing with other agencies, or immigration/federal cooperation.

Rules:
- Report ONLY what the text literally says. Never guess, never add outside knowledge.
- evidence_quote MUST be copied word-for-word from the text (max 40 words).
- If nothing relevant is in the text, return {"findings": []}.
- event_type: alpr_contract (buying, renewing, or paying for plate cameras), alpr_expansion
  (adding cameras or locations), data_sharing (MOUs, sharing camera data with other agencies),
  federal_search / immigration_search / out_of_state_search (searches by those agencies),
  other_surveillance (drones, real-time crime centers, facial recognition, other cameras).
- action: what the item would DO if passed. new_contract (first purchase or new vendor),
  renewal (extending or renewing an existing contract), expansion (more cameras or locations),
  removal (ending a contract, removing or turning off cameras), data_sharing (an agreement to
  share data), policy (rules, retention limits, audits), funding (grants or budget lines), other.
  Read carefully: "terminate", "not renew", "discontinue" and "remove" mean removal.
- risk_level: high = immigration/ICE/federal access, new or expanded ALPR without a public
  hearing, or sharing data outside the state; medium = renewals, grants, routine camera
  spending; low = passing mentions.
- amount_usd: digits only like "143500", or "" if not stated. meeting_date: as written, or "".
- summary_en: one or two plain sentences a 12-year-old could read, max 35 words, facts only."""

TRANSLATE_SCHEMA = {"type": "object", "properties": {"text": {"type": "string"}}, "required": ["text"]}


def translate_system(lang: str, glossary: dict | None = None) -> str:
    base = (f"Translate the text into {LANG_NAMES[lang]}. Use plain everyday words a neighbor "
            "would use. Keep every number, date, dollar amount, and agency or company name exactly "
            'as written. Do not add or remove information. Reply as JSON: {"text": "..."}')
    terms = (glossary or {}).get(lang) or {}
    if terms:
        # Community-approved wording from native speakers in each chapter (cities/<city>.json → glossary).
        base += "\nAlways use these community-approved terms:\n" + "\n".join(f"- {en} → {tr}" for en, tr in terms.items())
    return base


DATE_RE = re.compile(
    r"\b((?:January|February|March|April|May|June|July|August|September|October|November|December)"
    r"\s+\d{1,2},\s+\d{4}|\d{1,2}/\d{1,2}/\d{4})\b")


def extract_pages(path: Path) -> list[str]:
    if path.suffix.lower() == ".pdf":
        from pypdf import PdfReader
        reader = PdfReader(str(path))
        return [(p.extract_text() or "") for p in reader.pages]
    return path.read_text(encoding="utf-8", errors="replace").split("\f")


def chunks(text: str, size=2500, overlap=300):
    i = 0
    while i < len(text):
        yield text[i:i + size]
        i += size - overlap


def norm(s: str) -> str:
    s = s.lower().replace("-\n", "")
    s = re.sub(r"[“”\"'’`]", "", s)
    return re.sub(r"\s+", " ", s).strip()


def verify_quote(quote: str, source: str) -> str:
    q, src = norm(quote), norm(source)
    if not q:
        return "missing"
    if q in src:
        return "exact"
    m = difflib.SequenceMatcher(None, src, q, autojunk=False).find_longest_match(0, len(src), 0, len(q))
    return "approximate" if m.size >= 0.8 * len(q) else "not_found"


def audit_document(path: Path, llm: LLM, max_pages: int | None) -> list[dict]:
    pages = extract_pages(path)
    if max_pages:
        pages = pages[:max_pages]
    doc_date = next((m.group(1) for p in pages[:3] for m in [DATE_RE.search(p)] if m), "")
    hits = [(i, p) for i, p in enumerate(pages, 1) if PREFILTER.search(p)]
    print(f"  {path.name}: {len(pages)} pages, {len(hits)} flagged by keyword pre-filter")
    if sum(len(p.strip()) for p in pages) < 50 * max(1, len(pages)):
        print("    ! very little text extracted — this PDF may be scanned. OCR it first "
              "(e.g. `ocrmypdf in.pdf out.pdf`).", file=sys.stderr)

    out = []
    for page_no, text in hits:
        for chunk in chunks(text):
            if not PREFILTER.search(chunk):
                continue
            t0 = time.time()
            try:
                res = llm.json_chat(EXTRACT_SYSTEM, f"DOCUMENT TEXT:\n{chunk}", EXTRACT_SCHEMA)
            except Exception as e:
                print(f"    ! page {page_no}: model error {e}", file=sys.stderr)
                continue
            for f in res.get("findings", []):
                if f.get("event_type") == "not_relevant":
                    continue
                f["quote_check"] = verify_quote(f.get("evidence_quote", ""), text)
                f["meeting_date"] = f.get("meeting_date") or doc_date
                f["page"] = page_no
                f["source_excerpt"] = chunk  # private: stays in data/<city>/findings.json for training/eval
                out.append(f)
            print(f"    page {page_no}: {len(res.get('findings', []))} finding(s) "
                  f"[{time.time() - t0:.1f}s]")
    return [{**f, "source_file": path.name, "method": f"llm:{llm.label}",
             "summaries": {"en": f.pop("summary_en", "").strip()}} for f in out]


# ------------------------------------------------------------------ search logs

US_STATES = {
    "AL": "Alabama", "AK": "Alaska", "AZ": "Arizona", "AR": "Arkansas", "CA": "California",
    "CO": "Colorado", "CT": "Connecticut", "DE": "Delaware", "FL": "Florida", "GA": "Georgia",
    "HI": "Hawaii", "ID": "Idaho", "IL": "Illinois", "IN": "Indiana", "IA": "Iowa", "KS": "Kansas",
    "KY": "Kentucky", "LA": "Louisiana", "ME": "Maine", "MD": "Maryland", "MA": "Massachusetts",
    "MI": "Michigan", "MN": "Minnesota", "MS": "Mississippi", "MO": "Missouri", "MT": "Montana",
    "NE": "Nebraska", "NV": "Nevada", "NH": "New Hampshire", "NJ": "New Jersey", "NM": "New Mexico",
    "NY": "New York", "NC": "North Carolina", "ND": "North Dakota", "OH": "Ohio", "OK": "Oklahoma",
    "OR": "Oregon", "PA": "Pennsylvania", "RI": "Rhode Island", "SC": "South Carolina",
    "SD": "South Dakota", "TN": "Tennessee", "TX": "Texas", "UT": "Utah", "VT": "Vermont",
    "VA": "Virginia", "WA": "Washington", "WV": "West Virginia", "WI": "Wisconsin", "WY": "Wyoming"}

IMMIGRATION = re.compile(r"\b(ice|ero|hsi|immigration|immigrant|deport\w*|removal|illegal alien|"
                         r"undocumented|cbp|border patrol|287\(g\)|ilegal)\b", re.I)
FEDERAL = re.compile(r"\b(fbi|dea|atf|usms|u\.?s\.? marshals?|dhs|homeland security|"
                     r"secret service|federal|irs|postal inspect\w*|usps)\b", re.I)

COLUMN_HINTS = {
    "agency": ["org name", "organization", "agency", "org", "department", "requesting agency"],
    "reason": ["reason", "search reason", "purpose", "case type", "justification"],
    "time": ["time", "search time", "date", "timestamp", "created"],
}
# Case-code column: we only ever check whether it is EMPTY. The value itself is never kept.
CASE_COL = re.compile(r"case\s*(code|number|no\.?|#|id)", re.I)
# Reasons too thin to justify a search. Flock says case codes become mandatory by Jan 1, 2027.
VAGUE = {"", "inv", "invest", "investigation", "investigations", "inv.", "test", "testing", "other",
         "n/a", "na", "none", "-", ".", "x", "xx", "case", "lookup", "search", "info", "intel", "general"}
NEVER_READ = re.compile(r"(plate|lp\b|vehicle|user|name of|officer|email|case number)", re.I)


def find_col(headers, kind):
    low = {h.lower().strip(): h for h in headers}
    for hint in COLUMN_HINTS[kind]:
        if hint in low and not (kind != "agency" and NEVER_READ.search(hint)):
            return low[hint]
    for h in headers:  # looser contains-match
        if any(hint in h.lower() for hint in COLUMN_HINTS[kind]) and not NEVER_READ.search(h):
            return h
    return None


def other_state(agency: str, home: str) -> str | None:
    for code, name in US_STATES.items():
        if code == home:
            continue
        if re.search(rf"(?<![A-Za-z]){code}(?![A-Za-z])", agency) or name.lower() in agency.lower():
            return code
    return None


def parse_time(s: str):
    s = (s or "").strip()
    for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%dT%H:%M:%S", "%Y-%m-%d %H:%M", "%Y-%m-%d",
                "%m/%d/%Y %H:%M:%S", "%m/%d/%Y %H:%M", "%m/%d/%Y %I:%M %p", "%m/%d/%Y"):
        try:
            return datetime.strptime(s, fmt)
        except ValueError:
            continue
    try:
        return datetime.fromisoformat(s.replace("Z", "+00:00")).replace(tzinfo=None)
    except ValueError:
        return None


def fmt_day(d: datetime) -> str:
    return f"{d:%b} {d.day}, {d.year}"


# Hit-location columns appear only in some exports (e.g. FOIA'd "hit" or "detection" logs).
LAT_COL = re.compile(r"^(lat|latitude|hit lat|camera lat)", re.I)
LON_COL = re.compile(r"^(lon|lng|longitude|hit lon|camera lon)", re.I)
CAM_COL = re.compile(r"(camera|device|hit location|location name)", re.I)
K_MIN = 5  # never publish a location group smaller than this


def locate(row, cols, landmarks) -> str | None:
    """Corridor/place label for a hit, or the camera's public name. Never raw coordinates."""
    lat_c, lon_c, cam_c = cols
    if lat_c and lon_c and landmarks:
        try:
            lat, lon = float(row.get(lat_c)), float(row.get(lon_c))
        except (TypeError, ValueError):
            lat = lon = None
        if lat is not None:
            best = min(((distance_to_landmark_m(lat, lon, lm), lm) for lm in landmarks), key=lambda x: x[0])
            return best[1]["label"]["en"] if best[0] <= max(best[1]["radius_m"], 400) else "Elsewhere in the area"
    if cam_c and (row.get(cam_c) or "").strip():
        return row[cam_c].strip()
    return None


def audit_log(path: Path, home_state: str, landmarks: list | None = None) -> list[dict]:
    raw = path.read_text(encoding="utf-8-sig", errors="replace")
    dialect = csv.Sniffer().sniff(raw[:4096], delimiters=",;\t|")
    reader = csv.DictReader(io.StringIO(raw), dialect=dialect)
    headers = reader.fieldnames or []
    col = {k: find_col(headers, k) for k in COLUMN_HINTS}
    case_col = next((h for h in headers if CASE_COL.search(h)), None)
    net_col = next((h for h in headers if re.search(r"network", h, re.I)), None)
    loc_cols = (next((h for h in headers if LAT_COL.search(h.strip())), None),
                next((h for h in headers if LON_COL.search(h.strip())), None),
                next((h for h in headers if CAM_COL.search(h) and not NEVER_READ.search(h)), None))
    has_loc = any(loc_cols)
    places = {k: Counter() for k in ("immigration_search", "federal_search", "out_of_state_search", "no_justification")}
    months = {k: Counter() for k in ("immigration_search", "federal_search", "out_of_state_search", "no_justification")}
    nets = {k: [] for k in months}
    if not col["agency"] and not col["reason"]:
        print(f"  {path.name}: no agency/reason columns found — skipped. Headers: {headers}")
        return []

    total = 0
    cats = {"immigration_search": Counter(), "federal_search": Counter(), "out_of_state_search": Counter()}
    keywords = {k: Counter() for k in cats}
    unjustified, no_case, vague = Counter(), 0, 0
    times = []
    for row in reader:
        total += 1
        agency = (row.get(col["agency"]) or "").strip() if col["agency"] else ""
        reason = (row.get(col["reason"]) or "").strip() if col["reason"] else ""
        t = parse_time(row.get(col["time"])) if col["time"] else None
        if t:
            times.append(t)
        blob = f"{agency} {reason}"
        hit_types = []
        if (m := IMMIGRATION.search(blob)):
            cats["immigration_search"][agency or "(agency not listed)"] += 1
            keywords["immigration_search"][m.group(1).upper()] += 1
            hit_types.append("immigration_search")
        elif (m := FEDERAL.search(blob)):
            cats["federal_search"][agency or "(agency not listed)"] += 1
            keywords["federal_search"][m.group(1).upper()] += 1
            hit_types.append("federal_search")
        missing_case = bool(case_col) and not (row.get(case_col) or "").strip()
        thin = col["reason"] is not None and reason.lower().strip() in VAGUE
        no_case += missing_case
        vague += thin
        if missing_case or thin:
            unjustified[agency or "(agency not listed)"] += 1
            hit_types.append("no_justification")
        if agency and (st := other_state(agency, home_state)):
            cats["out_of_state_search"][agency] += 1
            keywords["out_of_state_search"][st] += 1
            hit_types.append("out_of_state_search")
        n_net = None
        if net_col:
            try:
                n_net = int(float((row.get(net_col) or "").replace(",", "")))
            except ValueError:
                pass
        where = locate(row, loc_cols, landmarks) if has_loc and hit_types else None
        for ht in hit_types:
            if where:
                places[ht][where] += 1
            if t:
                months[ht][f"{t:%Y-%m}"] += 1
            if n_net is not None:
                nets[ht].append(n_net)
        del row  # plates/officer names never leave this loop

    span = ""
    if times:
        span = f"{fmt_day(min(times))} – {fmt_day(max(times))}"
    print(f"  {path.name}: {total} searches"
          + (f" ({span})" if span else "")
          + "; " + ", ".join(f"{k}={sum(v.values())}" for k, v in cats.items())
          + f"; no case #={no_case if case_col else 'n/a'}, vague reason={vague}")

    if unjustified:
        cats["no_justification"] = unjustified
        parts = []
        if case_col:
            parts.append(f"{no_case} with no case number")
        if col["reason"]:
            parts.append(f"{vague} with only a vague reason like \"inv\"")
        keywords["no_justification"] = Counter({p: 1 for p in parts})

    findings = []
    for etype, counter in cats.items():
        n = sum(counter.values())
        if not n:
            continue
        top = [a for a, _ in counter.most_common(5)]
        kw = ", ".join(k for k, _ in keywords[etype].most_common(6))
        what = {"immigration_search": "searches that mention immigration enforcement",
                "federal_search": "searches by federal agencies",
                "out_of_state_search": "searches by agencies in other states",
                "no_justification": "searches without a clear stated reason or case number"}[etype]
        when = f"From {span}" if span else "In this log"
        summary = (f"{when}, there were {n} {what}, out of {total} searches in total. "
                   f"Agencies include: {', '.join(top)}.")
        if etype == "no_justification":
            risk = "high" if n >= 0.25 * total else "medium"
        else:
            risk = "high" if etype != "out_of_state_search" or n >= 10 else "medium"
        findings.append({
            "event_type": etype, "agency": "; ".join(top), "vendor": "", "amount_usd": "",
            "meeting_date": "", "risk_level": risk, "page": None,
            "evidence_quote": f"{n} of {total} rows matched: {kw}" if etype != "no_justification"
                              else f"{n} of {total} searches: {kw}",
            "quote_check": "rules", "count": n, "total_searches": total, "date_range": span,
            "source_file": path.name, "method": "rules", "summaries": {"en": summary},
            "breakdown": {
                # Aggregates only: agency names (public bodies), months, matched terms. Never plates,
                # officers, case numbers, or individual timestamps.
                "by_agency": dict(counter.most_common(10)),
                "by_month": dict(sorted(months.get(etype, Counter()).items())),
                "terms": dict(keywords[etype].most_common(8)) if etype != "no_justification" else
                         {"no case number": no_case, "vague reason": vague},
                "by_location": ({k: v for k, v in places.get(etype, Counter()).most_common() if v >= K_MIN}
                                | ({"Other locations (fewer than 5 each)": sum(v for v in places[etype].values() if v < K_MIN)}
                                   if any(v < K_MIN for v in places.get(etype, Counter()).values()) else {}))
                               if has_loc else {},
                "networks_searched_median": (sorted(nets[etype])[len(nets[etype]) // 2] if nets.get(etype) else None),
            }})
    return findings


# ------------------------------------------------------------------ main

def finding_id(f: dict) -> str:
    key = f"{f.get('body', '')}|{f['source_file']}|{f['event_type']}|{norm(f.get('evidence_quote', ''))[:120]}"
    return hashlib.sha1(key.encode()).hexdigest()[:10]


def translate_all(findings: list[dict], langs: list[str], llm: LLM, glossary: dict | None = None) -> None:
    for f in findings:
        en = f["summaries"].get("en", "")
        for lang in langs:
            if lang == "en" or f["summaries"].get(lang) or not en:
                continue
            try:
                f["summaries"][lang] = llm.json_chat(translate_system(lang, glossary), f"TEXT: {en}",
                                                     TRANSLATE_SCHEMA)["text"].strip()
            except Exception as e:
                print(f"    ! translation to {lang} failed for {f['id']}: {e}", file=sys.stderr)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--records", type=Path, help="default: data/<city>/records")
    add_city_arg(ap)
    ap.add_argument("--backend", choices=["ollama", "llamacpp", "mock"])
    ap.add_argument("--model")
    ap.add_argument("--max-pages", type=int, help="only read the first N pages of each PDF")
    ap.add_argument("--retranslate", action="store_true", help="redo translations for all findings")
    ap.add_argument("--sample", action="store_true", help="mark results as SAMPLE data (test fixtures)")
    args = ap.parse_args()

    cfg, P = load_city(args)
    records = args.records or P.records
    body_ids = [b["id"] for b in cfg.get("bodies", [])]
    lms = read_json(P.landmarks, {"landmarks": []})["landmarks"]
    llm_cfg = dict(cfg["llm"], **({"model": args.model} if args.model else {}))
    llm = LLM(llm_cfg, backend=args.backend)
    llm.check()
    print(f"Auditing {records} for {cfg['city']['display_name']} with {llm.label} (runs on this machine only)")

    files = sorted(p for p in records.rglob("*") if p.suffix.lower() in (".pdf", ".txt", ".csv"))
    if not files:
        sys.exit(f"No .pdf/.txt/.csv files in {records}")

    new = []
    for path in files:
        body = path.parent.name if path.parent.name in body_ids else (body_ids[0] if body_ids else "")
        if path.parent != records and path.parent.name not in body_ids:
            print(f"  ! folder '{path.parent.name}' is not a body in cities/{P.id}.json; filing under '{body}'")
        found = audit_log(path, cfg["city"]["state"], lms) if path.suffix.lower() == ".csv" \
            else audit_document(path, llm, args.max_pages)
        for f in found:
            f["body"] = body
        new += found

    # merge with existing results so human review decisions survive re-runs
    existing = {f["id"]: f for f in (read_json(P.findings, {"findings": []})["findings"])}
    merged, seen = [], set()
    for f in new:
        f["id"] = finding_id(f)
        if f["id"] in seen:
            continue
        seen.add(f["id"])
        old = existing.get(f["id"])
        if old:
            f["status"] = old.get("status", "pending")
            f["reviewer_note"] = old.get("reviewer_note", "")
            old_sum = old.get("summaries", {})
            if old.get("edited"):  # never overwrite a reviewer's wording
                f["summaries"], f["edited"] = old_sum, True
                f["edited_langs"] = old.get("edited_langs", [])
            elif old_sum.get("en") == f["summaries"]["en"]:
                f["summaries"] = old_sum  # reuse existing translations
        else:
            f["status"] = "pending"
        merged.append(f)

    if args.retranslate:
        for f in merged:
            if not f.get("edited"):
                f["summaries"] = {"en": f["summaries"]["en"]}
    print(f"Translating summaries → {', '.join(l for l in cfg['languages'] if l != 'en') or '(none)'}")
    translate_all(merged, cfg["languages"], llm, cfg.get("glossary"))

    write_json(P.findings, {"generated_at": datetime.now().isoformat(timespec="seconds"),
                               "model": llm.label, "sample": args.sample, "findings": merged})
    flagged = sum(f["quote_check"] in ("not_found", "missing") for f in merged)
    print(f"✓ {len(merged)} findings → data/{P.id}/findings.json "
          f"({flagged} with quotes that didn't match the source — check these first)")
    print(f"Next: python scripts/review.py --city {P.id}   (nothing is published until you approve it)")


if __name__ == "__main__":
    main()
