// Onboarding tracks and campaign status, lifted from the standalone Hub.
// Data only.

export type RoleKey = "organizer" | "foia" | "data" | "media" | "policy";

export const ROLE_DATA: Record<RoleKey, { title: string; tasks: string[] }> =
{
  "organizer": {
    "title": "Campus Organizer Track",
    "tasks": [
      "Read the one-page UNWATCHED onboarding brief",
      "Book a 1-on-1 intro call via Google Calendar",
      "Join Signal for team strategy & set up Proton Mail",
      "Map 2–3 potential student or community ally groups on your campus"
    ]
  },
  "foia": {
    "title": "FOIA & Public Records Track",
    "tasks": [
      "Check the Records tab to avoid duplicating existing city requests",
      "Set up a Proton email for handling sensitive records",
      "Submit your first ALPR/Flock contract request using the starter template",
      "Log request dates and responses in the shared Airtable tracker"
    ]
  },
  "data": {
    "title": "Data Analytics Track",
    "tasks": [
      "Review incoming FOIA/ALPR contract spreadsheets and audit logs",
      "Help clean and standardize city contract fields (dates, cameras, value)",
      "Spot renewal timelines or unusual third-party sharing patterns",
      "Turn findings into a simple chart or takeaway for campaigns & writers"
    ]
  },
  "media": {
    "title": "Social, Design & Writing Track",
    "tasks": [
      "Follow @unwatchedorg on Instagram, TikTok, and Substack",
      "Pick a lane: Social Media Manager, Graphic Designer, or Author/Writer",
      "Turn one campaign update or FOIA finding into a carousel, video, or essay",
      "Drop assets into the shared folder & coordinate timing with your lead"
    ]
  },
  "policy": {
    "title": "Policy & Legal Track",
    "tasks": [
      "Review local no-sharing ordinance or suspension language",
      "Summarize key renewal dates and city council agendas",
      "Flag vendor contract clauses on data retention and third-party access",
      "Prep a 2-minute public comment script for the next hearing"
    ]
  }
};

export const ROLE_ORDER: RoleKey[] = ["organizer","foia","data","media","policy"];

export type CityRow = { city: string; vendor: string; status: string; focus: string };

// Campaign status per city: where we are working and what the focus is. This is
// not the records explorer, which reads live FOIA data.
export const CITY_ROWS: CityRow[] = [
  {
    "city": "Detroit, MI (Wayne State)",
    "vendor": "Flock Safety",
    "status": "Active Chapter",
    "focus": "Get Flock out — no-sharing ordinance & oversight"
  },
  {
    "city": "Inkster, MI",
    "vendor": "Flock Safety",
    "status": "FOIA / Town Hall",
    "focus": "Get Flock out — community accountability & contract review"
  },
  {
    "city": "Miami, FL (UM / FIU)",
    "vendor": "Flock Safety",
    "status": "Active Chapter",
    "focus": "Get Flock out — keeping suspensions permanent"
  },
  {
    "city": "Ann Arbor, MI (U-Mich • Lead: Grace)",
    "vendor": "Flock Safety / Campus PD",
    "status": "Active Campus",
    "focus": "Campus surveillance audit, student privacy policy & FOIA transparency"
  },
  {
    "city": "Allendale, MI (Grand Valley State)",
    "vendor": "Flock Safety",
    "status": "Active Campus",
    "focus": "Get Flock out — campus & local ALPR mapping"
  },
  {
    "city": "Dallas, TX",
    "vendor": "Flock Safety",
    "status": "FOIA / TPIA Requested",
    "focus": "ALPR contract, renewal timeline & data-sharing audit"
  },
  {
    "city": "Houston, TX",
    "vendor": "Flock Safety",
    "status": "FOIA / TPIA Requested",
    "focus": "ALPR contract, renewal timeline & data-sharing audit"
  },
  {
    "city": "San Diego, CA",
    "vendor": "Flock Safety",
    "status": "FOIA / CPRA Requested",
    "focus": "ALPR contract, renewal timeline & data-sharing audit"
  },
  {
    "city": "Los Angeles, CA",
    "vendor": "Flock Safety",
    "status": "FOIA / CPRA Requested",
    "focus": "ALPR contract, renewal timeline & data-sharing audit"
  },
  {
    "city": "San Jose, CA",
    "vendor": "Flock Safety",
    "status": "FOIA / CPRA Requested",
    "focus": "ALPR contract, renewal timeline & data-sharing audit"
  },
  {
    "city": "New York, NY",
    "vendor": "Flock Safety",
    "status": "FOIA / FOIL Requested",
    "focus": "ALPR contract, renewal timeline & data-sharing audit"
  },
  {
    "city": "Chicago, IL (UChicago)",
    "vendor": "Flock Safety",
    "status": "FOIA / Expanding",
    "focus": "ALPR contract review & campus outreach"
  },
  {
    "city": "Atlanta, GA",
    "vendor": "Flock Safety",
    "status": "FOIA Requested",
    "focus": "ALPR contract, renewal timeline & data-sharing audit"
  },
  {
    "city": "Indianapolis, IN",
    "vendor": "Flock Safety",
    "status": "FOIA Requested",
    "focus": "ALPR contract, renewal timeline & data-sharing audit"
  },
  {
    "city": "East Lansing, MI (MSU)",
    "vendor": "Flock Safety",
    "status": "Expanding",
    "focus": "Get Flock out — chapter outreach & records check"
  },
  {
    "city": "Boulder, CO (CU Boulder)",
    "vendor": "Flock Safety",
    "status": "Expanding",
    "focus": "Get Flock out — chapter outreach & records check"
  },
  {
    "city": "Richmond, VA (Univ. of Richmond)",
    "vendor": "Flock Safety",
    "status": "Expanding",
    "focus": "Get Flock out — chapter outreach & records check"
  },
  {
    "city": "Providence, RI (Brown Univ.)",
    "vendor": "Flock Safety",
    "status": "Expanding",
    "focus": "Get Flock out — chapter outreach & records check"
  },
  {
    "city": "Oxford, OH (Miami of Ohio)",
    "vendor": "Flock Safety",
    "status": "Expanding",
    "focus": "Get Flock out — chapter outreach & records check"
  }
];

export const FOIA_TEMPLATE = "Subject: Public Records Request — Automated License Plate Reader (ALPR) Contracts & Audit Logs\n\nTo the Records Custodian,\n\nPursuant to state public records law, I request electronic copies of:\n1. Any current or expired contracts, invoices, or amendments between your agency and Flock Group, Inc. (Flock Safety) or other ALPR vendors.\n2. Policies governing ALPR data retention, third-party sharing, and access permissions.\n3. Audit logs showing external agency searches over the past 12 months.\n\nPlease deliver records electronically to avoid copying fees. Thank you.";

export const ONBOARDING_KEY = "unwatched_onboarding";
