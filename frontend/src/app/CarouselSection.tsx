import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router";

const CHAR_SPEED  = 16;   // ms per character
const LINE_PAUSE  = 320;  // pause after a line before next line starts
const SLIDE_PAUSE = 2800; // pause after last line before advancing
const ACT_PAUSE   = 8000; // longer pause on the act slide so the logo is visible

type TerminalSlide = {
  id: string;
  label: string;
  lines: string[];
  links?: (string | null)[];  // per-line internal links (parallel to lines[])
  source?: { label: string; href?: string };
};

function makeSlides(cityBase: string): TerminalSlide[] {
  return [
    {
      id: "hook",
      label: "The hook",
      lines: [
        "Your plate gets scanned on your way to work.",
        "A police department two towns over hands that to ICE.",
        "No warrant. No notice.",
      ],
      source: { label: "404 Media, 2026", href: "https://www.404media.co/ice-taps-into-nationwide-ai-enabled-camera-network-data-shows/" },
    },
    {
      id: "proof",
      label: "The proof",
      lines: ["11,935 immigration searches found in records from just eight college police departments."],
      source: { label: "Fortune, Oct 2026", href: "https://fortune.com/2026/10/03/flock-cameras-cbp-access-data-sharing/?rand=8593" },
    },
    {
      id: "network",
      label: "The network",
      lines: ["6,000+ agencies. 49 states. 120,000 cameras.", "One searchable network that logs where your car has been."],
      source: { label: "Pew Research, Nov 2026", href: "https://www.pewresearch.org/short-reads/2026/11/09/what-we-know-and-dont-know-about-flocks-license-plate-cameras/" },
    },
    {
      id: "racial",
      label: "The pattern",
      lines: ["84% of drivers stopped were Black.", "In a town that is 19% Black."],
      source: { label: "EFF / Freedom to Thrive Oak Park, 2025", href: "https://www.eff.org/deeplinks/2025/11/license-plate-surveillance-logs-reveal-racist-policing-against-romani-people" },
    },
    {
      id: "local",
      label: "Local",
      lines: [
        "Detroit: 566 cameras. Oakland County Sheriff named in ICE searches.",
        "Miami-Dade: 400 cameras. 250+ immigration searches.",
      ],
      source: { label: "Detroit News, 2026", href: "https://www.detroitnews.com/story/news/local/michigan/2026/10/06/michigan-law-enforcement-agencies-used-flock-license-readers-immigration-searches/91874901007/" },
    },
    {
      id: "hope",
      label: "It's winnable",
      lines: ["214 cities canceled their Flock contracts.", "Detroit and Miami are next."],
      source: { label: "Institute for Justice, 2026", href: "https://ij.org/article/institute-for-justice-unveils-new-database-tracking-cancelations-of-license-plate-reader-contracts/" },
    },
    {
      id: "act",
      label: "Act",
      lines: [
        "Find cameras on your route.",
        "Get vote alerts.",
        "Show up when your city votes.",
        "Send this to someone who drives.",
      ],
      links: [
        `${cityBase}/map`,
        `${cityBase}/action`,
        `${cityBase}/action`,
        null,
      ],
    },
  ];
}

export function CarouselSection({ cityBase }: { cityBase: string }) {
  const slides = useMemo(() => makeSlides(cityBase), [cityBase]);

  const [slideIdx, setSlideIdx]       = useState(0);
  const [lineIdx, setLineIdx]         = useState(0);
  const [typedChars, setTypedChars]   = useState(0);
  const [paused, setPaused]           = useState(false);
  const [sourceVisible, setSourceVisible] = useState(false);

  const slide    = slides[slideIdx];
  const lineText = slide.lines[lineIdx] ?? "";
  const lastLine = lineIdx === slide.lines.length - 1;
  const lineDone = typedChars >= lineText.length;
  const allDone  = lastLine && lineDone;

  // Reset when slide changes
  useEffect(() => {
    setLineIdx(0);
    setTypedChars(0);
    setSourceVisible(false);
  }, [slideIdx]);

  // Fade in source/logo after typing completes
  useEffect(() => {
    if (!allDone) return;
    const t = setTimeout(() => setSourceVisible(true), 80);
    return () => clearTimeout(t);
  }, [allDone]);

  // Single typing + advance engine
  useEffect(() => {
    if (paused) return;

    if (!lineDone) {
      const t = setTimeout(() => setTypedChars(c => c + 1), CHAR_SPEED);
      return () => clearTimeout(t);
    }

    if (!lastLine) {
      const t = setTimeout(() => {
        setLineIdx(l => l + 1);
        setTypedChars(0);
      }, LINE_PAUSE);
      return () => clearTimeout(t);
    }

    // All lines done — advance to next slide
    const t = setTimeout(
      () => setSlideIdx(i => (i + 1) % slides.length),
      slide.id === "act" ? ACT_PAUSE : SLIDE_PAUSE,
    );
    return () => clearTimeout(t);
  }, [typedChars, lineIdx, lineDone, lastLine, paused, slides.length]);

  function renderLine(line: string, i: number) {
    const to = slide.links?.[i] ?? null;
    const isCurrentLine = i === lineIdx;
    const isDone = i < lineIdx || (isCurrentLine && lineDone);

    const text = isCurrentLine ? line.slice(0, typedChars) : line;
    const cursor = isCurrentLine
      ? <span className={`ct-cursor${allDone ? " ct-cursor--idle" : ""}`}>█</span>
      : null;

    // Wrap completed lines that have a link
    const content = isDone && to
      ? <Link className="ct-link" to={to}>{text}</Link>
      : text;

    return (
      <p key={i} className="ct-line">
        {content}{cursor}
      </p>
    );
  }

  return (
    <div
      className="carousel-terminal"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="ct-screen">
        <div key={slideIdx} className="ct-left">
          {slide.lines.map((line, i) => {
            if (i > lineIdx) return null;
            return renderLine(line, i);
          })}
        </div>

        {sourceVisible && slide.id === "act" && (
          <div className="ct-right ct-right--logo">
            <img src="./assets/logo-u.png" alt="Unwatched logo" className="ct-logo-img" />
          </div>
        )}
        {sourceVisible && slide.source && slide.id !== "act" && (
          <div className="ct-right">
            {slide.source.href ? (
              <a className="ct-source" href={slide.source.href} target="_blank" rel="noreferrer">
                {slide.source.label}&nbsp;↗
              </a>
            ) : (
              <span className="ct-source">{slide.source.label}</span>
            )}
          </div>
        )}
      </div>

      <div className="carousel-nav">
        <div className="carousel-dots">
          {slides.map((s, i) => (
            <button
              key={s.id}
              className={i === slideIdx ? "active" : ""}
              onClick={() => setSlideIdx(i)}
              aria-label={s.label}
              type="button"
            />
          ))}
        </div>
        <div className="carousel-counter">{slideIdx + 1} / {slides.length}</div>
      </div>
    </div>
  );
}
