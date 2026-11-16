#!/usr/bin/env python3
"""Are cameras concentrated in immigrant neighborhoods? A placement comparison
built only from public, aggregate data. It never maps where immigrants gather.

For every Census tract in the city's area it counts mapped ALPR cameras and the
length of major roads. It then compares camera density across tracts grouped by
the share of residents born abroad (American Community Survey, table B05002).
Dividing by road length answers the usual reply, "cameras just go where the
traffic is."

    python scripts/placement.py download --city detroit   # once, needs internet
    python scripts/placement.py analyze  --city detroit   # offline from then on

What it can show: whether camera placement differs by neighborhood makeup.
What it cannot show: intent, or who the cameras are used against. Search logs
(audit_records.py) and FOIA'd hit data are the evidence for that.
"""
from __future__ import annotations

import argparse
import io
import json
import math
import zipfile

from common import (ROOT, SITE, CityPaths, FONTS, add_city_arg, draw_eye, haversine_m, load_city,
                    read_json, write_json)

ACS_YEAR = 2023
ACS_VARS = {"B05002_001E": "total", "B05002_013E": "foreign_born"}
ROAD_TYPES = "trunk|primary|secondary|tertiary"   # surface streets where city cameras go; freeways excluded


# ---------------------------------------------------------------- geometry
def ring_contains(ring, lon, lat):
    inside = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i]
        xj, yj = ring[j]
        if (yi > lat) != (yj > lat) and lon < (xj - xi) * (lat - yi) / (yj - yi + 1e-15) + xi:
            inside = not inside
        j = i
    return inside


def poly_contains(polys, lon, lat):
    """polys: list of polygons; each polygon = [outer_ring, hole, ...]; rings of [lon, lat]."""
    for poly in polys:
        if ring_contains(poly[0], lon, lat) and not any(ring_contains(h, lon, lat) for h in poly[1:]):
            return True
    return False


def bbox_of(polys):
    xs = [x for p in polys for r in p for x, _ in r]
    ys = [y for p in polys for r in p for _, y in r]
    return min(xs), min(ys), max(xs), max(ys)


class TractIndex:
    def __init__(self, tracts):
        self.t = [(tr, bbox_of(tr["polys"])) for tr in tracts]

    def find(self, lon, lat):
        for tr, (x0, y0, x1, y1) in self.t:
            if x0 <= lon <= x1 and y0 <= lat <= y1 and poly_contains(tr["polys"], lon, lat):
                return tr
        return None


# ---------------------------------------------------------------- download (needs internet)
def download(cfg, P):
    import requests
    import shapefile  # pyshp
    out = P.data / "census"
    out.mkdir(parents=True, exist_ok=True)
    st = cfg["census"]["state"]
    s, w, n, e = cfg["bbox"]

    # Check the Census variable really means what we say before using it.
    meta = requests.get(f"https://api.census.gov/data/{ACS_YEAR}/acs/acs5/variables/B05002_013E.json", timeout=60).json()
    if "foreign born" not in meta.get("label", "").lower():
        raise SystemExit(f"B05002_013E label is '{meta.get('label')}', not 'Foreign born'. Update ACS_VARS.")

    acs = {}
    for county in cfg["census"]["counties"]:
        url = (f"https://api.census.gov/data/{ACS_YEAR}/acs/acs5?get=NAME,{','.join(ACS_VARS)}"
               f"&for=tract:*&in=state:{st}&in=county:{county}")
        rows = requests.get(url, timeout=120).json()
        head = rows[0]
        for r in rows[1:]:
            rec = dict(zip(head, r))
            geoid = rec["state"] + rec["county"] + rec["tract"]
            acs[geoid] = {v: max(0, int(rec[k] or 0)) for k, v in ACS_VARS.items()}
    print(f"  ✓ ACS {ACS_YEAR} 5-year: {len(acs)} tracts")

    shp_url = f"https://www2.census.gov/geo/tiger/GENZ{ACS_YEAR}/shp/cb_{ACS_YEAR}_{st}_tract_500k.zip"
    z = zipfile.ZipFile(io.BytesIO(requests.get(shp_url, timeout=300).content))
    stem = f"cb_{ACS_YEAR}_{st}_tract_500k"
    sf = shapefile.Reader(shp=io.BytesIO(z.read(stem + ".shp")), dbf=io.BytesIO(z.read(stem + ".dbf")))
    fields = [f[0] for f in sf.fields[1:]]
    tracts = []
    for sr in sf.iterShapeRecords():
        rec = dict(zip(fields, sr.record))
        geoid = rec.get("GEOID")
        if geoid not in acs:
            continue
        pts, parts = sr.shape.points, list(sr.shape.parts) + [len(sr.shape.points)]
        rings = [[list(p) for p in pts[a:b]] for a, b in zip(parts, parts[1:])]
        polys = [[r] for r in rings]  # cartographic tracts: holes are rare; treat rings as parts
        x0, y0, x1, y1 = bbox_of(polys)
        if x1 < w or x0 > e or y1 < s or y0 > n:
            continue
        tracts.append({"geoid": geoid, "polys": polys, **acs[geoid]})
    write_json(out / "tracts.json", {"year": ACS_YEAR, "tracts": tracts})
    print(f"  ✓ {len(tracts)} tracts overlap the city's area")

    q = f'[out:json][timeout:180];way["highway"~"^({ROAD_TYPES})$"]({s},{w},{n},{e});out geom;'
    from fetch_cameras import overpass
    roads = overpass(q)
    lines = [[[p["lon"], p["lat"]] for p in el["geometry"]] for el in roads.get("elements", []) if el.get("geometry")]
    write_json(out / "roads.json", {"types": ROAD_TYPES, "lines": lines})
    print(f"  ✓ {len(lines)} road segments")


# ---------------------------------------------------------------- analysis (offline)
def analyze(cfg, P, args):
    cdir = args.census_dir or (P.data / "census")
    cen = read_json(cdir / "tracts.json")
    roads = read_json(cdir / "roads.json")
    cams = read_json(P.cameras)
    if not (cen and roads and cams):
        raise SystemExit(f"Missing data. Run: python scripts/placement.py download --city {P.id} "
                         f"(and fetch_cameras.py first).")
    tracts = [t for t in cen["tracts"] if t["total"] >= args.min_pop]
    for t in tracts:
        t["cameras"], t["road_m"] = 0, 0.0
    idx = TractIndex(tracts)

    for f in cams["features"]:
        lon, lat = f["geometry"]["coordinates"]
        tr = idx.find(lon, lat)
        if tr:
            tr["cameras"] += 1
    for line in roads["lines"]:
        for (x0, y0), (x1, y1) in zip(line, line[1:]):
            tr = idx.find((x0 + x1) / 2, (y0 + y1) / 2)
            if tr:
                tr["road_m"] += haversine_m(y0, x0, y1, x1)

    tracts = [t for t in tracts if t["road_m"] > 0]
    for t in tracts:
        t["fb_share"] = t["foreign_born"] / t["total"]
    tracts.sort(key=lambda t: t["fb_share"])
    k = 4
    groups = []
    for g in range(k):
        part = tracts[g * len(tracts) // k:(g + 1) * len(tracts) // k]
        if not part:
            continue
        cams_n = sum(t["cameras"] for t in part)
        road_km = sum(t["road_m"] for t in part) / 1000
        pop = sum(t["total"] for t in part)
        groups.append({
            "group": g + 1, "tracts": len(part),
            "fb_low": round(100 * part[0]["fb_share"]), "fb_high": round(100 * part[-1]["fb_share"]),
            "residents": pop, "cameras": cams_n, "road_km": round(road_km, 1),
            "per_10km_road": round(10 * cams_n / road_km, 2) if road_km else None,
            "per_10k_residents": round(10000 * cams_n / pop, 2) if pop else None})
    lo, hi = groups[0], groups[-1]
    ratio = (hi["per_10km_road"] / lo["per_10km_road"]) if lo["per_10km_road"] else None
    rho = spearman([t["fb_share"] for t in tracts], [t["cameras"] / (t["road_m"] / 1000) for t in tracts])
    sample = bool(cams.get("metadata", {}).get("sample") or cen.get("sample"))

    result = {"city": cfg["city"]["display_name"], "acs_year": cen.get("year"), "sample": sample,
              "tracts_used": len(tracts), "groups": groups,
              "ratio_top_vs_bottom": round(ratio, 2) if ratio else None, "spearman": round(rho, 2),
              "cameras_in_tracts": sum(t["cameras"] for t in tracts)}
    write_json(P.data / "placement.json", result)
    write_report(cfg, P, result)
    chart(P, result)
    print(f"✓ placement: top group {hi['per_10km_road']} vs bottom {lo['per_10km_road']} cameras per 10 km of road"
          + (f" ({result['ratio_top_vs_bottom']}×)" if ratio else "") + f"; Spearman ρ = {result['spearman']}")
    print(f"✓ reports/{P.id}_placement.md, site/{P.site_rel}/cards/placement.png; run build_feed.py to publish")


def spearman(x, y):
    def ranks(v):
        order = sorted(range(len(v)), key=lambda i: v[i])
        r = [0.0] * len(v)
        i = 0
        while i < len(order):
            j = i
            while j + 1 < len(order) and v[order[j + 1]] == v[order[i]]:
                j += 1
            for m in range(i, j + 1):
                r[order[m]] = (i + j) / 2 + 1
            i = j + 1
        return r
    rx, ry = ranks(x), ranks(y)
    n = len(x)
    mx, my = sum(rx) / n, sum(ry) / n
    cov = sum((a - mx) * (b - my) for a, b in zip(rx, ry))
    sx = math.sqrt(sum((a - mx) ** 2 for a in rx))
    sy = math.sqrt(sum((b - my) ** 2 for b in ry))
    return cov / (sx * sy) if sx and sy else 0.0


def write_report(cfg, P, r):
    lines = [f"# Where the cameras are: {r['city']}", "",
             ("**SAMPLE DATA: not real.**\n" if r["sample"] else ""),
             f"Mapped ALPR cameras (OpenStreetMap / DeFlock) compared across {r['tracts_used']} Census tracts, "
             f"grouped by the share of residents born outside the U.S. (ACS {r['acs_year']} 5-year, table B05002). "
             f"Density is per 10 km of major surface road, so busier areas are not over-counted.", "",
             "| Foreign-born share of residents | Tracts | Residents | Cameras | Road km | Cameras per 10 km road | per 10,000 residents |",
             "|---|---:|---:|---:|---:|---:|---:|"]
    for g in r["groups"]:
        lines.append(f"| {g['fb_low']}–{g['fb_high']}% | {g['tracts']} | {g['residents']:,} | {g['cameras']} | "
                     f"{g['road_km']} | {g['per_10km_road']} | {g['per_10k_residents']} |")
    lines += ["", f"- Highest-immigrant quarter vs lowest: **{r['ratio_top_vs_bottom']}×** the cameras per km of road."
              if r["ratio_top_vs_bottom"] else "", f"- Rank correlation across tracts (Spearman ρ): {r['spearman']}.", "",
              "**Limits.** Crowdsourced camera maps are incomplete and may lag removals. Census figures are estimates "
              "with margins of error. This shows placement, not intent or use; pair it with search-log findings.",
              "No map of where immigrants live or gather is produced or published."]
    out = ROOT / "reports" / f"{P.id}_placement.md"
    out.parent.mkdir(exist_ok=True)
    out.write_text("\n".join(x for x in lines if x is not None), encoding="utf-8")


def chart(P, r):
    from PIL import Image, ImageDraw, ImageFont
    W, H, M = 1080, 1080, 80
    img = Image.new("RGB", (W, H), "#C3D6FB")
    d = ImageDraw.Draw(img)
    f_b = lambda s: ImageFont.truetype(str(FONTS / "DejaVuSans-Bold.ttf"), s)  # noqa: E731
    f_r = lambda s: ImageFont.truetype(str(FONTS / "DejaVuSans.ttf"), s)  # noqa: E731
    d.rectangle([0, 0, W, 10], fill="#0A1A36")
    draw_eye(d, M, 52, 50, "#0A1A36")
    d.text((M + 62, 60), f"PUBLICEYE · {r['city'].upper()}", font=f_b(30), fill="#0A1A36")
    if r["sample"]:
        d.rectangle([0, 110, W, 160], fill="#B3261E")
        d.text((W // 2, 135), "SAMPLE DATA — NOT REAL", font=f_b(28), fill="white", anchor="mm")
    d.text((M, 200), "Cameras per 10 km of major road", font=f_b(46), fill="#0A1A36")
    d.text((M, 270), "by share of residents born abroad (Census tracts)", font=f_r(32), fill="#33415C")
    mx = max(g["per_10km_road"] or 0 for g in r["groups"]) or 1
    y = 340
    for g in r["groups"]:
        bw = int((W - 2 * M - 160) * (g["per_10km_road"] or 0) / mx)
        d.text((M, y), f"{g['fb_low']}–{g['fb_high']}%", font=f_b(34), fill="#0A1A36")
        d.rectangle([M, y + 50, M + max(bw, 4), y + 110], fill="#0A1A36" if g is r["groups"][-1] else "#8EA6D9")
        d.text((M + max(bw, 4) + 20, y + 80), str(g["per_10km_road"]), font=f_b(40), fill="#0A1A36", anchor="lm")
        y += 128
    if r["ratio_top_vs_bottom"]:
        d.text((M, H - 175), f"{r['ratio_top_vs_bottom']}× the camera density", font=f_b(40), fill="#0A1A36")
        d.text((M, H - 128), "in the neighborhoods with the most immigrants", font=f_b(30), fill="#0A1A36")
    d.text((M, H - 80), f"Cameras: OpenStreetMap/DeFlock. Residents: ACS {r['acs_year']} 5-yr. Placement, not intent.",
           font=f_r(22), fill="#33415C")
    out = SITE / P.site_rel / "cards" / "placement.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    img.save(out, optimize=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("command", choices=["download", "analyze"])
    add_city_arg(ap)
    ap.add_argument("--min-pop", type=int, default=200, help="skip tracts with fewer residents (unstable shares)")
    ap.add_argument("--census-dir", type=__import__("pathlib").Path, help="read tracts.json/roads.json from here (tests)")
    args = ap.parse_args()
    cfg, P = load_city(args)
    if args.command == "download":
        download(cfg, P)
    else:
        analyze(cfg, P, args)


if __name__ == "__main__":
    main()
