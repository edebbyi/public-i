#!/usr/bin/env python3
"""Community voices: turn comments people shared from the tip page into an
anonymized, themed report for council testimony. Runs offline on the local model.

How comments arrive: people copy their words from tip.html and hand them to an
organizer, or send them to the chapter's Signal/WhatsApp/email. An organizer
pastes each one into data/<city>/tips/inbox/ (one .txt per comment, or several
in one file separated by a line containing only ---).

    python scripts/tips.py process --city detroit          # redact + theme + translate
    python scripts/tips.py process --city detroit --purge  # ...then delete the raw inbox files
    python scripts/tips.py review  --city detroit          # approve; choose which quotes may go public
    python scripts/tips.py report  --city detroit          # reports/<city>_community_voices.md

Privacy design:
  1. Rules strip phone numbers, emails, street addresses and plate-like strings
     BEFORE the model sees anything.
  2. The local model removes names, workplaces, family details and immigration
     status, then tags themes and translates to English.
  3. The rules run again on the model's output; anything left is flagged.
  4. Only the redacted text is stored. Raw comments can be deleted with --purge.
  5. A person approves every comment, and separately decides if a quote may
     appear on the public site. Nothing is public by default.
"""
from __future__ import annotations

import argparse
import hashlib
import re
from collections import Counter
from datetime import date

from common import ROOT, CityPaths, LANG_NAMES, add_city_arg, load_city, read_json, write_json
from llm import LLM

THEMES = ["privacy", "immigration_fear", "data_sharing", "chilling_effect", "distrust_police",
          "transparency", "cost", "safety_benefit", "other"]
THEME_LABELS = {
    "privacy": {"en": "Privacy", "es": "Privacidad", "ht": "Vi prive", "ar": "الخصوصية"},
    "immigration_fear": {"en": "Fear of immigration enforcement", "es": "Miedo a las autoridades migratorias",
                         "ht": "Pè kontwòl imigrasyon", "ar": "الخوف من سلطات الهجرة"},
    "data_sharing": {"en": "Data sharing", "es": "Datos compartidos", "ht": "Pataj done", "ar": "مشاركة البيانات"},
    "chilling_effect": {"en": "Changed daily life", "es": "Cambió la vida diaria", "ht": "Lavi chak jou chanje",
                        "ar": "تغيّر الحياة اليومية"},
    "distrust_police": {"en": "Trust in police", "es": "Confianza en la policía", "ht": "Konfyans nan lapolis",
                        "ar": "الثقة في الشرطة"},
    "transparency": {"en": "Transparency", "es": "Transparencia", "ht": "Transparans", "ar": "الشفافية"},
    "cost": {"en": "Cost", "es": "Costo", "ht": "Pri", "ar": "التكلفة"},
    "safety_benefit": {"en": "Sees safety benefits", "es": "Ve beneficios de seguridad", "ht": "Wè avantaj sekirite",
                       "ar": "يرى فوائد أمنية"},
    "other": {"en": "Other", "es": "Otro", "ht": "Lòt", "ar": "أخرى"},
}
STANCES = ["concerned", "supportive", "mixed", "question"]

SCHEMA = {"type": "object", "properties": {
    "redacted_text": {"type": "string"},
    "english_text": {"type": "string"},
    "language": {"type": "string", "enum": ["en", "es", "ht", "ar", "other"]},
    "themes": {"type": "array", "items": {"type": "string", "enum": THEMES}},
    "stance": {"type": "string", "enum": STANCES},
    "quote": {"type": "string"}},
    "required": ["redacted_text", "english_text", "language", "themes", "stance", "quote"]}

SYSTEM = """You help a neighborhood group share residents' comments about license plate cameras with
their city council, while protecting the people who wrote them.

1. redacted_text: the comment in its ORIGINAL language, with every identifying detail replaced by
   [removed]: people's names, nicknames, workplaces, schools, exact home locations, family members'
   details, vehicles, and ANY mention of anyone's immigration or legal status. Keep everything else,
   including the feeling and the meaning. Do not add words.
2. english_text: redacted_text translated into plain English (copy it if already English).
3. language: the original language code.
4. themes: 1-3 from the list that the comment actually expresses.
5. stance: concerned, supportive (of the cameras), mixed, or question.
6. quote: the single most powerful sentence or two from redacted_text, max 40 words, unchanged.
Never invent content. If the comment supports the cameras, say so honestly."""

RULES = [
    ("email", re.compile(r"[^\s@]+@[^\s@]+\.[^\s@]+")),
    ("phone", re.compile(r"(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}")),
    ("address", re.compile(r"\b\d{1,6}\s+(?:[NSEW]\.?\s+)?[A-Za-zÀ-ÿ]+(?:\s+[A-Za-zÀ-ÿ]+)?\s+(?:st|street|ave|avenue|rd|road|"
                           r"blvd|boulevard|dr|drive|ln|lane|ct|court|way|hwy|highway|pl|place|ter|terrace)\b\.?", re.I)),
    ("plate", re.compile(r"\b(?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{6,8}\b")),
    ("name_intro", re.compile(r"\b(?:my name is|me llamo|mi nombre es|non mwen se|m rele|اسمي)\s+\S+(?:\s+\S+)?", re.I)),
]
HEADER = re.compile(r"^\[(?:PublicEye comment|Comentario de PublicEye|Kòmantè PublicEye|تعليق PublicEye)[^\]]*\]\s*", re.M)


def scrub(text: str) -> tuple[str, list[str]]:
    hits = []
    for name, rx in RULES:
        if rx.search(text):
            hits.append(name)
            text = rx.sub("[removed]", text)
    return text, hits


def read_inbox(P: CityPaths):
    inbox = P.data / "tips" / "inbox"
    inbox.mkdir(parents=True, exist_ok=True)
    for path in sorted(inbox.glob("*.txt")):
        for chunk in re.split(r"^\s*---\s*$", path.read_text(encoding="utf-8", errors="replace"), flags=re.M):
            area = ""
            m = re.match(r"^\[[^\]]*·[^\]]*·\s*([^\]]+)\]", chunk.strip())
            if m:
                area = m.group(1).strip()
            body = HEADER.sub("", chunk).strip()
            if body:
                yield path, body, area


def process(cfg, P, args):
    llm = LLM(cfg["llm"], backend=args.backend)
    llm.check()
    store = read_json(P.data / "tips.json", {"tips": []})
    have = {t["id"] for t in store["tips"]}
    done_files, added = set(), 0
    for path, raw, area in read_inbox(P):
        tid = hashlib.sha256(raw.encode()).hexdigest()[:12]
        done_files.add(path)
        if tid in have:
            continue
        pre, pre_hits = scrub(raw)
        try:
            out = llm.json_chat(SYSTEM, f"COMMENT:\n{pre}", SCHEMA)
        except Exception as e:
            print(f"  ! model error on a comment in {path.name}: {e}")
            done_files.discard(path)
            continue
        red, post_hits = scrub(out.get("redacted_text", ""))
        eng, post_hits2 = scrub(out.get("english_text", ""))
        quote, post_hits3 = scrub(out.get("quote", ""))
        store["tips"].append({
            "id": tid, "received": date.today().isoformat(), "area": area,
            "language": out.get("language", "other"), "redacted_text": red, "english_text": eng,
            "quote": quote, "themes": [t for t in out.get("themes", []) if t in THEMES][:3] or ["other"],
            "stance": out.get("stance") if out.get("stance") in STANCES else "concerned",
            "rules_removed": sorted(set(pre_hits)),
            "needs_attention": sorted(set(post_hits + post_hits2 + post_hits3)),
            "status": "pending", "publish_quote": False})
        added += 1
    write_json(P.data / "tips.json", store)
    print(f"✓ {added} new comment(s) processed → data/{P.id}/tips.json (raw text not stored)")
    if args.purge:
        for f in done_files:
            f.unlink()
        print(f"✓ deleted {len(done_files)} raw inbox file(s)")
    else:
        print(f"  Tip: re-run with --purge to delete the raw comments in data/{P.id}/tips/inbox/")


def review(cfg, P, args):
    store = read_json(P.data / "tips.json", {"tips": []})
    todo = [t for t in store["tips"] if t["status"] == "pending"]
    if not todo:
        print("Nothing pending.")
        return
    print("Keys: [a]pprove for report  [p]approve AND allow quote on public site  [e]dit quote  [r]eject  [s]kip  [q]uit")
    for i, t in enumerate(todo, 1):
        while True:
            print("\n" + "=" * 72)
            print(f"[{i}/{len(todo)}] stance: {t['stance']}  themes: {', '.join(t['themes'])}  area: {t['area'] or '-'}")
            if t["needs_attention"]:
                print(f"  ⚠ still looks like it contains: {', '.join(t['needs_attention'])}. Edit before approving.")
            print(f"\nREDACTED ({LANG_NAMES.get(t['language'], t['language'])}):\n  {t['redacted_text']}")
            if t["language"] != "en":
                print(f"\nENGLISH:\n  {t['english_text']}")
            print(f"\nQUOTE: \"{t['quote']}\"")
            c = input("\n> ").strip().lower()[:1]
            if c in ("a", "p"):
                t["status"], t["publish_quote"] = "approved", c == "p"
                break
            if c == "e":
                t["quote"] = scrub(input("New quote: ").strip())[0]
                continue
            if c == "r":
                t["status"] = "rejected"
                break
            if c == "s":
                break
            if c == "q":
                write_json(P.data / "tips.json", store)
                return
        write_json(P.data / "tips.json", store)
    print("✓ saved")


def report(cfg, P, args):
    store = read_json(P.data / "tips.json", {"tips": []})
    ok = [t for t in store["tips"] if t["status"] == "approved"]
    stance = Counter(t["stance"] for t in ok)
    themes = Counter(th for t in ok for th in t["themes"])
    lines = [f"# Community voices on license plate cameras: {cfg['city']['display_name']}", "",
             f"{len(ok)} comments from residents, collected without names or tracking and reviewed by local "
             f"volunteers. Identifying details were removed before anyone else read them. Prepared {date.today():%B} {date.today().day}, {date.today().year}.", "",
             "## Where people stand", ""]
    lines += [f"- {n} {s}" for s, n in stance.most_common()]
    lines += ["", "## What people raised", ""]
    lines += [f"- {THEME_LABELS[th]['en']}: {n}" for th, n in themes.most_common()]
    lines += ["", "## In their words", ""]
    for t in ok:
        lines.append(f"> {t['quote']}")
        if t["language"] != "en":
            lines.append(f">\n> *({LANG_NAMES.get(t['language'], t['language'])}, translated: {t['english_text'][:300]})*")
        lines.append(f"> — resident{', ' + t['area'] if t['area'] else ''}")
        lines.append("")
    out = ROOT / "reports" / f"{P.id}_community_voices.md"
    out.parent.mkdir(exist_ok=True)
    out.write_text("\n".join(lines), encoding="utf-8")
    print("\n".join(lines))
    print(f"✓ wrote {out.relative_to(ROOT)}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("command", choices=["process", "review", "report"])
    add_city_arg(ap)
    ap.add_argument("--backend", choices=["ollama", "llamacpp", "mock"])
    ap.add_argument("--purge", action="store_true", help="delete raw inbox files after processing")
    args = ap.parse_args()
    cfg, P = load_city(args)
    {"process": process, "review": review, "report": report}[args.command](cfg, P, args)


if __name__ == "__main__":
    main()
