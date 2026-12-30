import { useOutletContext } from "react-router";
import type { AppContext } from "./RootLayout";

/* ---------------------------------------------------------------------------
   Campuses and Partners.

   Kept in their own file so pages.tsx is untouched. Both pages reuse the
   existing shell, eyebrow, page-heading and partner-logos styles, and the
   logos already committed in public/assets, so nothing new is fetched and
   nothing leaves the site.

   The four organisations below are the same four already shown on the home
   page under "In coalition with" — this does not name anyone new.
   --------------------------------------------------------------------------- */

function useApp() {
  return useOutletContext<AppContext>();
}

type Entry = {
  name: string;
  logo?: string;
  place: string;
  note: Record<string, string>;
};

const CAMPUSES: Entry[] = [
  {
    name: "Wayne State University",
    logo: "./assets/logo-wsu.png",
    place: "Detroit, MI",
    note: {
      en: "Our first campus. Working on the city's no-sharing ordinance and plate-reader oversight.",
      es: "Nuestro primer campus. Trabajando en la ordenanza de no compartir datos y la supervisión de los lectores de placas.",
      ar: "أول حرم جامعي لنا. نعمل على مرسوم منع مشاركة البيانات والرقابة على قارئات اللوحات.",
      ht: "Premye kanpis nou. N ap travay sou lwa vil la kont pataj done ak sipèvizyon kamera plak yo.",
    },
  },
  {
    name: "Florida International University",
    logo: "./assets/logo-fiu.webp",
    place: "Miami, FL",
    note: {
      en: "Keeping the Miami-Dade camera suspensions permanent, and watching the state roads ban.",
      es: "Manteniendo permanentes las suspensiones de cámaras en Miami-Dade y vigilando la prohibición en carreteras estatales.",
      ar: "الإبقاء على تعليق الكاميرات في ميامي-ديد بشكل دائم، ومتابعة الحظر على الطرق السريعة بالولاية.",
      ht: "Kenbe sispansyon kamera Miami-Dade yo pou toutan, epi siveye entèdiksyon sou wout eta yo.",
    },
  },
  {
    name: "University of Michigan",
    place: "Ann Arbor, MI",
    note: {
      en: "Campus surveillance audit, student privacy policy and records transparency.",
      es: "Auditoría de vigilancia en el campus, política de privacidad estudiantil y transparencia de registros.",
      ar: "تدقيق المراقبة في الحرم الجامعي، وسياسة خصوصية الطلاب، وشفافية السجلات.",
      ht: "Odit siveyans sou kanpis la, politik vi prive elèv yo ak transparans dosye yo.",
    },
  },
  {
    name: "Morgan State University",
    place: "Baltimore, MD",
    note: {
      en: "New chapter. Starting with a campus surveillance audit and first records requests.",
      es: "Capítulo nuevo. Empezando con una auditoría de vigilancia en el campus y las primeras solicitudes de registros.",
      ar: "فرع جديد. يبدأ بتدقيق المراقبة في الحرم الجامعي وأولى طلبات السجلات.",
      ht: "Nouvo chapit. N ap kòmanse ak yon odit siveyans sou kanpis la ak premye demann dosye yo.",
    },
  },
  {
    name: "Western Michigan University",
    place: "Kalamazoo, MI",
    note: {
      en: "New chapter. Mapping local plate readers and tracking the city's contracts.",
      es: "Capítulo nuevo. Mapeando los lectores de matrículas locales y siguiendo los contratos de la ciudad.",
      ar: "فرع جديد. رسم خريطة قارئات اللوحات المحلية ومتابعة عقود المدينة.",
      ht: "Nouvo chapit. N ap kat kamera plak lokal yo epi swiv kontra vil la.",
    },
  },
  {
    name: "University of Miami",
    place: "Miami, FL",
    note: {
      en: "Records requests to the university and coalition work across Miami-Dade.",
      es: "Solicitudes de registros a la universidad y trabajo de coalición en Miami-Dade.",
      ar: "طلبات السجلات من الجامعة والعمل الائتلافي في ميامي-ديد.",
      ht: "Demann dosye bay inivèsite a ak travay kowalisyon nan tout Miami-Dade.",
    },
  },
];

const PARTNERS: Entry[] = [
  {
    name: "Hot Girls Organize",
    logo: "./assets/logo-hgo.png",
    place: "National",
    note: {
      en: "Youth organising and political education. We share campaign tactics and audiences.",
      es: "Organización juvenil y educación política. Compartimos tácticas de campaña y audiencias.",
      ar: "تنظيم الشباب والتثقيف السياسي. نتبادل أساليب الحملات والجمهور.",
      ht: "Òganizasyon jèn ak edikasyon politik. Nou pataje taktik kanpay ak odyans.",
    },
  },
  {
    name: "Block by Bloc",
    logo: "./assets/logo-blocbybloc.png",
    place: "National",
    note: {
      en: "Neighbourhood-level organising. Our records work feeds their local campaigns.",
      es: "Organización a nivel de barrio. Nuestro trabajo de registros alimenta sus campañas locales.",
      ar: "تنظيم على مستوى الأحياء. يغذّي عملنا في السجلات حملاتهم المحلية.",
      ht: "Òganizasyon nan katye. Travay dosye nou an bay kanpay lokal yo manje.",
    },
  },
];

const copy = {
  en: {
    campusEyebrow: "Campus chapters",
    campusTitle: "Campuses we're on.",
    campusBody:
      "Student chapters auditing campus and city surveillance, filing records requests and bringing people to the votes that decide these contracts.",
    campusMore: "Expanding to",
    partnerEyebrow: "In coalition with",
    partnerTitle: "Our partners.",
    partnerBody:
      "Organisations we work alongside. We share records, tactics and rooms — nobody here is a logo on a page.",
    start: "Don't see your school?",
    startBody: "Chapters start with three people and a first meeting. We'll walk you through the rest.",
    startCta: "Start a chapter",
  },
  es: {
    campusEyebrow: "Capítulos universitarios",
    campusTitle: "Campus donde estamos.",
    campusBody:
      "Capítulos estudiantiles que auditan la vigilancia en el campus y la ciudad, piden registros públicos y llevan gente a las votaciones que deciden estos contratos.",
    campusMore: "Expandiéndonos a",
    partnerEyebrow: "En coalición con",
    partnerTitle: "Nuestros aliados.",
    partnerBody:
      "Organizaciones con las que trabajamos. Compartimos registros, tácticas y espacios — aquí nadie es solo un logo.",
    start: "¿No ves tu universidad?",
    startBody: "Un capítulo empieza con tres personas y una primera reunión. Te guiamos con el resto.",
    startCta: "Inicia un capítulo",
  },
  ar: {
    campusEyebrow: "فروع الجامعات",
    campusTitle: "الجامعات التي نعمل فيها.",
    campusBody:
      "فروع طلابية تدقّق المراقبة في الحرم الجامعي والمدينة، وتقدّم طلبات السجلات، وتحشد الناس قبل التصويت على هذه العقود.",
    campusMore: "نتوسّع إلى",
    partnerEyebrow: "بالائتلاف مع",
    partnerTitle: "شركاؤنا.",
    partnerBody:
      "منظمات نعمل إلى جانبها. نتبادل السجلات والأساليب والقاعات — لا أحد هنا مجرد شعار على صفحة.",
    start: "لا ترى جامعتك؟",
    startBody: "يبدأ الفرع بثلاثة أشخاص واجتماع أول. سنرشدك إلى بقية الخطوات.",
    startCta: "ابدأ فرعاً",
  },
  ht: {
    campusEyebrow: "Chapit kanpis",
    campusTitle: "Kanpis kote nou ye.",
    campusBody:
      "Chapit elèv k ap odite siveyans sou kanpis la ak nan vil la, mande dosye piblik, epi mennen moun nan vòt ki deside kontra sa yo.",
    campusMore: "N ap elaji nan",
    partnerEyebrow: "An kowalisyon ak",
    partnerTitle: "Patnè nou yo.",
    partnerBody:
      "Òganizasyon nou travay ansanm avèk yo. Nou pataje dosye, taktik ak sal — pèsonn isit la se pa yon senp logo.",
    start: "Ou pa wè lekòl ou?",
    startBody: "Yon chapit kòmanse ak twa moun ak yon premye reyinyon. N ap gide ou pou rès la.",
    startCta: "Kòmanse yon chapit",
  },
} as const;

const EXPANDING = [
  "Michigan State",
  "UChicago",
  "CU Boulder",
  "University of Richmond",
  "Brown",
  "Miami of Ohio",
];

function EntryGrid({ items, locale }: { items: Entry[]; locale: keyof typeof copy }) {
  return (
    <div className="community-grid">
      {items.map((item) => (
        <article className="community-card" key={item.name}>
          <div className="community-logo">
            {item.logo ? (
              <img src={item.logo} alt={item.name} />
            ) : (
              <span aria-hidden="true">{item.name.charAt(0)}</span>
            )}
          </div>
          <div className="community-body">
            <p className="eyebrow">{item.place}</p>
            <h3>{item.name}</h3>
            <p>{item.note[locale] ?? item.note.en}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

export function CampusesPage() {
  const { locale } = useApp();
  const c = copy[locale as keyof typeof copy] ?? copy.en;

  return (
    <>
      <section className="shell page-heading">
        <p className="eyebrow">{c.campusEyebrow}</p>
        <h1>{c.campusTitle}</h1>
        <p>{c.campusBody}</p>
      </section>

      <section className="shell community-section">
        <EntryGrid items={CAMPUSES} locale={locale as keyof typeof copy} />

        <p className="eyebrow community-more-label">{c.campusMore}</p>
        <ul className="community-chips">
          {EXPANDING.map((school) => (
            <li key={school}>{school}</li>
          ))}
        </ul>

        <aside className="community-cta">
          <div>
            <h3>{c.start}</h3>
            <p>{c.startBody}</p>
          </div>
          <a className="button" href="mailto:unwatchedorg@proton.me">
            {c.startCta}
          </a>
        </aside>
      </section>
    </>
  );
}

export function PartnersPage() {
  const { locale } = useApp();
  const c = copy[locale as keyof typeof copy] ?? copy.en;

  return (
    <>
      <section className="shell page-heading">
        <p className="eyebrow">{c.partnerEyebrow}</p>
        <h1>{c.partnerTitle}</h1>
        <p>{c.partnerBody}</p>
      </section>

      <section className="shell community-section">
        <EntryGrid items={PARTNERS} locale={locale as keyof typeof copy} />
      </section>
    </>
  );
}
