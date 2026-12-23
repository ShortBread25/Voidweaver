// @ts-nocheck
// Bespoke Chapter 3 boss models (unit space: body radius ~ 1, canvas already translated & scaled)
import { hexA } from './creature';

const T = Math.PI * 2;
const W = '#ffffff';
type C = CanvasRenderingContext2D;

const glow = (c: C, x: number, y: number, r: number, col: string, a = 0.5) => {
  const prev = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter';
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, hexA(col, a)); g.addColorStop(1, hexA(col, 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, T); c.fill(); c.globalCompositeOperation = prev;
};
const disc = (c: C, x: number, y: number, r: number, fill?: string | null, stroke?: string, lw = 0.03) => {
  c.beginPath(); c.arc(x, y, r, 0, T); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
};
const ell = (c: C, x: number, y: number, rx: number, ry: number, rot: number, fill?: string | null, stroke?: string, lw = 0.03, a0 = 0, a1 = T) => {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, a0, a1); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
};
const poly = (c: C, pts: number[][], fill?: string | null, stroke?: string, lw = 0.03, close = true) => {
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (close) c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
};
const line = (c: C, pts: number[][], col: string, w = 0.04) => poly(c, pts, null, col, w, false);
const eyeAt = (c: C, x: number, y: number, r: number, col: string, flash: number) => { ell(c, x, y, r, r * 0.55, 0, flash > 0 ? W : hexA(col, 0.95)); ell(c, x, y, r * 0.2, r * 0.5, 0, '#000'); };
const sr = (s: number) => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };

export const MODELS3 = {
  // ===== 25 Riftwarden Anathema — a torn gate with a chained, bleeding eye
  b25: (c: C, a: string, b: string, t: number, o: any) => {
    glow(c, 0, 0, 4.2, a, 0.18 + o.atk * 0.2);
    // two arched pillars
    for (const s of [-1, 1]) {
      poly(c, [[s * 1.1, 2.6], [s * 1.9, 2.6], [s * 2.2, -0.6], [s * 1.5, -2.2], [s * 0.9, -2.5], [s * 1.0, -1.0]], o.flash > 0 ? W : '#12040a', a, 0.05);
      for (let i = 0; i < 5; i++) line(c, [[s * 1.25, 2.1 - i * 0.9], [s * 1.8, 1.9 - i * 0.9]], hexA(a, 0.5), 0.03);
    }
    ell(c, 0, -2.3, 1.3, 0.55, 0, null, a, 0.05, Math.PI, T);
    // the rift between
    const open = 0.55 + 0.45 * o.unf;
    poly(c, [[0, -2.2], [0.7 * open, -0.8], [0.35 * open, 0.2], [0.8 * open, 1.4], [0, 2.5], [-0.8 * open, 1.4], [-0.35 * open, 0.2], [-0.7 * open, -0.8]], '#000', hexA(a, 0.9), 0.04);
    glow(c, 0, 0.1, 1.8, a, 0.45);
    eyeAt(c, 0, 0.1, 0.62 * open, a, o.flash);
    for (let i = 0; i < 10; i++) { const ph = t * 0.6 + i * 0.63; const y = ((ph % 1) * 4.6) - 2.3; disc(c, Math.sin(i * 7.3 + t) * 0.3, y, 0.05, hexA(W, 0.8)); }
    // chains
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const x = s * (2.3 + k * 0.28), y = 0.2 + Math.sin(t * 2 + k + s) * 0.12 + k * 0.1; ell(c, x, y, 0.13, 0.08, k * 0.5, null, hexA(a, 0.8), 0.03); }
  },
  // ===== 26 The Echo Behemoth — a sonar-whale made of expanding wavefronts
  b26: (c: C, a: string, b: string, t: number, o: any) => {
    glow(c, 0, 0, 4.4, a, 0.2 + o.atk * 0.2);
    for (let i = 0; i < 6; i++) { const k = ((t * 0.35 + i / 6) % 1); ell(c, 0, 0.3, 1.4 + k * 3, 0.8 + k * 1.6, 0, null, hexA(a, 0.55 * (1 - k)), 0.04 * (1 - k * 0.5)); }
    // body
    const tail = Math.sin(t * 1.6) * 0.3;
    poly(c, [[-1.8, -0.3], [-1.2, -1.2], [0.2, -1.5], [1.6, -0.9], [2.4, 0.1 + tail], [3.3, -0.7 + tail], [3.0, 0.4 + tail], [3.4, 1.2 + tail], [2.3, 0.7 + tail], [1.2, 1.4], [-0.4, 1.6], [-1.6, 1.0]], o.flash > 0 ? W : '#021418', a, 0.05);
    // gaping maw with teeth
    const jaw = 0.25 + 0.5 * o.atk;
    poly(c, [[-1.8, -0.3], [-3.0, -0.1 - jaw * 0.2], [-1.6, 0.4 + jaw]], '#000', a, 0.04);
    for (let i = 0; i < 7; i++) { const x = -1.8 - i * 0.16; poly(c, [[x, -0.25 + i * 0.07], [x - 0.07, 0.0 + i * 0.07], [x + 0.07, 0.0 + i * 0.07]], W, null); }
    eyeAt(c, -0.8, -0.55, 0.3, a, o.flash);
    for (let i = 0; i < 9; i++) { const x = -0.6 + i * 0.3; line(c, [[x, -1.4], [x, -1.4 - 0.2 - 0.25 * Math.abs(Math.sin(t * 3 + i))]], hexA(a, 0.8), 0.03); }
    for (let i = 0; i < 5; i++) disc(c, 0.3 + i * 0.4, 0.2 + Math.sin(t * 2 + i) * 0.15, 0.08, hexA(a, 0.9));
  },
  // ===== 27 Surveyor of Ruin — a geometric compass-spider with a triangle eye
  b27: (c: C, a: string, b: string, t: number, o: any) => {
    glow(c, 0, 0, 4, a, 0.16);
    ell(c, 0, 0, 3.4, 3.4, 0, null, hexA(a, 0.18), 0.015); ell(c, 0, 0, 2.2, 2.2, 0, null, hexA(a, 0.18), 0.015);
    for (let i = 0; i < 12; i++) { const an = (i / 12) * T; line(c, [[Math.cos(an) * 3.3, Math.sin(an) * 3.3], [Math.cos(an) * 3.55, Math.sin(an) * 3.55]], hexA(a, 0.6), 0.03); }
    const ext = 0.6 + 0.4 * o.unf;
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1, k = i >> 1; const an = -Math.PI / 2 + side * (0.5 + k * 0.55) + Math.sin(t * 1.4 + i) * 0.04;
      const kx = Math.cos(an) * 2.6 * ext, ky = Math.sin(an) * 2.2 * ext - 0.6; const fx = Math.cos(an) * 3.7 * ext, fy = Math.sin(an) * 1.4 * ext + 2.0 + k * 0.1;
      line(c, [[Math.cos(an) * 0.6, Math.sin(an) * 0.5], [kx, ky], [fx, fy]], '#2a2208', 0.2); line(c, [[Math.cos(an) * 0.6, Math.sin(an) * 0.5], [kx, ky], [fx, fy]], a, 0.05);
      disc(c, kx, ky, 0.1, '#000', a, 0.03); line(c, [[fx, fy], [fx + (side) * 0.1, fy + 0.5]], W, 0.03);
    }
    poly(c, [[0, -1.5], [1.35, 0.9], [-1.35, 0.9]], o.flash > 0 ? W : '#17130a', a, 0.05);
    poly(c, [[0, -0.9], [0.8, 0.5], [-0.8, 0.5]], null, hexA(a, 0.6), 0.025);
    eyeAt(c, 0, 0, 0.5 + o.atk * 0.1, a, o.flash); glow(c, 0, 0, 1.2, a, 0.4);
    // measuring beam
    const sw = Math.sin(t * 0.8) * 0.6; line(c, [[0, 0], [Math.sin(sw) * 5, Math.cos(sw) * 5]], hexA(a, 0.25 + o.atk * 0.4), 0.03);
  },
  // ===== 28 Nyx-Reliquary — a hooded shroud holding a stolen lantern of light
  b28: (c: C, a: string, b: string, t: number, o: any) => {
    glow(c, 0, 0.2, 4.4, a, 0.16 + o.atk * 0.15);
    for (let i = 0; i < 9; i++) { const x = -2.4 + i * 0.6; const w = Math.sin(t * 1.5 + i) * 0.25; poly(c, [[x - 0.3, 0.5], [x + 0.3, 0.5], [x + w, 3.0 + (i % 3) * 0.35]], o.flash > 0 ? W : '#0a0418', hexA(a, 0.6), 0.02); }
    poly(c, [[-2.3, 1.2], [-1.4, -1.0], [-0.7, -2.0], [0, -2.5], [0.7, -2.0], [1.4, -1.0], [2.3, 1.2], [1.0, 0.6], [0, 1.4], [-1.0, 0.6]], o.flash > 0 ? W : '#0c0522', a, 0.05);
    ell(c, 0, -1.15, 0.8, 0.95, 0, '#000', hexA(a, 0.6), 0.03);
    for (const s of [-1, 1]) { ell(c, s * 0.3, -1.2, 0.17, 0.07, s * 0.25, hexA(a, 0.95)); }
    // lantern chest
    const pulse = 0.8 + 0.2 * Math.sin(t * 3);
    glow(c, 0, 0.2, 1.6 * pulse, '#fff4c8', 0.8); disc(c, 0, 0.2, 0.3, '#fff9e0', hexA('#ffe27a', 0.9), 0.04);
    for (let i = 0; i < 8; i++) { const an = t * 0.8 + (i / 8) * T; line(c, [[Math.cos(an) * 0.4, 0.2 + Math.sin(an) * 0.4], [Math.cos(an) * 0.9, 0.2 + Math.sin(an) * 0.9]], hexA('#ffe27a', 0.7), 0.02); }
    for (const s of [-1, 1]) { const ext = 0.7 + 0.3 * o.unf; line(c, [[s * 1.2, -0.2], [s * 2.2 * ext, 0.6], [s * 2.8 * ext, -0.3 + Math.sin(t * 2) * 0.2]], '#0c0522', 0.28); disc(c, s * 2.8 * ext, -0.3 + Math.sin(t * 2) * 0.2, 0.12, null, a, 0.03); }
  },
  // ===== 29 The Hollow Twin — a glitching pink forgery of the Voidweaver's silhouette
  b29: (c: C, a: string, b: string, t: number, o: any) => {
    glow(c, 0, 0, 4.2, a, 0.2 + o.atk * 0.2);
    const gl = sr(Math.floor(t * 8)) > 0.86 ? (sr(Math.floor(t * 8) + 3) - 0.5) * 0.5 : 0;
    c.save(); c.translate(gl, 0);
    const ext = 0.6 + 0.4 * o.unf;
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1, k = i >> 1; const an = -Math.PI / 2 + side * (0.45 + k * 0.5);
      const kx = Math.cos(an) * 2.6 * ext, ky = -0.9 + Math.sin(an) * 1.1; const fx = Math.cos(an) * 3.8 * ext, fy = 1.6 + k * 0.28 + Math.sin(t * 2 + i) * 0.08;
      line(c, [[Math.cos(an) * 0.7, Math.sin(an) * 0.7], [kx, ky], [fx, fy]], '#050309', 0.22); line(c, [[Math.cos(an) * 0.7, Math.sin(an) * 0.7], [kx, ky], [fx, fy]], hexA(a, 0.8), 0.05);
      disc(c, kx, ky, 0.14, '#000', a, 0.03);
    }
    // two cores like the player's, but cracked
    for (const [x, y, r] of [[0, 1.0, 1.15], [0, -0.55, 0.75]]) {
      disc(c, x, y, r, o.flash > 0 ? W : '#000', a, 0.05); ell(c, x, y, r * 1.75, r * 0.5, 0.25, null, hexA(b === '#000' ? a : '#ffe0f2', 0.7), 0.05);
      line(c, [[x - r * 0.2, y - r], [x + r * 0.15, y - r * 0.2], [x - r * 0.1, y + r * 0.3], [x + r * 0.3, y + r]], W, 0.025);
    }
    for (let i = 0; i < 6; i++) { const ex = ((i % 3) - 1) * 0.28, ey = -0.7 + (i < 3 ? 0 : 0.18); disc(c, ex, ey, 0.06, i === 2 ? '#ff3366' : W); }
    c.restore();
    // drifting stolen shards
    for (let i = 0; i < 12; i++) { const an = t * 0.5 + (i / 12) * T; star(c, Math.cos(an) * 3.1, Math.sin(an) * 1.7, 0.11, hexA('#ffe0f2', 0.7)); }
  },
  // ===== 30 Rift Sovereign Omega-Null — the wound itself: a vertical tear with a single colossal eye
  b30: (c: C, a: string, b: string, t: number, o: any) => {
    glow(c, 0, 0, 5.4, '#ff9ad5', 0.18 + o.atk * 0.25); glow(c, 0, 0, 3.4, '#8a4bff', 0.2);
    // shattered crown rings
    for (let r = 0; r < 4; r++) for (let i = 0; i < 14; i++) { const miss = sr(i * 3 + r * 11) > 0.62; if (miss) continue; const a0 = t * (0.25 + r * 0.1) * (r % 2 ? -1 : 1) + (i / 14) * T; ell(c, 0, 0, 2.2 + r * 0.55, 0.9 + r * 0.45, 0, null, hexA(r % 2 ? '#ff9ad5' : W, 0.5), 0.035, a0, a0 + 0.26); }
    // the tear
    const open = 0.55 + 0.45 * o.unf;
    poly(c, [[0.1, -3.3], [0.95 * open, -1.6], [0.45 * open, -0.5], [1.15 * open, 0.9], [0.3, 2.0], [0.0, 3.4], [-0.4, 2.1], [-1.1 * open, 0.8], [-0.5 * open, -0.4], [-0.9 * open, -1.7]], '#000', o.flash > 0 ? W : hexA(W, 0.95), 0.05);
    // beyond the tear: warm light
    c.save(); c.beginPath(); c.moveTo(0.1, -3.3); c.lineTo(0.95 * open, -1.6); c.lineTo(0.45 * open, -0.5); c.lineTo(1.15 * open, 0.9); c.lineTo(0.3, 2.0); c.lineTo(0, 3.4); c.lineTo(-0.4, 2.1); c.lineTo(-1.1 * open, 0.8); c.lineTo(-0.5 * open, -0.4); c.lineTo(-0.9 * open, -1.7); c.closePath(); c.clip();
    glow(c, 0, 0.3, 2.4, '#ff9ad5', 0.5 + 0.2 * Math.sin(t * 2)); c.restore();
    // eye
    ell(c, 0, 0, 0.95, 0.55, 0, o.flash > 0 ? W : hexA('#ffffff', 0.95)); disc(c, Math.sin(t * 0.7) * 0.2, 0, 0.36, '#2a0a3a'); disc(c, Math.sin(t * 0.7) * 0.2, 0, 0.17, '#000');
    for (let i = 0; i < 16; i++) { const an = (i / 16) * T + t * 0.4; const r0 = 1.1, r1 = 1.4 + 0.3 * Math.sin(t * 4 + i); line(c, [[Math.cos(an) * r0, Math.sin(an) * r0 * 0.6], [Math.cos(an) * r1, Math.sin(an) * r1 * 0.6]], hexA(W, 0.7), 0.02); }
    for (let i = 0; i < 18; i++) { const an = t * (0.4 + (i % 4) * 0.1) + i; const rr = 3.3 + (i % 5) * 0.2; poly(c, [[Math.cos(an) * rr, Math.sin(an) * rr * 0.6 - 0.1], [Math.cos(an + 0.1) * rr + 0.12, Math.sin(an) * rr * 0.6 + 0.1], [Math.cos(an) * rr - 0.1, Math.sin(an) * rr * 0.6 + 0.2]], hexA('#ff9ad5', 0.55)); }
  },
};

function star(c: C, x: number, y: number, r: number, col: string, n = 4) {
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * T, rr = i % 2 ? r * 0.3 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath(); c.fill();
}
