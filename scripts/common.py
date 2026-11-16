"""Shared helpers: paths, config, geometry, and event-type labels."""
from __future__ import annotations

import json
import math
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
SITE = ROOT / "site"
FONTS = ROOT / "assets" / "fonts"
CITIES_DIR = ROOT / "cities"
DEFAULT_CITY = os.environ.get("PUBLICEYE_CITY", "inkster")


class CityPaths:
    """Every file a city reads or writes. Private data lives in data/<city>/;
    anything public lives in site/data/<city>/."""

    def __init__(self, city_id: str):
        self.id = city_id
        self.data = DATA / city_id
        self.raw = self.data / "raw"
        self.records = self.data / "records"
        self.cameras = self.data / "cameras.geojson"
        self.landmarks = self.data / "landmarks.json"
        self.findings = self.data / "findings.json"
        self.outcomes = self.data / "outcomes.csv"
        self.site_rel = f"data/{city_id}"          # paths inside the public site
        self.site = SITE / self.site_rel
        self.feed = self.site / "public_feed.json"
        self.alerts_feed = self.site / "alerts.xml"


def add_city_arg(ap) -> None:
    ap.add_argument("--city", default=DEFAULT_CITY,
                    help=f"city id = a file in cities/ (default: {DEFAULT_CITY}; or set PUBLICEYE_CITY)")


def list_cities() -> list[str]:
    return sorted(p.stem for p in CITIES_DIR.glob("*.json"))


LANG_NAMES = {"en": "English", "es": "Spanish", "ht": "Haitian Creole", "ar": "Arabic"}
RTL_LANGS = {"ar"}

# Plain-language labels for each finding type, per language.
EVENT_LABELS = {
    "alpr_contract": {
        "en": "Camera contract", "es": "Contrato de cámaras",
        "ht": "Kontra kamera", "ar": "عقد كاميرات"},
    "alpr_expansion": {
        "en": "More cameras proposed", "es": "Se proponen más cámaras",
        "ht": "Yo pwopoze plis kamera", "ar": "اقتراح كاميرات إضافية"},
    "data_sharing": {
        "en": "Data sharing", "es": "Datos compartidos",
        "ht": "Pataj done", "ar": "مشاركة البيانات"},
    "federal_search": {
        "en": "Federal searches", "es": "Búsquedas federales",
        "ht": "Rechèch federal", "ar": "عمليات بحث فيدرالية"},
    "immigration_search": {
        "en": "Immigration-related searches", "es": "Búsquedas relacionadas con inmigración",
        "ht": "Rechèch ki gen rapò ak imigrasyon", "ar": "عمليات بحث متعلقة بالهجرة"},
    "out_of_state_search": {
        "en": "Out-of-state searches", "es": "Búsquedas desde otros estados",
        "ht": "Rechèch soti lòt eta", "ar": "عمليات بحث من خارج الولاية"},
    "no_justification": {
        "en": "Searches without a clear reason", "es": "Búsquedas sin motivo claro",
        "ht": "Rechèch san rezon klè", "ar": "عمليات بحث بلا سبب واضح"},
    "other_surveillance": {
        "en": "Other surveillance", "es": "Otra vigilancia",
        "ht": "Lòt siveyans", "ar": "مراقبة أخرى"},
}

RISK_LABELS = {
    "high": {"en": "High concern", "es": "Alta preocupación", "ht": "Gwo enkyetid", "ar": "قلق مرتفع"},
    "medium": {"en": "Watch", "es": "Atención", "ht": "Veye", "ar": "للمتابعة"},
    "low": {"en": "FYI", "es": "Para saber", "ht": "Pou enfòmasyon", "ar": "للعلم"},
}


def load_config(city_id: str = DEFAULT_CITY) -> dict:
    path = CITIES_DIR / f"{city_id}.json"
    if not path.exists():
        sys.exit(f"No city config {path}. Available: {', '.join(list_cities())}")
    with open(path, encoding="utf-8") as f:
        cfg = json.load(f)
    cfg["id"] = city_id
    for lang in cfg["languages"]:
        if lang not in LANG_NAMES:
            sys.exit(f"{path.name}: unsupported language '{lang}'. Use one of {sorted(LANG_NAMES)}.")
    return cfg


def load_city(args) -> tuple[dict, CityPaths]:
    return load_config(args.city), CityPaths(args.city)


def read_json(path: Path, default=None):
    if not path.exists():
        return default
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def write_json(path: Path, obj) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
    tmp.replace(path)


# ---------- geometry (no GIS dependencies) ----------
EARTH_R = 6_371_000.0


def haversine_m(lat1, lon1, lat2, lon2) -> float:
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * EARTH_R * math.asin(math.sqrt(a))


def _to_xy(lat, lon, lat0):
    """Local equirectangular projection in metres — accurate at city scale."""
    x = math.radians(lon) * EARTH_R * math.cos(math.radians(lat0))
    y = math.radians(lat) * EARTH_R
    return x, y


def point_to_polyline_m(lat, lon, line: list[list[float]]) -> float:
    """Shortest distance (m) from a point to a polyline of [lat, lon] vertices."""
    if len(line) == 1:
        return haversine_m(lat, lon, *line[0])
    px, py = _to_xy(lat, lon, lat)
    best = float("inf")
    for (a_lat, a_lon), (b_lat, b_lon) in zip(line, line[1:]):
        ax, ay = _to_xy(a_lat, a_lon, lat)
        bx, by = _to_xy(b_lat, b_lon, lat)
        dx, dy = bx - ax, by - ay
        seg2 = dx * dx + dy * dy
        t = 0.0 if seg2 == 0 else max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / seg2))
        cx, cy = ax + t * dx, ay + t * dy
        best = min(best, math.hypot(px - cx, py - cy))
    return best


def distance_to_landmark_m(lat, lon, landmark: dict) -> float:
    geom = landmark["geometry"]
    if landmark["kind"] == "corridor":
        return min(point_to_polyline_m(lat, lon, line) for line in geom["lines"])
    return haversine_m(lat, lon, geom["lat"], geom["lon"])


# What the agenda item would actually DO. Set by the model, confirmed by a human in review.py.
ACTIONS = ["new_contract", "renewal", "expansion", "removal", "data_sharing", "policy", "funding", "other"]
ACTION_LABELS = {
    "new_contract": {"en": "New camera contract", "es": "Nuevo contrato de cámaras",
                     "ht": "Nouvo kontra kamera", "ar": "عقد كاميرات جديد"},
    "renewal": {"en": "Contract renewal", "es": "Renovación de contrato",
                "ht": "Renouvèlman kontra", "ar": "تجديد العقد"},
    "expansion": {"en": "More cameras proposed", "es": "Se proponen más cámaras",
                  "ht": "Yo pwopoze plis kamera", "ar": "اقتراح كاميرات إضافية"},
    "removal": {"en": "Vote to remove cameras", "es": "Votación para retirar cámaras",
                "ht": "Vòt pou retire kamera yo", "ar": "تصويت على إزالة الكاميرات"},
    "data_sharing": {"en": "Data-sharing deal", "es": "Acuerdo para compartir datos",
                     "ht": "Akò pou pataje done", "ar": "اتفاق لمشاركة البيانات"},
    "policy": {"en": "Surveillance policy change", "es": "Cambio de política de vigilancia",
               "ht": "Chanjman nan règ siveyans", "ar": "تغيير في سياسة المراقبة"},
    "funding": {"en": "Camera funding", "es": "Fondos para cámaras",
                "ht": "Lajan pou kamera", "ar": "تمويل الكاميرات"},
    "other": {"en": "Surveillance item", "es": "Tema de vigilancia",
              "ht": "Pwen sou siveyans", "ar": "بند يتعلق بالمراقبة"},
}
# What we ask people to push for. Decided by organizers in review.py, never by the model.
ASK_LABELS = {
    "oppose": {"en": "Ask them to vote NO", "es": "Pídales que voten NO",
               "ht": "Mande yo vote NON", "ar": "اطلب منهم التصويت بلا"},
    "support": {"en": "Ask them to vote YES", "es": "Pídales que voten SÍ",
                "ht": "Mande yo vote WI", "ar": "اطلب منهم التصويت بنعم"},
    "watch": {"en": "Show up and watch", "es": "Asista y observe",
              "ht": "Vin gade sa k ap pase", "ar": "احضر وراقب"},
}


def default_ask(action: str) -> str:
    return "support" if action == "removal" else "oppose"


def draw_eye(d, x, y, w, color):
    """PublicEye mark: a closed eye with lashes. (x, y) = top-left, w = width in px."""
    k = w / 32
    pts = []
    for i in range(21):
        t = i / 20
        px = (1 - t) ** 2 * 4 + 2 * (1 - t) * t * 16 + t * t * 28
        py = (1 - t) ** 2 * 12 + 2 * (1 - t) * t * 22 + t * t * 12
        pts.append((x + px * k, y + py * k))
    lw = max(2, round(2.4 * k))
    d.line(pts, fill=color, width=lw, joint="curve")
    for (x0, y0, x1, y1) in ((6.4, 13.8, 4, 17), (10, 15.75, 8.5, 19.6), (16, 17, 16, 21.2),
                             (22, 15.75, 23.5, 19.6), (25.6, 13.8, 28, 17)):
        d.line([(x + x0 * k, y + y0 * k), (x + x1 * k, y + y1 * k)], fill=color, width=max(2, round(2.2 * k)))
