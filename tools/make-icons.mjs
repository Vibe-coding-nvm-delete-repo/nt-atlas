// US-164: generate installable PNG icons (16/32 favicons, 180
// apple-touch-icon, 192, 512, maskable-512) from the brand mark in
// assets/icon.svg. Pure Node, no dependencies: RGBA raster +
// hand-rolled PNG chunks (zlib deflate + manual CRC32).
//
// Honest simplification: icon.svg strokes the open-book paths (3-unit stroke
// in a 64-unit viewBox, fill none). Here each cubic Bezier is sampled into a
// polyline and the stroke is rasterised as distance-to-segment coverage,
// which reproduces the same outlines without a path engine. Colours follow
// the site tokens: paper background #faf7f0, accent glyph #0066cc (the SVG
// uses the inverse pairing — white glyph on accent — same two brand colours).
// Regenerate: node tools/make-icons.mjs   (run from repo root; paths are
// resolved relative to this file, so any cwd works).
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PAPER = [0xfa, 0xf7, 0xf0];
const ACCENT = [0x00, 0x66, 0xcc];
const VIEW = 64; // icon.svg viewBox is 64x64
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "assets");

// --- PNG writer -----------------------------------------------------------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(pixels, size) {
  const stride = size * 4;
  const raw = Buffer.alloc(size * (stride + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    raw.set(pixels.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type: RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// --- Glyph geometry, traced from the icon.svg paths -----------------------
// Left page:  M14 18 c6-3.5 12-3.5 18 0 v28 c-6-3.5 -12-3.5 -18 0 z
// Right page: M50 18 c-6-3.5 -12-3.5 -18 0 v28 c6-3.5 12-3.5 18 0 z
// Spine:      M32 18 v28  (already an edge of both page outlines)
function cubic(p0, c1, c2, p1, steps) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    pts.push([
      u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
      u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
    ]);
  }
  return pts;
}

const SEGMENTS = [];
function addPolyline(pts, close) {
  const n = close ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) SEGMENTS.push([pts[i], pts[(i + 1) % pts.length]]);
}

addPolyline(
  [
    ...cubic([14, 18], [20, 14.5], [26, 14.5], [32, 18], 10),
    [32, 46],
    ...cubic([32, 46], [26, 42.5], [20, 42.5], [14, 46], 10),
  ],
  true,
);
addPolyline(
  [
    ...cubic([50, 18], [44, 14.5], [38, 14.5], [32, 18], 10),
    [32, 46],
    ...cubic([32, 46], [38, 42.5], [44, 42.5], [50, 46], 10),
  ],
  true,
);

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  let t = lenSq ? ((px - ax) * dx + (py - ay) * dy) / lenSq : 0;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx - px, cy = ay + t * dy - py;
  return Math.hypot(cx, cy);
}

// --- Rasteriser -----------------------------------------------------------
function render(size, { maskable }) {
  const px = new Uint8Array(size * size * 4); // transparent black
  const half = size / 2;
  const radius = size * (14 / VIEW); // matches the SVG rect rx=14
  const glyphScale = maskable ? 0.85 : 1; // maskable: sit inside the safe zone
  const k = (size / VIEW) * glyphScale; // viewBox units -> canvas px
  const strokeHalf = 1.5 * k; // SVG stroke-width 3, half of it

  const set = (x, y, rgb, alpha) => {
    const i = (y * size + x) * 4;
    px[i] = rgb[0]; px[i + 1] = rgb[1]; px[i + 2] = rgb[2]; px[i + 3] = alpha;
  };
  const blend = (x, y, rgb, coverage) => {
    if (coverage <= 0) return;
    const i = (y * size + x) * 4;
    const a = px[i + 3] / 255;
    const outA = coverage + a * (1 - coverage);
    for (let ch = 0; ch < 3; ch++) {
      px[i + ch] = Math.round((rgb[ch] * coverage + px[i + ch] * a * (1 - coverage)) / outA);
    }
    px[i + 3] = Math.round(outA * 255);
  };

  // Background: full-bleed paper for maskable; rounded square otherwise.
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (maskable) { set(x, y, PAPER, 255); continue; }
      const qx = Math.abs(x + 0.5 - half) - (half - radius);
      const qy = Math.abs(y + 0.5 - half) - (half - radius);
      const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
      const inside = Math.min(Math.max(qx, qy), 0);
      const coverage = Math.max(0, Math.min(1, 0.5 - (outside + inside - radius)));
      if (coverage > 0) set(x, y, PAPER, Math.round(coverage * 255));
    }
  }

  // Glyph: only pixels near the strokes need a distance test. Glyph bbox in
  // viewBox space is x 14..50, y ~14.5..46; pad by the stroke half-width.
  const gx0 = Math.max(0, Math.floor(half + (14 - 32) * k - strokeHalf - 1));
  const gx1 = Math.min(size - 1, Math.ceil(half + (50 - 32) * k + strokeHalf + 1));
  const gy0 = Math.max(0, Math.floor(half + (14.5 - 32) * k - strokeHalf - 1));
  const gy1 = Math.min(size - 1, Math.ceil(half + (46 - 32) * k + strokeHalf + 1));
  const segs = SEGMENTS.map(([a, b]) => [
    half + (a[0] - 32) * k, half + (a[1] - 32) * k,
    half + (b[0] - 32) * k, half + (b[1] - 32) * k,
  ]);
  for (let y = gy0; y <= gy1; y++) {
    for (let x = gx0; x <= gx1; x++) {
      let d = Infinity;
      for (const [ax, ay, bx, by] of segs) {
        const dd = distToSegment(x + 0.5, y + 0.5, ax, ay, bx, by);
        if (dd < d) d = dd;
      }
      blend(x, y, ACCENT, Math.max(0, Math.min(1, strokeHalf - d + 0.5)));
    }
  }
  return px;
}

// --- Emit -----------------------------------------------------------------
mkdirSync(OUT, { recursive: true });
const jobs = [
  // Favicon PNGs: same rounded-square renderer as 192/512 (at 16/32 the
  // glyph strokes are sub-pixel and will look muddy; the SVG icon remains
  // the crisp path for browsers that support it).
  [16, false, "icon-16.png"],
  [32, false, "icon-32.png"],
  // Apple touch icon: iOS applies its own corner mask, so render full-bleed
  // opaque paper (the maskable path) instead of transparent rounded corners.
  [180, true, "apple-touch-icon.png"],
  [192, false, "icon-192.png"],
  [512, false, "icon-512.png"],
  // Full-bleed background (no rounding/transparency to crop); glyph corners
  // at 0.85 scale sit well inside the central 80% safe circle.
  [512, true, "icon-maskable-512.png"],
];
for (const [size, maskable, name] of jobs) {
  const png = encodePng(render(size, { maskable }), size);
  writeFileSync(join(OUT, name), png);
  console.log(`${name} ${size}x${size} ${png.length} bytes`);
}
