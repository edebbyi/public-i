/* PublicEye — vanilla JS. Reads one local file (public_feed.json).
   No cookies, no localStorage, no analytics, no address input, no third-party requests.
   Language choice lives only in the URL (#es) so nothing is stored on the device. */
(function () {
  "use strict";

  var T = {
    en: {
      name: "English",
      placement_h: "Where the cameras are placed", placement_hint: "Cameras per 10 km of major road, in neighborhoods grouped by how many residents were born abroad.",
      placement_bar: "{lo}–{hi}% born abroad", placement_ratio: "Neighborhoods with the most immigrants have {x}× the camera density of those with the fewest.",
      placement_note: "From public Census totals and mapped cameras. It shows placement, not intent. We never map where people live or gather.",
      lead_imm: "searches of {city}'s cameras mentioned immigration enforcement.", lead_fed: "searches of {city}'s cameras came from federal agencies.",
      including: "Including", of_total: "out of {n} searches", cams_short: "cameras mapped",
      voices_h: "What neighbors are saying", voices_count: "{n} neighbors shared their thoughts. Names and details were removed.",
      voices_none: "Be one of the first to share why the cameras matter to you.", tip_cta: "Share your thoughts anonymously",
      bd_where: "Where the hits were (groups of 5 or more)", bd_more: "See the breakdown", bd_agency: "By agency", bd_month: "By month", bd_terms: "Words in the stated reason",
      bd_networks: "A typical search reached {n} camera networks.", bd_note: "We never publish plates, officer names, or case numbers.",
      themes: { privacy: "Privacy", immigration_fear: "Fear of immigration enforcement", data_sharing: "Data sharing",
                chilling_effect: "Changed daily life", distrust_police: "Trust in police", transparency: "Transparency",
                cost: "Cost", safety_benefit: "Sees safety benefits", other: "Other" },
      actions: { new_contract: "New camera contract", renewal: "Contract renewal", expansion: "More cameras proposed",
                 removal: "Vote to remove cameras", data_sharing: "Data-sharing deal", policy: "Surveillance policy change",
                 funding: "Camera funding", other: "Surveillance item" },
      asks: { oppose: "Ask them to vote NO", support: "Ask them to vote YES", watch: "Show up and watch" },
      alert_h: "Vote alert", in_days: "in {n} days", tomorrow: "tomorrow", today_s: "today",
      alert_act: "Fill the room or call before the vote →", save_alert: "Save alert image",
      unj: "searches with no case number or a vague reason",
      watch_h: "What we're watching", watch_hint: "Checked by hand by local organizers. Not automated.",
      checked: "Last checked {date}", unverified: "NOT YET VERIFIED", body: "Body",
      partners: "Organized with: {list}", city_label: "City",
      cams: "license plate cameras are mapped in and around {city}.",
      imm: "immigration-related searches", fed: "federal agency searches", oos: "out-of-state searches",
      places_h: "Places you go", places_hint: "Tap a place. No address needed, and nothing you tap is sent anywhere.",
      near_yes: "{n} camera(s) within {r} m of {place}.", near_no: "No mapped cameras within {r} m of {place}.",
      nearest: "Closest mapped camera: about {d} m away.", run_by: "Run by: {ops}",
      corridor_note: "Counts cameras along this street.",
      findings_h: "What public records show", findings_hint: "Every item was checked by a local volunteer against the original document.",
      findings_empty: "No reviewed findings yet.",
      source: "Source", page: "page", save_card: "Save this as an image",
      meeting_h: "Next council meeting", no_meeting: "No meeting date found yet. Check the city calendar.",
      act_h: "Make a 30-second call", act_hint: "Read this out loud. You don't have to give your name or address.",
      copy: "Copy the script", copied: "Copied ✓", call: "Call",
      share_h: "Share with your group", share_hint: "Download and send in WhatsApp or Signal. The image has no tracking.",
      dl_card: "Download image", dl_handout: "Printable handout (PDF)",
      privacy_h: "How this page protects you",
      privacy: ["No cookies, no accounts, no analytics.", "We never ask for your address. You pick a public place instead.",
                "This page loads nothing from other companies. Your browser enforces it.",
                "The AI that reads city records runs on a volunteer's own computer, not in the cloud.",
                "We never publish license plates or officers' names."],
      sources: "Camera pins: {src}. Updated {date}.", map_link: "See every pin on the DeFlock map (opens another site)",
      open_source: "PublicEye is open-source community software.",
      sample: "SAMPLE DATA — these numbers are made up for testing.",
      risk: { high: "High concern", medium: "Watch", low: "FYI" },
      ev: { alpr_contract: "Camera contract", alpr_expansion: "More cameras proposed", data_sharing: "Data sharing",
            federal_search: "Federal searches", immigration_search: "Immigration-related searches",
            out_of_state_search: "Out-of-state searches", no_justification: "Searches without a clear reason", other_surveillance: "Other surveillance" }
    },
    es: {
      name: "Español",
      placement_h: "Dónde están las cámaras", placement_hint: "Cámaras por cada 10 km de calle principal, en barrios agrupados según cuántos residentes nacieron en el extranjero.",
      placement_bar: "{lo}–{hi}% nacidos en el extranjero", placement_ratio: "Los barrios con más inmigrantes tienen {x} veces la densidad de cámaras de los que tienen menos.",
      placement_note: "Con datos públicos del Censo y cámaras mapeadas. Muestra la ubicación, no la intención. Nunca mapeamos dónde vive o se reúne la gente.",
      lead_imm: "búsquedas en las cámaras de {city} mencionaron control migratorio.", lead_fed: "búsquedas en las cámaras de {city} vinieron de agencias federales.",
      including: "Incluye", of_total: "de {n} búsquedas", cams_short: "cámaras mapeadas",
      voices_h: "Lo que dicen los vecinos", voices_count: "{n} vecinos compartieron lo que piensan. Se quitaron nombres y datos.",
      voices_none: "Sea de los primeros en compartir por qué le importan las cámaras.", tip_cta: "Comparta su opinión de forma anónima",
      bd_where: "Dónde hubo coincidencias (grupos de 5 o más)", bd_more: "Ver el desglose", bd_agency: "Por agencia", bd_month: "Por mes", bd_terms: "Palabras en el motivo indicado",
      bd_networks: "Una búsqueda típica llegó a {n} redes de cámaras.", bd_note: "Nunca publicamos placas, nombres de agentes ni números de caso.",
      themes: { privacy: "Privacidad", immigration_fear: "Miedo a las autoridades migratorias", data_sharing: "Datos compartidos",
                chilling_effect: "Cambió la vida diaria", distrust_police: "Confianza en la policía", transparency: "Transparencia",
                cost: "Costo", safety_benefit: "Ve beneficios de seguridad", other: "Otro" },
      actions: { new_contract: "Nuevo contrato de cámaras", renewal: "Renovación de contrato", expansion: "Se proponen más cámaras",
                 removal: "Votación para retirar cámaras", data_sharing: "Acuerdo para compartir datos", policy: "Cambio de política de vigilancia",
                 funding: "Fondos para cámaras", other: "Tema de vigilancia" },
      asks: { oppose: "Pídales que voten NO", support: "Pídales que voten SÍ", watch: "Asista y observe" },
      alert_h: "Alerta de votación", in_days: "en {n} días", tomorrow: "mañana", today_s: "hoy",
      alert_act: "Llene la sala o llame antes de la votación →", save_alert: "Guardar imagen de alerta",
      unj: "búsquedas sin número de caso o con un motivo vago",
      watch_h: "Lo que estamos siguiendo", watch_hint: "Revisado a mano por organizadores locales. No es automático.",
      checked: "Revisado el {date}", unverified: "AÚN SIN VERIFICAR", body: "Órgano",
      partners: "Organizado con: {list}", city_label: "Ciudad",
      cams: "cámaras lectoras de placas están mapeadas en {city} y sus alrededores.",
      imm: "búsquedas relacionadas con inmigración", fed: "búsquedas de agencias federales", oos: "búsquedas desde otros estados",
      places_h: "Lugares a donde va", places_hint: "Toque un lugar. No necesita dirección y nada de lo que toque se envía a ningún lado.",
      near_yes: "{n} cámara(s) a menos de {r} m de {place}.", near_no: "No hay cámaras mapeadas a menos de {r} m de {place}.",
      nearest: "Cámara mapeada más cercana: a unos {d} m.", run_by: "Operadas por: {ops}",
      corridor_note: "Cuenta las cámaras a lo largo de esta calle.",
      findings_h: "Lo que muestran los registros públicos", findings_hint: "Un voluntario local comparó cada dato con el documento original.",
      findings_empty: "Todavía no hay hallazgos revisados.",
      source: "Fuente", page: "página", save_card: "Guardar como imagen",
      meeting_h: "Próxima reunión del concejo", no_meeting: "Aún no hay fecha. Consulte el calendario municipal.",
      act_h: "Haga una llamada de 30 segundos", act_hint: "Léalo en voz alta. No tiene que dar su nombre ni su dirección.",
      copy: "Copiar el guion", copied: "Copiado ✓", call: "Llamar",
      share_h: "Compártalo con su grupo", share_hint: "Descárguelo y envíelo por WhatsApp o Signal. La imagen no tiene rastreo.",
      dl_card: "Descargar imagen", dl_handout: "Volante para imprimir (PDF)",
      privacy_h: "Cómo le protege esta página",
      privacy: ["Sin cookies, sin cuentas, sin analíticas.", "Nunca pedimos su dirección. Usted elige un lugar público.",
                "Esta página no carga nada de otras empresas. Su navegador lo garantiza.",
                "La IA que lee los documentos de la ciudad funciona en la computadora de un voluntario, no en la nube.",
                "Nunca publicamos placas ni nombres de agentes."],
      sources: "Ubicación de cámaras: {src}. Actualizado {date}.", map_link: "Ver todas las cámaras en el mapa de DeFlock (abre otro sitio)",
      open_source: "PublicEye es software comunitario de código abierto.",
      sample: "DATOS DE PRUEBA — estos números son inventados.",
      risk: { high: "Alta preocupación", medium: "Atención", low: "Para saber" },
      ev: { alpr_contract: "Contrato de cámaras", alpr_expansion: "Se proponen más cámaras", data_sharing: "Datos compartidos",
            federal_search: "Búsquedas federales", immigration_search: "Búsquedas relacionadas con inmigración",
            out_of_state_search: "Búsquedas desde otros estados", no_justification: "Búsquedas sin motivo claro", other_surveillance: "Otra vigilancia" }
    },
    ht: {
      name: "Kreyòl",
      placement_h: "Ki kote kamera yo ye", placement_hint: "Kamera pou chak 10 km gwo lari, nan katye yo gwoupe dapre konbyen moun ki fèt lòt peyi.",
      placement_bar: "{lo}–{hi}% fèt lòt peyi", placement_ratio: "Katye ki gen plis imigran yo gen {x} fwa plis kamera pase sa ki gen mwens yo.",
      placement_note: "Ak chif piblik Resansman an ak kamera ki sou kat la. Sa montre kote yo ye, pa entansyon. Nou pa janm fè kat kote moun rete oswa rasanble.",
      lead_imm: "rechèch nan kamera {city} yo te mansyone kontwòl imigrasyon.", lead_fed: "rechèch nan kamera {city} yo te soti nan ajans federal.",
      including: "Pami yo", of_total: "sou {n} rechèch", cams_short: "kamera sou kat la",
      voices_h: "Sa vwazen yo ap di", voices_count: "{n} vwazen pataje sa yo panse. Nou retire non ak detay yo.",
      voices_none: "Se youn nan premye moun ki pataje poukisa kamera yo enpòtan pou ou.", tip_cta: "Pataje sa w panse san non",
      bd_where: "Ki kote yo jwenn rezilta (gwoup 5 oswa plis)", bd_more: "Gade detay yo", bd_agency: "Pa ajans", bd_month: "Pa mwa", bd_terms: "Mo nan rezon yo bay la",
      bd_networks: "Yon rechèch nòmal rive nan {n} rezo kamera.", bd_note: "Nou pa janm pibliye plak, non ofisye, ni nimewo dosye.",
      themes: { privacy: "Vi prive", immigration_fear: "Pè kontwòl imigrasyon", data_sharing: "Pataj done",
                chilling_effect: "Lavi chak jou chanje", distrust_police: "Konfyans nan lapolis", transparency: "Transparans",
                cost: "Pri", safety_benefit: "Wè avantaj sekirite", other: "Lòt" },
      actions: { new_contract: "Nouvo kontra kamera", renewal: "Renouvèlman kontra", expansion: "Yo pwopoze plis kamera",
                 removal: "Vòt pou retire kamera yo", data_sharing: "Akò pou pataje done", policy: "Chanjman nan règ siveyans",
                 funding: "Lajan pou kamera", other: "Pwen sou siveyans" },
      asks: { oppose: "Mande yo vote NON", support: "Mande yo vote WI", watch: "Vin gade sa k ap pase" },
      alert_h: "Alèt vòt", in_days: "nan {n} jou", tomorrow: "demen", today_s: "jodi a",
      alert_act: "Ranpli sal la oswa rele anvan vòt la →", save_alert: "Sove imaj alèt la",
      unj: "rechèch san nimewo dosye oswa ak yon rezon ki pa klè",
      watch_h: "Sa n ap swiv", watch_hint: "Òganizatè lokal yo verifye l alamen. Se pa otomatik.",
      checked: "Dènye verifikasyon {date}", unverified: "POKO VERIFYE", body: "Enstans",
      partners: "Òganize ak: {list}", city_label: "Vil",
      cams: "kamera ki li plak machin make sou kat la nan {city} ak alantou.",
      imm: "rechèch ki gen rapò ak imigrasyon", fed: "rechèch ajans federal", oos: "rechèch ki soti lòt eta",
      places_h: "Kote ou konn ale", places_hint: "Peze yon kote. Ou pa bezwen adrès, e anyen ou peze pa voye okenn kote.",
      near_yes: "{n} kamera nan {r} m bò {place}.", near_no: "Pa gen kamera make nan {r} m bò {place}.",
      nearest: "Kamera ki pi pre a: anviwon {d} m.", run_by: "Se {ops} ki jere yo",
      corridor_note: "Sa konte kamera sou lari sa a.",
      findings_h: "Sa dokiman piblik yo montre", findings_hint: "Yon volontè lokal verifye chak pwen ak dokiman orijinal la.",
      findings_empty: "Poko gen rezilta ki revize.",
      source: "Sous", page: "paj", save_card: "Sove l kòm imaj",
      meeting_h: "Pwochen reyinyon konsèy la", no_meeting: "Poko gen dat. Gade kalandriye vil la.",
      act_h: "Fè yon apèl 30 segonn", act_hint: "Li sa a fò. Ou pa oblije bay non w ni adrès ou.",
      copy: "Kopye tèks la", copied: "Kopye ✓", call: "Rele",
      share_h: "Pataje l ak gwoup ou", share_hint: "Telechaje l epi voye l sou WhatsApp oswa Signal. Imaj la pa swiv pèsonn.",
      dl_card: "Telechaje imaj la", dl_handout: "Fèy pou enprime (PDF)",
      privacy_h: "Kijan paj sa a pwoteje w",
      privacy: ["Pa gen cookie, pa gen kont, pa gen analiz.", "Nou pa janm mande adrès ou. Ou chwazi yon kote piblik.",
                "Paj sa a pa chaje anyen nan lòt konpayi. Navigatè w la garanti sa.",
                "AI ki li dokiman vil la mache sou òdinatè yon volontè, pa nan nwaj la.",
                "Nou pa janm pibliye plak machin ni non ofisye."],
      sources: "Kote kamera yo: {src}. Mizajou {date}.", map_link: "Gade tout kamera yo sou kat DeFlock (louvri yon lòt sit)",
      open_source: "PublicEye se yon lojisyèl kominotè sous louvri.",
      sample: "DONE EGZANP — chif sa yo envante pou tès.",
      risk: { high: "Gwo enkyetid", medium: "Veye", low: "Pou enfòmasyon" },
      ev: { alpr_contract: "Kontra kamera", alpr_expansion: "Yo pwopoze plis kamera", data_sharing: "Pataj done",
            federal_search: "Rechèch federal", immigration_search: "Rechèch ki gen rapò ak imigrasyon",
            out_of_state_search: "Rechèch soti lòt eta", no_justification: "Rechèch san rezon klè", other_surveillance: "Lòt siveyans" }
    },
    ar: {
      name: "العربية",
      placement_h: "أين توضع الكاميرات", placement_hint: "عدد الكاميرات لكل 10 كم من الطرق الرئيسية، في أحياء مصنّفة حسب نسبة السكان المولودين خارج البلاد.",
      placement_bar: "{lo}–{hi}% مولودون في الخارج", placement_ratio: "الأحياء الأكثر مهاجرين فيها {x} أضعاف كثافة الكاميرات مقارنة بالأقل.",
      placement_note: "من إحصاءات التعداد العامة والكاميرات المسجّلة. يبيّن أماكن الوضع لا النية. لا نرسم أبداً أماكن سكن الناس أو تجمعهم.",
      lead_imm: "عملية بحث في كاميرات {city} ذكرت إنفاذ قوانين الهجرة.", lead_fed: "عملية بحث في كاميرات {city} أجرتها جهات فيدرالية.",
      including: "منها", of_total: "من أصل {n} عملية بحث", cams_short: "كاميرا على الخريطة",
      voices_h: "ماذا يقول الجيران", voices_count: "شارك {n} من الجيران آراءهم. أُزيلت الأسماء والتفاصيل.",
      voices_none: "كن من أوائل من يشاركون لماذا تهمّك الكاميرات.", tip_cta: "شارك رأيك دون ذكر اسمك",
      bd_where: "أماكن النتائج (مجموعات من 5 أو أكثر)", bd_more: "عرض التفاصيل", bd_agency: "حسب الجهة", bd_month: "حسب الشهر", bd_terms: "كلمات في السبب المذكور",
      bd_networks: "وصل البحث المعتاد إلى {n} شبكة كاميرات.", bd_note: "لا ننشر أبداً أرقام اللوحات أو أسماء الضباط أو أرقام القضايا.",
      themes: { privacy: "الخصوصية", immigration_fear: "الخوف من سلطات الهجرة", data_sharing: "مشاركة البيانات",
                chilling_effect: "تغيّر الحياة اليومية", distrust_police: "الثقة في الشرطة", transparency: "الشفافية",
                cost: "التكلفة", safety_benefit: "يرى فوائد أمنية", other: "أخرى" },
      actions: { new_contract: "عقد كاميرات جديد", renewal: "تجديد العقد", expansion: "اقتراح كاميرات إضافية",
                 removal: "تصويت على إزالة الكاميرات", data_sharing: "اتفاق لمشاركة البيانات", policy: "تغيير في سياسة المراقبة",
                 funding: "تمويل الكاميرات", other: "بند يتعلق بالمراقبة" },
      asks: { oppose: "اطلب منهم التصويت بلا", support: "اطلب منهم التصويت بنعم", watch: "احضر وراقب" },
      alert_h: "تنبيه تصويت", in_days: "بعد {n} أيام", tomorrow: "غداً", today_s: "اليوم",
      alert_act: "املأ القاعة أو اتصل قبل التصويت ←", save_alert: "احفظ صورة التنبيه",
      unj: "عمليات بحث بلا رقم قضية أو بسبب مبهم",
      watch_h: "ما نتابعه", watch_hint: "يراجعه منظمون محليون يدوياً، وليس آلياً.",
      checked: "آخر مراجعة {date}", unverified: "لم يُتحقق منه بعد", body: "الجهة",
      partners: "بالتعاون مع: {list}", city_label: "المدينة",
      cams: "كاميرا لقراءة لوحات السيارات مسجّلة على الخريطة في {city} وما حولها.",
      imm: "عمليات بحث متعلقة بالهجرة", fed: "عمليات بحث لجهات فيدرالية", oos: "عمليات بحث من خارج الولاية",
      places_h: "أماكن تذهب إليها", places_hint: "اضغط على مكان. لا حاجة لعنوانك، ولا يُرسل أي شيء تضغط عليه إلى أي جهة.",
      near_yes: "{n} كاميرا ضمن {r} م من {place}.", near_no: "لا توجد كاميرات مسجّلة ضمن {r} م من {place}.",
      nearest: "أقرب كاميرا مسجّلة: على بُعد نحو {d} م.", run_by: "الجهة المشغّلة: {ops}",
      corridor_note: "يحسب الكاميرات على طول هذا الشارع.",
      findings_h: "ما تُظهره السجلات العامة", findings_hint: "راجع متطوع محلي كل معلومة مقابل الوثيقة الأصلية.",
      findings_empty: "لا توجد نتائج مُراجَعة بعد.",
      source: "المصدر", page: "صفحة", save_card: "احفظها كصورة",
      meeting_h: "اجتماع المجلس القادم", no_meeting: "لم يُحدَّد موعد بعد. راجع تقويم المدينة.",
      act_h: "اتصل لمدة 30 ثانية", act_hint: "اقرأ هذا بصوت عالٍ. لا يلزمك ذكر اسمك أو عنوانك.",
      copy: "انسخ النص", copied: "تم النسخ ✓", call: "اتصل",
      share_h: "شاركها مع مجموعتك", share_hint: "نزّلها وأرسلها عبر واتساب أو سيجنال. الصورة لا تحتوي على أي تتبع.",
      dl_card: "تنزيل الصورة", dl_handout: "نشرة للطباعة (PDF)",
      privacy_h: "كيف تحميك هذه الصفحة",
      privacy: ["لا ملفات تعريف ارتباط، لا حسابات، لا تحليلات.", "لا نطلب عنوانك أبداً. أنت تختار مكاناً عاماً بدلاً منه.",
                "هذه الصفحة لا تحمّل أي شيء من شركات أخرى، ومتصفحك يفرض ذلك.",
                "الذكاء الاصطناعي الذي يقرأ سجلات المدينة يعمل على حاسوب متطوع، لا في السحابة.",
                "لا ننشر أبداً أرقام اللوحات أو أسماء الضباط."],
      sources: "مواقع الكاميرات: {src}. آخر تحديث {date}.", map_link: "شاهد كل الكاميرات على خريطة DeFlock (يفتح موقعاً آخر)",
      open_source: "PublicEye برنامج مجتمعي مفتوح المصدر.",
      sample: "بيانات تجريبية — هذه الأرقام مختلقة للاختبار.",
      risk: { high: "قلق مرتفع", medium: "للمتابعة", low: "للعلم" },
      ev: { alpr_contract: "عقد كاميرات", alpr_expansion: "اقتراح كاميرات إضافية", data_sharing: "مشاركة البيانات",
            federal_search: "عمليات بحث فيدرالية", immigration_search: "عمليات بحث متعلقة بالهجرة",
            out_of_state_search: "عمليات بحث من خارج الولاية", no_justification: "عمليات بحث بلا سبب واضح", other_surveillance: "مراقبة أخرى" }
    }
  };
  var RTL = { ar: true };

  var cities = [], cityId = null, feed = null, lang = "en", selected = null;
  var $ = function (id) { return document.getElementById(id); };

  function fmt(s, vars) {
    return s.replace(/\{(\w+)\}/g, function (_, k) { return vars[k] != null ? vars[k] : ""; });
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;   // textContent only: never innerHTML
    return e;
  }
  function pick(obj) { return (obj && (obj[lang] || obj.en)) || ""; }
  var HT_M = ["janvye", "fevriye", "mas", "avril", "me", "jen", "jiyè", "out", "septanm", "oktòb", "novanm", "desanm"];
  var HT_D = ["dimanch", "lendi", "madi", "mèkredi", "jedi", "vandredi", "samdi"];
  function niceDate(iso, long) {
    var d = new Date(iso + "T12:00:00");
    if (isNaN(d)) return iso;
    if (lang === "ht") {   // browsers have no Kreyòl locale; don't fall back to French
      return (long ? HT_D[d.getDay()] + " " : "") + d.getDate() + " " + HT_M[d.getMonth()] + " " + d.getFullYear();
    }
    try {
      return d.toLocaleDateString(lang, long ? { weekday: "long", month: "long", day: "numeric", year: "numeric" }
                                             : { month: "long", day: "numeric", year: "numeric" });
    } catch (e) { return iso; }
  }
  function bodyName(id) { return id && feed.bodies && feed.bodies[id] ? pick(feed.bodies[id]) : ""; }

  // URL hash: #<city>/<lang>, #<city>, or #<lang>. Nothing is stored on the device.
  function parseHash() {
    var parts = (location.hash || "").replace("#", "").split("/");
    var ids = cities.map(function (c) { return c.id; });
    var c = ids.indexOf(parts[0]) >= 0 ? parts[0] : null;
    var l = c ? parts[1] : parts[0];
    return { city: c, lang: l };
  }
  function setHash() { history.replaceState(null, "", "#" + cityId + "/" + lang); }

  function chooseLang(want) {
    if (feed.languages.indexOf(want) >= 0) return want;
    if (feed.languages.indexOf(lang) >= 0 && want === undefined) return lang;
    var nav = (navigator.language || "en").slice(0, 2);
    return feed.languages.indexOf(nav) >= 0 ? nav : feed.languages[0];
  }

  function renderCityPicker() {
    var sel = $("city-select");
    sel.hidden = cities.length < 2;
    if (cities.length < 2) return;
    sel.setAttribute("aria-label", T[lang].city_label);
    sel.textContent = "";
    cities.forEach(function (c) {
      var o = el("option", null, c.display_name);
      o.value = c.id;
      o.selected = c.id === cityId;
      sel.appendChild(o);
    });
  }

  function renderLangs() {
    var nav = $("langs");
    nav.textContent = "";
    feed.languages.forEach(function (l) {
      var b = el("button", null, T[l].name);
      b.type = "button";
      b.lang = l;
      b.setAttribute("aria-pressed", String(l === lang));
      b.addEventListener("click", function () { lang = l; setHash(); render(); });
      nav.appendChild(b);
    });
  }

  function renderAlerts() {
    var t = T[lang], box = $("alerts");
    box.textContent = "";
    var alerts = feed.alerts || [];
    box.hidden = !alerts.length;
    alerts.forEach(function (a, idx) {
      var card = el("div", "alert" + (idx ? " compact" : ""));
      var when = a.days_until === 0 ? t.today_s : a.days_until === 1 ? t.tomorrow : fmt(t.in_days, { n: a.days_until });
      card.appendChild(el("p", "alert-kicker", t.alert_h + " · " + when));
      card.appendChild(el("p", "alert-h", t.actions[a.action] || t.actions.other));
      card.appendChild(el("p", "alert-when", niceDate(a.date, true) + (bodyName(a.body) ? " · " + bodyName(a.body) : "")));
      if (idx) {   // later votes stay short so the main finding is still near the top
        card.appendChild(el("p", "alert-ask", (RTL[lang] ? "← " : "→ ") + (t.asks[a.ask] || t.asks.oppose)));
        box.appendChild(card);
        return;
      }
      card.appendChild(el("p", null, pick(a.summaries)));
      card.appendChild(el("p", "alert-ask", (RTL[lang] ? "← " : "→ ") + (t.asks[a.ask] || t.asks.oppose)));
      var row = el("div", "row wrap");
      var go = el("a", "btn dark", t.alert_act);
      go.href = "#act-h";
      go.addEventListener("click", function (e) { e.preventDefault(); $("act-h").scrollIntoView({ behavior: "smooth" }); });
      row.appendChild(go);
      if (a.cards && a.cards[lang]) {
        var dl = el("a", "btn ghost", t.save_alert);
        dl.href = a.cards[lang]; dl.setAttribute("download", "");
        row.appendChild(dl);
      }
      card.appendChild(row);
      box.appendChild(card);
    });
  }

  function renderPlaces() {
    var t = T[lang], box = $("places");
    box.textContent = "";
    feed.landmarks.forEach(function (lm) {
      var b = el("button", "place");
      b.type = "button";
      b.setAttribute("aria-pressed", String(selected === lm.id));
      b.appendChild(el("b", null, String(lm.camera_count)));
      b.appendChild(el("span", null, pick(lm.label)));
      b.addEventListener("click", function () { selected = lm.id; renderPlaces(); });
      box.appendChild(b);
    });
    var lm = feed.landmarks.filter(function (x) { return x.id === selected; })[0];
    var d = $("place-detail");
    d.hidden = !lm;
    if (!lm) return;
    d.textContent = "";
    var vars = { n: lm.camera_count, r: lm.radius_m, place: pick(lm.label), d: lm.nearest_m };
    d.appendChild(el("p", null, fmt(lm.camera_count ? t.near_yes : t.near_no, vars)));
    if (!lm.camera_count && lm.nearest_m != null) d.appendChild(el("p", "muted", fmt(t.nearest, vars)));
    if (lm.operators && lm.operators.length) d.appendChild(el("p", "muted", fmt(t.run_by, { ops: lm.operators.join(", ") })));
    if (lm.kind === "corridor") d.appendChild(el("p", "muted", t.corridor_note));
  }

  function renderFindings() {
    var t = T[lang], list = $("findings");
    list.textContent = "";
    $("findings-empty").hidden = feed.findings.length > 0;
    feed.findings.forEach(function (f) {
      var li = el("li", "finding " + f.risk_level);
      li.appendChild(el("span", "tag", (t.ev[f.event_type] || f.event_type) + " · " + t.risk[f.risk_level]));
      li.appendChild(el("p", null, pick(f.summaries)));
      var src = (bodyName(f.body) ? bodyName(f.body) + " · " : "") + t.source + ": " + f.source_file +
                (f.page ? ", " + t.page + " " + f.page : "") + (f.meeting_date ? " · " + f.meeting_date : "");
      li.appendChild(el("div", "src", src));
      if (f.breakdown) li.appendChild(breakdown(f.breakdown));
      if (f.cards && f.cards[lang]) {
        var a = el("a", null, t.save_card);
        a.href = f.cards[lang]; a.setAttribute("download", "");
        li.appendChild(a);
      }
      list.appendChild(li);
    });
  }

  function breakdown(b) {
    var t = T[lang];
    var d = el("details", "breakdown");
    d.appendChild(el("summary", null, t.bd_more));
    function list(title, obj) {
      var keys = Object.keys(obj || {});
      if (!keys.length) return;
      d.appendChild(el("p", "label", title));
      var ul = el("ul");
      keys.forEach(function (k) { ul.appendChild(el("li", null, k + ": " + obj[k])); });
      d.appendChild(ul);
    }
    list(t.bd_agency, b.by_agency);
    list(t.bd_month, b.by_month);
    list(t.bd_where, b.by_location);
    list(t.bd_terms, b.terms);
    if (b.networks_searched_median != null) d.appendChild(el("p", null, fmt(t.bd_networks, { n: b.networks_searched_median })));
    d.appendChild(el("p", "src", t.bd_note));
    return d;
  }

  function renderPlacement() {
    var t = T[lang], pl = feed.placement, sec = $("place-sec");
    sec.hidden = !pl || !pl.groups || !pl.groups.length;
    if (sec.hidden) return;
    var box = $("bars"); box.textContent = "";
    var mx = Math.max.apply(null, pl.groups.map(function (g) { return g.per_10km_road || 0; })) || 1;
    pl.groups.forEach(function (g, i) {
      var row = el("div", "bar-row");
      row.appendChild(el("span", "bar-label", fmt(t.placement_bar, { lo: g.fb_low, hi: g.fb_high })));
      var track = el("div", "bar-track");
      var bar = el("div", "bar" + (i === pl.groups.length - 1 ? " top" : ""));
      bar.style.width = Math.max(2, Math.round(100 * (g.per_10km_road || 0) / mx)) + "%";
      track.appendChild(bar);
      track.appendChild(el("span", "bar-val", String(g.per_10km_road)));
      row.appendChild(track);
      box.appendChild(row);
    });
    $("placement-ratio").textContent = pl.ratio && pl.ratio > 1 ? fmt(t.placement_ratio, { x: pl.ratio }) : "";
  }

  function renderVoices() {
    var t = T[lang], v = feed.voices || { count: 0, themes: {}, quotes: [] };
    $("voices-count").textContent = v.count ? fmt(t.voices_count, { n: v.count }) : t.voices_none;
    var th = $("themes"); th.textContent = "";
    Object.keys(v.themes || {}).forEach(function (k) {
      th.appendChild(el("span", "theme", (t.themes[k] || k) + " · " + v.themes[k]));
    });
    var ul = $("voices"); ul.textContent = "";
    (v.quotes || []).forEach(function (q) {
      var li = el("li", "voice");
      var p = el("p", null, "“" + q.text + "”");
      p.dir = "auto";
      li.appendChild(p);
      if (q.english && lang === "en") li.appendChild(el("p", "src", q.english));
      if (q.area) li.appendChild(el("div", "src", q.area));
      ul.appendChild(li);
    });
    $("tip-link").href = "tip.html#" + cityId + "/" + lang;
  }

  function renderWatch() {
    var t = T[lang], items = feed.watch || [], list = $("watch");
    $("watch-sec").hidden = !items.length;
    list.textContent = "";
    items.forEach(function (w) {
      var li = el("li", "watch-item");
      if (w.unverified) li.appendChild(el("span", "tag", t.unverified));
      li.appendChild(el("p", "watch-label", pick(w.label)));
      li.appendChild(el("p", null, pick(w.status)));
      var meta = el("div", "src", fmt(t.checked, { date: niceDate(w.checked) }) + (w.source_name ? " · " : ""));
      if (w.source_url) {
        var a = el("a", null, w.source_name || w.source_url);
        a.href = w.source_url; a.rel = "noopener noreferrer"; a.target = "_blank";
        meta.appendChild(a);
      }
      li.appendChild(meta);
      list.appendChild(li);
    });
  }

  function currentScript() {
    var first = (feed.alerts || [])[0];
    if (first && first.ask === "support" && feed.call_script_support && pick(feed.call_script_support)) {
      return pick(feed.call_script_support);
    }
    return pick(feed.call_script);
  }

  function renderAct() {
    var t = T[lang];
    $("script").textContent = currentScript();
    $("copied").textContent = "";
    var dial = $("dial");
    dial.textContent = "";
    feed.call_targets.forEach(function (c) {
      if (!c.phone) return;   // only verified numbers get a button
      var a = el("a", "btn");
      a.href = "tel:" + c.phone;
      a.appendChild(el("span", null, pick(c.label)));
      a.appendChild(el("span", null, t.call + " ☎"));
      dial.appendChild(a);
    });
  }

  function copyScript() {
    var text = currentScript();
    var done = function () { $("copied").textContent = T[lang].copied; };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else { fallback(); }
    function fallback() {
      var r = document.createRange();
      r.selectNodeContents($("script"));
      var s = getSelection(); s.removeAllRanges(); s.addRange(r);
      try { document.execCommand("copy"); done(); } catch (e) { /* text stays selected for manual copy */ }
    }
  }

  function render() {
    var t = T[lang], tot = feed.totals;
    document.documentElement.lang = lang;
    document.documentElement.dir = RTL[lang] ? "rtl" : "ltr";
    document.querySelectorAll("[data-i18n]").forEach(function (n) {
      var k = n.getAttribute("data-i18n");
      if (k !== "cams") n.textContent = t[k];
    });
    $("city").textContent = "· " + feed.city.display_name;
    $("sample-banner").hidden = !feed.sample;
    $("sample-banner").textContent = t.sample;
    var lead = feed.lead || { kind: "cameras", count: tot.cameras };
    var big = $("cam-count"), sub = $("hero-sub");
    big.textContent = String(lead.count);
    big.classList.toggle("hot", lead.kind !== "cameras");
    var stats = $("stats");
    stats.textContent = "";
    var rows;
    if (lead.kind === "cameras") {
      $("hero-label").textContent = fmt(t.cams, { city: feed.city.name });
      sub.hidden = true;
      rows = [[tot.immigration_searches, t.imm, 1], [tot.federal_searches, t.fed, 1],
              [tot.out_of_state_searches, t.oos, 1], [tot.unjustified_searches || 0, t.unj, 1]];
    } else {
      $("hero-label").textContent = fmt(lead.kind === "immigration_search" ? t.lead_imm : t.lead_fed, { city: feed.city.name });
      var bits = [];
      if (lead.total_searches) bits.push(fmt(t.of_total, { n: lead.total_searches }));
      if (lead.date_range) bits.push(lead.date_range);
      if (lead.agencies && lead.agencies.length) bits.push(t.including + ": " + lead.agencies.join(", "));
      sub.textContent = bits.join(" · ");
      sub.hidden = !bits.length;
      rows = (lead.kind === "immigration_search" ? [[tot.federal_searches, t.fed, 1]] : [])
        .concat([[tot.out_of_state_searches, t.oos, 1], [tot.unjustified_searches || 0, t.unj, 1], [tot.cameras, t.cams_short, 0]]);
    }
    rows.forEach(function (r) {
      var d = el("div", "stat");
      d.appendChild(el("b", r[0] && r[2] ? "hot" : null, String(r[0])));
      d.appendChild(el("span", null, r[1]));
      stats.appendChild(d);
    });

    renderCityPicker(); renderLangs(); renderAlerts(); renderPlaces(); renderFindings(); renderPlacement(); renderVoices(); renderWatch(); renderAct();

    $("meet-date").textContent = feed.next_meeting ? niceDate(feed.next_meeting, true) : t.no_meeting;

    var card = feed.cards.summary[lang];
    $("summary-card").src = card;
    $("summary-card").alt = tot.cameras + " " + fmt(t.cams, { city: feed.city.name });
    $("summary-dl").href = card;
    $("handout-dl").href = feed.cards.handout;

    var priv = $("privacy");
    priv.textContent = "";
    t.privacy.forEach(function (p) { priv.appendChild(el("li", null, p)); });

    $("sources").textContent = fmt(t.sources, { src: "OpenStreetMap / DeFlock", date: (feed.generated_at || "").slice(0, 10) });
    $("partners").hidden = !(feed.partners && feed.partners.length);
    if (feed.partners && feed.partners.length) $("partners").textContent = fmt(t.partners, { list: feed.partners.join(", ") });
    if (feed.external_map_url) $("map-link").href = feed.external_map_url;
    else $("map-link").hidden = true;
    document.title = "PublicEye · " + feed.city.display_name;
  }

  function loadCity(id, wantLang) {
    return fetch("data/" + id + "/public_feed.json", { cache: "no-store", credentials: "omit" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        feed = data; cityId = id;
        lang = chooseLang(wantLang);
        selected = feed.landmarks.length ? feed.landmarks[0].id : null;
        setHash();
        render();
      });
  }

  function fail() { $("main").textContent = "Could not load local data."; }

  fetch("cities.json", { cache: "no-store", credentials: "omit" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      cities = data.cities || [];
      if (!cities.length) throw new Error("no cities");
      var h = parseHash();
      $("copy").addEventListener("click", copyScript);
      $("city-select").addEventListener("change", function (e) { loadCity(e.target.value, lang).catch(fail); });
      window.addEventListener("hashchange", function () {
        var h2 = parseHash();
        if (h2.city && h2.city !== cityId) loadCity(h2.city, h2.lang).catch(fail);
        else if (h2.lang && h2.lang !== lang && feed.languages.indexOf(h2.lang) >= 0) { lang = h2.lang; render(); }
      });
      return loadCity(h.city || cities[0].id, h.lang);
    })
    .catch(fail);
})();
