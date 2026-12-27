"use strict";
/* US-031: open the actual OT passage a NT verse quotes, beside the NT text.
   Curated short excerpts only (1-2 clauses): Greek from the Septuagint (LXX,
   public-domain text) and English from the King James Version (public domain),
   each labelled with source + licence in the panel. Coverage is the principal
   quotations listed in NTApp.OT_QUOTE_TEXTS (15 entries); the wider 49-row
   NTApp.OT_QUOTES index (ot-quotes.js) has no passage text yet — expanding
   OT_QUOTE_TEXTS is the follow-up, and unheld refs get a friendly panel.
   Triggers, in capture phase on document (installed once, see wireOtQuote):
     1. any [data-otquote="BOOKID|ch|v"] element, anywhere;
     2. a click on a quotes-tab row (tr[data-qidx]) outside its buttons,
        when that row's NT ref has passage text here.
   Parent hook for the Reader: emit NTApp.otQuoteButtonHtml(book, ch, v)
   next to the verse (e.g. appended in verseSpan), or call
   NTApp.openOtQuote(book, ch, v). Book may be an id ("MAT") or a name
   ("Matthew"). No CSS here: the panel carries inline styles like the
   term popover in views-terms.js. */
window.NTApp = window.NTApp || {};
/* key "BOOKID|ch|vStart" -> passage. Fields: nt/ot display refs, greek =
   short LXX excerpt, kjv = short KJV excerpt, note = one honest sentence
   (numbering shifts, composite sources, wordplay) where it matters. */
NTApp.OT_QUOTE_TEXTS = {
  "MAT|1|23": { nt: "Matthew 1:23", ot: "Isaiah 7:14",
    greek: "ἰδοὺ ἡ παρθένος ἐν γαστρὶ ἕξει καὶ τέξεται υἱόν, καὶ καλέσεις τὸ ὄνομα αὐτοῦ Ἐμμανουήλ.",
    kjv: "Behold, a virgin shall conceive, and bear a son, and shall call his name Immanuel.",
    note: "Matthew quotes the Septuagint wording; the Hebrew of Isaiah 7:14 reads “the young woman”." },
  "MAT|2|6": { nt: "Matthew 2:6", ot: "Micah 5:2",
    greek: "καὶ σύ, Βηθλεέμ, γῆ Ἰούδα, οὐδαμῶς ἐλαχίστη εἶ ἐν τοῖς ἡγεμόσιν Ἰούδα· ἐκ σοῦ γὰρ ἐξελεύσεται ἡγούμενος.",
    kjv: "But thou, Bethlehem Ephratah, though thou be little among the thousands of Judah, yet out of thee shall he come forth unto me that is to be ruler in Israel.",
    note: "Matthew adapts Micah (“not the least” for “little”) and adds “in the land of Judah”." },
  "MAT|2|15": { nt: "Matthew 2:15", ot: "Hosea 11:1",
    greek: "…ἐξ Αἰγύπτου ἐκάλεσα τὰ τέκνα αὐτοῦ.",
    kjv: "When Israel was a child, then I loved him, and called my son out of Egypt.",
    note: "In Hosea the “son” is Israel looking back; Matthew reads the pattern onto Jesus' return from Egypt." },
  "MAT|2|23": { nt: "Matthew 2:23", ot: "Isaiah 11:1 (cf. Nazirite wordplay)",
    greek: "ἐξελεύσεται ῥάβδος ἐκ τοῦ στελέχους Ἰεσσαί, καὶ ἄνθος ἐκ τῆς ῥίζης ἀναβήσεται.",
    kjv: "And there shall come forth a rod out of the stem of Jesse, and a Branch shall grow out of his roots.",
    note: "No single verse is quoted verbatim: “Nazarene” likely plays on the “branch” (Hebrew netser) of Isaiah 11:1 and/or Nazareth itself." },
  "MAT|4|4": { nt: "Matthew 4:4", ot: "Deuteronomy 8:3",
    greek: "οὐκ ἐπ' ἄρτῳ μόνῳ ζήσεται ὁ ἄνθρωπος, ἀλλ' ἐπὶ παντὶ ῥήματι τῷ ἐκπορευομένῳ διὰ στόματος θεοῦ ζήσεται ὁ ἄνθρωπος.",
    kjv: "…man doth not live by bread only, but by every word that proceedeth out of the mouth of the LORD doth man live.",
    note: "Jesus' first answer on temptation, word for word from Moses on the wilderness manna." },
  "MAT|4|6": { nt: "Matthew 4:6", ot: "Psalm 91:11-12",
    greek: "τοῖς ἀγγέλοις αὐτοῦ ἐντελεῖται περὶ σοῦ τοῦ διαφυλάξαι σε ἐν πάσαις ταῖς ὁδοῖς σου· ἐπὶ χειρῶν ἀροῦσίν σε.",
    kjv: "For he shall give his angels charge over thee, to keep thee in all thy ways. They shall bear thee up in their hands…",
    note: "Quoted by the tempter in Psalm 91 (Psalm 90 in the LXX); Jesus answers from Deuteronomy." },
  "MAT|4|7": { nt: "Matthew 4:7", ot: "Deuteronomy 6:16",
    greek: "οὐκ ἐκπειράσεις κύριον τὸν θεόν σου, ὃν τρόπον ἐκπειράσατε ἐν πειρασμῷ.",
    kjv: "Ye shall not tempt the LORD your God, as ye tempted him in Massah.",
    note: "Deuteronomy recalls Israel testing God at Massah; Jesus refuses the same test." },
  "MAT|4|10": { nt: "Matthew 4:10", ot: "Deuteronomy 6:13",
    greek: "τὸν κύριον τὸν θεόν σου φοβηθήσῃ καὶ αὐτῷ λατρεύσεις, καὶ πρὸς αὐτὸν προσκολληθήσῃ καὶ τῷ ὀνόματι αὐτοῦ ὀμῇ.",
    kjv: "Thou shalt fear the LORD thy God, and serve him, and shalt swear by his name.",
    note: "Matthew's wording (“You shall worship the Lord your God, and him only shall you serve”) follows the righteous-man form of this line." },
  "MAT|21|13": { nt: "Matthew 21:13", ot: "Isaiah 56:7 (with Jeremiah 7:11)",
    greek: "…ὁ γὰρ οἶκός μου οἶκος προσευχῆς κληθήσεται πᾶσι τοῖς ἔθνεσιν.",
    kjv: "…mine house shall be called an house of prayer for all people.",
    note: "“House of prayer for all nations” (Isaiah) sets up “den of robbers” (Jeremiah 7:11) in the same breath." },
  "MAT|21|16": { nt: "Matthew 21:16", ot: "Psalm 8:2",
    greek: "ἐκ στόματος νηπίων καὶ θηλαζόντων κατηρτίσω αἶνον ἕνεκεν τῶν ἐχθρῶν σου, τοῦ καταλῦσαι ἐχθρὸν καὶ ἐκδικητήν.",
    kjv: "Out of the mouth of babes and sucklings hast thou ordained strength because of thine enemies, that thou mightest still the enemy and the avenger.",
    note: "Psalm 8:2 in Hebrew/KJV numbering (Psalm 8:3 in the LXX); Jesus cites it of the children's Hosannas." },
  "MAT|26|31": { nt: "Matthew 26:31", ot: "Zechariah 13:7",
    greek: "…πατάξω τοὺς ποιμένας καὶ διασκορπισθήσονται τὰ πρόβατα τῆς ποίμνης.",
    kjv: "…Smite the shepherd, and the sheep shall be scattered.",
    note: "Jesus quotes it on the night before the cross: the struck shepherd, the scattered sheep." },
  "MAT|27|46": { nt: "Matthew 27:46", ot: "Psalm 22:1",
    greek: "ὁ θεὸς ὁ θεός μου, πρόσχες μοι· ἵνα τί ἐγκατέλιπές με;",
    kjv: "My God, my God, why hast thou forsaken me?",
    note: "Psalm 22:1 in Hebrew/KJV numbering (Psalm 21:2 in the LXX); Jesus cries its opening in Aramaic." },
  "JHN|19|24": { nt: "John 19:24", ot: "Psalm 22:18",
    greek: "διεμερίσαντο τὰ ἱμάτιά μου ἑαυτοῖς καὶ ἐπὶ τὸν ἱματισμόν μου ἔβαλον κλῆρον.",
    kjv: "They part my garments among them, and cast lots upon my vesture.",
    note: "Psalm 22:18 in Hebrew/KJV numbering (Psalm 21:19 in the LXX); John sees the soldiers' lots as its fulfilment." },
  "ROM|11|26": { nt: "Romans 11:26-27", ot: "Isaiah 59:20-21 (with Isaiah 27:9)",
    greek: "…ἥξει ἕνεκεν Σιὼν ὁ ῥυόμενος καὶ ἀποστρέψει ἀσεβείας ἀπὸ Ἰακώβ… καὶ αὕτη αὐτοῖς ἡ παρ' ἐμοῦ διαθήκη.",
    kjv: "And the Redeemer shall come to Zion, and unto them that turn from transgression in Jacob… This is my covenant unto them.",
    note: "Paul weaves Isaiah 59:20-21 together with Isaiah 27:9 (“when he taketh away thy sin”)." },
  "HEB|10|5": { nt: "Hebrews 10:5-7", ot: "Psalm 40:6-8",
    greek: "θυσίαν καὶ προσφορὰν οὐκ ἠθέλησας, σῶμα δὲ κατηρτίσω μοι… ἰδοὺ ἥκω… τοῦ ποιῆσαι τὸ θέλημά σου, ὁ θεός.",
    kjv: "Sacrifice and offering thou didst not desire; mine ears hast thou opened… Lo, I come… I delight to do thy will, O my God.",
    note: "Hebrews follows the LXX (“a body you prepared for me”); Psalm 39:7-9 in LXX numbering, 40:6-8 in Hebrew/KJV." }
};
var OTQ_NAME_TO_ID = { matthew: "MAT", mark: "MRK", luke: "LUK", john: "JHN", acts: "ACT", romans: "ROM", hebrews: "HEB" };
function otqEsc(s) {
  if (NTApp.esc) return NTApp.esc(s);
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function otqBookId(book) {
  var b = String(book || "").trim();
  if (!b) return "";
  if (/^[123]?\s*[A-Z]{2,3}$/.test(b) && NTApp.BOOK_INDEX && NTApp.BOOK_INDEX[b.replace(/\s/g, "")]) return b.replace(/\s/g, "");
  var hit = OTQ_NAME_TO_ID[b.toLowerCase()];
  if (hit) return hit;
  if (NTApp.BOOKS) {
    for (var i = 0; i < NTApp.BOOKS.length; i++) {
      if (NTApp.BOOKS[i].name.toLowerCase() === b.toLowerCase()) return NTApp.BOOKS[i].id;
    }
  }
  return b.toUpperCase();
}
function otqKey(book, ch, v) {
  return otqBookId(book) + "|" + Math.floor(Number(ch)) + "|" + Math.floor(Number(v));
}
function otqRefLabel(book, ch, v) {
  var id = otqBookId(book);
  if (NTApp.refText && NTApp.bookById && NTApp.bookById(id)) return NTApp.refText(id, ch, v);
  if (NTApp.BOOKS) {
    for (var i = 0; i < NTApp.BOOKS.length; i++) {
      if (NTApp.BOOKS[i].id === id) return NTApp.BOOKS[i].name + " " + ch + ":" + v;
    }
  }
  return String(book) + " " + ch + ":" + v;
}
NTApp.otQuoteEntry = function (book, ch, v) {
  var e = NTApp.OT_QUOTE_TEXTS[otqKey(book, ch, v)];
  return e || null;
};
function otqNtText(book, ch, v) {
  try {
    if (NTApp.NT && NTApp.verseText) return NTApp.verseText(otqBookId(book), ch, v) || "";
  } catch (err) { /* reader data not loaded: panel still shows the OT side */ }
  return "";
}
/* Panel inner HTML for one NT ref. Unknown refs get a friendly panel naming
   the held coverage instead of an error. */
NTApp.otQuoteHtml = function (book, ch, v) {
  var e = NTApp.otQuoteEntry(book, ch, v);
  var ntRef = otqRefLabel(book, ch, v), ntText = otqNtText(book, ch, v);
  var h = "<h3 id='otQuoteTitle' style='margin:0 0 4px'>" + otqEsc(e ? e.nt : ntRef) + " quotes " + otqEsc(e ? e.ot : "the Old Testament") + "</h3>";
  if (ntText) h += "<p><span class='muted'>New Testament verse:</span> “" + otqEsc(ntText) + "”</p>";
  if (!e) {
    var held = Object.keys(NTApp.OT_QUOTE_TEXTS).map(function (k) { return NTApp.OT_QUOTE_TEXTS[k].nt; }).join(", ");
    return h + "<p class='muted'>No quoted-passage text is held yet for " + otqEsc(ntRef) + ". Passage text (Septuagint Greek and King James English) is currently held for " +
      Object.keys(NTApp.OT_QUOTE_TEXTS).length + " principal quotations: " + otqEsc(held) + ". The full index of " +
      ((NTApp.OT_QUOTES || []).length || 49) + " OT connections is in ot-quotes.js; adding their passage texts is a follow-up.</p>";
  }
  return h +
    "<p lang='grc'><span class='muted'>Septuagint (LXX), public domain — " + otqEsc(e.ot) + ":</span><br>“" + otqEsc(e.greek) + "”</p>" +
    "<p><span class='muted'>King James Version, public domain — " + otqEsc(e.ot) + ":</span><br>“" + otqEsc(e.kjv) + "”</p>" +
    (e.note ? "<p class='muted'>" + otqEsc(e.note) + "</p>" : "");
};
/* Button for the parent to place beside a verse; "" when no passage is held,
   so dead triggers never render. */
NTApp.otQuoteButtonHtml = function (book, ch, v, label) {
  if (!NTApp.otQuoteEntry(book, ch, v)) return "";
  var key = otqKey(book, ch, v);
  return "<button type='button' class='chip no-print' data-otquote='" + otqEsc(key) + "' aria-label='Open the quoted Old Testament passage for " +
    otqEsc(otqRefLabel(book, ch, v)) + "'>" + otqEsc(label || "OT passage") + "</button>";
};
var otqPanel = null, otqTrigger = null;
function otqClosest(el, sel) {
  var n = el;
  while (n && n.nodeType === 1) {
    if (n.closest && n.closest(sel) === n) return n;
    if (n.matches && n.matches(sel)) return n;
    n = n.parentElement;
  }
  return null;
}
function otqEnsurePanel() {
  if (otqPanel && otqPanel.parentElement) return otqPanel;
  var panel = document.createElement("div");
  panel.id = "otQuotePanel";
  panel.className = "ot-quote-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "false");
  panel.setAttribute("aria-labelledby", "otQuoteTitle");
  panel.setAttribute("style", "position:fixed;right:12px;bottom:12px;left:auto;top:auto;width:min(420px,calc(100vw - 24px));max-height:70vh;overflow:auto;z-index:10001;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:12px 14px;box-shadow:0 8px 30px rgba(0,0,0,.35)");
  panel.hidden = true;
  document.body.appendChild(panel);
  otqPanel = panel;
  return panel;
}
function otqClose(returnFocus) {
  if (!otqPanel) return;
  otqPanel.hidden = true;
  otqPanel.innerHTML = "";
  if (returnFocus && otqTrigger && otqTrigger.focus && document.contains(otqTrigger)) otqTrigger.focus();
  otqTrigger = null;
}
NTApp.closeOtQuote = function () { otqClose(true); };
NTApp.openOtQuote = function (book, ch, v, trigger) {
  if (typeof document === "undefined") return NTApp.otQuoteHtml(book, ch, v);
  var panel = otqEnsurePanel();
  otqTrigger = trigger || null;
  if (!otqTrigger && document.activeElement && document.activeElement !== document.body) otqTrigger = document.activeElement;
  panel.innerHTML = "<button type='button' class='btn ot-quote-close' data-otquote-close aria-label='Close quoted passage' style='float:right'>Close</button>" +
    NTApp.otQuoteHtml(book, ch, v);
  panel.hidden = false;
  var btn = panel.querySelector("[data-otquote-close]");
  if (btn && btn.focus) btn.focus();
  return panel.innerHTML;
};
function otqRowEntry(row) {
  var qidx = Number(row.getAttribute("data-qidx"));
  var rows = NTApp.OT_QUOTES || [];
  if (!(qidx >= 0) || qidx >= rows.length) return null;
  var ntRef = rows[qidx][0];
  var p = NTApp.parseRef ? NTApp.parseRef(ntRef) : null;
  if (!p) {
    var m = String(ntRef).match(/^(.+?)\s+(\d+):(\d+)/);
    if (!m) return null;
    p = { book: m[1], ch: +m[2], v: +m[3] };
  }
  return NTApp.otQuoteEntry(p.book, p.ch, p.v) ? p : null;
}
function otqPanelVisible() {
  return !!(otqPanel && !otqPanel.hidden);
}
function otqOpenFromTrigger(e, trig) {
  e.preventDefault(); e.stopPropagation();
  var p = String(trig.getAttribute("data-otquote") || "").split("|");
  NTApp.openOtQuote(p[0], +p[1], +p[2], trig);
}
function otqOpenFromRow(e, t) {
  var row = otqClosest(t, "[data-qidx]");
  if (!row || otqClosest(t, "button, a, input, select, textarea, [data-open], [data-term]")) return false;
  var p2 = otqRowEntry(row);
  if (!p2) return false;
  e.preventDefault(); e.stopPropagation();
  NTApp.openOtQuote(p2.book, p2.ch, p2.v, row);
  return true;
}
function otqDocClick(e) {
  var t = e.target || {};
  if (otqPanelVisible() && otqPanel.contains(t)) {
    if (otqClosest(t, "[data-otquote-close]")) { e.preventDefault(); e.stopPropagation(); otqClose(true); }
    return;
  }
  var trig = otqClosest(t, "[data-otquote]");
  if (trig) { otqOpenFromTrigger(e, trig); return; }
  if (otqOpenFromRow(e, t)) return;
  if (otqPanelVisible()) otqClose(false);
}
var otqKeydown = null;
function otqOnKeydown(e) { if (e.key === "Escape" && otqPanel && !otqPanel.hidden) { e.preventDefault(); if (e.stopPropagation) e.stopPropagation(); otqClose(true); } }
NTApp.wireOtQuote = function () {
  if (typeof document === "undefined" || NTApp._otQuoteWired) return NTApp._otQuoteWired || false;
  NTApp._otQuoteWired = true;
  document.addEventListener("click", otqDocClick, true);
  otqKeydown = otqOnKeydown;
  document.addEventListener("keydown", otqKeydown, true);
  return true;
};
NTApp.wireOtQuote();
