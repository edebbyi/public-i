#!/usr/bin/env python3
"""Early-warning system: turn upcoming surveillance votes into ready-to-send
messages for organizer chats, plus a subscribable feed.

Nothing is sent automatically (sending would need accounts and a server).
The script prints copy-paste messages for Signal / WhatsApp, saves them as text
files, and writes site/data/<city>/alerts.xml, a plain Atom feed organizers can
follow in any feed reader without an account.

    python scripts/alerts.py --city detroit               # show messages
    python scripts/alerts.py --city detroit --mark-sent   # also log them as sent in outcomes.csv
"""
from __future__ import annotations

import argparse
from datetime import date, datetime, timezone
from xml.sax.saxutils import escape

from common import ACTION_LABELS, ASK_LABELS, add_city_arg, load_city, read_json
from generate_cards import local_date
from outcomes import ensure_rows

T = {
    "en": {"head": "🚨 VOTE ALERT", "in": "in {n} days", "1": "TOMORROW", "0": "TODAY",
           "act": "Come to public comment or call before the vote. 30-second script:", "more": "Details"},
    "es": {"head": "🚨 ALERTA DE VOTACIÓN", "in": "en {n} días", "1": "MAÑANA", "0": "HOY",
           "act": "Venga al comentario público o llame antes de la votación. Guion de 30 segundos:", "more": "Detalles"},
    "ht": {"head": "🚨 ALÈT VÒT", "in": "nan {n} jou", "1": "DEMEN", "0": "JODI A",
           "act": "Vin nan kòmantè piblik la oswa rele anvan vòt la. Tèks 30 segonn:", "more": "Detay"},
    "ar": {"head": "🚨 تنبيه تصويت", "in": "بعد {n} أيام", "1": "غداً", "0": "اليوم",
           "act": "احضر التعليق العام أو اتصل قبل التصويت. نص مدته 30 ثانية:", "more": "التفاصيل"},
}


def message(feed, a, lang) -> str:
    t = T[lang]
    n = a["days_until"]
    when = t["0"] if n == 0 else t["1"] if n == 1 else t["in"].format(n=n)
    body = feed.get("bodies", {}).get(a.get("body"), {})
    body_name = body.get(lang) or body.get("en") or ""
    summary = a["summaries"].get(lang) or a["summaries"]["en"]
    action = ACTION_LABELS.get(a.get("action", "other"), ACTION_LABELS["other"])[lang]
    ask = ASK_LABELS.get(a.get("ask", "oppose"), ASK_LABELS["oppose"])[lang]
    script = (feed.get("call_script_support", {}).get(lang) if a.get("ask") == "support" else None) \
        or feed["call_script"][lang]
    lines = [f"{t['head']}: {action.upper()} · {feed['city']['display_name']}",
             f"{body_name} — {local_date(a['date'], lang)} ({when})".strip(" —"),
             "", summary, "", f"👉 {ask}", "", t["act"], script]
    if feed.get("site_url"):
        lines += ["", f"{t['more']}: {feed['site_url'].rstrip('/')}/city.html#{feed['city_id']}/{lang}"]
    if feed.get("sample"):
        lines.insert(0, "[SAMPLE DATA — DO NOT SEND]")
    return "\n".join(lines)


def atom(feed, alerts) -> str:
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    city = feed["city"]["display_name"]
    entries = []
    for a in alerts:
        content = "\n\n".join(message(feed, a, lang) for lang in feed["languages"])
        entries.append(f"""  <entry>
    <id>urn:publiceye:{feed['city_id']}:{a['finding_id']}</id>
    <title>{escape(f"{ACTION_LABELS.get(a.get('action', 'other'), ACTION_LABELS['other'])['en']} · vote {a['date']}: " + a['summaries']['en'][:80])}</title>
    <updated>{now}</updated>
    <content type="text">{escape(content)}</content>
  </entry>""")
    return f"""<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>urn:publiceye:{feed['city_id']}:alerts</id>
  <title>{escape(f"PublicEye vote alerts · {city}")}</title>
  <updated>{now}</updated>
{chr(10).join(entries)}
</feed>
"""


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    add_city_arg(ap)
    ap.add_argument("--mark-sent", action="store_true", help="record today as the alert-sent date in outcomes.csv")
    args = ap.parse_args()
    _, P = load_city(args)
    feed = read_json(P.feed)
    if not feed:
        raise SystemExit(f"Run scripts/build_feed.py --city {P.id} first.")
    alerts = feed.get("alerts", [])

    P.alerts_feed.parent.mkdir(parents=True, exist_ok=True)
    P.alerts_feed.write_text(atom(feed, alerts), encoding="utf-8")
    out_dir = P.data / "alerts"
    out_dir.mkdir(parents=True, exist_ok=True)

    if not alerts:
        print(f"No surveillance votes in the next alert window for {feed['city']['display_name']}.")
    for a in alerts:
        for lang in feed["languages"]:
            msg = message(feed, a, lang)
            (out_dir / f"{a['date']}_{a['finding_id']}.{lang}.txt").write_text(msg, encoding="utf-8")
            print("─" * 60 + f"\n{msg}\n")
        print(f"Cards to attach: " + ", ".join(f"site/{a['cards'][lang]}" for lang in feed["languages"]))
    ensure_rows(P, mark_sent={a["finding_id"] for a in alerts} if args.mark_sent else None)
    print(f"✓ {len(alerts)} alert(s). Messages in data/{P.id}/alerts/, feed at site/{P.site_rel}/alerts.xml")


if __name__ == "__main__":
    main()
