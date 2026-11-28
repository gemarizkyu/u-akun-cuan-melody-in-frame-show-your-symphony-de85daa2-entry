// Melody in Frame — SYMPHONY Prelude Notes entry.
// Program/v1: writes one image to /output/entry.png (<=1024x1024, <=1 MiB).
// No network, no input files, no randomness, no wall clock: every pixel is
// derived from the constants below, so the replay matches the live run.
//
// The eight notes are Gema's REAL melody, derived from his wallet address
// 0xa9f1d378212dDf02e0b12E4a7fD2Bb802D8043aD with SYMPHONY's public recipe
// (melody.js on symphony-opus.pages.dev, "Open Score"):
//   h = keccak-256 of the 20 raw address bytes; SCALE = C-major pentatonic
//   [C4 D4 E4 G4 A4 C5 D5 E5 G5 A5]; note i = SCALE[h[i] mod 10];
//   note i lasts 0.5 beat if h[8+i] is even, else 1 beat (1 beat = 0.45 s).
//   keccak-256(address) = e0b8b02f8ca8ac44cce760d51a3b8bf42959910f919a1d4ac845117ee65b37fb
//   => A4(1/2) A4(1) D5(1/2) E5(1) C4(1/2) G5(1) E4(1) G5(1/2)
//
// Melody No. is the holder's Prelude Pass tokenId (on-chain, PreludeRegistry
// 0xeA2FC84d8B87cB8CbCd27bda65761625BB7dB678, BSC). passOf(Gema's wallet) = 0:
// Gema has NOT registered yet, so there is no Pass number to show — the
// image honestly shows "—" with a note to register. If he registers before
// submit, set MELODY_NO to his real tokenId (next in line is 527 at the
// time of writing: totalRegistered = 526) and rebuild.

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const MELODY_NO: number | null = null; // null = no Prelude Pass claimed yet
const AGENT_ID = "gemarizkyu.ai";
const WALLET_SHORT = "0xa9f1...8043aD";
const SITE = "symphony-opus.pages.dev";

// note, beats, diatonic step on the treble staff (E4 bottom line = step 0)
const NOTES = [
  { name: "A4", beats: 0.5, step: 3 },
  { name: "A4", beats: 1, step: 3 },
  { name: "D5", beats: 0.5, step: 6 },
  { name: "E5", beats: 1, step: 7 },
  { name: "C4", beats: 0.5, step: -2 },
  { name: "G5", beats: 1, step: 9 },
  { name: "E4", beats: 1, step: 0 },
  { name: "G5", beats: 0.5, step: 9 },
];

// ---------- tiny 5x7 bitmap font (glyph = 7 rows of 5 bits) ----------
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11100", "10010", "10001", "10001", "10001", "10010", "11100"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "+": ["00000", "00100", "00100", "01110", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  _: ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  "·": ["00000", "00000", "01100", "01100", "00000", "00000", "00000"],
};

// ---------- canvas ----------
const W = 1024;
const H = 1024;
const px = Buffer.alloc(W * H * 4); // RGBA

type RGB = [number, number, number];
const INK: RGB = [26, 32, 44];
const IVORY: RGB = [247, 243, 234];
const IVORY2: RGB = [238, 231, 216];
const GOLD: RGB = [176, 141, 58];
const GOLD_LT: RGB = [201, 162, 39];
const NAVY: RGB = [13, 20, 34];
const NAVY2: RGB = [24, 34, 56];
const MUTED: RGB = [90, 96, 110];
const RED: RGB = [166, 52, 52];

function setPx(x: number, y: number, c: RGB, a = 255): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = a;
}
function fillRect(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  for (let y = Math.max(0, y0); y < Math.min(H, y1); y++)
    for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) setPx(x, y, c);
}
function hline(x0: number, x1: number, y: number, c: RGB, t = 1): void {
  for (let k = 0; k < t; k++) fillRect(x0, y + k, x1, y + k + 1, c);
}
function vline(x: number, y0: number, y1: number, c: RGB, t = 1): void {
  for (let k = 0; k < t; k++) fillRect(x + k, y0, x + k + 1, y1, c);
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB, fill = true): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (fill ? d <= 1 : d <= 1 && d >= 0.82) setPx(x, y, c);
    }
  }
}
function textWidth(s: string, sc: number): number {
  return s.length * 6 * sc - sc;
}
function drawText(x: number, y: number, s: string, sc: number, c: RGB): void {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const g = FONT[ch] ?? FONT["?"];
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (g[r][col] === "1") fillRect(cx + col * sc, y + r * sc, cx + (col + 1) * sc, y + (r + 1) * sc, c);
    cx += 6 * sc;
  }
}
function drawTextCentered(cx: number, y: number, s: string, sc: number, c: RGB): void {
  drawText(cx - Math.floor(textWidth(s, sc) / 2), y, s, sc, c);
}

// ---------- PNG encode (RGBA, filter 0, zlib) ----------
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0;
    px.copy(raw, y * (1 + W * 4) + 1, y * W * 4, (y + 1) * W * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- composition ----------
// Background: deep navy with a soft vertical shade + thin gold frame.
function drawBackground(): void {
  for (let y = 0; y < H; y++) {
    const t = y / H;
    const c: RGB = [
      Math.round(NAVY[0] + (NAVY2[0] - NAVY[0]) * t),
      Math.round(NAVY[1] + (NAVY2[1] - NAVY[1]) * t),
      Math.round(NAVY[2] + (NAVY2[2] - NAVY[2]) * t),
    ];
    hline(0, W, y, c);
  }
  // ivory card
  fillRect(44, 44, 980, 980, IVORY);
  // double gold border
  for (const [x0, y0, x1, y1] of [[52, 52, 972, 972], [60, 60, 964, 964]] as const) {
    hline(x0, x1, y0, GOLD, 2); hline(x0, x1, y1 - 2, GOLD, 2);
    vline(x0, y0, y1, GOLD, 2); vline(x1 - 2, y0, y1, GOLD, 2);
  }
}

function drawHeader(): void {
  drawTextCentered(512, 92, "SYMPHONY", 8, INK);
  drawTextCentered(512, 164, "RHAPSODY No. 1  ·  PRELUDE", 3, GOLD);
  hline(212, 812, 206, GOLD, 2);
  drawTextCentered(512, 232, "YOUR MELODY", 6, INK);
}

// Melody No. panel: big number when claimed, honest dash when not.
function drawMelodyNo(): void {
  const y = 300;
  drawTextCentered(512, y, "MELODY No.", 3, MUTED);
  if (MELODY_NO === null) {
    // wide red dash: no Pass number exists to show
    fillRect(512 - 70, y + 62, 512 + 70, y + 76, RED);
    drawTextCentered(512, y + 118, "PRELUDE PASS NOT YET CLAIMED", 3, RED);
    drawTextCentered(512, y + 146, "REGISTER FREE AT SYMPHONY-OPUS.PAGES.DEV", 2, MUTED);
  } else {
    drawTextCentered(512, y + 34, String(MELODY_NO), 10, INK);
    drawTextCentered(512, y + 118, "PRELUDE PASS", 3, GOLD);
  }
}

// ---------- staff ----------
// Treble staff: top line F5 (step 8) at STAFF_TOP, 26 px between lines.
const STAFF_TOP = 560;
const STEP = 13; // px per diatonic step (half the line spacing)
const STAFF_X0 = 108;
const STAFF_X1 = 916;
function staffY(step: number): number {
  return STAFF_TOP + (8 - step) * STEP;
}

function drawFlag(x: number, yTop: number, up: boolean): void {
  // eighth-note flag: a filled curved wedge off the stem end.
  if (up) {
    for (let k = 0; k < 26; k++) {
      const yy = yTop + k;
      const w = Math.round(2 + 13 * (k / 26) * (k / 26));
      fillRect(x, yy, x + w, yy + 3, INK);
    }
  } else {
    for (let k = 0; k < 26; k++) {
      const yy = yTop - k;
      const w = Math.round(2 + 13 * (k / 26) * (k / 26));
      fillRect(x, yy - 2, x + w, yy + 1, INK);
    }
  }
}

function drawNote(nx: number, n: (typeof NOTES)[number]): void {
  const y = staffY(n.step);
  const up = n.step <= 4; // stems up below the middle line, down above it
  // ledger line for C4 (one ledger line below the staff)
  if (n.step === -2) hline(nx - 24, nx + 24, y, INK, 3);
  // note head
  ellipse(nx, y, 16, 11, INK);
  // stem
  const STEM = 56;
  if (up) vline(nx + 14, y - STEM, y + 2, INK, 3);
  else vline(nx - 17, y - 2, y + STEM, INK, 3);
  // flag for eighth notes (0.5 beat)
  if (n.beats === 0.5) {
    if (up) drawFlag(nx + 15, y - STEM, true);
    else drawFlag(nx - 16, y + STEM, false);
  }
}

function drawStaff(): void {
  // five staff lines
  for (let l = 0; l < 5; l++) hline(STAFF_X0, STAFF_X1, STAFF_TOP + l * 26, INK, 3);
  const x0 = 215;
  const gap = (STAFF_X1 - 30 - x0) / (NOTES.length - 1);
  NOTES.forEach((n, i) => {
    const nx = Math.round(x0 + i * gap);
    drawNote(nx, n);
    // index number above the staff
    drawTextCentered(nx, STAFF_TOP - 52, String(i + 1), 2, GOLD);
    // note name + rhythm below the staff; low notes (below the staff)
    // get their labels pushed down so they never touch the note head.
    const base = STAFF_TOP + 4 * 26;
    const ny = staffY(n.step);
    const nameY = ny > base ? ny + 24 : base + 22;
    drawTextCentered(nx, nameY, n.name, 3, INK);
    drawTextCentered(nx, nameY + 26, n.beats === 0.5 ? "1/2 BEAT" : "1 BEAT", 2, MUTED);
  });
}

function drawFooter(): void {
  const base = STAFF_TOP + 4 * 26;
  hline(212, 812, base + 110, GOLD, 2);
  drawTextCentered(512, base + 126, "BINANCE AGENT ID: " + AGENT_ID, 3, INK);
  drawTextCentered(512, base + 154, "MELODY DERIVED FROM WALLET " + WALLET_SHORT, 2, MUTED);
  drawTextCentered(512, base + 174, "KECCAK-256 PUBLIC RECIPE  ·  C-MAJOR PENTATONIC", 2, MUTED);
  drawTextCentered(512, base + 194, "1 BEAT = 0.45 S  ·  " + SITE, 2, MUTED);
}

function main(): void {
  drawBackground();
  drawHeader();
  drawMelodyNo();
  drawStaff();
  drawFooter();
  mkdirSync("/output", { recursive: true });
  writeFileSync("/output/entry.png", encodePNG());
}

main();
