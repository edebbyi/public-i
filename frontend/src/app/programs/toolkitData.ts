// Toolkit data, lifted from the standalone toolkit page.
// Figures and dates are the team's own research — none are generated here.

export type StateLaw = { law: string; days: number; type: "business" | "calendar" };

export const STATE_LAWS: Record<string, StateLaw> = {
  "MI": {
    "law": "Michigan Freedom of Information Act (MCL 15.231 et seq.)",
    "days": 5,
    "type": "business"
  },
  "FL": {
    "law": "Florida Sunshine Law (Chapter 119, Florida Statutes)",
    "days": 5,
    "type": "business"
  },
  "TX": {
    "law": "Texas Public Information Act (Tex. Gov't Code Chapter 552)",
    "days": 10,
    "type": "business"
  },
  "CA": {
    "law": "California Public Records Act (Cal. Gov't Code § 7920.000 et seq.)",
    "days": 10,
    "type": "calendar"
  },
  "NY": {
    "law": "New York Freedom of Information Law (N.Y. Pub. Off. Law Article 6)",
    "days": 5,
    "type": "business"
  },
  "IL": {
    "law": "Illinois Freedom of Information Act (5 ILCS 140)",
    "days": 5,
    "type": "business"
  },
  "GA": {
    "law": "Georgia Open Records Act (O.C.G.A. § 50-18-70 et seq.)",
    "days": 3,
    "type": "business"
  },
  "IN": {
    "law": "Indiana Access to Public Records Act (IC 5-14-3)",
    "days": 7,
    "type": "calendar"
  },
  "OH": {
    "law": "Ohio Public Records Act (O.R.C. § 149.43)",
    "days": 5,
    "type": "business"
  },
  "WI": {
    "law": "Wisconsin Open Records Law (Wis. Stat. § 19.31 et seq.)",
    "days": 10,
    "type": "business"
  },
  "CO": {
    "law": "Colorado Open Records Act (C.R.S. § 24-72-200.1 et seq.)",
    "days": 3,
    "type": "business"
  },
  "AZ": {
    "law": "Arizona Public Records Law (A.R.S. § 39-121 et seq.)",
    "days": 5,
    "type": "business"
  },
  "OK": {
    "law": "Oklahoma Open Records Act (51 O.S. § 24A.1 et seq.)",
    "days": 5,
    "type": "business"
  },
  "TN": {
    "law": "Tennessee Public Records Act (T.C.A. § 10-7-503 et seq.)",
    "days": 7,
    "type": "business"
  },
  "VA": {
    "law": "Virginia Freedom of Information Act (Va. Code § 2.2-3700 et seq.)",
    "days": 5,
    "type": "business"
  }
};

export type CamStatus = "active" | "renewal" | "ended" | "foia";

export type MapRow = {
  city: string;
  lat?: number;
  lng?: number;
  cams: number;
  status: CamStatus;
  label: string;
};

export const MAP_DATA: MapRow[] = [
  {
    "city": "Detroit, MI",
    "lat": 42.3314,
    "lng": -83.0458,
    "cams": 262,
    "status": "active",
    "label": "Tier 1 • Active ($6.25M, expires Jun 2029)"
  },
  {
    "city": "Indianapolis, IN",
    "lat": 39.7684,
    "lng": -86.1581,
    "cams": 696,
    "status": "foia",
    "label": "Tier 1 • APRA Filed (due Dec 23, 2026)"
  },
  {
    "city": "Houston, TX",
    "lat": 29.7604,
    "lng": -95.3698,
    "cams": 2336,
    "status": "foia",
    "label": "Tier 2 • TPIA Filed ($6.39M cap)"
  },
  {
    "city": "New York, NY",
    "lat": 40.7128,
    "lng": -74.006,
    "cams": 1100,
    "status": "foia",
    "label": "Tier 2 • FOIL Filed (due Dec 23, 2026)"
  },
  {
    "city": "Los Angeles, CA",
    "lat": 34.0522,
    "lng": -118.2437,
    "cams": 1054,
    "status": "ended",
    "label": "Expired Jul 2026 • CPRA Filed"
  },
  {
    "city": "Dallas, TX",
    "lat": 32.7767,
    "lng": -96.797,
    "cams": 925,
    "status": "foia",
    "label": "Tier 2 • $5.74M (321 shut down)"
  },
  {
    "city": "Chicago, IL",
    "lat": 41.8781,
    "lng": -87.6298,
    "cams": 851,
    "status": "foia",
    "label": "Tier 2 • Audit due Apr 1, 2027"
  },
  {
    "city": "San Diego, CA",
    "lat": 32.7157,
    "lng": -117.1611,
    "cams": 666,
    "status": "ended",
    "label": "Terminated Nov 16, 2026"
  },
  {
    "city": "Atlanta, GA",
    "lat": 33.749,
    "lng": -84.388,
    "cams": 654,
    "status": "foia",
    "label": "Tier 2 • GORA due Dec 21, 2026"
  },
  {
    "city": "San Jose, CA",
    "lat": 37.3382,
    "lng": -121.8863,
    "cams": 588,
    "status": "foia",
    "label": "Tier 2 • CPRA due Dec 28, 2026"
  },
  {
    "city": "Oklahoma City, OK",
    "lat": 35.4676,
    "lng": -97.5164,
    "cams": 565,
    "status": "renewal",
    "label": "Up for renewal Jun 30, 2027 ($270k)"
  },
  {
    "city": "Columbus, OH",
    "lat": 39.9612,
    "lng": -82.9988,
    "cams": 428,
    "status": "ended",
    "label": "Expiring Dec 25, 2026 (Suspended)"
  },
  {
    "city": "Cleveland, OH",
    "lat": 41.4993,
    "lng": -81.6944,
    "cams": 254,
    "status": "ended",
    "label": "Canceled • Ends Dec 31, 2026"
  },
  {
    "city": "Milwaukee, WI",
    "lat": 43.0389,
    "lng": -87.9065,
    "cams": 221,
    "status": "renewal",
    "label": "Up for renewal Jan 26, 2027 ($182.9k)"
  },
  {
    "city": "Cottage Grove, MN",
    "lat": 44.8277,
    "lng": -92.9438,
    "cams": 253,
    "status": "renewal",
    "label": "Up for renewal Jun 30, 2027 ($36k)"
  },
  {
    "city": "Jersey Village, TX",
    "lat": 29.8877,
    "lng": -95.5666,
    "cams": 306,
    "status": "renewal",
    "label": "Up for renewal Jul 1, 2027 ($140k)"
  },
  {
    "city": "Inkster, MI",
    "lat": 42.2928,
    "lng": -83.3105,
    "cams": 20,
    "status": "active",
    "label": "Launching • Safe City Inkster ($2.41M/10yr)"
  },
  {
    "city": "Miami-Dade, FL",
    "lat": 25.7617,
    "lng": -80.1918,
    "cams": 150,
    "status": "ended",
    "label": "FDOT Suspended Sept 2026"
  }
];

// Status colours, re-expressed in the site palette rather than the standalone
// page's neon. Red stays reserved for the urgent case, as in style.css.
export const STATUS_COLORS: Record<CamStatus, string> = {
  active: "#b3261e",
  renewal: "#1e3a9e",
  ended: "#33415c",
  foia: "#6b8fe0"
};

export const STATUS_TEXT: Record<CamStatus, string> = {
  active: "Active contract",
  renewal: "Up for renewal",
  ended: "Ended or suspended",
  foia: "Records request filed"
};

export const TALKING_POINTS: Record<string, string> = {
  "retention": "Right now, automated license plate readers log where innocent residents drive every single day—to work, to school, to clinics, and to places of worship—without a warrant or suspicion of a crime. Keeping that data for weeks or months turns everyday travel into a searchable database.",
  "cost": "These contracts cost taxpayers hundreds of thousands to millions of dollars that could go toward real community needs, streetlighting, or proven public safety investments. Before approving or renewing any ALPR contract, Council should demand clear evidence of effectiveness.",
  "sharing": "Flock and similar networks don't stay inside one department. When data is shared with outside jurisdictions or federal agencies—including immigration enforcement—our city loses control over how our residents' movements are used.",
  "oversight": "Our community deserves real public oversight: clear data-sharing bans, mandatory public audit logs, independent reviews, and a public Council vote before a single new camera goes up.",
  "misuse": "Across the country, cities have documented real misuse of ALPR systems—from unauthorized officer searches to tracking domestic violence survivors. Without strict guardrails, the risk falls directly on the people you represent."
};

export const TALKING_POINT_LABELS: Record<string, string> = {
  retention: "Data retention",
  cost: "Cost to taxpayers",
  sharing: "Data sharing",
  oversight: "Public oversight",
  misuse: "Documented misuse"
};

// Business days skip weekends; calendar days do not. Public holidays are not
// modelled, so treat the result as the earliest date to chase, not a guarantee.
export function addDays(dateStr: string, count: number, type: "business" | "calendar"): Date {
  const d = new Date(dateStr + "T12:00:00");
  if (type === "calendar") {
    d.setDate(d.getDate() + count);
    return d;
  }
  let added = 0;
  while (added < count) {
    d.setDate(d.getDate() + 1);
    const day = d.getDay();
    if (day !== 0 && day !== 6) added++;
  }
  return d;
}
