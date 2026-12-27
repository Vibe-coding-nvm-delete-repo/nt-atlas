"use strict";
/* Structured journal templates (US-061 remainder): Observe-Interpret-Apply
   and Examen entries alongside the existing free-write journal.
   Registry: NTApp.JOURNAL_TEMPLATES keyed by id, in display order.
   Storage: NO new store key. Entries live inside the existing journal
   string NTApp.S.notes (state.js normalizeStore keeps it verbatim up to
   200000 chars), so legacy free-write text is unchanged and readable by
   journal-export.js / journalMarkdown() as-is. A template entry is a
   labelled block appended to that string:
     --- NT journal-entry template="oia" date="2026-12-26" ---
     Observation: ...
     Interpretation: ...
     Application: ...
     --- /NT journal-entry ---
   Free text is everything outside those blocks. Parsing that string
   gives entries [{ template:"free", text } |
   { template:"oia"|"examen", fields:{key:text}, date }].
   A line inside a block starting with a known field label of that
   template starts that field; other lines continue the current field.
   Privacy: templates add nothing to share cards; notes only ever flow
   into the deliberate journal download / backup via S.notes.
   API: NTApp.journalTemplate(id), NTApp.journalEntriesOf(notes),
        NTApp.journalAppendTemplate(notes, id, fields, dateStr) -> string|null,
        NTApp.journalSetFree(notes, text) -> string,
        NTApp.journalEntryPreview(entry) -> {label, text},
        NTApp.journalEntriesHtml(notes), NTApp.journalFieldsHtml(id, values),
        NTApp.journalCommitComposer(root) -> {ok,msg}|null (null = not wired),
        NTApp.wireJournalTemplates(root), NTApp.journalRenderList(root).
   Examen prompt (US-061 tail): NEW localStorage key
   "nt-atlas-examen-seen" (the only new key; see the prompt section
   below). API: NTApp.examenPromptSeen(store?, today?), 
        NTApp.markExamenPromptSeen(store?, today?),
        NTApp.examenPromptHtml(), NTApp.examenSeenKey. */
window.NTApp = window.NTApp || {};
NTApp.JOURNAL_TEMPLATES = {
  free: { id: "free", label: "Free write", fields: [] },
  oia: { id: "oia", label: "Observe / Interpret / Apply", fields: [
    { key: "observation", label: "Observation", placeholder: "What does the passage say? Who, what, where?" },
    { key: "interpretation", label: "Interpretation", placeholder: "What does it mean -- in context, for its first hearers and for you?" },
    { key: "application", label: "Application", placeholder: "One concrete step this week because of what you observed." }
  ] },
  examen: { id: "examen", label: "Examen", fields: [
    { key: "gratitude", label: "Gratitude", placeholder: "What gift from today are you grateful for?" },
    { key: "noticedGod", label: "Where did I notice God?", placeholder: "Where did you notice God at work today?" },
    { key: "resistance", label: "Resistance", placeholder: "Where did you resist, avoid, or drift?" },
    { key: "tomorrowStep", label: "Tomorrow's one step", placeholder: "The one step you will take tomorrow." }
  ] }
};
function jtEsc(s) { return typeof NTApp.esc === "function" ? NTApp.esc(s) : String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function jtText(v, cap) { return typeof v === "string" ? v.replace(/\r\n?/g, "\n").slice(0, cap) : ""; }
function jtDayFallback() {
  var d = new Date(), p = function (n) { return n < 10 ? "0" + n : String(n); };
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}
function jtDay(when) {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}$/.test(when)) { var pp = when.split("-"), dd = new Date(Date.UTC(+pp[0], +pp[1] - 1, +pp[2])); if (dd.getUTCFullYear() === +pp[0] && dd.getUTCMonth() === +pp[1] - 1 && dd.getUTCDate() === +pp[2]) return when; return jtDayFallback(); }
  if (typeof NTApp.localDay !== "function") return jtDayFallback();
  try { var s = NTApp.localDay(when === undefined || when === null ? Date.now() : when); if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s; } catch (e) { /* fall through */ }
  return jtDayFallback();
}
NTApp.journalTemplate = function (id) {
  var t = NTApp.JOURNAL_TEMPLATES[id];
  return t && Array.isArray(t.fields) ? t : NTApp.JOURNAL_TEMPLATES.free;
};
function jtNormFields(id, raw) {
  var out = {}, src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  NTApp.journalTemplate(id).fields.forEach(function (f) { out[f.key] = jtText(src[f.key], 10000).trim(); });
  return out;
}
function jtFieldLabel(t, line) {
  var hit = null;
  t.fields.forEach(function (f) { if (line.indexOf(f.label + ":") === 0 && (!hit || f.label.length > hit.label.length)) hit = f; });
  return hit;
}
function jtFieldValue(line, label) {
  var rest = line.slice(label.length + 1);
  return rest.charAt(0) === " " ? rest.slice(1) : rest;
}
var JT_START = /^--- NT journal-entry template="([a-z]+)"(?: date="([^"]*)")? ---$/;
var JT_END = "--- /NT journal-entry ---";
function jtParseBlock(lines, id, date) {
  var t = NTApp.journalTemplate(id), fields = jtNormFields(id, {}), cur = null, raw = [], order = t.fields.map(function (x) { return x.key; }), seenCount = 0;
  lines.forEach(function (line) {
    var f = cur === null && id !== t.id ? null : jtFieldLabel(t, line);
    if (f && f.key !== order[seenCount]) f = null;
    if (f) { seenCount++; cur = f.key; fields[cur] = jtFieldValue(line, f.label); }
    else if (cur) fields[cur] += "\n" + line;
    else raw.push(line);
  });
  Object.keys(fields).forEach(function (k) { fields[k] = fields[k].trim(); });
  var entry = { template: id, fields: fields, date: date || "" };
  if (id !== t.id) entry.text = raw.join("\n").trim();
  return entry;
}
NTApp.journalEntriesOf = function (notes) {
  var text = typeof notes === "string" ? notes : "", entries = [], free = [], block = null;
  function flushFree() {
    var t = free.join("\n").trim("\n");
    if (t.trim()) entries.push({ template: "free", text: t });
    free = [];
  }
  text.split("\n").forEach(function (line) {
    var m = line.match(JT_START);
    if (m && !block) { flushFree(); block = { id: m[1], date: m[2] || "", lines: [] }; }
    else if (block && line === JT_END) { entries.push(jtParseBlock(block.lines, block.id, block.date)); block = null; }
    else if (block) block.lines.push(line);
    else free.push(line);
  });
  if (block) entries.push(jtParseBlock(block.lines, block.id, block.date));
  flushFree();
  return entries;
};
function jtSerialize(entry) {
  var t = NTApp.journalTemplate(entry.template), fields = jtNormFields(entry.template, entry.fields);
  var lines = ["--- NT journal-entry template=\"" + t.id + "\" date=\"" + jtDay(entry.date) + "\" ---"];
  if (entry.template !== t.id) lines.push(jtText(typeof entry.text === "string" ? entry.text : "", 10000).trim());
  t.fields.forEach(function (f) {
    var v = fields[f.key], parts = v.split("\n");
    lines.push(f.label + ": " + parts[0]);
    parts.slice(1).forEach(function (p) { lines.push(p); });
  });
  lines.push(JT_END);
  return lines.join("\n");
}
function jtCompose(freeText, templateEntries) {
  var parts = [];
  if (typeof freeText === "string" && freeText.trim()) parts.push(freeText.replace(/\s+$/, ""));
  templateEntries.forEach(function (e) { parts.push(e); });
  return parts.join("\n\n");
}
NTApp.journalAppendTemplate = function (notes, id, fields, dateStr) {
  var t = NTApp.journalTemplate(id);
  if (t.id === "free") return null;
  var clean = jtNormFields(id, fields), any = t.fields.some(function (f) { return !!clean[f.key]; });
  if (!any) return null;
  var entries = NTApp.journalEntriesOf(notes), free = "", blocks = [];
  entries.forEach(function (e) { if (e.template === "free") free = free ? free + "\n" + e.text : e.text; else blocks.push(jtSerialize(e)); });
  blocks.push(jtSerialize({ template: id, fields: clean, date: dateStr }));
  return jtCompose(free, blocks);
};
NTApp.journalSetFree = function (notes, text) {
  var free = jtText(text, 200000).replace(/\s+$/, ""), blocks = [];
  NTApp.journalEntriesOf(notes).forEach(function (e) { if (e.template !== "free") blocks.push(jtSerialize(e)); });
  return jtCompose(free, blocks);
};
NTApp.journalEntryPreview = function (entry) {
  if (!entry || entry.template === "free") {
    var txt = entry && typeof entry.text === "string" ? entry.text.replace(/\s+/g, " ").trim() : "";
    return { label: "", text: txt.length > 160 ? txt.slice(0, 159).trimEnd() + "…" : txt };
  }
  var t = NTApp.journalTemplate(entry.template);
  for (var i = 0; i < t.fields.length; i++) {
    var v = entry.fields && typeof entry.fields[t.fields[i].key] === "string" ? entry.fields[t.fields[i].key] : "";
    if (v.trim()) {
      var flat = v.replace(/\s+/g, " ").trim();
      return { label: t.fields[i].label, text: flat.length > 160 ? flat.slice(0, 159).trimEnd() + "…" : flat };
    }
  }
  return { label: "", text: entry.text ? String(entry.text).replace(/\s+/g, " ").trim().slice(0, 160) : "" };
};
function jtMulti(s) { return jtEsc(s).split("\n").join("<br>"); }
function jtEntryHtml(entry) {
  var t = NTApp.journalTemplate(entry.template), preview = NTApp.journalEntryPreview(entry);
  var head = "<p><span class='chip'>" + jtEsc(t.label) + "</span>" +
    (entry.date ? " <span class='muted'>" + jtEsc(entry.date) + "</span>" : "") + "</p>";
  var body = "";
  if (entry.template === "free") body = "<p>" + jtMulti(entry.text || "") + "</p>";
  else if (entry.template !== t.id) body = "<p>" + jtMulti(entry.text || "") + "</p>";
  else t.fields.forEach(function (f) {
    var v = entry.fields && entry.fields[f.key] ? String(entry.fields[f.key]) : "";
    if (v.trim()) body += "<p><b>" + jtEsc(f.label) + ":</b> " + jtMulti(v) + "</p>";
  });
  var prev = entry.template === "free" ? "" :
    "<p class='muted'><b>" + jtEsc(preview.label) + (preview.label ? ": " : "") + "</b>" + jtEsc(preview.text) + "</p>";
  return "<div class='jt-row' style='border:1px solid var(--border, #ccc);border-radius:12px;padding:12px;margin:10px 0'>" + head + prev + body + "</div>";
}
NTApp.journalEntriesHtml = function (notes) {
  var entries = NTApp.journalEntriesOf(notes);
  if (!entries.length) return "<p class='muted'>No journal entries yet. Write below, or pick a template above.</p>";
  return entries.map(jtEntryHtml).join("");
};
NTApp.journalFieldsHtml = function (id, values) {
  var t = NTApp.journalTemplate(id), vals = values && typeof values === "object" ? values : {};
  if (t.id === "free") {
    return "<textarea id='journal' rows='6' style='width:100%' aria-label='Journal' placeholder='What struck you today? A question to bring back...'>" +
      jtEsc(typeof vals.text === "string" ? vals.text : "") + "</textarea>";
  }
  return t.fields.map(function (f) {
    return "<p><label for='jt-" + f.key + "'>" + jtEsc(f.label) + "</label><br>" +
      "<textarea id='jt-" + f.key + "' data-jt-field='" + f.key + "' rows='3' maxlength='10000' style='width:100%' aria-label='" + jtEsc(f.label) + "' placeholder='" + jtEsc(f.placeholder) + "'>" +
      jtEsc(typeof vals[f.key] === "string" ? vals[f.key] : "") + "</textarea></p>";
  }).join("");
};
function jtPickerHtml() {
  var opts = Object.keys(NTApp.JOURNAL_TEMPLATES).map(function (id) {
    var t = NTApp.JOURNAL_TEMPLATES[id];
    return "<option value='" + id + "'" + (id === "free" ? " selected" : "") + ">" + jtEsc(t.label) + "</option>";
  }).join("");
  return "<p><label for='journalTemplate'>Journal template </label>" +
    "<select id='journalTemplate' aria-label='Journal template' style='min-height:44px;min-width:44px;font-size:1rem'>" + opts + "</select></p>";
}
function jtFreeTextOf(notes) {
  var out = "";
  NTApp.journalEntriesOf(notes).forEach(function (e) { if (e.template === "free") out = out ? out + "\n" + e.text : e.text; });
  return out;
}
NTApp.journalRenderList = function (root) {
  var scope = root && root.querySelector ? root : document;
  var list = scope.querySelector("#journalList");
  if (list) list.innerHTML = NTApp.journalEntriesHtml(NTApp.S && NTApp.S.notes);
};
function jtReadFields(wrap, id) {
  var t = NTApp.journalTemplate(id), vals = {};
  if (t.id === "free") { var ta = wrap.querySelector("#journal"); vals.text = ta ? ta.value : ""; return vals; }
  t.fields.forEach(function (f) { var el = wrap.querySelector("[data-jt-field='" + f.key + "']"); vals[f.key] = el ? el.value : ""; });
  return vals;
}
function jtSwapFields(ctx, nextId) {
  var cur = ctx.currentId || "free";
  ctx.stash[cur] = jtReadFields(ctx.wrap, cur);
  ctx.currentId = nextId; ctx.picker.value = nextId;
  ctx.wrap.innerHTML = NTApp.journalFieldsHtml(nextId, ctx.stash[nextId] || {});
}
NTApp.journalCommitComposer = function (root) {
  var scope = root && root.querySelector ? root : document;
  var picker = scope.querySelector("#journalTemplate"), wrap = scope.querySelector("#journalFieldsWrap");
  if (!picker || !wrap) return null;
  var notes = NTApp.S && typeof NTApp.S.notes === "string" ? NTApp.S.notes : "";
  if (picker.value === "free") {
    var ta = wrap.querySelector("#journal");
    NTApp.S.notes = NTApp.journalSetFree(notes, ta ? ta.value : "");
    return { ok: true, msg: "Journal saved in this browser." };
  }
  var fields = jtReadFields(wrap, picker.value);
  var next = NTApp.journalAppendTemplate(notes, picker.value, fields, jtDay());
  if (next === null) return { ok: false, msg: "Fill in at least one field of the " + NTApp.journalTemplate(picker.value).label + " template, or switch back to Free write." };
  NTApp.S.notes = next;
  wrap.innerHTML = NTApp.journalFieldsHtml(picker.value, {});
  return { ok: true, msg: "Journal entry saved in this browser." };
};
/* Examen prompt-once-per-evening (US-061 tail). *** NEW KEY ***
   localStorage "nt-atlas-examen-seen" -- the only new storage key in
   this change (template entries above still add no store key). The
   value written when the invitation is displayed (and idempotently
   again on open/dismiss) is today's local day (YYYY-MM-DD via
   jtDay): first run shows the invitation, it stays silent for the
   rest of that evening however often the journal opens, and it is due
   again the next evening ("once per evening if enabled" in US-061).
   A stored "1" is also honoured as seen forever, matching the
   welcome.js nt-atlas-welcomed gating. Any other value -- malformed,
   empty, a past date -- counts as not seen, as does storage that
   throws; a per-session flag still silences the prompt after a
   dismiss when storage is unavailable (private mode), as in
   welcome.js. No enable/disable setting exists anywhere in the app,
   so the invitation itself is the opt-in: "Open examen" selects the
   examen template, "Not tonight" snoozes to the next evening. Both
   actions remove the invitation (display already marked it seen). */
var JT_EXAMEN_SEEN_KEY = "nt-atlas-examen-seen";
var jtExamenSessionSeen = false;
function jtExamenStore(given) {
  if (given) return given;
  try { return typeof window !== "undefined" ? window.localStorage : null; } catch (e) { return null; }
}
function jtExamenStored(given) {
  var store = jtExamenStore(given);
  if (!store || typeof store.getItem !== "function") return null;
  try { return store.getItem(JT_EXAMEN_SEEN_KEY); } catch (e) { return null; }
}
NTApp.examenPromptSeen = function (store, today) {
  if (!store && jtExamenSessionSeen) return true;
  var v = jtExamenStored(store);
  return v === "1" || v === jtDay(today);
};
NTApp.markExamenPromptSeen = function (store, today) {
  jtExamenSessionSeen = true;
  var s = jtExamenStore(store);
  if (s && typeof s.setItem === "function") {
    try { s.setItem(JT_EXAMEN_SEEN_KEY, jtDay(today)); } catch (e) { /* private mode: the session flag above still silences this session */ }
  }
  return true;
};
NTApp.examenPromptHtml = function () {
  return "<div id='examenInvite' style='border:1px solid var(--border, #ccc);border-radius:12px;padding:12px;margin:10px 0'>" +
    "<h3>Evening examen</h3>" +
    "<p class='muted'>A short evening examen lives in the template list above: gratitude, where you noticed God, resistance, and one step for tomorrow. It stays private in this browser and never appears in share cards.</p>" +
    "<p><button type='button' class='btn primary' data-jt-examen-open style='min-height:44px;min-width:44px;font-size:1rem'>Open examen</button> " +
    "<button type='button' class='btn tonal' data-jt-examen-dismiss style='min-height:44px;min-width:44px;font-size:1rem'>Not tonight</button></p></div>";
};
function jtRemoveExamenInvite(invite) {
  if (invite && invite.parentNode && invite.parentNode.removeChild) invite.parentNode.removeChild(invite);
}
function jtExamenClickAction(invite, e) {
  var t = e && e.target, open = false, dismiss = false;
  while (t && t !== invite) {
    if (t.dataset && t.dataset.jtExamenOpen !== undefined) open = true;
    else if (t.dataset && t.dataset.jtExamenDismiss !== undefined) dismiss = true;
    t = t.parentNode;
  }
  return { open: open, dismiss: dismiss };
}
function jtOpenExamenTemplate(ctx) {
  jtSwapFields(ctx, "examen");
  var first = ctx.wrap.querySelector("[data-jt-field='gratitude']");
  if (first && first.focus) first.focus();
}
function jtRestoreFocus(root, ctx) {
  var el = ctx && ctx.picker ? ctx.picker : null;
  if (!el && root) el = root.querySelector("#journalTemplate") || root.querySelector("#journal") || root.querySelector("select, textarea, button");
  if (el && el.focus) el.focus();
}
function jtExamenInviteClick(invite, ctx, e) {
  var action = jtExamenClickAction(invite, e);
  if (!action.open && !action.dismiss) return;
  NTApp.markExamenPromptSeen();
  var root = invite.parentNode;
  jtRemoveExamenInvite(invite);
  if (action.open) jtOpenExamenTemplate(ctx);
  else jtRestoreFocus(root, ctx);
}
function jtWireExamenInvite(scope, ctx) {
  if (NTApp.examenPromptSeen()) return false;
  var card = scope.querySelector("#journalCard");
  if (!card || !card.querySelector || card.querySelector("#examenInvite")) return false;
  var invite = document.createElement("div");
  invite.innerHTML = NTApp.examenPromptHtml();
  var mount = scope.querySelector("#journalMount"), list = card.querySelector("#journalList");
  if (mount && mount.parentNode === card && mount.nextSibling) card.insertBefore(invite, mount.nextSibling);
  else if (list && list.parentNode === card) card.insertBefore(invite, list);
  else card.appendChild(invite);
  NTApp.markExamenPromptSeen();
  invite.addEventListener("click", function (e) { jtExamenInviteClick(invite, ctx, e); });
  return true;
}
NTApp.examenSeenKey = JT_EXAMEN_SEEN_KEY;
NTApp.wireExamenInvite = jtWireExamenInvite;
NTApp.wireJournalTemplates = function (root) {
  var scope = root && root.querySelector ? root : document;
  var mount = scope.querySelector("#journalMount"), wrap = scope.querySelector("#journalFieldsWrap");
  if (!mount || !wrap || mount.dataset.jtWired) return false;
  mount.dataset.jtWired = "1";
  mount.innerHTML = jtPickerHtml();
  var card = scope.querySelector("#journalCard");
  if (card && !card.querySelector("#journalList")) {
    var list = document.createElement("div");
    list.id = "journalList";
    card.appendChild(list);
  }
  var ctx = { picker: mount.querySelector("#journalTemplate"), wrap: wrap, stash: {}, currentId: "free" };
  var curTa = wrap.querySelector("#journal"), rawNotes = NTApp.S && typeof NTApp.S.notes === "string" ? NTApp.S.notes : "";
  ctx.stash.free = { text: curTa && curTa.value !== rawNotes ? curTa.value : jtFreeTextOf(rawNotes) };
  wrap.innerHTML = NTApp.journalFieldsHtml("free", ctx.stash.free);
  ctx.picker.addEventListener("change", function () { jtSwapFields(ctx, ctx.picker.value); });
  NTApp.journalRenderList(scope);
  jtWireExamenInvite(scope, ctx);
  return true;
};
