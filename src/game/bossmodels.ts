// @ts-nocheck
import { hexA } from './creature';
import type { BossDef } from './data';
import { MODELS3 } from './bossmodels3';

const T = Math.PI * 2;
const W = '#ffffff';
type C = CanvasRenderingContext2D;
export interface MO { flash: number; atk: number; unf: number; hp: number; seed: number }
type M = (c: C, a: string, b: string, t: number, o: MO) => void;

// ---------------------------------------------------------------- helpers (unit space: body radius ≈ 1)
const G = (c: C, x: number, y: number, r: number, col: string, a = 0.5) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, hexA(col, a)); g.addColorStop(1, hexA(col, 0));
  c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, T); c.fill(); c.globalCompositeOperation = 'source-over';
};
const D = (c: C, x: number, y: number, r: number, fill?: string | null, stroke?: string, lw = 0.03) => {
  c.beginPath(); c.arc(x, y, r, 0, T);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
};
const E = (c: C, x: number, y: number, rx: number, ry: number, rot: number, fill?: string | null, stroke?: string, lw = 0.03, a0 = 0, a1 = T) => {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, a0, a1);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
};
const P = (c: C, pts: number[][], fill?: string | null, stroke?: string, lw = 0.03, close = true) => {
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (close) c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
};
const L = (c: C, pts: number[][], col: string, w = 0.04) => { P(c, pts, null, col, w, false); };
const Q = (c: C, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, col: string, w = 0.05) => {
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.strokeStyle = col; c.lineWidth = w; c.stroke();
};
const body = (c: C, x: number, y: number, r: number, a: string, b: string, o: MO) => {
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, o.flash > 0 ? W : b); g.addColorStop(0.8, '#050309'); g.addColorStop(1, '#000');
  D(c, x, y, r, null); c.fillStyle = g; c.fill(); D(c, x, y, r, null, a, 0.04);
};
const teeth = (c: C, n: number, r0: number, r1: number, w: number, rot: number, fill: string, stroke: string) => {
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * T;
    P(c, [[Math.cos(a - w) * r0, Math.sin(a - w) * r0], [Math.cos(a) * r1, Math.sin(a) * r1], [Math.cos(a + w) * r0, Math.sin(a + w) * r0]], fill, stroke, 0.015);
  }
};
const eye = (c: C, x: number, y: number, r: number, col: string, look = 0) => {
  E(c, x, y, r, r * 0.55, 0, hexA(col, 0.95)); E(c, x + look * r * 0.3, y, r * 0.2, r * 0.5, 0, '#000');
};
const star = (c: C, x: number, y: number, r: number, col: string, n = 4) => {
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * T, rr = i % 2 ? r * 0.3 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath(); c.fill();
};
/** limb: jointed poly-line wiggling with t */
const limb = (c: C, x: number, y: number, ang: number, len: number, segs: number, t: number, col: string, w: number, ph = 0, curl = 0.5) => {
  c.beginPath(); c.moveTo(x, y); let px = x, py = y, a = ang;
  for (let i = 0; i < segs; i++) { a += Math.sin(t * 2 + ph + i * 0.9) * 0.25 * curl + curl * 0.1; px += Math.cos(a) * len / segs; py += Math.sin(a) * len / segs; c.lineTo(px, py); }
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
  return [px, py, a];
};
const rnd = (s: number) => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- models
export const MODELS: Record<string, M> = {
  // ===== CHAPTER 1
  b1: (c, a, b, t, o) => { // Protostar Maw
    G(c, 0, 0, 2.6, a, 0.45);
    for (let i = 0; i < 9; i++) { const an = (i / 9) * T + t * 0.3; Q(c, Math.cos(an) * 0.9, Math.sin(an) * 0.9, Math.cos(an + 0.5) * 1.8, Math.sin(an + 0.5) * 1.8, Math.cos(an + 0.2) * 2.3, Math.sin(an + 0.2) * 2.3, hexA(a, 0.7), 0.08); }
    E(c, 0, 0, 2, 0.5, t * 0.2, null, hexA(a, 0.6), 0.1);
    body(c, 0, 0, 1.1, a, b, o);
    const open = 0.22 + 0.55 * o.atk + 0.08 * Math.sin(t * 3);
    E(c, 0, 0.1, 0.8, open, 0, '#000', a, 0.04);
    teeth(c, 14, 0.8, 0.8 - 0.0, 0.1, 0, '#000', a);
    for (let i = 0; i < 9; i++) { const x = -0.7 + i * 0.175; P(c, [[x, 0.1 - open], [x + 0.08, 0.1 - open + 0.28], [x + 0.16, 0.1 - open]], W); P(c, [[x, 0.1 + open], [x + 0.08, 0.1 + open - 0.28], [x + 0.16, 0.1 + open]], W); }
    G(c, 0, 0.1, 0.6, '#ffffff', 0.25 + o.atk * 0.4);
  },
  b2: (c, a, b, t, o) => { // Rockjaw Colossus
    for (let i = 0; i < 6; i++) { const an = (i / 6) * T + t * 0.3; const rx = Math.cos(an) * (1.9 + 0.2 * Math.sin(t + i)), ry = Math.sin(an) * 1.0; P(c, [[rx - .3, ry - .1], [rx, ry - .35], [rx + .35, ry - .05], [rx + .1, ry + .3], [rx - .25, ry + .2]], b, a, 0.025); }
    const jaw = 0.25 + 0.5 * o.atk;
    P(c, [[-1.3, -0.1], [-1, -1.1], [0, -1.5], [1, -1.1], [1.3, -0.1], [0.9, -0.3 - jaw * 0.2], [0, -0.45 - jaw * 0.3], [-0.9, -0.3 - jaw * 0.2]], o.flash > 0 ? W : b, a, 0.04);
    P(c, [[-1.2, 0.2 + jaw], [-0.7, 1.15 + jaw * 0.6], [0.7, 1.15 + jaw * 0.6], [1.2, 0.2 + jaw], [0.6, 0.1 + jaw], [-0.6, 0.1 + jaw]], b, a, 0.04);
    for (let i = 0; i < 7; i++) { const x = -0.9 + i * 0.3; P(c, [[x, -0.38 - jaw * 0.25], [x + 0.13, -0.38 - jaw * 0.25 + 0.38], [x + 0.26, -0.38 - jaw * 0.25]], '#d8e0f0'); P(c, [[x, 0.12 + jaw], [x + 0.13, 0.12 + jaw - 0.36], [x + 0.26, 0.12 + jaw]], '#d8e0f0'); }
    E(c, -0.5, -0.85, 0.28, 0.07, 0.3, a); E(c, 0.5, -0.85, 0.28, 0.07, -0.3, a); G(c, 0, -0.85, 1.2, a, 0.15);
    for (let i = 0; i < 5; i++) L(c, [[-1 + i * .5, -1.2], [-1 + i * .5 + .15, -.7], [-1 + i * .5 - .1, -.5]], hexA(a, .5), .02);
  },
  b3: (c, a, b, t, o) => { // Pulsar Leviathan: drowned whale-skeleton with lantern spine
    const sweep = t * 1.3; G(c, 0, -1.3, 2.6, a, 0.2);
    c.globalCompositeOperation = 'lighter';
    P(c, [[0, -1.3], [Math.cos(sweep - 0.18) * 4, -1.3 + Math.sin(sweep - 0.18) * 4], [Math.cos(sweep + 0.18) * 4, -1.3 + Math.sin(sweep + 0.18) * 4]], hexA(a, 0.18)); c.globalCompositeOperation = 'source-over';
    E(c, 0, 0.1, 2.0, 1.0, 0, '#02161f', a, 0.05);
    for (let i = -4; i <= 4; i++) { const x = i * 0.4, h = Math.sqrt(Math.max(0, 1 - (x / 2) ** 2)); Q(c, x, -0.85 * h + 0.1, x * 1.1, 0.1, x, 0.95 * h + 0.1, hexA(W, 0.8), 0.045); }
    L(c, [[-2, 0.1], [-1, -0.7], [0, -0.9], [1, -0.7], [2, 0.1]], a, 0.07);
    D(c, 0, -1.3, 0.26 + 0.04 * Math.sin(t * 6), W, a, 0.05); D(c, 0, -1.3, 0.12, a);
    const jaw = 0.1 + 0.4 * o.atk;
    P(c, [[1.9, -0.1], [3, -0.15], [2.8, 0.2 + jaw], [1.9, 0.5]], b, a, 0.04); teeth(c, 0, 0, 0, 0, 0, a, a);
    for (let i = 0; i < 6; i++) P(c, [[2.0 + i * 0.15, -0.1 + i * .005], [2.07 + i * .15, 0.2], [2.14 + i * .15, -0.1]], W);
    D(c, 2.2, -0.2, 0.1, a); P(c, [[-2, 0.1], [-3.1, -0.6 + Math.sin(t * 2) * 0.2], [-2.8, 0.2], [-3.1, 0.9 + Math.sin(t * 2) * 0.2]], b, a, 0.04);
  },
  b4: (c, a, b, t, o) => { // Prism Warden: judge prism w/ scales
    const cols = ['#ff4d4d', '#ff9a3c', '#ffe14a', '#5aff7a', '#4aa8ff', '#6a4cff', '#c04cff'];
    for (let i = 0; i < 7; i++) { const an = -1.2 + (i / 6) * 2.4 + Math.sin(t) * 0.05; c.globalCompositeOperation = 'lighter'; L(c, [[0, 0], [Math.sin(an) * 3, -Math.cos(an) * 3 + 1.5]], hexA(cols[i], 0.5 + 0.3 * o.atk), 0.08); c.globalCompositeOperation = 'source-over'; }
    P(c, [[0, -1.6], [1.3, 1.1], [-1.3, 1.1]], o.flash > 0 ? W : '#1a1030', a, 0.05); P(c, [[0, -1.0], [0.6, 0.6], [-0.6, 0.6]], hexA(a, 0.18), a, 0.02);
    eye(c, 0, 0, 0.3, a, Math.sin(t)); for (let i = 0; i < 7; i++) { const x = -1.2 + i * 0.4; P(c, [[x, -1.9 + (i % 2) * 0.3], [x + 0.14, -1.2], [x - 0.14, -1.2]], cols[i], W, 0.01); }
    L(c, [[-2.4, 0.6], [2.4, 0.6]], a, 0.05); P(c, [[-2.6, 0.6], [-2.1, 0.6], [-2.35, 1.2]], null, a, 0.04); P(c, [[2.6, 0.6], [2.1, 0.6], [2.35, 1.2]], null, a, 0.04);
    L(c, [[-1.3, 1.1], [-1.6, 1.6]], a, .05); L(c, [[1.3, 1.1], [1.6, 1.6]], a, .05);
  },
  b5: (c, a, b, t, o) => { // Ember Regent: molten king
    for (let i = 0; i < 12; i++) { const x = -1.4 + (i / 11) * 2.8; const h = 1 + 0.5 * Math.sin(t * 5 + i * 1.7); P(c, [[x - .15, -0.5], [x + Math.sin(t * 4 + i) * .1, -0.5 - h * 1.5], [x + .15, -0.5]], hexA('#ffcc40', .75)); }
    P(c, [[-2.2, 2], [-1.2, -0.4], [1.2, -0.4], [2.2, 2], [0, 1.6]], hexA(a, 0.45), a, 0.04);
    P(c, [[-1, -0.6], [-0.7, 1.6], [0.7, 1.6], [1, -0.6]], o.flash > 0 ? W : '#2a0a00', a, 0.05);
    for (let i = 0; i < 6; i++) L(c, [[-0.7 + i * .28, -0.4], [-0.6 + i * .28 + Math.sin(i) * .1, 0.4], [-0.7 + i * .28, 1.4]], '#ffcc40', .03);
    D(c, 0, -0.9, 0.7, '#140400', a, 0.05); E(c, -0.25, -0.95, 0.18, 0.06, 0.3, '#ffe27a'); E(c, 0.25, -0.95, 0.18, 0.06, -0.3, '#ffe27a');
    P(c, [[-.7, -1.4], [-.6, -2.1], [-.3, -1.7], [0, -2.3], [.3, -1.7], [.6, -2.1], [.7, -1.4]], '#ffcc40', W, .02);
    limb(c, -1, 0, 2.6, 1.6, 3, t, a, 0.16, 0, 0.2); limb(c, 1, 0, 0.5, 1.6, 3, t, a, 0.16, 2, 0.2); G(c, 0, 0.4, 2, a, 0.25 + o.atk * .3);
  },
  b6: (c, a, b, t, o) => { // The Lensing Eye
    for (let i = 0; i < 4; i++) E(c, 0, 0, 1.5 + i * 0.35, (1.5 + i * 0.35) * (0.35 + 0.15 * i), (i * 0.8) + t * (0.2 + 0.1 * i) * (i % 2 ? -1 : 1), null, hexA(a, 0.8 - i * 0.15), 0.05);
    for (let i = 0; i < 6; i++) { const an = t * 0.5 + (i / 6) * T; Q(c, Math.cos(an) * 2.3, Math.sin(an) * 2.3, Math.cos(an + 1) * 1.7, Math.sin(an + 1) * 1.7, Math.cos(an + 1.8) * 2.3, Math.sin(an + 1.8) * 2.3, hexA(a, 0.35), 0.03); }
    D(c, 0, 0, 1.15, o.flash > 0 ? W : '#d8e8ff', a, 0.05); const px = Math.sin(t * 0.7) * 0.25, py = Math.cos(t * 0.9) * 0.12;
    D(c, px, py, 0.55 - o.atk * 0.2, a); D(c, px, py, 0.3, '#000'); D(c, px - 0.1, py - 0.1, 0.07, W);
    for (let i = 0; i < 14; i++) { const an = (i / 14) * T; L(c, [[Math.cos(an) * 1.15, Math.sin(an) * 1.15], [Math.cos(an) * 1.4, Math.sin(an) * 1.4]], hexA('#ff4d6a', .6), .02); }
    G(c, 0, 0, 3, a, 0.15 + o.atk * 0.25);
  },
  b7: (c, a, b, t, o) => { // Frostfang Comet — head-on comet with fanged maw, tail upward
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) { const sx = (i - 2) * 0.5; P(c, [[sx * .5, -.6], [sx * 2.2 + Math.sin(t * 3 + i) * 0.3, -3.6], [sx * 2.2 + .35, -3.6]], hexA(a, 0.12)); }
    c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 10; i++) { const x = -1.2 + i * 0.27; P(c, [[x, -.8], [x + .1, -1.6 - (i % 3) * .35], [x + .2, -.8]], '#bfeaff', a, .01); }
    body(c, 0, 0, 1.25, a, '#0b4058', o); E(c, 0, 0.2, 0.9, 0.3 + o.atk * .4, 0, '#02121a', a, .03);
    teeth(c, 0, 0, 0, 0, 0, a, a);
    [-0.7, -0.35, 0.35, 0.7].forEach((x, i) => { P(c, [[x - .1, .2 - .3 - o.atk * .25], [x, .2 + .1 + (i % 3 === 1 ? .1 : .3)], [x + .1, .2 - .3 - o.atk * .25]], W); P(c, [[x - .1, .2 + .3 + o.atk * .25], [x, .2 - .05 + o.atk * .3], [x + .1, .2 + .3 + o.atk * .25]], W); });
    E(c, -0.45, -0.45, 0.2, 0.08, 0.3, '#aef3ff'); E(c, 0.45, -0.45, 0.2, 0.08, -0.3, '#aef3ff');
    for (let i = 0; i < 5; i++) { const an = 0.5 + i * 0.5; limb(c, Math.cos(an) * -1.1, Math.sin(an) * .4 + .5, Math.PI - an * 0.2, 1.2, 3, t, '#bfeaff', .07, i); }
  },
  b8: (c, a, b, t, o) => { // Tidal Neutron — tide-stretched star with water crest rings
    const st = 1 + 0.12 * Math.sin(t * 2);
    G(c, 0, 0, 2.8, a, 0.3);
    E(c, 0, 0, 1.4 * st, 1.4 / st, 0.4, '#06142e', a, 0.06);
    for (let i = 0; i < 5; i++) { const rr = 0.5 + i * 0.4; E(c, 0, 0, rr * st, rr / st, 0.4, null, hexA('#8fd0ff', 0.7 - i * 0.1), 0.03, t + i, t + i + 4.4); }
    for (let i = 0; i < 9; i++) { const an = (i / 9) * T + t * 0.4; const rr = 1.9 + 0.2 * Math.sin(t * 2 + i); Q(c, Math.cos(an) * rr, Math.sin(an) * rr, Math.cos(an + .3) * (rr + .6), Math.sin(an + .3) * (rr + .6), Math.cos(an + .6) * rr, Math.sin(an + .6) * rr, hexA('#cfeaff', .6), .06); }
    D(c, 0, 0, 0.28 + 0.1 * o.atk, '#000', W, .03); E(c, -.5, -.2, .16, .07, .3, W); E(c, .5, -.2, .16, .07, -.3, W);
  },
  b9: (c, a, b, t, o) => { // Thorn Empress — rose bloom crown with vine limbs
    for (let i = 0; i < 6; i++) limb(c, Math.cos(i * 1.1 + .6) * 0.6, 0.8, Math.PI * (0.1 + i * 0.16) + 0.2, 2.6 * (0.4 + o.unf * .6), 5, t, '#2a8a1e', 0.12, i, 0.8);
    for (let i = 0; i < 6; i++) limb(c, Math.cos(i * 1.1 + .6) * 0.6, 0.8, Math.PI * (0.1 + i * 0.16) + 0.2, 2.6 * (0.4 + o.unf * .6), 5, t + 1, '#4aff4a', 0.03, i, 0.8);
    for (let l = 3; l >= 0; l--) for (let i = 0; i < 7; i++) { const an = (i / 7) * T + l * 0.45 + t * 0.1; const r0 = 0.3 + l * 0.28; E(c, Math.cos(an) * r0 * .8, -0.5 + Math.sin(an) * r0 * .8, r0 * .75, r0 * .35, an, hexA(a, 0.5 + l * 0.1), hexA(b, 1), .02); }
    D(c, 0, -.5, .3, '#0b1a05', a, .03); eye(c, -.07, -.5, .12, '#ff4d6a'); eye(c, .08, -.45, .09, '#ff4d6a');
    for (let i = 0; i < 12; i++) { const an = (i / 12) * T; P(c, [[Math.cos(an) * 1.5, -0.5 + Math.sin(an) * 1.1], [Math.cos(an) * 1.9, -0.5 + Math.sin(an) * 1.5], [Math.cos(an + .15) * 1.5, -0.5 + Math.sin(an + .15) * 1.1]], '#143a08', a, .01); }
  },
  b10: (c, a, b, t, o) => { // Chrono Reaper — hooded reaper w/ clock-face
    P(c, [[-1.5, 2.2], [-1.1, -1.0], [-0.5, -1.6], [0.5, -1.6], [1.1, -1.0], [1.5, 2.2], [0.6, 1.7], [0, 2.3], [-.6, 1.7]], '#12081e', hexA(a, .8), .04);
    D(c, 0, -0.5, 0.75, o.flash > 0 ? W : '#f3e8c8', a, 0.05);
    for (let i = 0; i < 12; i++) { const an = (i / 12) * T; L(c, [[Math.cos(an) * .6, -.5 + Math.sin(an) * .6], [Math.cos(an) * .7, -.5 + Math.sin(an) * .7]], '#222', .03); }
    L(c, [[0, -.5], [Math.cos(t * 2) * .45, -.5 + Math.sin(t * 2) * .45]], '#222', .05); L(c, [[0, -.5], [Math.cos(t * 0.3) * .3, -.5 + Math.sin(t * 0.3) * .3]], '#222', .06);
    L(c, [[2.1, -2.3], [2.1, 2.5]], '#8a6a3a', .07); const sw = 0.2 * Math.sin(t * 2);
    Q(c, 2.1, -2.3, 1.0 + sw, -2.7, 0.1, -1.5, a, .12); Q(c, 2.1, -2.3, 1.2 + sw, -2.1, 0.3, -1.4, b, .05);
    L(c, [[1.1, 0], [1.6, 0.5], [2.1, 0.7]], '#12081e', .2); D(c, 2.1, 0.7, .14, '#f3e8c8');
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 8; i++) { const an = t * (0.6 + i * 0.05) + i; D(c, Math.cos(an) * 2.3, Math.sin(an) * 1.8, .06, hexA(a, .8)); } c.globalCompositeOperation = 'source-over';
    E(c, -1.6, 0.8, 0.28, 0.4, 0, hexA(a, .25), a, .03); L(c, [[-1.6, .55], [-1.6, 1.05]], a, .02);
  },
  b11: (c, a, b, t, o) => { // Anti-Spider Prime — reversed reflection of the player spider
    for (let i = 0; i < 8; i++) { const side = i % 2 ? 1 : -1, k = i >> 1; const an = -Math.PI / 2 + side * (0.5 + k * 0.55); const ext = 0.6 + o.unf * 0.4; const kx = Math.cos(an) * 2.3 * ext, ky = Math.sin(an) * 1.0 * ext - 0.9; L(c, [[Math.cos(an) * .6, Math.sin(an) * .6 * .5], [kx, ky], [Math.cos(an) * 3.4 * ext, 1.0 + Math.sin(t * 2 + i) * .1 + k * .3]], hexA(a, .8), .13); L(c, [[Math.cos(an) * .6, Math.sin(an) * .3], [kx, ky], [Math.cos(an) * 3.4 * ext, 1.0 + k * .3]], '#000', .06); D(c, kx, ky, .1, '#000', b, .03); }
    E(c, 0, 0.9, 1.2, 1.1, 0, '#000', a, .04); E(c, 0, .9, 2.0, .5, .1, null, hexA(a, .8), .1, Math.PI, T);
    body(c, 0, -0.5, 0.8, a, b, o); E(c, 0, -.5, 1.5, .42, .1, null, hexA('#00e5ff', .7), .06, 0, Math.PI);
    for (let i = 0; i < 6; i++) D(c, ((i % 3) - 1) * 0.3, -.65 + (i < 3 ? 0 : .22), .07, '#00e5ff');
    const gl = Math.floor(t * 4) % 7 === 0; if (gl) { c.fillStyle = hexA('#00e5ff', .25); c.fillRect(-2.5, -0.2 + Math.sin(t * 40) * 1.0, 5, .08); }
  },
  b12: (c, a, b, t, o) => { // The Last Star-Eater — dark maw swallowing stars
    for (let i = 0; i < 40; i++) { const s = rnd(i + 3); const an = s * T + t * (0.4 + s); const rr = 2.8 - ((t * (0.3 + s * 0.4) + s * 5) % 2.6); star(c, Math.cos(an) * rr, Math.sin(an) * rr * .8, 0.05 + s * .08, hexA(W, 0.4 + s * .5), 4); }
    G(c, 0, 0, 3.3, a, 0.12);
    teeth(c, 22, 1.3, 1.95, 0.07, t * 0.15, '#e8e8f4', '#555566'); teeth(c, 22, 1.1, 1.45, 0.07, -t * 0.2 + .1, '#c8c8d8', '#444455');
    D(c, 0, 0, 1.18 + o.atk * 0.15, '#000'); for (let i = 0; i < 4; i++) E(c, 0, 0, 1.0 - i * .22, .9 - i * .2, t * (1 + i * .3), null, hexA(a, .5 - i * .1), .03, 0, 4.2);
    L(c, [[-2.4, -1.6], [-1.4, -.6]], a, .08); L(c, [[2.4, -1.6], [1.4, -.6]], a, .08); eye(c, -1.8, -1.8, .22, a); eye(c, 1.8, -1.8, .22, a);
  },
  // ===== CHAPTER 2
  b13: (c, a, b, t, o) => { // Shardwing Archangel
    for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 9; i++) { const f = 0.5 + o.unf * 0.5; const an = (-0.9 + i * 0.22) * s + (s > 0 ? 0 : Math.PI) * 0 ; const len = (2.2 + (i % 3) * 0.5) * f; const ax = s * (0.5 + i * 0.08), ay = -0.6 + i * 0.12; P(c, [[ax, ay], [ax + s * len, ay - 1.2 + i * 0.25 + Math.sin(t * 2 + i) * 0.1], [ax + s * len * 0.8, ay - 0.9 + i * .25 + 0.25], [ax + s * 0.2, ay + 0.2]], hexA(a, .25 + i * .03), hexA(W, .7), .015); }
    P(c, [[0, -1.6], [0.45, -0.6], [0.7, 1.6], [0, 2.1], [-0.7, 1.6], [-0.45, -0.6]], o.flash > 0 ? W : '#102a44', a, .04); P(c, [[0, -.6], [.25, 1], [0, 1.8], [-.25, 1]], hexA(a, .3));
    D(c, 0, -1.2, 0.4, '#1a4a6a', a, .04); E(c, 0, -2.0, 0.7, 0.18, 0, null, '#ffffff', .04, 0, 4.6);
    L(c, [[-0.2, -1.2], [0, -1.15], [0.2, -1.2]], W, .03); L(c, [[-.6, .4], [-1.1, 1.4]], a, .06); L(c, [[.6, .4], [1.1, 1.4]], a, .06);
    G(c, 0, 0, 2.6, a, .2);
  },
  b14: (c, a, b, t, o) => { // Magnetar Hierophant
    for (let i = 0; i < 5; i++) { const w = 0.8 + i * 0.5; E(c, 0, 0, w * 1.0, w * 1.9, 0, null, hexA(a, .5 - i * .07), .035); E(c, 0, 0, w * 1.9, w * 1.0, 0, null, hexA(a, .15), .02); }
    c.globalCompositeOperation = 'lighter'; const jl = 3 + 0.5 * Math.sin(t * 4); P(c, [[-.18, 0], [0, -jl], [.18, 0]], hexA('#ffffff', .6)); P(c, [[-.18, 0], [0, jl], [.18, 0]], hexA('#ffffff', .6)); c.globalCompositeOperation = 'source-over';
    G(c, 0, 0, 1.8, a, .5); body(c, 0, 0, 0.8, a, b, o); P(c, [[-1.3, 1.6], [-.7, -.1], [.7, -.1], [1.3, 1.6]], hexA('#1a0a2a', .9), a, .03);
    E(c, 0, 0, .4, .22, 0, a); D(c, 0, 0, .12, '#000');
    for (let s = -1; s <= 1; s += 2) { P(c, [[s * 1.7, .2], [s * 2.3, .2], [s * 2.3, 1.0], [s * 1.7, 1.0]], null, '#ff4d6a', .08, false); L(c, [[s * 1.7, .2], [s * 1.7, 1]], '#4a8cff', .1); }
  },
  b15: (c, a, b, t, o) => { // The Wormhole Broker
    P(c, [[-1.4, 2.2], [-1.0, -0.8], [1.0, -0.8], [1.4, 2.2]], '#2a1804', a, .04);
    E(c, 0, 0.4, 1.0, 1.3, 0, '#000', a, .06); for (let i = 0; i < 5; i++) E(c, 0, .4, .9 - i * .17, 1.2 - i * .24, t * (1 + i * .3), null, hexA('#6aa6ff', .8 - i * .12), .035, 0, 4.4);
    G(c, 0, .4, 1.3, '#6aa6ff', .3 + o.atk * .3); D(c, 0, -1.3, .55, '#e8d0a0', a, .04); E(c, 0, -1.3, .6, .12, 0, '#2a1804'); eye(c, -.2, -1.35, .1, '#ff4d4d'); eye(c, .2, -1.35, .1, '#ff4d4d');
    P(c, [[-.7, -1.7], [0, -2.5], [.7, -1.7]], '#2a1804', a, .03); // hat
    for (let i = 0; i < 6; i++) { const an = t * 0.8 + (i / 6) * T; D(c, Math.cos(an) * 1.9, Math.sin(an) * 1.3 + 0.2, .22, '#ffd27a', W, .02); L(c, [[Math.cos(an) * 1.9 - .1, Math.sin(an) * 1.3 + .2], [Math.cos(an) * 1.9 + .1, Math.sin(an) * 1.3 + .2]], '#7a4a00', .03); }
    limb(c, -1.2, 0, 2.7, 1.8, 3, t, a, .12, 0, .2); limb(c, 1.2, 0, .45, 1.8, 3, t, a, .12, 1, .2);
  },
  b16: (c, a, b, t, o) => { // Nova Orchardist — star-tree
    for (let i = 0; i < 5; i++) { const x = -1.2 + i * 0.6; L(c, [[x * .3, 1.9], [x, 2.6]], '#3a1a08', .12); }
    P(c, [[-.45, 2], [-.3, -.3], [-.7, -1.3], [-.2, -.5], [0, -1.8], [.2, -.5], [.7, -1.3], [.3, -.3], [.45, 2]], '#3a1a08', '#8a5a2a', .03);
    const br = [[-1.8, -1.5], [-1.2, -2.1], [-.4, -2.5], [.5, -2.4], [1.3, -2.0], [1.9, -1.3], [-1.5, -.4], [1.6, -.5]];
    br.forEach(([x, y], i) => { Q(c, 0, -.4, x * .4, y * .6, x, y, '#5a3a18', .08); const pulse = 0.8 + 0.3 * Math.sin(t * 3 + i) + o.atk * .3; G(c, x, y, .8 * pulse, a, .55); star(c, x, y, .32 * pulse, W, 6); D(c, x, y, .17, a); });
    D(c, 0, -.2, .45, '#1a0a02', a, .04); eye(c, -.15, -.25, .1, '#ffe27a'); eye(c, .15, -.25, .1, '#ffe27a'); E(c, 0, 0, .18, .06, 0, '#000');
  },
  b17: (c, a, b, t, o) => { // The Croupier of Collapse — roulette wheel + card blades
    const spin = t * (0.6 + o.atk * 2);
    for (let i = 0; i < 4; i++) { const an = -0.6 + i * 0.4 + (i > 1 ? 1.4 : 0); const px = Math.cos(an) * 2.2 * (0.6 + o.unf * .4), py = Math.sin(an) * 1.4; P(c, [[px - .4, py - .6], [px + .4, py - .6], [px + .4, py + .6], [px - .4, py + .6]], W, '#000', .03); star(c, px, py, .25, i % 2 ? '#d01030' : '#101010', 4); L(c, [[Math.cos(an) * .9, Math.sin(an) * .7], [px, py]], a, .1); }
    D(c, 0, 0, 1.4, '#1a0a14', a, .06); for (let i = 0; i < 16; i++) { const a0 = spin + (i / 16) * T, a1 = spin + ((i + 1) / 16) * T; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 1.3, a0, a1); c.closePath(); c.fillStyle = i === 0 ? '#1a8a3a' : i % 2 ? '#a01028' : '#0a0a0a'; c.fill(); }
    D(c, 0, 0, .7, '#1a0a14', a, .05); D(c, 0, 0, .3, o.flash > 0 ? W : a); eye(c, 0, 0, .22, W); const bx = Math.cos(-spin * 1.7) * 1.0, by = Math.sin(-spin * 1.7) * 1.0; D(c, bx, by, .09, W);
    P(c, [[-0.6, -1.5], [0.6, -1.5], [.45, -2.6], [-.45, -2.6]], '#0a0a0a', a, .04); L(c, [[-.6, -1.7], [.6, -1.7]], '#d01030', .08);
  },
  b18: (c, a, b, t, o) => { // Eclipse Sovereign
    for (let i = 0; i < 22; i++) { const an = (i / 22) * T + t * 0.05; const len = 1.6 + 0.9 * rnd(i + 1) + 0.3 * Math.sin(t * 3 + i); c.globalCompositeOperation = 'lighter'; P(c, [[Math.cos(an - .09) * 1.3, Math.sin(an - .09) * 1.3], [Math.cos(an) * len * 1.35, Math.sin(an) * len * 1.35], [Math.cos(an + .09) * 1.3, Math.sin(an + .09) * 1.3]], hexA(a, .35 + o.atk * .2)); c.globalCompositeOperation = 'source-over'; }
    G(c, 0, 0, 2.8, a, .45); D(c, 0, 0, 1.3, '#020206', hexA(W, .9), .06);
    for (let i = 0; i < 7; i++) { const an = -Math.PI / 2 + (i - 3) * 0.28; P(c, [[Math.cos(an - .1) * 1.35, Math.sin(an - .1) * 1.35], [Math.cos(an) * (i % 2 ? 1.9 : 2.2), Math.sin(an) * (i % 2 ? 1.9 : 2.2)], [Math.cos(an + .1) * 1.35, Math.sin(an + .1) * 1.35]], '#ffd23f', W, .01); }
    E(c, 0, -.1, .62, .3, 0, '#ffe8c0', a, .03); D(c, Math.sin(t) * .12, -.1, .2, '#000'); D(c, 0, -.1, .06, W);
  },
  b19: (c, a, b, t, o) => { // The Glacial Behemoth
    P(c, [[-2.6, 2], [-2.2, -.4], [-1.4, -.9], [-1, -2.0], [0, -1.4], [1, -2.2], [1.4, -.9], [2.2, -.4], [2.6, 2]], o.flash > 0 ? W : '#0f3a4a', a, .05);
    P(c, [[-1.8, 1.8], [-1.5, -.2], [-.8, -.6], [-.5, 1.4]], hexA(a, .2)); P(c, [[1.8, 1.8], [1.5, -.2], [.8, -.6], [.5, 1.4]], hexA(a, .2));
    for (let i = 0; i < 7; i++) { const x = -2.1 + i * 0.7; P(c, [[x, -.2 - (i % 2) * .4], [x + .14, -1.2 - (i % 3) * .5], [x + .35, -.2 - (i % 2) * .4]], '#d8fffb', a, .015); }
    D(c, 0, .5, .55 + .12 * Math.sin(t * 3) + o.atk * .2, a); D(c, 0, .5, .3, W); G(c, 0, .5, 2, a, .3);
    P(c, [[-.7, -1.1], [.7, -1.1], [.6, -.35], [-.6, -.35]], '#08202a', a, .03); E(c, -.3, -.72, .16, .06, .2, a); E(c, .3, -.72, .16, .06, -.2, a);
    P(c, [[-2.6, .6], [-3.3, 1.6], [-2.8, 2.2], [-2.3, 1.4]], '#0f3a4a', a, .04); P(c, [[2.6, .6], [3.3, 1.6], [2.8, 2.2], [2.3, 1.4]], '#0f3a4a', a, .04);
  },
  b20: (c, a, b, t, o) => { // Cosmic Loom-Lord
    P(c, [[-2.6, -2.2], [2.6, -2.2], [2.6, 2.2], [-2.6, 2.2]], null, '#8a6a4a', .12);
    for (let i = 0; i < 13; i++) { const x = -2.4 + i * 0.4; L(c, [[x, -2.1], [x + Math.sin(t * 2 + i) * 0.04, 2.1]], hexA(a, .55), .018); }
    for (let i = 0; i < 6; i++) { const y = -1.6 + i * .6 + Math.sin(t + i) * .1; L(c, [[-2.4, y], [-1, y + .05], [-.5, y]], i % 2 ? '#ffd27a' : a, .03); L(c, [[.5, y], [1, y - .05], [2.4, y]], i % 2 ? '#ffd27a' : a, .03); }
    P(c, [[-.9, 2.2], [-.7, -.2], [.7, -.2], [.9, 2.2]], '#1a0a30', a, .04); D(c, 0, -.8, .6, '#e8e0f0', a, .04); P(c, [[-.55, -1.0], [.55, -1.0], [.4, -.4], [0, -.2], [-.4, -.4]], '#1a0a30'); eye(c, -.2, -.85, .13, a); eye(c, .2, -.85, .13, a);
    for (let i = 0; i < 6; i++) limb(c, i < 3 ? -.8 : .8, .2 + (i % 3) * .4, i < 3 ? Math.PI : 0, 2.2 * (.5 + o.unf * .5), 4, t, hexA('#ffd27a', .9), .06, i, .6);
    G(c, 0, 0, 2.8, a, .15);
  },
  b21: (c, a, b, t, o) => { // Quasar Emperor
    c.globalCompositeOperation = 'lighter'; const jl = 3.4 + .3 * Math.sin(t * 5);
    P(c, [[-.25, 0], [0, -jl], [.25, 0]], hexA('#aaccff', .55 + o.atk * .3)); P(c, [[-.25, 0], [0, jl], [.25, 0]], hexA('#aaccff', .55 + o.atk * .3)); c.globalCompositeOperation = 'source-over';
    E(c, 0, 0, 2.6, .72, 0.0, null, hexA('#ffb02e', .6), .3); E(c, 0, 0, 2.2, .6, 0, null, hexA('#fff4c8', .8), .1); E(c, 0, 0, 1.7, .45, 0, null, hexA(a, .9), .14);
    G(c, 0, 0, 1.6, W, .6); body(c, 0, 0, 0.9, '#ffffff', '#2a56e8', o);
    P(c, [[-.7, -.5], [-.3, -.8], [.3, -.8], [.7, -.5], [.4, -.35], [-.4, -.35]], '#ffd23f', W, .02); // crown
    E(c, -.3, -.15, .18, .07, .2, '#fff'); E(c, .3, -.15, .18, .07, -.2, '#fff'); L(c, [[-.3, .35], [0, .45], [.3, .35]], W, .04);
  },
  b22: (c, a, b, t, o) => { // The Entropy Revenant — dissolving skeleton
    const dec = (x: number, y: number, s: number) => ({ x: x + Math.sin(t * 2 + s) * 0.04, y: y + ((t * .4 + rnd(s)) % 1) * 0.12 });
    D(c, 0, -1.3, .6, '#e8dcc0', a, .03); D(c, -.22, -1.3, .15, '#000'); D(c, .22, -1.3, .15, '#000'); P(c, [[-.12, -1.05], [0, -.95], [.12, -1.05]], '#000');
    L(c, [[0, -.7], [0, 1.2]], '#d8caa8', .1);
    for (let i = 0; i < 5; i++) { const y = -.5 + i * .3, w = 1.1 - i * .14; Q(c, 0, y, w * .9, y - .1, w, y + .25, '#d8caa8', .06); Q(c, 0, y, -w * .9, y - .1, -w, y + .25, '#d8caa8', .06); }
    P(c, [[-.45, .5], [.45, .5], [0, 1.2]], hexA(a, .15), a, .02); P(c, [[-.3, 0], [.3, 0], [0, .5]], hexA(a, .3), a, .02); // hourglass
    for (let i = 0; i < 60; i++) { const s = rnd(i + 9); const an = s * T; const rr = 1.0 + s * 2.3; const d = dec(Math.cos(an) * rr, Math.sin(an) * rr * .9 + .3, i); c.fillStyle = hexA(a, .15 + .6 * (1 - s)); c.fillRect(d.x, d.y, .05, .05); }
    limb(c, -1, -.3, 2.4, 2.0, 4, t, '#d8caa8', .08, 0, .2); limb(c, 1, -.3, .7, 2.0, 4, t, '#d8caa8', .08, 1, .2);
    for (let i = 0; i < 18; i++) { const s = rnd(i + 33); c.fillStyle = hexA('#d8caa8', 1 - s); c.fillRect(-.7 + s * 1.4, 1.2 + ((t * .7 + s * 3) % 1.6), .04, .04); }
  },
  b23: (c, a, b, t, o) => { // Clockwork Titan Aeon
    const gear = (x: number, y: number, r: number, n: number, rot: number, col: string) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const an = rot + (i / (n * 2)) * T; const rr = i % 2 ? r * .86 : r; c.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = a; c.lineWidth = .03; c.stroke(); };
    gear(-1.7, 1.1, .8, 10, t * .5, '#0f2a2a'); gear(1.7, 1.1, .8, 10, -t * .5, '#0f2a2a'); gear(0, 0, 1.6, 18, t * .2, o.flash > 0 ? W : '#0a1a1a');
    D(c, 0, 0, 1.1, '#e0fff8', a, .05); for (let i = 0; i < 12; i++) { const an = (i / 12) * T; L(c, [[Math.cos(an) * .9, Math.sin(an) * .9], [Math.cos(an) * 1.0, Math.sin(an) * 1.0]], '#0a3a3a', .04); }
    L(c, [[0, 0], [Math.cos(t * 1.5) * .8, Math.sin(t * 1.5) * .8]], '#0a3a3a', .06); L(c, [[0, 0], [Math.cos(t * .125) * .5, Math.sin(t * .125) * .5]], '#0a3a3a', .08); D(c, 0, 0, .08, a);
    for (let s = -1; s <= 1; s += 2) { const ext = .6 + o.unf * .4; L(c, [[s * 1.5, -.5], [s * 2.8 * ext, -1.4], [s * 3.2 * ext, .2 + Math.sin(t * 2) * .1]], '#3a8a7a', .2); D(c, s * 2.8 * ext, -1.4, .2, '#0a1a1a', a, .03); gear(s * 3.2 * ext, .2, .4, 8, t, '#0f2a2a'); }
    for (let i = 0; i < 3; i++) { const y = -1.9 - i * .25; L(c, [[-.3 - i * .1, y], [.3 + i * .1, y]], '#6a8a8a', .12); } G(c, 0, 0, 2.5, a, .15);
  },
  b24: (c, a, b, t, o) => { // Constellation Colossus — humanoid made of star nodes
    const N: number[][] = [[0, -2.1], [-.45, -1.6], [.45, -1.6], [0, -1.1], [-1.2, -.9], [1.2, -.9], [-1.9, 0], [1.9, 0], [-.6, .1], [.6, .1], [-.5, 1.4], [.5, 1.4], [-.55, 2.5], [.55, 2.5], [0, 0.4]];
    const Eg = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 6], [5, 7], [3, 14], [14, 8], [14, 9], [8, 10], [9, 11], [10, 12], [11, 13], [8, 9], [4, 8], [5, 9]];
    const jit = (i: number) => [Math.sin(t * 1.3 + i) * .04 * (1 + o.atk * 2), Math.cos(t * 1.1 + i * 1.7) * .04];
    c.globalCompositeOperation = 'lighter'; Eg.forEach(([i, j]) => { const A = N[i], B = N[j]; const ja = jit(i), jb = jit(j); L(c, [[A[0] + ja[0], A[1] + ja[1]], [B[0] + jb[0], B[1] + jb[1]]], hexA(a, .5), .03); }); c.globalCompositeOperation = 'source-over';
    N.forEach(([x, y], i) => { const j = jit(i); G(c, x + j[0], y + j[1], .45, '#a8c8ff', .5); star(c, x + j[0], y + j[1], .16 + (i < 3 ? .1 : 0) + .03 * Math.sin(t * 4 + i), W, 4); });
    E(c, 0, -2.1, .75, .22, 0, null, hexA('#ffd23f', .8), .03); eye(c, 0, -1.55, .14, '#ffd23f');
    for (let i = 0; i < 30; i++) { const s = rnd(i + 2); c.fillStyle = hexA(W, .4); c.fillRect(Math.sin(s * 99) * 2.7, Math.cos(s * 77) * 2.5, .03, .03); }
  },
  // ===== TYRANTS
  t1: (c, a, b, t, o) => { // Zhar-Kul — hunger: vast stomach-maw
    G(c, 0, 0, 3.0, a, .25);
    for (let i = 0; i < 6; i++) limb(c, (i < 3 ? -1 : 1) * 1.7, .4 + (i % 3) * .5, i < 3 ? Math.PI * .9 : Math.PI * .1, 1.2, 3, t, a, .2, i, .4);
    E(c, 0, 0, 1.9, 1.6, 0, o.flash > 0 ? W : '#2a0606', a, .06);
    const op = 0.35 + 0.6 * o.atk + .1 * Math.sin(t * 2);
    E(c, 0, .2, 1.4, op * 1.1, 0, '#000', a, .05); E(c, 0, .35, 1.0, op * .8, 0, '#4a0a0a'); for (let i = 0; i < 7; i++) { const an = t * .5 + i; L(c, [[Math.cos(an) * .7, .35 + Math.sin(an) * op * .5], [Math.cos(an + 1) * .3, .35 + Math.sin(an + 1) * op * .3]], '#ff8a8a', .03); }
    for (let i = 0; i < 11; i++) { const x = -1.3 + i * .26; P(c, [[x, .2 - op * 1.1 + .02], [x + .12, .2 - op * 1.1 + .55], [x + .24, .2 - op * 1.1 + .02]], W, '#aaa', .01); P(c, [[x, .2 + op * 1.1 - .02], [x + .12, .2 + op * 1.1 - .55], [x + .24, .2 + op * 1.1 - .02]], W, '#aaa', .01); }
    eye(c, -.7, -1.1, .18, a); eye(c, .7, -1.1, .18, a); for (let i = 0; i < 4; i++) L(c, [[-.5 + i * .33, .2 + op * 1.1], [-.5 + i * .33 + Math.sin(t * 3 + i) * .05, .2 + op * 1.1 + .5 + (i % 2) * .25]], hexA('#ffffff', .5), .03);
  },
  t2: (c, a, b, t, o) => { // Ophelia Nox — veiled silence
    for (let i = 0; i < 9; i++) limb(c, (i - 4) * .22, -1.1, Math.PI / 2 + (i - 4) * .22, 3.0 * (.6 + o.unf * .4), 5, t, hexA(a, .5), .1 - Math.abs(i - 4) * .008, i, .3);
    P(c, [[-1.9, 2.4], [-.9, -.2], [.9, -.2], [1.9, 2.4], [1, 1.9], [0, 2.5], [-1, 1.9]], '#0a0420', hexA(a, .8), .04);
    E(c, 0, -.9, .62, .85, 0, o.flash > 0 ? W : '#e6dcf5', a, .04); P(c, [[-.7, -1.6], [-.5, -1.9], [0, -2.0], [.5, -1.9], [.7, -1.6], [.4, -.3], [-.4, -.3]], hexA('#0a0420', .75));
    eye(c, 0, -1.05, .26, a, Math.sin(t)); L(c, [[-.25, -.45], [.25, -.45]], '#000', .05); for (let i = 0; i < 5; i++) L(c, [[-.25 + i * .125, -.52], [-.25 + i * .125, -.38]], '#000', .02);
    c.globalCompositeOperation = 'lighter'; E(c, 0, -.9, 1.2 + o.atk * .8, 1.2 + o.atk * .8, 0, null, hexA(a, .25 * (.4 + o.atk)), .04); c.globalCompositeOperation = 'source-over';
    L(c, [[-1.2, .8], [-1.6, 1.8]], a, .06); L(c, [[1.2, .8], [1.6, 1.8]], a, .06);
  },
  t3: (c, a, b, t, o) => { // Kraxis Prime — iron foundry sun
    for (let i = 0; i < 3; i++) { const an = t * (.5 + i * .2) + i * 2.1; G(c, Math.cos(an) * 2.6, Math.sin(an) * 1.6, .55, '#ffb02e', .7); D(c, Math.cos(an) * 2.6, Math.sin(an) * 1.6, .25, '#ffe27a'); }
    for (let i = 0; i < 14; i++) { const an = (i / 14) * T + t * .1; const x = Math.cos(an), y = Math.sin(an); P(c, [[x * 1.2 - y * .16, y * 1.2 + x * .16], [x * 1.65 - y * .12, y * 1.65 + x * .12], [x * 1.65 + y * .12, y * 1.65 - x * .12], [x * 1.2 + y * .16, y * 1.2 - x * .16]], '#2a2a30', '#8a8a96', .02); }
    D(c, 0, 0, 1.35, o.flash > 0 ? W : '#1a1a20', '#8a8a96', .06); D(c, 0, 0, 1.0, '#2a1000', a, .04); G(c, 0, 0, 1.4, a, .6 + o.atk * .3);
    for (let i = 0; i < 8; i++) { const an = (i / 8) * T; D(c, Math.cos(an) * 1.17, Math.sin(an) * 1.17, .04, '#aaa'); }
    E(c, 0, 0, .75, .2, 0, '#000'); E(c, 0, 0, .55, .12, 0, '#ffe27a'); for (let i = -1; i <= 1; i++) { P(c, [[i * .8 - .15, -1.35], [i * .8 - .1, -2.2], [i * .8 + .1, -2.2], [i * .8 + .15, -1.35]], '#2a2a30', '#8a8a96', .02); c.globalAlpha *= 1; G(c, i * .8, -2.4 - ((t + i) % 1) * .6, .3, '#ff9a3c', .3); }
  },
  t4: (c, a, b, t, o) => { // The Pale Regent — skeletal king
    P(c, [[-1.8, 2.4], [-1.3, -.5], [1.3, -.5], [1.8, 2.4]], '#2a2a26', '#8a8a80', .03); D(c, 0, -1.4, .72, o.flash > 0 ? W : '#f2efe2', '#8a8a80', .04); E(c, -.28, -1.45, .2, .26, 0, '#000'); E(c, .28, -1.45, .2, .26, 0, '#000'); P(c, [[-.1, -1.1], [0, -1.25], [.1, -1.1]], '#000'); for (let i = 0; i < 6; i++) L(c, [[-.3 + i * .12, -.8], [-.3 + i * .12, -.65]], '#000', .03);
    P(c, [[-.9, -1.95], [-.9, -2.8], [-.45, -2.3], [0, -3.0], [.45, -2.3], [.9, -2.8], [.9, -1.95]], '#ffd23f', W, .02);
    for (let i = 0; i < 6; i++) { const y = -.2 + i * .35; Q(c, 0, y, 1.1 - i * .1, y - .15, 1.2 - i * .12, y + .3, '#f2efe2', .09); Q(c, 0, y, -1.1 + i * .1, y - .15, -1.2 + i * .12, y + .3, '#f2efe2', .09); } L(c, [[0, -.5], [0, 2]], '#f2efe2', .12);
    L(c, [[1.2, -.3], [2.2 * (.7 + o.unf * .3), -.2], [2.6, .5]], '#f2efe2', .12); L(c, [[2.6, -1.8], [2.6, 2.2]], '#d4aa30', .1); D(c, 2.6, -1.9, .3, '#1a0a30', '#d4aa30', .05); G(c, 2.6, -1.9, .8, a, .35 + o.atk * .3);
    L(c, [[-1.2, -.3], [-2.2, .4], [-2.4, 1.2]], '#f2efe2', .12);
  },
  t5: (c, a, b, t, o) => { // Malgorath — unravelling
    D(c, 0, 0, 1.2, '#02150e', a, .03);
    for (let i = 0; i < 14; i++) { const an0 = (i / 14) * T; c.beginPath(); for (let k = 0; k <= 24; k++) { const q = k / 24; const an = an0 + q * 3.4 * (1 + o.atk * .5) + t * .4; const rr = 1.1 + q * 2.0 * (.6 + o.unf * .4); c.lineTo(Math.cos(an) * rr + Math.sin(q * 9 + t * 3 + i) * .05, Math.sin(an) * rr * .9); } c.strokeStyle = hexA(i % 3 ? a : '#9affd8', .75 - i * .02); c.lineWidth = .045; c.stroke(); }
    for (let i = 0; i < 20; i++) { const an = (i / 20) * T + t * .3; D(c, Math.cos(an) * .8, Math.sin(an) * .8, .06, hexA(a, .8)); }
    eye(c, 0, 0, .55, a, Math.sin(t)); G(c, 0, 0, 2.5, a, .2);
  },
  t6: (c, a, b, t, o) => { // Sythe-Ixion — puppet master with strings
    const cx = Math.sin(t * 0.7) * .3; L(c, [[-1.8 + cx, -2.2], [1.8 + cx, -2.2]], '#8a6a4a', .1); L(c, [[cx, -2.2], [cx, -1.6]], '#8a6a4a', .08);
    for (let i = 0; i < 5; i++) { const x = -1.6 + i * .8 + cx; const hx = -2.0 + i * 1.0 + Math.sin(t * 2 + i) * .3, hy = 1.4 + Math.cos(t * 1.7 + i) * .3 + (i % 2) * .6; L(c, [[x, -2.2], [hx, hy]], hexA(a, .7), .015); E(c, hx, hy, .38, .38, 0, null, a, .06); D(c, hx, hy, .1, a); }
    P(c, [[-.9, 0.6], [-.6, -1.2], [.6, -1.2], [.9, .6], [0, 1.4]], '#1a0a20', a, .04); E(c, 0, -1.1, .62, .72, 0, o.flash > 0 ? W : '#f0e0f0', a, .04);
    E(c, -.22, -1.15, .13, .08, .2, '#000'); E(c, .22, -1.15, .13, .08, -.2, '#000'); L(c, [[-.3, -.7], [-.1, -.6], [.1, -.65], [.3, -.75]], '#d01060', .05);
    for (let i = 0; i < 3; i++) { const an = -.6 + i * .6; L(c, [[Math.sin(an) * .35, -1.8], [Math.sin(an) * .35 + cx * .5, -2.2]], hexA(a, .7), .015); }
    for (let i = 0; i < 4; i++) { const y = -.8 + i * .5; L(c, [[-.55, y], [.55, y]], a, .02); }
  },
  t7: (c, a, b, t, o) => { // Umbra Vast — colossal wave
    G(c, 0, 0, 3.2, a, .2);
    c.beginPath(); c.moveTo(-3, 2.4); for (let k = 0; k <= 30; k++) { const q = k / 30; const x = -3 + q * 6; const crest = Math.sin(q * Math.PI) ** 1.5; const y = 2.4 - crest * (3.6 + .2 * Math.sin(t * 2 + q * 5)); c.lineTo(x, y); } c.lineTo(3, 2.4); c.closePath();
    const g = c.createLinearGradient(0, -1.5, 0, 2.4); g.addColorStop(0, hexA(a, .9)); g.addColorStop(1, '#001a3a'); c.fillStyle = o.flash > 0 ? W : g; c.fill(); c.strokeStyle = '#cfeaff'; c.lineWidth = .05; c.stroke();
    c.beginPath(); c.arc(1.1, -.6, 1.1, Math.PI * 1.1, Math.PI * 2.1); c.strokeStyle = '#ffffff'; c.lineWidth = .05; c.stroke();
    for (let i = 0; i < 12; i++) { const q = (i / 12); D(c, -2.5 + q * 5, -1.2 + Math.sin(t * 3 + i) * .08 + Math.sin(q * Math.PI) * -1.3 * 0 + 1.1 * (1 - Math.sin(q * Math.PI)), .06, '#ffffff'); }
    eye(c, -.5, .4, .24, '#e8f6ff'); eye(c, .5, .4, .24, '#e8f6ff'); D(c, 2.3, -2.2, .5, '#e8f0ff', '#9ab', .03); D(c, 2.1, -2.3, .45, '#001a3a');
    for (let i = 0; i < 4; i++) E(c, -2 + i * 1.3, 2.2, .7, .15, 0, null, hexA('#cfeaff', .6), .03);
  },
  t8: (c, a, b, t, o) => { // Helix Omega — double helix of clocks
    for (let i = 0; i < 12; i++) { const y = -2.5 + i * .46, ph = t * .9 + i * .55; const x1 = Math.cos(ph) * 1.3, x2 = -x1; const z1 = Math.sin(ph); L(c, [[x1, y], [x2, y]], hexA(a, .3), .03);
      for (const [x, z] of [[x1, z1], [x2, -z1]] as number[][]) { const r = .3 + .08 * z; D(c, x, y, r, z > 0 ? '#2a2400' : '#14120a', a, .03); L(c, [[x, y], [x + Math.cos(t * 3 + i) * r * .8, y + Math.sin(t * 3 + i) * r * .8]], z > 0 ? a : hexA(a, .4), .04); } }
    G(c, 0, 0, 2.6, a, .2); D(c, 0, 0, .55 + .1 * o.atk, '#000', a, .05); eye(c, 0, 0, .3, a, Math.sin(t)); E(c, 0, 0, 2.2, .4, t * .4, null, hexA(a, .5), .03);
  },
  t9: (c, a, b, t, o) => { // NIHIL — negative-space spider (white silhouette, black cut-outs)
    c.globalCompositeOperation = 'source-over'; G(c, 0, 0, 3.5, W, .1);
    for (let i = 0; i < 8; i++) { const side = i % 2 ? 1 : -1, k = i >> 1; const an = -Math.PI / 2 + side * (.45 + k * .55); const kx = Math.cos(an) * 2.6, ky = Math.sin(an) * 1.3 - .9; const fx = Math.cos(an) * 3.7, fy = 1.4 + k * .35; const w = .22 - k * .02; P(c, [[Math.cos(an) * .7, Math.sin(an) * .5 - w], [kx, ky - w * .8], [fx, fy], [kx + .05, ky + w * .8], [Math.cos(an) * .7, Math.sin(an) * .5 + w]], W, '#aaa', .02); L(c, [[Math.cos(an) * 1.0, Math.sin(an) * .5], [kx, ky], [fx - Math.cos(an) * .3, fy - .2]], '#000', .035); }
    E(c, 0, 1.0, 1.1, 1.0, 0, W, '#aaa', .03); E(c, 0, 1.0, .75, .65, 0, '#000'); E(c, 0, 1.0, .35, .3, t, W); // hollow abdomen
    D(c, 0, -.5, .72, W, '#aaa', .03); for (let i = 0; i < 8; i++) D(c, ((i % 4) - 1.5) * .22, -.6 + (i < 4 ? 0 : .2), .08, '#000');
    for (let i = 0; i < 5; i++) { const s = rnd(Math.floor(t * 6) + i); if (s > .6) { c.fillStyle = '#000'; c.fillRect(-1.5 + s * 3, -1.5 + i * .7, .9, .06); } }
    E(c, 0, -.5, 1.4, .4, .1, null, hexA(W, .7), .04, Math.PI, T);
  },
  t10: (c, a, b, t, o) => { // Entity 001 — 141 orbiting singularities in a spider formation
    const pts: number[][] = []; // body: abdomen 40, thorax 25, head 6, legs 8*~8 = 64, = 135 + 6 halo
    for (let i = 0; i < 40; i++) { const an = i * 2.4, rr = Math.sqrt(i / 40) * 1.0; pts.push([Math.cos(an) * rr * .95, 1.1 + Math.sin(an) * rr * .9]); }
    for (let i = 0; i < 25; i++) { const an = i * 2.4, rr = Math.sqrt(i / 25) * .62; pts.push([Math.cos(an) * rr, -.5 + Math.sin(an) * rr]); }
    for (let i = 0; i < 6; i++) pts.push([((i % 3) - 1) * .22, -1.25 + (i < 3 ? 0 : .22)]);
    for (let l = 0; l < 8; l++) { const side = l % 2 ? 1 : -1, k = l >> 1; const an = -Math.PI / 2 + side * (.5 + k * .5); for (let j = 0; j < 8; j++) { const q = (j + 1) / 8; const ext = .6 + o.unf * .4; const x = Math.cos(an) * (.8 + q * 3.0) * ext; const y = q < .5 ? -.7 + Math.sin(an) * q * 2.2 - q * 1.0 : (-.7 + Math.sin(an) * 1.1 - .5) + (q - .5) * 5.2; pts.push([x, y + Math.sin(t * 2 + l) * .06]); } }
    for (let i = 0; i < 6; i++) pts.push([Math.cos(i / 6 * T + t) * 2.6, Math.sin(i / 6 * T + t) * 1.2]);
    G(c, 0, .2, 3.8, a, .25); G(c, 0, .2, 2.2, '#08c8ff', .2);
    c.globalCompositeOperation = 'lighter'; c.strokeStyle = hexA(a, .15); c.lineWidth = .015; for (let i = 0; i + 1 < pts.length; i += 3) { c.beginPath(); c.moveTo(pts[i][0], pts[i][1]); c.lineTo(pts[i + 1][0], pts[i + 1][1]); c.stroke(); } c.globalCompositeOperation = 'source-over';
    pts.slice(0, 141).forEach(([x, y], i) => {
      const ob = t * (1 + (i % 5) * .3) + i; const ox = Math.cos(ob) * .09, oy = Math.sin(ob) * .09; const px = x + ox, py = y + oy; const r = .075 + (i < 65 ? .02 : 0);
      const col = i % 2 ? a : '#08c8ff'; G(c, px, py, r * 3, col, .5); D(c, px, py, r, '#000'); c.beginPath(); c.arc(px, py, r * 1.35, 0, T); c.strokeStyle = hexA(col, .9); c.lineWidth = .012; c.stroke();
    });
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) E(c, 0, .2, 2.7 + i * .02, 1.2, i * .5 + t * .2, null, hexA('#ffffff', .06), .01); c.globalCompositeOperation = 'source-over';
  },
  frost: (c, a, b, t, o) => { // Spider of Everfrost — crystalline faceted spider
    G(c, 0, 0, 3.8, a, .2);
    for (let i = 0; i < 6; i++) { const side = i % 2 ? 1 : -1, k = i >> 1; const an = -Math.PI / 2 + side * (.55 + k * .6); const ext = .6 + o.unf * .4; const kx = Math.cos(an) * 2.2 * ext, ky = -.9 + Math.sin(an) * 1.0; const fx = Math.cos(an) * 3.6 * ext, fy = 1.5 + k * .3; P(c, [[Math.cos(an) * .7, -.2], [kx - .08, ky], [fx, fy], [kx + .12, ky + .1]], hexA(a, .55), W, .02); P(c, [[kx, ky], [kx + side * .3, ky - .5], [kx + side * .1, ky + .05]], '#e6fbff'); }
    P(c, [[0, .2], [.9, 1.0], [.6, 2.0], [-.6, 2.0], [-.9, 1.0]], o.flash > 0 ? W : '#0a2a4a', a, .04); P(c, [[0, .4], [.45, 1.1], [0, 1.9], [-.45, 1.1]], hexA(a, .3));
    P(c, [[0, -1.2], [.75, -.6], [.55, .2], [-.55, .2], [-.75, -.6]], '#0e3a5a', a, .04); P(c, [[0, -1], [.35, -.55], [0, 0], [-.35, -.55]], hexA('#ffffff', .25));
    for (let i = 0; i < 6; i++) D(c, ((i % 3) - 1) * .2, -.65 + (i < 3 ? 0 : .18), .06, '#e6fbff');
    for (let s = -1; s <= 1; s += 2) { L(c, [[s * .35, -1.1], [s * 1.0, -1.9], [s * 1.5, -2.2]], '#e6fbff', .06); L(c, [[s * 1, -1.9], [s * 1.3, -1.5]], '#e6fbff', .04); L(c, [[s * 1.3, -2.1], [s * 1.8, -1.7]], '#e6fbff', .04); }
    for (let i = 0; i < 16; i++) { const an = (i / 16) * T + t * .2; star(c, Math.cos(an) * 3.0, Math.sin(an) * 1.6, .1, hexA(W, .6), 6); }
  },
  release: (c, a, b, t, o) => { // The Releaser (1% Power) — robed seal-bearer
    G(c, 0, 0, 4, a, .15 + o.atk * .25);
    for (let i = 0; i < 99; i++) { const an = (i / 99) * T; const ro = 2.45 + (i % 3) * .06; const broken = i < 1 + Math.floor((1 - o.hp) * 40); c.fillStyle = broken ? hexA(W, .95) : hexA(a, .55); c.fillRect(Math.cos(an) * ro - .02, Math.sin(an) * ro * .75 - .02, .05, .05); }
    E(c, 0, 0, 2.5, 1.9, 0, null, hexA(a, .4), .03);
    P(c, [[-2, 2.5], [-1.1, -.6], [-.5, -1.4], [.5, -1.4], [1.1, -.6], [2, 2.5], [1, 2.1], [0, 2.7], [-1, 2.1]], o.flash > 0 ? W : '#18120a', a, .05);
    P(c, [[-.5, -1.4], [-.9, -2.0], [0, -2.6], [.9, -2.0], [.5, -1.4], [0, -1.1]], '#0a0804', a, .04); E(c, 0, -1.7, .38, .2, 0, '#000'); E(c, -.17, -1.72, .11, .05, .2, a); E(c, .17, -1.72, .11, .05, -.2, a);
    c.font = 'bold .5px sans-serif'; c.fillStyle = W; c.textAlign = 'center'; c.fillText('1%', 0, .5); G(c, 0, .35, .7, a, .5);
    for (let s = -1; s <= 1; s += 2) { const ext = .7 + o.unf * .3; L(c, [[s * .9, -.3], [s * 2.0 * ext, .3], [s * 2.8 * ext, -.8 + Math.sin(t * 2) * .1]], '#18120a', .3); for (let k = 0; k < 4; k++) D(c, s * (2.0 * ext - .1 + k * .12), .35 + k * .3, .12, null, '#aaa', .03); }
    c.beginPath(); c.moveTo(0, -2.6); for (let i = 0; i < 6; i++) c.lineTo(Math.sin(i * 2.3) * .5, -2.6 - i * .5); c.strokeStyle = hexA(W, .8); c.lineWidth = .03; c.stroke();
  },
  grey: (c, a, b, t, o) => { // Grey Hole Spider — half black / half white hole, ten thin legs
    for (let i = 0; i < 10; i++) { const side = i % 2 ? 1 : -1, k = i >> 1; const an = -Math.PI / 2 + side * (.3 + k * .42); const kx = Math.cos(an) * 2.8, ky = -1.4 + Math.sin(an) * 1.0; const fx = Math.cos(an) * 4, fy = 1.6; L(c, [[Math.cos(an) * .9, Math.sin(an) * .7], [kx, ky], [fx, fy + Math.sin(t * 2 + i) * .1]], side > 0 ? '#e8e8f0' : '#4a4a54', .1); D(c, kx, ky, .12, side > 0 ? W : '#000', '#888', .02); D(c, fx, fy, .09, '#888'); }
    c.beginPath(); c.arc(0, 0, 1.4, Math.PI / 2, Math.PI * 1.5); c.fillStyle = o.flash > 0 ? W : '#000'; c.fill(); c.beginPath(); c.arc(0, 0, 1.4, -Math.PI / 2, Math.PI / 2); c.fillStyle = '#eeeef6'; c.fill(); D(c, 0, 0, 1.4, null, a, .06);
    D(c, -.55, 0, .35, W); D(c, .55, 0, .35, '#000'); E(c, 0, 0, 2.3, .55, t * .4, null, hexA(a, .7), .08); D(c, 0, 0, .22, '#888');
    for (let i = 0; i < 6; i++) D(c, (i - 2.5) * .2, -1.1, .06, i < 3 ? W : '#000', '#888', .01); L(c, [[0, -1.4], [0, 1.4]], '#888', .02); G(c, 0, 0, 3, a, .15);
  },
};

Object.assign(MODELS, MODELS3);
export const hasModel = (id: string) => !!MODELS[id];

export interface DrawOpts { flash?: number; atk?: number; unf?: number; hp?: number; alpha?: number; seed?: number }
export function drawBoss(ctx: C, def: BossDef, x: number, y: number, R: number, t: number, o: DrawOpts = {}) {
  if (R < 2) return;
  const m = MODELS[def.model || def.id];
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.translate(x, y); ctx.scale(R, R);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const mo: MO = { flash: o.flash ?? 0, atk: o.atk ?? 0, unf: o.unf ?? 1, hp: o.hp ?? 1, seed: o.seed ?? 0 };
  if (m) m(ctx, def.color, def.color2, t, mo); else { D(ctx, 0, 0, 1, '#000', def.color, 0.05); }
  ctx.restore();
}

// ---------------------------------------------------------------- death renderer (arena stays visible)
let off: HTMLCanvasElement | null = null;
const OFFS = 480, OFFR = 96;
export function drawBossDeath(ctx: C, def: BossDef, x: number, y: number, R: number, t: number, k: number, kind: string) {
  if (!off) { off = document.createElement('canvas'); off.width = off.height = OFFS; }
  const oc = off.getContext('2d')!;
  oc.setTransform(1, 0, 0, 1, 0, 0); oc.clearRect(0, 0, OFFS, OFFS);
  drawBoss(oc, def, OFFS / 2, OFFS / 2, OFFR, t, { flash: Math.sin(k * 60) > 0.2 ? 1 : 0, atk: 0.5, unf: 1, hp: 0.02 });
  const sc = R / OFFR;
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'implode') {
    const s = Math.max(0.02, 1 - Math.pow(k, 1.4)) ;
    ctx.save(); ctx.rotate(k * 7); ctx.scale(sc * s, sc * s); ctx.globalAlpha = Math.min(1, (1 - k) * 2.2); ctx.drawImage(off, -OFFS / 2, -OFFS / 2); ctx.restore();
    const hole = Math.min(1, k * 2.2) * R * 0.34 * (k > 0.85 ? 1 - (k - 0.85) / 0.15 : 1);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) { ctx.strokeStyle = hexA(i % 2 ? '#ff9a3c' : def.color, 0.8); ctx.lineWidth = hole * 0.2; ctx.beginPath(); ctx.ellipse(0, 0, hole * (2.2 + i * .6), hole * (.6 + i * .15), t * 2 + i, 0, T); ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, hole, 0, T); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    if (k > 0.9) { ctx.fillStyle = `rgba(255,255,255,${(k - 0.9) * 10})`; ctx.beginPath(); ctx.arc(0, 0, R * 2.5 * (k - 0.9) * 10, 0, T); ctx.fill(); }
  } else {
    const n = kind === 'shatter' ? 14 : 8; const cs = OFFS / n;
    const burst = Math.max(0, k - 0.18) / 0.82;
    ctx.scale(sc, sc);
    for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n; gx++) {
      const cx = -OFFS / 2 + gx * cs + cs / 2, cy = -OFFS / 2 + gy * cs + cs / 2;
      const d = Math.hypot(cx, cy); if (d > OFFS * 0.52) continue;
      const sd = rnd(gx * 31 + gy * 7 + 1);
      const push = Math.pow(burst, 1.5) * (kind === 'shatter' ? 420 : 240) * (0.4 + sd);
      const ang = Math.atan2(cy, cx) + (sd - 0.5) * 0.8;
      const fall = Math.pow(burst, 2) * (kind === 'shatter' ? 220 : 120);
      ctx.save();
      ctx.translate(cx + Math.cos(ang) * push, cy + Math.sin(ang) * push + fall);
      ctx.rotate((sd - 0.5) * burst * (kind === 'shatter' ? 8 : 3));
      ctx.globalAlpha = Math.max(0, 1 - Math.max(0, burst - 0.25) / 0.75);
      const sh = kind === 'shatter' ? 1 - burst * 0.5 : 1;
      ctx.drawImage(off, gx * cs, gy * cs, cs, cs, -cs / 2 * sh, -cs / 2 * sh, cs * sh, cs * sh);
      ctx.restore();
    }
    if (k < 0.4) { // crack lines
      ctx.strokeStyle = `rgba(255,255,255,${0.9 - k})`; ctx.lineWidth = 2.2;
      for (let i = 0; i < 9; i++) { const an = rnd(i + 5) * T; ctx.beginPath(); let px = 0, py = 0; for (let s = 0; s < 6; s++) { px += Math.cos(an + (rnd(i * 9 + s) - .5)) * 36 * Math.min(1, k * 5); py += Math.sin(an + (rnd(i * 9 + s) - .5)) * 36 * Math.min(1, k * 5); ctx.lineTo(px, py); } ctx.stroke(); }
    }
  }
  ctx.restore();
}
