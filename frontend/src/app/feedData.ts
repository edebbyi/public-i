import type { PublicFeed } from "./types";

export type CityMeta = {
  id: string;
  name: string;
  display_name: string;
  languages: string[];
  cameras: number;
  sample?: boolean;
  lead?: {
    kind: string;
    count: number;
    total_searches: number;
    date_range: string;
    agencies: string[];
  };
  next_vote?: {
    date: string;
    days_until: number;
    action: string;
    ask: string;
  };
  alerts?: number;
};

type CitiesJson = {
  site?: unknown;
  cities: CityMeta[];
};

export async function fetchCities(): Promise<CityMeta[]> {
  const r = await fetch("./cities.json");
  if (!r.ok) throw new Error("cities.json not found");
  const data: CitiesJson = await r.json();
  // cities.json has a wrapper object with a "cities" array
  if (Array.isArray(data)) return data as CityMeta[];
  if (data.cities) return data.cities;
  return [];
}

export async function fetchFeed(cityId: string): Promise<PublicFeed> {
  const r = await fetch(`./data/${cityId}/public_feed.json`);
  if (!r.ok) throw new Error(`Feed not found for ${cityId}`);
  return r.json();
}
