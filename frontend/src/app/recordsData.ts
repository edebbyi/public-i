export type RecordsRelease = {
  id: string;
  isSample: boolean;
  city: string;
  citySlug: string;
  release: string;
  range: string;
  total: number;
  counts: {
    immigration: number;
    federal: number;
    out_of_state: number;
    no_case_number: number;
  };
  weekly_immigration: number[];
  agencies: AgencyRecord[];
  reasons: Array<{ text: string; n: number }>;
  searches: SearchItem[];
  source: string;
  sourceDocument: string;
  sourceUrl: string;
  verifiedBy: string;
};

export type AgencyRecord = {
  name: string;
  slug: string;
  n: number;
  kind: string;
  base: string;
  aliases: string[];
  description: string;
  typicalReach: number;
  first: string;
  last: string;
  monthly: Array<{ month: string; n: number }>;
  noCaseNumber: number;
};

export type SearchItem = {
  id: string;
  date: string;
  dateIso: string;
  agency: string;
  agencySlug: string;
  reason: string;
  type: string;
  networks: number;
  hasCaseNumber: boolean;
  sourceRow: number;
  street: string;
};

export async function loadRecordsReleases(): Promise<RecordsRelease[]> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/records-releases.json`);
  if (!response.ok) throw new Error("Records releases could not be loaded");
  return (await response.json()) as RecordsRelease[];
}

export async function loadCityRelease(citySlug: string, releaseId?: string): Promise<RecordsRelease | undefined> {
  const releases = await loadRecordsReleases();
  return (
    releases.find(
      (release) => release.citySlug === citySlug && (!releaseId || release.id === releaseId),
    ) ?? releases[0]
  );
}
