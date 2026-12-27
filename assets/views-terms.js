"use strict";
/* US-013 tappable terms: one popover pattern for glossary words, doctrine titles,
   Greek terms (NTApp.GREEK in meta.js), and character names (NTApp.CHARACTERS).
   Data sources are read live from NTApp.GLOSSARY_TERMS / DOCTRINES / GREEK /
   CHARACTERS, so no generated index file is needed. There is no NTApp.refSentence
   in util.js/state.js; scripture lines reuse NTApp.refChip (falling back to
   NTApp.refText / plain escaped text) when refs are shown. */
window.NTApp = window.NTApp || {};

/* Greek terms named in EPIC US-013/US-014 that are not in NTApp.GREEK yet. */
var TERM_EXTRA_GREEK = [
  ["503", "anōthen", "again; from above (John 3:3)"],
  ["3874", "paraklētos", "advocate, comforter, helper (John 14-16)"]
];
/* Example refs per Strong's number, shown as text/chips in the popover. */
var TERM_GREEK_REFS = {
  "503": ["John 3:3"], "3874": ["John 14:16", "John 16:7"], "4102": ["Hebrews 11:1"],
  "4100": ["John 3:16"], "26": ["1 Corinthians 13:4-7"], "4151": ["Romans 8:9-11"],
  "4561": ["Romans 8:5-8"], "3056": ["John 1:1"], "5485": ["Ephesians 2:8"],
  "3341": ["Acts 3:19"], "266": ["Romans 3:23"], "1343": ["Romans 3:21-22"],
  "2098": ["Romans 1:16"], "2222": ["John 3:16"], "1577": ["Matthew 16:18"],
  "4991": ["Romans 3:24"], "1391": ["John 12:28"], "40": ["1 Peter 1:15-16"]
};
var TERM_CHAR_REFS = { "melchizedek": ["Hebrews 7"], "abraham": ["Romans 4"] };
var TERM_KIND_LABEL = { glossary: "Key word", doctrine: "Doctrine", greek: "Greek word", character: "Person", unknown: "Word" };

function termEsc(s) {
  if (NTApp.esc) return NTApp.esc(s);
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
/* Lowercase, strip accents/punctuation: "anōthen" -> "anothen", "Holy Spirit" -> "holy spirit". */
function termFold(s) {
  var t = String(s || "").toLowerCase();
  if (t.normalize) t = t.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return t.replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}
function termAdd(idx, word, entry) {
  var key = termFold(word);
  if (key && !idx[key]) idx[key] = entry;
}
function termIndexSig() {
  return [(NTApp.GLOSSARY_TERMS || []).length, (NTApp.DOCTRINES || []).length,
    (NTApp.GREEK || []).length, (NTApp.CHARACTERS || []).length].join("/");
}
function buildTermIndex() {
  var idx = {}, i, e;
  (NTApp.GLOSSARY_TERMS || []).forEach(function (g) {
    e = { key: "glossary:" + g.slug, label: g.term, kind: "glossary" };
    termAdd(idx, g.slug, e); termAdd(idx, g.term, e);
  });
  (NTApp.GREEK || []).concat(TERM_EXTRA_GREEK).forEach(function (row) {
    e = { key: "greek:" + row[0], label: row[1], kind: "greek" };
    termAdd(idx, row[1], e);
    termAdd(idx, String(row[2]).split(",")[0], e);
  });
  (NTApp.CHARACTERS || []).forEach(function (c, n) {
    e = { key: "character:" + n, label: c.n, kind: "character" };
    termAdd(idx, c.n, e);
    termAdd(idx, String(c.n).split("(")[0], e);
  });
  (NTApp.DOCTRINES || []).forEach(function (d, n) {
    e = { key: "doctrine:" + n, label: d.t, kind: "doctrine" };
    termAdd(idx, d.t, e);
  });
  return idx;
}
NTApp.termIndex = function () {
  var sig = termIndexSig();
  if (!NTApp._termIndex || NTApp._termIndexSig !== sig) {
    NTApp._termIndex = buildTermIndex();
    NTApp._termIndexSig = sig;
  }
  return NTApp._termIndex;
};
function termRefLine(refs) {
  if (!refs.length) return "";
  var parts = refs.map(function (r) {
    return NTApp.refChip ? NTApp.refChip(r) : termEsc(r);
  });
  return "<p class='term-pop-refs'><b>Start:</b> " + parts.join(" ") + "</p>";
}
function termFirstRef(text) {
  var first = String(text || "").split(";")[0].trim();
  return first ? [first] : [];
}
function greekForGloss(g) {
  var row = findCard((NTApp.GREEK || []).concat(TERM_EXTRA_GREEK), function (x) {
    var head = termFold(String(x[2]).split(",")[0]);
    return head === termFold(g.term) || head === termFold(g.slug);
  });
  return row ? "greek:" + row[0] : null;
}
function glossaryCard(g) {
  var refs = [];
  (NTApp.DOCTRINES || []).forEach(function (d) {
    if (!refs.length && termFold(d.t + " " + d.w + " " + d.c).split(" ").indexOf(termFold(g.slug)) >= 0) {
      refs = termFirstRef(d.p);
    }
  });
  return { label: g.term, kind: "glossary", def: g.def, noteLabel: "Watch out:", note: g.confusion,
    refs: refs, linkKey: "glossary:" + g.slug, linkLabel: "Open glossary entry in Doctrines", greekKey: greekForGloss(g) };
}
function doctrineCard(d, n) {
  var refs = String(d.p || "").split(";").map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 2);
  return { label: d.t, kind: "doctrine", def: d.w, noteLabel: "Watch out:", note: d.c, refs: refs };
}
function greekOccRefs(strongs) {
  var t = findCard(NTApp.GREEK_TERMS_25, function (x) { return String(x.s) === String(strongs); });
  return t ? (t.occ || []) : [];
}
function greekCard(row) {
  var refs = (TERM_GREEK_REFS[String(row[0])] || []).concat(greekOccRefs(row[0]));
  refs = refs.filter(function (r, i, a) { return a.indexOf(r) === i; });
  return { label: row[1], kind: "greek", def: row[2], strongs: "G" + row[0], refs: refs };
}
function characterCard(c, n) {
  return { label: c.n, kind: "character", def: c.w, noteLabel: "Key:", note: c.k,
    refs: TERM_CHAR_REFS[termFold(c.n)] || [], linkKey: "character:" + n, linkLabel: "Open in Characters" };
}
/* Accepts "glossary:faith" / "greek:4102" / "doctrine:3" / "character:12", a bare
   word ("anothen", "Melchizedek"), or a {key,label} entry from termIndex(). */
function findCard(list, pred) { var hit = null; (list || []).forEach(function (x) { if (!hit && pred(x)) hit = x; }); return hit; }
function resolveKindCard(kind, rest) {
  if (kind === "glossary") { var g = findCard(NTApp.GLOSSARY_TERMS, function (x) { return x.slug === rest; }); if (g) return glossaryCard(g); }
  else if (kind === "doctrine") { var docs = NTApp.DOCTRINES || []; if (docs[+rest]) return doctrineCard(docs[+rest], +rest); }
  else if (kind === "greek") { var r = findCard((NTApp.GREEK || []).concat(TERM_EXTRA_GREEK), function (x) { return String(x[0]) === rest; }); if (r) return greekCard(r); }
  else if (kind === "character") { var chars = NTApp.CHARACTERS || []; if (chars[+rest]) return characterCard(chars[+rest], +rest); }
  return null;
}
function resolveTermCard(termKey) {
  var raw = (termKey && typeof termKey === "object") ? termKey.key : termKey;
  var s = String(raw || "");
  var hit = NTApp.termIndex()[termFold(s)];
  var key = s.indexOf(":") >= 0 ? s : (hit ? hit.key : s);
  var parts = key.split(":");
  return resolveKindCard(parts[0], parts.slice(1).join(":")) || { label: s, kind: "unknown", def: "No entry for this word yet.", refs: [] };
}
NTApp.termPopoverHtml = function (termKey) {
  var c = resolveTermCard(termKey);
  var h = "<div class='term-pop-card'><p class='term-pop-kind'>" + termEsc(TERM_KIND_LABEL[c.kind] || "Word") +
    (c.strongs ? " &middot; Strong's " + termEsc(c.strongs) : "") + "</p>" +
    "<h4 class='term-pop-title' id='termPopTitle'>" + termEsc(c.label) + "</h4>" +
    "<p>" + termEsc(c.def) + "</p>";
  if (c.note) h += "<p class='muted'><b>" + termEsc(c.noteLabel) + "</b> " + termEsc(c.note) + "</p>";
  h += termRefLine(c.refs || []);
  if (NTApp.lexiconForTerm && NTApp.lexiconHtml) { var lk = NTApp.lexiconForTerm(c.label); if (lk) h += NTApp.lexiconHtml(lk); }
  h += "<p class='term-pop-actions'><button type='button' class='btn' data-term-speak='" +
    termEsc(c.label) + "'>Hear pronunciation</button>";
  if (c.linkKey) {
    h += " <button type='button' class='btn' data-term-open='" + termEsc(c.linkKey) + "'>" + termEsc(c.linkLabel) + "</button>";
  }
  if (c.greekKey) {
    h += " <button type='button' class='btn' data-term='" + termEsc(c.greekKey) + "'>Greek word behind this</button>";
  }
  return h + "</p></div>";
};
var TERM_BTN_STYLE = "font:inherit;color:inherit;background:none;border:none;border-bottom:1px dotted currentColor;padding:4px 6px;cursor:pointer";
var termSeenKey = "", termSeen = {};
NTApp.resetTermSeen = function () { termSeenKey = ""; termSeen = {}; };
function termButtonHtml(text, key) {
  return "<button type='button' class='term' data-term='" + termEsc(key) + "' aria-haspopup='dialog' style='" +
    TERM_BTN_STYLE + "'>" + termEsc(text) + "</button>";
}
/* Escaped verse text with indexed words wrapped as <button data-term>. Two-word
   names ("Holy Spirit") win over single words. Parent uses this in verseSpan. */
function termTokens(src) {
  var toks = [], m;
  var re = /[A-Za-zÀ-ÖØ-öø-ÿĀ-ſ][A-Za-zÀ-ÖØ-öø-ÿĀ-ſ'’-]*’?/g;
  while ((m = re.exec(src)) !== null) toks.push({ w: m[0], s: m.index, e: m.index + m[0].length });
  return toks;
}
function termMatchAt(idx, src, toks, i) {
  var tok = toks[i], entry = null, end = tok.e, next = i;
  if (i + 1 < toks.length && src.slice(tok.e, toks[i + 1].s) === " ") {
    entry = idx[termFold(tok.w + " " + toks[i + 1].w)] || null;
    if (entry) { end = toks[i + 1].e; next = i + 1; }
  }
  if (!entry && termFold(tok.w).length >= 3) entry = idx[termFold(tok.w)] || null;
  return { entry: entry, end: end, next: next };
}
NTApp.termWrapHtml = function (text) {
  var idx = NTApp.termIndex(), src = String(text || ""), out = "", last = 0;
  var chKey = NTApp.state ? NTApp.state.book + "|" + NTApp.state.ch : "";
  if (chKey !== termSeenKey) { termSeenKey = chKey; termSeen = {}; }
  var toks = termTokens(src);
  for (var i = 0; i < toks.length; i++) {
    var mt = termMatchAt(idx, src, toks, i);
    if (!mt.entry || termSeen[mt.entry.key]) continue;
    termSeen[mt.entry.key] = true;
    out += termEsc(src.slice(last, toks[i].s)) + termButtonHtml(src.slice(toks[i].s, mt.end), mt.entry.key);
    last = mt.end; i = mt.next;
  }
  return out + termEsc(src.slice(last));
};
var termPanel = null, termTrigger = null, termKeydown = null, termOutside = null, termWiredRoots = [];
function termClosest(el, sel) {
  var n = el;
  while (n && n.nodeType === 1) {
    if (n.closest && n.closest(sel) === n) return n;
    if (n.matches && n.matches(sel)) return n;
    n = n.parentElement;
  }
  return null;
}
function ensureTermPanel(host) {
  if (termPanel && termPanel.parentElement) return termPanel;
  var panel = document.createElement("div");
  panel.id = "termPopover";
  panel.className = "term-popover";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "false");
  panel.setAttribute("aria-labelledby", "termPopTitle");
  panel.setAttribute("style", "position:fixed;right:12px;bottom:12px;left:auto;top:auto;width:min(340px,calc(100vw - 24px));max-height:60vh;overflow:auto;z-index:9999;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:12px 14px;box-shadow:0 8px 30px rgba(0,0,0,.35)");
  panel.hidden = true;
  document.body.appendChild(panel);
  termPanel = panel;
  return panel;
}
function closeTermPopover(returnFocus) {
  if (!termPanel) return;
  termPanel.hidden = true;
  termPanel.innerHTML = "";
  if (termKeydown && document.removeEventListener) document.removeEventListener("keydown", termKeydown, true);
  termKeydown = null;
  if (termOutside && document.removeEventListener) document.removeEventListener("click", termOutside, true);
  termOutside = null;
  if (returnFocus && termTrigger && termTrigger.focus && document.contains(termTrigger)) termTrigger.focus();
  termTrigger = null;
}
NTApp.closeTermPopover = function () { closeTermPopover(true); };
function termDocClick(e) {
  var t = e.target || {};
  if (handleTermAction(termAction(t), e)) return;
  if (termChipJump(e, t)) return;
  var trig = termClosest(t, "[data-term]");
  if (trig) { e.preventDefault(); e.stopPropagation(); openTermPopover(trig, document.body); return; }
  if (termPanel && !termPanel.contains(t)) closeTermPopover(false);
}
function openTermPopover(trigger, host) {
  var panel = ensureTermPanel(host);
  termTrigger = trigger;
  panel.innerHTML = "<button type='button' class='btn term-pop-close' data-term-close aria-label='Close word help' style='float:right'>Close</button>" +
    NTApp.termPopoverHtml(trigger.getAttribute("data-term"));
  panel.hidden = false;
  if (!termKeydown) {
    termKeydown = function (e) { if (e.key === "Escape") { e.preventDefault(); closeTermPopover(true); } };
    document.addEventListener("keydown", termKeydown, true);
  }
  if (!termOutside) {
    termOutside = termDocClick;
    document.addEventListener("click", termOutside, true);
  }
  var btn = panel.querySelector("[data-term-close]");
  if (btn && btn.focus) btn.focus();
}
function speakTerm(word) {
  try {
    if (!window.speechSynthesis || !word) return;
    if (typeof NTApp.stopSpeech === "function") NTApp.stopSpeech(); else window.speechSynthesis.cancel();
    var u = new window.SpeechSynthesisUtterance(word);
    window.speechSynthesis.speak(u);
  } catch (e) { /* device voice unavailable: popover stays readable */ }
}
function openTermLink(spec) {
  var parts = String(spec).split(":"), kind = parts[0], rest = parts.slice(1).join(":");
  closeTermPopover(false);
  try {
    if (kind === "glossary" && NTApp.switchView) {
      window.location.hash = "glossary-" + rest;
      NTApp.switchView("doctrines");
      window.setTimeout(function () {
        var t = document.getElementById("glossary-" + rest);
        if (!t) return;
        t.open = true;
        t.scrollIntoView({ block: "start" });
        var s = t.querySelector("summary");
        if (s && s.focus) s.focus();
      }, 80);
    } else if (kind === "character" && NTApp.switchView) {
      var c = resolveTermCard(spec);
      if (NTApp.state) { NTApp.state.charQ = c.label; NTApp.state.charTags = []; }
      NTApp.switchView("characters");
    }
  } catch (e) { /* navigation target gone: popover already closed */ }
}
/* Delegated, capture-phase: a [data-term] tap inside a verse opens the popover and
   stops propagation, so the reader's verse-star toggle never fires for term taps.
   Call once with the read view root (e.g. NTApp.wireTermTap(el) in wireReadExtras). */
function termAction(t) {
  var specs = [["[data-term-speak]", "speak"], ["[data-term-close]", "close"], ["[data-term-open]", "link"]];
  for (var i = 0; i < specs.length; i++) { var n = termClosest(t, specs[i][0]); if (n) return { type: specs[i][1], el: n }; }
  return null;
}
function handleTermAction(a, e) {
  if (!a) return false;
  e.preventDefault(); e.stopPropagation();
  if (a.type === "speak") speakTerm(a.el.getAttribute("data-term-speak"));
  else if (a.type === "close") closeTermPopover(true);
  else openTermLink(a.el.getAttribute("data-term-open"));
  return true;
}
function termChipJump(e, t) {
  var panel = termPanel;
  var chip = termClosest(t, "[data-open]");
  if (!chip || !panel || !panel.contains(chip)) return false;
  e.preventDefault(); e.stopPropagation();
  closeTermPopover(false);
  if (NTApp.openBook) { var p = chip.getAttribute("data-open").split("|"); NTApp.openBook(p[0], +p[1], p[2] ? +p[2] : undefined); var fv = p[2] ? document.querySelector("#view-read .v[data-v='" + p[2] + "']") : document.querySelector("#view-read .v"); if (fv) fv.focus(); }
  return true;
}
function handleTermClick(e, el) {
  var t = e.target || {};
  if (handleTermAction(termAction(t), e)) return;
  if (termChipJump(e, t)) return;
  var panel = termPanel;
  var trig = termClosest(t, "[data-term]");
  if (trig) { e.preventDefault(); e.stopPropagation(); openTermPopover(trig, el); return; }
  if (panel && !panel.hidden && !panel.contains(t)) closeTermPopover(false);
}
NTApp.wireTermTap = function (el) {
  if (!el || typeof document === "undefined" || !el.addEventListener) return false;
  if (termWiredRoots.indexOf(el) >= 0) return true;
  termWiredRoots.push(el);
  el.addEventListener("click", function (e) { handleTermClick(e, el); }, true);
  return true;
};
