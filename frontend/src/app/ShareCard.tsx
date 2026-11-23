import { useState } from "react";
import type { PublicFeed } from "./types";
import type { AppContext } from "./RootLayout";

type ShareCardProps = {
  feed: PublicFeed;
  locale: AppContext["locale"];
  t: AppContext["t"];
};

type Format = "snapshot" | "feed" | "story";

function fillRoundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  context.fill();
}

function wrappedText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  const words = text.split(" ");
  let line = "";
  let currentY = y;
  for (const word of words) {
    const testLine = `${line}${word} `;
    if (context.measureText(testLine).width > maxWidth && line) {
      context.fillText(line.trim(), x, currentY);
      line = `${word} `;
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  context.fillText(line.trim(), x, currentY);
  return currentY;
}

function canvasToBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Unable to create card"))),
      "image/png",
    );
  });
}

export function ShareCard({ feed, locale, t }: ShareCardProps) {
  const [status, setStatus] = useState("");
  const [copiedText, setCopiedText] = useState(false);
  const [preview, setPreview] = useState<Format>("snapshot");

  const cityName = feed.city.name;
  const heading = t.cardHeading.replace("{city}", cityName);
  const pageUrl = window.location.href;

  const topLandmark = [...(feed.landmarks ?? [])].sort(
    (a, b) => b.camera_count - a.camera_count,
  )[0];
  const topLandmarkLabel = topLandmark
    ? (topLandmark.label[locale] ?? topLandmark.label.en ?? "")
    : cityName;
  const topLandmarkCount = topLandmark?.camera_count ?? feed.totals.cameras;

  const totalSearches = feed.lead.total_searches;
  const federalSearches = feed.totals.federal_searches;
  const immigrationSearches = feed.totals.immigration_searches;
  const nextAlert = feed.alerts?.[0];

  // Compact date range: "Aug 1, 2026 – Oct 29, 2026" → "Aug–Oct 2026"
  const rawRange = feed.lead.date_range ?? "";
  const rangeLabel = (() => {
    const m = rawRange.match(/^(\w+)\s+\d+,\s+(\d{4})\s*[–-]\s*(\w+)\s+\d+,\s+(\d{4})$/);
    if (!m) return rawRange;
    const [, startMon, startYear, endMon, endYear] = m;
    return startYear === endYear
      ? `${startMon}–${endMon} ${startYear}`
      : `${startMon} ${startYear}–${endMon} ${endYear}`;
  })();

  // Lead headline for snapshot
  const leadCount =
    feed.lead.kind === "immigration_search" || feed.lead.kind === "federal_search"
      ? feed.lead.count
      : feed.totals.cameras;
  const leadLabel =
    feed.lead.kind === "immigration_search"
      ? "immigration searches on\nyour city's cameras"
      : feed.lead.kind === "federal_search"
        ? "federal agency searches\non your city's cameras"
        : "surveillance cameras\nwatching your city";

  const shareText = `${heading}\n${topLandmarkLabel}: ${topLandmarkCount} ${t.cardCameras}\n${totalSearches} ${t.cardPolice} · ${federalSearches} ${t.cardFederal} · ${immigrationSearches} ${t.cardImmigration}\n${pageUrl}`;

  // ── Snapshot canvas (1080×1080, navy, dashboard style) ──────────────
  async function createSnapshot(): Promise<Blob> {
    const W = 1080;
    const H = 1080;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");

    const rtl = locale === "ar";
    const PAD = 80;
    const sx = rtl ? W - PAD : PAD;
    ctx.textAlign = rtl ? "right" : "left";
    ctx.direction = rtl ? "rtl" : "ltr";

    // Background
    ctx.fillStyle = "#0A1A36";
    ctx.fillRect(0, 0, W, H);

    // Subtle radial glow
    const grd = ctx.createRadialGradient(W * 0.85, H * 0.2, 0, W * 0.85, H * 0.2, W * 0.6);
    grd.addColorStop(0, "rgba(195,214,251,0.07)");
    grd.addColorStop(1, "rgba(195,214,251,0)");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);

    // Header: unwatched · city
    ctx.fillStyle = "#C3D6FB";
    ctx.font = "800 28px Inter, sans-serif";
    ctx.fillText("unwatched", sx, 90);
    ctx.textAlign = rtl ? "left" : "right";
    ctx.direction = rtl ? "ltr" : "rtl";
    ctx.fillStyle = "rgba(195,214,251,0.55)";
    ctx.font = "700 24px Inter, sans-serif";
    ctx.fillText(feed.city.display_name, rtl ? PAD : W - PAD, 90);

    // Reset align
    ctx.textAlign = rtl ? "right" : "left";
    ctx.direction = rtl ? "rtl" : "ltr";

    // Divider
    ctx.fillStyle = "rgba(195,214,251,0.15)";
    ctx.fillRect(PAD, 112, W - PAD * 2, 2);

    // Big lead number
    ctx.fillStyle = "#F7F5F0";
    ctx.font = `800 ${String(leadCount).length > 3 ? "160" : "200"}px Inter, sans-serif`;
    ctx.fillText(String(leadCount), sx, 350);

    // Lead label lines
    ctx.fillStyle = "#C3D6FB";
    ctx.font = "700 36px Inter, sans-serif";
    const lines = leadLabel.split("\n");
    lines.forEach((line, i) => ctx.fillText(line, sx, 400 + i * 46));

    // Divider
    ctx.fillStyle = "rgba(195,214,251,0.15)";
    ctx.fillRect(PAD, 520, W - PAD * 2, 2);

    // Range label above chips
    if (rangeLabel) {
      ctx.fillStyle = "rgba(195,214,251,0.45)";
      ctx.font = "600 20px Inter, sans-serif";
      ctx.textAlign = rtl ? "right" : "left";
      ctx.direction = rtl ? "rtl" : "ltr";
      ctx.fillText(rangeLabel, sx, 538);
    }

    // Stat chips (3 across)
    const chips: [string | number, string][] = [
      [feed.totals.cameras, "cameras mapped"],
      [federalSearches || 0, "federal searches"],
      [immigrationSearches || 0, "immigration searches"],
    ];
    const chipW = (W - PAD * 2 - 20) / 3;
    const chipY = 556;
    chips.forEach(([val, label], i) => {
      const cx = PAD + i * (chipW + 10);
      ctx.fillStyle = "rgba(247,245,240,0.08)";
      fillRoundedRect(ctx, cx, chipY, chipW, 148, 16);
      ctx.fillStyle = "#F7F5F0";
      ctx.textAlign = "left";
      ctx.direction = "ltr";
      ctx.font = "800 52px Inter, sans-serif";
      ctx.fillText(String(val), cx + 20, chipY + 72);
      ctx.fillStyle = "rgba(195,214,251,0.7)";
      ctx.font = "600 18px Inter, sans-serif";
      wrappedText(ctx, label, cx + 20, chipY + 108, chipW - 30, 24);
    });

    // Vote strip (if alert)
    if (nextAlert) {
      ctx.fillStyle = "rgba(195,214,251,0.12)";
      fillRoundedRect(ctx, PAD, 724, W - PAD * 2, 100, 16);
      ctx.fillStyle = "#C3D6FB";
      ctx.textAlign = rtl ? "right" : "left";
      ctx.direction = rtl ? "rtl" : "ltr";
      ctx.font = "800 20px Inter, sans-serif";
      ctx.fillText("VOTE COMING UP", sx, 768);
      ctx.fillStyle = "#F7F5F0";
      ctx.font = "700 26px Inter, sans-serif";
      const daysStr =
        nextAlert.days_until === 0
          ? "Today"
          : `In ${nextAlert.days_until} day${nextAlert.days_until === 1 ? "" : "s"}`;
      ctx.fillText(`${daysStr} · ${nextAlert.date}`, sx, 802);
    }

    // Footer
    ctx.fillStyle = "rgba(195,214,251,0.4)";
    ctx.font = "600 22px Inter, sans-serif";
    ctx.textAlign = rtl ? "right" : "left";
    ctx.direction = rtl ? "rtl" : "ltr";
    ctx.fillText(pageUrl, sx, H - 50);

    return canvasToBlob(canvas);
  }

  // ── Feed card canvas (original, 1080×1350) ──────────────────────────
  async function createFeedCard(): Promise<Blob> {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is unavailable");
    const rtl = locale === "ar";
    const start = rtl ? 980 : 100;
    const align = () => {
      context.textAlign = rtl ? "right" : "left";
      context.direction = rtl ? "rtl" : "ltr";
    };
    align();

    context.fillStyle = "#C3D6FB";
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.fillStyle = "#0A1A36";
    context.font = "800 34px Inter, sans-serif";
    context.fillText(`unwatched · ${cityName}`, start, 145);

    context.font = "800 22px Inter, sans-serif";
    context.fillText(t.cardWhere, start, 220);
    context.fillStyle = "#F7F5F0";
    fillRoundedRect(context, 90, 250, 900, 150, 24);
    context.fillStyle = "#0A1A36";
    context.font = "800 44px Inter, sans-serif";
    context.fillText(topLandmarkLabel, start, 325);
    context.font = "700 25px Inter, sans-serif";
    context.fillText(`${topLandmarkCount} ${t.cardCameras}`, start, 365);

    context.font = "800 22px Inter, sans-serif";
    context.fillText(t.cardSearching, start, 455);
    if (rangeLabel) {
      context.fillStyle = "rgba(10,26,54,0.45)";
      context.font = "600 18px Inter, sans-serif";
      context.textAlign = rtl ? "left" : "right";
      context.direction = rtl ? "ltr" : "rtl";
      context.fillText(rangeLabel, rtl ? 100 : 980, 455);
      align();
    }
    const metrics: [string, string][] = [
      [String(totalSearches), t.cardPolice],
      [String(federalSearches), t.cardFederal],
      [String(immigrationSearches), t.cardImmigration],
    ];
    metrics.forEach(([value, label], index) => {
      const x = 90 + index * 306;
      context.fillStyle = "#F7F5F0";
      fillRoundedRect(context, x, 485, 288, 180, 20);
      context.fillStyle = "#0A1A36";
      context.textAlign = "left";
      context.direction = "ltr";
      context.font = "800 54px Inter, sans-serif";
      context.fillText(value, x + 24, 555);
      context.font = "700 19px Inter, sans-serif";
      wrappedText(context, label, x + 24, 603, 235, 25);
    });

    context.fillStyle = "#0A1A36";
    fillRoundedRect(context, 90, 715, 900, 410, 28);
    align();
    const voteX = rtl ? 945 : 135;
    context.fillStyle = "#C3D6FB";
    context.font = "800 21px Inter, sans-serif";
    context.fillText(t.cardMeeting, voteX, 770);
    context.fillStyle = "#F7F5F0";
    context.font = "800 37px Inter, sans-serif";
    wrappedText(context, t.proposalTitle, voteX, 825, 810, 46);
    context.fillStyle = "#C3D6FB";
    context.font = "800 19px Inter, sans-serif";
    context.fillText(t.cardMoney, voteX, 920);
    context.fillStyle = "#F7F5F0";
    context.font = "800 38px Inter, sans-serif";
    context.fillText(`${t.proposalCost} · ${t.proposalTerm}`, voteX, 965);
    context.font = "600 21px Inter, sans-serif";
    context.fillText(t.voteDate, voteX, 1010);
    context.fillText(t.voteLocation, voteX, 1045);

    align();
    context.fillStyle = "#0A1A36";
    context.font = "800 30px Inter, sans-serif";
    wrappedText(context, t.cardAttend, start, 1200, 850, 38);
    context.font = "600 19px Inter, sans-serif";
    context.fillText(t.cardTellFriends, start, 1300);
    return canvasToBlob(canvas);
  }

  // ── Story canvas (1080×1920) ─────────────────────────────────────────
  async function createStory(): Promise<Blob> {
    const feedBlob = await createFeedCard();
    const feedImg = await createImageBitmap(feedBlob);
    const storyCanvas = document.createElement("canvas");
    storyCanvas.width = 1080;
    storyCanvas.height = 1920;
    const ctx = storyCanvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is unavailable");
    const rtl = locale === "ar";
    ctx.fillStyle = "#C3D6FB";
    ctx.fillRect(0, 0, storyCanvas.width, storyCanvas.height);
    ctx.fillStyle = "#0A1A36";
    ctx.textAlign = rtl ? "right" : "left";
    ctx.direction = rtl ? "rtl" : "ltr";
    ctx.font = "800 58px Inter, sans-serif";
    ctx.fillText("unwatched", rtl ? 980 : 100, 125);
    ctx.font = "800 25px Inter, sans-serif";
    ctx.fillText(t.shareKicker, rtl ? 980 : 100, 180);
    ctx.drawImage(feedImg, 0, 285);
    ctx.font = "800 37px Inter, sans-serif";
    ctx.fillText(t.cardTellFriends, rtl ? 980 : 100, 1750);
    ctx.font = "600 24px Inter, sans-serif";
    ctx.fillText(t.cardPrompt, rtl ? 980 : 100, 1800);
    return canvasToBlob(storyCanvas);
  }

  async function getBlob(format: Format): Promise<Blob> {
    if (format === "snapshot") return createSnapshot();
    if (format === "story") return createStory();
    return createFeedCard();
  }

  function downloadBlob(blob: Blob, format: Format) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `unwatched-${feed.city_id}-${format}.png`;
    anchor.click();
    URL.revokeObjectURL(url);
    setStatus(t.cardDownloaded);
  }

  async function shareImage(format: Format) {
    try {
      const blob = await getBlob(format);
      const file = new File([blob], `unwatched-${feed.city_id}-${format}.png`, {
        type: "image/png",
      });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: shareText, title: heading });
        setStatus(t.cardShared);
        return;
      }
      downloadBlob(blob, format);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      throw error;
    }
  }

  async function copyMessage() {
    await navigator.clipboard.writeText(shareText);
    setCopiedText(true);
    window.setTimeout(() => setCopiedText(false), 1800);
  }

  return (
    <section className="share-section">
      <div className="share-copy">
        <h2>Your neighbors need to know.</h2>
        <p>
          {feed.totals.cameras} cameras. Federal agencies searching your plates.
          {nextAlert ? ` A vote in ${nextAlert.days_until === 0 ? "less than a day" : `${nextAlert.days_until} days`}.` : ""}{" "}
          One tap to share everything that matters.
        </p>
        <div className="share-actions">
          <button
            className="button primary"
            onClick={() => { setPreview("snapshot"); void shareImage("snapshot"); }}
            type="button"
          >
            Share snapshot
          </button>
          <button
            className="button secondary"
            onClick={() => { setPreview("feed"); void shareImage("feed"); }}
            type="button"
          >
            {t.shareCard}
          </button>
          <button className="button secondary" onClick={copyMessage} type="button">
            {copiedText ? "Copied" : "Copy text"}
          </button>
        </div>
        {status && (
          <p className="share-status" role="status">
            {status}
          </p>
        )}
      </div>

      {/* ── Live preview ── */}
      <div className="share-previews">
        <div className="preview-tabs">
          <button
            className={preview === "snapshot" ? "active" : ""}
            onClick={() => setPreview("snapshot")}
            type="button"
          >
            Snapshot
          </button>
          <button
            className={preview === "feed" || preview === "story" ? "active" : ""}
            onClick={() => setPreview("feed")}
            type="button"
          >
            Feed card
          </button>
        </div>
        {/* Snapshot preview */}
        <div
          className={`snapshot-preview${preview === "snapshot" ? " active" : ""}`}
          aria-label={`Snapshot card for ${cityName}`}
          onClick={() => setPreview("snapshot")}
          role="button"
          tabIndex={0}
        >
          <header>
            <strong>unwatched</strong>
            <span>{feed.city.display_name}</span>
          </header>
          <div className="snapshot-lead">
            <strong>{leadCount}</strong>
            <span>{leadLabel.replace("\n", " ")}</span>
          </div>
          {rangeLabel && <div className="snapshot-range">{rangeLabel}</div>}
          <div className="snapshot-chips">
            <div>
              <strong>{feed.totals.cameras}</strong>
              <span>cameras mapped</span>
            </div>
            <div>
              <strong>{federalSearches || 0}</strong>
              <span>federal searches</span>
            </div>
            <div>
              <strong>{immigrationSearches || 0}</strong>
              <span>immigration searches</span>
            </div>
          </div>
          {nextAlert && (
            <div className="snapshot-vote-strip">
              <small>VOTE COMING UP</small>
              <b>
                {nextAlert.days_until === 0
                  ? "Today"
                  : `In ${nextAlert.days_until} day${nextAlert.days_until === 1 ? "" : "s"}`}{" "}
                · {nextAlert.date}
              </b>
            </div>
          )}
        </div>

        {/* Feed card preview (secondary, shown when selected) */}
        <div
          className={`share-preview${preview === "feed" || preview === "story" ? " active" : ""}`}
          aria-label={heading}
          onClick={() => setPreview("feed")}
          role="button"
          tabIndex={0}
        >
          <header>
            <strong>unwatched</strong>
            <span>{cityName}</span>
          </header>
          <p className="preview-label">{t.cardWhere}</p>
          <div className="preview-location">
            <strong>{topLandmarkLabel}</strong>
            <span>
              {topLandmarkCount} {t.cardCameras}
            </span>
          </div>
          <div className="preview-searching-header">
            <p className="preview-label">{t.cardSearching}</p>
            {rangeLabel && <span className="preview-range">{rangeLabel}</span>}
          </div>
          <div className="preview-metrics three">
            <div>
              <strong>{totalSearches}</strong>
              <span>{t.cardPolice}</span>
            </div>
            <div>
              <strong>{federalSearches}</strong>
              <span>{t.cardFederal}</span>
            </div>
            <div>
              <strong>{immigrationSearches}</strong>
              <span>{t.cardImmigration}</span>
            </div>
          </div>
          <div className="preview-vote">
            <div>
              <span>{t.cardMeeting}</span>
              <strong>{t.proposalTitle}</strong>
              <div className="preview-stakes">
                <small>{t.cardMoney}</small>
                <b>
                  {t.proposalCost} · {t.proposalTerm}
                </b>
              </div>
              <small>
                {t.voteDate}
                <br />
                {t.voteLocation}
              </small>
            </div>
          </div>
          <footer>
            <strong>{t.cardAttend}</strong>
            <span>{t.cardTellFriends}</span>
          </footer>
        </div>
      </div>
    </section>
  );
}
