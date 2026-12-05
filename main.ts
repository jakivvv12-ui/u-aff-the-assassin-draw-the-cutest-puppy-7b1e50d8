import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

// Draw the Cutest Puppy — procedural PNG, pure Node, no dependencies.
// Rendered at 2x and box-downsampled for smooth edges.

const W = 1024;
const H = 1024;
const S = 2; // supersample factor
const RW = W * S;
const RH = H * S;

const buf = new Uint8Array(RW * RH * 4);

type RGB = [number, number, number];

function setPx(x: number, y: number, c: RGB, a = 1) {
  if (x < 0 || y < 0 || x >= RW || y >= RH) return;
  const i = (y * RW + x) * 4;
  if (a >= 1) {
    buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255;
  } else {
    buf[i] = Math.round(buf[i] * (1 - a) + c[0] * a);
    buf[i + 1] = Math.round(buf[i + 1] * (1 - a) + c[1] * a);
    buf[i + 2] = Math.round(buf[i + 2] * (1 - a) + c[2] * a);
    buf[i + 3] = 255;
  }
}

function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB, a = 1, rot = 0) {
  const cos = Math.cos(rot), sin = Math.sin(rot);
  const R = Math.max(rx, ry) + 2;
  for (let y = Math.floor(cy - R); y <= cy + R; y++) {
    for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const dx = x - cx, dy = y - cy;
      const u = (dx * cos + dy * sin) / rx;
      const v = (-dx * sin + dy * cos) / ry;
      if (u * u + v * v <= 1) setPx(x, y, c, a);
    }
  }
}

function circle(cx: number, cy: number, r: number, c: RGB, a = 1) {
  ellipse(cx, cy, r, r, c, a);
}

// Soft radial-shaded ellipse: colour lightens toward (lx,ly) offset.
function shadedEllipse(cx: number, cy: number, rx: number, ry: number, base: RGB, light: RGB, rot = 0) {
  const cos = Math.cos(rot), sin = Math.sin(rot);
  const R = Math.max(rx, ry) + 2;
  for (let y = Math.floor(cy - R); y <= cy + R; y++) {
    for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const dx = x - cx, dy = y - cy;
      const u = (dx * cos + dy * sin) / rx;
      const v = (-dx * sin + dy * cos) / ry;
      const d2 = u * u + v * v;
      if (d2 <= 1) {
        const t = Math.max(0, 1 - Math.sqrt(d2)) * 0.55 + Math.max(0, -v) * 0.25;
        const c: RGB = [
          Math.round(base[0] + (light[0] - base[0]) * Math.min(1, t)),
          Math.round(base[1] + (light[1] - base[1]) * Math.min(1, t)),
          Math.round(base[2] + (light[2] - base[2]) * Math.min(1, t)),
        ];
        setPx(x, y, c);
      }
    }
  }
}

const P = (v: number) => v * S; // design coords (1024 space) -> render coords

// ---- palette ----
const BG_TOP: RGB = [255, 243, 224];
const BG_BOT: RGB = [255, 222, 196];
const FUR: RGB = [250, 214, 165];
const FUR_LIGHT: RGB = [255, 238, 205];
const FUR_DARK: RGB = [176, 116, 64];
const EAR: RGB = [150, 94, 52];
const EAR_IN: RGB = [214, 150, 120];
const CREAM: RGB = [255, 248, 235];
const NOSE: RGB = [74, 48, 44];
const EYE: RGB = [52, 36, 30];
const TONGUE: RGB = [248, 140, 160];
const BLUSH: RGB = [250, 160, 150];
const COLLAR: RGB = [226, 84, 96];
const GOLD: RGB = [246, 196, 80];

// ---- background: warm vertical gradient + soft floor glow ----
for (let y = 0; y < RH; y++) {
  const t = y / RH;
  const c: RGB = [
    Math.round(BG_TOP[0] + (BG_BOT[0] - BG_TOP[0]) * t),
    Math.round(BG_TOP[1] + (BG_BOT[1] - BG_TOP[1]) * t),
    Math.round(BG_TOP[2] + (BG_BOT[2] - BG_TOP[2]) * t),
  ];
  for (let x = 0; x < RW; x++) setPx(x, y, c);
}
ellipse(P(512), P(860), P(360), P(70), [244, 200, 160], 0.55); // floor shadow

// ---- tail (behind body, wagging up on the right) ----
shadedEllipse(P(790), P(640), P(120), P(46), FUR, FUR_LIGHT, -0.7);
ellipse(P(862), P(582), P(42), P(34), CREAM, 1, -0.7); // tail tip

// ---- body: round little loaf ----
shadedEllipse(P(512), P(720), P(250), P(190), FUR, FUR_LIGHT);
ellipse(P(512), P(760), P(150), P(120), CREAM, 0.85); // belly

// ---- paws ----
for (const px of [400, 624]) {
  shadedEllipse(P(px), P(884), P(78), P(44), FUR, FUR_LIGHT);
}

// ---- ears (behind head, big and floppy) ----
shadedEllipse(P(300), P(400), P(95), P(190), EAR, [196, 132, 84], 0.28);
shadedEllipse(P(724), P(400), P(95), P(190), EAR, [196, 132, 84], -0.28);
ellipse(P(316), P(430), P(48), P(120), EAR_IN, 0.8, 0.28);
ellipse(P(708), P(430), P(48), P(120), EAR_IN, 0.8, -0.28);

// ---- head: oversized and round ----
shadedEllipse(P(512), P(430), P(270), P(240), FUR, FUR_LIGHT);

// eye patch spot (left eye)
ellipse(P(408), P(408), P(88), P(80), FUR_DARK, 0.9, -0.15);

// forehead tuft
ellipse(P(512), P(196), P(52), P(34), FUR_LIGHT);
ellipse(P(478), P(206), P(34), P(24), FUR_LIGHT);
ellipse(P(548), P(206), P(34), P(24), FUR_LIGHT);

// ---- muzzle ----
ellipse(P(512), P(540), P(130), P(92), CREAM);
// nose
shadedEllipse(P(512), P(500), P(46), P(34), NOSE, [120, 86, 80]);
ellipse(P(496), P(490), P(14), P(9), [255, 240, 230], 0.85); // nose shine
// mouth: two small arcs under the nose
for (let i = 0; i <= 40; i++) {
  const t = i / 40;
  const ang = Math.PI * (0.15 + 0.7 * t);
  const lx = P(512 - 38) + Math.cos(Math.PI - ang) * P(38);
  const ly = P(534) + Math.sin(ang) * P(26);
  circle(lx, ly, P(4), NOSE);
  const rx2 = P(512 + 38) - Math.cos(Math.PI - ang) * P(38);
  circle(rx2, ly, P(4), NOSE);
}
// tongue peeking out
shadedEllipse(P(512), P(592), P(30), P(38), TONGUE, [255, 190, 200]);
ellipse(P(512), P(576), P(30), P(16), CREAM); // lip line cover

// ---- eyes: big, glossy, pleading ----
for (const ex of [408, 616]) {
  circle(P(ex), P(410), P(46), EYE);
  circle(P(ex), P(410), P(46), [30, 20, 18], 0.35);
  circle(P(ex - 14), P(392), P(15), [255, 255, 255]);
  circle(P(ex + 12), P(424), P(7), [255, 255, 255], 0.9);
}
// eyebrows: tiny raised arcs of worry-cute
for (const bx of [408, 616]) {
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    const ang = Math.PI * (1.08 + 0.84 * t);
    circle(P(bx) + Math.cos(ang) * P(44), P(352) + Math.sin(ang) * P(20), P(5), FUR_DARK);
  }
}

// ---- collar + tag ----
for (let i = 0; i <= 60; i++) {
  const t = i / 60;
  const ang = Math.PI * (0.12 + 0.76 * t);
  circle(P(512) + Math.cos(ang) * P(196), P(640) + Math.sin(ang) * P(58), P(13), COLLAR);
}
circle(P(512), P(714), P(26), GOLD);
circle(P(512), P(714), P(26), [255, 226, 140], 0.4);
ellipse(P(503), P(705), P(8), P(5), [255, 246, 210], 0.9);

// ---- blush cheeks ----
ellipse(P(330), P(520), P(52), P(30), BLUSH, 0.5);
ellipse(P(694), P(520), P(52), P(30), BLUSH, 0.5);
ellipse(P(330), P(520), P(30), P(17), BLUSH, 0.35);
ellipse(P(694), P(520), P(30), P(17), BLUSH, 0.35);

// ---- freckle dots on the muzzle ----
for (const [fx, fy] of [[446, 528], [466, 544], [452, 556], [578, 528], [558, 544], [572, 556]] as const) {
  circle(P(fx), P(fy), P(4), FUR_DARK, 0.55);
}

// ---- paw toes + pink pads ----
for (const px of [400, 624]) {
  ellipse(P(px), P(896), P(26), P(16), [240, 160, 160], 0.75);
  for (const tx of [-38, 0, 38]) {
    ellipse(P(px + tx), P(868), P(11), P(8), [240, 160, 160], 0.7);
  }
}

// ---- floating hearts + sparkles ----
function heart(cx: number, cy: number, s: number, c: RGB, a = 1) {
  circle(P(cx - s * 0.36), P(cy - s * 0.18), P(s * 0.42), c, a);
  circle(P(cx + s * 0.36), P(cy - s * 0.18), P(s * 0.42), c, a);
  for (let y = 0; y <= s * 0.95; y += 1) {
    const half = s * 0.72 * (1 - y / (s * 1.05));
    ellipse(P(cx), P(cy + y * 0.55), P(Math.max(half, 1)), P(3), c, a);
  }
}
heart(180, 210, 46, [244, 120, 140], 0.9);
heart(850, 180, 38, [244, 120, 140], 0.8);
heart(880, 330, 26, [250, 160, 170], 0.75);
function sparkle(cx: number, cy: number, s: number) {
  for (let i = -s; i <= s; i++) {
    const wdt = Math.max(1, s * 0.14 * (1 - Math.abs(i) / s));
    ellipse(P(cx + i), P(cy), P(2), P(wdt), [255, 210, 110], 0.9);
    ellipse(P(cx), P(cy + i), P(wdt), P(2), [255, 210, 110], 0.9);
  }
}
sparkle(140, 430, 22);
sparkle(896, 500, 18);
sparkle(240, 120, 15);

// ---- downsample 2x ----
const out = new Uint8Array(W * H * 4);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4;
    for (let ch = 0; ch < 4; ch++) {
      let sum = 0;
      for (let dy = 0; dy < S; dy++)
        for (let dx = 0; dx < S; dx++)
          sum += buf[((y * S + dy) * RW + (x * S + dx)) * 4 + ch];
      out[o + ch] = Math.round(sum / (S * S));
    }
  }
}

// ---- PNG encode (RGBA, filter 0) ----
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = crcTable[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const len = new Uint8Array(4);
  new DataView(len.buffer).setUint32(0, data.length);
  const td = new Uint8Array(4 + data.length);
  for (let i = 0; i < 4; i++) td[i] = type.charCodeAt(i);
  td.set(data, 4);
  const crc = new Uint8Array(4);
  new DataView(crc.buffer).setUint32(0, crc32(td));
  const all = new Uint8Array(4 + td.length + 4);
  all.set(len, 0); all.set(td, 4); all.set(crc, 4 + td.length);
  return all;
}
const ihdr = new Uint8Array(13);
const dv = new DataView(ihdr.buffer);
dv.setUint32(0, W); dv.setUint32(4, H);
ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
const raw = new Uint8Array(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 4)] = 0;
  raw.set(out.subarray(y * W * 4, (y + 1) * W * 4), y * (1 + W * 4) + 1);
}
const idat = deflateSync(raw, { level: 9 });
const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
const parts = [sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", new Uint8Array(0))];
const png = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
let off = 0;
for (const p of parts) { png.set(p, off); off += p.length; }

const dir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/entry.png`, png);
