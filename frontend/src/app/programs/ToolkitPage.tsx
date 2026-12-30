import { useEffect, useMemo, useRef, useState } from "react";
import {
  MAP_DATA,
  STATE_LAWS,
  STATUS_COLORS,
  STATUS_TEXT,
  TALKING_POINTS,
  TALKING_POINT_LABELS,
  addDays,
  type CamStatus,
  type MapRow,
} from "./toolkitData";

/* ---------------------------------------------------------------------------
   Toolkit: FOIA generator, ALPR map and dashboard, comment builder, flyer.

   Two deliberate changes from the standalone page, both so that nothing a
   visitor does here reaches a third party:

   - Leaflet and Chart.js were loaded from unpkg and jsdelivr. Leaflet now
     comes from the project's own dependency, lazily, exactly as pages.tsx
     loads it; the bar chart is drawn as plain SVG, so Chart.js is gone
     altogether rather than added to the bundle.
   - The basemap was CARTO. It is now OpenStreetMap, the provider this site
     already uses for its city maps.

   The CSV you upload is read in the browser with FileReader and never sent
   anywhere.
   --------------------------------------------------------------------------- */

const TOOLS = [
  { key: "foia", label: "FOIA generator" },
  { key: "map", label: "ALPR map" },
  { key: "comment", label: "Public comment" },
  { key: "flyer", label: "Flyer maker" },
] as const;

type ToolKey = (typeof TOOLS)[number]["key"];

function today() {
  return new Date().toISOString().split("T")[0];
}

export function ToolkitPage() {
  const [tool, setTool] = useState<ToolKey>("foia");

  return (
    <>
      <section className="shell page-heading">
        <p className="eyebrow">Toolkit</p>
        <h1>Everything you need to file.</h1>
        <p>
          Four tools that run entirely in your browser. Nothing you type or upload here
          is sent to us or to anyone else.
        </p>
      </section>

      <section className="shell community-section">
        <div className="points-tabs">
          {TOOLS.map((t) => (
            <button
              className={`tab-btn${tool === t.key ? " active" : ""}`}
              key={t.key}
              onClick={() => setTool(t.key)}
              type="button"
            >
              {t.label}
            </button>
          ))}
        </div>

        {tool === "foia" && <FoiaTool />}
        {tool === "map" && <MapTool />}
        {tool === "comment" && <CommentTool />}
        {tool === "flyer" && <FlyerTool />}
      </section>
    </>
  );
}

/* ── Tool 1: FOIA generator ───────────────────────────────────────────────── */

function FoiaTool() {
  const [st, setSt] = useState("MI");
  const [agency, setAgency] = useState("");
  const [sender, setSender] = useState("");
  const [date, setDate] = useState(today());
  const [copied, setCopied] = useState(false);

  const info = STATE_LAWS[st];
  const due = useMemo(() => addDays(date || today(), info.days, info.type), [date, info]);
  const dueStr = due.toISOString().split("T")[0];

  const agencyName = agency.trim() || "[Agency Name]";
  const senderName = sender.trim() || "[Your Name]";

  const letter = `Subject: Public Records Request — ALPR / Flock Safety Contracts, Policies & Audit Logs

To the Records Custodian, ${agencyName}:

Pursuant to the ${info.law}, I respectfully request electronic copies of the following public records:

1. All current, amended, or expired contracts, master services agreements, purchase orders, invoices, and grant documents between ${agencyName} and Flock Group, Inc. (Flock Safety) or any other automated license plate reader (ALPR) vendor from January 1, 2024 to the present.
2. All policies, general orders, standard operating procedures, and retention schedules governing ALPR cameras, data storage duration, and third-party or federal agency data sharing.
3. All ALPR search audit logs (in CSV or spreadsheet format) covering the past 12 months, including agency name, query date/time, stated reason/case number, and any external/federal agency queries (such as DHS, ICE, CBP, or FBI).
4. A current inventory or map list of fixed and mobile ALPR camera locations operated or accessed by ${agencyName}.

I request a waiver or reduction of fees as this request is made in the public interest to inform civic oversight and public reporting. Please provide responsive records electronically (e.g., PDF/CSV) to avoid copying costs, and notify me in writing before incurring any fees.

Under ${info.law}, I look forward to your response within the statutory timeframe (target follow-up: ${dueStr}).

Sincerely,
${senderName}`;

  function downloadIcs() {
    const ymd = dueStr.replace(/-/g, "");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//UNWATCHED//FOIA Reminder//EN",
      "BEGIN:VEVENT",
      `DTSTART;VALUE=DATE:${ymd}`,
      `DTEND;VALUE=DATE:${ymd}`,
      `SUMMARY:FOIA Follow-Up: ${agency.trim() || "Agency"} (${st})`,
      `DESCRIPTION:Check response status for ${agency.trim() || "Agency"} under ${info.law}.`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `FOIA-FollowUp-${(agency.trim() || "Agency").replace(/\W+/g, "-")}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="tool-grid">
      <div className="tool-controls">
        <label className="field">
          <span>State</span>
          <select onChange={(e) => setSt(e.target.value)} value={st}>
            {Object.keys(STATE_LAWS).map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Agency</span>
          <input
            onChange={(e) => setAgency(e.target.value)}
            placeholder="Detroit Police Department"
            value={agency}
          />
        </label>
        <label className="field">
          <span>Your name</span>
          <input
            onChange={(e) => setSender(e.target.value)}
            placeholder="First and last"
            value={sender}
          />
        </label>
        <label className="field">
          <span>Date filed</span>
          <input onChange={(e) => setDate(e.target.value)} type="date" value={date} />
        </label>

        <p className="note">
          <strong>Follow up from {dueStr}</strong> — {info.days} {info.type} days under{" "}
          {st} law. Public holidays aren't counted, so treat it as the earliest date to
          chase.
        </p>
      </div>

      <div className="tool-output">
        <div className="code-box">
          <pre>{letter}</pre>
          <div className="claim-actions">
            <button
              className="button"
              onClick={() => {
                navigator.clipboard.writeText(letter).then(
                  () => {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1600);
                  },
                  () => setCopied(false),
                );
              }}
              type="button"
            >
              {copied ? "Copied" : "Copy request"}
            </button>
            <button className="button button-ghost" onClick={downloadIcs} type="button">
              Add follow-up reminder
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Tool 2: ALPR map and dashboard ───────────────────────────────────────── */

type LeafletMod = typeof import("react-leaflet");

function MapTool() {
  const [rows, setRows] = useState<MapRow[]>(MAP_DATA);
  const [Map, setMap] = useState<LeafletMod | null>(null);
  const [csvNote, setCsvNote] = useState("");

  // Lazily loaded, the same way pages.tsx loads it, so Leaflet stays out of
  // the main bundle and nothing is requested from a CDN.
  useEffect(() => {
    let live = true;
    import("react-leaflet").then((mod) => live && setMap(mod));
    return () => {
      live = false;
    };
  }, []);

  const totals = useMemo(() => {
    const cams = rows.reduce((a, r) => a + (r.cams || 0), 0);
    const byStatus = rows.reduce<Record<string, number>>((a, r) => {
      a[r.status] = (a[r.status] || 0) + 1;
      return a;
    }, {});
    return { cams, byStatus };
  }, [rows]);

  const top = useMemo(
    () => [...rows].sort((a, b) => (b.cams || 0) - (a.cams || 0)).slice(0, 10),
    [rows],
  );
  const max = Math.max(1, ...top.map((t) => t.cams || 0));

  function onCsv(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const lines = String(reader.result).split(/\r?\n/).filter(Boolean);
      if (lines.length < 2) {
        setCsvNote("That file has no rows under its header.");
        return;
      }
      const headers = lines[0].split(",").map((h) => h.replace(/"/g, "").trim().toLowerCase());
      const cityIdx = headers.findIndex(
        (h) => h.includes("location") || h.includes("name") || h.includes("city"),
      );
      const camIdx = headers.findIndex((h) => h.includes("camera"));
      const statusIdx = headers.findIndex((h) => h.includes("status"));
      if (cityIdx === -1) {
        setCsvNote("The CSV needs a Location, City or Contract name column.");
        return;
      }
      const parsed = lines
        .slice(1)
        .map((line) => {
          const cols = line.split(",").map((c) => c.replace(/"/g, "").trim());
          const raw = (cols[statusIdx] || "").toLowerCase();
          let status: CamStatus = "active";
          if (raw.includes("renew")) status = "renewal";
          else if (raw.includes("cancel") || raw.includes("suspend")) status = "ended";
          else if (raw.includes("foia") || raw.includes("filed")) status = "foia";
          return {
            city: cols[cityIdx],
            cams: Number(cols[camIdx]) || 0,
            status,
            label: cols[statusIdx] || "Imported from CSV",
          };
        })
        .filter((r) => r.city);
      if (!parsed.length) {
        setCsvNote("No usable rows in that file.");
        return;
      }
      setRows(parsed);
      setCsvNote(
        `Loaded ${parsed.length} rows from your file. It was read in your browser and not uploaded.`,
      );
    };
    reader.readAsText(file);
  }

  const plottable = rows.filter((r) => typeof r.lat === "number" && typeof r.lng === "number");

  return (
    <div className="tool-stack">
      <div className="stat-row">
        <div className="stat">
          <strong>{totals.cams.toLocaleString()}</strong>
          <span>cameras mapped</span>
        </div>
        <div className="stat">
          <strong>{rows.length}</strong>
          <span>cities tracked</span>
        </div>
        {(Object.keys(STATUS_TEXT) as CamStatus[]).map((s) => (
          <div className="stat" key={s}>
            <strong>{totals.byStatus[s] || 0}</strong>
            <span>{STATUS_TEXT[s].toLowerCase()}</span>
          </div>
        ))}
      </div>

      <div className="map-shell">
        {Map && plottable.length > 0 ? (
          <Map.MapContainer center={[38.5, -96]} scrollWheelZoom={false} zoom={4}>
            <Map.TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {plottable.map((r) => (
              <Map.CircleMarker
                center={[r.lat as number, r.lng as number]}
                key={r.city}
                pathOptions={{
                  color: STATUS_COLORS[r.status],
                  fillColor: STATUS_COLORS[r.status],
                  fillOpacity: 0.55,
                }}
                radius={Math.max(6, Math.min(22, Math.sqrt(r.cams || 1) / 2.2))}
              >
                <Map.Popup>
                  <strong>{r.city}</strong>
                  <br />
                  {r.cams.toLocaleString()} cameras
                  <br />
                  {r.label}
                </Map.Popup>
              </Map.CircleMarker>
            ))}
          </Map.MapContainer>
        ) : (
          <p className="map-fallback">
            {plottable.length === 0
              ? "Your uploaded rows have no coordinates, so only the chart below is shown."
              : "Loading the map…"}
          </p>
        )}
      </div>

      <div className="legend">
        {(Object.keys(STATUS_TEXT) as CamStatus[]).map((s) => (
          <span key={s}>
            <i style={{ background: STATUS_COLORS[s] }} />
            {STATUS_TEXT[s]}
          </span>
        ))}
      </div>

      <h3 className="tool-h3">Ten largest systems</h3>
      <ul className="bar-chart">
        {top.map((r) => (
          <li key={r.city}>
            <span className="bar-label">{r.city}</span>
            <span className="bar-track">
              <span
                className="bar-fill"
                style={{
                  width: `${((r.cams || 0) / max) * 100}%`,
                  background: STATUS_COLORS[r.status],
                }}
              />
            </span>
            <span className="bar-value">{(r.cams || 0).toLocaleString()}</span>
          </li>
        ))}
      </ul>

      <label className="field csv-field">
        <span>Load your own CSV</span>
        <input
          accept=".csv,text/csv"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onCsv(f);
          }}
          type="file"
        />
      </label>
      <p className="note">
        Needs a Location, City or Contract name column; Cameras and Status are used if
        present. The file is read in your browser and never uploaded.
      </p>
      {csvNote && <p className="claim-msg">{csvNote}</p>}
    </div>
  );
}

/* ── Tool 3: two-minute public comment ────────────────────────────────────── */

function CommentTool() {
  const [city, setCity] = useState("");
  const [name, setName] = useState("");
  const [picked, setPicked] = useState<string[]>(["retention"]);
  const [copied, setCopied] = useState(false);

  const cityName = city.trim() || "our city";
  const intro = name.trim()
    ? `Good evening Councilmembers. My name is ${name.trim()}, and I'm speaking today about ${cityName}'s automated license plate reader surveillance program.`
    : `Good evening Councilmembers. I'm speaking today about ${cityName}'s automated license plate reader surveillance program.`;

  const body = picked.length
    ? picked.map((k) => TALKING_POINTS[k]).join("\n\n")
    : "Please select at least one talking point.";

  const closing = `Thank you for your time. I urge ${cityName} to pause expansion, publish full contract and audit logs, and protect residents from warrantless mass surveillance.`;
  const full = `${intro}\n\n${body}\n\n${closing}`;

  // Roughly 130 spoken words a minute.
  const words = full.trim().split(/\s+/).length;
  const mins = Math.floor(words / 130);
  const secs = Math.round(((words / 130) % 1) * 60);
  const over = words / 130 > 2;

  return (
    <div className="tool-grid">
      <div className="tool-controls">
        <label className="field">
          <span>Your city</span>
          <input
            onChange={(e) => setCity(e.target.value)}
            placeholder="Detroit"
            value={city}
          />
        </label>
        <label className="field">
          <span>Your name</span>
          <input
            onChange={(e) => setName(e.target.value)}
            placeholder="Optional"
            value={name}
          />
        </label>

        <div className="check-group">
          <span className="check-legend">Talking points</span>
          {Object.keys(TALKING_POINTS).map((k) => (
            <label className="check-item" key={k}>
              <input
                checked={picked.includes(k)}
                onChange={(e) =>
                  setPicked((p) => (e.target.checked ? [...p, k] : p.filter((x) => x !== k)))
                }
                type="checkbox"
              />
              <span>{TALKING_POINT_LABELS[k]}</span>
            </label>
          ))}
        </div>

        <p className={`note${over ? " note-warn" : ""}`}>
          <strong>
            About {mins}:{String(secs).padStart(2, "0")}
          </strong>{" "}
          spoken — {words} words.{" "}
          {over
            ? "That is over the usual two-minute limit. Drop a point."
            : "That fits a two-minute slot."}
        </p>
      </div>

      <div className="tool-output">
        <div className="code-box">
          <pre>{full}</pre>
          <button
            className="button"
            onClick={() => {
              navigator.clipboard.writeText(full).then(
                () => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1600);
                },
                () => setCopied(false),
              );
            }}
            type="button"
          >
            {copied ? "Copied" : "Copy script"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Tool 4: flyer maker ──────────────────────────────────────────────────── */

const FLYER_SIZES = {
  story: { w: 1080, h: 1920, label: "Story (9:16)" },
  post: { w: 1080, h: 1080, label: "Post (1:1)" },
  slide: { w: 1920, h: 1080, label: "Slide (16:9)" },
} as const;

type SizeKey = keyof typeof FLYER_SIZES;

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  const words = text.split(/\s+/);
  let line = "";
  let cursor = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cursor);
      line = w;
      cursor += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cursor);
  return cursor + lineHeight;
}

function FlyerTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<SizeKey>("story");
  const [headline, setHeadline] = useState("Your city is watching you drive.");
  const [sub, setSub] = useState(
    "Detroit police run 262 plate readers. Ask the council who else can search them.",
  );
  const [foot, setFoot] = useState("unwatched.org");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { w: W, h: H } = FLYER_SIZES[size];
    canvas.width = W;
    canvas.height = H;

    ctx.fillStyle = "#0a1a36";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#c3d6fb";
    ctx.fillRect(0, 0, W, Math.round(H * 0.012));

    const pad = Math.round(W * 0.09);
    const maxW = W - pad * 2;

    ctx.fillStyle = "#c3d6fb";
    ctx.font = `800 ${Math.round(W * 0.028)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText("UNWATCHED", pad, Math.round(H * 0.11));

    ctx.fillStyle = "#f7f5f0";
    const headSize = Math.round(W * (size === "slide" ? 0.062 : 0.082));
    ctx.font = `800 ${headSize}px system-ui, -apple-system, sans-serif`;
    const afterHead = wrapText(
      ctx,
      headline,
      pad,
      Math.round(H * (size === "story" ? 0.3 : 0.34)),
      maxW,
      headSize * 1.12,
    );

    ctx.fillStyle = "#c3d6fb";
    const subSize = Math.round(W * 0.034);
    ctx.font = `500 ${subSize}px system-ui, -apple-system, sans-serif`;
    wrapText(ctx, sub, pad, afterHead + subSize, maxW, subSize * 1.45);

    ctx.fillStyle = "#f7f5f0";
    ctx.font = `700 ${Math.round(W * 0.028)}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(foot, pad, H - pad);
  }, [size, headline, sub, foot]);

  function download() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `unwatched-${size}.png`;
    a.click();
  }

  return (
    <div className="tool-grid">
      <div className="tool-controls">
        <label className="field">
          <span>Size</span>
          <select onChange={(e) => setSize(e.target.value as SizeKey)} value={size}>
            {(Object.keys(FLYER_SIZES) as SizeKey[]).map((k) => (
              <option key={k} value={k}>
                {FLYER_SIZES[k].label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Headline</span>
          <input onChange={(e) => setHeadline(e.target.value)} value={headline} />
        </label>
        <label className="field">
          <span>Supporting line</span>
          <input onChange={(e) => setSub(e.target.value)} value={sub} />
        </label>
        <label className="field">
          <span>Footer</span>
          <input onChange={(e) => setFoot(e.target.value)} value={foot} />
        </label>
        <button className="button" onClick={download} type="button">
          Download PNG
        </button>
      </div>

      <div className="tool-output flyer-output">
        <canvas className="flyer-canvas" ref={canvasRef} />
      </div>
    </div>
  );
}
