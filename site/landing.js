/* PublicEye landing page. Reads one local file (cities.json). No cookies,
   no storage, no analytics. Language lives only in the URL hash (#es). */
(function () {
  "use strict";

  var T = {
    en: {
      name: "English",
      plate_top: "KNOW WHO'S SEARCHING",
      headline: "Who's searching your license plate?",
      subhead: "PublicEye reads city agendas and police search logs, then tells neighbors who is searching local cameras, and when the next surveillance vote is, before it happens. No tracking. No sign-up.",
      cta: "Find your city",
      cities_h: "Pick your city",
      cities_hint: "Each city page shows its own camera searches, upcoming votes, and a 30-second call script.",
      lead_imm: "{n} immigration-related searches", lead_fed: "{n} federal agency searches", lead_cams: "{n} cameras mapped",
      cams: "{n} cameras mapped",
      vote: "Vote {when}: {action}", in_days: "in {n} days", tomorrow: "tomorrow", today: "today",
      open: "Open {city} →", sample_tag: "Sample data",
      do_h: "What you can do",
      steps: [["Check your city", "See who searched your city's cameras, and why."],
              ["Speak up before the vote", "Get the date, what to ask for, and a 30-second script. You don't have to give your name."],
              ["Share your thoughts", "Tell organizers why the cameras worry you, with no account. Your words reach the council with names removed."]],
      safe_h: "Built to protect you",
      safe: ["No cookies, no accounts, no analytics.",
             "We never ask for your address or your location.",
             "This site loads nothing from other companies. Your browser enforces it.",
             "The AI that reads records runs on a volunteer's laptop, not in the cloud.",
             "We never publish license plates, officer names, or case numbers."],
      how_h: "How it works",
      how_intro: "A small, local AI model does the reading. People make the decisions.",
      how: ["Public records go in: council agendas, police search logs from records requests, and crowdsourced camera locations from OpenStreetMap and DeFlock.",
            "A small AI model on a volunteer's laptop finds surveillance items and translates them. Search counts come from exact rules, not AI.",
            "A local volunteer checks every finding against the original document before anything is published.",
            "Neighbors get vote alerts, call scripts, and share cards in their own language."],
      how_note: "Open source, runs offline, and built with the communities it serves.",
      org_h: "Bring PublicEye to your city",
      org_text: "It runs on an ordinary laptop. Everything a city needs fits in one settings file: its streets, its public bodies, its languages.",
      repo: "See the code", contact: "Contact the team",
      partners: "Built with: {list}",
      foot: "Camera locations © OpenStreetMap contributors, mapped through DeFlock.",
      sample: "SAMPLE DATA: numbers on this site are made up for testing.",
      actions: { new_contract: "new camera contract", renewal: "contract renewal", expansion: "more cameras",
                 removal: "remove cameras", data_sharing: "data-sharing deal", policy: "surveillance policy",
                 funding: "camera funding", other: "surveillance item" }
    },
    es: {
      name: "Español",
      plate_top: "SEPA QUIÉN BUSCA",
      headline: "¿Quién está buscando su placa?",
      subhead: "PublicEye lee las agendas municipales y los registros de búsqueda de la policía, y avisa a los vecinos quién está buscando en las cámaras locales y cuándo es la próxima votación sobre vigilancia, antes de que ocurra. Sin rastreo. Sin registro.",
      cta: "Busque su ciudad",
      cities_h: "Elija su ciudad",
      cities_hint: "Cada ciudad tiene su página con sus búsquedas en las cámaras, sus próximas votaciones y un guion para llamar en 30 segundos.",
      lead_imm: "{n} búsquedas relacionadas con inmigración", lead_fed: "{n} búsquedas de agencias federales", lead_cams: "{n} cámaras mapeadas",
      cams: "{n} cámaras mapeadas",
      vote: "Votación {when}: {action}", in_days: "en {n} días", tomorrow: "mañana", today: "hoy",
      open: "Abrir {city} →", sample_tag: "Datos de prueba",
      do_h: "Lo que puede hacer",
      steps: [["Revise su ciudad", "Vea quién buscó en las cámaras de su ciudad y por qué."],
              ["Hable antes de la votación", "Conozca la fecha, qué pedir y un guion de 30 segundos. No tiene que dar su nombre."],
              ["Comparta lo que piensa", "Diga a los organizadores por qué le preocupan las cámaras, sin crear cuenta. Sus palabras llegan al concejo sin nombres."]],
      safe_h: "Hecho para protegerle",
      safe: ["Sin cookies, sin cuentas, sin analíticas.",
             "Nunca pedimos su dirección ni su ubicación.",
             "Este sitio no carga nada de otras empresas. Su navegador lo garantiza.",
             "La IA que lee los documentos funciona en la computadora de un voluntario, no en la nube.",
             "Nunca publicamos placas, nombres de agentes ni números de caso."],
      how_h: "Cómo funciona",
      how_intro: "Un modelo de IA pequeño y local hace la lectura. Las personas toman las decisiones.",
      how: ["Entran documentos públicos: agendas del concejo, registros de búsqueda obtenidos por solicitudes de información y ubicaciones de cámaras de OpenStreetMap y DeFlock.",
            "Un modelo de IA pequeño en la computadora de un voluntario encuentra los temas de vigilancia y los traduce. Los conteos de búsquedas salen de reglas exactas, no de la IA.",
            "Un voluntario local revisa cada hallazgo con el documento original antes de publicar nada.",
            "Los vecinos reciben alertas de votación, guiones para llamar e imágenes para compartir en su idioma."],
      how_note: "Código abierto, funciona sin internet y está hecho con las comunidades a las que sirve.",
      org_h: "Lleve PublicEye a su ciudad",
      org_text: "Funciona en una computadora común. Todo lo que una ciudad necesita cabe en un archivo de configuración: sus calles, sus órganos públicos y sus idiomas.",
      repo: "Ver el código", contact: "Contactar al equipo",
      partners: "Hecho con: {list}",
      foot: "Ubicación de cámaras © colaboradores de OpenStreetMap, mapeadas con DeFlock.",
      sample: "DATOS DE PRUEBA: los números de este sitio son inventados.",
      actions: { new_contract: "nuevo contrato de cámaras", renewal: "renovación de contrato", expansion: "más cámaras",
                 removal: "retirar cámaras", data_sharing: "acuerdo para compartir datos", policy: "política de vigilancia",
                 funding: "fondos para cámaras", other: "tema de vigilancia" }
    },
    ht: {
      name: "Kreyòl",
      plate_top: "KONNEN KI MOUN K AP CHÈCHE",
      headline: "Ki moun k ap chèche plak machin ou?",
      subhead: "PublicEye li ajanda vil la ak dosye rechèch lapolis, epi li di vwazen yo ki moun k ap fouye kamera lokal yo, ak ki lè pwochen vòt sou siveyans lan ap fèt, anvan li rive. Pa gen swivi. Pa gen enskripsyon.",
      cta: "Jwenn vil ou",
      cities_h: "Chwazi vil ou",
      cities_hint: "Chak vil gen paj pa l ak rechèch nan kamera yo, vòt k ap vini yo, ak yon tèks pou rele nan 30 segonn.",
      lead_imm: "{n} rechèch ki gen rapò ak imigrasyon", lead_fed: "{n} rechèch ajans federal", lead_cams: "{n} kamera sou kat la",
      cams: "{n} kamera sou kat la",
      vote: "Vòt {when}: {action}", in_days: "nan {n} jou", tomorrow: "demen", today: "jodi a",
      open: "Louvri {city} →", sample_tag: "Done egzanp",
      do_h: "Sa ou ka fè",
      steps: [["Gade vil ou", "Wè ki moun ki fouye kamera vil ou, ak poukisa."],
              ["Pale anvan vòt la", "Jwenn dat la, sa pou w mande, ak yon tèks 30 segonn. Ou pa oblije bay non w."],
              ["Pataje sa w panse", "Di òganizatè yo poukisa kamera yo enkyete w, san kont. Pawòl ou rive nan konsèy la san non."]],
      safe_h: "Fèt pou pwoteje w",
      safe: ["Pa gen cookie, pa gen kont, pa gen analiz.",
             "Nou pa janm mande adrès ou ni kote ou ye.",
             "Sit sa a pa chaje anyen nan lòt konpayi. Navigatè w la garanti sa.",
             "AI ki li dokiman yo mache sou òdinatè yon volontè, pa nan nwaj la.",
             "Nou pa janm pibliye plak machin, non ofisye, ni nimewo dosye."],
      how_h: "Kijan sa mache",
      how_intro: "Yon ti modèl AI lokal fè lekti a. Se moun ki pran desizyon yo.",
      how: ["Dokiman piblik antre: ajanda konsèy la, dosye rechèch lapolis yo jwenn nan demann dokiman, ak kote kamera yo sou OpenStreetMap ak DeFlock.",
            "Yon ti modèl AI sou òdinatè yon volontè jwenn pwen sou siveyans yo epi tradui yo. Kantite rechèch yo soti nan règ egzak, pa nan AI.",
            "Yon volontè lokal verifye chak rezilta ak dokiman orijinal la anvan yo pibliye anyen.",
            "Vwazen yo resevwa alèt vòt, tèks pou rele, ak imaj pou pataje nan lang pa yo."],
      how_note: "Sous louvri, mache san entènèt, epi fèt ansanm ak kominote li sèvi yo.",
      org_h: "Pote PublicEye nan vil ou",
      org_text: "Li mache sou yon òdinatè òdinè. Tout sa yon vil bezwen antre nan yon sèl fichye paramèt: lari li, enstans piblik li, ak lang li.",
      repo: "Gade kòd la", contact: "Kontakte ekip la",
      partners: "Fèt ak: {list}",
      foot: "Kote kamera yo © kontribitè OpenStreetMap, make atravè DeFlock.",
      sample: "DONE EGZANP: chif sou sit sa a envante pou tès.",
      actions: { new_contract: "nouvo kontra kamera", renewal: "renouvèlman kontra", expansion: "plis kamera",
                 removal: "retire kamera yo", data_sharing: "akò pou pataje done", policy: "règ siveyans",
                 funding: "lajan pou kamera", other: "pwen sou siveyans" }
    },
    ar: {
      name: "العربية",
      plate_top: "اعرف من يبحث",
      headline: "من يبحث عن لوحة سيارتك؟",
      subhead: "يقرأ PublicEye جداول أعمال المدينة وسجلات بحث الشرطة، ثم يُخبر الجيران بمن يبحث في الكاميرات المحلية، وبموعد التصويت القادم على المراقبة، قبل حدوثه. بدون تتبع. بدون تسجيل.",
      cta: "ابحث عن مدينتك",
      cities_h: "اختر مدينتك",
      cities_hint: "لكل مدينة صفحتها: عمليات البحث في كاميراتها، والتصويتات القادمة، ونص للاتصال مدته 30 ثانية.",
      lead_imm: "{n} عملية بحث متعلقة بالهجرة", lead_fed: "{n} عملية بحث لجهات فيدرالية", lead_cams: "{n} كاميرا على الخريطة",
      cams: "{n} كاميرا على الخريطة",
      vote: "تصويت {when}: {action}", in_days: "بعد {n} أيام", tomorrow: "غداً", today: "اليوم",
      open: "افتح {city} ←", sample_tag: "بيانات تجريبية",
      do_h: "ما يمكنك فعله",
      steps: [["تحقّق من مدينتك", "اعرف من بحث في كاميرات مدينتك ولماذا."],
              ["تكلّم قبل التصويت", "اعرف الموعد وما تطالب به ونصاً مدته 30 ثانية. لا يلزمك ذكر اسمك."],
              ["شارك رأيك", "أخبر المنظمين لماذا تقلقك الكاميرات دون إنشاء حساب. تصل كلماتك إلى المجلس دون أسماء."]],
      safe_h: "مصمم لحمايتك",
      safe: ["لا ملفات تعريف ارتباط، لا حسابات، لا تحليلات.",
             "لا نطلب أبداً عنوانك أو موقعك.",
             "هذا الموقع لا يحمّل أي شيء من شركات أخرى، ومتصفحك يفرض ذلك.",
             "الذكاء الاصطناعي الذي يقرأ السجلات يعمل على حاسوب متطوع، لا في السحابة.",
             "لا ننشر أبداً أرقام اللوحات أو أسماء الضباط أو أرقام القضايا."],
      how_h: "كيف يعمل",
      how_intro: "نموذج ذكاء اصطناعي صغير ومحلي يقرأ، والبشر يتخذون القرار.",
      how: ["تدخل السجلات العامة: جداول أعمال المجلس، وسجلات بحث الشرطة من طلبات السجلات، ومواقع الكاميرات من OpenStreetMap وDeFlock.",
            "يعثر نموذج صغير على حاسوب متطوع على بنود المراقبة ويترجمها. أعداد عمليات البحث تأتي من قواعد دقيقة، لا من الذكاء الاصطناعي.",
            "يراجع متطوع محلي كل نتيجة مقابل الوثيقة الأصلية قبل نشر أي شيء.",
            "يتلقى الجيران تنبيهات التصويت ونصوص الاتصال وصوراً للمشاركة بلغتهم."],
      how_note: "مفتوح المصدر، يعمل دون إنترنت، ومبني مع المجتمعات التي يخدمها.",
      org_h: "أحضر PublicEye إلى مدينتك",
      org_text: "يعمل على حاسوب عادي. كل ما تحتاجه المدينة في ملف إعدادات واحد: شوارعها وهيئاتها العامة ولغاتها.",
      repo: "شاهد الكود", contact: "تواصل مع الفريق",
      partners: "بالتعاون مع: {list}",
      foot: "مواقع الكاميرات © مساهمو OpenStreetMap، عبر DeFlock.",
      sample: "بيانات تجريبية: الأرقام في هذا الموقع مختلقة للاختبار.",
      actions: { new_contract: "عقد كاميرات جديد", renewal: "تجديد العقد", expansion: "كاميرات إضافية",
                 removal: "إزالة الكاميرات", data_sharing: "اتفاق مشاركة بيانات", policy: "سياسة المراقبة",
                 funding: "تمويل الكاميرات", other: "بند مراقبة" }
    }
  };
  var RTL = { ar: true };
  var data = null, langs = [], lang = "en";
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function fmt(s, v) { return s.replace(/\{(\w+)\}/g, function (_, k) { return v[k] != null ? v[k] : ""; }); }

  function render() {
    var t = T[lang], site = data.site || {};
    document.documentElement.lang = lang;
    document.documentElement.dir = RTL[lang] ? "rtl" : "ltr";
    var ids = { headline: "headline", subhead: "subhead", cta: "cta", cities_h: "cities-h", cities_hint: "cities-hint",
                do_h: "do-h", safe_h: "safe-h", how_h: "how-h", how_intro: "how-intro", how_note: "how-note",
                org_h: "org-h", org_text: "org-text", foot: "foot", plate_top: "plate-top" };
    Object.keys(ids).forEach(function (k) { $(ids[k]).textContent = t[k]; });
    document.title = "PublicEye · " + t.headline;

    var anySample = data.cities.some(function (c) { return c.sample; });
    $("sample-banner").hidden = !anySample;
    $("sample-banner").textContent = t.sample;

    var nav = $("langs"); nav.textContent = "";
    langs.forEach(function (l) {
      var b = el("button", null, T[l].name); b.type = "button"; b.lang = l;
      b.setAttribute("aria-pressed", String(l === lang));
      b.addEventListener("click", function () { lang = l; history.replaceState(null, "", "#" + l); render(); });
      nav.appendChild(b);
    });

    var list = $("city-list"); list.textContent = "";
    data.cities.forEach(function (c) {
      var cl = c.languages.indexOf(lang) >= 0 ? lang : c.languages[0];
      var li = el("li");
      var a = el("a", "city-card");
      a.href = "city.html#" + c.id + "/" + cl;
      a.appendChild(el("span", "city-name", c.display_name));
      var lead = c.lead || { kind: "cameras", count: c.cameras };
      var leadText = lead.kind === "immigration_search" ? t.lead_imm : lead.kind === "federal_search" ? t.lead_fed : t.lead_cams;
      var big = el("span", "city-lead" + (lead.kind === "cameras" ? "" : " hot"), fmt(leadText, { n: lead.count }));
      a.appendChild(big);
      if (lead.kind !== "cameras") a.appendChild(el("span", "city-sub", fmt(t.cams, { n: c.cameras })));
      if (c.next_vote) {
        var n = c.next_vote.days_until;
        var when = n === 0 ? t.today : n === 1 ? t.tomorrow : fmt(t.in_days, { n: n });
        a.appendChild(el("span", "city-vote", fmt(t.vote, { when: when, action: t.actions[c.next_vote.action] || t.actions.other })));
      }
      if (c.sample) a.appendChild(el("span", "city-sample", t.sample_tag));
      a.appendChild(el("span", "city-open", fmt(t.open, { city: c.name })));
      li.appendChild(a);
      list.appendChild(li);
    });

    var steps = $("steps"); steps.textContent = "";
    t.steps.forEach(function (s, i) {
      var li = el("li", "step");
      li.appendChild(el("span", "step-n", String(i + 1)));
      var body = el("div");
      body.appendChild(el("b", null, s[0]));
      body.appendChild(el("p", null, s[1]));
      li.appendChild(body);
      steps.appendChild(li);
    });
    var safe = $("safe"); safe.textContent = "";
    t.safe.forEach(function (s) { safe.appendChild(el("li", null, s)); });
    var how = $("how"); how.textContent = "";
    t.how.forEach(function (s) { how.appendChild(el("li", null, s)); });

    $("repo").hidden = !site.repo_url; $("repo").textContent = t.repo; if (site.repo_url) $("repo").href = site.repo_url;
    $("contact").hidden = !site.contact_signal_url; $("contact").textContent = t.contact;
    if (site.contact_signal_url) $("contact").href = site.contact_signal_url;
    var partners = site.partners || [];
    $("partners").hidden = !partners.length;
    if (partners.length) $("partners").textContent = fmt(t.partners, { list: partners.join(", ") });
  }

  fetch("cities.json", { cache: "no-store", credentials: "omit" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) {
      data = d;
      var ids = (d.cities || []).map(function (c) { return c.id; });
      var h = (location.hash || "").replace("#", "");
      // Old links and QR codes pointed at index.html#<city>/<lang>: send them to the city page.
      if (ids.indexOf(h.split("/")[0]) >= 0) { location.replace("city.html#" + h); return; }
      langs = ["en", "es", "ht", "ar"].filter(function (l) {
        return d.cities.some(function (c) { return c.languages.indexOf(l) >= 0; });
      });
      var nav = (navigator.language || "en").slice(0, 2);
      lang = langs.indexOf(h) >= 0 ? h : langs.indexOf(nav) >= 0 ? nav : "en";
      render();
    })
    .catch(function () { $("main").textContent = "Could not load local data."; });
})();
