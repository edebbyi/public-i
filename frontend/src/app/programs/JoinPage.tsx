import { useEffect, useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router";
import type { AppContext } from "../RootLayout";
import {
  CITY_ROWS,
  FOIA_TEMPLATE,
  ONBOARDING_KEY,
  ROLE_DATA,
  ROLE_ORDER,
  type RoleKey,
} from "./hubData";

/* ---------------------------------------------------------------------------
   Join — ported from the standalone Hub.

   The Hub's five tabs don't all survive the move, and that is deliberate:
   its "home" and "records" tabs duplicate pages this site already has, and a
   second, hard-coded records table would sit here going stale next to the live
   one. What was genuinely the Hub's own — the role checklist, the join steps,
   the FOIA starter and the per-city campaign status — is all here, and the two
   duplicated tabs are links instead.
   --------------------------------------------------------------------------- */

type Saved = Record<string, Record<string, boolean>>;

function readSaved(): Saved {
  try {
    return JSON.parse(localStorage.getItem(ONBOARDING_KEY) || "{}");
  } catch {
    return {};
  }
}

export function JoinPage() {
  const { locale } = useOutletContext<AppContext>();
  const [role, setRole] = useState<RoleKey>("organizer");
  const [saved, setSaved] = useState<Saved>({});
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);

  // Read once on mount: localStorage isn't available during SSR or the first
  // render pass, and reading it in useState would run on every re-render.
  useEffect(() => setSaved(readSaved()), []);

  const tasks = ROLE_DATA[role].tasks;
  const checked = saved[role] ?? {};
  const done = tasks.filter((_, i) => checked[String(i)]).length;
  const pct = Math.round((done / tasks.length) * 100);

  function toggle(idx: number, value: boolean) {
    setSaved((prev) => {
      const next: Saved = { ...prev, [role]: { ...(prev[role] ?? {}), [String(idx)]: value } };
      try {
        localStorage.setItem(ONBOARDING_KEY, JSON.stringify(next));
      } catch {
        /* private browsing: the checklist still works for this visit */
      }
      return next;
    });
  }

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CITY_ROWS;
    return CITY_ROWS.filter((r) =>
      [r.city, r.vendor, r.status, r.focus].some((v) => v.toLowerCase().includes(q)),
    );
  }, [query]);

  function copyTemplate() {
    navigator.clipboard
      .writeText(FOIA_TEMPLATE)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => setCopied(false));
  }

  return (
    <>
      <section className="shell page-heading">
        <p className="eyebrow">Join Unwatched</p>
        <h1>Pick a lane and start.</h1>
        <p>
          Five tracks. Choose the one that fits, work through the list, and your progress
          is kept on this device. Nothing here is sent anywhere.
        </p>
      </section>

      {/* ---- onboarding checklist ---- */}
      <section className="shell community-section">
        <h2 className="points-h2">Your first four steps</h2>

        <div className="points-tabs">
          {ROLE_ORDER.map((key) => (
            <button
              className={`tab-btn${role === key ? " active" : ""}`}
              key={key}
              onClick={() => setRole(key)}
              type="button"
            >
              {ROLE_DATA[key].title.replace(/ Track$/, "")}
            </button>
          ))}
        </div>

        <div className="checklist-card">
          <div className="checklist-head">
            <h3>{ROLE_DATA[role].title}</h3>
            <span className="checklist-pct">{pct}% complete</span>
          </div>

          <div className="progress-rail">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>

          <ul className="checklist">
            {tasks.map((task, idx) => (
              <li key={task}>
                <label>
                  <input
                    checked={!!checked[String(idx)]}
                    onChange={(e) => toggle(idx, e.target.checked)}
                    type="checkbox"
                  />
                  <span>{task}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---- FOIA starter ---- */}
      <section className="shell community-section">
        <h2 className="points-h2">Your first records request</h2>
        <p className="points-lead">
          A starter template that works in most states. For a request written to your
          state's own law and deadline, use the{" "}
          <Link to={`/${locale}/toolkit`}>Toolkit's FOIA generator</Link>.
        </p>

        <div className="code-box">
          <pre>{FOIA_TEMPLATE}</pre>
          <button className="button button-ghost" onClick={copyTemplate} type="button">
            {copied ? "Copied" : "Copy template"}
          </button>
        </div>
      </section>

      {/* ---- where we're working ---- */}
      <section className="shell community-section">
        <h2 className="points-h2">Where we're working</h2>
        <p className="points-lead">
          Campaign status by city, so you don't file a request somebody already filed.
          For the documents themselves, open a city's{" "}
          <Link to={`/${locale}/detroit/records`}>records</Link>.
        </p>

        <label className="field city-search">
          <span>Search</span>
          <input
            onChange={(e) => setQuery(e.target.value)}
            placeholder="City, vendor, status or focus"
            value={query}
          />
        </label>

        <div className="table-wrap">
          <table className="points-table">
            <thead>
              <tr>
                <th>City</th>
                <th>Vendor</th>
                <th>Status</th>
                <th>Focus</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td className="muted" colSpan={4}>
                    No city matches that yet.
                  </td>
                </tr>
              )}
              {rows.map((r) => (
                <tr key={r.city}>
                  <td>
                    <strong>{r.city}</strong>
                  </td>
                  <td className="muted">{r.vendor}</td>
                  <td>
                    <span className="badge t-content">{r.status}</span>
                  </td>
                  <td className="muted">{r.focus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
