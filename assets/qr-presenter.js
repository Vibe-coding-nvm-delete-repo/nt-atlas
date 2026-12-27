"use strict";
/* US-114 QR slice: dependency-free QR (byte mode, EC level M, smallest version 1-10)
   + presenter sheet showing the current passage link as a QR code with the URL as
   selectable text. GF(256) Reed-Solomon (0x11D); all 8 masks scored with ISO penalties
   (rule 3 as the 11-module patterns 10111010000 / 00001011101); format info (M=00),
   version info for v7+. M block table (EC/block x blocks): v1-10 = 10x1,16x1,26x1,18x2,
   24x2,16x4,18x4,22x4,22x5,26x5; total codewords 26,44,70,100,134,172,196,242,292,346.
   API: NTApp.qrMatrix(text) -> {size, modules} (modules[row][col] 0/1) or null if text
   is null/undefined/exact "" (whitespace-only kept via String(text)) or over v10-M
   capacity; NTApp.presenterQrText() -> current passage URL (presenter link when
   open, else NTApp.state + known verse); NTApp.openPresenterQr()/closePresenterQr()/
   isPresenterQrOpen()/wirePresenterQr(). Delegated document click on [data-qr-open]
   opens the sheet; presenter.js is untouched (verse read from #presenterLink). */
window.NTApp = window.NTApp || {};
var QR_TOTAL_CW = [26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
var QR_EC_PER_BLOCK = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
var QR_NUM_BLOCKS = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
var QR_REMAINDER = [0, 7, 7, 7, 7, 7, 0, 0, 0, 0];
var QR_ALIGN = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
var QR_EXP = new Array(512);
var QR_LOG = new Array(256);
(function qrBuildGf() {
  var x = 1;
  for (var i = 0; i < 255; i++) { QR_EXP[i] = x; QR_LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11D; }
  for (var j = 255; j < 512; j++) QR_EXP[j] = QR_EXP[j - 255];
})();
function qrUtf8Bytes(text) {
  var out = [];
  for (var i = 0; i < text.length; i++) {
    var cp = typeof text.codePointAt === "function" ? text.codePointAt(i) : text.charCodeAt(i);
    if (cp > 0xFFFF) i++;
    if (cp < 0x80) out.push(cp);
    else if (cp < 0x800) out.push(0xC0 | (cp >> 6), 0x80 | (cp & 63));
    else if (cp < 0x10000) out.push(0xE0 | (cp >> 12), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
    else out.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
  }
  return out;
}
function qrDataWords(v) { return QR_TOTAL_CW[v - 1] - QR_EC_PER_BLOCK[v - 1] * QR_NUM_BLOCKS[v - 1]; }
function qrCountBits(v) { return v >= 10 ? 16 : 8; }
function qrPickVersion(byteLen) {
  for (var v = 1; v <= 10; v++) if (4 + qrCountBits(v) + byteLen * 8 <= qrDataWords(v) * 8) return v;
  return 0;
}
function qrPushBits(bits, value, len) { for (var i = len - 1; i >= 0; i--) bits.push((value >>> i) & 1); }
function qrGfMul(a, b) { return !a || !b ? 0 : QR_EXP[QR_LOG[a] + QR_LOG[b]]; }
function qrRsDivisor(degree) {
  var res = new Array(degree).fill(0);
  res[degree - 1] = 1;
  var root = 1;
  for (var i = 0; i < degree; i++) {
    for (var j = 0; j < res.length; j++) { res[j] = qrGfMul(res[j], root); if (j + 1 < res.length) res[j] ^= res[j + 1]; }
    root = qrGfMul(root, 2);
  }
  return res;
}
function qrRsRemainder(data, divisor) {
  var res = new Array(divisor.length).fill(0);
  data.forEach(function (b) {
    var factor = b ^ res.shift();
    res.push(0);
    divisor.forEach(function (coef, j) { res[j] ^= qrGfMul(coef, factor); });
  });
  return res;
}
function qrBuildDataWords(bytes, version) {
  var capBits = qrDataWords(version) * 8;
  var bits = [];
  qrPushBits(bits, 4, 4);
  qrPushBits(bits, bytes.length, qrCountBits(version));
  bytes.forEach(function (b) { qrPushBits(bits, b, 8); });
  var term = Math.min(4, capBits - bits.length);
  for (var i = 0; i < term; i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  var words = [];
  for (var w = 0; w < bits.length; w += 8) {
    var val = 0;
    for (var j = 0; j < 8; j++) val = (val << 1) | bits[w + j];
    words.push(val);
  }
  for (var p = 0xEC; words.length < qrDataWords(version); p ^= 0xEC ^ 0x11) words.push(p);
  return words;
}
function qrSplitBlocks(words, version) {
  var blocks = QR_NUM_BLOCKS[version - 1];
  var shortLen = Math.floor(words.length / blocks);
  var numLong = words.length % blocks;
  var out = []; var at = 0;
  for (var b = 0; b < blocks; b++) {
    var len = shortLen + (b >= blocks - numLong ? 1 : 0);
    out.push(words.slice(at, at + len));
    at += len;
  }
  return out;
}
function qrInterleaved(words, version) {
  var ecLen = QR_EC_PER_BLOCK[version - 1];
  var divisor = qrRsDivisor(ecLen);
  var blocks = qrSplitBlocks(words, version);
  var ecs = blocks.map(function (b) { return qrRsRemainder(b, divisor); });
  var out = [];
  var maxLen = Math.max.apply(null, blocks.map(function (b) { return b.length; }));
  for (var i = 0; i < maxLen; i++) blocks.forEach(function (b) { if (i < b.length) out.push(b[i]); });
  for (var e = 0; e < ecLen; e++) ecs.forEach(function (c) { out.push(c[e]); });
  return out;
}
function qrNewGrid(size) {
  var modules = []; var isFunc = [];
  for (var y = 0; y < size; y++) { modules.push(new Array(size).fill(0)); isFunc.push(new Array(size).fill(false)); }
  return { size: size, modules: modules, isFunc: isFunc };
}
function qrSet(grid, x, y, dark) {
  if (x < 0 || x >= grid.size || y < 0 || y >= grid.size) return;
  grid.modules[y][x] = dark ? 1 : 0;
  grid.isFunc[y][x] = true;
}
function qrDrawFinder(grid, cx, cy) {
  for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
    var r = Math.max(Math.abs(dx), Math.abs(dy));
    qrSet(grid, cx + dx, cy + dy, r !== 2 && r !== 4);
  }
}
function qrDrawAlignment(grid, cx, cy) {
  for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) qrSet(grid, cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
}
function qrAlignmentSkip(x, y, pos) {
  var first = pos[0]; var last = pos[pos.length - 1];
  return (x === first && y === first) || (x === first && y === last) || (x === last && y === first);
}
function qrDrawAlignments(grid, version) {
  var pos = QR_ALIGN[version - 1];
  if (!pos.length) return;
  pos.forEach(function (y) { pos.forEach(function (x) { if (!qrAlignmentSkip(x, y, pos)) qrDrawAlignment(grid, x, y); }); });
}
function qrFormatBits(mask) {
  var rem = mask;
  for (var i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  return ((mask << 10) | rem) ^ 0x5412;
}
function qrVersionBits(version) {
  var rem = version;
  for (var i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
  return (version << 12) | rem;
}
function qrBit(bits, i) { return ((bits >>> i) & 1) === 1; }
function qrDrawFormatBits(modules, size, mask) {
  var bits = qrFormatBits(mask); var i;
  for (i = 0; i <= 5; i++) modules[i][8] = qrBit(bits, i) ? 1 : 0;
  modules[7][8] = qrBit(bits, 6) ? 1 : 0;
  modules[8][8] = qrBit(bits, 7) ? 1 : 0;
  modules[8][7] = qrBit(bits, 8) ? 1 : 0;
  for (i = 9; i < 15; i++) modules[8][14 - i] = qrBit(bits, i) ? 1 : 0;
  for (i = 0; i < 8; i++) modules[8][size - 1 - i] = qrBit(bits, i) ? 1 : 0;
  for (i = 8; i < 15; i++) modules[size - 15 + i][8] = qrBit(bits, i) ? 1 : 0;
  modules[size - 8][8] = 1;
}
function qrReserveAreas(grid, version) {
  var size = grid.size;
  for (var i = 0; i < 9; i++) { qrSet(grid, 8, i, 0); qrSet(grid, i, 8, 0); }
  for (var j = 0; j < 8; j++) { qrSet(grid, size - 1 - j, 8, 0); qrSet(grid, 8, size - 1 - j, 0); }
  qrSet(grid, 8, 6, 1); qrSet(grid, 6, 8, 1);
  qrSet(grid, 8, size - 8, 1);
  if (version >= 7) for (var k = 0; k < 18; k++) {
    qrSet(grid, size - 11 + (k % 3), Math.floor(k / 3), 0);
    qrSet(grid, Math.floor(k / 3), size - 11 + (k % 3), 0);
  }
}
function qrDrawFunctionPatterns(grid, version) {
  var size = grid.size;
  for (var i = 0; i < size; i++) { qrSet(grid, i, 6, i % 2 === 0); qrSet(grid, 6, i, i % 2 === 0); }
  qrDrawFinder(grid, 3, 3); qrDrawFinder(grid, size - 4, 3); qrDrawFinder(grid, 3, size - 4);
  qrDrawAlignments(grid, version);
  qrReserveAreas(grid, version);
}
function qrDrawVersionInfo(grid, version) {
  if (version < 7) return;
  var bits = qrVersionBits(version); var size = grid.size;
  for (var i = 0; i < 18; i++) {
    var dark = qrBit(bits, i);
    qrSet(grid, size - 11 + (i % 3), Math.floor(i / 3), dark);
    qrSet(grid, Math.floor(i / 3), size - 11 + (i % 3), dark);
  }
}
function qrDataColumns(size) {
  var cols = [];
  for (var right = size - 1; right >= 1; right -= 2) { if (right === 6) right = 5; cols.push([right, right - 1]); }
  return cols;
}
function qrPlaceData(grid, finalWords, version) {
  var bits = [];
  finalWords.forEach(function (w) { qrPushBits(bits, w, 8); });
  for (var r = 0; r < QR_REMAINDER[version - 1]; r++) bits.push(0);
  var idx = 0; var size = grid.size;
  qrDataColumns(size).forEach(function (pair, pairIdx) {
    for (var vert = 0; vert < size; vert++) {
      var y = pairIdx % 2 === 0 ? size - 1 - vert : vert;
      pair.forEach(function (x) { if (!grid.isFunc[y][x]) { grid.modules[y][x] = idx < bits.length ? bits[idx] : 0; idx++; } });
    }
  });
}
function qrMaskApplies(mask, x, y) {
  switch (mask) {
    case 0: return (x + y) % 2 === 0;
    case 1: return y % 2 === 0;
    case 2: return x % 3 === 0;
    case 3: return (x + y) % 3 === 0;
    case 4: return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
    case 5: return (x * y) % 2 + (x * y) % 3 === 0;
    case 6: return ((x * y) % 2 + (x * y) % 3) % 2 === 0;
    default: return ((x + y) % 2 + (x * y) % 3) % 2 === 0;
  }
}
function qrApplyMask(grid, mask) {
  for (var y = 0; y < grid.size; y++) for (var x = 0; x < grid.size; x++) if (!grid.isFunc[y][x] && qrMaskApplies(mask, x, y)) grid.modules[y][x] ^= 1;
}
function qrRunPenalty(line) {
  var score = 0; var runColor = line[0]; var runLen = 1;
  for (var i = 1; i <= line.length; i++) {
    if (i < line.length && line[i] === runColor) { runLen++; continue; }
    if (runLen >= 5) score += 3 + (runLen - 5);
    runColor = line[i]; runLen = 1;
  }
  return score;
}
function qrPatternPenalty(line) {
  var s = line.join(""); var score = 0;
  for (var i = 0; i + 11 <= s.length; i++) { var w = s.slice(i, i + 11); if (w === "10111010000" || w === "00001011101") score += 40; }
  return score;
}
function qrPenalty(modules, size) {
  var score = 0; var dark = 0;
  for (var y = 0; y < size; y++) {
    score += qrRunPenalty(modules[y]) + qrPatternPenalty(modules[y]);
    var col = modules.map(function (row) { return row[y]; });
    score += qrRunPenalty(col) + qrPatternPenalty(col);
  }
  for (var by = 0; by < size - 1; by++) for (var bx = 0; bx < size - 1; bx++) {
    var v = modules[by][bx];
    if (modules[by][bx + 1] === v && modules[by + 1][bx] === v && modules[by + 1][bx + 1] === v) score += 3;
  }
  modules.forEach(function (row) { row.forEach(function (m) { dark += m; }); });
  var total = size * size;
  // Rule 4: floor(|percent-50|/5)*10, percent=dark*100/total, in exact integer form.
  return score + Math.floor(Math.abs(dark * 20 - total * 10) / total) * 10;
}
function qrEncode(text) {
  var bytes = qrUtf8Bytes(text);
  var version = qrPickVersion(bytes.length);
  if (!version) return null;
  var size = 17 + version * 4;
  var grid = qrNewGrid(size);
  qrDrawFunctionPatterns(grid, version);
  qrDrawVersionInfo(grid, version);
  qrPlaceData(grid, qrInterleaved(qrBuildDataWords(bytes, version), version), version);
  var best = null; var bestScore = Infinity;
  for (var mask = 0; mask < 8; mask++) {
    var cand = { size: size, modules: grid.modules.map(function (r) { return r.slice(); }), isFunc: grid.isFunc };
    qrApplyMask(cand, mask);
    qrDrawFormatBits(cand.modules, size, mask);
    var score = qrPenalty(cand.modules, size);
    if (score < bestScore) { bestScore = score; best = cand; }
  }
  return { size: size, modules: best.modules };
}
NTApp.qrMatrix = function (text) { return text == null || text === "" ? null : qrEncode(String(text)); };
function qrEsc(s) { return typeof NTApp.esc === "function" ? NTApp.esc(s) : String(s == null ? "" : s); }
function qrHashVerse() {
  var hash = (typeof window !== "undefined" && window.location && window.location.hash) || "";
  var m = String(hash).match(/^#([A-Z0-9]+)\.(\d+)\.(\d+)$/);
  return m ? { book: m[1], ch: +m[2], v: +m[3] } : null;
}
function qrResumeVerse(book, ch) {
  var resume = NTApp.S && NTApp.S.ui && NTApp.S.ui.resume;
  return resume && resume.book === book && resume.ch === ch && resume.v ? resume.v : null;
}
function qrPresenterLinkHash() {
  if (typeof document === "undefined" || !document.getElementById) return null;
  if (typeof NTApp.isPresenterOpen !== "function" || !NTApp.isPresenterOpen()) return null;
  var link = document.getElementById("presenterLink");
  if (!link || !link.textContent) return null;
  var m = String(link.textContent).match(/#([A-Z0-9]+\.\d+(?:\.\d+)?)/);
  return m ? "#" + m[1] : null;
}
function qrStateHash() {
  var st = NTApp.state || {};
  var book = st.book || "JHN"; var ch = +st.ch || 1;
  var hv = qrHashVerse();
  var sameHash = hv && hv.book === book && hv.ch === ch;
  var v = sameHash ? hv.v : qrResumeVerse(book, ch);
  return "#" + book + "." + ch + (v ? "." + v : "");
}
function qrPresenterHash() { return qrPresenterLinkHash() || qrStateHash(); }
function qrRootInfo() {
  var loc = typeof window !== "undefined" && window.location ? window.location : null;
  var hash = qrPresenterHash();
  var usable = loc && loc.origin && loc.origin !== "null" && loc.origin.indexOf("http") === 0 && loc.pathname;
  if (!usable) return { hash: hash, hashOnly: true, text: hash };
  var text = loc.origin + loc.pathname + hash;
  return { hash: hash, hashOnly: false, text: text };
}
NTApp.presenterQrText = function () { return qrRootInfo().text; };
var QR_CSS = "#qrBackdrop{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:9400}#qrSheet{position:fixed;left:0;right:0;bottom:0;z-index:9401;max-height:88vh;overflow:auto;padding:14px 16px calc(18px + env(safe-area-inset-bottom,0px));background:var(--card,#fff);color:var(--ink,#161617);border-top:1px solid var(--line,#e6e6ea);border-radius:20px 20px 0 0;box-shadow:0 -8px 30px rgba(0,0,0,.25)}#qrSheet[hidden],#qrBackdrop[hidden]{display:none!important}#qrSheet .qr-act{min-height:48px;min-width:48px;padding:10px 16px;margin:2px 6px 2px 0;font:inherit;font-size:1.05rem;cursor:pointer}#qrSheet .qr-url{font-size:1rem;word-break:break-all;margin:8px 0;user-select:all;-webkit-user-select:all}#qrCanvasWrap{text-align:center;margin:10px 0}#qrCanvas{width:min(72vw,288px,36vh);height:auto;image-rendering:pixelated;background:#fff}@media print{#qrSheet,#qrBackdrop{display:none!important}}";
var qrSheetEl = null; var qrBackdropEl = null; var qrReturnEl = null; var qrOpenerEl = null; var qrWired = false; var qrCurrentText = "";
function qrSetExpanded(el, value) { if (el && typeof el.setAttribute === "function") el.setAttribute("aria-expanded", value); }
function qrIsQrOpener(el) {
  if (!el || typeof el.setAttribute !== "function") return false;
  if (el.dataset && el.dataset.qrOpen !== undefined) return true;
  return !!(el.getAttribute && el.getAttribute("data-qr-open") !== null);
}
function qrDrawCanvas(matrix) {
  var canvas = typeof document !== "undefined" && document.getElementById ? document.getElementById("qrCanvas") : null;
  if (!canvas || !matrix || typeof canvas.getContext !== "function") return false;
  var scale = 8; var total = matrix.size + 8;
  canvas.width = total * scale; canvas.height = total * scale;
  var ctx = canvas.getContext("2d");
  if (!ctx) return false;
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#000000";
  for (var y = 0; y < matrix.size; y++) for (var x = 0; x < matrix.size; x++) if (matrix.modules[y][x]) ctx.fillRect((x + 4) * scale, (y + 4) * scale, scale, scale);
  return true;
}
function qrPanelHtml(info) {
  var note = info.hashOnly ? "<p>This page was opened from a local file, so the code holds only the part after the # — type the site address first, then the part shown below, on the other phone.</p>" : "<p>Point a phone camera at the code to open this passage.</p>";
  return "<div style='display:flex;align-items:center;justify-content:space-between;gap:8px'><h2 id='qrSheetTitle' style='margin:0'>Passage link</h2><button type='button' class='btn tonal qr-act' data-qr-act='close'>Close</button></div>" +
    "<div id='qrCanvasWrap'><canvas id='qrCanvas' role='img' aria-label='QR code for the passage link below'></canvas></div>" +
    "<p class='qr-url' id='qrUrlText'>" + qrEsc(info.text) + "</p>" + note +
    "<p>The same link is written out above the Copy button, so the code is never the only way in.</p>" +
    "<button type='button' class='btn primary qr-act' data-qr-act='copy'>Copy link</button>";
}
function qrToast(msg) { if (typeof NTApp.toast === "function") NTApp.toast(msg); }
function qrCopyCurrent() {
  if (typeof NTApp.copyText !== "function") { qrToast("Copy failed in this browser - long-press the link above to select it instead"); return; }
  var done = function (ok) { qrToast(ok ? "Link copied" : "Copy failed in this browser - long-press the link above to select it instead"); };
  var result = NTApp.copyText(qrCurrentText);
  if (result && typeof result.then === "function") result.then(done, function () { done(false); });
  else done(!!result);
}
function qrActOf(target) {
  var el = target;
  while (el && el !== qrSheetEl) { if (el.dataset && el.dataset.qrAct) return el; el = el.parentNode; }
  return null;
}
function qrOnSheetClick(e) {
  if (!e || !e.target) return;
  var btn = qrActOf(e.target);
  if (!btn) return;
  if (e.preventDefault) e.preventDefault();
  if (btn.dataset.qrAct === "close") qrClose(true);
  else if (btn.dataset.qrAct === "copy") qrCopyCurrent();
}
function qrIsOpen() { return !!(qrSheetEl && !qrSheetEl.hidden); }
function qrClose(returnFocus) {
  if (qrSheetEl) qrSheetEl.hidden = true;
  if (qrBackdropEl) qrBackdropEl.hidden = true;
  qrSetExpanded(qrOpenerEl, "false");
  if (returnFocus && qrReturnEl && qrReturnEl.focus) qrReturnEl.focus();
}
function qrReturnTarget(returnEl) {
  return returnEl && returnEl.focus ? returnEl : document.activeElement || null;
}
function qrOpenerTarget(returnEl) {
  return returnEl && returnEl.setAttribute ? returnEl : (qrIsQrOpener(qrReturnEl) ? qrReturnEl : null);
}
function qrTrackOpener(opener) {
  if (qrOpenerEl && qrOpenerEl !== opener) qrSetExpanded(qrOpenerEl, "false");
  qrOpenerEl = opener;
  qrSetExpanded(qrOpenerEl, "true");
}
function qrRenderMatrix(info) {
  var matrix = NTApp.qrMatrix(info.text);
  if (!(matrix && qrDrawCanvas(matrix))) qrToast("This link is too long for one QR code - use the written link below instead");
}
function qrFocusFirstBtn() {
  var btns = qrSheetEl.querySelectorAll ? qrSheetEl.querySelectorAll("button") : [];
  if (btns[0] && btns[0].focus) btns[0].focus();
}
function qrOpen(returnEl) {
  if (!qrEnsureEls()) return false;
  var info = qrRootInfo();
  qrCurrentText = info.text;
  qrReturnEl = qrReturnTarget(returnEl);
  qrTrackOpener(qrOpenerTarget(returnEl));
  qrSheetEl.innerHTML = qrPanelHtml(info);
  qrRenderMatrix(info);
  qrBackdropEl.hidden = false; qrSheetEl.hidden = false;
  qrFocusFirstBtn();
  return true;
}
function qrTrapTab(e) {
  var btns = qrSheetEl.querySelectorAll ? qrSheetEl.querySelectorAll("button") : [];
  var visible = [];
  for (var i = 0; i < btns.length; i++) if (!btns[i].hidden && !btns[i].disabled) visible.push(btns[i]);
  if (!visible.length) return;
  if (e.shiftKey && document.activeElement === visible[0]) { e.preventDefault(); visible[visible.length - 1].focus(); }
  else if (!e.shiftKey && document.activeElement === visible[visible.length - 1]) { e.preventDefault(); visible[0].focus(); }
}
function qrOnKeydown(e) {
  if (!qrIsOpen() || !e) return;
  if (e.key === "Escape") { if (e.preventDefault) e.preventDefault(); if (e.stopPropagation) e.stopPropagation(); qrClose(true); return; }
  if (e.key === "Tab") qrTrapTab(e);
}
function qrClosestQrOpen(target) {
  var el = target;
  while (el && el !== document) { if (el.dataset && el.dataset.qrOpen !== undefined) return el; el = el.parentNode; }
  return null;
}
function qrOnDocClick(e) {
  if (!e || !e.target) return;
  var opener = qrClosestQrOpen(e.target);
  if (!opener) return;
  if (e.preventDefault) e.preventDefault();
  qrOpen(opener);
}
function qrEnsureStyle() {
  if (document.getElementById("qrStyle")) return true;
  var el = document.createElement("style");
  el.id = "qrStyle"; el.type = "text/css"; el.textContent = QR_CSS;
  var host = document.head || document.documentElement;
  if (!host || !host.appendChild) return false;
  host.appendChild(el);
  return true;
}
function qrEnsureEls() {
  if (qrSheetEl && qrBackdropEl) return true;
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  qrEnsureStyle();
  qrBackdropEl = document.createElement("div");
  qrBackdropEl.id = "qrBackdrop"; qrBackdropEl.className = "qr-backdrop"; qrBackdropEl.setAttribute("aria-hidden", "true"); qrBackdropEl.hidden = true;
  qrBackdropEl.addEventListener("click", function () { qrClose(true); });
  qrSheetEl = document.createElement("div");
  qrSheetEl.id = "qrSheet"; qrSheetEl.className = "qr-sheet"; qrSheetEl.setAttribute("role", "dialog"); qrSheetEl.setAttribute("aria-modal", "true"); qrSheetEl.setAttribute("aria-labelledby", "qrSheetTitle"); qrSheetEl.hidden = true;
  qrSheetEl.addEventListener("click", qrOnSheetClick);
  document.body.appendChild(qrBackdropEl);
  document.body.appendChild(qrSheetEl);
  return true;
}
function qrWire() {
  if (typeof document === "undefined" || !document.body || !document.createElement) return false;
  if (!qrEnsureEls() || qrWired) return !!qrSheetEl;
  qrWired = true;
  document.addEventListener("click", qrOnDocClick, false);
  document.addEventListener("keydown", qrOnKeydown, false);
  return true;
}
NTApp.openPresenterQr = function () { return qrOpen(null); };
NTApp.closePresenterQr = function () { qrClose(true); };
NTApp.isPresenterQrOpen = qrIsOpen;
NTApp.wirePresenterQr = qrWire;
if (typeof document !== "undefined") {
  if (document.body) qrWire();
  else if (document.addEventListener) document.addEventListener("DOMContentLoaded", qrWire);
}


