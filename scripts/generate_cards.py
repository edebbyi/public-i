#!/usr/bin/env python3
"""Render shareable 1080x1350 receipt cards (WhatsApp/Signal/Instagram) and a
printable City Hall handout from site/public_feed.json.

    python scripts/generate_cards.py --city detroit
"""
from __future__ import annotations

import argparse
from datetime import date
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from common import draw_eye, ACTION_LABELS, ASK_LABELS, EVENT_LABELS, FONTS, RISK_LABELS, RTL_LANGS, SITE, add_city_arg, load_city, read_json

W, H = 1080, 1350
M = 72  # outer margin
INK = "#C3D6FB"      # card ground: Unwatched periwinkle (name kept from the old palette)
PAPER = "#0A1A36"    # main text: deep navy
SIGNAL = "#0A1A36"   # accent: navy
NAVY = "#0A1A36"
PLATE = "#F5F4EF"
RIM = "#1E3A9E"
ALARM = "#B3261E"
MUTED = "#33415C"
RISK_COLOR = {"high": ALARM, "medium": SIGNAL, "low": "#DCE6FC"}

REG = str(FONTS / "DejaVuSans.ttf")
BOLD = str(FONTS / "DejaVuSans-Bold.ttf")

S = {  # card strings
    "en": {"unj": "with no case number or a vague reason", "lead_imm": "searches of {city}'s cameras mentioned immigration enforcement", "lead_fed": "searches of {city}'s cameras came from federal agencies", "by": "Including", "cams_short": "cameras mapped",
           "alert": "VOTE ALERT", "in_days": "Vote in {n} days", "in_1": "Vote TOMORROW", "in_0": "Vote TODAY",
           "show_up": "Fill the room or call before the vote. Public comment works.",
           "cams": "license plate cameras mapped in and around {city}",
           "imm": "immigration-related searches", "fed": "federal agency searches",
           "oos": "out-of-state searches", "meeting": "Next council meeting",
           "no_meeting": "Check the city calendar", "act": "Make a 30-second call",
           "act_sub": "Ask the council to publish who can search our camera data and to block immigration and out-of-state access.",
           "foot": "No tracking. No sign-up. Camera pins: OpenStreetMap / DeFlock. Records reviewed by local volunteers.",
           "source": "Source", "page": "page", "amount": "Amount", "sample": "SAMPLE DATA — NOT REAL",
           "scan": "Scan for your neighborhood", "handout_title": "License plate cameras in {city}",
           "near": "Cameras near community places", "findings": "What public records show",
           "ask": "What we are asking for", "within": "within {r} m"},
    "es": {"unj": "sin número de caso o con motivo vago", "lead_imm": "búsquedas en las cámaras de {city} mencionaron control migratorio", "lead_fed": "búsquedas en las cámaras de {city} vinieron de agencias federales", "by": "Incluye", "cams_short": "cámaras mapeadas",
           "alert": "ALERTA DE VOTACIÓN", "in_days": "Votación en {n} días", "in_1": "Votación MAÑANA", "in_0": "Votación HOY",
           "show_up": "Llene la sala o llame antes de la votación. El comentario público funciona.",
           "cams": "cámaras lectoras de placas mapeadas en {city} y sus alrededores",
           "imm": "búsquedas relacionadas con inmigración", "fed": "búsquedas de agencias federales",
           "oos": "búsquedas desde otros estados", "meeting": "Próxima reunión del concejo",
           "no_meeting": "Consulte el calendario municipal", "act": "Haga una llamada de 30 segundos",
           "act_sub": "Pida al concejo que publique quién puede buscar en los datos de nuestras cámaras y que bloquee el acceso de inmigración y de otros estados.",
           "foot": "Sin rastreo. Sin registro. Cámaras: OpenStreetMap / DeFlock. Documentos revisados por voluntarios locales.",
           "source": "Fuente", "page": "página", "amount": "Monto", "sample": "DATOS DE PRUEBA — NO SON REALES",
           "scan": "Escanee para ver su vecindario", "handout_title": "Cámaras lectoras de placas en {city}",
           "near": "Cámaras cerca de lugares comunitarios", "findings": "Lo que muestran los registros públicos",
           "ask": "Lo que pedimos", "within": "a menos de {r} m"},
    "ht": {"unj": "san nimewo dosye oswa ak rezon ki pa klè", "lead_imm": "rechèch nan kamera {city} yo te mansyone kontwòl imigrasyon", "lead_fed": "rechèch nan kamera {city} yo te soti nan ajans federal", "by": "Pami yo", "cams_short": "kamera sou kat la",
           "alert": "ALÈT VÒT", "in_days": "Vòt nan {n} jou", "in_1": "Vòt DEMEN", "in_0": "Vòt JODI A",
           "show_up": "Ranpli sal la oswa rele anvan vòt la. Kòmantè piblik fè diferans.",
           "cams": "kamera ki li plak machin yo make sou kat la nan {city} ak alantou",
           "imm": "rechèch ki gen rapò ak imigrasyon", "fed": "rechèch ajans federal",
           "oos": "rechèch ki soti lòt eta", "meeting": "Pwochen reyinyon konsèy la",
           "no_meeting": "Gade kalandriye vil la", "act": "Fè yon apèl 30 segonn",
           "act_sub": "Mande konsèy la pibliye kiyès ki ka fouye done kamera nou yo epi bloke aksè imigrasyon ak lòt eta.",
           "foot": "Pa gen swivi. Pa gen enskripsyon. Kamera: OpenStreetMap / DeFlock. Volontè lokal revize dokiman yo.",
           "source": "Sous", "page": "paj", "amount": "Montan", "sample": "DONE EGZANP — SE PA VRE",
           "scan": "Eskane pou katye w", "handout_title": "Kamera plak machin nan {city}",
           "near": "Kamera toupre kote kominote a", "findings": "Sa dokiman piblik yo montre",
           "ask": "Sa n ap mande", "within": "nan {r} m"},
    "ar": {"unj": "بلا رقم قضية أو بسبب مبهم", "lead_imm": "عملية بحث في كاميرات {city} ذكرت إنفاذ قوانين الهجرة", "lead_fed": "عملية بحث في كاميرات {city} أجرتها جهات فيدرالية", "by": "منها", "cams_short": "كاميرا على الخريطة",
           "alert": "تنبيه تصويت", "in_days": "التصويت بعد {n} أيام", "in_1": "التصويت غداً", "in_0": "التصويت اليوم",
           "show_up": "املأ القاعة أو اتصل قبل التصويت. التعليق العام له تأثير.",
           "cams": "كاميرا لقراءة لوحات السيارات في {city} وما حولها",
           "imm": "عمليات بحث متعلقة بالهجرة", "fed": "عمليات بحث لجهات فيدرالية",
           "oos": "عمليات بحث من خارج الولاية", "meeting": "اجتماع المجلس القادم",
           "no_meeting": "راجع تقويم المدينة", "act": "اتصل لمدة 30 ثانية",
           "act_sub": "اطلب من المجلس نشر من يستطيع البحث في بيانات كاميراتنا ومنع وصول سلطات الهجرة والجهات من خارج الولاية.",
           "foot": "بدون تتبع. بدون تسجيل. مواقع الكاميرات: OpenStreetMap / DeFlock. راجع السجلات متطوعون محليون.",
           "source": "المصدر", "page": "صفحة", "amount": "المبلغ", "sample": "بيانات تجريبية — ليست حقيقية",
           "scan": "امسح الرمز لحيّك", "handout_title": "كاميرات لوحات السيارات في {city}",
           "near": "كاميرات قرب الأماكن العامة", "findings": "ما تُظهره السجلات العامة",
           "ask": "ما نطالب به", "within": "ضمن {r} م"},
}


MONTHS = {
    "en": "January February March April May June July August September October November December".split(),
    "es": "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(),
    "ht": "janvye fevriye mas avril me jen jiyè out septanm oktòb novanm desanm".split(),
    "ar": "يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر".split(),
}


def local_date(iso: str, lang: str) -> str:
    d = date.fromisoformat(iso)
    m = MONTHS[lang][d.month - 1]
    if lang == "en":
        return f"{m} {d.day}, {d.year}"
    if lang == "es":
        return f"{d.day} de {m} de {d.year}"
    return f"{d.day} {m} {d.year}"


def font(size, bold=False):
    return ImageFont.truetype(BOLD if bold else REG, size)


class Pen:
    """Text helper that wraps lines and handles right-to-left languages."""

    def __init__(self, img, lang, left=M, right=W - M):
        self.d = ImageDraw.Draw(img)
        self.lang, self.rtl = lang, lang in RTL_LANGS
        self.left, self.right = left, right
        self.kw = {"direction": "rtl", "language": lang} if self.rtl else {}

    def width(self, text, f):
        return self.d.textlength(text, font=f, **self.kw)

    def wrap(self, text, f, max_w):
        lines, cur = [], ""
        for word in text.split():
            trial = f"{cur} {word}".strip()
            if self.width(trial, f) <= max_w or not cur:
                cur = trial
            else:
                lines.append(cur)
                cur = word
        return lines + ([cur] if cur else [])

    def text(self, y, text, f, fill, max_w=None, gap=1.25, x=None, align=None):
        max_w = max_w or (self.right - self.left)
        lines = self.wrap(text, f, max_w)
        size = f.size
        for line in lines:
            if (align or ("right" if self.rtl else "left")) == "right":
                self.d.text((x if x is not None else self.right, y), line, font=f, fill=fill, anchor="ra", **self.kw)
            else:
                self.d.text((x if x is not None else self.left, y), line, font=f, fill=fill, anchor="la", **self.kw)
            y += int(size * gap)
        return y

    def fit(self, text, max_w, max_h, start, bold=False, minimum=28, gap=1.25):
        size = start
        while size > minimum:
            f = font(size, bold)
            if len(self.wrap(text, f, max_w)) * size * gap <= max_h:
                return f
            size -= 2
        return font(minimum, bold)


def qr_image(url, size):
    try:
        import qrcode
    except ImportError:
        return None
    q = qrcode.QRCode(border=1, box_size=10)
    q.add_data(url)
    q.make(fit=True)
    return q.make_image(fill_color=NAVY, back_color="white").convert("RGB").resize((size, size), Image.NEAREST)


def brand(pen, text, color, y=48):
    """Closed-eye mark + wordmark line at the top of a card, on the reading-start side."""
    f = font(30, True)
    tw = pen.d.textlength(text, font=f)
    if pen.rtl:
        draw_eye(pen.d, pen.right - tw - 62, y - 8, 50, color)
        pen.d.text((pen.right, y), text, font=f, fill=color, anchor="ra")
    else:
        draw_eye(pen.d, pen.left, y - 8, 50, color)
        pen.d.text((pen.left + 62, y), text, font=f, fill=color, anchor="la")


def header(img, pen, feed, lang):
    d = pen.d
    city = feed["city"]["display_name"].upper()
    d.rectangle([0, 0, W, 10], fill=RIM)
    brand(pen, f"PUBLICEYE · {city}", SIGNAL)
    stamp = date.fromisoformat(feed["generated_at"][:10])
    d.text((W - M if not pen.rtl else M, 50), stamp.isoformat(), font=font(26), fill=MUTED,
           anchor="ra" if not pen.rtl else "la")
    if feed.get("sample"):
        d.rectangle([0, 100, W, 150], fill=ALARM)
        d.text((W // 2, 125), S[lang]["sample"], font=font(28, True), fill="white", anchor="mm", **pen.kw)
        return 190
    return 130


def footer(img, pen, feed, lang):
    s = S[lang]
    y_top = H - 170
    pen.d.line([M, y_top, W - M, y_top], fill="#9DB4E8", width=2)
    text_w = W - 2 * M
    url = feed.get("site_url")
    qr = qr_image(url, 120) if url else None
    if qr:
        text_w -= 150
        img.paste(qr, (M if pen.rtl else W - M - 120, y_top + 24))
    left = M + (150 if (qr and pen.rtl) else 0)
    sub = Pen(img, lang, left=left, right=left + text_w)
    sub.text(y_top + 26, s["foot"], font(24), MUTED, gap=1.35)


def summary_card(feed, lang, out: Path):
    s = S[lang]
    img = Image.new("RGB", (W, H), INK)
    pen = Pen(img, lang)
    y = header(img, pen, feed, lang)
    t = feed["totals"]
    city = feed["city"]["name"]

    lead = feed.get("lead") or {"kind": "cameras", "count": t["cameras"]}
    y += 6
    if lead["kind"] == "cameras":
        pen.text(y, str(t["cameras"]), font(260, True), SIGNAL, gap=1.0)
        y += 280
        y = pen.text(y, s["cams"].format(city=city), font(42, True), PAPER, gap=1.2) + 40
        stats = [(t["immigration_searches"], s["imm"]), (t["federal_searches"], s["fed"]),
                 (t["out_of_state_searches"], s["oos"])]
    else:
        pen.text(y, str(lead["count"]), font(240, True), ALARM, gap=1.0)
        y += 255
        label = s["lead_imm" if lead["kind"] == "immigration_search" else "lead_fed"].format(city=city)
        y = pen.text(y, label, pen.fit(label, W - 2 * M, 110, 44, bold=True, minimum=32), PAPER, gap=1.2) + 6
        sub = " · ".join(x for x in (lead.get("date_range", ""),
                                     (s["by"] + ": " + ", ".join(lead.get("agencies", []))) if lead.get("agencies") else "") if x)
        if sub:
            y = pen.text(y, sub, pen.fit(sub, W - 2 * M, 72, 28, minimum=22), MUTED, gap=1.3)
        y += 24
        stats = ([(t["federal_searches"], s["fed"])] if lead["kind"] == "immigration_search" else []) + \
                [(t["out_of_state_searches"], s["oos"]), (t.get("unjustified_searches", 0), s["unj"]),
                 (t["cameras"], s["cams_short"])]
        stats = stats[:3]
    col_w = (W - 2 * M - 40) // 3
    for i, (n, label) in enumerate(stats):
        idx = (2 - i) if pen.rtl else i
        x0 = M + idx * (col_w + 20)
        pen.d.rounded_rectangle([x0, y, x0 + col_w, y + 200], radius=28, fill=PLATE)
        color = ALARM if n and label not in (s.get("cams_short"),) else PAPER
        pen.d.text((x0 + col_w // 2, y + 70), str(n), font=font(84, True), fill=color, anchor="mm")
        cell = Pen(img, lang, left=x0 + 18, right=x0 + col_w - 18)
        f = cell.fit(label, col_w - 36, 76, 26, minimum=18, gap=1.2)
        cell.text(y + 122, label, f, PAPER, gap=1.2)
    y += 240

    mt = feed.get("next_meeting")
    pen.text(y, s["meeting"], font(28), MUTED)
    y = pen.text(y + 40, local_date(mt, lang) if mt else s["no_meeting"], font(44, True), PAPER) + 30

    pen.d.rounded_rectangle([M, y, M + 120, y + 8], radius=4, fill=SIGNAL)
    y = pen.text(y + 26, s["act"], font(40, True), SIGNAL)
    remaining = H - 190 - y
    pen.text(y + 6, s["act_sub"], pen.fit(s["act_sub"], W - 2 * M, remaining, 32, minimum=22), PAPER)
    footer(img, pen, feed, lang)
    out.parent.mkdir(parents=True, exist_ok=True)
    img.save(out, optimize=True)


def finding_card(feed, f, lang, out: Path):
    s = S[lang]
    img = Image.new("RGB", (W, H), INK)
    pen = Pen(img, lang)
    y = header(img, pen, feed, lang) + 10

    # label pill
    label = EVENT_LABELS[f["event_type"]][lang]
    risk = RISK_LABELS[f["risk_level"]][lang]
    pill = f"{label}  ·  {risk}"
    pf = font(32, True)
    pw = pen.width(pill, pf) + 48
    x0 = W - M - pw if pen.rtl else M
    pen.d.rounded_rectangle([x0, y, x0 + pw, y + 64], radius=32, fill=RISK_COLOR[f["risk_level"]])
    pen.d.text((x0 + pw / 2, y + 32), pill, font=pf, fill=NAVY if f["risk_level"] == "low" else PLATE, anchor="mm", **pen.kw)
    y += 110

    if f.get("count"):
        pen.text(y, str(f["count"]), font(200, True), RISK_COLOR[f["risk_level"]], gap=1.0)
        y += 220

    summary = f["summaries"].get(lang) or f["summaries"]["en"]
    meta_h = 220
    box_h = H - 190 - meta_h - y
    sf = pen.fit(summary, W - 2 * M, box_h, 60, bold=True, minimum=30, gap=1.3)
    pen.text(y, summary, sf, PAPER, gap=1.3)

    my = H - 190 - meta_h + 20
    meta = []
    if f.get("meeting_date"):
        meta.append(f"{s['meeting']}: {f['meeting_date']}")
    if f.get("amount_usd"):
        try:
            meta.append(f"{s['amount']}: ${int(float(f['amount_usd'])):,}")
        except ValueError:
            pass
    src = f"{s['source']}: {f['source_file']}" + (f", {s['page']} {f['page']}" if f.get("page") else "")
    if f.get("date_range"):
        src += f" ({f['date_range']})"
    meta.append(src)
    for line in meta:
        my = pen.text(my, line, font(28), MUTED, gap=1.4)
    footer(img, pen, feed, lang)
    out.parent.mkdir(parents=True, exist_ok=True)
    img.save(out, optimize=True)


def alert_card(feed, a, lang, out: Path):
    s = S[lang]
    img = Image.new("RGB", (W, H), SIGNAL)
    pen = Pen(img, lang)
    d = pen.d
    d.rectangle([0, 0, W, 10], fill=INK)
    brand(pen, f"PUBLICEYE · {feed['city']['display_name'].upper()}", INK)
    y = 130
    if feed.get("sample"):
        d.rectangle([0, 100, W, 150], fill=ALARM)
        d.text((W // 2, 125), s["sample"], font=font(28, True), fill="white", anchor="mm", **pen.kw)
        y = 190
    action = ACTION_LABELS.get(a.get("action", "other"), ACTION_LABELS["other"])[lang]
    y = pen.text(y, s["alert"], font(30, True), INK, gap=1.1) + 4
    y = pen.text(y, action.upper(), pen.fit(action.upper(), W - 2 * M, 150, 68, bold=True, minimum=44, gap=1.1),
                 INK, gap=1.1) + 14
    n = a["days_until"]
    when = s["in_0"] if n == 0 else s["in_1"] if n == 1 else s["in_days"].format(n=n)
    d.rounded_rectangle([M, y, W - M, y + 210], radius=28, fill=INK)
    inner = Pen(img, lang, left=M + 36, right=W - M - 36)
    inner.text(y + 26, when, font(52, True), SIGNAL)
    body = (feed.get("bodies", {}).get(a.get("body")) or {})
    sub = local_date(a["date"], lang) + (f" · {body.get(lang) or body.get('en')}" if body else "")
    inner.text(y + 110, sub, font(32, True), PAPER)
    y += 240
    ask = ASK_LABELS.get(a.get("ask", "oppose"), ASK_LABELS["oppose"])[lang]
    summary = a["summaries"].get(lang) or a["summaries"]["en"]
    box_h = H - 330 - y - 90
    y = pen.text(y, summary, pen.fit(summary, W - 2 * M, box_h, 46, bold=False, minimum=28, gap=1.3), INK, gap=1.3)
    pen.text(H - 300 - 80, "→ " + ask if not pen.rtl else ask + " ←", font(46, True), INK)
    d.rectangle([0, H - 300, W, H], fill=INK)
    foot = Pen(img, lang)
    foot.text(H - 270, s["show_up"], foot.fit(s["show_up"], W - 2 * M, 110, 40, bold=True, minimum=26), SIGNAL)
    url = feed.get("site_url")
    qr = qr_image(url, 110) if url else None
    if qr:
        img.paste(qr, (M if pen.rtl else W - M - 110, H - 140))
    Pen(img, lang, left=M + (140 if qr and pen.rtl else 0), right=W - M - (140 if qr and not pen.rtl else 0)) \
        .text(H - 125, s["foot"], font(22), MUTED, gap=1.35)
    out.parent.mkdir(parents=True, exist_ok=True)
    img.save(out, optimize=True)


def handout(feed, out: Path):
    """US Letter at 150 dpi, one page per language, combined into one PDF."""
    PW, PH, PM = 1275, 1650, 90
    pages = []
    for lang in feed["languages"]:
        s = S[lang]
        img = Image.new("RGB", (PW, PH), "white")
        pen = Pen(img, lang, left=PM, right=PW - PM)
        city = feed["city"]["display_name"]
        y = 70
        if feed.get("sample"):
            pen.d.rectangle([0, 0, PW, 50], fill=ALARM)
            pen.d.text((PW // 2, 25), s["sample"], font=font(26, True), fill="white", anchor="mm", **pen.kw)
        pen.d.rectangle([0, PH - 24, PW, PH], fill=NAVY)
        y = pen.text(y, s["handout_title"].format(city=city), font(52, True), NAVY) + 4
        pen.d.rectangle([PM, y, PM + 220, y + 8], fill=SIGNAL)
        y += 24
        draw_eye(pen.d, PW - PM - 60 if pen.rtl else PM, y - 2, 44, NAVY)
        if pen.rtl:
            pen.d.text((PW - PM - 70, y + 4), f"PublicEye · {feed['generated_at'][:10]}", font=font(24), fill="#555", anchor="ra")
        else:
            pen.d.text((PM + 56, y + 4), f"PublicEye · {feed['generated_at'][:10]}", font=font(24), fill="#555", anchor="la")
        y += 60
        t = feed["totals"]
        rows = [(t["cameras"], s["cams"].format(city=feed["city"]["name"])),
                (t["immigration_searches"], s["imm"]), (t["federal_searches"], s["fed"]),
                (t["out_of_state_searches"], s["oos"])]
        for n, label in rows:
            nf = font(44, True)
            if pen.rtl:
                pen.d.text((PW - PM, y), str(n), font=nf, fill=NAVY, anchor="ra")
                pen.text(y + 8, label, font(30), NAVY, x=PW - PM - 130, max_w=PW - 2 * PM - 130)
            else:
                pen.d.text((PM, y), str(n), font=nf, fill=NAVY, anchor="la")
                Pen(img, lang, left=PM + 130, right=PW - PM).text(y + 8, label, font(30), NAVY)
            y += 70
        y += 20
        y = pen.text(y, s["near"], font(34, True), NAVY) + 8
        for lm in feed["landmarks"]:
            line = f"{lm['label'].get(lang, lm['label']['en'])}: {lm['camera_count']} ({s['within'].format(r=lm['radius_m'])})"
            y = pen.text(y, "• " + line if not pen.rtl else line + " •", font(28), NAVY, gap=1.4)
        y += 24
        y = pen.text(y, s["findings"], font(34, True), NAVY) + 8
        for f in feed["findings"][:6]:
            txt = f["summaries"].get(lang) or f["summaries"]["en"]
            src = f"[{f['source_file']}" + (f" p.{f['page']}" if f.get("page") else "") + "]"
            y = pen.text(y, f"• {txt} {src}" if not pen.rtl else f"{txt} {src} •", font(26), NAVY, gap=1.35) + 6
            if y > PH - 420:
                break
        y = max(y + 20, PH - 400)
        pen.d.line([PM, y, PW - PM, y], fill=NAVY, width=3)
        y = pen.text(y + 20, s["ask"], font(34, True), NAVY) + 6
        pen.text(y, feed["call_script"][lang], font(26), NAVY, gap=1.35)
        pen.text(PH - 70, s["foot"], font(20), "#555")
        pages.append(img)
    out.parent.mkdir(parents=True, exist_ok=True)
    pages[0].save(out, save_all=True, append_images=pages[1:], resolution=150)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    add_city_arg(ap)
    args = ap.parse_args()
    _, P = load_city(args)
    feed = read_json(P.feed)
    if not feed:
        raise SystemExit(f"{P.site_rel}/public_feed.json missing. Run scripts/build_feed.py --city {P.id} first.")
    n = 0
    for lang in feed["languages"]:
        summary_card(feed, lang, SITE / feed["cards"]["summary"][lang])
        n += 1
        for f in feed["findings"]:
            finding_card(feed, f, lang, SITE / f["cards"][lang])
            n += 1
        for a in feed.get("alerts", []):
            alert_card(feed, a, lang, SITE / a["cards"][lang])
            n += 1
    handout(feed, SITE / feed["cards"]["handout"])
    print(f"✓ {n} cards + handout.pdf → site/{P.site_rel}/cards/")


if __name__ == "__main__":
    main()
