"use strict";
/* US-022 i18n FOUNDATION slice (honest scope): externalized chrome-string
   registry (en + es) for ~40 high-traffic labels, NTApp.t/setLang, and RTL
   direction support via dir/lang on <html>. NOT full US-022: view bodies and
   dynamically built strings in app.js/views-*.js are untranslated, there is
   no settings UI here (parent wires the toggle: set ui.lang/ui.rtl, then call
   NTApp.setLang(code) / NTApp.applyDir()), and CSS logical-property flipping
   is parent scope (this file only sets dir/lang attributes). US-022
   notices slice: notices.* keys (en+es) cover the Notices sheet title,
   Close, intro, section headings and section paragraphs (markup kept in
   the values, inserted raw by notices.js). Storage-key descriptions
   use notices.key.<slug> (en+es), slug-matched to notices.js entries.
   Bible text stays BSB English: BSB is the only bundled translation, other
   translations are link-out/user-supplied per US-022, and no hreflang is
   emitted anywhere because no translated URLs ship.
   Load after state.js (reads NTApp.S.ui.lang / ui.rtl, both already
   whitelisted by pickUiProgress). Self-wires applyDir+applyChromeI18n on
   DOMContentLoaded. applyChromeI18n stamps [data-i18n] text, [data-i18n-aria]
   aria-labels, and #tabs [data-view] buttons (keys view.<id>); never tag #speakBtn or
   #listenBarBtn, whose labels views-read.js owns (Listen/Pause/Resume). */
var NTApp = (typeof window !== "undefined" ? window : globalThis).NTApp || {};
if (typeof window !== "undefined") window.NTApp = NTApp; else globalThis.NTApp = NTApp;

var LANG_RE = /^[a-z]{2}(-[A-Za-z]{2})?$/;

NTApp.RTL_LANGS = ["ar", "he", "fa", "ur"];

NTApp.STRINGS = {
  en: {
    "brand.title": "New Testament Atlas",
    "brand.tagline": "All 27 books, visualized",
    "nav.sections": "Sections",
    "skip.content": "Skip to content",
    "view.overview": "See it all",
    "view.read": "Read",
    "view.parallels": "Gospel parallels",
    "view.characters": "Characters",
    "view.teachings": "Teachings of Jesus",
    "view.places": "Places",
    "view.doctrines": "Core doctrines",
    "view.quotes": "OT quotes in NT",
    "view.memorize": "Memorize",
    "view.plans": "Reading plans",
    "view.search": "Search",
    "view.missing": "What am I missing?",
    "view.symbols": "Symbols",
    "view.difficult": "Hard passages",
    "view.speeches": "Acts speeches",
    "view.map": "Map",
    "view.trails": "Theme trails",
    "view.bookmarks": "Bookmarks",
    "action.listen": "Listen",
    "action.pause": "Pause",
    "action.resume": "Resume",
    "action.stop": "Stop",
    "action.next": "Next",
    "action.previous": "Previous",
    "action.nextChapter": "Next chapter",
    "action.previousChapter": "Previous chapter",
    "action.nextVerse": "Next verse",
    "action.prevVerse": "Prev verse",
    "action.close": "Close",
    "action.cancel": "Cancel",
    "action.save": "Save",
    "action.print": "Print",
    "action.markRead": "Mark read",
    "action.highlightVerse": "Highlight verse",
    "action.bookmarkVerse": "Bookmark verse",
    "action.search": "Search",
    "settings.language": "Language",
    "skip.chapterText": "Skip to chapter text",
    "skip.notes": "Skip to notes",
    "skip.controls": "Skip to controls",
    "aria.theme": "Switch theme",
    "aria.focus": "Toggle focus mode (text only)",
    "missing.title": "What else am I missing?",
    "missing.translationTitle": "1. The translation choice (and its honest trade-off)",
    "missing.verseCountTitle": "2. Why verse counts differ (16 verses)",
    "missing.lettersTitle": "3. Reading the letters back-to-front is normal",
    "missing.placesTitle": "4. Places and journeys worth picturing",
    "missing.resourcesTitle": "5. Free next-step resources (real, no paywall for basics)",
    "missing.habitsTitle": "6. Habits that make it stick (the part most people skip)",
    "missing.dataTitle": "7. Your data (backup and restore)",
    "missing.display": "Display",
    "missing.hideArt": "Hide decorative art",
    "missing.exportBackup": "Export backup (JSON)",
    "missing.exportJournal": "Export study journal",
    "missing.tomorrowIcs": "Tomorrow verse (.ics)",
    "missing.progressCsv": "Progress CSV",
    "missing.ankiDeck": "Anki deck",
    "missing.exportDeck": "Export deck file",
    "missing.verseCard": "Verse card image (uses citation below)",
    "missing.progressCard": "Progress card image",
    "missing.tourAgain": "Take the tour again",
    "missing.kidsChecklist": "Kids checklist (printable)",
    "missing.languageToggle": "Language: English / Español",
    "missing.rtlLayout": "Right-to-left layout",
    "missing.visiting": "Visiting someone",
    "missing.sources": "Sources & citations",
    "missing.whatsNew": "What's new",
    "missing.liteMode": "Lite mode (less data)",
    "missing.switchScanning": "Switch scanning",
    "missing.studyPacket": "Study packet (printable)",
    "missing.readerAgeGroup": "Reader age profile",
    "missing.readerAge": "Reader age (comfort preset, not parental controls):",
    "missing.age69": "Ages 6-9",
    "missing.age1012": "Ages 10-12",
    "missing.age1317": "Ages 13-17",
    "missing.ageOff": "Age: off",
    "missing.importReferences": "Import references",
    "missing.privacyNotices": "Privacy & notices",
    "missing.certificates": "Certificates",
    "missing.resetBook": "Reset one book",
    "missing.pipReader": "Floating reader (picture-in-picture)",
    "missing.importDeck": "Import deck file",
    "missing.importBackup": "Import backup",
    "missing.mergeProgress": "Merge with current progress (keep both)",
    "missing.confirmImport": "Confirm import",
    "missing.undoImport": "Undo last import",
    "missing.copyCitationTitle": "Copy citation for a passage",
    "missing.book": "Book",
    "missing.chapter": "Chapter",
    "missing.verses": "Verses",
    "missing.citationBook": "Citation book",
    "missing.citationChapter": "Citation chapter",
    "missing.citationFirstVerse": "Citation first verse",
    "missing.citationLastVerse": "Citation last verse",
    "missing.includeNotes": "Include notes",
    "missing.includeContext": "Include context",
    "missing.includeSources": "Include sources",
    "missing.copyCitation": "Copy citation",
    "missing.downloadCitation": "Download citation (.txt)",
    "missing.citationPreview": "Citation preview",
    "notices.title": "Notices",
    "notices.close": "Close",
    "notices.intro": "Plain facts about how this reader handles your reading and your device. Nothing here is a legal promise; where a point is decided elsewhere, it says so.",
    "notices.privacyTitle": "Privacy",
    "notices.privacyLead": "<b>No accounts, no analytics, everything local.</b> This reader sends no data anywhere: nothing you read, highlight, bookmark or write leaves this device. Once loaded it works fully offline and makes no requests to outside services.",
    "notices.privacyBackup": "The only copy of your notes and prayers is on this device unless you export a backup yourself. Treat a downloaded backup like a diary: it can contain your prayers, notes and study data.",
    "notices.privacyLinks": "Optional publisher links (only if you turn them on) are plain navigation to the publisher's own site, under its own terms. No publisher text is fetched into this app.",
    "notices.dataTitle": "Your data",
    "notices.dataIntro": "Everything stored lives in this browser's local storage, under keys beginning <code>nt-atlas</code>. The known keys are:",
    "notices.dataPanel": "To see what is stored right now, with sizes and counts (never the stored words), open the <b>What am I missing?</b> tab: its privacy panel lists every key live. Its diagnostic bundle is counts, sizes, version and browser facts only.",
    "notices.dataErase": "<b>Erase:</b> that panel's <b>Erase everything stored by NT Atlas</b> button asks for a second tap to confirm, removes the <code>nt-atlas</code> keys here, then reloads so nothing in memory can restore them. It cannot delete backups you already downloaded, or data of other sites.",
    "notices.textTitle": "Text &amp; licences",
    "notices.textBsb": "<b>Reader text — Berean Standard Bible (BSB).</b> The bundled New Testament text is the BSB [BSB-2020 in Sources]. Its own source record describes it as free to copy and share as bundled; for wider reuse, check the publisher's terms.",
    "notices.textKjv": "<b>Compare pilot verses — King James Version (KJV).</b> A few key verses in the Compare pilot use public-domain KJV wording [KJV-1611]. The full KJV is not bundled and is not the reader text.",
    "notices.textNotes": "<b>Notes and study data.</b> Verse notes, summaries and study data are original short wording [NTA-2026], informed by the commentaries named per book — credited, not copied. Greek terms use Strong's G-numbers as reference keys only [STR-1890].",
    "notices.textLinks": "<b>Publisher links.</b> Links to publisher sites (only when you turn them on) are outbound navigation only; no ESV, NRSVue or other publisher text ships in this app.",
    "notices.textSources": "Full source records with stable citation ids are in <b>Sources &amp; bibliography</b>, opened from the reader's data card.",
    "notices.accessTitle": "Accessibility",
    "notices.accessIntro": "Ways to make reading easier that this reader provides:",
    "notices.accessTextSize": "Adjustable text size, three reading fonts, and themes including sepia, high contrast, and auto (follow system).",
    "notices.accessFocus": "Focus mode (text-only reading) and a reading ruler that dims every verse except the current one.",
    "notices.accessListen": "Listen: read-aloud with your device voice, so a chapter can be heard hands-free.",
    "notices.accessKeys": "Keyboard shortcuts for tab and verse navigation.",
    "notices.accessArt": "Hide decorative art; it also starts hidden when your device asks for reduced motion, until you choose otherwise.",
    "notices.accessLite": "Lite mode for slow or metered connections, switch scanning, right-to-left layout, and an English / Español language toggle.",
    "notices.contactTitle": "Contact &amp; feedback",
    "notices.contactRoute": "This reader publishes no separate contact address, so none is printed here. To send feedback, raise a licensing objection, or report a suspected security flaw, use the feedback route on <b>the project page where you found this reader</b>.",
    "notices.contactSafe": "Please do not include your notes or prayers in a report. The diagnostic bundle from the <b>What am I missing?</b> tab (counts and sizes only) is safe to attach. No acknowledgement or resolution time is promised here, because none is stated here.",
    "notices.key.v2": "main store: cards, favourites, reading progress, plans, prayers, notes, display preferences",
    "notices.key.v1": "earlier main store, kept only for migration",
    "notices.key.bookmarks-v1": "bookmarked verses",
    "notices.key.highlights-v1": "highlight colour per verse",
    "notices.key.prayers-v1": "the prayer tracker's copy of your prayers",
    "notices.key.mnemonics": "your memory hooks for verses",
    "notices.key.leech": "hard-card flags per verse",
    "notices.key.cloze": "your chosen cloze phrases per verse",
    "notices.key.mem-prefs": "memorize mode preference",
    "notices.key.preimport": "temporary snapshot held while an import is applied",
    "notices.key.care-checks": "care & visiting checklist ticks",
    "notices.key.changelog-seen": "which What's new entry you last saw",
    "notices.key.kids-checks": "kids printable checklist ticks",
    "notices.key.lastbackup": "day you last exported a backup",
    "notices.key.lastvisit": "day you last opened the reader",
    "notices.key.lite-hinted": "whether the lite-mode suggestion was shown",
    "notices.key.welcomed": "whether the welcome-back note was shown",
    "notices.key.lite-battery-hinted": "whether the low-battery lite suggestion was shown",
    "notices.key.backup-snooze": "day until the next backup reminder",
    "notices.key.examen-seen": "whether the examen introduction was shown"
  },
  es: {
    "brand.title": "Atlas del Nuevo Testamento",
    "brand.tagline": "Los 27 libros, visualizados",
    "nav.sections": "Secciones",
    "skip.content": "Saltar al contenido",
    "view.overview": "Verlo todo",
    "view.read": "Leer",
    "view.parallels": "Paralelos evangélicos",
    "view.characters": "Personajes",
    "view.teachings": "Enseñanzas de Jesús",
    "view.places": "Lugares",
    "view.doctrines": "Doctrinas esenciales",
    "view.quotes": "Citas del AT en el NT",
    "view.memorize": "Memorizar",
    "view.plans": "Planes de lectura",
    "view.search": "Buscar",
    "view.missing": "¿Qué me falta?",
    "view.symbols": "Símbolos",
    "view.difficult": "Pasajes difíciles",
    "view.speeches": "Discursos de Hechos",
    "view.map": "Mapa",
    "view.trails": "Senderos temáticos",
    "view.bookmarks": "Marcadores",
    "action.listen": "Escuchar",
    "action.pause": "Pausar",
    "action.resume": "Reanudar",
    "action.stop": "Detener",
    "action.next": "Siguiente",
    "action.previous": "Anterior",
    "action.nextChapter": "Capítulo siguiente",
    "action.previousChapter": "Capítulo anterior",
    "action.nextVerse": "Versículo siguiente",
    "action.prevVerse": "Versículo anterior",
    "action.close": "Cerrar",
    "action.cancel": "Cancelar",
    "action.save": "Guardar",
    "action.print": "Imprimir",
    "action.markRead": "Marcar como leído",
    "action.highlightVerse": "Destacar versículo",
    "action.bookmarkVerse": "Marcar versículo",
    "action.search": "Buscar",
    "settings.language": "Idioma",
    "skip.chapterText": "Saltar al texto del capítulo",
    "skip.notes": "Saltar a las notas",
    "skip.controls": "Saltar a los controles",
    "aria.theme": "Cambiar tema",
    "aria.focus": "Activar o desactivar el modo de enfoque (solo texto)",
    "missing.title": "¿Qué más me falta?",
    "missing.translationTitle": "1. La elección de traducción (y su compromiso honesto)",
    "missing.verseCountTitle": "2. Por qué difieren los conteos de versículos (16 versículos)",
    "missing.lettersTitle": "3. Leer las cartas de atrás hacia adelante es normal",
    "missing.placesTitle": "4. Lugares y viajes que vale la pena imaginar",
    "missing.resourcesTitle": "5. Recursos gratuitos para seguir (reales, sin muro de pago para lo básico)",
    "missing.habitsTitle": "6. Hábitos que ayudan a recordar (la parte que la mayoría salta)",
    "missing.dataTitle": "7. Tus datos (copia de seguridad y restauración)",
    "missing.display": "Pantalla",
    "missing.hideArt": "Ocultar ilustraciones decorativas",
    "missing.exportBackup": "Exportar copia de seguridad (JSON)",
    "missing.exportJournal": "Exportar diario de estudio",
    "missing.tomorrowIcs": "Versículo de mañana (.ics)",
    "missing.progressCsv": "Progreso en CSV",
    "missing.ankiDeck": "Mazo Anki",
    "missing.exportDeck": "Exportar archivo de mazo",
    "missing.verseCard": "Imagen de tarjeta de versículo (usa la cita siguiente)",
    "missing.progressCard": "Imagen de tarjeta de progreso",
    "missing.tourAgain": "Repetir el recorrido",
    "missing.kidsChecklist": "Lista para niños (imprimible)",
    "missing.languageToggle": "Idioma: English / Español",
    "missing.rtlLayout": "Diseño de derecha a izquierda",
    "missing.visiting": "Visitar a alguien",
    "missing.sources": "Fuentes y citas",
    "missing.whatsNew": "Novedades",
    "missing.liteMode": "Modo lite (menos datos)",
    "missing.switchScanning": "Escaneo por interruptor",
    "missing.studyPacket": "Paquete de estudio (imprimible)",
    "missing.readerAgeGroup": "Perfil de edad del lector",
    "missing.readerAge": "Edad del lector (ajuste de comodidad, no control parental):",
    "missing.age69": "Edades 6-9",
    "missing.age1012": "Edades 10-12",
    "missing.age1317": "Edades 13-17",
    "missing.ageOff": "Edad: desactivada",
    "missing.importReferences": "Importar referencias",
    "missing.privacyNotices": "Privacidad y avisos",
    "missing.certificates": "Certificados",
    "missing.resetBook": "Restablecer un libro",
    "missing.pipReader": "Lector flotante (imagen en imagen)",
    "missing.importDeck": "Importar archivo de mazo",
    "missing.importBackup": "Importar copia de seguridad",
    "missing.mergeProgress": "Combinar con el progreso actual (conservar ambos)",
    "missing.confirmImport": "Confirmar importación",
    "missing.undoImport": "Deshacer última importación",
    "missing.copyCitationTitle": "Copiar cita de un pasaje",
    "missing.book": "Libro",
    "missing.chapter": "Capítulo",
    "missing.verses": "Versículos",
    "missing.citationBook": "Libro de la cita",
    "missing.citationChapter": "Capítulo de la cita",
    "missing.citationFirstVerse": "Primer versículo de la cita",
    "missing.citationLastVerse": "Último versículo de la cita",
    "missing.includeNotes": "Incluir notas",
    "missing.includeContext": "Incluir contexto",
    "missing.includeSources": "Incluir fuentes",
    "missing.copyCitation": "Copiar cita",
    "missing.downloadCitation": "Descargar cita (.txt)",
    "missing.citationPreview": "Vista previa de la cita",
    "notices.title": "Avisos",
    "notices.close": "Cerrar",
    "notices.intro": "Datos sencillos sobre cómo este lector trata tu lectura y tu dispositivo. Nada aquí es una promesa legal; cuando algo se decide en otro lugar, se indica.",
    "notices.privacyTitle": "Privacidad",
    "notices.privacyLead": "<b>Sin cuentas, sin analíticas, todo local.</b> Este lector no envía datos a ningún sitio: nada de lo que lees, destacas, marcas o escribes sale de este dispositivo. Una vez cargado, funciona por completo sin conexión y no hace solicitudes a servicios externos.",
    "notices.privacyBackup": "La única copia de tus notas y oraciones está en este dispositivo, salvo que exportes una copia tú mismo. Trata una copia descargada como un diario: puede contener tus oraciones, notas y datos de estudio.",
    "notices.privacyLinks": "Los enlaces opcionales a editoriales (solo si los activas) son navegación simple al sitio de la editorial, bajo sus propias condiciones. Ningún texto de editorial se descarga dentro de esta app.",
    "notices.dataTitle": "Tus datos",
    "notices.dataIntro": "Todo lo guardado vive en el almacenamiento local de este navegador, bajo claves que empiezan con <code>nt-atlas</code>. Las claves conocidas son:",
    "notices.dataPanel": "Para ver lo guardado ahora, con tamaños y conteos (nunca las palabras guardadas), abre la pestaña <b>¿Qué me falta?</b>: su panel de privacidad enumera cada clave en vivo. Su paquete de diagnóstico contiene solo conteos, tamaños, versión y datos del navegador.",
    "notices.dataErase": "<b>Borrar:</b> el botón <b>Borrar todo lo guardado por NT Atlas</b> de ese panel pide un segundo toque para confirmar, elimina las claves <code>nt-atlas</code> aquí y recarga la página para que nada en memoria las restaure. No puede borrar copias ya descargadas ni datos de otros sitios.",
    "notices.textTitle": "Texto y licencias",
    "notices.textBsb": "<b>Texto del lector — Berean Standard Bible (BSB).</b> El texto del Nuevo Testamento incluido es la BSB [BSB-2020 en Fuentes]. Su registro de fuente lo describe como libre para copiar y compartir tal como viene incluido; para un uso más amplio, consulta las condiciones de la editorial BSB.",
    "notices.textKjv": "<b>Versículos piloto de Comparar — King James Version (KJV).</b> Algunos versículos clave del piloto de Comparar usan texto KJV de dominio público [KJV-1611]. El texto completo KJV no viene incluido y no es el texto del lector.",
    "notices.textNotes": "<b>Notas y datos de estudio.</b> Las notas, resúmenes y datos de estudio son redacción breve y original [NTA-2026], informada por los comentarios citados por libro: se les acredita, no se les copia. Los términos griegos usan los números G de Strong solo como claves de referencia [STR-1890].",
    "notices.textLinks": "<b>Enlaces a editoriales.</b> Los enlaces a sitios de editoriales (solo cuando los activas) son solo navegación externa; ningún texto ESV, NRSVue ni de otra editorial viene incluido en esta app.",
    "notices.textSources": "Los registros completos de fuentes, con identificadores de cita estables, están en <b>Fuentes y bibliografía</b>, abierto desde la tarjeta de datos del lector.",
    "notices.accessTitle": "Accesibilidad",
    "notices.accessIntro": "Formas de facilitar la lectura que ofrece este lector:",
    "notices.accessTextSize": "Tamaño de texto ajustable, tres fuentes de lectura y temas como sepia, alto contraste y automático (seguir el sistema).",
    "notices.accessFocus": "Modo de enfoque (solo texto) y una regla de lectura que atenúa todos los versículos excepto el actual.",
    "notices.accessListen": "Escuchar: lectura en voz alta con la voz de tu dispositivo, para oír un capítulo sin usar las manos.",
    "notices.accessKeys": "Atajos de teclado para navegar por pestañas y versículos.",
    "notices.accessArt": "Ocultar el arte decorativo; también empieza oculto cuando tu dispositivo pide movimiento reducido, hasta que elijas lo contrario.",
    "notices.accessLite": "Modo lite para conexiones lentas o limitadas, escaneo por interruptor, diseño de derecha a izquierda y un selector de idioma English / Español.",
    "notices.contactTitle": "Contacto y comentarios",
    "notices.contactRoute": "Este lector no publica una dirección de contacto propia, por lo que no se imprime ninguna aquí. Para enviar comentarios, plantear una objeción de licencia o informar de un posible fallo de seguridad, usa la vía de contacto de <b>la página del proyecto donde encontraste este lector</b>.",
    "notices.contactSafe": "Por favor, no incluyas el texto de tus notas u oraciones en un informe. El paquete de diagnóstico de la pestaña <b>¿Qué me falta?</b> (solo conteos y tamaños) es seguro adjuntar. Aquí no se promete tiempo de acuse ni de resolución, porque ninguno se declara aquí.",
    "notices.key.v2": "almacén principal: tarjetas, favoritos, progreso de lectura, planes, oraciones, notas, preferencias de pantalla",
    "notices.key.v1": "almacén principal anterior, conservado solo para la migración",
    "notices.key.bookmarks-v1": "versículos marcados",
    "notices.key.highlights-v1": "color de destacado por versículo",
    "notices.key.prayers-v1": "copia de tus oraciones en el rastreador de oraciones",
    "notices.key.mnemonics": "tus trucos de memoria para los versículos",
    "notices.key.leech": "marcas de tarjetas difíciles por versículo",
    "notices.key.cloze": "tus frases de tipo cloze elegidas por versículo",
    "notices.key.mem-prefs": "preferencia del modo de memorización",
    "notices.key.preimport": "instantánea temporal retenida mientras se aplica una importación",
    "notices.key.care-checks": "marcas de la lista de cuidado y visitas",
    "notices.key.changelog-seen": "qué entrada de Novedades viste por última vez",
    "notices.key.kids-checks": "marcas de la lista imprimible para niños",
    "notices.key.lastbackup": "día en que exportaste tu última copia de seguridad",
    "notices.key.lastvisit": "día en que abriste el lector por última vez",
    "notices.key.lite-hinted": "si se mostró la sugerencia del modo lite",
    "notices.key.welcomed": "si se mostró la nota de bienvenida",
    "notices.key.lite-battery-hinted": "si se mostró la sugerencia de modo lite por batería baja",
    "notices.key.backup-snooze": "día hasta el próximo recordatorio de copia de seguridad",
    "notices.key.examen-seen": "si se mostró la introducción del examen"
  }
};

function i18nUi() {
  NTApp.S = NTApp.S || {};
  if (!NTApp.S.ui || typeof NTApp.S.ui !== "object") NTApp.S.ui = {};
  return NTApp.S.ui;
}
function validLang(code) {
  return typeof code === "string" && LANG_RE.test(code);
}
function currentLang() {
  var ui = NTApp.S && NTApp.S.ui;
  var code = ui && validLang(ui.lang) ? ui.lang : "en";
  return code;
}
function hasEn(key) {
  return Object.prototype.hasOwnProperty.call(NTApp.STRINGS.en, key);
}
function lookupLang(lang, key) {
  var dict = NTApp.STRINGS[lang];
  if (dict && Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
  var base = String(lang).split("-")[0];
  if (base !== lang) {
    dict = NTApp.STRINGS[base];
    if (dict && Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
  }
  return undefined;
}
function t(key) {
  if (typeof key !== "string" || !key) return key;
  var v = lookupLang(currentLang(), key);
  if (v !== undefined) return v;
  v = lookupLang("en", key);
  return v !== undefined ? v : key;
}
function isRtlLang(code) {
  var c = typeof code === "string" && code ? code : currentLang();
  var base = c.toLowerCase().split("-")[0];
  return NTApp.RTL_LANGS.indexOf(base) >= 0;
}
function docEl() {
  return (typeof document !== "undefined" && document.documentElement) || null;
}
function setRootAttr(root, name, val) {
  try { if (root.setAttribute) root.setAttribute(name, val); } catch (e) { /* mock/odd DOM */ }
  try { root[name] = val; } catch (e) { /* read-only mock */ }
}
function applyDir() {
  var root = docEl();
  if (!root) return "ltr";
  var ui = NTApp.S && NTApp.S.ui && typeof NTApp.S.ui === "object" ? NTApp.S.ui : {};
  var lang = validLang(ui.lang) ? ui.lang : "en";
  var dir = ui.rtl || (ui.rtl === undefined && isRtlLang(lang)) ? "rtl" : "ltr";
  setRootAttr(root, "dir", dir);
  setRootAttr(root, "lang", lang);
  return dir;
}
function elId(el) {
  if (!el) return "";
  if (el.id) return el.id;
  return el.getAttribute ? el.getAttribute("id") || "" : "";
}
function elAttr(el, name) {
  if (el.getAttribute) return el.getAttribute(name);
  var ds = name === "data-view" ? "view" : name === "data-i18n-aria" ? "i18nAria" : "i18n";
  return el.dataset ? el.dataset[ds] : null;
}
function labelTarget(el) {
  /* Post-decorateTabs tabs are icon + <span>label</span> + badge: write
     only the first span so the icon and memorize badge survive. */
  if (el.getAttribute && el.getAttribute("data-view") && el.querySelector) {
    var span = el.querySelector("span");
    if (span) return span;
  }
  return el;
}
function applyKnownKey(el, key) {
  if (!el || typeof key !== "string" || !hasEn(key)) return false;
  if (elId(el) === "speakBtn" || elId(el) === "listenBarBtn" || elId(el) === "themeBtn") return false;
  labelTarget(el).textContent = t(key);
  return true;
}
function applyAriaKey(el, key) {
  if (!el || typeof key !== "string" || !hasEn(key)) return false;
  if (elId(el) === "speakBtn" || elId(el) === "listenBarBtn" || elId(el) === "themeBtn") return false;
  try {
    if (el.setAttribute) el.setAttribute("aria-label", t(key));
    else el["aria-label"] = t(key);
  } catch (e) { return false; }
  return true;
}
function applyChromeI18n() {
  if (typeof document === "undefined" || !document.querySelectorAll) return 0;
  var n = 0;
  Array.prototype.forEach.call(document.querySelectorAll("#tabs [data-view]"), function (b) {
    if (applyKnownKey(b, "view." + (elAttr(b, "data-view") || ""))) n++;
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-i18n]"), function (el) {
    if (elAttr(el, "data-view")) return;
    if (applyKnownKey(el, elAttr(el, "data-i18n"))) n++;
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-i18n-aria]"), function (el) {
    if (applyAriaKey(el, elAttr(el, "data-i18n-aria"))) n++;
  });
  return n;
}
function applyChromeStrings() { return applyChromeI18n(); }
function setLang(code) {
  if (!validLang(code)) return false;
  i18nUi().lang = code;
  if (NTApp.persist) NTApp.persist();
  applyDir();
  applyChromeI18n();
  try { if (typeof NTApp.onLangChange === "function") NTApp.onLangChange(code); } catch (e) { /* sheet re-render must not break setLang */ }
  return true;
}
function initI18n() {
  applyDir();
  applyChromeI18n();
}
function i18nToggleTarget(target) {
  return target && target.closest ? target.closest("[data-lang-toggle], [data-rtl-toggle]") : null;
}
function i18nToggleLang() {
  var next = NTApp.S.ui.lang === "es" ? "en" : "es";
  if (NTApp.setLang) NTApp.setLang(next);
  if (NTApp.toast) NTApp.toast(next === "es" ? "Language: Español (chrome labels)" : "Language: English");
}
function i18nToggleRtl() {
  NTApp.S.ui.rtl = !NTApp.S.ui.rtl;
  if (NTApp.persist) NTApp.persist();
  if (NTApp.applyDir) NTApp.applyDir();
  if (NTApp.toast) NTApp.toast(NTApp.S.ui.rtl ? "Right-to-left layout on" : "Left-to-right layout on");
}
function onI18nToggle(e) {
  var t = i18nToggleTarget(e.target);
  if (!t || !NTApp.S) return;
  NTApp.S.ui = NTApp.S.ui || {};
  if (t.hasAttribute("data-lang-toggle")) i18nToggleLang();
  else i18nToggleRtl();
}
function wireI18nBoot() {
  if (typeof document !== "undefined") {
    if (document.body) initI18n();
    else if (document.addEventListener) document.addEventListener("DOMContentLoaded", initI18n);
  }
}
function wireI18nToggles() {
  if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("click", onI18nToggle);
}

NTApp.t = t;
NTApp.getLang = currentLang;
NTApp.setLang = setLang;
NTApp.isRtlLang = isRtlLang;
NTApp.applyDir = applyDir;
NTApp.applyChromeStrings = applyChromeStrings;
NTApp.applyChromeI18n = applyChromeI18n;

wireI18nBoot();
/* Missing-view toggles (parent wiring): language cycles en/es; RTL flips dir. */
wireI18nToggles();
