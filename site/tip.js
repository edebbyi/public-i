/* PublicEye tip page. There is no server and no form submission: what someone
   writes stays on their phone until THEY choose to copy it or open their own
   messaging app. Nothing is stored (no cookies, no localStorage). The privacy
   check below runs entirely in the browser. */
(function () {
  "use strict";

  var T = {
    en: {
      name: "English",
      title: "Share your thoughts on Flock cameras",
      intro: "Why do the cameras worry you? Has anything changed in your life? Or do you see it differently? Every view helps organizers speak for the neighborhood.",
      promise_h: "Before you write",
      promise: ["This page does not send or save anything. There is no account and no sign-up.",
                "Do not include your name, address, phone number, or anyone's immigration status.",
                "If you close this page, what you wrote is gone."],
      write_h: "Write it your way",
      starters_hint: "Tap a starter if it helps, or just write. Any language is fine.",
      starters: ["I'm worried that…", "Since the cameras went up, I…", "My question for the council is…",
                 "I feel safer / less safe because…", "I don't want our data shared with…"],
      tip_label: "Your thoughts",
      chars: "{n} / 2000",
      area_label: "Part of town (optional)",
      area_none: "Prefer not to say",
      share_h: "Choose how to share it",
      share_hint: "Copy it to read at a public meeting, hand it to an organizer, or send it to the chapter yourself.",
      copy: "Copy my words", copied: "Copied. Paste it anywhere. ✓",
      signal: "Copy and open Signal", whatsapp: "Send on WhatsApp", email: "Send by email",
      sender_note: "If you send it by message or email, the person who receives it can see your number or address. For the most privacy, copy it and give it to an organizer in person, or read it aloud at public comment.",
      meeting_h: "Next public meeting", no_meeting: "Check the city calendar",
      clear: "Erase what I wrote", empty: "Write something first.",
      foot: "Organizers remove names and details from every comment before sharing it with the council.",
      w_phone: "This looks like a phone number. Consider removing it.",
      w_email: "This looks like an email address. Consider removing it.",
      w_address: "This looks like a street address. You can say the area instead.",
      w_plate: "This might be a license plate. Consider removing it.",
      w_status: "You mentioned immigration status. You don't need to share that to be heard.",
      header: "PublicEye comment"
    },
    es: {
      name: "Español",
      title: "Comparta lo que piensa de las cámaras Flock",
      intro: "¿Por qué le preocupan las cámaras? ¿Ha cambiado algo en su vida? ¿O lo ve de otra manera? Cada opinión ayuda a los organizadores a hablar por el vecindario.",
      promise_h: "Antes de escribir",
      promise: ["Esta página no envía ni guarda nada. No hay cuenta ni registro.",
                "No incluya su nombre, dirección, teléfono ni el estatus migratorio de nadie.",
                "Si cierra esta página, lo que escribió se borra."],
      write_h: "Escríbalo a su manera",
      starters_hint: "Toque una frase para empezar, o simplemente escriba. Cualquier idioma está bien.",
      starters: ["Me preocupa que…", "Desde que pusieron las cámaras, yo…", "Mi pregunta para el concejo es…",
                 "Me siento más / menos seguro(a) porque…", "No quiero que compartan nuestros datos con…"],
      tip_label: "Lo que piensa",
      chars: "{n} / 2000",
      area_label: "Zona (opcional)",
      area_none: "Prefiero no decir",
      share_h: "Elija cómo compartirlo",
      share_hint: "Cópielo para leerlo en una reunión pública, déselo a un organizador o envíelo usted mismo al grupo.",
      copy: "Copiar mis palabras", copied: "Copiado. Péguelo donde quiera. ✓",
      signal: "Copiar y abrir Signal", whatsapp: "Enviar por WhatsApp", email: "Enviar por correo",
      sender_note: "Si lo envía por mensaje o correo, quien lo reciba puede ver su número o correo. Para más privacidad, cópielo y entrégueselo en persona a un organizador, o léalo en el comentario público.",
      meeting_h: "Próxima reunión pública", no_meeting: "Consulte el calendario municipal",
      clear: "Borrar lo que escribí", empty: "Escriba algo primero.",
      foot: "Los organizadores quitan nombres y datos personales de cada comentario antes de compartirlo con el concejo.",
      w_phone: "Esto parece un número de teléfono. Considere quitarlo.",
      w_email: "Esto parece un correo electrónico. Considere quitarlo.",
      w_address: "Esto parece una dirección. Puede mencionar la zona en su lugar.",
      w_plate: "Esto podría ser una placa. Considere quitarla.",
      w_status: "Mencionó estatus migratorio. No necesita compartirlo para que le escuchen.",
      header: "Comentario de PublicEye"
    },
    ht: {
      name: "Kreyòl",
      title: "Pataje sa w panse sou kamera Flock yo",
      intro: "Poukisa kamera yo fè w enkyete? Èske gen yon bagay ki chanje nan lavi w? Oswa ou wè l yon lòt jan? Chak opinyon ede òganizatè yo pale pou katye a.",
      promise_h: "Anvan w ekri",
      promise: ["Paj sa a pa voye ni sove anyen. Pa gen kont, pa gen enskripsyon.",
                "Pa mete non w, adrès ou, nimewo telefòn ou, ni estati imigrasyon pèsonn.",
                "Si w fèmen paj la, sa w te ekri a efase."],
      write_h: "Ekri l jan ou vle",
      starters_hint: "Peze yon fraz pou kòmanse si sa ede w, oswa ekri dirèkteman. Nenpòt lang bon.",
      starters: ["Mwen enkyete paske…", "Depi yo mete kamera yo, mwen…", "Kesyon m pou konsèy la se…",
                 "Mwen santi m plis / mwens an sekirite paske…", "Mwen pa vle yo pataje done nou ak…"],
      tip_label: "Sa w panse",
      chars: "{n} / 2000",
      area_label: "Ki zòn (si w vle)",
      area_none: "Mwen pito pa di",
      share_h: "Chwazi kijan pou w pataje l",
      share_hint: "Kopye l pou w li l nan yon reyinyon piblik, bay yon òganizatè l, oswa voye l bay gwoup la ou menm.",
      copy: "Kopye sa m ekri", copied: "Kopye. Kole l kote w vle. ✓",
      signal: "Kopye epi louvri Signal", whatsapp: "Voye sou WhatsApp", email: "Voye pa imèl",
      sender_note: "Si w voye l pa mesaj oswa imèl, moun ki resevwa l ka wè nimewo w oswa imèl ou. Pou plis vi prive, kopye l epi bay yon òganizatè l alamen, oswa li l fò nan kòmantè piblik.",
      meeting_h: "Pwochen reyinyon piblik", no_meeting: "Gade kalandriye vil la",
      clear: "Efase sa m ekri", empty: "Ekri yon bagay anvan.",
      foot: "Òganizatè yo retire non ak detay pèsonèl nan chak kòmantè anvan yo pataje l ak konsèy la.",
      w_phone: "Sa sanble yon nimewo telefòn. Panse retire l.",
      w_email: "Sa sanble yon adrès imèl. Panse retire l.",
      w_address: "Sa sanble yon adrès. Ou ka di zòn nan pito.",
      w_plate: "Sa ka yon plak machin. Panse retire l.",
      w_status: "Ou pale de estati imigrasyon. Ou pa bezwen pataje sa pou yo tande w.",
      header: "Kòmantè PublicEye"
    },
    ar: {
      name: "العربية",
      title: "شارك رأيك في كاميرات Flock",
      intro: "لماذا تقلقك الكاميرات؟ هل تغيّر شيء في حياتك؟ أم ترى الأمر بشكل مختلف؟ كل رأي يساعد المنظمين على التحدث باسم الحي.",
      promise_h: "قبل أن تكتب",
      promise: ["هذه الصفحة لا ترسل ولا تحفظ أي شيء. لا حساب ولا تسجيل.",
                "لا تذكر اسمك أو عنوانك أو رقم هاتفك أو وضع الهجرة لأي شخص.",
                "إذا أغلقت الصفحة، يُمحى ما كتبته."],
      write_h: "اكتب بطريقتك",
      starters_hint: "اضغط على عبارة للبدء إن أردت، أو اكتب مباشرة. أي لغة مقبولة.",
      starters: ["أنا قلق من أن…", "منذ تركيب الكاميرات، أنا…", "سؤالي للمجلس هو…",
                 "أشعر بأمان أكثر / أقل لأن…", "لا أريد مشاركة بياناتنا مع…"],
      tip_label: "رأيك",
      chars: "{n} / 2000",
      area_label: "المنطقة (اختياري)",
      area_none: "أفضّل عدم الذكر",
      share_h: "اختر طريقة المشاركة",
      share_hint: "انسخه لتقرأه في اجتماع عام، أو أعطه لأحد المنظمين، أو أرسله إلى المجموعة بنفسك.",
      copy: "انسخ كلماتي", copied: "تم النسخ. الصقه أينما تريد. ✓",
      signal: "انسخ وافتح Signal", whatsapp: "أرسل عبر واتساب", email: "أرسل بالبريد الإلكتروني",
      sender_note: "إذا أرسلته برسالة أو بريد إلكتروني، يمكن للمستلم رؤية رقمك أو بريدك. لأقصى خصوصية، انسخه وسلّمه لأحد المنظمين شخصياً، أو اقرأه في التعليق العام.",
      meeting_h: "الاجتماع العام القادم", no_meeting: "راجع تقويم المدينة",
      clear: "امسح ما كتبته", empty: "اكتب شيئاً أولاً.",
      foot: "يزيل المنظمون الأسماء والتفاصيل الشخصية من كل تعليق قبل مشاركته مع المجلس.",
      w_phone: "يبدو هذا رقم هاتف. فكّر في حذفه.",
      w_email: "يبدو هذا بريداً إلكترونياً. فكّر في حذفه.",
      w_address: "يبدو هذا عنواناً. يمكنك ذكر المنطقة بدلاً منه.",
      w_plate: "قد يكون هذا رقم لوحة سيارة. فكّر في حذفه.",
      w_status: "ذكرت وضع الهجرة. لست بحاجة لمشاركته ليُسمع صوتك.",
      header: "تعليق PublicEye"
    }
  };
  var RTL = { ar: true };

  // On-device privacy check. Nothing here leaves the phone.
  var CHECKS = [
    ["w_email", /[^\s@]+@[^\s@]+\.[^\s@]+/],
    ["w_phone", /(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/],
    ["w_address", /\b\d{1,6}\s+(?:[NSEW]\.?\s+)?[A-Za-zÀ-ÿ]+(?:\s+[A-Za-zÀ-ÿ]+)?\s+(?:st|street|ave|avenue|rd|road|blvd|boulevard|dr|drive|ln|lane|ct|court|way|hwy|highway|pl|place|ter|terrace)\b\.?|\b(?:calle|avenida|ri|lari)\s+\S+\s+\d{1,6}\b/i],
    ["w_plate", /\b(?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{6,8}\b/],
    ["w_status", /(undocumented|illegal(?:ly)?\s+here|no papers|visa|green card|asylum|daca|\btps\b|deport|indocumentad|sin papeles|asilo|estatus migratorio|san papye|pa gen papye|azil|بدون أوراق|غير موثق|لجوء|إقامة|ترحيل)/i]
  ];

  var cities = [], cityId = null, feed = null, lang = "en";
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function pick(o) { return (o && (o[lang] || o.en)) || ""; }
  function fmt(s, v) { return s.replace(/\{(\w+)\}/g, function (_, k) { return v[k] != null ? v[k] : ""; }); }

  function parseHash() {
    var parts = (location.hash || "").replace("#", "").split("/");
    var ids = cities.map(function (c) { return c.id; });
    var c = ids.indexOf(parts[0]) >= 0 ? parts[0] : null;
    return { city: c, lang: c ? parts[1] : parts[0] };
  }
  function setHash() { history.replaceState(null, "", "#" + cityId + "/" + lang); }

  function message() {
    var text = $("tip").value.trim();
    if (!text) return "";
    var area = $("area").value;
    var head = "[" + T[lang].header + " · " + feed.city.display_name + (area ? " · " + area : "") + "]";
    return head + "\n" + text;
  }

  function check() {
    var t = T[lang], text = $("tip").value, box = $("warnings");
    $("count").textContent = fmt(t.chars, { n: text.length });
    box.textContent = "";
    CHECKS.forEach(function (c) {
      if (c[1].test(text)) box.appendChild(el("p", "warning", "⚠ " + t[c[0]]));
    });
  }

  function copy(then) {
    var msg = message(), t = T[lang];
    if (!msg) { $("status").textContent = t.empty; return; }
    var done = function () { $("status").textContent = t.copied; if (then) then(); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(msg).then(done, fallback);
    } else { fallback(); }
    function fallback() {
      var ta = $("tip"); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { /* text stays selected */ }
    }
  }

  function render() {
    var t = T[lang], tips = feed.tips || {};
    document.documentElement.lang = lang;
    document.documentElement.dir = RTL[lang] ? "rtl" : "ltr";
    document.title = "PublicEye · " + t.title;
    $("city").textContent = "· " + feed.city.display_name;
    $("back").href = "city.html#" + cityId + "/" + lang;
    ["title", "intro", "promise_h", "write_h", "starters_hint", "tip_label", "area_label", "share_h",
     "share_hint", "sender_note", "meeting_h", "clear", "foot"].forEach(function (k) {
      var id = { promise_h: "promise-h", write_h: "write-h", starters_hint: "starters-hint", tip_label: "tip-label",
                 area_label: "area-label", share_h: "share-h", share_hint: "share-hint", sender_note: "sender-note",
                 meeting_h: "meeting-h" }[k] || k;
      $(id).textContent = t[k];
    });

    var nav = $("langs"); nav.textContent = "";
    feed.languages.forEach(function (l) {
      var b = el("button", null, T[l].name); b.type = "button"; b.lang = l;
      b.setAttribute("aria-pressed", String(l === lang));
      b.addEventListener("click", function () { lang = l; setHash(); render(); });
      nav.appendChild(b);
    });

    var ul = $("promise"); ul.textContent = "";
    t.promise.forEach(function (p) { ul.appendChild(el("li", null, p)); });

    var st = $("starters"); st.textContent = "";
    t.starters.forEach(function (s) {
      var b = el("button", "starter", s); b.type = "button";
      b.addEventListener("click", function () {
        var ta = $("tip");
        ta.value = (ta.value ? ta.value.replace(/\s*$/, "") + "\n" : "") + s.replace("…", " ");
        ta.focus(); check();
      });
      st.appendChild(b);
    });

    var sel = $("area"), keep = sel.value; sel.textContent = "";
    var none = el("option", null, t.area_none); none.value = ""; sel.appendChild(none);
    feed.landmarks.forEach(function (lm) {
      var o = el("option", null, pick(lm.label)); o.value = lm.label.en; sel.appendChild(o);
    });
    sel.value = keep;

    $("copy").textContent = t.copy;
    var sig = $("signal"); sig.hidden = !tips.signal_url; sig.textContent = t.signal;
    if (tips.signal_url) sig.href = tips.signal_url;
    var wa = $("whatsapp"); wa.hidden = !tips.whatsapp_number; wa.textContent = t.whatsapp;
    var em = $("email"); em.hidden = !tips.email; em.textContent = t.email;
    $("meeting").textContent = feed.next_meeting || t.no_meeting;
    $("status").textContent = "";
    check();
  }

  function wire() {
    $("tip").addEventListener("input", check);
    $("copy").addEventListener("click", function () { copy(); });
    // Signal can't prefill text, so copy first, then the link opens the chapter's chat.
    $("signal").addEventListener("click", function () { copy(); });
    $("whatsapp").addEventListener("click", function (e) {
      var msg = message();
      if (!msg) { e.preventDefault(); $("status").textContent = T[lang].empty; return; }
      this.href = "https://wa.me/" + feed.tips.whatsapp_number.replace(/[^\d]/g, "") + "?text=" + encodeURIComponent(msg);
    });
    $("email").addEventListener("click", function (e) {
      var msg = message();
      if (!msg) { e.preventDefault(); $("status").textContent = T[lang].empty; return; }
      this.href = "mailto:" + feed.tips.email + "?subject=" + encodeURIComponent(T[lang].header) + "&body=" + encodeURIComponent(msg);
    });
    $("clear").addEventListener("click", function () { $("tip").value = ""; $("area").value = ""; check(); $("status").textContent = ""; });
  }

  function load(id, want) {
    return fetch("data/" + id + "/public_feed.json", { cache: "no-store", credentials: "omit" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        feed = d; cityId = id;
        lang = feed.languages.indexOf(want) >= 0 ? want : feed.languages[0];
        setHash(); render();
      });
  }

  fetch("cities.json", { cache: "no-store", credentials: "omit" })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      cities = d.cities || [];
      var h = parseHash();
      wire();
      return load(h.city || cities[0].id, h.lang);
    })
    .catch(function () { $("main").textContent = "Could not load this page."; });
})();
