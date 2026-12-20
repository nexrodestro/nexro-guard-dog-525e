// World's Worst Guard Dog: wordless sight gag, drawn programmatically.
// Butler-service role reversal: the guard dog proudly lifts the cookie-jar
// lid like a trophy and presents the raccoon burglar with a ta-da gesture.
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const W = 1024, H = 1024, SS = 2, SW = W * SS, SH = H * SS;
const buf = new Uint8Array(SW * SH * 3);
type RGB = [number, number, number];
const hex = (s: string): RGB => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
function put(x: number, y: number, c: RGB) {
  if (x < 0 || y < 0 || x >= SW || y >= SH) return;
  const i = (y * SW + x) * 3; buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
}
function scan(x0: number, y0: number, x1: number, y1: number, c: RGB, inside: (x: number, y: number) => boolean) {
  const ax = Math.max(0, Math.floor(x0 * SS)), bx = Math.min(SW - 1, Math.ceil(x1 * SS));
  const ay = Math.max(0, Math.floor(y0 * SS)), by = Math.min(SH - 1, Math.ceil(y1 * SS));
  for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++)
    if (inside(x / SS, y / SS)) put(x, y, c);
}
const INK = hex("#3b2416");
function ellipse(cx: number, cy: number, rx: number, ry: number, col: string, rot = 0, outline = 0) {
  const c = hex(col), co = Math.cos(rot), si = Math.sin(rot), r = Math.max(rx, ry) + outline + 2;
  if (outline) ellipse(cx, cy, rx + outline, ry + outline, "#3b2416", rot, 0);
  scan(cx - r, cy - r, cx + r, cy + r, c, (x, y) => {
    const dx = x - cx, dy = y - cy, u = (dx * co + dy * si) / rx, v = (-dx * si + dy * co) / ry;
    return u * u + v * v <= 1;
  });
}
const circle = (cx: number, cy: number, r: number, col: string, o = 0) => ellipse(cx, cy, r, r, col, 0, o);
function capsule(x1: number, y1: number, x2: number, y2: number, w: number, col: string, outline = 0) {
  if (outline) capsule(x1, y1, x2, y2, w + outline * 2, "#3b2416", 0);
  const c = hex(col), r = w / 2 + 2, dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy || 1;
  scan(Math.min(x1, x2) - r, Math.min(y1, y2) - r, Math.max(x1, x2) + r, Math.max(y1, y2) + r, c, (x, y) => {
    let t = ((x - x1) * dx + (y - y1) * dy) / L2; t = Math.max(0, Math.min(1, t));
    const px = x1 + t * dx - x, py = y1 + t * dy - y;
    return px * px + py * py <= (w / 2) * (w / 2);
  });
}
function poly(pts: [number, number][], col: string) {
  const c = hex(col);
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  scan(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), c, (x, y) => {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  });
}
function rrect(x: number, y: number, w: number, h: number, r: number, col: string, outline = 0) {
  if (outline) rrect(x - outline, y - outline, w + outline * 2, h + outline * 2, r + outline, "#3b2416", 0);
  const c = hex(col);
  scan(x, y, x + w, y + h, c, (px, py) => {
    const qx = Math.max(x + r - px, px - (x + w - r), 0), qy = Math.max(y + r - py, py - (y + h - r), 0);
    return qx * qx + qy * qy <= r * r && px >= x && px <= x + w && py >= y && py <= y + h;
  });
}
function arc(cx: number, cy: number, r: number, a0: number, a1: number, w: number, col: string) {
  const steps = 40; let prev: [number, number] | null = null;
  for (let i = 0; i <= steps; i++) {
    const a = a0 + (a1 - a0) * (i / steps);
    const p: [number, number] = [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    if (prev) capsule(prev[0], prev[1], p[0], p[1], w, col);
    prev = p;
  }
}
function star(cx: number, cy: number, r: number, col: string) {
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
    pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
  }
  poly(pts, col);
}
function cookie(cx: number, cy: number, r: number) {
  circle(cx, cy, r, "#d99a4e", 4);
  for (const [dx, dy] of [[-0.4, -0.2], [0.3, -0.45], [0.45, 0.3], [-0.15, 0.45], [0.05, 0.05]] as const)
    circle(cx + dx * r, cy + dy * r, r * 0.16, "#5a3418");
}
function sparkle(cx: number, cy: number, r: number, col = "#f4b942") {
  poly([[cx, cy - r], [cx + r * 0.25, cy - r * 0.25], [cx + r, cy], [cx + r * 0.25, cy + r * 0.25],
        [cx, cy + r], [cx - r * 0.25, cy + r * 0.25], [cx - r, cy], [cx - r * 0.25, cy - r * 0.25]], col);
}

// ---- room ----
rrect(0, 0, W, H, 0, "#ffe3b3");
circle(360, 430, 360, "#ffefc9");                 // soft backdrop halo behind dog
rrect(0, 880, W, 144, 0, "#c97b4a");              // floor
capsule(0, 880, W, 880, 10, "#3b2416");
for (const x of [120, 360, 600, 840]) capsule(x, 1024, x + 90, 880, 6, "#a85f36");
// window hint, top-left, no lettering
rrect(56, 56, 190, 220, 18, "#bfe3ea", 7);
capsule(151, 56, 151, 276, 8, "#3b2416"); capsule(56, 166, 246, 166, 8, "#3b2416");
circle(105, 105, 26, "#ffd23f", 4);

// ---- counter (right) ----
rrect(560, 590, 464, 300, 10, "#1f7a6d", 7);
rrect(540, 556, 484, 52, 14, "#f7ead2", 7);       // counter top slab
rrect(610, 650, 150, 190, 12, "#17685c", 6);
rrect(810, 650, 150, 190, 12, "#17685c", 6);
circle(735, 745, 10, "#ffd23f", 3); circle(835, 745, 10, "#ffd23f", 3);

// ---- cookie jar on counter, lid removed ----
rrect(648, 392, 168, 168, 26, "#cdeef5", 7);
ellipse(732, 398, 84, 20, "#eaf7fa", 0, 6);
cookie(690, 470, 34); cookie(758, 500, 38); cookie(712, 532, 30); cookie(772, 448, 28);
cookie(700, 392, 30); cookie(762, 386, 32);       // cookies mounded at rim
capsule(672, 430, 672, 520, 12, "#ffffff");       // glass shine

// ---- raccoon burglar on counter ----
arc(958, 520, 62, -2.4, 0.9, 44, "#6b7a8d");      // striped tail curl
arc(958, 520, 62, -1.7, -1.1, 46, "#3b4756");
arc(958, 520, 62, -0.4, 0.2, 46, "#3b4756");
ellipse(884, 478, 62, 74, "#8d99ae", 0.15, 6);    // body
ellipse(884, 505, 40, 48, "#dfe6ee", 0.15);       // belly
poly([[838, 330], [858, 272], [888, 322]], "#8d99ae"); // ears
poly([[902, 322], [934, 272], [946, 334]], "#8d99ae");
poly([[850, 322], [860, 292], [876, 318]], "#f2b8c6");
poly([[912, 318], [928, 292], [934, 326]], "#f2b8c6");
circle(892, 368, 62, "#aeb9c8", 6);               // head
ellipse(892, 398, 40, 30, "#f4f6f8");             // muzzle
ellipse(892, 362, 64, 26, "#3b4756", -0.06);      // burglar mask band
circle(868, 362, 13, "#ffffff"); circle(916, 362, 13, "#ffffff");
circle(872, 366, 6.5, "#1c2430"); circle(920, 366, 6.5, "#1c2430"); // smug side-glance
capsule(850, 344, 884, 352, 8, "#1c2430");        // smug brows
capsule(900, 352, 934, 344, 8, "#1c2430");
ellipse(892, 390, 11, 8, "#1c2430");              // nose
arc(892, 398, 22, 0.25, Math.PI - 0.25, 7, "#1c2430"); // pleased grin
circle(838, 398, 13, "#f2a0a8"); circle(946, 398, 13, "#f2a0a8");
// sack overflowing beside raccoon
ellipse(952, 540, 52, 42, "#b08954", 0, 6);
ellipse(952, 506, 34, 14, "#8a683c", 0, 5);
capsule(924, 516, 980, 516, 10, "#7c2d12");         // sack tie rope
circle(952, 516, 11, "#7c2d12", 4);
cookie(930, 492, 24); cookie(968, 488, 26);
capsule(838, 470, 812, 512, 30, "#8d99ae", 5);    // arm reaching to jar cookies
circle(808, 518, 20, "#6b7a8d", 5);
cookie(800, 486, 26);                             // cookie in paw
capsule(930, 462, 958, 408, 30, "#8d99ae", 5);    // waving arm
circle(962, 398, 22, "#6b7a8d", 5);
for (const [dx, dy] of [[-16, -26], [2, -32], [20, -24]] as const)
  capsule(962, 398, 962 + dx, 398 + dy, 13, "#6b7a8d", 3); // waving toes
ellipse(852, 556, 30, 14, "#6b7a8d", 0, 5);       // feet on counter
ellipse(922, 556, 30, 14, "#6b7a8d", 0, 5);

// ---- guard dog, proud butler ----
arc(96, 700, 90, -1.2, 1.5, 16, "#d98a3d");       // wag motion arcs
arc(70, 700, 120, -1.0, 1.3, 14, "#d98a3d");
capsule(196, 760, 118, 660, 52, "#f2a541", 6);    // tail up wagging
circle(112, 652, 30, "#f7c873", 6);
ellipse(250, 920, 86, 34, "#f2a541", 0, 6);       // feet
ellipse(452, 920, 86, 34, "#f2a541", 0, 6);
for (const fx of [216, 258, 418, 460]) capsule(fx, 900, fx, 936, 7, "#3b2416");
ellipse(352, 700, 168, 212, "#f2a541", 0, 7);     // body, chest out
ellipse(376, 726, 104, 156, "#ffe9c4");           // cream chest/belly
// raised arm holding jar lid like a trophy
capsule(478, 596, 606, 330, 66, "#f2a541", 6);
circle(612, 318, 40, "#f7c873", 6);               // paw
ellipse(640, 262, 92, 34, "#c7431f", -0.18, 7);   // jar lid rim band
ellipse(640, 244, 96, 40, "#e4572e", -0.18, 7);   // jar lid held high
circle(640, 212, 24, "#ffd23f", 6);               // lid knob, centered
capsule(640, 232, 640, 244, 14, "#c7431f", 4);
sparkle(548, 196, 26); sparkle(742, 176, 20); sparkle(700, 300, 16);
// ta-da presenting arm toward raccoon
capsule(486, 668, 640, 560, 62, "#f2a541", 6);
circle(652, 552, 42, "#f7c873", 6);
for (const [dx, dy] of [[34, -22], [44, 2], [34, 26]] as const)
  capsule(652, 552, 652 + dx, 552 + dy, 20, "#f7c873", 4); // open presenting toes
// butler towel draped over presenting arm
poly([[560, 612], [622, 566], [648, 640], [588, 692]], "#ffffff");
capsule(560, 612, 588, 692, 6, "#3b2416"); capsule(622, 566, 648, 640, 6, "#3b2416");
capsule(588, 692, 648, 640, 6, "#3b2416");
capsule(576, 656, 636, 604, 10, "#2a9d8f"); capsule(584, 676, 644, 624, 10, "#e4572e"); // towel stripes
// head
ellipse(196, 372, 58, 118, "#b5651d", 0.35, 7);    // floppy ears
ellipse(508, 372, 58, 118, "#b5651d", -0.35, 7);
circle(352, 356, 158, "#f2a541", 7);              // head
ellipse(352, 238, 96, 52, "#f7c873");             // forehead sheen
ellipse(352, 436, 104, 78, "#ffe9c4");            // muzzle
circle(238, 430, 30, "#f49b7a"); circle(466, 430, 30, "#f49b7a"); // cheeks
arc(282, 338, 34, Math.PI * 1.08, Math.PI * 1.92, 13, "#3b2416"); // closed proud eyes
arc(422, 338, 34, Math.PI * 1.08, Math.PI * 1.92, 13, "#3b2416");
arc(282, 292, 38, Math.PI * 1.15, Math.PI * 1.85, 11, "#8a4f16"); // raised brows
arc(422, 292, 38, Math.PI * 1.15, Math.PI * 1.85, 11, "#8a4f16");
ellipse(352, 404, 40, 30, "#3b2416");             // nose
circle(338, 394, 10, "#ffffff");                  // nose shine
ellipse(352, 472, 72, 44, "#7c2d12", 0, 6);       // open grin
rrect(300, 438, 104, 30, 10, "#ffffff", 5);        // teeth
capsule(352, 440, 352, 466, 6, "#3b2416");
ellipse(352, 502, 38, 30, "#f27d8c", 0, 5);       // tongue lolling
capsule(352, 484, 352, 520, 6, "#c94f63");
// guard collar + star badge
arc(352, 486, 128, 0.35, Math.PI - 0.35, 34, "#d62828");
circle(352, 618, 34, "#ffd23f", 6);
star(352, 618, 24, "#f4a259");
sparkle(150, 520, 20); sparkle(560, 452, 18);
cookie(600, 880, 26); cookie(664, 916, 22);       // crumb trail cookies on floor
circle(560, 920, 8, "#d99a4e"); circle(716, 884, 8, "#d99a4e");

// ---- downsample + PNG encode (no deps) ----
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  for (let x = 0; x < W; x++) {
    for (let ch = 0; ch < 3; ch++) {
      let s = 0;
      for (let dy = 0; dy < SS; dy++) for (let dx = 0; dx < SS; dx++)
        s += buf[((y * SS + dy) * SW + x * SS + dx) * 3 + ch];
      raw[y * (1 + W * 3) + 1 + x * 3 + ch] = Math.round(s / (SS * SS));
    }
  }
}
const CRC_T = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (const byte of b) c = CRC_T[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);
const out = process.env.ENTRY_OUTPUT ?? "/output/entry.png";
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, png);
console.log(`wrote ${out} ${png.length} bytes ${W}x${H}`);
