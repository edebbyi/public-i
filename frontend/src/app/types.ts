// Types matching the public_feed.json structure produced by scripts/build_feed.py

export type LocalizedString = {
  en?: string;
  es?: string;
  ar?: string;
  ht?: string;
};

export type CityInfo = {
  name: string;
  state: string;
  display_name: string;
};

export type LeadStat = {
  kind: string;
  count: number;
  total_searches: number;
  date_range: string;
  agencies: string[];
};

export type Totals = {
  cameras: number;
  immigration_searches: number;
  federal_searches: number;
  out_of_state_searches: number;
  unjustified_searches: number;
  agenda_items: number;
};

export type Landmark = {
  id: string;
  kind: string;
  radius_m: number;
  label: LocalizedString;
  camera_count: number;
  nearest_m: number;
  operators: string[];
};

export type FindingBreakdown = {
  by_agency?: Record<string, number>;
  by_month?: Record<string, number>;
  terms?: Record<string, number>;
  by_location?: Record<string, number>;
  networks_searched_median?: number;
};

export type Finding = {
  id: string;
  event_type: string;
  risk_level: string;
  body: string;
  source_file: string;
  agency: string;
  count: number;
  total_searches: number;
  date_range: string;
  summaries: LocalizedString;
  breakdown: FindingBreakdown;
  cards: LocalizedString;
};

export type Alert = {
  id: string;
  kind: string;
  body: string;
  date?: string;
  days_until?: number;
  action?: string;
  ask?: string;
  proposal?: {
    title?: LocalizedString | string;
    cost?: string;
    term?: string;
    summary?: LocalizedString | string;
  };
};

export type NextMeeting = {
  date: string;
  time?: string;
  body: string;
  location?: LocalizedString | string;
  agenda_url?: string;
};

export type WatchItem = {
  id: string;
  kind: string;
  label: LocalizedString | string;
  detail?: LocalizedString | string;
};

export type CallTarget = {
  name: string;
  title?: string;
  phone?: string;
};

export type Voice = {
  id: string;
  quote: LocalizedString | string;
  attribution?: string;
};

export type Cards = {
  map?: string;
  [key: string]: string | undefined;
};

export type CameraPoint = {
  lat: number;
  lng: number;
  operator: string;
};

export type HistoricalVote = {
  date: string;
  date_display: string;
  body: string;
  body_id?: string;
  title: string;
  result: "win" | "loss";
  summaries: LocalizedString;
  notable_no_votes?: string[];
  source?: string;
  proposal_url?: string;
  proposal_coming_soon?: boolean;
  _needs_vote_verification?: boolean;
};

export type PublicFeed = {
  generated_at: string;
  city_id: string;
  sample: boolean;
  city: CityInfo;
  bbox?: [number, number, number, number];
  cameras?: CameraPoint[];
  languages: string[];
  bodies: Record<string, LocalizedString>;
  lead: LeadStat;
  totals: Totals;
  camera_operators: string[];
  landmarks: Landmark[];
  findings: Finding[];
  alerts: Alert[];
  next_meeting?: NextMeeting;
  watch?: WatchItem[];
  placement?: unknown;
  partners?: unknown;
  tips?: unknown;
  voices?: Voice[];
  call_script?: LocalizedString;
  call_script_support?: LocalizedString;
  call_targets?: CallTarget[];
  historical_votes?: HistoricalVote[];
  cards?: Cards;
  sources?: unknown;
  external_map_url?: string;
  site_url?: string;
};
