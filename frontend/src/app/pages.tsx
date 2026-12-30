import { useEffect, useRef, useState } from "react";
import { InstagramGrid, PhotoStrip } from "./HomeMedia";
import { FaFacebook, FaInstagram, FaXTwitter } from "react-icons/fa6";
import { MdCampaign, MdEmail, MdFactCheck, MdOutlineDescription } from "react-icons/md";
import { Link, useOutletContext, useParams } from "react-router";
import { fetchCities, fetchFeed, type CityMeta } from "./feedData";
import type { PublicFeed } from "./types";
import { AgencyProfile, RecordsExplorer, SearchRecordDetail } from "./RecordsExplorer";
import type { AppContext } from "./RootLayout";
import { ShareCard } from "./ShareCard";
import { NewsletterSignup } from "./NewsletterSignup";
import { CarouselSection } from "./CarouselSection";

function useApp() {
  return useOutletContext<AppContext>();
}

// ── Home page copy ────────────────────────────────────────────────────────────

const homeCopy = {
  en: {
    heroTitle: "Ending Mass Surveillance.",
    heroBody: "Who's searching your license plate? Find out, and speak up before the next vote.",
    findCity: "Find your city",
    how: "How it works",
    photoAlt:
      "Red and white Flock Safety notice sign reading 24/7 video recording on a neighborhood street",
    photoLabel: "Flock Safety video-recording notice · Photo supplied by the team",
    whyLabel: "Why we exist",
    whyTitle: "Public records should work for the public.",
    facts: [
      ["Hundreds", "of license plate readers documented across cities", "Camera map"],
      ["ICE", "searches found in other cities' camera logs", "Public records"],
      ["1 vote", "Your city votes on these contracts, often with no notice", "Council record"],
    ] as [string, string, string][],
    who: "We're neighbors, organizers, students and workers in Detroit, Dearborn and Miami-Dade.",
    what: "We make camera searches public and help people act before votes.",
    howLabel: "How it works",
    howTitle: "From hidden logs to a public voice.",
    steps: [
      "We request police camera search records.",
      "We check every finding and translate it: English, Español, العربية and Kreyòl.",
      "You get alerts and a 30-second call script before the vote.",
    ],
    partners: "In coalition with",
    alertsLabel: "Stay connected",
    alertsTitle: "Get vote alerts",
    alertsBody: "Short, useful updates when a camera contract is headed to a public vote.",
    signal: "Join our Signal group",
    discord: "Join the Discord",
    substack: "Read the Substack",
    spotify: "Listen on Spotify",
    emailPrefix: "Prefer email?",
    emailLink: "Get updates",
    photosLabel: "The team at work!",
    photosBlurb: "Chapters at work — meetings, council hearings and the cameras themselves.",
  },
  es: {
    heroTitle: "Acabando con la vigilancia masiva.",
    heroBody: "¿Quién busca tu matrícula? Descúbrelo y alza la voz antes de la próxima votación.",
    findCity: "Busca tu ciudad",
    how: "Cómo funciona",
    photoAlt:
      "Señal roja y blanca de Flock Safety que anuncia grabación de video las 24 horas en una calle residencial",
    photoLabel: "Aviso de grabación de Flock Safety · Foto proporcionada por el equipo",
    whyLabel: "Por qué existimos",
    whyTitle: "Los registros públicos deben servir al público.",
    facts: [
      ["Cientos", "de lectores de matrículas en las ciudades", "Mapa de cámaras"],
      ["ICE", "aparece en registros de cámaras de otras ciudades", "Registros públicos"],
      ["1 voto", "Tu ciudad vota estos contratos, a menudo sin aviso", "Registro municipal"],
    ] as [string, string, string][],
    who: "Somos vecinos, organizadores, estudiantes y trabajadores de Detroit, Dearborn y Miami-Dade.",
    what: "Hacemos públicas las búsquedas y ayudamos a actuar antes de las votaciones.",
    howLabel: "Cómo funciona",
    howTitle: "De registros ocultos a una voz pública.",
    steps: [
      "Solicitamos los registros de búsquedas de cámaras policiales.",
      "Verificamos cada hallazgo y lo traducimos: English, Español, العربية y Kreyòl.",
      "Recibes alertas y un guion de llamada de 30 segundos antes de la votación.",
    ],
    partners: "En coalición con",
    alertsLabel: "Mantente en contacto",
    alertsTitle: "Recibe alertas de votación",
    alertsBody: "Actualizaciones breves cuando un contrato de cámaras va a votación pública.",
    signal: "Únete a nuestro grupo de Signal",
    discord: "Únete al Discord",
    substack: "Lee el Substack",
    spotify: "Escucha en Spotify",
    emailPrefix: "¿Prefieres email?",
    emailLink: "Recibe noticias",
    photosLabel: "¡El equipo en acción!",
    photosBlurb: "Los capítulos en acción: reuniones, audiencias municipales y las cámaras mismas.",
  },
  ar: {
    heroTitle: "إنهاء المراقبة الجماعية.",
    heroBody: "من يبحث عن لوحة سيارتك؟ اعرف وتكلم قبل التصويت القادم.",
    findCity: "ابحث عن مدينتك",
    how: "كيف نعمل",
    photoAlt: "لافتة حمراء وبيضاء من Flock Safety تعلن تسجيل الفيديو على مدار الساعة في شارع سكني",
    photoLabel: "إشعار تسجيل فيديو من Flock Safety · الصورة مقدمة من الفريق",
    whyLabel: "لماذا نحن هنا",
    whyTitle: "يجب أن تخدم السجلات العامة الجمهور.",
    facts: [
      ["المئات", "من قارئات لوحات السيارات في المدن", "خريطة الكاميرات"],
      ["ICE", "ظهر في سجلات كاميرات مدن أخرى", "السجلات العامة"],
      ["تصويت", "مدينتك تصوت على هذه العقود غالبًا بلا إشعار", "سجل المجلس"],
    ] as [string, string, string][],
    who: "نحن جيران ومنظمون وطلاب وعمال في ديترويت وديربورن وإنكستر وميامي-ديد.",
    what: "ننشر عمليات البحث ونساعد الناس على التحرك قبل التصويت.",
    howLabel: "كيف نعمل",
    howTitle: "من سجلات مخفية إلى صوت عام.",
    steps: [
      "نطلب سجلات بحث كاميرات الشرطة.",
      "نتحقق من كل نتيجة ونترجمها إلى English وEspañol والعربية وKreyòl.",
      "تصلك تنبيهات ونص مكالمة مدته 30 ثانية قبل التصويت.",
    ],
    partners: "بالائتلاف مع",
    alertsLabel: "ابق على اتصال",
    alertsTitle: "احصل على تنبيهات التصويت",
    alertsBody: "تحديثات قصيرة ومفيدة عندما يُعرض عقد كاميرات للتصويت العام.",
    signal: "انضم إلى مجموعة Signal",
    discord: "انضم إلى Discord",
    substack: "اقرأ Substack",
    spotify: "استمع على Spotify",
    emailPrefix: "تفضل البريد الإلكتروني؟",
    emailLink: "احصل على التحديثات",
    photosLabel: "الفريق أثناء العمل!",
    photosBlurb: "الفروع أثناء العمل: اجتماعات وجلسات المجلس والكاميرات نفسها.",
  },
  ht: {
    heroTitle: "Fini ak siveyans mas la.",
    heroBody: "Kiyès k ap chèche plak machin ou? Chèche konnen, epi pale anvan pwochen vòt la.",
    findCity: "Jwenn vil ou",
    how: "Kijan sa mache",
    photoAlt:
      "Pano wouj ak blan Flock Safety ki anonse anrejistreman videyo 24 sou 24 nan yon lari rezidansyèl",
    photoLabel: "Avi anrejistreman Flock Safety · Foto ekip la bay",
    whyLabel: "Poukisa nou la",
    whyTitle: "Dosye piblik yo dwe sèvi piblik la.",
    facts: [
      ["Plizyè santèn", "lektè plak machin nan vil yo", "Kat kamera"],
      ["ICE", "parèt nan jounal kamera lòt vil yo", "Dosye piblik"],
      ["1 vòt", "Vil ou vote sou kontra sa yo, souvan san avètisman", "Dosye konsèy"],
    ] as [string, string, string][],
    who: "Nou se vwazen, òganizatè, etidyan ak travayè nan Detroit, Dearborn ak Miami-Dade.",
    what: "Nou rann rechèch kamera yo piblik epi nou ede moun aji anvan vòt yo.",
    howLabel: "Kijan sa mache",
    howTitle: "Soti nan dosye kache pou rive nan yon vwa piblik.",
    steps: [
      "Nou mande dosye rechèch kamera lapolis yo.",
      "Nou verifye chak rezilta epi tradui li: English, Español, العربية ak Kreyòl.",
      "Ou resevwa alèt ak yon tèks apèl 30 segonn anvan vòt la.",
    ],
    partners: "An kowalisyon ak",
    alertsLabel: "Rete konekte",
    alertsTitle: "Resevwa alèt vòt",
    alertsBody: "Mizajou kout lè yon kontra kamera pral nan yon vòt piblik.",
    signal: "Antre nan gwoup Signal nou",
    discord: "Antre nan Discord la",
    substack: "Li Substack la",
    spotify: "Koute sou Spotify",
    emailPrefix: "Ou prefere imèl?",
    emailLink: "Resevwa mizajou",
    photosLabel: "Ekip la nan travay!",
    photosBlurb: "Chapit yo nan travay: reyinyon, odyans konsèy ak kamera yo menm.",
  },
} as const;

// ── Animated stat components ─────────────────────────────────────────────────

function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
  const [value, setValue] = useState(0);
  const start = useRef<number | null>(null);
  const duration = 3200;

  useEffect(() => {
    if (to === 0) return;
    start.current = null;
    let raf: number;
    function step(ts: number) {
      if (start.current === null) start.current = ts;
      const progress = Math.min((ts - start.current) / duration, 1);
      // ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * to));
      if (progress < 1) raf = requestAnimationFrame(step);
    }
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to]);

  return <>{value.toLocaleString()}{suffix}</>;
}

const AGENCIES = ["ICE", "DEA", "HSI", "CBP", "BORTAC", "USMS", "FBI"];

function AgencyCycler() {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setIndex((i) => (i + 1) % AGENCIES.length);
        setVisible(true);
      }, 300);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <span
      style={{
        display: "inline-block",
        transition: "opacity 0.3s, transform 0.3s",
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(-8px)",
      }}
    >
      {AGENCIES[index]}
    </span>
  );
}

// ── Shared loading/error states ───────────────────────────────────────────────

function LoadingState() {
  return (
    <section className="shell not-found" style={{ minHeight: "400px" }}>
      <p style={{ color: "var(--muted)" }}>Loading…</p>
    </section>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <section className="shell not-found" style={{ minHeight: "400px" }}>
      <p style={{ color: "var(--muted)" }}>{message}</p>
    </section>
  );
}

// ── Map tracks for the interactive map ───────────────────────────────────────

const tracks = [
  { startX: 10, endX: 84, startY: 82, endY: 68 },
  { startX: 18, endX: 76, startY: 62, endY: 38 },
  { startX: 13, endX: 83, startY: 42, endY: 35 },
  { startX: 42, endX: 58, startY: 78, endY: 18 },
];

type MapStreet = { name: string; count: number; x: number; y: number };

function InteractiveMap({
  streets,
  selected,
  onSelect,
  layer,
}: {
  streets: MapStreet[];
  selected: MapStreet;
  onSelect: (street: MapStreet) => void;
  layer: "cameras" | "searches";
}) {
  const index = streets.findIndex((street) => street.name === selected.name);
  const track = tracks[index] ?? tracks[0];
  const markers = Array.from({ length: selected.count }, (_, markerIndex) => {
    const progress = selected.count === 1 ? 0 : markerIndex / (selected.count - 1);
    return {
      x: track.startX + (track.endX - track.startX) * progress,
      y: track.startY + (track.endY - track.startY) * progress,
    };
  });
  return (
    <div className="interactive-map" role="group">
      <picture>
        <source media="(max-width: 680px)" srcSet="./assets/unwatch-map-mobile.svg" />
        <img className="map-art" src="./assets/unwatch-map-desktop.svg" alt="" />
      </picture>
      {layer === "cameras" &&
        markers.map((marker, markerIndex) => (
          <img
            className="camera-marker"
            alt=""
            key={markerIndex}
            src="./assets/unwatch-camera.svg"
            style={{ left: `${marker.x}%`, top: `${marker.y}%` }}
          />
        ))}
      {streets.map((street) => (
        <button
          aria-pressed={street.name === selected.name}
          className={street.name === selected.name ? "map-label selected" : "map-label"}
          key={street.name}
          onClick={() => onSelect(street)}
          style={{ left: `${street.x}%`, top: `${street.y}%` }}
          type="button"
        >
          {street.name} · {street.count}
        </button>
      ))}
    </div>
  );
}


// ── Page exports ──────────────────────────────────────────────────────────────

export function HomePage() {
  const { locale } = useApp();
  const copy = homeCopy[locale] ?? homeCopy.en;
  const [cities, setCities] = useState<CityMeta[]>([]);
  const [citiesLoaded, setCitiesLoaded] = useState(false);

  useEffect(() => {
    fetchCities().then(c => { setCities(c); setCitiesLoaded(true); }).catch(() => { setCitiesLoaded(true); });
  }, []);

  const firstCity = cities[0];
  const cityBase = firstCity ? `/${locale}/${firstCity.id}` : `/${locale}`;
  const totalCameras = cities.reduce((sum, c) => sum + (c.cameras ?? 0), 0);

  const factLinks = firstCity
    ? [`${cityBase}/map`, `${cityBase}/records`, `${cityBase}/action`]
    : [`/${locale}`, `/${locale}`, `/${locale}`];

  const factLabels = copy.facts.map(([, label, source]) => [label, source] as [string, string]);

  const tickerItems = [
    "5 Metro Detroit agencies ran ICE-related searches after publicly promising they wouldn't",
    "96 cameras ring Westchester, one of Florida's most heavily Latino communities",
    "3,000+ police departments can look up your location history without a warrant",
    "Detroit's immigration ban is a department policy, not a law. It can change without a vote.",
    "566 DPD cameras share data across 7 states and 31 outside agencies",
    "Private HOA cameras feed the same database police use",
    "No state law governs ALPR data in Michigan. 180+ agencies write their own rules.",
    "Florida retains plate scan data for up to 3 years",
  ];

  return (
    <div className="home-page">
      <div className="hero-ticker" aria-hidden="true">
        <div className="hero-ticker-inner">
          {[...tickerItems, ...tickerItems].map((item, i) => (
            <span key={i}>{item} <span className="ticker-dot">·</span></span>
          ))}
        </div>
      </div>
      <section className="shell home-hero">
        <div className="home-hero-copy">
          <h1>{copy.heroTitle}</h1>
          <p>{copy.heroBody}</p>
          <div className="home-hero-actions">
            <Link className="button primary" to={firstCity ? cityBase : "#"} aria-disabled={!citiesLoaded || !firstCity}>
              {!citiesLoaded ? "Loading…" : copy.findCity + " →"}
            </Link>
          </div>
        </div>
        <figure className="home-camera-frame">
          <img
            alt={copy.photoAlt}
            src="./assets/hero.png"
          />
        </figure>
      </section>

      <div className="home-newsletter-top">
        <div className="shell">
          <NewsletterSignup />
        </div>
      </div>

      <section className="shell home-why" id="why">
        <header className="home-section-heading">
          <p className="eyebrow">{copy.whyLabel}</p>
          <h2>{copy.whyTitle}</h2>
        </header>
        <div className="home-fact-grid">
          <article>
            <strong>
              <CountUp to={totalCameras} />
            </strong>
            <p>{factLabels[0][0]}</p>
            {firstCity && <Link to={factLinks[0]}>{factLabels[0][1]} ↗</Link>}
          </article>
          <article>
            <strong><AgencyCycler /></strong>
            <p>{factLabels[1][0]}</p>
            {firstCity && <Link to={factLinks[1]}>{factLabels[1][1]} ↗</Link>}
          </article>
          <article>
            <strong className="urgent-number">
              <CountUp to={1} />
            </strong>
            <p>{factLabels[2][0]}</p>
            {firstCity && <Link to={factLinks[2]}>{factLabels[2][1]} ↗</Link>}
          </article>
        </div>
        <div className="home-about-copy">
          <p>{copy.who} {copy.what}</p>
        </div>
      </section>

      <CarouselSection cityBase={cityBase} />

      <section className="shell home-how" id="how-it-works">
        <header className="home-section-heading">
          <p className="eyebrow">{copy.howLabel}</p>
          <h2>{copy.howTitle}</h2>
        </header>
        <ol>
          {copy.steps.map((step, index) => {
            const Icon = [MdOutlineDescription, MdFactCheck, MdCampaign][index];
            return (
              <li key={step}>
                <span>0{index + 1}</span>
                <Icon aria-hidden="true" />
                <p>{step}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="shell home-instagram">
        <div className="home-instagram-heading">
          <p className="eyebrow">Follow along</p>
          <a
            className="instagram-handle"
            href="https://www.instagram.com/unwatchedorg"
            rel="noreferrer"
            target="_blank"
          >
            @unwatchedorg ↗
          </a>
        </div>
        <InstagramGrid />
      </section>

      <section className="shell home-partners">
        <p className="eyebrow">{copy.partners}</p>
        <div className="partner-logos">
          <img src="./assets/logo-hgo.png" alt="Hot Girls Organize" title="Hot Girls Organize" />
          <img src="./assets/logo-fiu.webp" alt="Florida International University" title="FIU: Florida International University" />
          <img src="./assets/logo-wsu.png" alt="Wayne State University" title="WSU: Wayne State University" />
          <img src="./assets/logo-blocbybloc.png" alt="Block by Bloc" title="Block by Bloc" />
          {/* Duplicate set for seamless mobile marquee loop */}
          <img src="./assets/logo-hgo.png" alt="" className="logo-dupe" aria-hidden="true" />
          <img src="./assets/logo-fiu.webp" alt="" className="logo-dupe" aria-hidden="true" />
          <img src="./assets/logo-wsu.png" alt="" className="logo-dupe" aria-hidden="true" />
          <img src="./assets/logo-blocbybloc.png" alt="" className="logo-dupe" aria-hidden="true" />
        </div>
      </section>

      <section className="shell home-connect">
        <div>
          <p className="eyebrow">{copy.alertsLabel}</p>
          <h2>{copy.alertsTitle}</h2>
          <p>{copy.alertsBody}</p>
        </div>
        <div className="connect-actions">
          <a
            className="button light"
            href="https://signal.group/#CjQKIAKqXD1VtFfJfk8RCeeHlGP_7wkizWQgH4vyg4-ggZSlEhD5MZbLrcWA3tMgO0kdk8mC"
            rel="noreferrer"
            target="_blank"
          >
            {copy.signal} ↗
          </a>
          <a
            className="button outline"
            href="https://discord.gg/mHQ9tw4SV"
            rel="noreferrer"
            target="_blank"
          >
            {copy.discord} ↗
          </a>
          <a
            className="button outline"
            href="https://unwatchedorg.substack.com/"
            rel="noreferrer"
            target="_blank"
          >
            {copy.substack} ↗
          </a>
          <a
            className="button outline"
            href="https://open.spotify.com/show/0njhq3GFjlcuebHNbnFomB"
            rel="noreferrer"
            target="_blank"
          >
            {copy.spotify} ↗
          </a>
          <a className="button outline" href="https://www.facebook.com/share/14xSyN2UcEB/?mibextid=wwXIfr" rel="noreferrer" target="_blank">
            Join our Facebook group ↗
          </a>
        </div>
        <nav aria-label="Social media" className="home-socials">
          <a aria-label="Email" href="mailto:unwatchedorg@proton.me" title="Email">
            <MdEmail aria-hidden="true" />
          </a>
          <a aria-label="Instagram" href="https://www.instagram.com/unwatchedorg?fqnt=bmhwYmFlNzdsZXU3" rel="noreferrer" target="_blank" title="Instagram">
            <FaInstagram aria-hidden="true" />
          </a>
          <a aria-label="Facebook" href="https://www.facebook.com/share/14xSyN2UcEB/?mibextid=wwXIfr" rel="noreferrer" target="_blank" title="Facebook">
            <FaFacebook aria-hidden="true" />
          </a>
          <a aria-label="X" href="https://x.com/unwatchedorg?s=11" rel="noreferrer" target="_blank" title="X">
            <FaXTwitter aria-hidden="true" />
          </a>
        </nav>
      </section>
      <PhotoStrip blurb={copy.photosBlurb} heading={copy.photosLabel} />
    </div>
  );
}

export function OverviewPage() {
  const { locale, t, cityId } = useApp();
  const [feed, setFeed] = useState<PublicFeed | null>(null);
  const [error, setError] = useState("");
  const base = `/${locale}/${cityId}`;

  useEffect(() => {
    if (!cityId) return;
    setFeed(null);
    setError("");
    fetchFeed(cityId)
      .then(setFeed)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Failed to load"));
  }, [cityId]);

  if (error) return <ErrorState message={error} />;
  if (!feed) return <LoadingState />;

  const cityName = feed.city.name;
  const nextAlert = feed.alerts?.[0];
  const topLandmark = [...(feed.landmarks ?? [])].sort((a, b) => b.camera_count - a.camera_count)[0];
  const topLandmarkLabel = topLandmark ? (topLandmark.label[locale] ?? topLandmark.label.en ?? "") : null;

  const leadHeadline =
    feed.lead.kind === "immigration_search"
      ? `ICE and immigration agencies searched ${cityName}'s cameras ${feed.lead.count} times.`
      : feed.lead.kind === "federal_search"
        ? `Federal agencies ran ${feed.lead.count} searches on ${cityName}'s cameras.`
        : `${feed.totals.cameras} surveillance cameras are watching ${cityName}.`;

  const stats: { value: string | number; label: string; accent?: boolean }[] = [
    { value: feed.totals.cameras, label: t.camerasMapped },
  ];
  if (feed.lead.kind === "immigration_search" && feed.lead.count) {
    stats.push({ value: feed.lead.count, label: "immigration-related searches", accent: true });
  } else if (feed.lead.kind === "federal_search" && feed.lead.count) {
    stats.push({ value: feed.lead.count, label: "federal agency searches", accent: true });
  } else if (feed.totals.federal_searches) {
    stats.push({ value: feed.totals.federal_searches, label: "federal agency searches" });
  }
  if (topLandmark && topLandmarkLabel) {
    stats.push({ value: topLandmark.camera_count, label: `cameras near ${topLandmarkLabel}` });
  }
  if (nextAlert && nextAlert.days_until !== null && nextAlert.days_until !== undefined) {
    stats.push({
      value: nextAlert.days_until === 0 ? "Today" : String(nextAlert.days_until),
      label: nextAlert.days_until === 0 ? "vote is today" : "days until the vote",
      accent: true,
    });
  }

  return (
    <>
      <section className="shell overview-hero">
        <div className="overview-lead">
          <p className="eyebrow">{feed.city.display_name}</p>
          <h1>{leadHeadline}</h1>
          <p>
            unwatched turns scattered public records into a clear picture of who's watching — and
            what you can do about it.
          </p>
          <div className="overview-cta">
            <Link className="button primary" to={`${base}/action`}>
              {t.action} →
            </Link>
            <Link className="button secondary" to={`${base}/map`}>
              {t.viewMap}
            </Link>
          </div>
        </div>
        <div className="overview-stats">
          {stats.map((s, i) => (
            <div className={s.accent ? "accent" : ""} key={i}>
              <strong>{s.value}</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      {nextAlert && (
        <section className="shell urgent-card">
          <div>
            <p className="eyebrow">{t.urgentTitle}</p>
            <h2>{t.urgentBody}</h2>
          </div>
          <Link className="button light" to={`${base}/action`}>
            {t.actNow} →
          </Link>
        </section>
      )}

      <section className="shell route-cards">
        <Link to={`${base}/map`}>
          <span>01</span>
          <h2>{t.viewMap}</h2>
          <p>{t.mapBody}</p>
          <b>→</b>
        </Link>
        <Link to={`${base}/records`}>
          <span>02</span>
          <h2>{t.viewRecords}</h2>
          <p>{t.recordsBody}</p>
          <b>→</b>
        </Link>
        <Link to={`${base}/action`}>
          <span>03</span>
          <h2>{t.action}</h2>
          <p>{t.actionBody}</p>
          <b>→</b>
        </Link>
      </section>
    </>
  );
}

export function MapPage() {
  const { t, cityId, locale } = useApp();
  const [feed, setFeed] = useState<PublicFeed | null>(null);
  const [error, setError] = useState("");
  const [MapComponents, setMapComponents] = useState<any>(null);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    if (!cityId) return;
    setFeed(null);
    fetchFeed(cityId)
      .then(setFeed)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Failed to load"));
  }, [cityId]);

  // Lazy-load react-leaflet to avoid SSR issues
  useEffect(() => {
    import("react-leaflet").then((mod) => setMapComponents(mod));
  }, []);

  if (error) return <ErrorState message={error} />;
  if (!feed || !MapComponents) return <LoadingState />;

  const { MapContainer, TileLayer, CircleMarker, Popup } = MapComponents;

  const cityName = feed.city.name;
  const bbox: [number, number, number, number] = feed.bbox ?? [42.25, -83.29, 42.46, -82.91];
  const centerLat = (bbox[0] + bbox[2]) / 2;
  const centerLng = (bbox[1] + bbox[3]) / 2;

  const cameras = feed.cameras ?? [];
  const landmarks = feed.landmarks.filter((lm: any) => lm.camera_count > 0);

  const opCounts: Record<string, number> = {};
  cameras.forEach((c) => {
    const key = c.operator || "Unknown";
    opCounts[key] = (opCounts[key] ?? 0) + 1;
  });
  const topOps = Object.entries(opCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const shades = ["#0a1a36", "#1e3a9e", "#2d55c8", "#5b8def", "#93b4f7"];
  const opColor: Record<string, string> = Object.fromEntries(topOps.map(([op], i) => [op, shades[i]]));

  const visibleCameras = selected ? cameras.filter((c) => (c.operator || "Unknown") === selected) : cameras;

  return (
    <section className="shell content-page">
      <div className="page-heading">
        <p className="eyebrow">{cityName}</p>
        <h1>{t.mapTitle}</h1>
        <p>{t.mapBody}</p>
      </div>
      <div className="leaflet-map-layout">
        <div className="leaflet-map-wrap">
          <MapContainer
            center={[centerLat, centerLng]}
            zoom={13}
            style={{ height: "100%", width: "100%", borderRadius: "16px" }}
            scrollWheelZoom={true}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {visibleCameras.map((cam, i) => (
              <CircleMarker
                key={i}
                center={[cam.lat, cam.lng]}
                radius={6}
                pathOptions={{
                  color: "#0a1a36",
                  fillColor: opColor[cam.operator] ?? "#1e3a9e",
                  fillOpacity: 0.85,
                  weight: 1,
                }}
              >
                <Popup>{cam.operator}</Popup>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>
        <aside className="map-panel">
          {/* Alert CTA */}
          {feed.alerts && feed.alerts.length > 0 && (
            <Link
              to={`/${locale}/${cityId}/action`}
              className="map-alert-cta"
            >
              <span className="eyebrow" style={{ color: "var(--red)" }}>Vote alert</span>
              <p>{feed.alerts[0].title?.[locale] ?? feed.alerts[0].title?.en ?? "Upcoming vote"}</p>
              <span>Act now →</span>
            </Link>
          )}

          {/* Operator breakdown */}
          <div className="map-operator-breakdown">
            <p className="eyebrow" style={{ marginBottom: "12px" }}>By operator</p>
            <div style={{ marginBottom: "14px" }}>
              <strong style={{ fontSize: "44px", fontWeight: 820, letterSpacing: "-0.05em", lineHeight: 1 }}>
                {selected ? visibleCameras.length : feed.totals.cameras}
              </strong>
              <p style={{ fontSize: "12px", color: "var(--muted)", fontWeight: 600, marginTop: "2px" }}>
                {selected ? `${selected} cameras` : "license plate cameras installed"}
              </p>
            </div>
            <div className="operator-bar" style={{ marginBottom: "12px" }}>
              {topOps.map(([op, count], i) => (
                <div
                  key={op}
                  style={{
                    width: `${(count / (cameras.length || 1)) * 100}%`,
                    background: shades[i],
                    opacity: selected && selected !== op ? 0.25 : 1,
                    transition: "opacity 0.15s ease",
                  }}
                  title={`${op}: ${count}`}
                />
              ))}
              {(() => {
                const topTotal = topOps.reduce((s, [, c]) => s + c, 0);
                const rest = (cameras.length || 1) - topTotal;
                return rest > 0 ? <div style={{ flex: 1, background: "rgb(10 26 54 / 15%)" }} title={`Other: ${rest}`} /> : null;
              })()}
            </div>
            <div className="operator-labels">
              {topOps.map(([op, count], i) => (
                <button
                  key={op}
                  className={`op-filter-row${selected === op ? " active" : ""}`}
                  onClick={() => setSelected(selected === op ? null : op)}
                  type="button"
                >
                  <span className="op-dot" style={{ background: shades[i], opacity: selected && selected !== op ? 0.3 : 1 }} />
                  <span style={{ opacity: selected && selected !== op ? 0.4 : 1 }}>{count} {op}</span>
                  {selected === op && <span className="op-clear">✕</span>}
                </button>
              ))}
            </div>
          </div>

          {/* Corridors — cameras installed, not searches */}
          {landmarks.length > 0 && (
            <div className="landmark-list">
              <p className="eyebrow" style={{ marginBottom: "8px", textAlign: "left" }}>Hot spots</p>
              {[...landmarks].sort((a: any, b: any) => b.camera_count - a.camera_count).map((lm: any) => (
                <div key={lm.id} className="landmark-item">
                  <span>{lm.label[locale] ?? lm.label.en}</span>
                  <span className="landmark-count">
                    <strong>{lm.camera_count}</strong>
                    <small> cameras</small>
                  </span>
                </div>
              ))}
            </div>
          )}

        </aside>
      </div>
    </section>
  );
}

export function RecordsPage() {
  const { locale, t, cityId } = useApp();
  return <RecordsExplorer citySlug={cityId} locale={locale} t={t} />;
}

export function AgencyProfilePage() {
  const { agencySlug = "" } = useParams();
  const { locale, t, cityId } = useApp();
  return (
    <AgencyProfile
      agencySlug={agencySlug}
      citySlug={cityId}
      locale={locale}
      t={t}
    />
  );
}

export function SearchRecordPage() {
  const { searchId = "" } = useParams();
  const { locale, t, cityId } = useApp();
  return (
    <SearchRecordDetail
      citySlug={cityId}
      locale={locale}
      searchId={searchId}
      t={t}
    />
  );
}

export function ActionPage() {
  const { locale, t, cityId } = useApp();
  const [feed, setFeed] = useState<PublicFeed | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const upcomingRef = useRef<HTMLDivElement>(null);
  const historyScrollRef = useRef<HTMLDivElement>(null);
  const [upcomingPos, setUpcomingPos] = useState({ start: true, end: false });
  const [historyPos, setHistoryPos] = useState({ start: true, end: false });
  const [upcomingOpen, setUpcomingOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  function updateScrollPos(el: HTMLDivElement, set: (p: { start: boolean; end: boolean }) => void) {
    set({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  }

  function scrollSection(ref: React.RefObject<HTMLDivElement>, dir: 1 | -1) {
    const el = ref.current;
    if (!el) return;
    const cardW = (el.firstElementChild as HTMLElement)?.offsetWidth ?? 380;
    el.scrollBy({ left: dir * (cardW + 20), behavior: "smooth" });
  }

  // After feed renders, check if scroll containers overflow
  useEffect(() => {
    const check = () => {
      if (upcomingRef.current) updateScrollPos(upcomingRef.current, setUpcomingPos);
      if (historyScrollRef.current) updateScrollPos(historyScrollRef.current, setHistoryPos);
    };
    // Small delay to let layout settle
    const t = window.setTimeout(check, 60);
    return () => window.clearTimeout(t);
  });

  useEffect(() => {
    if (!cityId) return;
    fetchFeed(cityId)
      .then(setFeed)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Failed to load"));
  }, [cityId]);

  if (error) return <ErrorState message={error} />;
  if (!feed) return <LoadingState />;

  const cityName = feed.city.name;
  const rawScript =
    feed.call_script?.[locale] ?? feed.call_script?.en ?? t.script;
  const script = rawScript.replace("{city}", cityName);

  const historicalVotes = feed.historical_votes ?? [];

  async function copyScript() {
    await navigator.clipboard.writeText(script);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

const callPhone = feed.call_targets?.[0]?.phone
    ? `tel:${feed.call_targets[0].phone}`
    : "";
  const nextAlert = feed.alerts?.[0];
  const daysUntil = nextAlert?.days_until;

  // Resolve body name from feed.bodies (localized)
  const bodyId = nextAlert?.body as string | undefined;
  const bodyLabel = bodyId
    ? ((feed.bodies?.[bodyId] as Record<string, string> | undefined)?.[locale]
      ?? (feed.bodies?.[bodyId] as Record<string, string> | undefined)?.en
      ?? bodyId)
    : feed.city.display_name;

  // Format the alert date for display
  const alertDateDisplay = nextAlert?.date
    ? new Date(nextAlert.date + "T12:00:00").toLocaleDateString(
        locale === "ar" ? "ar" : locale === "es" ? "es" : locale === "ht" ? "fr" : "en-US",
        { weekday: "long", year: "numeric", month: "long", day: "numeric" }
      )
    : "Date TBA";

  // Call target label (localized)
  const callTargetLabel = feed.call_targets?.[0]?.label
    ? (typeof feed.call_targets[0].label === "object"
        ? (feed.call_targets[0].label as Record<string, string>)[locale]
          ?? (feed.call_targets[0].label as Record<string, string>).en
        : feed.call_targets[0].label as string)
    : bodyLabel;

  // Top finding for proposal details
  const topFinding = nextAlert
    ? feed.findings.find((f) => f.id === (nextAlert as any).finding_id) ?? feed.findings[0]
    : feed.findings[0];
  const proposalSummary = topFinding?.summaries?.[locale] ?? topFinding?.summaries?.en ?? "";

  return (
    <section className="action-hub">
      {/* ── Urgency hero ───────────────────────────────── */}
      <div className="action-hero">
        <div className="shell action-hero-inner">
          <div className="action-hero-lead">
            {daysUntil !== undefined && daysUntil !== null && (
              <div className="action-countdown">
                <strong>{daysUntil === 0 ? "Today" : daysUntil}</strong>
                <span>{daysUntil === 0 ? "vote is today" : "days until the vote"}</span>
              </div>
            )}
            <h1>{t.actionTitle}</h1>
            <p>{t.actionBody}</p>
          </div>
          <div className="action-script-card">
            <p className="eyebrow">{t.scriptLabel}</p>
            <blockquote>&ldquo;{script}&rdquo;</blockquote>
            <div className="action-script-btns">
              <button className="button primary" onClick={copyScript} type="button">
                {copied ? t.copied : t.copy}
              </button>
              {callPhone && (
                <a className="button outline" href={callPhone}>
                  {t.call} ↗
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Current votes ──────────────────────────────── */}
      <div className="shell current-votes-section">
        <div className="section-scroll-heading">
          <button
            className={`vote-history-title accordion-toggle${upcomingOpen ? " open" : ""}`}
            onClick={() => setUpcomingOpen(o => !o)}
            type="button"
          >
            Upcoming Votes <span className="accordion-chevron">{upcomingOpen ? "▲" : "▼"}</span>
          </button>
          {upcomingOpen && (
          <div className="scroll-arrows">
            <button
              aria-label="Scroll left"
              disabled={upcomingPos.start}
              onClick={() => scrollSection(upcomingRef, -1)}
              type="button"
            >←</button>
            <button
              aria-label="Scroll right"
              disabled={upcomingPos.end}
              onClick={() => scrollSection(upcomingRef, 1)}
              type="button"
            >→</button>
          </div>
          )}
        </div>
        {upcomingOpen && (
        <div
          className="current-votes-grid"
          ref={upcomingRef}
          onScroll={(e) => updateScrollPos(e.currentTarget, setUpcomingPos)}
        >
          {(feed.alerts ?? []).slice(0, 8).map((alert, ai) => {
            const aBodyId = alert.body as string | undefined;
            const aBodyLabel = aBodyId
              ? ((feed.bodies?.[aBodyId] as Record<string, string> | undefined)?.[locale]
                ?? (feed.bodies?.[aBodyId] as Record<string, string> | undefined)?.en
                ?? aBodyId)
              : feed.city.display_name;
            const isTba = (alert as any).tba === true || !alert.date;
            const aDateDisplay = alert.date
              ? new Date(alert.date + "T12:00:00").toLocaleDateString(
                  locale === "ar" ? "ar" : locale === "es" ? "es" : locale === "ht" ? "fr" : "en-US",
                  { month: "short", day: "numeric", year: "numeric" }
                )
              : "Date TBA";
            const aFinding = feed.findings.find((f) => f.id === (alert as any).finding_id) ?? (ai === 0 ? topFinding : null);
            const aSummary = aFinding?.summaries?.[locale] ?? aFinding?.summaries?.en ?? "";
            const days = alert.days_until;
            const mapsQuery = encodeURIComponent(`${aBodyLabel} ${feed.city.name}`);
            const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`;
            return (
              <article className="history-card result-upcoming" key={alert.finding_id ?? ai}>
                <div className="history-card-top">
                  {!isTba && days !== undefined && (
                    <span className="upcoming-days">
                      {days === 0 ? "Today" : `${days}d`}
                    </span>
                  )}
                  <time>{aDateDisplay}</time>
                </div>
                <h3>
                  {aFinding?.vendor
                    ? `Renew ${aFinding.vendor}'s camera contract`
                    : t.proposalTitle}
                </h3>
                <p>
                  {aSummary && !aSummary.startsWith("[mock]")
                    ? aSummary
                    : aBodyLabel}
                </p>
                <div className="history-card-footer">
                  <a
                    className="maps-link"
                    href={mapsUrl}
                    rel="noreferrer"
                    target="_blank"
                  >
                    📍 {aBodyLabel} ↗
                  </a>
                  {aFinding?.amount_usd ? (
                    <Link
                      className="history-card-cta"
                      to={`/${locale}/${cityId}/action/proposal/flock-renewal`}
                    >
                      {t.readProposal} →
                    </Link>
                  ) : (
                    <Link
                      className="history-card-cta"
                      to={`/${locale}/${cityId}/action`}
                    >
                      Get updates →
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
          {(!feed.alerts || feed.alerts.length === 0) && (
            <article className="history-card result-upcoming">
              <div className="history-card-top">
                <span className="result upcoming">No upcoming votes</span>
              </div>
              <h3>Check back soon</h3>
              <p>No votes are currently scheduled. Sign up for alerts to be notified.</p>
            </article>
          )}
        </div>
        )}
      </div>

      {/* ── Vote History ───────────────────────────────── */}
      <div className="shell vote-history-section">
        <div className="section-scroll-heading">
          <button
            className={`vote-history-title accordion-toggle${historyOpen ? " open" : ""}`}
            onClick={() => setHistoryOpen(o => !o)}
            type="button"
          >
            Vote History <span className="accordion-chevron">{historyOpen ? "▲" : "▼"}</span>
          </button>
          {historyOpen && (
          <div className="scroll-arrows">
            <button
              aria-label="Scroll left"
              disabled={historyPos.start}
              onClick={() => scrollSection(historyScrollRef, -1)}
              type="button"
            >←</button>
            <button
              aria-label="Scroll right"
              disabled={historyPos.end}
              onClick={() => scrollSection(historyScrollRef, 1)}
              type="button"
            >→</button>
          </div>
          )}
        </div>
        {historyOpen && (
        <div
          className="vote-history-grid"
          ref={historyScrollRef}
          onScroll={(e) => updateScrollPos(e.currentTarget, setHistoryPos)}
        >
          {historicalVotes.filter((vote) => !vote._needs_vote_verification).map((vote, vi) => (
            <article className={`history-card result-${vote.result}`} key={`${vote.date}-${vi}`}>
              <div className="history-card-top">
                <span className={`result ${vote.result}`}>
                  {vote.result === "win" ? t.win : t.loss}
                </span>
                <time>{vote.date_display}</time>
              </div>
              <h3>{vote.title}</h3>
              <p>{vote.summaries?.[locale as keyof typeof vote.summaries] ?? vote.summaries?.en ?? ""}</p>
              {(vote.proposal_url || vote.source || vote.proposal_coming_soon) && (
                <div className="history-card-links">
                  {vote.proposal_url && (
                    <a href={vote.proposal_url} target="_blank" rel="noreferrer">Read the proposal ↗</a>
                  )}
                  {vote.source && (
                    <a href={vote.source} target="_blank" rel="noreferrer">Source ↗</a>
                  )}
                  {vote.proposal_coming_soon && !vote.proposal_url && (
                    <span>Proposal coming soon</span>
                  )}
                </div>
              )}
            </article>
          ))}
          {historicalVotes.length === 0 && (
            <article className="history-card result-upcoming">
              <div className="history-card-top">
                <span className="result upcoming">No history yet</span>
              </div>
              <h3>No recorded votes</h3>
              <p>Vote history will appear here as contracts come up for decision.</p>
            </article>
          )}
        </div>
        )}
      </div>
      {/* ── Newsletter signup ──────────────────────────── */}
      <div className="shell">
        <NewsletterSignup />
      </div>

      <div className="shell">
        <ShareCard feed={feed} locale={locale} t={t} />
      </div>
    </section>
  );
}

export function ProposalPage() {
  const { locale, t, cityId } = useApp();
  const sections = [
    { title: t.proposalOverview, body: t.proposalOverviewBody },
    { title: t.moneyAndTerm, body: t.moneyAndTermBody },
    { title: t.dataUse, body: t.dataUseBody },
  ];
  const concerns = [t.concernOne, t.concernTwo, t.concernThree, t.concernFour];
  return (
    <section className="shell proposal-page">
      <Link className="back-link" to={`/${locale}/${cityId}/action`}>
        ← {t.backToAction}
      </Link>
      <div className="proposal-hero">
        <div>
          <p className="eyebrow">{t.proposalKicker}</p>
          <h1>{t.proposalPageTitle}</h1>
          <p>{t.proposalPageIntro}</p>
        </div>
        <aside>
          <div>
            <strong>{t.proposalCost}</strong>
            <span>{t.proposalCostLabel}</span>
          </div>
          <div>
            <strong>{t.proposalTerm}</strong>
            <span>{t.proposalTermLabel}</span>
          </div>
          <time>Date TBA</time>
        </aside>
      </div>
      <div className="proposal-sections">
        {sections.map((section, index) => (
          <article key={section.title}>
            <span>0{index + 1}</span>
            <div>
              <h2>{section.title}</h2>
              <p>{section.body}</p>
            </div>
          </article>
        ))}
      </div>
      <section className="concerns">
        <p className="eyebrow">{t.keyConcerns}</p>
        <ul>
          {concerns.map((concern) => (
            <li key={concern}>{concern}</li>
          ))}
        </ul>
      </section>
      <p className="proposal-source">
        {t.sourceDocument}{" "}
        <a href="./data/detroit/LPR_Specification_Report_05182023.pdf" target="_blank" rel="noreferrer">
          View PDF ↗
        </a>
      </p>
    </section>
  );
}

export function NotFoundPage() {
  const { locale, t } = useApp();
  return (
    <section className="shell not-found">
      <h1>404</h1>
      <p>{t.notFound}</p>
      <Link className="button primary" to={`/${locale}`}>
        {t.backHome}
      </Link>
    </section>
  );
}
