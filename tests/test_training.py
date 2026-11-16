"""Smoke test for the training data export pipeline.

Verifies that after a demo pipeline run, model_report.py correctly exports
approved findings to training/train.jsonl and training/valid.jsonl with:
  - Valid JSONL format (one JSON object per line)
  - Required 'messages' key in each example
  - No license plates or officer names in training examples

Run after `make demo` or as a standalone:
    python tests/test_training.py
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS = ROOT / "scripts"
TESTS = ROOT / "tests"
TRAIN_DIR = ROOT / "training"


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
            + f"\n{result.stderr[-800:]}"
        )
    return result


def _ensure_demo_data() -> None:
    """Run the demo pipeline if public_feed.json doesn't exist yet."""
    for city_id in ["inkster"]:
        feed = ROOT / "site" / "data" / city_id / "public_feed.json"
        if not feed.exists():
            print(f"  Demo data missing for {city_id}. Running pipeline ...")
            fixture_root = TESTS / "fixtures" / city_id
            _run(TESTS / "make_fixtures.py", "--city", city_id)
            _run(SCRIPTS / "fetch_cameras.py", "--city", city_id,
                 "--raw-dir", fixture_root / "overpass", "--sample")
            _run(SCRIPTS / "audit_records.py", "--city", city_id,
                 "--records", fixture_root / "records",
                 "--backend", "mock", "--sample")
            _run(SCRIPTS / "review.py", "--city", city_id, "--approve-sample")
            _run(SCRIPTS / "build_feed.py", "--city", city_id)


def test_training_export() -> None:
    print("\n--- Testing training data export ---")

    _ensure_demo_data()

    # Run model_report.py to generate training data
    # Note: model_report.py also generates reports/model_eval.md
    result = _run(SCRIPTS / "model_report.py", check=False)
    # model_report.py may succeed or warn about empty eval data; it should not crash
    assert result.returncode == 0, \
        f"model_report.py failed:\n{result.stderr[-1000:]}"
    print("  ✓ model_report.py ran without errors")


def test_training_jsonl_format() -> None:
    print("\n--- Testing training JSONL format ---")

    # At least one of train.jsonl or valid.jsonl should exist after model_report.py
    # (may be empty if no llm-extracted findings exist in demo data)
    any_found = False
    for fname in ("train.jsonl", "valid.jsonl"):
        path = TRAIN_DIR / fname
        if not path.exists():
            print(f"  (skipping {fname}: not generated — may need approved llm findings)")
            continue
        any_found = True
        with open(path, encoding="utf-8") as f:
            lines = [l.strip() for l in f if l.strip()]

        if not lines:
            print(f"  {fname}: empty (ok if no llm-extracted findings were approved)")
            continue

        # Each line must be valid JSON
        examples = []
        for i, line in enumerate(lines):
            try:
                obj = json.loads(line)
                examples.append(obj)
            except json.JSONDecodeError as e:
                raise AssertionError(f"{fname} line {i+1} is not valid JSON: {e}")

        # Each example must have 'messages' key
        for i, ex in enumerate(examples):
            assert "messages" in ex, f"{fname} example {i+1} missing 'messages' key"
            assert isinstance(ex["messages"], list), f"{fname} example {i+1}: 'messages' is not a list"
            assert len(ex["messages"]) >= 2, \
                f"{fname} example {i+1}: 'messages' has fewer than 2 turns"
            for msg in ex["messages"]:
                assert "role" in msg, f"{fname} example {i+1}: message missing 'role'"
                assert "content" in msg, f"{fname} example {i+1}: message missing 'content'"

        print(f"  ✓ {fname}: {len(examples)} valid examples, all have required 'messages' key")


def test_no_plate_leakage_in_training() -> None:
    print("\n--- Testing no plate leakage in training data ---")

    # Plate pattern: 7-char alphanum strings from fixture generator
    plate_re = re.compile(r'\b[A-Z]{2,3}[0-9]{4,5}\b')
    officer_re = re.compile(r'\bOfficer\s+\d{3}\b', re.I)

    for fname in ("train.jsonl", "valid.jsonl"):
        path = TRAIN_DIR / fname
        if not path.exists():
            continue
        blob = path.read_text()

        # Plates
        for m in plate_re.finditer(blob):
            context = blob[max(0, m.start()-30):m.end()+30]
            # Allow sample labels and years
            if "SAMPLE" not in context and not m.group().isdigit():
                raise AssertionError(
                    f"Possible license plate in {fname}: {m.group()} (context: ...{context}...)"
                )

        # Officer names
        matches = officer_re.findall(blob)
        assert not matches, f"Officer name(s) found in {fname}: {matches[:3]}"

        print(f"  ✓ {fname}: no plate or officer name leakage")


def main() -> None:
    failures: list[str] = []
    for test_fn in (test_training_export, test_training_jsonl_format, test_no_plate_leakage_in_training):
        try:
            test_fn()
        except AssertionError as e:
            failures.append(f"{test_fn.__name__}: {e}")
        except Exception as e:
            failures.append(f"{test_fn.__name__}: unexpected error: {e}")

    if failures:
        print("\n--- FAILURES ---")
        for f in failures:
            print(f"  ✗ {f}")
        sys.exit(1)
    print("\n✓ all training pipeline tests passed")


if __name__ == "__main__":
    main()
