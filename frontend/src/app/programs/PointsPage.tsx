import { useEffect, useMemo, useState } from "react";
import { TeamGate } from "./TeamGate";
import {
  AIRTABLE_FORM,
  STANDINGS_URL,
  TASKS,
  TRACK_LABEL,
  getTier,
  getZone,
  type Member,
  type Track,
} from "./pointsData";

/* ---------------------------------------------------------------------------
   Points and the DC trip.

   Ported from the standalone page. Two things are deliberately unchanged:
   standings are read live from the Worker (no points are hard-coded here, and
   no Airtable key is in this page), and the claim form only builds a prefilled
   Airtable link — Status is forced to Pending and hidden, so nobody can mark
   their own claim approved.
   --------------------------------------------------------------------------- */

const OTHER = "__other__";

type Filter = Track | "all";

const FILTERS: { key: Filter; text: string }[] = [
  { key: "all", text: "All" },
  ...(Object.keys(TRACK_LABEL) as Track[]).map((k) => ({ key: k, text: TRACK_LABEL[k].text })),
];

function PointsBoard() {
  const [members, setMembers] = useState<Member[]>([]);
  const [updated, setUpdated] = useState("loading…");
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");

  // Claim form
  const [who, setWho] = useState("");
  const [name, setName] = useState("");
  const [school, setSchool] = useState("");
  const [task, setTask] = useState("");
  const [proof, setProof] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const res = await fetch(STANDINGS_URL, { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!live) return;
        setMembers(Array.isArray(data.members) ? data.members : []);
        setUpdated(
          new Date(data.updated).toLocaleString(undefined, {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          }),
        );
      } catch {
        if (!live) return;
        setFailed(true);
        setUpdated("unavailable");
        setWho(OTHER); // no roster to pick from, so fall back to typing a name
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  const shown = useMemo(
    () => (filter === "all" ? TASKS : TASKS.filter((t) => t.track === filter)),
    [filter],
  );

  const standings = useMemo(
    () => [...members].sort((a, b) => b.points - a.points),
    [members],
  );

  const earnable = useMemo(() => TASKS.filter((t) => t.pts > 0), []);

  // The name that goes to Airtable: the one picked from the roster, or the
  // typed one for somebody new. A typed name that doesn't match the roster is
  // counted as a separate person, which is why picking is the default.
  const claimName = who && who !== OTHER ? who : name;
  const chosenPts = earnable.find((t) => t.action === task)?.pts ?? "";

  const airtableLink = useMemo(() => {
    const p = new URLSearchParams();
    p.set("prefill_Name", claimName);
    p.set("prefill_Campus or track", school);
    p.set("prefill_What they did", task);
    p.set("prefill_Points claimed", String(chosenPts));
    p.set("prefill_Proof", proof);
    p.set("prefill_Status", "Pending");
    p.set("hide_Status", "true");
    return `${AIRTABLE_FORM}?${p.toString()}`;
  }, [claimName, school, task, chosenPts, proof]);

  function copySummary() {
    const text =
      `Unwatched points claim\nName: ${claimName}\nCampus/track: ${school}\n` +
      `Did: ${task} (+${chosenPts})\nProof: ${proof}`;
    navigator.clipboard
      .writeText(text)
      .then(() => setMsg("Copied. Paste it into Signal and attach your screenshot there."))
      .catch(() => setMsg("Copy did not work — select your details and copy them by hand."));
  }

  return (
    <>
      <section className="shell page-heading">
        <p className="eyebrow">Points · the DC trip</p>
        <h1>Earn your seat.</h1>
        <p>
          Every team earns points. The top three on the board go to DC. Standings are read
          live from Airtable, so nobody edits this page to change them.
        </p>
        <span className="last-updated">Standings updated: {updated}</span>
      </section>

      {/* ---- standings ---- */}
      <section className="shell community-section">
        <h2 className="points-h2">Standings</h2>
        <div className="table-wrap">
          <table className="points-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>Campus</th>
                <th>Tier</th>
                <th>Points</th>
                <th>Latest</th>
                <th>Zone</th>
              </tr>
            </thead>
            <tbody>
              {failed && (
                <tr>
                  <td className="muted" colSpan={7}>
                    The standings could not be loaded just now. Refresh in a minute —
                    submitting proof still works.
                  </td>
                </tr>
              )}
              {!failed && standings.length === 0 && (
                <tr>
                  <td className="muted" colSpan={7}>
                    Nobody is on the board yet.
                  </td>
                </tr>
              )}
              {standings.map((m, i) => {
                const rank = i + 1;
                const zone = getZone(rank, m.points);
                return (
                  <tr key={`${m.name}-${rank}`}>
                    <td>
                      {/* Same rule as getZone: no podium styling on zero points. */}
                      <span className={`rank${rank <= 3 && m.points > 0 ? " top" : ""}`}>
                        {rank}
                      </span>
                    </td>
                    <td>
                      <strong>{m.name}</strong>
                    </td>
                    <td className="muted">{m.school}</td>
                    <td>
                      <span className="badge t-research">{getTier(m.points)}</span>
                    </td>
                    <td>
                      <span className="pts">{m.points}</span>
                    </td>
                    <td className="muted">{m.latest || "—"}</td>
                    <td>
                      <span className={`badge ${zone.cls}`}>{zone.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* ---- how to earn ---- */}
      <section className="shell community-section">
        <h2 className="points-h2">How to earn them</h2>
        <div className="points-tabs">
          {FILTERS.map((f) => (
            <button
              className={`tab-btn${filter === f.key ? " active" : ""}`}
              key={f.key}
              onClick={() => setFilter(f.key)}
              type="button"
            >
              {f.text}
            </button>
          ))}
        </div>

        <div className="table-wrap">
          <table className="points-table">
            <thead>
              <tr>
                <th>Action</th>
                <th>Track</th>
                <th>Points</th>
                <th>Why</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((t) => {
                const meta = TRACK_LABEL[t.track];
                const neg = t.pts < 0;
                return (
                  <tr key={t.action}>
                    <td>
                      <strong>{t.action}</strong>
                    </td>
                    <td>
                      <span className={`badge ${meta.cls}`}>{meta.text}</span>
                    </td>
                    <td>
                      <span className={`pts${neg ? " neg" : ""}`}>
                        {neg ? "" : "+"}
                        {t.pts}
                      </span>
                    </td>
                    <td className="muted">{t.why}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* ---- claim form ---- */}
      <section className="shell community-section">
        <h2 className="points-h2">Claim your points</h2>
        <p className="points-lead">
          This builds a prefilled Airtable form. Nothing is submitted until you press
          Submit in Airtable, and every claim lands as Pending for Grace to check.
        </p>

        <form className="claim-form" onSubmit={(e) => e.preventDefault()}>
          <label className="field">
            <span>Your name</span>
            <select onChange={(e) => setWho(e.target.value)} value={who}>
              {failed ? (
                <option value={OTHER}>Type your name below</option>
              ) : (
                <>
                  <option value="">Pick your name…</option>
                  {[...members]
                    .map((m) => m.name)
                    .sort((a, b) => a.localeCompare(b))
                    .map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  <option value={OTHER}>My name is not on this list</option>
                </>
              )}
            </select>
          </label>

          {who === OTHER && (
            <label className="field">
              <span>Type your name</span>
              <input
                onChange={(e) => setName(e.target.value)}
                placeholder="First and last"
                value={name}
              />
            </label>
          )}

          <label className="field">
            <span>Campus or track</span>
            <input
              onChange={(e) => setSchool(e.target.value)}
              placeholder="Wayne State, FIU, writing…"
              value={school}
            />
          </label>

          <label className="field">
            <span>What you did</span>
            <select onChange={(e) => setTask(e.target.value)} value={task}>
              <option value="">Pick an action…</option>
              {earnable.map((t) => (
                <option key={t.action} value={t.action}>
                  {t.action} (+{t.pts})
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Proof</span>
            <input
              onChange={(e) => setProof(e.target.value)}
              placeholder="Link to the post, document, clip or agenda"
              value={proof}
            />
          </label>

          <div className="claim-actions">
            <a
              className="button"
              href={airtableLink}
              onClick={() =>
                setMsg(
                  "Airtable is opening in a new tab. Check the details, attach a screenshot if you have one, and press Submit there — it is not sent until you do.",
                )
              }
              rel="noreferrer"
              target="_blank"
            >
              Open the Airtable form
            </a>
            <button className="button button-ghost" onClick={copySummary} type="button">
              Copy as text
            </button>
          </div>

          {msg && <p className="claim-msg">{msg}</p>}
        </form>
      </section>
    </>
  );
}

export function PointsPage() {
  return (
    <TeamGate>
      <PointsBoard />
    </TeamGate>
  );
}
