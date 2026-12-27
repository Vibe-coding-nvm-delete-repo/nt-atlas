"use strict";
/* Tomorrow's verse as a downloadable .ics + deterministic local
   verse-of-the-day (US-131). No network, no server: everything is
   computed from the local date and the bundled verse pool.
   API: NTApp.verseOfTheDay(date?) -> ref string | null
        NTApp.buildIcs(date?, ref?) -> ICS text (CRLF)
        NTApp.downloadTomorrowIcs() -> boolean
   date may be a Date, a ms timestamp, or a "YYYY-MM-DD" string;
   omitted means today for verseOfTheDay and tomorrow for buildIcs.
   ref may be a ref string ("John 3:16") or { book, ch, v? }.
   Algorithm: FNV-1a 32-bit hash of the local day string
   "YYYY-MM-DD"; index = hash % pool.length, pool = NTApp.KEY_VERSES.
   Same local day always yields the same verse; it changes at local
   midnight. The ICS event URL uses only the current page origin
   (location.origin + pathname + "#BOOK.ch[.v]"); when no usable
   http(s) origin exists (file://, headless) it falls back to the
   bare "#BOOK.ch[.v]" hash. No external URL is ever invented. */
window.NTApp = window.NTApp || {};
function cePad2(n) { return n < 10 ? "0" + n : String(n); }
function cePad4(n) { return ("000" + n).slice(-4); }
function cePartsOf(d) { return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }; }
function ceValidParts(p) {
  if (!p || !Number.isInteger(p.y) || !Number.isInteger(p.m) || !Number.isInteger(p.d)) return null;
  var t = new Date(p.y, p.m - 1, p.d);
  return (t.getFullYear() === p.y && t.getMonth() === p.m - 1 && t.getDate() === p.d) ? p : null;
}
function ceIsoParts(input) {
  if (typeof input !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(input)) return null;
  return ceValidParts({ y: +input.slice(0, 4), m: +input.slice(5, 7), d: +input.slice(8, 10) });
}
function ceCoerceDate(input) {
  if (input instanceof Date) return input;
  if (typeof input === "number" && isFinite(input)) return new Date(input);
  if (typeof input === "string" && input) return new Date(input);
  if (input === undefined || input === null) return new Date();
  return null;
}
function ceDayParts(input) {
  var p = ceIsoParts(input);
  if (p) return p;
  var dt = ceCoerceDate(input);
  if (!dt || isNaN(dt.getTime())) dt = new Date();
  return cePartsOf(dt);
}
function ceDayString(p) { return cePad4(p.y) + "-" + cePad2(p.m) + "-" + cePad2(p.d); }
function ceAddDays(p, n) { return cePartsOf(new Date(p.y, p.m - 1, p.d + n)); }
function ceHashDay(day) {
  var h = 2166136261;
  for (var i = 0; i < day.length; i++) {
    h ^= day.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
function cePool() {
  var pool = Array.isArray(NTApp.KEY_VERSES) ? NTApp.KEY_VERSES : [];
  return pool.filter(function (r) { return typeof r === "string" && r; });
}
NTApp.verseOfTheDay = function (date) {
  var pool = cePool();
  if (!pool.length) return null;
  return pool[ceHashDay(ceDayString(ceDayParts(date))) % pool.length];
};
function ceRefFromObject(ref) {
  if (typeof ref.book !== "string" || !Number.isInteger(ref.ch)) return null;
  return { book: ref.book, ch: ref.ch, v: Number.isInteger(ref.v) && ref.v >= 1 ? ref.v : null };
}
function ceRefFromParse(ref) {
  try {
    var p = NTApp.parseRef(ref);
    return p ? { book: p.book, ch: p.ch, v: p.v || null } : null;
  } catch (e) { return null; }
}
function ceRefFromResolve(ref) {
  try {
    var r = NTApp.resolveRef(ref);
    if (r && !r.ot && !r.ambiguous && r.book) return { book: r.book, ch: r.ch, v: r.v || null };
  } catch (e) { /* fall through */ }
  return null;
}
function ceParseRefArg(ref) {
  if (!ref) return null;
  if (typeof ref === "object") return ceRefFromObject(ref);
  if (typeof ref !== "string") return null;
  if (typeof NTApp.parseRef === "function") {
    var p = ceRefFromParse(ref);
    if (p) return p;
  }
  if (typeof NTApp.resolveRef === "function") return ceRefFromResolve(ref);
  return null;
}
function ceRefLabel(parsed, raw) {
  if (parsed && typeof NTApp.refText === "function" && parsed.v) {
    try { return NTApp.refText(parsed.book, parsed.ch, parsed.v); } catch (e) { /* fall through */ }
  }
  if (parsed) {
    var meta = typeof NTApp.bookById === "function" ? NTApp.bookById(parsed.book) : null;
    return (meta && meta.name ? meta.name : parsed.book) + " " + parsed.ch;
  }
  return typeof raw === "string" && raw ? raw : "";
}
function ceVerseText(parsed) {
  if (!parsed || !parsed.v || typeof NTApp.verseText !== "function") return "";
  try { return String(NTApp.verseText(parsed.book, parsed.ch, parsed.v) || ""); } catch (e) { return ""; }
}
function ceAppUrl(parsed) {
  if (!parsed) return "";
  var hash = "#" + parsed.book + "." + parsed.ch + (parsed.v ? "." + parsed.v : "");
  try {
    if (typeof location !== "undefined" && location && typeof location.origin === "string" &&
        /^https?:\/\//.test(location.origin) && typeof location.pathname === "string" && location.pathname) {
      return location.origin + location.pathname + hash;
    }
  } catch (e) { /* fall through to bare hash */ }
  return hash;
}
function ceIcsText(s) {
  return String(s === null || s === undefined ? "" : s)
    .replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}
function ceFold(line) {
  if (line.length <= 73) return line;
  var out = [], s = line;
  while (s.length > 73) { out.push(s.slice(0, 73)); s = " " + s.slice(73); }
  out.push(s);
  return out.join("\r\n");
}
function ceStampUTC(d) {
  return cePad4(d.getUTCFullYear()) + cePad2(d.getUTCMonth() + 1) + cePad2(d.getUTCDate()) +
    "T" + cePad2(d.getUTCHours()) + cePad2(d.getUTCMinutes()) + cePad2(d.getUTCSeconds()) + "Z";
}
function ceDateStamp(p) { return cePad4(p.y) + cePad2(p.m) + cePad2(p.d); }
NTApp.buildIcs = function (date, ref) {
  var eventDate = date, refArg = ref;
  if (refArg === undefined && typeof date === "string" && !/^\d{4}-\d{2}-\d{2}/.test(date) && ceParseRefArg(date)) {
    refArg = date; eventDate = undefined;
  }
  var start = eventDate === undefined || eventDate === null ? ceAddDays(ceDayParts(undefined), 1) : ceDayParts(eventDate);
  var parsed = ceParseRefArg(refArg);
  var rawRef = typeof refArg === "string" ? refArg : "";
  if (!parsed) {
    var todayRef = NTApp.verseOfTheDay(ceDayString(start));
    parsed = ceParseRefArg(todayRef);
    if (!parsed && todayRef) rawRef = todayRef;
  }
  var label = ceRefLabel(parsed, rawRef);
  var verse = ceVerseText(parsed);
  var url = ceAppUrl(parsed);
  var uid = "nt-atlas-verse-" + ceDateStamp(start) + "@nt-atlas";
  var desc = [label, verse, url].filter(Boolean).join("\n");
  var lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//NT Atlas//Verse of the Day//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    "UID:" + uid,
    "DTSTAMP:" + ceStampUTC(new Date()),
    "DTSTART;VALUE=DATE:" + ceDateStamp(start),
    "DTEND;VALUE=DATE:" + ceDateStamp(ceAddDays(start, 1)),
    "SUMMARY:" + ceIcsText("Verse of the day" + (label ? " — " + label : "")),
    "DESCRIPTION:" + ceIcsText(desc),
    "URL:" + url.replace(/[\r\n]+/g, ""),
    "END:VEVENT",
    "END:VCALENDAR"
  ];
  return lines.map(ceFold).join("\r\n") + "\r\n";
};
NTApp.downloadTomorrowIcs = function () {
  if (typeof document === "undefined" || typeof Blob === "undefined" || typeof URL === "undefined") return false;
  var text = NTApp.buildIcs();
  var blob = new Blob([text], { type: "text/calendar;charset=utf-8" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "nt-atlas-tomorrow.ics";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  var href = a.href;
  window.setTimeout(function () { URL.revokeObjectURL(href); }, 2000);
  if (typeof NTApp.toast === "function") NTApp.toast("Tomorrow's verse calendar file downloaded");
  return true;
};
