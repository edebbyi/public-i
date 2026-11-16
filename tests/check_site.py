#!/usr/bin/env python3
"""Load the built site in headless Chrome at phone size and fail if it makes ANY
request to another origin, logs a console error, or sets a cookie/storage.

    pip install playwright && playwright install chromium
    python tests/check_site.py [--shots DIR]
"""
import argparse, functools, http.server, json, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SITE = Path(__file__).resolve().parent.parent / "site"

def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(SITE))
    http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--shots", type=Path)
    ap.add_argument("--chrome", default=None, help="path to a Chrome binary (optional)")
    a = ap.parse_args()
    srv = serve(); origin = f"http://127.0.0.1:{srv.server_port}"
    problems = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=a.chrome) if a.chrome else p.chromium.launch()
        cities = json.load(open(SITE / "cities.json"))["cities"]
        for lang in ["en", "es", "ht", "ar"]:
            ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True)
            page = ctx.new_page(); reqs, errs = [], []
            page.on("request", lambda r: reqs.append(r.url))
            page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            page.goto(f"{origin}/index.html#{lang}", wait_until="networkidle")
            third = [u for u in reqs if not u.startswith(origin)]
            if third: problems.append(f"[landing/{lang}] third-party requests: {third}")
            if errs: problems.append(f"[landing/{lang}] console errors: {errs}")
            if page.locator(".city-card").count() != len(cities): problems.append(f"[landing/{lang}] city cards missing")
            if a.shots:
                a.shots.mkdir(parents=True, exist_ok=True)
                page.screenshot(path=str(a.shots / f"landing_{lang}.png"), full_page=True)
            print(f"[landing/{lang}] {len(reqs)} requests, all same-origin: {not third}")
            ctx.close()
        # old links: index.html#<city>/<lang> must land on the city page
        ctx = b.new_context(); page = ctx.new_page()
        page.goto(f"{origin}/index.html#{cities[0]['id']}/en", wait_until="networkidle")
        if "city.html" not in page.url: problems.append("old index.html#city link did not redirect")
        ctx.close()
        # Explicit assertion: Miami-Dade must include ht (Haitian Creole) in its languages
        miami = next((c for c in cities if c["id"] == "miami-dade"), None)
        if miami and "ht" not in miami.get("languages", []):
            problems.append("[miami-dade] Haitian Creole (ht) missing from city languages — check cities/miami-dade.json")
        for city, lang in [(c["id"], l) for c in cities for l in c["languages"]]:
            ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True)
            page = ctx.new_page()
            reqs, errs = [], []
            page.on("request", lambda r: reqs.append(r.url))
            page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            page.goto(f"{origin}/tip.html#{city}/{lang}", wait_until="networkidle")
            page.fill("#tip", "My name is Test Person, call 313-555-0100. I'm worried about the cameras.")
            if page.locator(".warning").count() < 1:
                problems.append(f"[{city}/{lang}] tip page privacy check did not warn")
            page.click("#copy")
            page.goto(f"{origin}/city.html#{city}/{lang}", wait_until="networkidle")
            if page.evaluate("document.documentElement.lang") != lang:
                problems.append(f"[{city}/{lang}] page did not switch to {lang}")
            third = [u for u in reqs if not u.startswith(origin) and not u.startswith("data:")]
            if third: problems.append(f"[{city}/{lang}] third-party requests: {third}")
            if errs: problems.append(f"[{city}/{lang}] console errors: {errs}")
            if ctx.cookies(): problems.append(f"[{city}/{lang}] cookies set: {ctx.cookies()}")
            store = page.evaluate("localStorage.length + sessionStorage.length")
            if store: problems.append(f"[{city}/{lang}] web storage used")
            print(f"[{city}/{lang}] {len(reqs)} requests, all same-origin: {not third}")
            if a.shots:
                page.goto(f"{origin}/tip.html#{city}/{lang}", wait_until="networkidle")
                page.screenshot(path=str(a.shots / f"tip_{city}_{lang}.png"), full_page=True)
                page.goto(f"{origin}/city.html#{city}/{lang}", wait_until="networkidle")
                a.shots.mkdir(parents=True, exist_ok=True)
                page.screenshot(path=str(a.shots / f"site_{city}_{lang}.png"), full_page=True)
            ctx.close()
        b.close()
    srv.shutdown()
    if problems:
        print("\n".join("✗ " + x for x in problems)); sys.exit(1)
    print("✓ zero third-party requests, no cookies, no storage, no console errors")

if __name__ == "__main__":
    main()
