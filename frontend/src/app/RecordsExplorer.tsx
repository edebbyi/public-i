import Papa from "papaparse";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import type { AppContext } from "./RootLayout";
import {
  loadCityRelease,
  loadRecordsReleases,
  type AgencyRecord,
  type RecordsRelease,
  type SearchItem,
} from "./recordsData";

type ExplorerProps = {
  citySlug: string;
  locale: AppContext["locale"];
  t: AppContext["t"];
};

function initialHashParams() {
  if (typeof window === "undefined") return new URLSearchParams();
  return new URLSearchParams(window.location.hash.slice(1));
}

const summaryFilters = [
  { key: "immigration", countKey: "immigration", dimension: "purpose" },
  { key: "federal", countKey: "federal", dimension: "agency" },
  { key: "out_of_state", countKey: "out_of_state", dimension: "agency" },
  { key: "no_case_number", countKey: "no_case_number", dimension: "documentation" },
] as const;

const VAGUE_REASON_TERMS = ["", "misc", "n/a", "other", "investigation", "general inquiry", "(no reason given)", "-", "test", "inv"];
const IMMIGRATION_REASON_TERMS = ["ice", "ero", "immigration", "deportation", "removal", "287(g)", "daca"];

export function reasonGroup(reason: string): "vague" | "immigration" | "routine" {
  const r = (reason ?? "").toLowerCase().trim();
  if (!r || VAGUE_REASON_TERMS.includes(r)) return "vague";
  if (IMMIGRATION_REASON_TERMS.some((t) => r.includes(t))) return "immigration";
  return "routine";
}

function downloadCsv(filename: string, searches: SearchItem[]) {
  const csv = Papa.unparse(
    searches.map(({ date, agency, reason, type, networks }) => ({
      date,
      agency,
      reason,
      type,
      networks_reached: networks,
    })),
  );
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function escapeXml(value: string) {
  return value.replace(
    /[<>&'"]/g,
    (character) =>
      ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[character] ??
      character,
  );
}

function downloadWeeklyChart({
  axisDates,
  busiestLabel,
  filename,
  meta,
  title,
  weekly,
}: {
  axisDates: string[];
  busiestLabel: string;
  filename: string;
  meta: string;
  title: string;
  weekly: number[];
}) {
  const width = 1200;
  const height = 675;
  const chartLeft = 64;
  const chartTop = 190;
  const chartWidth = width - chartLeft * 2;
  const chartHeight = 340;
  const gap = 12;
  const barWidth = (chartWidth - gap * (weekly.length - 1)) / weekly.length;
  const max = Math.max(1, ...weekly);
  const bars = weekly
    .map((value, index) => {
      const barHeight = (value / max) * chartHeight;
      const x = chartLeft + index * (barWidth + gap);
      const y = chartTop + chartHeight - barHeight;
      const countLabel =
        value > 0
          ? `<text x="${x + barWidth / 2}" y="${y - 12}" text-anchor="middle" class="count">${value}</text>`
          : "";
      return `${countLabel}<rect x="${x}" y="${y}" width="${barWidth}" height="${barHeight}" rx="8" fill="#0a1a36"/>`;
    })
    .join("");
  const labels = axisDates
    .map((label, index) => {
      const x = chartLeft + (index / Math.max(1, axisDates.length - 1)) * chartWidth;
      const anchor = index === 0 ? "start" : index === axisDates.length - 1 ? "end" : "middle";
      return `<text x="${x}" y="${chartTop + chartHeight + 42}" text-anchor="${anchor}" class="axis">${escapeXml(label)}</text>`;
    })
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <style>
      text { font-family: Inter, Arial, sans-serif; fill: #0a1a36; }
      .title { font-size: 42px; font-weight: 750; letter-spacing: -1px; }
      .meta { font-size: 20px; fill: rgba(10,26,54,.68); }
      .busiest { font-size: 18px; font-weight: 700; }
      .axis { font-size: 17px; fill: rgba(10,26,54,.68); }
      .count { font-size: 15px; font-weight: 800; }
      .brand { font-size: 17px; font-weight: 850; }
    </style>
    <rect width="${width}" height="${height}" rx="28" fill="#f7f5f0"/>
    <text x="${chartLeft}" y="72" class="title">${escapeXml(title)}</text>
    <text x="${chartLeft}" y="110" class="meta">${escapeXml(meta)}</text>
    <text x="${width - chartLeft}" y="72" text-anchor="end" class="busiest">${escapeXml(busiestLabel)}</text>
    <line x1="${chartLeft}" y1="${chartTop + chartHeight}" x2="${width - chartLeft}" y2="${chartTop + chartHeight}" stroke="rgba(10,26,54,.22)"/>
    ${bars}
    ${labels}
    <text x="${chartLeft}" y="${height - 42}" class="brand">unwatched</text>
  </svg>`;
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function FilterControls({
  release,
  counts,
  total,
  selectedFilters,
  setSelectedFilters,
  timeRange,
  setTimeRange,
  customStart,
  setCustomStart,
  customEnd,
  setCustomEnd,
  t,
}: {
  release: RecordsRelease;
  counts: {
    immigration: number;
    federal: number;
    out_of_state: number;
    other_michigan: number;
    city_police: number;
    no_case_number: number;
  };
  total: number;
  selectedFilters: Set<string>;
  setSelectedFilters: (next: Set<string>) => void;
  timeRange: "30" | "all" | "custom";
  setTimeRange: (value: "30" | "all" | "custom") => void;
  customStart: string;
  setCustomStart: (value: string) => void;
  customEnd: string;
  setCustomEnd: (value: string) => void;
  t: AppContext["t"];
}) {
  const toggle = (key: string) => {
    const next = new Set(selectedFilters);
    next.has(key) ? next.delete(key) : next.add(key);
    setSelectedFilters(next);
  };
  return (
    <div className="filter-controls">
      <fieldset>
        <legend>{t.searchPurpose}</legend>
        <label>
          <input
            checked={selectedFilters.has("immigration")}
            onChange={() => toggle("immigration")}
            type="checkbox"
          />
          <span>{t.typeImmigration}</span>
          <b>{counts.immigration}</b>
        </label>
        <label>
          <input
            checked={selectedFilters.has("other_reason")}
            onChange={() => toggle("other_reason")}
            type="checkbox"
          />
          <span>{t.otherReasons}</span>
          <b>{total - counts.immigration}</b>
        </label>
      </fieldset>
      <fieldset>
        <legend>{t.whoSearchedFilter}</legend>
        <label>
          <input
            checked={selectedFilters.has("federal")}
            onChange={() => toggle("federal")}
            type="checkbox"
          />
          <span>{t.typeFederal}</span>
          <b>{counts.federal}</b>
        </label>
        <label>
          <input
            checked={selectedFilters.has("out_of_state")}
            onChange={() => toggle("out_of_state")}
            type="checkbox"
          />
          <span>{t.typeOutOfState}</span>
          <b>{counts.out_of_state}</b>
        </label>
        <label>
          <input
            checked={selectedFilters.has("other_michigan")}
            onChange={() => toggle("other_michigan")}
            type="checkbox"
          />
          <span>{t.otherMichiganPolice}</span>
          <b>{counts.other_michigan}</b>
        </label>
        <label>
          <input
            checked={selectedFilters.has("city_police")}
            onChange={() => toggle("city_police")}
            type="checkbox"
          />
          <span>{t.cityPolice}</span>
          <b>{counts.city_police}</b>
        </label>
      </fieldset>
      <fieldset>
        <legend>{t.documentation}</legend>
        <label>
          <input
            checked={selectedFilters.has("no_case_number")}
            onChange={() => toggle("no_case_number")}
            type="checkbox"
          />
          <span>{t.typeNoCase}</span>
          <b>{counts.no_case_number}</b>
        </label>
        <label>
          <input
            checked={selectedFilters.has("case_provided")}
            onChange={() => toggle("case_provided")}
            type="checkbox"
          />
          <span>{t.caseProvided}</span>
          <b>{total - counts.no_case_number}</b>
        </label>
      </fieldset>
      <fieldset>
        <legend>{t.when}</legend>
        <div className="choice-chips">
          <button
            className={timeRange === "30" ? "selected" : ""}
            onClick={() => setTimeRange("30")}
            type="button"
          >
            {t.last30Days}
          </button>
          <button
            className={timeRange === "all" ? "selected" : ""}
            onClick={() => setTimeRange("all")}
            type="button"
          >
            {t.wholeRelease}
          </button>
          <button
            className={timeRange === "custom" ? "selected" : ""}
            onClick={() => setTimeRange("custom")}
            type="button"
          >
            {t.pickDates}
          </button>
        </div>
        {timeRange === "custom" && (
          <div className="custom-dates">
            <label>
              <span>{t.fromDate}</span>
              <input
                onChange={(event) => setCustomStart(event.target.value)}
                type="date"
                value={customStart}
              />
            </label>
            <label>
              <span>{t.toDate}</span>
              <input
                onChange={(event) => setCustomEnd(event.target.value)}
                type="date"
                value={customEnd}
              />
            </label>
          </div>
        )}
      </fieldset>
    </div>
  );
}

function WeeklyChart({
  release,
  searches,
  t,
}: {
  release: RecordsRelease;
  searches: SearchItem[];
  t: AppContext["t"];
}) {
  const weekCount = release.weekly_immigration.length;
  const allDates = release.searches.map((search) => Date.parse(`${search.dateIso}T00:00:00Z`));
  const firstDate = Math.min(...allDates);
  const lastDate = Math.max(...allDates);
  const bucketSize = Math.max(1, Math.ceil((lastDate - firstDate + 1) / weekCount));
  const weekly = Array.from({ length: weekCount }, () => 0);
  searches.forEach((search) => {
    const date = Date.parse(`${search.dateIso}T00:00:00Z`);
    const index = Math.min(weekCount - 1, Math.floor((date - firstDate) / bucketSize));
    weekly[index] += 1;
  });
  const peak = Math.max(...weekly);
  const peakIndex = weekly.indexOf(peak);
  const dateLabel = (date: number) =>
    new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" }).format(date);
  const axisDates = [0, 1 / 3, 2 / 3, 1].map((position) =>
    dateLabel(firstDate + (lastDate - firstDate) * position),
  );
  const peakDate = dateLabel(firstDate + peakIndex * bucketSize);
  return (
    <article className="records-card weekly-card">
      <header>
        <h2>{t.searchesPerWeek}</h2>
        <div className="chart-actions">
          <span>
            {t.busiestWeek}: {peak}
          </span>
          <button
            onClick={() =>
              downloadWeeklyChart({
                axisDates,
                busiestLabel: `${t.busiestWeek}: ${peakDate} · ${peak}`,
                filename: `${release.id}-searches-per-week.svg`,
                meta: `${release.city} · ${searches.length} ${t.searches} · ${release.range}`,
                title: t.searchesPerWeek,
                weekly,
              })
            }
            type="button"
          >
            ↓ {t.downloadChart}
          </button>
        </div>
      </header>
      <div className="week-bars" aria-label={`${t.searchesPerWeek}: ${weekly.join(", ")}`}>
        {weekly.map((value, index) => (
          <span
            className={index === peakIndex ? "peak" : ""}
            key={`${index}-${value}`}
            style={{ height: `${peak === 0 ? 0 : Math.max(4, (value / peak) * 100)}%` }}
            title={`${value}`}
          />
        ))}
      </div>
      <footer>
        {axisDates.map((label, index) => (
          <span key={`${label}-${index}`}>{label}</span>
        ))}
      </footer>
      <p>
        <b>{t.busiestWeek}:</b> {peakDate}, with {peak} searches.
      </p>
    </article>
  );
}

function AgencyRanking({
  agencies,
  basePath,
  t,
}: {
  agencies: AgencyRecord[];
  basePath: string;
  t: AppContext["t"];
}) {
  const max = Math.max(1, ...agencies.map((agency) => agency.n));
  return (
    <article className="records-card ranking-card">
      <h2>{t.whoSearched}</h2>
      <div aria-label={t.whoSearched} className="agency-ranking-list" tabIndex={0}>
        {agencies.map((agency) => (
          <Link key={agency.slug} to={`${basePath}/agency/${agency.slug}`}>
            <div>
              <strong>{agency.name}</strong>
              <b>{agency.n}</b>
            </div>
            <span>
              <i style={{ width: `${(agency.n / max) * 100}%` }} />
            </span>
            <small>
              {agency.kind} · {t.viewProfile} →
            </small>
          </Link>
        ))}
        {agencies.length === 0 && <p className="card-empty">{t.noSearchResults}</p>}
      </div>
    </article>
  );
}

function ReasonsCard({
  searches,
  selectedFilters,
  setSelectedFilters,
  t,
}: {
  searches: SearchItem[];
  selectedFilters: Set<string>;
  setSelectedFilters: (next: Set<string>) => void;
  t: AppContext["t"];
}) {
  const toggle = (key: string) => {
    const next = new Set(selectedFilters);
    next.has(key) ? next.delete(key) : next.add(key);
    setSelectedFilters(next);
  };

  const vagueSearches = searches.filter((s) => reasonGroup(s.reason) === "vague");
  const immigrationSearches = searches.filter((s) => reasonGroup(s.reason) === "immigration");
  const routineSearches = searches.filter((s) => reasonGroup(s.reason) === "routine");

  const topReasons = (list: SearchItem[], n = 5) => {
    const counts = new Map<string, number>();
    list.forEach((s) => counts.set(s.reason || "(none)", (counts.get(s.reason || "(none)") ?? 0) + 1));
    return [...counts].sort((a, b) => b[1] - a[1]).slice(0, n);
  };

  const groups = [
    {
      key: "reason_vague",
      label: "No clear reason",
      sub: "Blank, 'misc', 'N/A', or vague",
      count: vagueSearches.length,
      reasons: topReasons(vagueSearches),
      variant: "vague" as const,
    },
    {
      key: "reason_immigration",
      label: "Immigration-related",
      sub: "ICE, ERO, deportation, removal",
      count: immigrationSearches.length,
      reasons: topReasons(immigrationSearches),
      variant: "immigration" as const,
    },
    {
      key: "reason_routine",
      label: "Routine",
      sub: "Warrant, stolen vehicle, traffic stop…",
      count: routineSearches.length,
      reasons: topReasons(routineSearches),
      variant: "routine" as const,
    },
  ];

  return (
    <article className="records-card reasons-card">
      <h2>Reasons given</h2>
      <p className="reasons-hint">Click a group to filter the search list below.</p>
      <div className="reason-groups">
        {groups.map((g) => (
          <button
            className={`reason-group reason-group--${g.variant}${selectedFilters.has(g.key) ? " active" : ""}`}
            key={g.key}
            onClick={() => toggle(g.key)}
            type="button"
          >
            <div className="reason-group-top">
              <strong>{g.count}</strong>
              <span className="reason-group-label">{g.label}</span>
            </div>
            <p className="reason-group-sub">{g.sub}</p>
            {g.reasons.length > 0 && (
              <ul className="reason-group-examples">
                {g.reasons.map(([text, n]) => (
                  <li key={text}>"{text}" · {n}</li>
                ))}
              </ul>
            )}
            {g.count === 0 && <p className="card-empty" style={{ fontSize: "11px" }}>None in current filter</p>}
          </button>
        ))}
      </div>
    </article>
  );
}

function SearchResults({
  searches,
  basePath,
  releaseCount,
  t,
}: {
  searches: SearchItem[];
  basePath: string;
  releaseCount: number;
  t: AppContext["t"];
}) {
  return (
    <section className="search-results">
      <header>
        <h2>{t.eachSearch}</h2>
        <span>
          {t.newestFirst} · {releaseCount}
        </span>
      </header>
      <div className="search-table">
        <div className="table-head">
          <span>{t.date}</span>
          <span>{t.agency}</span>
          <span>{t.reason}</span>
          <span>{t.type}</span>
          <span>{t.networksReached}</span>
        </div>
        <div className="search-table-scroll">
          {searches.map((search) => (
            <article key={search.id}>
              <time>{search.date}</time>
              <Link to={`${basePath}/agency/${search.agencySlug}`}>{search.agency}</Link>
              <p>
                <small>{t.reason}</small>"{search.reason}"
                <Link className="source-entry-link" to={`${basePath}/search/${search.id}`}>
                  {t.viewSourceEntry} →
                </Link>
              </p>
              <span className="urgent-tag">{search.type}</span>
              <b>{search.networks.toLocaleString()}</b>
            </article>
          ))}
          {searches.length === 0 && <p className="no-search-results">{t.noSearchResults}</p>}
        </div>
      </div>
    </section>
  );
}

export function RecordsExplorer({ citySlug, locale, t }: ExplorerProps) {
  const [releases, setReleases] = useState<RecordsRelease[]>([]);
  const [releaseId, setReleaseId] = useState("");
  const [selectedFilters, setSelectedFilters] = useState(
    () => new Set((initialHashParams().get("filters") ?? "immigration").split(",").filter(Boolean)),
  );
  const [timeRange, setTimeRange] = useState<"30" | "all" | "custom">(() => {
    const value = initialHashParams().get("when");
    return value === "30" || value === "custom" ? value : "all";
  });
  const [customStart, setCustomStart] = useState(() => initialHashParams().get("from") ?? "");
  const [customEnd, setCustomEnd] = useState(() => initialHashParams().get("to") ?? "");
  useEffect(() => {
    loadRecordsReleases()
      .then((all) => {
        const cityReleases = all.filter((release) => release.citySlug === citySlug);
        const availableReleases = cityReleases.length > 0 ? cityReleases : all;
        setReleases(availableReleases);
        setReleaseId(availableReleases[0]?.id ?? "");
      })
      .catch(() => {
        setReleases([]);
      });
  }, [citySlug]);

  useEffect(() => {
    const params = new URLSearchParams();
    params.set("filters", [...selectedFilters].join(","));
    if (timeRange !== "all") params.set("when", timeRange);
    if (customStart) params.set("from", customStart);
    if (customEnd) params.set("to", customEnd);
    const hash = params.toString();
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}${hash ? `#${hash}` : ""}`,
    );
  }, [customEnd, customStart, selectedFilters, timeRange]);

  const release = releases.find((item) => item.id === releaseId);

  const filteredSearches = useMemo(() => {
    if (!release) return [];
    const purposeFilters = ["immigration", "other_reason"].filter((key) =>
      selectedFilters.has(key),
    );
    const agencyFilters = ["federal", "out_of_state", "other_michigan", "city_police"].filter(
      (key) => selectedFilters.has(key),
    );
    const documentationFilters = ["no_case_number", "case_provided"].filter((key) =>
      selectedFilters.has(key),
    );
    const reasonFilters = ["reason_vague", "reason_immigration", "reason_routine"].filter((key) =>
      selectedFilters.has(key),
    );
    const latestRecordTime = Math.max(
      ...release.searches.map((search) => Date.parse(`${search.dateIso}T00:00:00Z`)),
    );
    const thirtyDayCutoff = latestRecordTime - 29 * 24 * 60 * 60 * 1000;
    return release.searches.filter((search) => {
      const agency = release.agencies.find((item) => item.slug === search.agencySlug);
      const isImmigration = search.type.toLowerCase() === "immigration";
      const purposeMatch =
        purposeFilters.length === 0 ||
        (purposeFilters.includes("immigration") && isImmigration) ||
        (purposeFilters.includes("other_reason") && !isImmigration);
      const agencyMatch =
        agencyFilters.length === 0 ||
        (agencyFilters.includes("federal") && agency?.kind === "Federal") ||
        (agencyFilters.includes("out_of_state") && agency?.kind === "Out-of-state police") ||
        (agencyFilters.includes("other_michigan") && agency?.kind === "Local police") ||
        (agencyFilters.includes("city_police") && agency?.name.includes(release.city));
      const documentationMatch =
        documentationFilters.length === 0 ||
        (documentationFilters.includes("no_case_number") && !search.hasCaseNumber) ||
        (documentationFilters.includes("case_provided") && search.hasCaseNumber);
      const searchTime = Date.parse(`${search.dateIso}T00:00:00Z`);
      const timeMatch =
        timeRange === "all" ||
        (timeRange === "30" && searchTime >= thirtyDayCutoff) ||
        (timeRange === "custom" &&
          (!customStart || search.dateIso >= customStart) &&
          (!customEnd || search.dateIso <= customEnd));
      const group = reasonGroup(search.reason);
      const reasonMatch =
        reasonFilters.length === 0 ||
        (reasonFilters.includes("reason_vague") && group === "vague") ||
        (reasonFilters.includes("reason_immigration") && group === "immigration") ||
        (reasonFilters.includes("reason_routine") && group === "routine");
      return purposeMatch && agencyMatch && documentationMatch && timeMatch && reasonMatch;
    });
  }, [customEnd, customStart, release, selectedFilters, timeRange]);

  if (releases.length === 0) {
    return (
      <section className="shell records-empty">
        <h1>{t.recordsTitle}</h1>
        <p>{t.noSearchDataTitle}</p>
        <p style={{ marginTop: "12px", color: "var(--muted)", fontSize: "14px" }}>
          {/* TODO: Wire up records-releases.json once audit pipeline produces it */}
          Records will appear here after the audit pipeline runs and produces a records-releases.json file.
        </p>
      </section>
    );
  }

  if (!release) {
    return (
      <section className="shell records-empty">
        <h1>{t.recordsTitle}</h1>
        <p>{t.noSearchDataTitle}</p>
      </section>
    );
  }

  const basePath = `/${locale}/${citySlug}/records`;
  const headlineCount = filteredSearches.length;
  const headlineTail = selectedFilters.has("immigration")
    ? t.searchHeadlineTail
    : selectedFilters.has("federal")
      ? t.federalHeadlineTail
      : selectedFilters.has("out_of_state")
        ? t.outOfStateHeadlineTail
        : selectedFilters.has("no_case_number")
          ? t.noCaseHeadlineTail
          : t.filteredHeadlineTail;
  const headlineRange =
    timeRange === "all"
      ? release.range
      : timeRange === "30"
        ? t.last30Days
        : `${customStart || "…"} – ${customEnd || "…"}`;
  const filteredAgencies = release.agencies
    .map((agency) => ({
      ...agency,
      n: filteredSearches.filter((search) => search.agencySlug === agency.slug).length,
    }))
    .filter((agency) => agency.n > 0)
    .sort((a, b) => b.n - a.n);
  const filteredCounts = {
    immigration: filteredSearches.filter((search) => search.type.toLowerCase() === "immigration")
      .length,
    federal: filteredSearches.filter(
      (search) =>
        release.agencies.find((agency) => agency.slug === search.agencySlug)?.kind === "Federal",
    ).length,
    out_of_state: filteredSearches.filter(
      (search) =>
        release.agencies.find((agency) => agency.slug === search.agencySlug)?.kind ===
        "Out-of-state police",
    ).length,
    other_michigan: filteredSearches.filter(
      (search) =>
        release.agencies.find((agency) => agency.slug === search.agencySlug)?.kind ===
        "Local police",
    ).length,
    city_police: filteredSearches.filter((search) =>
      release.agencies
        .find((agency) => agency.slug === search.agencySlug)
        ?.name.includes(release.city),
    ).length,
    no_case_number: filteredSearches.filter((search) => !search.hasCaseNumber).length,
    reason_vague: filteredSearches.filter((s) => reasonGroup(s.reason) === "vague").length,
    reason_immigration: filteredSearches.filter((s) => reasonGroup(s.reason) === "immigration").length,
    reason_routine: filteredSearches.filter((s) => reasonGroup(s.reason) === "routine").length,
  };
  return (
    <>
      <section className="shell records-explorer">
        <aside className="records-sidebar">
          <label className="release-select">
            <span>{t.recordsRelease}</span>
            <select onChange={(event) => setReleaseId(event.target.value)} value={release.id}>
              {releases.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.release} · {item.city} PD
                </option>
              ))}
            </select>
          </label>
          <FilterControls
            counts={filteredCounts}
            customEnd={customEnd}
            customStart={customStart}
            release={release}
            selectedFilters={selectedFilters}
            setCustomEnd={setCustomEnd}
            setCustomStart={setCustomStart}
            setSelectedFilters={setSelectedFilters}
            setTimeRange={setTimeRange}
            t={t}
            timeRange={timeRange}
            total={filteredSearches.length}
          />
          <div className="privacy-note">
            <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16" xmlns="http://www.w3.org/2000/svg">
              <path d="M8 1L2 3.5V8c0 3 2.5 5.5 6 7 3.5-1.5 6-4 6-7V3.5L8 1z" stroke="currentColor" strokeWidth="1.5"/>
            </svg>
            <p>{t.privateSearch}</p>
          </div>
        </aside>

        <main className="records-main">
          <div className="records-title">
            <div>
              <p>{t.searchedCityCameras.replace("{city}", release.city)}</p>
              <h1>
                <span>
                  {headlineCount} of {release.total}
                </span>{" "}
                {headlineTail}, {headlineRange}.
              </h1>
            </div>
            <label className="mobile-release">
              <span>{t.recordsRelease}</span>
              <select onChange={(event) => setReleaseId(event.target.value)} value={release.id}>
                {releases.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.release}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <section className="inline-filters">
            <h2>{t.filters}</h2>
            <FilterControls
              counts={filteredCounts}
              customEnd={customEnd}
              customStart={customStart}
              release={release}
              selectedFilters={selectedFilters}
              setCustomEnd={setCustomEnd}
              setCustomStart={setCustomStart}
              setSelectedFilters={setSelectedFilters}
              setTimeRange={setTimeRange}
              t={t}
              timeRange={timeRange}
              total={filteredSearches.length}
            />
          </section>

          <div className="records-actions">
            <div className="count-chips">
              {summaryFilters.map(({ key, countKey }) => (
                <button
                  className={key === "immigration" ? "urgent" : ""}
                  key={key}
                  onClick={() => {
                    const next = new Set(selectedFilters);
                    next.has(key) ? next.delete(key) : next.add(key);
                    setSelectedFilters(next);
                  }}
                  type="button"
                >
                  {key === "immigration"
                    ? t.typeImmigration
                    : key === "federal"
                      ? t.typeFederal
                      : key === "out_of_state"
                        ? t.typeOutOfState
                        : t.typeNoCase}{" "}
                  · {filteredCounts[countKey]}
                </button>
              ))}
            </div>
            <button
              className="download-top"
              onClick={() => downloadCsv(`${release.id}.csv`, filteredSearches)}
              type="button"
            >
              ↓ {t.downloadThese.replace("{count}", String(headlineCount))}
            </button>
          </div>

          <div className="active-filters">
            {[...selectedFilters].map((filter) => (
              <button
                key={filter}
                onClick={() =>
                  setSelectedFilters(
                    new Set([...selectedFilters].filter((item) => item !== filter)),
                  )
                }
                type="button"
              >
                {filter === "immigration"
                  ? t.typeImmigration
                  : filter === "federal"
                    ? t.typeFederal
                    : filter === "out_of_state"
                      ? t.typeOutOfState
                      : filter === "no_case_number"
                        ? t.typeNoCase
                        : filter === "reason_vague"
                          ? "No clear reason"
                          : filter === "reason_immigration"
                            ? "Immigration-related reasons"
                            : filter === "reason_routine"
                              ? "Routine reasons"
                              : filter}{" "}
                ×
              </button>
            ))}
            {timeRange !== "all" && (
              <button onClick={() => setTimeRange("all")} type="button">
                {timeRange === "30" ? t.last30Days : `${customStart || "…"} – ${customEnd || "…"}`}{" "}
                ×
              </button>
            )}
          </div>

          <WeeklyChart release={release} searches={filteredSearches} t={t} />
          <div className="records-pair">
            <AgencyRanking agencies={filteredAgencies} basePath={basePath} t={t} />
            <ReasonsCard
              searches={filteredSearches}
              selectedFilters={selectedFilters}
              setSelectedFilters={setSelectedFilters}
              t={t}
            />
          </div>
          <SearchResults
            basePath={basePath}
            releaseCount={headlineCount}
            searches={filteredSearches}
            t={t}
          />
          <button
            className="mobile-download"
            onClick={() => downloadCsv(`${release.id}.csv`, filteredSearches)}
            type="button"
          >
            ↓ {t.downloadThese.replace("{count}", String(headlineCount))}
          </button>
          <p className="records-source">Source: {release.source}</p>
        </main>
      </section>
    </>
  );
}

export function AgencyProfile({
  agencySlug,
  citySlug,
  locale,
  t,
}: ExplorerProps & { agencySlug: string }) {
  const [release, setRelease] = useState<RecordsRelease | undefined>();
  useEffect(() => {
    loadCityRelease(citySlug)
      .then(setRelease)
      .catch(() => setRelease(undefined));
  }, [citySlug]);
  if (!release) return null;
  const agency = release.agencies.find((item) => item.slug === agencySlug);
  if (!agency) return null;
  const searches = release.searches.filter((search) => search.agencySlug === agency.slug);
  const basePath = `/${locale}/${citySlug}/records`;
  const maxMonth = Math.max(...agency.monthly.map((month) => month.n));

  return (
    <section className="shell agency-profile">
      <Link className="agency-back" to={basePath}>
        ← {t.allSearches}
      </Link>
      <span className="urgent-tag">
        {agency.kind} · {t.typeImmigration}
      </span>
      <h1>{agency.name}</h1>
      <p className="agency-description">
        {agency.description} Searched {release.city}&apos;s cameras through a nationwide sharing network.
      </p>
      <div className="agency-stats">
        <article className="primary">
          <strong>{agency.n}</strong>
          <span>{t.importedSearches}</span>
        </article>
        <article>
          <strong>{agency.typicalReach.toLocaleString()}</strong>
          <span>{t.typicalReach}</span>
        </article>
        <article>
          <strong>{agency.first}</strong>
          <span>{t.firstInRelease}</span>
        </article>
        <article>
          <strong>{agency.last}</strong>
          <span>{t.mostRecent}</span>
        </article>
      </div>
      <article className="profile-card">
        <h2>{t.byMonth}</h2>
        {agency.monthly.map((month) => (
          <div className="month-row" key={month.month}>
            <span>{month.month}</span>
            <i>
              <b style={{ width: `${(month.n / maxMonth) * 100}%` }} />
            </i>
            <strong>{month.n}</strong>
          </div>
        ))}
      </article>
      <ReasonsCard
        searches={searches}
        selectedFilters={new Set()}
        setSelectedFilters={() => undefined}
        t={t}
      />
      <article className="hits-empty">
        <h2>{t.whereAgencyHits}</h2>
        <p>{t.agencyHitsUnavailable}</p>
        <a href={`mailto:hello@unwatched.example?subject=Hit locations for ${agency.name}`}>
          {t.requestHitLocations} →
        </a>
      </article>
      <SearchResults
        basePath={basePath}
        releaseCount={agency.n}
        searches={searches}
        t={t}
      />
      <div className="agency-actions">
        <button
          className="button primary"
          onClick={() =>
            navigator.share?.({
              title: agency.name,
              text: `${agency.n} ${t.importedSearches} · ${window.location.href}`,
            })
          }
          type="button"
        >
          {t.shareFinding}
        </button>
        <button
          className="button secondary"
          onClick={() => downloadCsv(`${agency.slug}.csv`, searches)}
          type="button"
        >
          {t.downloadCsv}
        </button>
      </div>
    </section>
  );
}

export function SearchRecordDetail({
  searchId,
  citySlug,
  locale,
  t,
}: ExplorerProps & { searchId: string }) {
  const [release, setRelease] = useState<RecordsRelease | undefined>();
  useEffect(() => {
    loadCityRelease(citySlug)
      .then(setRelease)
      .catch(() => setRelease(undefined));
  }, [citySlug]);
  if (!release) return null;
  const search = release.searches.find((item) => item.id === searchId);
  if (!search) return null;
  const agency = release.agencies.find((item) => item.slug === search.agencySlug);
  const basePath = `/${locale}/${citySlug}/records`;
  const sourceUrl = release.sourceUrl.startsWith("/")
    ? `${import.meta.env.BASE_URL}${release.sourceUrl.slice(1)}`
    : release.sourceUrl;

  return (
    <section className="shell source-detail">
      <Link className="agency-back" to={basePath}>
        ← {t.backToResults}
      </Link>
      <p className="eyebrow">{t.sourceEntry}</p>
      <h1>
        {search.agency} · {search.date}
      </h1>
      <p className="source-detail-intro">{t.privacyRedaction}</p>

      <div className="source-detail-grid">
        <article className="source-finding">
          <p className="eyebrow">{t.normalizedFinding}</p>
          <dl>
            <div>
              <dt>{t.agency}</dt>
              <dd>{search.agency}</dd>
            </div>
            <div>
              <dt>{t.type}</dt>
              <dd>
                <span className="urgent-tag">{search.type}</span>
              </dd>
            </div>
            <div>
              <dt>{t.reason}</dt>
              <dd>&quot;{search.reason}&quot;</dd>
            </div>
            <div>
              <dt>{t.networksReached}</dt>
              <dd>{search.networks.toLocaleString()}</dd>
            </div>
          </dl>
        </article>

        <article className="released-entry">
          <p className="eyebrow">{t.releasedEntry}</p>
          <blockquote>
            {search.date} · {search.agency} · &quot;{search.reason}&quot; · {search.type} ·{" "}
            {search.networks.toLocaleString()} networks
          </blockquote>
          <p>{agency?.description}</p>
        </article>
      </div>

      <article className="source-metadata">
        <div>
          <span>{t.sourceDocumentLabel}</span>
          <strong>{release.sourceDocument}</strong>
        </div>
        <div>
          <span>{t.sourceRow}</span>
          <strong>{search.sourceRow.toLocaleString()}</strong>
        </div>
        <div>
          <span>{t.verification}</span>
          <strong>{release.verifiedBy}</strong>
        </div>
        <a href={sourceUrl} rel="noreferrer" target="_blank">
          {t.openSourceDataset} ↗
        </a>
      </article>
    </section>
  );
}
