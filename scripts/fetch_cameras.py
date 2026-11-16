#!/usr/bin/env python3
"""Pull crowdsourced ALPR camera pins (DeFlock / OpenStreetMap) and landmark geometry.

This is the only script that touches the internet, and it only talks to the
public Overpass API. Raw responses are cached in data/raw/ so every later run
(and every other script) works fully offline.

    python scripts/fetch_cameras.py --city detroit             # fetch live, cache, build
    python scripts/fetch_cameras.py --city detroit --offline   # rebuild from data/detroit/raw/
    python scripts/fetch_cameras.py --raw-dir tests/fixtures/overpass --sample
"""
from __future__ import annotations

import argparse
import sys
import time
from pathlib import Path

import requests

from common import add_city_arg, distance_to_landmark_m, load_city, read_json, write_json

OVERPASS_ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
]
USER_AGENT = "publiceye-local/0.1 (community surveillance transparency; github.com/publiceye-local)"

# Only tags that describe the camera itself. Nothing about who mapped it.
KEEP_TAGS = ["manufacturer", "brand", "operator", "operator:type", "surveillance:zone",
             "camera:direction", "direction", "start_date", "camera:mount"]


def bbox_str(b):
    s, w, n, e = b
    return f"{s},{w},{n},{e}"


def overpass(query: str) -> dict:
    last_err = None
    for url in OVERPASS_ENDPOINTS:
        try:
            r = requests.post(url, data={"data": query}, timeout=120,
                              headers={"User-Agent": USER_AGENT})
            if r.status_code == 429:
                time.sleep(10)
                r = requests.post(url, data={"data": query}, timeout=120,
                                  headers={"User-Agent": USER_AGENT})
            r.raise_for_status()
            return r.json()
        except Exception as e:  # try the next mirror
            last_err = e
            print(f"  ! {url} failed: {e}", file=sys.stderr)
    raise SystemExit(f"All Overpass endpoints failed. Last error: {last_err}")


def camera_query(bbox) -> str:
    b = bbox_str(bbox)
    return f"""[out:json][timeout:90];
(
  nwr["man_made"="surveillance"]["surveillance:type"="ALPR"]({b});
);
out center tags;"""


def landmark_query(lm, bbox) -> str | None:
    b = bbox_str(bbox)
    osm = lm.get("osm") or {}
    if lm["kind"] == "corridor" and osm.get("highway_name"):
        name = osm["highway_name"].replace('"', '\\"')
        return f'[out:json][timeout:60];way["highway"]["name"="{name}"]({b});out geom;'
    if lm["kind"] == "point" and osm.get("tag"):
        k, v = osm["tag"]
        return f'[out:json][timeout:60];nwr["{k}"="{v}"]({b});out center tags;'
    return None


def element_latlon(el):
    if "lat" in el:
        return el["lat"], el["lon"]
    if "center" in el:
        return el["center"]["lat"], el["center"]["lon"]
    return None


def resolve_landmark(lm, raw) -> dict | None:
    """Turn an Overpass response into {kind, geometry} for one landmark."""
    els = (raw or {}).get("elements", [])
    if lm["kind"] == "corridor":
        lines = [[[p["lat"], p["lon"]] for p in el["geometry"]]
                 for el in els if el.get("type") == "way" and el.get("geometry")]
        if lines:
            return {"lines": lines}
    else:
        needle = (lm.get("osm") or {}).get("name_contains", "").lower()
        for el in els:
            name = el.get("tags", {}).get("name", "")
            if needle and needle not in name.lower():
                continue
            ll = element_latlon(el)
            if ll:
                return {"lat": ll[0], "lon": ll[1], "osm_name": name}
    fb = lm.get("fallback")
    if fb:
        if lm["kind"] == "corridor":
            return {"lines": fb}  # list of [[lat, lon], ...] lines
        return {"lat": fb[0], "lon": fb[1], "osm_name": "(manual fallback)"}
    return None


def to_geojson(raw, sample: bool) -> dict:
    feats = []
    for el in raw.get("elements", []):
        ll = element_latlon(el)
        if not ll:
            continue
        tags = el.get("tags", {})
        props = {"osm_id": f"{el['type']}/{el['id']}"}
        props.update({k: tags[k] for k in KEEP_TAGS if k in tags})
        feats.append({"type": "Feature",
                      "geometry": {"type": "Point", "coordinates": [ll[1], ll[0]]},
                      "properties": props})
    return {"type": "FeatureCollection",
            "metadata": {"source": "OpenStreetMap contributors (ODbL) via Overpass; DeFlock mapping",
                         "fetched_at": raw.get("osm3s", {}).get("timestamp_osm_base"),
                         "sample": sample},
            "features": feats}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--offline", action="store_true", help="use cached responses, no network")
    ap.add_argument("--raw-dir", type=Path, help="where raw Overpass JSON is cached/read (default data/<city>/raw)")
    add_city_arg(ap)
    ap.add_argument("--sample", action="store_true", help="mark output as SAMPLE data (test fixtures)")
    args = ap.parse_args()

    cfg, P = load_city(args)
    raw_dir: Path = args.raw_dir or P.raw
    offline = args.offline or args.sample
    raw_dir.mkdir(parents=True, exist_ok=True)

    def get(name, query):
        path = raw_dir / f"{name}.json"
        if offline:
            data = read_json(path)
            if data is None:
                print(f"  ! no cached {path}", file=sys.stderr)
            return data
        print(f"  → Overpass: {name}")
        data = overpass(query)
        write_json(path, data)
        time.sleep(2)  # be polite to a free public service
        return data

    print(f"Cameras for {cfg['city']['display_name']} bbox {cfg['bbox']}")
    raw_cams = get("cameras", camera_query(cfg["bbox"])) or {"elements": []}
    gj = to_geojson(raw_cams, sample=args.sample)
    write_json(P.cameras, gj)
    print(f"  ✓ {len(gj['features'])} ALPR cameras → data/{P.id}/cameras.geojson")

    landmarks_out = []
    for lm in cfg["landmarks"]:
        q = landmark_query(lm, cfg["bbox"])
        raw = get(f"landmark_{lm['id']}", q) if q else None
        geom = resolve_landmark(lm, raw)
        if not geom:
            print(f"  ! could not locate landmark '{lm['id']}'. Add a 'fallback' in config.json.", file=sys.stderr)
            continue
        entry = {"id": lm["id"], "kind": lm["kind"], "radius_m": lm["radius_m"],
                 "label": lm["label"], "geometry": geom}
        # Count cameras near this landmark.
        dists = []
        for f in gj["features"]:
            lon, lat = f["geometry"]["coordinates"]
            dists.append((distance_to_landmark_m(lat, lon, entry), f["properties"]))
        near = [(d, p) for d, p in dists if d <= lm["radius_m"]]
        entry["camera_count"] = len(near)
        entry["nearest_m"] = round(min(d for d, _ in dists)) if dists else None
        entry["operators"] = sorted({p.get("operator") or p.get("manufacturer") or p.get("brand")
                                     for _, p in near} - {None})
        landmarks_out.append(entry)
        print(f"  ✓ {lm['id']}: {entry['camera_count']} cameras within {lm['radius_m']} m")

    write_json(P.landmarks, {"sample": args.sample, "landmarks": landmarks_out})
    print(f"  ✓ landmarks → data/{P.id}/landmarks.json")


if __name__ == "__main__":
    main()
