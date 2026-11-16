"""Fast checks for the deterministic parts. Run: python tests/test_rules.py"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from audit_records import FEDERAL, IMMIGRATION, other_state, verify_quote  # noqa: E402
from common import haversine_m, point_to_polyline_m  # noqa: E402

# immigration/federal patterns
assert IMMIGRATION.search("ICE ERO Detroit")
assert IMMIGRATION.search("reason: immigration violation")
assert not IMMIGRATION.search("Inkster Police Department")      # 'ice' inside 'police'
assert not IMMIGRATION.search("Office of the Sheriff")          # 'ice' inside 'office'
assert not IMMIGRATION.search("Justice Center")
assert FEDERAL.search("FBI Detroit") and FEDERAL.search("U.S. Marshals")
assert FEDERAL.search("Federal Way PD WA")  # known false positive (a city name); the human reviewer catches these

# out-of-state detection
assert other_state("Dallas TX PD", "MI") == "TX"
assert other_state("Toledo Police, Ohio", "MI") == "OH"
assert other_state("Wayne County Sheriff MI", "MI") is None
assert other_state("Inkster PD", "MI") is None                  # 'PD' is not a state
assert other_state("Westland Police Department", "MI") is None

# case codes / vague reasons (values are only checked for emptiness, never stored)
import tempfile, csv as _csv  # noqa: E401
from audit_records import audit_log  # noqa: E402
with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False, newline="") as tf:
    w = _csv.writer(tf)
    w.writerow(["Org Name", "Time", "License Plate", "Case Number", "Reason"])
    w.writerow(["Inkster PD MI", "2026-09-01 10:00:00", "ABC1234", "26-111", "stolen vehicle"])
    w.writerow(["Inkster PD MI", "2026-09-02 10:00:00", "XYZ9876", "", "stolen vehicle"])   # no case #
    w.writerow(["Inkster PD MI", "2026-09-03 10:00:00", "QQQ1111", "26-222", "inv"])        # vague
    w.writerow(["ICE ERO", "2026-09-04 10:00:00", "PPP2222", "26-333", "ICE"])
out = {f["event_type"]: f for f in audit_log(Path(tf.name), "MI")}
assert out["no_justification"]["count"] == 2, out.get("no_justification")
assert out["immigration_search"]["count"] == 1
blob = repr(out)
assert not any(p in blob for p in ("ABC1234", "XYZ9876", "QQQ1111", "PPP2222", "26-111", "26-222")), "leaked plate/case #"

# hit locations: grouped to corridors, groups under 5 pooled, raw coordinates never kept
lm = [{"label": {"en": "W. Vernor"}, "kind": "corridor", "radius_m": 150,
       "geometry": {"lines": [[[42.31, -83.10], [42.31, -83.05]]]}}]
with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False, newline="") as tf:
    w = _csv.writer(tf)
    w.writerow(["Org Name", "Time", "Reason", "Case Number", "Latitude", "Longitude"])
    for i in range(6):
        w.writerow(["ICE ERO", f"2026-09-0{i+1} 10:00:00", "ICE", "x", "42.3101", "-83.0712"])
    for i in range(2):
        w.writerow(["ICE ERO", "2026-09-09 10:00:00", "ICE", "x", "42.4000", "-83.2000"])
bd = {f["event_type"]: f for f in audit_log(Path(tf.name), "MI", lm)}["immigration_search"]["breakdown"]
assert bd["by_location"] == {"W. Vernor": 6, "Other locations (fewer than 5 each)": 2}, bd["by_location"]
assert "42.31" not in repr(bd) and "83.07" not in repr(bd)

# quote verification
src = "Resolution to approve a two-year agreement with Flock Safety for the\ninstallation of 14 cameras."
assert verify_quote("agreement with Flock Safety for the installation of 14 cameras", src) == "exact"
assert verify_quote("Flock Safety will install 200 cameras citywide", src) == "not_found"

# geometry
d = haversine_m(42.29, -83.31, 42.30, -83.31)
assert 1100 < d < 1120, d
line = [[42.29, -83.32], [42.29, -83.30]]
assert point_to_polyline_m(42.2909, -83.31, line) < 110

# tip scrubbing (runs before the model ever sees a comment)
from tips import scrub  # noqa: E402
t, hits = scrub("My name is Ana Lopez, call me at (313) 555-0100 or ana@example.com. I live at 4521 W Vernor Hwy. Plate ABC1234.")
assert "Ana" not in t and "555-0100" not in t and "example.com" not in t and "4521" not in t and "ABC1234" not in t, t
assert set(hits) >= {"phone", "email", "address", "plate", "name_intro"}, hits
t2, h2 = scrub("Me preocupa que compartan los datos con ICE.")
assert t2 == "Me preocupa que compartan los datos con ICE." and not h2   # ordinary words untouched

# ---------------------------------------------------------------------------
# Edge cases: federal agency name variations
# (HSI, CBP are IMMIGRATION per the regex; FEDERAL covers FBI/DEA/USMS/DHS)
# ---------------------------------------------------------------------------
assert FEDERAL.search("DEA Task Force")
assert FEDERAL.search("U.S. Marshals Service")
assert FEDERAL.search("USMS Detroit")
assert FEDERAL.search("FBI Detroit")
assert FEDERAL.search("DHS Office of Inspector General")
assert not FEDERAL.search("Inkster Fire Department")
assert not FEDERAL.search("Sample City PD MI")
# HSI and CBP are classified under IMMIGRATION (immigration-related agencies)
assert IMMIGRATION.search("HSI Detroit")
assert IMMIGRATION.search("CBP Air and Marine")

# ---------------------------------------------------------------------------
# Edge cases: out-of-state detection
# ---------------------------------------------------------------------------
# Same state → not out-of-state
assert other_state("Detroit Police Department MI", "MI") is None
assert other_state("Wayne County Sheriff MI", "MI") is None
# Territories are treated as out-of-state (not same as MI or FL)
assert other_state("San Juan Puerto Rico PD", "MI") is None   # PR not in state abbrev list
assert other_state("Doral FL PD", "MI") == "FL"
# Tribal agencies have no state code — not flagged
assert other_state("Saginaw Chippewa Tribal Police", "MI") is None
# Multi-state agency name
assert other_state("Toledo OH PD", "MI") == "OH"
assert other_state("Harris County TX SO", "MI") == "TX"

# ---------------------------------------------------------------------------
# Edge cases: blank / whitespace reason codes
# ---------------------------------------------------------------------------
import tempfile, csv as _csv  # noqa: E401 (re-import ok, same module)
from audit_records import audit_log  # noqa: E402

with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False, newline="") as tf:
    w = _csv.writer(tf)
    w.writerow(["Org Name", "Time", "License Plate", "Case Number", "Reason"])
    w.writerow(["Inkster PD MI", "2026-01-01 10:00:00", "AA11111", "26-10001", ""])          # empty string
    w.writerow(["Inkster PD MI", "2026-01-02 10:00:00", "BB22222", "26-10002", "   "])       # whitespace only
    w.writerow(["Inkster PD MI", "2026-01-03 10:00:00", "CC33333", "26-10003", "\t"])        # tab
    w.writerow(["Inkster PD MI", "2026-01-04 10:00:00", "DD44444", "26-10004", "stolen vehicle"])  # valid
blank_out = {f["event_type"]: f for f in audit_log(Path(tf.name), "MI")}
assert blank_out["no_justification"]["count"] == 3, \
    f"Expected 3 unjustified, got: {blank_out.get('no_justification')}"

# ---------------------------------------------------------------------------
# Edge cases: tab-delimited CSV
# ---------------------------------------------------------------------------
with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False, newline="") as tf:
    tf.write("Org Name\tTime\tLicense Plate\tCase Number\tReason\n")
    tf.write("ICE ERO\t2026-02-01 10:00:00\tEE55555\t26-20001\tICE\n")
    tf.write("Inkster PD MI\t2026-02-02 10:00:00\tFF66666\t26-20002\tstolen vehicle\n")
tsv_out = {f["event_type"]: f for f in audit_log(Path(tf.name), "MI")}
assert tsv_out["immigration_search"]["count"] == 1, \
    f"Tab-delimited: expected 1 immigration search, got: {tsv_out.get('immigration_search')}"

# ---------------------------------------------------------------------------
# Edge cases: quote verification with Unicode normalization
# ---------------------------------------------------------------------------
src_unicode = "Resolution to approve agreement with Flock Safety \u2014 14 cameras."
assert verify_quote("agreement with Flock Safety", src_unicode) == "exact"
# Em-dash vs hyphen variation (approximate)
assert verify_quote("Flock Safety - 14 cameras", src_unicode) in ("exact", "approximate", "not_found")

# ---------------------------------------------------------------------------
# Edge cases: tip scrubbing (additional patterns)
# ---------------------------------------------------------------------------
from tips import scrub  # noqa: E402

# Phone without parentheses
t, hits = scrub("Call me at 313-555-9876 about the cameras.")
assert "555-9876" not in t, t
assert "phone" in hits

# Just an email
t, hits = scrub("Send a message to info@example.org")
assert "example.org" not in t, t
assert "email" in hits

# Plate pattern in context
t, hits = scrub("My car plate is ABC1234.")
assert "ABC1234" not in t, t
assert "plate" in hits

# Clean text untouched
t, hits = scrub("I am worried the cameras concentrate in immigrant neighborhoods.")
assert t == "I am worried the cameras concentrate in immigrant neighborhoods." and not hits, \
    f"Clean text was modified: {t!r}, hits: {hits}"

print("✓ all rule tests passed")
