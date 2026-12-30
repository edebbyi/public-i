import { useOutletContext } from "react-router";
import type { AppContext } from "./RootLayout";

/* ---------------------------------------------------------------------------
   Campuses and Partners.

   Kept in their own file so pages.tsx is untouched. Both pages reuse the
   existing shell, eyebrow, page-heading and partner-logos styles, and the
   logos already committed in public/assets, so nothing new is fetched and
   nothing leaves the site.

   The four organisations below are the same four already shown on the home
   page under "In coalition with". This does not name anyone new.
   --------------------------------------------------------------------------- */

function useApp() {
  return useOutletContext<AppContext>();
}

type Entry = {
  name: string;
  logo?: string;
  place: string;
  note: Record<string, string>;
  goal?: Record<string, string>;
};

const CAMPUSES: Entry[] = [
  {
    name: "Wayne State University",
    logo: "./assets/logo-wsu.png",
    place: "Detroit, MI",
    note: {
      en: "Our first chapter. Detroit police ran plate searches for ICE after promising they would not, and this is where we found it.",
      es: "Nuestro primer capítulo. La policía de Detroit hizo búsquedas de matrículas para ICE tras prometer que no lo haría, y aquí lo descubrimos.",
      ar: "أول فرع لنا. أجرت شرطة ديترويت عمليات بحث عن اللوحات لصالح الهجرة بعد أن وعدت بعدم ذلك، وهنا اكتشفنا الأمر.",
      ht: "Premye chapit nou. Lapolis Detroit te fè rechèch plak pou ICE apre yo te pwomèt yo pa t ap fè l, se la nou te jwenn sa.",
    },
    goal: {
      en: "Get the no-sharing ordinance passed, with a public log of every search.",
      es: "Lograr que se apruebe la ordenanza de no compartir datos, con un registro público de cada búsqueda.",
      ar: "تمرير مرسوم منع المشاركة، مع سجل علني لكل عملية بحث.",
      ht: "Fè lwa kont pataj la pase, ak yon rejis piblik pou chak rechèch.",
    },
  },
  {
    name: "Florida International University",
    logo: "./assets/logo-fiu.webp",
    place: "Miami, FL",
    note: {
      en: "Ninety-six cameras ring Westchester, one of Florida's most heavily Latino communities. This chapter got several of them suspended.",
      es: "Noventa y seis cámaras rodean Westchester, una de las comunidades más latinas de Florida. Este capítulo logró suspender varias.",
      ar: "ستّ وتسعون كاميرا تُطوّق ويستتشستر، إحدى أكثر مجتمعات فلوريدا كثافة باللاتينيين. أوقف هذا الفرع عدداً منها.",
      ht: "Katrevensèz kamera antoure Westchester, youn nan kominote ki gen plis Latino nan Florid. Chapit sa a fè sispann plizyè nan yo.",
    },
    goal: {
      en: "Make the Miami-Dade suspensions permanent before the next budget vote.",
      es: "Hacer permanentes las suspensiones de Miami-Dade antes de la próxima votación del presupuesto.",
      ar: "جعل تعليق الكاميرات في ميامي-ديد دائماً قبل التصويت على الميزانية القادمة.",
      ht: "Fè sispansyon Miami-Dade yo vin pèmanan anvan pwochen vòt bidjè a.",
    },
  },
  {
    name: "University of Michigan",
    logo: "./assets/logo-umich.png",
    place: "Ann Arbor, MI",
    note: {
      en: "A big campus with no published list of what watches it. We are building that list from the university's own records.",
      es: "Un campus grande sin una lista pública de lo que lo vigila. Estamos armando esa lista con los registros de la propia universidad.",
      ar: "حرم جامعي كبير بلا قائمة معلنة لما يراقبه. نبني تلك القائمة من سجلات الجامعة نفسها.",
      ht: "Yon gwo kanpis san okenn lis piblik sou sa k ap gade l. N ap bati lis sa a ak dosye inivèsite a li menm.",
    },
    goal: {
      en: "A full camera inventory and a student privacy policy the university has to publish.",
      es: "Un inventario completo de cámaras y una política de privacidad estudiantil que la universidad deba publicar.",
      ar: "جرد كامل للكاميرات وسياسة خصوصية للطلاب تُلزم الجامعة بنشرها.",
      ht: "Yon envantè konplè kamera ak yon politik vi prive elèv inivèsite a dwe pibliye.",
    },
  },
  {
    name: "Morgan State University",
    logo: "./assets/logo-morgan.png",
    place: "Baltimore, MD",
    note: {
      en: "Our newest chapter, in a city that has argued about aerial surveillance longer than most. Starting from the records.",
      es: "Nuestro capítulo más nuevo, en una ciudad que lleva discutiendo sobre vigilancia aérea más tiempo que la mayoría. Empezamos por los registros.",
      ar: "أحدث فروعنا، في مدينة تجادل حول المراقبة الجوية منذ وقت أطول من غيرها. نبدأ من السجلات.",
      ht: "Chapit ki pi nouvo nou an, nan yon vil ki diskite sou siveyans nan syèl la depi pi lontan pase pifò. N ap kòmanse ak dosye yo.",
    },
    goal: {
      en: "First records requests filed and a campus camera count this semester.",
      es: "Presentar las primeras solicitudes de registros y contar las cámaras del campus este semestre.",
      ar: "تقديم أولى طلبات السجلات وإحصاء كاميرات الحرم الجامعي هذا الفصل.",
      ht: "Depoze premye demann dosye yo epi konte kamera kanpis la semès sa a.",
    },
  },
  {
    name: "Western Michigan University",
    logo: "./assets/logo-wmu.png",
    place: "Kalamazoo, MI",
    note: {
      en: "A smaller city, where one contract covers most of the cameras. That makes it easier to read and easier to change.",
      es: "Una ciudad más pequeña, donde un solo contrato cubre casi todas las cámaras. Eso lo hace más fácil de leer y de cambiar.",
      ar: "مدينة أصغر، حيث يغطّي عقد واحد معظم الكاميرات. هذا يجعله أسهل في القراءة وأسهل في التغيير.",
      ht: "Yon vil pi piti, kote yon sèl kontra kouvri pifò kamera yo. Sa fè l pi fasil pou li epi pi fasil pou chanje.",
    },
    goal: {
      en: "Map every plate reader in Kalamazoo and get the contract terms on the record.",
      es: "Mapear cada lector de matrículas en Kalamazoo y dejar constancia de los términos del contrato.",
      ar: "رسم خريطة كل قارئ لوحات في كالامازو وتوثيق بنود العقد علناً.",
      ht: "Kat chak kamera plak nan Kalamazoo epi mete kondisyon kontra a nan dosye piblik.",
    },
  },
  {
    name: "Grand Valley State University",
    logo: "./assets/logo-gvsu.png",
    place: "Allendale, MI",
    note: {
      en: "West Michigan's largest public campus, split between Allendale and downtown Grand Rapids. Two separate police forces cover students, so this chapter is asking both what they run.",
      es: "El campus público más grande del oeste de Michigan, repartido entre Allendale y el centro de Grand Rapids. Dos cuerpos policiales distintos cubren a los estudiantes, así que este capítulo le pregunta a ambos qué utilizan.",
      ar: "أكبر حرم جامعي حكومي في غرب ميشيغان، موزّع بين ألينديل ووسط غراند رابيدز. يغطي الطلاب جهازا شرطة منفصلان، لذا يسأل هذا الفرع كليهما عمّا يشغّلانه.",
      ht: "Pi gwo kanpis piblik nan lwès Michigan, separe ant Allendale ak sant vil Grand Rapids. De fòs lapolis diferan kouvri elèv yo, kidonk chapit sa a ap mande tou de kisa yo itilize.",
    },
    goal: {
      en: "A written answer from both departments on what they operate and who they share it with.",
      es: "Una respuesta por escrito de ambos departamentos sobre qué operan y con quién lo comparten.",
      ar: "ردّ مكتوب من كلتا الإدارتين عمّا تشغّلانه ومع من تشاركانه.",
      ht: "Yon repons alekri nan men tou de depatman yo sou sa y ap opere ak ak kiyès yo pataje l.",
    },
  },
  {
    name: "University of Miami",
    logo: "./assets/logo-umiami.png",
    place: "Miami, FL",
    note: {
      en: "A private university, so the public records law does not reach it. We work the county's records instead, alongside FIU.",
      es: "Una universidad privada, así que la ley de registros públicos no la alcanza. Trabajamos los registros del condado, junto a FIU.",
      ar: "جامعة خاصة، فقانون السجلات العامة لا يطالها. نعمل على سجلات المقاطعة بدلاً من ذلك، إلى جانب FIU.",
      ht: "Yon inivèsite prive, kidonk lwa dosye piblik la pa rive sou li. Nou travay sou dosye konte a pito, ansanm ak FIU.",
    },
    goal: {
      en: "Get the county contracts that cover the campus released, and grow the Miami coalition.",
      es: "Conseguir que se publiquen los contratos del condado que cubren el campus y ampliar la coalición de Miami.",
      ar: "الحصول على عقود المقاطعة التي تغطي الحرم الجامعي، وتوسيع ائتلاف ميامي.",
      ht: "Fè yo pibliye kontra konte ki kouvri kanpis la, epi elaji kowalisyon Miami an.",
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
    goalLabel: "Goal",
    partnerEyebrow: "In coalition with",
    partnerTitle: "Our partners.",
    partnerBody:
      "Organisations we work alongside. We share records, tactics and rooms. Nobody here is just a logo on a page.",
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
    goalLabel: "Objetivo",
    partnerEyebrow: "En coalición con",
    partnerTitle: "Nuestros aliados.",
    partnerBody:
      "Organizaciones con las que trabajamos. Compartimos registros, tácticas y espacios. Aquí nadie es solo un logo.",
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
    goalLabel: "الهدف",
    partnerEyebrow: "بالائتلاف مع",
    partnerTitle: "شركاؤنا.",
    partnerBody:
      "منظمات نعمل إلى جانبها. نتبادل السجلات والأساليب والقاعات. لا أحد هنا مجرد شعار على صفحة.",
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
    goalLabel: "Objektif",
    partnerEyebrow: "An kowalisyon ak",
    partnerTitle: "Patnè nou yo.",
    partnerBody:
      "Òganizasyon nou travay ansanm avèk yo. Nou pataje dosye, taktik ak sal. Pèsonn isit la se pa yon senp logo.",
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

function EntryGrid({
  items,
  locale,
  goalLabel,
}: {
  items: Entry[];
  locale: keyof typeof copy;
  goalLabel?: string;
}) {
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
            {item.goal && (
              <p className="community-goal">
                <span>{goalLabel}</span>
                {item.goal[locale] ?? item.goal.en}
              </p>
            )}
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
        <EntryGrid goalLabel={c.goalLabel} items={CAMPUSES} locale={locale as keyof typeof copy} />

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
          <a
            className="button"
            href="https://calendar.app.google/NLgcpH7UTqm2HSf57"
            rel="noreferrer"
            target="_blank"
          >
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
