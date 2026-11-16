"""Integration tests for the full pipeline using the mock LLM backend.
No Ollama installation needed.

Runs the complete: fixtures → cameras → audit → review → build_feed
pipeline on synthetic data and verifies output structure and privacy guarantees.

    python tests/test_integration.py          # single city (inkster), fast
    python tests/test_integration.py --all-cities  # all cities (slower)
"""
import argparse
import csv
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS = ROOT / "scripts"
TESTS = ROOT / "tests"


def _run(*cmd, timeout=120, check=True) -> subprocess.CompletedProcess:
    result = subprocess.run(
        [sys.executable, *[str(c) for c in cmd]],
        cwd=ROOT,
        capture_output=True,
        text=True,
        timeout=timeout,
    )
    if check and result.returncode != 0:
        print(result.stdout[-2000:])
        print(result.stderr[-2000:])
        raise AssertionError(
            f"Command failed (exit {result.returncode}): "
            + " ".join(str(c) for c in cmd)
            + f"\n{result.stderr[-1000:]}"
        )
    return result


def _real_plates(city_id: str) -> set[str]:
    """Read the actual plate values from the fixture CSV so we can check none leaked."""
    plates: set[str] = set()
    fixture_root = TESTS / "fixtures" / city_id
    for csv_path in fixture_root.rglob("*.csv"):
        try:
            with open(csv_path, newline="", encoding="utf-8-sig") as f:
                reader = csv.DictReader(f)
                for row in reader:
                    for key in row:
                        if "plate" in key.lower() or "license" in key.lower():
                            val = (row[key] or "").strip()
                            if val and len(val) >= 5:
                                plates.add(val)
        except Exception:
            pass
    return plates


def _run_pipeline(city_id: str) -> None:
    """Run the full demo pipeline for one city."""
    fixture_root = TESTS / "fixtures" / city_id
    _run(TESTS / "make_fixtures.py", "--city", city_id)
    _run(SCRIPTS / "fetch_cameras.py", "--city", city_id,
         "--raw-dir", fixture_root / "overpass", "--sample")
    _run(SCRIPTS / "audit_records.py", "--city", city_id,
         "--records", fixture_root / "records",
         "--backend", "mock", "--sample")
    _run(SCRIPTS / "review.py", "--city", city_id, "--approve-sample")
    _run(SCRIPTS / "placement.py", "analyze", "--city", city_id,
         "--census-dir", fixture_root / "census", check=False)  # ok if no placement data
    _run(SCRIPTS / "build_feed.py", "--city", city_id)
    _run(SCRIPTS / "generate_cards.py", "--city", city_id, check=False)  # ok if fonts missing
    _run(SCRIPTS / "alerts.py", "--city", city_id, check=False)


# ---------------------------------------------------------------------------
# Assertions
# ---------------------------------------------------------------------------

def _assert_findings(city_id: str) -> None:
    path = ROOT / "data" / city_id / "findings.json"
    assert path.exists(), f"findings.json missing for {city_id}"
    data = json.loads(path.read_text())
    assert "findings" in data, "findings.json missing 'findings' key"
    assert len(data["findings"]) > 0, f"No findings extracted for {city_id}"
    for f in data["findings"]:
        assert "event_type" in f, f"Finding missing 'event_type': {f}"
        assert "status" in f, f"Finding missing 'status': {f}"
        assert "summaries" in f, f"Finding missing 'summaries': {f}"
        assert "id" in f, f"Finding missing 'id': {f}"
    print(f"  ✓ findings.json: {len(data['findings'])} findings for {city_id}")


def _assert_feed(city_id: str) -> None:
    from common import load_config
    cfg = load_config(city_id)
    path = ROOT / "site" / "data" / city_id / "public_feed.json"
    assert path.exists(), f"public_feed.json missing for {city_id}"
    feed = json.loads(path.read_text())
    required = ("city_id", "city", "languages", "findings", "totals", "landmarks", "generated_at")
    for key in required:
        assert key in feed, f"public_feed.json missing '{key}' for {city_id}"
    assert feed.get("sample") is True, f"Feed for {city_id} not marked as sample data"
    assert feed["city_id"] == city_id
    assert set(feed["languages"]) == set(cfg["languages"]), \
        f"{city_id}: feed languages {feed['languages']} != config {cfg['languages']}"
    print(f"  ✓ public_feed.json: OK for {city_id} ({len(feed['findings'])} findings)")


def _assert_translations(city_id: str) -> None:
    feed = json.loads((ROOT / "site" / "data" / city_id / "public_feed.json").read_text())
    langs = feed["languages"]
    missing = []
    for f in feed["findings"]:
        for lang in langs:
            if not f.get("summaries", {}).get(lang):
                missing.append(f"finding {f.get('id', '?')} missing summary for lang '{lang}'")
    assert not missing, f"Translation gaps in {city_id}:\n" + "\n".join(missing)
    print(f"  ✓ translations present for all langs {langs} in {city_id}")


def _assert_no_plate_leakage(city_id: str) -> None:
    plates = _real_plates(city_id)
    if not plates:
        print(f"  ✓ no plate leakage (no plates found in fixture CSV for {city_id})")
        return
    findings_path = ROOT / "data" / city_id / "findings.json"
    feed_path = ROOT / "site" / "data" / city_id / "public_feed.json"
    for path in (findings_path, feed_path):
        if not path.exists():
            continue
        blob = path.read_text()
        leaked = [p for p in plates if p in blob]
        assert not leaked, \
            f"License plates leaked into {path.name} for {city_id}: {leaked[:5]}"
    print(f"  ✓ no plate leakage in findings.json / public_feed.json for {city_id}")


def _assert_no_officer_leakage(city_id: str) -> None:
    """Officer names are written as 'Officer NNN' in fixtures — confirm they don't leak."""
    officer_re = re.compile(r'\bOfficer\s+\d{3}\b', re.I)
    for fname in ("findings.json", "public_feed.json"):
        path_findings = ROOT / "data" / city_id / fname
        path_site = ROOT / "site" / "data" / city_id / fname
        for path in (path_findings, path_site):
            if not path.exists():
                continue
            blob = path.read_text()
            matches = officer_re.findall(blob)
            assert not matches, \
                f"Officer name(s) leaked into {path.relative_to(ROOT)}: {matches[:3]}"
    print(f"  ✓ no officer name leakage for {city_id}")


def _assert_case_number_leakage(city_id: str) -> None:
    """Case numbers like '26-12345' should not appear in output files."""
    case_re = re.compile(r'\b2[0-9]-[0-9]{5}\b')
    for path in (
        ROOT / "data" / city_id / "findings.json",
        ROOT / "site" / "data" / city_id / "public_feed.json",
    ):
        if not path.exists():
            continue
        blob = path.read_text()
        matches = case_re.findall(blob)
        assert not matches, \
            f"Case number(s) leaked into {path.relative_to(ROOT)}: {matches[:3]}"
    print(f"  ✓ no case number leakage for {city_id}")


# ---------------------------------------------------------------------------
# Top-level test runner
# ---------------------------------------------------------------------------

def test_city(city_id: str) -> list[str]:
    failures: list[str] = []
    print(f"\n--- Testing pipeline for {city_id} ---")
    try:
        _run_pipeline(city_id)
    except AssertionError as e:
        failures.append(f"[{city_id}] pipeline failed: {e}")
        return failures
    for check_fn in (
        _assert_findings,
        _assert_feed,
        _assert_translations,
        _assert_no_plate_leakage,
        _assert_no_officer_leakage,
        _assert_case_number_leakage,
    ):
        try:
            check_fn(city_id)
        except AssertionError as e:
            failures.append(f"[{city_id}] {check_fn.__name__}: {e}")
    return failures


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--all-cities", action="store_true",
                    help="Run against all cities (slower)")
    ap.add_argument("--city", default="inkster",
                    help="City to test (default: inkster)")
    args = ap.parse_args()

    sys.path.insert(0, str(SCRIPTS))

    if args.all_cities:
        from common import list_cities
        cities = list_cities()
    else:
        cities = [args.city]

    all_failures: list[str] = []
    for city_id in cities:
        all_failures.extend(test_city(city_id))

    if all_failures:
        print("\n--- FAILURES ---")
        for f in all_failures:
            print(f"  ✗ {f}")
        sys.exit(1)
    else:
        print(f"\n✓ all integration tests passed ({len(cities)} city/cities)")


if __name__ == "__main__":
    main()
