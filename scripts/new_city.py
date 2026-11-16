"""Scaffold a new city config and directory structure.

Usage:
  python scripts/new_city.py                     # interactive
  python scripts/new_city.py --city foo --state CA --languages en,es
  make new-city                                  # calls this script interactively
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

_HERE = Path(__file__).resolve().parent
_ROOT = _HERE.parent
sys.path.insert(0, str(_HERE))
from common import CITIES_DIR, DATA, LANG_NAMES, write_json

SUPPORTED_LANGS = list(LANG_NAMES.keys())  # en, es, ht, ar


def _slug(name: str) -> str:
    """Convert 'San José' → 'san-jose'."""
    s = name.lower().strip()
    s = re.sub(r"[^\w\s-]", "", s)
    s = re.sub(r"[\s_]+", "-", s)
    return s


def _prompt(label: str, default: str = "") -> str:
    suffix = f" [{default}]" if default else ""
    val = input(f"  {label}{suffix}: ").strip()
    return val if val else default


def _prompt_langs(default: str = "en,es") -> list[str]:
    supported = ", ".join(f"{k} ({v})" for k, v in LANG_NAMES.items())
    print(f"  Supported: {supported}")
    raw = _prompt("Languages (comma-separated, first = default)", default)
    langs = [l.strip() for l in raw.split(",") if l.strip()]
    for lang in langs:
        if lang not in LANG_NAMES:
            print(f"  WARNING: '{lang}' is not a supported language code — skipping")
    langs = [l for l in langs if l in LANG_NAMES]
    if "en" not in langs:
        langs.insert(0, "en")
    return langs


def _make_config(city_name: str, state: str, slug: str, langs: list[str]) -> dict:
    non_en = [l for l in langs if l != "en"]

    def _label(en: str) -> dict:
        return {lang: (en if lang == "en" else f"[{LANG_NAMES[lang]}] {en}") for lang in langs}

    glossary: dict[str, dict] = {}
    for lang in non_en:
        glossary[lang] = {}

    return {
        "city": {"name": city_name, "state": state, "display_name": f"{city_name}, {state}"},
        "_bodies_comment": "Public bodies whose agendas you audit. Put each body's PDFs in data/<city>/records/<body id>/. Files directly in records/ count as the first body.",
        "bodies": [
            {
                "id": "city-council",
                "label": _label(f"{city_name} City Council"),
            }
        ],
        "_bbox_comment": "[south, west, north, east]. Use https://boundingbox.klokantech.com to find your city's bounding box.",
        "bbox": [0.0, 0.0, 0.0, 0.0],
        "_languages_comment": "First language is the default. Supported UI/card languages: en, es, ht (Haitian Creole), ar (Arabic, right-to-left).",
        "languages": langs,
        "site_url": "",
        "llm": {
            "backend": "ollama",
            "base_url": "http://localhost:11434",
            "model": "qwen2.5:3b-instruct",
            "temperature": 0,
            "num_ctx": 8192,
            "timeout_s": 300,
        },
        "_landmarks_comment": "kind=point counts cameras within radius_m of the place; kind=corridor counts cameras within radius_m of the street line. 'osm' tells fetch_cameras.py how to find the geometry; 'fallback' [lat, lon] is used if OSM lookup fails. Verify every fallback before going live.",
        "landmarks": [
            {
                "id": "main-st",
                "kind": "corridor",
                "radius_m": 150,
                "osm": {"highway_name": "TODO: replace with the actual street name in OpenStreetMap"},
                "fallback": None,
                "label": _label("Main Street corridor"),
            },
            {
                "id": "city-hall",
                "kind": "point",
                "radius_m": 800,
                "osm": {"tag": ["amenity", "townhall"], "name_contains": city_name},
                "fallback": None,
                "label": _label("City Hall"),
            },
        ],
        "_call_targets_comment": "Public office numbers only. Leave phone empty until verified; the site hides the dial button for empty numbers.",
        "call_targets": [
            {
                "label": _label("City Council (public comment)"),
                "phone": "",
            }
        ],
        "call_script": {
            lang: (
                f"Hi, I live in {city_name}. I'm calling about license plate reader cameras. "
                "Please publish the full list of agencies that can search our camera data, "
                "prohibit any search connected to immigration enforcement in writing, "
                "require a case number for every search, and hold a public hearing before "
                "any new or renewed contract. Thank you."
                if lang == "en"
                else f"[TODO: translate to {LANG_NAMES[lang]}]"
            )
            for lang in langs
        },
        "call_script_support": {
            lang: (
                f"Hi, I live in {city_name}. I'm calling to support ending the license plate "
                "reader camera program. Please vote yes to remove the cameras and delete the "
                "data they've collected. Thank you."
                if lang == "en"
                else f"[TODO: translate to {LANG_NAMES[lang]}]"
            )
            for lang in langs
        },
        "external_map_url": "https://deflock.me/map",
        "alert_window_days": 21,
        "_partners_comment": "Groups running this pilot, shown in the site footer. Only list a group once it has agreed to be named publicly.",
        "partners": [],
        "_watch_comment": "Policy items you track by hand (no scraping). An item only appears on the public site once verified=true and 'checked' is today's date of your last check.",
        "watch": [],
        "_glossary_comment": "Community-approved wording, added by native speakers in each chapter. Every translation the model writes must use these terms. Example: \"license plate reader\": {\"translation\": \"...\", \"_needs_review\": true}",
        "glossary": glossary,
        "_tips_comment": "Where people can send thoughts from the tip page. All optional; empty ones hide their button. Use a chapter Signal number or group link you control.",
        "tips": {"signal_url": "", "whatsapp_number": "", "email": ""},
        "_census_comment": "FIPS codes for the placement comparison (scripts/placement.py). Look up at https://www.census.gov/library/reference/code-lists/ansi.html",
        "census": {"state": "TODO", "counties": ["TODO"]},
    }


def _create_dirs(slug: str, bodies: list[str]) -> None:
    base = DATA / slug
    for body_id in bodies:
        (base / "records" / body_id).mkdir(parents=True, exist_ok=True)
    (base / "tips" / "inbox").mkdir(parents=True, exist_ok=True)
    print(f"  Created data/{slug}/ directory structure")


def main() -> None:
    ap = argparse.ArgumentParser(description="Scaffold a new PublicEye city.")
    ap.add_argument("--city", help="City name (e.g. 'San Jose')")
    ap.add_argument("--state", help="State abbreviation (e.g. 'CA')")
    ap.add_argument("--languages", help="Comma-separated language codes (e.g. 'en,es')")
    ap.add_argument("--yes", "-y", action="store_true", help="Skip confirmation prompt")
    args = ap.parse_args()

    print("=== New City Setup ===")
    print("")

    city_name = args.city or _prompt("City name (e.g. San Jose)")
    if not city_name:
        print("City name is required.")
        sys.exit(1)

    state = (args.state or _prompt("State abbreviation (e.g. CA)")).upper()
    if not state:
        print("State is required.")
        sys.exit(1)

    slug = _slug(city_name)
    out_path = CITIES_DIR / f"{slug}.json"
    if out_path.exists():
        print(f"\nERROR: cities/{slug}.json already exists. Edit it directly or choose a different city name.")
        sys.exit(1)

    print(f"\n  City ID (slug): {slug}")

    if args.languages:
        langs_raw = [l.strip() for l in args.languages.split(",")]
        langs = [l for l in langs_raw if l in LANG_NAMES]
        if "en" not in langs:
            langs.insert(0, "en")
    else:
        langs = _prompt_langs()

    print(f"  Languages: {', '.join(langs)}")
    print("")

    if not args.yes:
        confirm = input(f"Create cities/{slug}.json and data/{slug}/ ? [y/N] ").strip().lower()
        if confirm not in ("y", "yes"):
            print("Cancelled.")
            sys.exit(0)

    cfg = _make_config(city_name, state, slug, langs)
    write_json(out_path, cfg)
    print(f"\n✓ Created cities/{slug}.json")

    bodies = [b["id"] for b in cfg["bodies"]]
    _create_dirs(slug, bodies)

    print("")
    print("Next steps:")
    print(f"  1. Edit cities/{slug}.json:")
    print(f"     - Set 'bbox' to your city's bounding box (use https://boundingbox.klokantech.com)")
    print(f"     - Update 'landmarks' with real street names from OpenStreetMap")
    print(f"     - Translate 'call_script' into all languages")
    print(f"     - Fill FIPS codes in 'census'")
    print(f"  2. Run: make cameras CITY={slug}   # fetch camera locations")
    print(f"  3. Place agenda PDFs in: data/{slug}/records/city-council/")
    print(f"  4. Run: make audit CITY={slug}      # audit with local model")
    print(f"  5. Run: make review CITY={slug}     # approve findings")
    print(f"  6. Run: make publish CITY={slug}    # build site feed")


if __name__ == "__main__":
    main()
