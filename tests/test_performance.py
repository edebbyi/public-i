"""Performance tests: ensure the pipeline completes in a reasonable time
even on large inputs (100-page PDF, 10k-row CSV).

These tests are SKIPPED by default in `make check` because they take ~60-90s.
Run explicitly with:
    python tests/test_performance.py

Or skip from make check:
    make check    # already skips test_performance.py
"""
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS = ROOT / "scripts"
TESTS = ROOT / "tests"
CITY = "inkster"
TIME_BUDGET_S = 120   # max seconds for auditing 100-page PDF + 10k-row CSV with mock backend


def _run(*cmd, timeout=None, check=True) -> subprocess.CompletedProcess:
    result = subprocess.run(
        [sys.executable, *[str(c) for c in cmd]],
        cwd=ROOT,
        capture_output=True,
        text=True,
        timeout=timeout or (TIME_BUDGET_S + 30),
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


def test_large_pipeline_performance() -> None:
    print(f"\n--- Performance test: 100-page PDF + 10k-row CSV (time budget: {TIME_BUDGET_S}s) ---")

    fixture_root = TESTS / "fixtures" / CITY

    # 1. Generate large fixtures
    t0 = time.monotonic()
    _run(TESTS / "make_fixtures.py", "--city", CITY, "--large")
    t_fixtures = time.monotonic() - t0
    print(f"  make_fixtures --large:   {t_fixtures:.1f}s")

    # 2. Audit with mock backend
    t0 = time.monotonic()
    _run(SCRIPTS / "audit_records.py", "--city", CITY,
         "--records", fixture_root / "records",
         "--backend", "mock", "--sample")
    t_audit = time.monotonic() - t0
    print(f"  audit_records (mock):    {t_audit:.1f}s")

    # 3. Auto-approve
    t0 = time.monotonic()
    _run(SCRIPTS / "review.py", "--city", CITY, "--approve-sample")
    t_review = time.monotonic() - t0
    print(f"  review --approve-sample: {t_review:.1f}s")

    # 4. Build feed
    t0 = time.monotonic()
    _run(SCRIPTS / "build_feed.py", "--city", CITY)
    t_feed = time.monotonic() - t0
    print(f"  build_feed:              {t_feed:.1f}s")

    total = t_fixtures + t_audit + t_review + t_feed
    print(f"\n  Total pipeline time:     {total:.1f}s  (budget: {TIME_BUDGET_S}s)")

    assert total <= TIME_BUDGET_S, (
        f"Pipeline too slow: {total:.1f}s > {TIME_BUDGET_S}s budget. "
        "Investigate audit_records.py or build_feed.py for performance issues."
    )
    print(f"✓ performance test passed ({total:.1f}s)")


def main() -> None:
    test_large_pipeline_performance()


if __name__ == "__main__":
    main()
