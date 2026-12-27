"use strict";
/* Inline SVG icon set (stroke style, 24x24 grid). NTApp.icon(name[, filled]) returns a decorative svg; filled=true (or {filled:true}/{active:true}) uses the filled variant where one exists. Pair with text labels, never icon-only meaning. */
window.NTApp = window.NTApp || {};
var ICON_PATHS = {
  overview: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  read: '<path d="M2 4.5C4.5 3 7 3 9.5 4.5v15c-2.5-1.5-5-1.5-7.5 0z"/><path d="M22 4.5C19.5 3 17 3 14.5 4.5v15c2.5-1.5 5-1.5 7.5 0z"/><path d="M9.5 4.5v15"/><path d="M14.5 4.5v15"/>',
  columns: '<rect x="3" y="4" width="8" height="16" rx="1.5"/><rect x="13" y="4" width="8" height="16" rx="1.5"/>',
  compare: '<path d="M4 8h13"/><path d="M14 5l3 3-3 3"/><path d="M20 16H7"/><path d="M10 13l-3 3 3 3"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c.8-3.2 3.2-5 6-5s5.2 1.8 6 5"/><circle cx="17" cy="9" r="2.8"/><path d="M16.5 15.2c2.4.3 4.1 2 4.7 4.8"/>',
  bulb: '<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 11c.7.5 1 1.2 1 2h5c0-.8.3-1.5 1-2A6 6 0 0 0 12 3z"/>',
  pin: '<path d="M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11z"/><circle cx="12" cy="10" r="2.8"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18.5 15.5l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z"/>',
  brain: '<path d="M12 4a4 4 0 0 1 4 4c2.2.3 4 2.1 4 4.3 0 2-1.4 3.4-3 4.2V20a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 20v-3.5c-1.6-.8-3-2.2-3-4.2C4 10.1 5.8 8.3 8 8a4 4 0 0 1 4-4z"/><path d="M12 4v17"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18"/><path d="M8 3v4M16 3v4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5A2.5 2.5 0 1 1 12 12.5V14"/><circle cx="12" cy="17.5" r="1" fill="currentColor" stroke="none"/>',
  volume: '<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18 6a8.5 8.5 0 0 1 0 12"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'.replace('<rect x="9"', '<rect x="8"'),
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.8-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1L3.2 9.4l6.1-.8z"/>',
  arrowR: '<path d="M4 12h16"/><path d="M14 6l6 6-6 6"/>',
  arrowL: '<path d="M20 12H4"/><path d="M10 6l-6 6 6 6"/>',
  moon: '<path d="M20 13.5A8.5 8.5 0 1 1 10.5 4a7 7 0 0 0 9.5 9.5z"/>',
  text: '<path d="M5 5h14"/><path d="M5 12h14"/><path d="M5 19h9"/>',
  print: '<path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="7" rx="1"/>',
  download: '<path d="M12 3v11"/><path d="M7 10l5 5 5-5"/><path d="M4 19h16"/>',
  upload: '<path d="M12 14V3"/><path d="M7 8l5-5 5 5"/><path d="M4 19h16"/>',
  link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7L12.7 18.3"/>',
  flame: '<path d="M12 3c1 3-2.5 4.2-2.5 7a2.5 2.5 0 0 0 5 0c0-1-.5-1.8-.5-1.8S17 9.5 17 13a5 5 0 0 1-10 0c0-4 4-6 5-10z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
  crown: '<path d="M3 18h18"/><path d="M4 17L3 7l5.5 4L12 4l3.5 7L21 7l-1 10z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.5 4.5l1.4 1.4M18.1 18.1l1.4 1.4M19.5 4.5l-1.4 1.4M5.9 18.1l-1.4 1.4"/>',
  scroll: '<path d="M7 3h11a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7"/><path d="M7 3a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2"/><path d="M7 8h8M7 12h8M7 16h5"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 3v5h-5"/>',
  play: '<path d="M7 4.5L19 12 7 19.5z"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
  bookmark: '<path d="M6.5 3.5h11V21l-5.5-4.2L6.5 21z"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.2 2"/>',
  history: '<path d="M3 3v5h5"/><path d="M3.05 13A9 9 0 1 0 6 5.3L3 8"/><path d="M12 7v5l4 2"/>',
  filter: '<path d="M3.5 5h17l-6.8 8.2V19l-3.4 2v-7.8z"/>',
  sort: '<path d="M8 4v15"/><path d="M5 16l3 3 3-3"/><path d="M16 20V5"/><path d="M13 8l3-3 3 3"/>',
  close: '<path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/>',
  settings: '<path d="M10.3 3.4h3.4l.6 3 2.6-1.7 2.4 2.4-1.7 2.6 3 .6v3.4l-3 .6 1.7 2.6-2.4 2.4-2.6-1.7-.6 3h-3.4l-.6-3-2.6 1.7-2.4-2.4 1.7-2.6-3-.6v-3.4l3-.6-1.7-2.6 2.4-2.4 2.6 1.7z"/><circle cx="12" cy="12" r="3.1"/>',
  warning: '<path d="M12 3.8L21.6 20H2.4z"/><path d="M12 10v4.2"/><circle cx="12" cy="17.3" r="1" fill="currentColor" stroke="none"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11.2V16"/><circle cx="12" cy="8.2" r="1" fill="currentColor" stroke="none"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17"/><path d="M12 3.5c2.4 2.5 3.7 5.4 3.7 8.5s-1.3 6-3.7 8.5"/><path d="M12 3.5c-2.4 2.5-3.7 5.4-3.7 8.5s1.3 6 3.7 8.5"/>',
  route: '<circle cx="6" cy="18" r="2.6"/><circle cx="18" cy="6" r="2.6"/><path d="M7.8 16.2L16.2 7.8" stroke-dasharray="3 2.6"/>',
  layers: '<path d="M12 3l9 4.8-9 4.8-9-4.8z"/><path d="M3.8 12.6l8.2 4.4 8.2-4.4"/><path d="M3.8 16.8l8.2 4.4 8.2-4.4"/>',
  heart: '<path d="M12 20.4C6.2 16 3.2 13.1 3.2 9.4A4.7 4.7 0 0 1 12 6.1a4.7 4.7 0 0 1 8.8 3.3c0 3.7-3 6.6-8.8 11z"/>',
  zoomIn: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/><path d="M11 8.3v5.4M8.3 11h5.4"/>',
  zoomOut: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/><path d="M8.3 11h5.4"/>'
};
var ICON_FILLED = {
  star: ICON_PATHS.star, bookmark: ICON_PATHS.bookmark, heart: ICON_PATHS.heart,
  moon: ICON_PATHS.moon, flame: ICON_PATHS.flame, play: ICON_PATHS.play,
  sparkle: ICON_PATHS.sparkle, crown: ICON_PATHS.crown,
  pin: '<path fill-rule="evenodd" d="M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11zM9.2 10a2.8 2.8 0 1 0 5.6 0 2.8 2.8 0 1 0-5.6 0z"/>',
  overview: ICON_PATHS.overview, columns: ICON_PATHS.columns,
  check: '<path d="M4.3 12.6l1.5-1.9 3.9 3.9 8.9-8.9 1.9 1.5-10.8 11z"/>',
  bulb: '<path d="M12 3a6 6 0 0 0-3.5 11c.7.5 1 1.2 1 2h5c0-.8.3-1.5 1-2A6 6 0 0 0 12 3z"/><rect x="9.6" y="17.6" width="4.8" height="1.5" rx="0.7"/><rect x="10.2" y="20" width="3.6" height="1.3" rx="0.65"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.5 4.5l1.4 1.4M18.1 18.1l1.4 1.4M19.5 4.5l-1.4 1.4M5.9 18.1l-1.4 1.4" fill="none" stroke="currentColor" stroke-width="1.8"/>'
};
NTApp.icon = function (name, filled) {
  if (filled && typeof filled === "object") filled = !!(filled.filled || filled.active);
  var known = Object.prototype.hasOwnProperty.call(ICON_PATHS, name);
  var isFill = !!filled && Object.prototype.hasOwnProperty.call(ICON_FILLED, name);
  var body = isFill ? ICON_FILLED[name] : known ? ICON_PATHS[name] : ICON_PATHS.text;
  var paint = isFill ? 'fill="currentColor" stroke="none"' : 'fill="none" stroke="currentColor" stroke-width="1.8"';
  return '<svg class="icon' + (isFill ? " filled" : "") + '" viewBox="0 0 24 24" ' + paint + ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + "</svg>";
};
