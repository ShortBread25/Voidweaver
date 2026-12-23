// @ts-nocheck
// Engine extensions: cinematics, web-tether, Banished, remote party players and snapshot sync.
import { audio } from './audio';
import { drawBoss, drawBossDeath } from './bossmodels';
import { hexA } from './creature';
import { ALL_DEFS, WORLDS, BossDef } from './data';
import { CUSTOM_REG } from './forgeworlds';
import { party } from './net';
import { initMech, mechAnchors } from './mechanics';
import { newHaz } from './bossai';

const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (k: number) => k * k * (3 - 2 * k);
const wrapA = (a: number) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
export const defById = (id: string): BossDef | undefined => ALL_DEFS.find((d) => d.id === id) || CUSTOM_REG.get(id);
const themeIdx = (id: string) => Math.max(0, ALL_DEFS.findIndex((d) => d.id === id));

// =================================================================================== cinematics
export function startCine(eng: any, kind: 'world' | 'boss' | 'death' | 'storm', o: any = {}) {
  const dur = kind === 'world' ? (WORLDS[eng.mechWorld]?.chapter === 3 ? 6.6 : 3.2) : kind === 'boss' ? (o.short ? 3.0 : 4.2) : kind === 'death' ? 3.4 : 1.2 + (o.n || 12) * 0.3 + 1.3;
  eng.cine = { kind, t: 0, dur, skippable: kind !== 'death' || true, evt: {}, ...o };
  eng.keys.clear(); eng.mouseDown = false; eng.tether.on = false; eng.p.tetherLock = false;
  if (kind === 'world') { audio.play('wave'); }
  if (kind === 'storm') audio.stormBrass(dur - 0.4);
  if (kind === 'death') { audio.rumble('death'); eng.audioBossStop(); }
}
export function skipCine(eng: any) { if (eng.cine) eng.cine.skip = true; }

export function cineUpdate(eng: any, dt: number) {
  const c = eng.cine; if (!c) return;
  if (c.skip) { dt = Math.max(dt, c.dur - c.t + 0.01); }
  c.t += dt; const t = c.t; const p = eng.p;
  const b = c.boss;
  if (c.kind === 'world') {
    eng.camF = { x: p.x, z: p.z, d: 40 - 12 * ease(Math.min(1, t / 1.4)), h: 15 - 6 * ease(Math.min(1, t / 1.4)) };
    eng.cam.yaw += dt * 0.35; eng.cam.manual = 1;
    eng.updateMechDemo(dt);
    if (t >= c.dur) endCine(eng);
  } else if (c.kind === 'boss' && b) {
    const k = ease(clamp(t / 1.3, 0, 1)); const aim = Math.atan2(b.x - p.x, b.z - p.z);
    eng.cam.yaw += wrapA(aim - eng.cam.yaw) * Math.min(1, 4 * dt); eng.cam.manual = 1;
    const push = ease(clamp((t - 1.3) / 2.2, 0, 1));
    eng.camF = { x: p.x + (b.x - p.x) * (0.45 + 0.4 * k), z: p.z + (b.z - p.z) * (0.45 + 0.4 * k), d: 15 + (b.r * 3.5 + 12 - 15) * k - push * 6, h: 7 + (b.r * 1.0) * k * 0.6 };
    const en = b.def.entrance; const v = b.vis; v.a = 1; v.u = 1; v.y = 0;
    if (en === 'rift') { v.a = clamp((t - 1.0) / 0.9, 0, 1); v.s = 0.7 + 0.3 * ease(v.a); if (!c.evt.r && t > 0.2) { c.evt.r = 1; audio.rumble('impact'); } if (!c.evt.r2 && t > 1.0) { c.evt.r2 = 1; eng.shake = Math.max(eng.shake, 0.8); eng.rings.push({ x: b.x, z: b.z, r: 1, max: b.r * 3, t: 0, dur: 0.7, color: b.color }); } }
    else if (en === 'beam') { v.a = clamp((t - 1.15) / 0.4, 0, 1); if (!c.evt.r && t > 0.5) { c.evt.r = 1; audio.play('beam'); } if (!c.evt.r2 && t > 1.2) { c.evt.r2 = 1; eng.shake = Math.max(eng.shake, 0.9); eng.flash = 0.7; eng.rings.push({ x: b.x, z: b.z, r: 1, max: b.r * 4, t: 0, dur: 0.8, color: '#ffffff' }); eng.burst(b.x, 1, b.z, 60, b.color, 26, 0.6); } }
    else if (en === 'slam') { const fall = clamp((t - 0.3) / 1.0, 0, 1); v.y = (1 - fall * fall) * 26; v.a = clamp(t / 0.3, 0, 1); if (!c.evt.r && fall >= 1) { c.evt.r = 1; eng.shake = 1; eng.audioImpact(); for (let i = 0; i < 3; i++) eng.rings.push({ x: b.x, z: b.z, r: 1, max: 46, t: -i * 0.18, dur: 0.9, color: b.color }); eng.burst(b.x, 0.5, b.z, 70, b.color, 24, 0.6); } }
    else if (en === 'unfurl') { v.a = clamp(t / 0.5, 0, 1); v.u = ease(clamp((t - 0.6) / 1.5, 0, 1)); if (!c.evt.r && t > 0.6) { c.evt.r = 1; audio.rumble('impact'); } if (!c.evt.r2 && v.u >= 1) { c.evt.r2 = 1; eng.shake = Math.max(eng.shake, 0.7); eng.rings.push({ x: b.x, z: b.z, r: 1, max: b.r * 3.5, t: 0, dur: 0.7, color: b.color }); } }
    if (!c.evt.roar && t > 1.55) { c.evt.roar = 1; audio.roar(themeIdx(b.def.id)); eng.shake = Math.max(eng.shake, 0.6); }
    if (t >= c.dur) endCine(eng);
  } else if (c.kind === 'death' && b) {
    const k = clamp(t / c.dur, 0, 1); eng.camF = { x: b.x * 0.8 + p.x * 0.2, z: b.z * 0.8 + p.z * 0.2, d: b.r * 3.4 + 10 - k * 3, h: 7 + b.r * 0.5 };
    const aim = Math.atan2(b.x - p.x, b.z - p.z); eng.cam.yaw += wrapA(aim - eng.cam.yaw) * Math.min(1, 3 * dt) + dt * 0.1; eng.cam.manual = 1;
    eng.shake = Math.max(eng.shake, 0.35 + 0.4 * k);
    const kind = b.def.death;
    if (Math.random() < 0.8) eng.burst(b.x + (Math.random() - 0.5) * b.r * 2, 1 + Math.random() * b.r, b.z + (Math.random() - 0.5) * b.r * 2, kind === 'shatter' ? 8 : 3, Math.random() < 0.3 ? '#ffffff' : b.color, kind === 'implode' ? 6 : 16, 0.4);
    if (!c.evt.a && k > 0.25) { c.evt.a = 1; eng.flash = 0.35; eng.rings.push({ x: b.x, z: b.z, r: 1, max: b.r * 3, t: 0, dur: 0.6, color: '#ffffff' }); }
    if (!c.evt.b && k > 0.9) { c.evt.b = 1; eng.flash = 0.9; eng.burst(b.x, 2, b.z, 140, b.color, 36, 0.6); audio.play('win'); }
    if (t >= c.dur) endCine(eng);
  } else if (c.kind === 'storm') {
    eng.camF = { x: p.x, z: p.z, d: 15, h: 5.2 }; eng.cam.manual = 1;
    const n = c.n; const tNext = 1.0 + (c.evt.i || 0) * 0.3;
    if ((c.evt.i || 0) < n && t > tNext) { c.evt.i = (c.evt.i || 0) + 1; eng.flash = Math.max(eng.flash, 0.45); eng.shake = Math.max(eng.shake, 0.25); }
    if (!c.evt.fin && t > c.dur - 0.6) { c.evt.fin = 1; eng.flash = 1; eng.shake = 1; audio.rumble('impact'); }
    if (t >= c.dur) endCine(eng);
  }
}

export function endCine(eng: any) {
  const c = eng.cine; if (!c) return; eng.cine = null; eng.camF = null;
  const b = c.boss;
  if (c.kind === 'world') { eng.mech = initMech(eng, WORLDS[eng.mechWorld].mech); eng.haz = newHaz(); eng.zones = []; eng.projs = []; eng.rings = []; eng.arenaR = 0; }
  else if (c.kind === 'boss' && b) { b.vis = { a: 1, u: 1, y: 0, s: 1 }; b.spawnT = 0; b.atk = 1.2; eng.banner = { text: b.def.name.toUpperCase(), sub: b.def.title, key: ++eng.bannerKey, t: 2.2 }; eng.syncMusicLight(true); }
  else if (c.kind === 'death' && b) { b.dying = false; eng.kill(b); eng.haz = newHaz(); eng.zones = []; eng.projs = eng.projs.filter((q) => q.friendly); eng.flash = 0.8; }
  else if (c.kind === 'storm') { eng.afterStorm(); }
}

// ---- drawing
export function drawCine(eng: any) {
  const c = eng.cine; if (!c) return; const ctx = eng.ctx; const { W, H } = eng; const t = c.t;
  const bar = H * 0.115 * ease(clamp(t / 0.55, 0, 1)) * (c.dur - t < 0.4 ? clamp((c.dur - t) / 0.4, 0, 1) : 1);
  ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar);
  const sc = (txt: string, x: number, y: number, size: number, col: string, a: number, weight = 700, ls = 0.2, small = true) => {
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.font = `${small ? 'small-caps ' : ''}${weight} ${size}px Orbitron, "Trebuchet MS", sans-serif`; try { ctx.letterSpacing = `${ls * size}px`; } catch { /* old browsers */ }
    ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.strokeText(txt, x, y); ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 18; ctx.fillText(txt, x, y); ctx.restore();
  };
  if (c.kind === 'world') {
    const w = WORLDS[eng.mechWorld]; const a = clamp(t / 0.5, 0, 1) * clamp((c.dur - t) / 0.4, 0, 1);
    sc(`world ${w.id}  ·  ${w.chapter === 3 ? 'chapter three · the origin rift' : w.chapter === 2 ? 'beyond the multiverse' : 'chapter one'}`, W / 2, bar + H * 0.05, Math.max(12, H * 0.022), '#cdb8ff', a, 600, 0.3);
    sc(w.name, W / 2, bar + H * 0.105, Math.max(22, H * 0.058), w.accent, a, 800, 0.12);
    sc(w.mechName, W / 2, H - bar - H * 0.115, Math.max(16, H * 0.034), '#ffd23f', a, 800, 0.15);
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.fillStyle = '#e9e6ff'; ctx.font = `${Math.max(12, H * 0.021)}px sans-serif`; wrap(ctx, w.mechDesc, W / 2, H - bar - H * 0.078, Math.min(W * 0.8, 900), Math.max(14, H * 0.027)); ctx.font = `italic ${Math.max(12, H * 0.02)}px sans-serif`; ctx.fillStyle = '#c9a8ff'; ctx.fillText('“' + w.thought + '”', W / 2, bar + H * 0.152); ctx.restore();
    if (w.chapter === 3) {
      // animated rift: a crack of light tears open across the sky while fragments of her essence gather
      const fi = w.id - 25; const ra = clamp(t / 0.6, 0, 1) * clamp((c.dur - t) / 0.5, 0, 1);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const cx = W / 2, top = bar + H * 0.19, bot = H - bar - H * 0.2, open = ease(clamp((t - 0.4) / 2.2, 0, 1));
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const [lw, al, col] of [[16, 0.12, w.accent], [7, 0.35, w.accent], [2.5, 0.95, '#ffffff']] as any[]) {
        ctx.strokeStyle = hexA(col, al * ra); ctx.lineWidth = lw; ctx.beginPath();
        const n = 14; for (let i = 0; i <= n; i++) { const u = i / n; const y = top + (bot - top) * u; const x = cx + Math.sin(u * 9 + fi * 2 + t * 1.2) * (W * 0.012 + open * W * 0.03 * Math.sin(u * Math.PI)); const mid = (top + bot) / 2; const yy = mid + (y - mid) * (0.25 + 0.75 * open); i ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); }
        ctx.stroke();
      }
      // six essence fragments: those already recovered burn bright, the current one pulses
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * TAU - Math.PI / 2 + t * 0.15; const rx = W * 0.17, ry = H * 0.05; const px = cx + Math.cos(ang) * rx, py = (top + bot) / 2 + Math.sin(ang) * ry;
        const have = i < fi, cur = i === fi; const pr = (cur ? 0.7 + 0.3 * Math.sin(t * 6) : 1) * (have || cur ? 1 : 0.25);
        const g = ctx.createRadialGradient(px, py, 0, px, py, H * 0.03 * (cur ? 1.6 : 1)); g.addColorStop(0, hexA(have || cur ? '#ffd9f0' : '#7a6a88', 0.95 * pr * ra)); g.addColorStop(1, hexA('#ff9ad5', 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, H * 0.03 * (cur ? 1.6 : 1), 0, TAU); ctx.fill();
        if (cur) { ctx.strokeStyle = hexA('#ffffff', 0.5 * ra); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(cx, (top + bot) / 2); ctx.stroke(); }
      }
      ctx.restore();
      ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe0f2'; ctx.font = `italic ${Math.max(12, H * 0.022)}px sans-serif`;
      wrap(ctx, w.story || '', W / 2, bar + H * 0.2 + H * 0.37, Math.min(W * 0.72, 820), Math.max(15, H * 0.029)); ctx.restore();
      sc(`essence fragment ${['I', 'II', 'III', 'IV', 'V', 'VI'][fi]} / VI`, W / 2, bar + H * 0.19 + H * 0.31 + H * 0.12, Math.max(12, H * 0.022), '#ff9ad5', a, 700, 0.3);
    }
  } else if (c.kind === 'boss' && c.boss) {
    const d = c.boss.def; const a = clamp((t - 1.7) / 0.5, 0, 1) * clamp((c.dur - t) / 0.45, 0, 1);
    sc(d.name, W / 2, H - bar - H * 0.095, Math.max(26, H * 0.078), d.color === '#000000' ? '#ffffff' : d.color, a, 800, 0.16);
    sc(d.title, W / 2, H - bar - H * 0.04, Math.max(13, H * 0.026), '#ffffff', a * 0.9, 600, 0.35);
    if (c.boss.def.entrance === 'beam') { const k = clamp((t - 0.3) / 1.0, 0, 1); if (k > 0 && k < 1) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = hexA(d.color, 0.55 * (1 - Math.abs(k - 0.5) * 1.4)); ctx.fillRect(W * (0.1 + 0.8 * k) - 20, 0, 40, H); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(W * (0.1 + 0.8 * k) - 4, 0, 8, H); } }
  } else if (c.kind === 'storm') {
    ctx.fillStyle = 'rgba(0,0,0,0)';
    sc('pantheon of the singularity', W / 2, bar + H * 0.065, Math.max(18, H * 0.05), '#ffffff', clamp(t / 0.7, 0, 1) * clamp((c.dur - t) / 0.4, 0, 1), 800, 0.2);
    sc(`${c.n} sovereigns descend`, W / 2, bar + H * 0.105, Math.max(12, H * 0.022), '#ff9ad5', clamp(t / 0.9, 0, 1) * clamp((c.dur - t) / 0.4, 0, 1), 600, 0.4);
  }
  if (c.kind === 'death' && c.boss && /^w(2[5-9]|30)$/.test(c.boss.def.key)) {
    // a fragment of her essence rises from the fallen guardian and streaks to the Voidweaver
    const fi = +c.boss.def.key.slice(1) - 25; const k = clamp((t - c.dur * 0.55) / (c.dur * 0.4), 0, 1);
    if (k > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const x = W * (0.5 - 0.0 * k), y = H * (0.5 - 0.1 * k) + Math.sin(t * 9) * 4; const r = H * (0.025 + 0.02 * Math.sin(t * 8));
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 5); g.addColorStop(0, 'rgba(255,240,250,0.95)'); g.addColorStop(0.3, 'rgba(255,154,213,0.6)'); g.addColorStop(1, 'rgba(255,154,213,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 5, 0, TAU); ctx.fill();
      for (let i = 0; i < 10; i++) { const an = t * 2 + i; ctx.fillStyle = 'rgba(255,220,240,0.7)'; ctx.fillRect(x + Math.cos(an) * r * (2 + k * 4), y + Math.sin(an) * r * (2 + k * 4), 3, 3); }
      ctx.restore();
      sc(`essence fragment ${['I', 'II', 'III', 'IV', 'V', 'VI'][fi]} / VI recovered`, W / 2, H - bar - H * 0.06, Math.max(14, H * 0.034), '#ff9ad5', k, 800, 0.2);
    }
  }
  ctx.restore();
  if (c.kind !== 'death' || true) { ctx.save(); ctx.textAlign = 'right'; ctx.font = `${Math.max(10, H * 0.016)}px sans-serif`; ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillText('ENTER / CLICK · SKIP', W - 16, H - bar - 10); ctx.restore(); }
}
function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number) {
  const words = text.split(' '); let line = ''; const lines: string[] = [];
  for (const w of words) { const test = line ? line + ' ' + w : w; if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test; } lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lh - (lines.length - 1) * lh * 0));
}

/** sky rifts + boss silhouettes storming in (drawn over the arena, below bars) */
export function drawStorm(eng: any) {
  const c = eng.cine; if (!c || c.kind !== 'storm') return; const ctx = eng.ctx; const { W, H } = eng; const t = c.t; const defs: BossDef[] = c.defs;
  const hy = H * 0.4;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const nR = Math.floor(clamp(t / 0.35, 0, 14));
  for (let i = 0; i < nR; i++) { const age = t - i * 0.35; const cx = W * ((i * 0.381 + 0.07) % 1); const h = H * (0.1 + 0.16 * ((i * 0.37) % 1)) * clamp(age * 2.2, 0, 1); const col = defs[i % defs.length].color; ctx.strokeStyle = hexA(col, 0.9); ctx.lineWidth = 3; ctx.shadowColor = col; ctx.shadowBlur = 20; ctx.beginPath(); let y = hy - h; ctx.moveTo(cx, y); for (let s = 0; s < 9; s++) { y += h * 2 / 9; ctx.lineTo(cx + Math.sin(i * 9 + s * 2.1 + t * 3) * (10 + age * 8), y); } ctx.stroke(); ctx.shadowBlur = 0; ctx.fillStyle = hexA(col, 0.12); ctx.fillRect(cx - 40, hy - h, 80, h * 2); }
  ctx.restore();
  const n = c.n; const items: { p: number; i: number }[] = [];
  for (let i = 0; i < n; i++) { const p = (t - 1.0 - i * 0.3) / 1.1; if (p > 0 && p < 1.15) items.push({ p, i }); }
  items.sort((a, b) => a.p - b.p);
  for (const { p, i } of items) { const d = defs[i]; const pp = Math.min(1, p); const frac = ((i * 0.618 + 0.1) % 0.8) + 0.1; const x = W * (0.5 + (frac - 0.5) * (0.35 + pp * 1.3)); const y = hy + pp * pp * H * 0.42; const R = H * (0.02 + 0.55 * Math.pow(pp, 2.2)); ctx.save(); ctx.globalAlpha = clamp(p * 4, 0, 1) * (p > 1 ? clamp(1 - (p - 1) / 0.15, 0, 1) : 1); drawBoss(ctx, d, x, y, R, eng.clock + i, { atk: 0.6, flash: p < 0.18 ? 1 : 0 }); if (p < 0.18) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,255,255,${0.6 * (1 - p / 0.18)})`; ctx.beginPath(); ctx.arc(x, y, R * 1.6, 0, TAU); ctx.fill(); } ctx.restore(); }
}

/** a boss drawn in the arena (normal / intro / dying) */
export function drawBossEntity(eng: any, e: any, cp: any) {
  const ctx = eng.ctx; const d = e.def; const R = e.r * 0.95 * cp.s;
  if (e.dying && eng.cine && eng.cine.boss === e) { drawBossDeath(ctx, d, cp.x, cp.y - e.vis.y * cp.s, R, eng.clock, clamp(eng.cine.t / eng.cine.dur, 0, 1), d.death); return; }
  const atk = e.boss?.cur ? clamp(Math.sin(Math.min(1, e.boss.cur.t / Math.max(0.5, e.boss.cur.dur)) * Math.PI) * 1.3, 0, 1) : 0;
  const v = e.vis; const sc = v.s ?? 1;
  const hpf = e.hp / e.max; const frz = e.frozenT > 0;
  drawBoss(ctx, d, cp.x, cp.y - v.y * cp.s * 1.0, R * sc, eng.clock + e.wob, { flash: e.flash > 0 ? 1 : 0, atk, unf: v.u, alpha: v.a, hp: hpf });
  if (frz) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(160,240,255,0.25)'; ctx.beginPath(); ctx.arc(cp.x, cp.y, R * 1.6, 0, TAU); ctx.fill(); ctx.restore(); }
}

// =================================================================================== web tether
export const newTether = () => ({ on: false, target: null as any, ang: 0, rad: 12, dir: 1, t: 0, cd: 0, yank: 0, yanked: [] as any[] });

export function gridAnchors() { return Array.from({ length: 8 }, (_, i) => ({ x: Math.sin((i / 8) * TAU + 0.2) * 36, z: Math.cos((i / 8) * TAU + 0.2) * 36, grid: true })); }

export function tetherPress(eng: any) {
  const T = eng.tether, p = eng.p;
  if (T.on || T.cd > 0 || eng.state !== 'playing' || eng.paused || eng.cine || eng.ult.active) { if (T.cd > 0) audio.play('deny'); return; }
  const reach = 38 + 3 * eng.lv('silk');
  const face = eng.aim ? Math.atan2(eng.aim.x - p.x, eng.aim.z - p.z) : eng.cam.yaw;
  let best: any = null, bs = 1e9;
  const consider = (o: any, kind: string, bonus = 0) => { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); const minD = (o.r || 0) + 5; if (d > reach + (o.r || 0) || d < minD * 0.6) return; const ang = Math.abs(wrapA(Math.atan2(dx, dz) - face)); if (ang > 1.5) return; const s = d + ang * 14 - bonus; if (s < bs) { bs = s; best = { o, kind }; } };
  for (const e of eng.enemies) if (e.kind === 'boss' && !e.dead && !e.dying && e.spawnT <= 0) consider(e, 'enemy', 14);
  for (const a of mechAnchors(eng)) consider(a, 'anchor', 4);
  for (const a of eng.gridAnch) consider(a, 'anchor', 0);
  if (eng.haz) for (const w of eng.haz.walls) if (w.t > w.rise) consider({ x: (w.x1 + w.x2) / 2, z: (w.z1 + w.z2) / 2 }, 'anchor', 0);
  if (best) {
    const o = best.o; const dx = p.x - o.x, dz = p.z - o.z; const d = Math.hypot(dx, dz);
    T.on = true; T.target = best; T.t = 0; T.ang = Math.atan2(dx, dz); T.rad = clamp(d, (o.r || 0) + 4, 22);
    const lat = p.vx * Math.cos(T.ang) - p.vz * Math.sin(T.ang); T.dir = lat < 0 ? -1 : 1; if (Math.abs(lat) < 1) T.dir = Math.random() < 0.5 ? 1 : -1;
    p.tetherLock = true; audio.play('tether'); eng.burst(o.x, 1.5, o.z, 10, eng.trailColor(), 10, 0.4); eng.tut.tethers++;
    eng.addStyle(2, 'WEB TETHER');
    if (T.target.kind === 'anchor' && T.target.o.grid) eng.pushText(o.x, 4, o.z, 'ANCHOR', '#aef3ff', 1);
  } else {
    const near = eng.enemies.filter((e: any) => !e.dead && e.kind !== 'boss' && e.kind !== 'dummy' ? e.spawnT <= 0 && Math.hypot(e.x - p.x, e.z - p.z) < 32 : e.kind === 'dummy' && Math.hypot(e.x - p.x, e.z - p.z) < 32);
    if (near.length) {
      T.cd = (3.2 - 0.3 * eng.lv('silk')) * (1 - 0.15 * eng.lv('starsilk')) * eng.cdMult; T.yank = 0.35; T.yanked = near;
      for (const e of near) { const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz) || 1; e.kx += (dx / d) * Math.min(95, d * 3.2); e.kz += (dz / d) * Math.min(95, d * 3.2); e.stunT = 0.9; e.pulledT = eng.t; }
      audio.play('tether'); eng.addStyle(5 + near.length * 0.5, 'WEB YANK'); eng.tut.tethers++; eng.shake = Math.max(eng.shake, 0.15);
      eng.pushText(p.x, 4.5, p.z, 'YANKED! SHRED THEM', '#aef3ff', 1.2);
    } else { audio.play('deny'); eng.pushText(p.x, 3.5, p.z, 'NO ANCHOR IN RANGE', '#9aa', 0.9); }
  }
}

export function tetherRelease(eng: any) {
  const T = eng.tether, p = eng.p; if (!T.on) return; T.on = false; p.tetherLock = false;
  const held = T.t; const tx = Math.cos(T.ang) * T.dir, tz = -Math.sin(T.ang) * T.dir;
  const sp = 54 * (1 + 0.1 * eng.lv('starsilk')) * clamp(0.7 + held * 0.35, 0.8, 1.4);
  p.dashT = 0.34; p.dvx = tx * sp; p.dvz = tz * sp; p.iframes = Math.max(p.iframes, 0.45); p.sling = 0.5; p.slingHit = new Set();
  T.cd = (2.4 - 0.2 * eng.lv('silk')) * (1 - 0.15 * eng.lv('starsilk')) * eng.cdMult; eng.stats.sling++;
  audio.play('sling'); eng.burst(p.x, 1.4, p.z, 24, eng.trailColor(), 18, 0.5);
  if (held > 0.5) eng.addStyle(14, 'WEB SLINGSHOT'); else eng.addStyle(4, 'TETHER');
}

export function tetherUpdate(eng: any, dt: number) {
  const T = eng.tether, p = eng.p; T.cd -= dt; if (T.yank > 0) T.yank -= dt;
  if (!T.on) return;
  const o = T.target.o; if (T.target.kind === 'enemy' && (o.dead || o.dying)) { tetherRelease(eng); return; }
  T.t += dt;
  const fwd = eng.keys.has('KeyW') || eng.keys.has('ArrowUp'), back = eng.keys.has('KeyS') || eng.keys.has('ArrowDown');
  const minR = (o.r || 0) + 4; if (fwd) T.rad -= 8 * dt; if (back) T.rad += 8 * dt; T.rad = clamp(T.rad, minR, 24);
  const v = 33 * (1 + 0.1 * eng.lv('starsilk')); T.ang += T.dir * Math.min(6, v / T.rad) * dt;
  p.x = o.x + Math.sin(T.ang) * T.rad; p.z = o.z + Math.cos(T.ang) * T.rad; p.vx = Math.cos(T.ang) * T.dir * v; p.vz = -Math.sin(T.ang) * T.dir * v; p.facing = Math.atan2(o.x - p.x, o.z - p.z);
  const pd = Math.hypot(p.x, p.z); if (pd > 46.8) { p.x *= 46.8 / pd; p.z *= 46.8 / pd; }
  if (Math.random() < 0.8) eng.burst(p.x, 1.2, p.z, 1, eng.trailColor(), 4, 0.3);
  eng.addStyle(dt * 3, '');
  if (T.t > 3.2 + 0.5 * eng.lv('silk')) tetherRelease(eng);
}

export function drawTether(eng: any) {
  const T = eng.tether, ctx = eng.ctx, p = eng.p; const a = eng.pa, b = eng.pb;
  const col = eng.trailColor();
  // anchors ready hint
  if (!T.on && T.cd <= 0 && eng.state === 'playing' && !eng.cine) { ctx.globalCompositeOperation = 'lighter'; for (const an of eng.gridAnch) { if (!eng.proj(an.x, 2.5, an.z, a)) continue; ctx.strokeStyle = 'rgba(170,243,255,0.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(a.x, a.y, 0.7 * a.s, 0, TAU); ctx.stroke(); if (eng.proj(an.x, 0, an.z, b)) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.strokeStyle = 'rgba(170,243,255,0.25)'; ctx.stroke(); } } ctx.globalCompositeOperation = 'source-over'; }
  const line = (ax: number, az: number, bx: number, bz: number, wob: number) => {
    if (!eng.proj(ax, 2.4, az, a) || !eng.proj(bx, 2.4, bz, b)) return; ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (const [w, al, c2] of [[9, 0.18, col], [4, 0.5, col], [1.6, 1, '#ffffff']] as any[]) { ctx.strokeStyle = hexA(c2.startsWith('#') ? c2 : '#ffffff', al); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a.x, a.y); const mx = (a.x + b.x) / 2 + Math.sin(eng.clock * 18) * wob, my = (a.y + b.y) / 2 + Math.cos(eng.clock * 15) * wob; ctx.quadraticCurveTo(mx, my, b.x, b.y); ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over';
  };
  if (T.on) { const o = T.target.o; line(p.x, p.z, o.x, o.z, 5); if (eng.proj(o.x, 2.4, o.z, a)) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = hexA(col, 0.6); ctx.beginPath(); ctx.arc(a.x, a.y, 0.9 * a.s, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; } }
  if (T.yank > 0) for (const e of T.yanked) if (!e.dead) line(p.x, p.z, e.x, e.z, 3);
}

// =================================================================================== The Banished (E)
export function banish(eng: any) {
  const p = eng.p; if (!eng.cfg.hasBanish || eng.state !== 'playing' || eng.paused || eng.cine) return;
  if (eng.banishCd > 0) { audio.play('deny'); return; }
  const face = eng.aim ? Math.atan2(eng.aim.x - p.x, eng.aim.z - p.z) : eng.cam.yaw;
  let t: any = null, bs = 1e9;
  for (const e of eng.enemies) { if (e.dead || e.dying || e.kind === 'dummy' || e.spawnT > 0 || e.stasis) continue; const d = Math.hypot(e.x - p.x, e.z - p.z); if (d > 55) continue; const s = d + Math.abs(wrapA(Math.atan2(e.x - p.x, e.z - p.z) - face)) * 16; if (s < bs) { bs = s; t = e; } }
  if (!t) { audio.play('deny'); return; }
  eng.banishCd = 11 * eng.cdMult; audio.play('banish'); eng.addStyle(8, 'BANISHED');
  const hit = (e: any) => { if (e.kind === 'boss') { if (e.banImm > 0) { eng.pushText(e.x, 4 + e.r, e.z, 'STASIS RESISTED', '#aef3ff', 1.2); return; } e.frozenT = 5; e.banImm = 14; eng.pushText(e.x, 4 + e.r, e.z, 'STASIS — 5s', '#aef3ff', 1.6); } else { e.stasis = true; e.frozenT = 9999; } eng.burst(e.x, 1.6, e.z, 36, '#aef3ff', 16, 0.5); eng.rings.push({ x: e.x, z: e.z, r: 1, max: e.r * 3, t: 0, dur: 0.5, color: '#aef3ff' }); };
  hit(t); if (t.kind !== 'boss') for (const e of eng.enemies) if (e !== t && !e.dead && e.kind !== 'boss' && e.kind !== 'dummy' && Math.hypot(e.x - t.x, e.z - t.z) < 6) hit(e);
}

// =================================================================================== party (host) remote players
export function mkRemote(m: any) {
  return { id: m.id, name: m.name, skin: m.skin, crown: m.crown, forge: m.forge || {}, prismatic: m.prismatic, x: 0, z: -4, vx: 0, vz: 0, facing: 0, stance: 'S', atk: false, aim: 0, hp: 100, max: 100, iframes: 0, walk: 0, moving: 0, channel: false, fireCd: 0, swCd: 0, dead: false, slowM: 1, dmgMul: 1, remote: true, crushSnd: 0 };
}

export function netInit(eng: any) {
  const net = eng.cfg.net; if (!net) return;
  eng.netT = 0; eng.remotes = []; eng.snap = null;
  const handler = (from: string, m: any) => {
    if (net.role === 'host') {
      if (m.t === 'in') { let r = eng.remotes.find((x: any) => x.id === from); if (!r) { const mem = party.members.find((x) => x.id === from); if (!mem) return; r = mkRemote(mem); r.max = eng.p.max; r.hp = r.max; eng.remotes.push(r); }
        if (!r.dead) { r.x = m.x; r.z = m.z; r.vx = m.vx; r.vz = m.vz; r.facing = m.f; r.stance = m.s; r.atk = m.a; r.aim = m.aim; r.walk = m.w; r.moving = m.mv; r.channel = m.a && m.s === 'S'; r.iframes = Math.max(r.iframes, m.inv ? 0.3 : 0); r.dmgMul = 1; r.tt = m.tt || null; } }
      else if (m.t === 'ev') { const r = eng.remotes.find((x: any) => x.id === from); if (!r) return; if (m.k === 'yank') { for (const e of eng.enemies) if (!e.dead && e.kind !== 'boss' && Math.hypot(e.x - r.x, e.z - r.z) < 32) { const dx = r.x - e.x, dz = r.z - e.z, d = Math.hypot(dx, dz) || 1; e.kx += dx / d * Math.min(95, d * 3.2); e.kz += dz / d * Math.min(95, d * 3.2); e.stunT = 0.9; e.pulledT = eng.t; } } else if (m.k === 'banish') { const e = eng.enemies.find((x: any) => x.id === m.id); if (e && !e.dead) { if (e.kind === 'boss') { if (!(e.banImm > 0)) { e.frozenT = 5; e.banImm = 14; } } else { e.stasis = true; e.frozenT = 9999; } } } }
      else if (m.t === 'left') { eng.remotes = eng.remotes.filter((x: any) => x.id !== from); }
    } else {
      if (m.t === 'snap') eng.snap = m; else if (m.t === 'end') eng.netEnd = m.res; else if (m.t === 'hostLeft') eng.netEnd = { lost: true };
    }
  };
  eng.netHandler = handler; party.handlers.add(handler);
  if (net.role === 'host') party.members.filter((m) => !m.host).forEach((m) => { const r = mkRemote(m); r.max = eng.p.max; r.hp = r.max; eng.remotes.push(r); });
}
export function netDestroy(eng: any) { if (eng.netHandler) party.handlers.delete(eng.netHandler); }

const R2 = (n: number) => Math.round(n * 100) / 100;
export function hostSnapshot(eng: any) {
  const pl = (o: any, id: string) => ({ id, name: o.name, x: R2(o.x), z: R2(o.z), f: R2(o.facing), s: o.stance, hp: Math.round(o.hp), max: o.max, inv: o.iframes > 0 ? 1 : 0, sk: o.skin, cr: o.crown ? 1 : 0, fg: o.forge, pr: o.prismatic ? 1 : 0, w: R2(o.walk), mv: R2(o.moving), ch: o.channel ? 1 : 0, tm: eng.teamOf(id), tt: id === 'host' ? (eng.tether.on && eng.tether.target ? [R2(eng.tether.target.o.x), R2(eng.tether.target.o.z)] : 0) : (o.tt ? [R2(o.tt.x), R2(o.tt.z)] : 0) });
  const H = eng.haz;
  return {
    t: 'snap', st: eng.isPvp ? 'playing' : eng.state, pw: eng.isPvp ? eng.pvpWinner : null, pv: eng.isPvp ? eng.pvpCounts() : null, rw: eng.wires.map((w: any) => [R2(w.x1), R2(w.z1), R2(w.x2), R2(w.z2), w.k]), wave: eng.wave, wl: eng.hudWaveLabel(), title: eng.hudTitle(), banner: eng.banner ? { text: eng.banner.text, sub: eng.banner.sub, key: eng.banner.key } : null,
    dust: Math.floor(eng.dust), score: Math.round(eng.score), kills: eng.stats.kills, left: eng.enemies.filter((e: any) => !e.dead && e.kind !== 'dummy').length + eng.queue.length, theme: eng.theme, freeze: eng.timeFreeze > 0 ? 1 : 0, boss: eng.bossIntroCount,
    pl: [pl({ ...eng.p, name: party.me.name, skin: eng.cfg.skin, crown: eng.cfg.crown, forge: eng.cfg.forge, prismatic: eng.cfg.prismatic }, 'host'), ...eng.remotes.map((r: any) => pl(r, r.id))],
    en: eng.enemies.filter((e: any) => !e.dead).map((e: any) => ({ id: e.id, k: e.kind, x: R2(e.x), z: R2(e.z), r: e.r, hp: Math.round(e.hp), mx: Math.round(e.max), c: e.color, c2: e.color2, sh: e.shape, ar: e.arms, n: e.name, d: e.def?.id, sp: e.spawnT > 0 ? 1 : 0, fl: e.flash > 0 ? 1 : 0, wob: e.wob, ca: e.boss?.cur ? [e.boss.cur.type, R2(e.boss.cur.t), R2(e.boss.cur.dur)] : 0, st: e.stasis || e.frozenT > 0 ? 1 : 0 })),
    pr: eng.projs.filter((q: any) => !q.dead).slice(0, 220).map((q: any) => [R2(q.x), R2(q.z), R2(q.vx), R2(q.vz), q.r, q.friendly ? 1 : 0, q.color, q.big ? 1 : 0]),
    zn: eng.zones.map((z: any) => ({ x: R2(z.x), z: R2(z.z), r: z.r, t: R2(z.t), dur: z.dur, color: z.color, kind: z.kind })),
    rg: eng.rings.map((r: any) => ({ x: R2(r.x), z: R2(r.z), r: r.r, max: r.max, t: R2(r.t), dur: r.dur, color: r.color })),
    or: eng.orbs.slice(0, 80).map((o: any) => [R2(o.x), R2(o.z)]),
    hz: H ? {
      beams: H.beams.map((b: any) => ({ x: R2(b.x), z: R2(b.z), ang: R2(b.ang), len: b.len, w: b.w, t: R2(b.t), tele: b.tele, dur: b.dur, color: b.color, pulse: b.pulse })),
      wells: H.wells.map((w: any) => ({ x: R2(w.x), z: R2(w.z), r: R2(w.r), rmax: w.rmax, t: R2(w.t), dur: w.dur, color: w.color, core: w.core })),
      walls: H.walls.map((w: any) => ({ x1: w.x1, z1: w.z1, x2: w.x2, z2: w.z2, t: R2(w.t), rise: w.rise, dur: w.dur })),
      lines: H.lines.map((l: any) => ({ x1: l.x1, z1: l.z1, x2: l.x2, z2: l.z2, t: R2(l.t), tele: l.tele, dur: l.dur, w: l.w, color: l.color })),
      sweeps: H.sweeps.map((s: any) => ({ nx: s.nx, nz: s.nz, pos: R2(s.pos), gapC: s.gapC, gapW: s.gapW, color: s.color })),
      clones: H.clones.map((c: any) => ({ x: R2(c.x), z: R2(c.z), state: c.state, color: c.color })),
      shocks: H.shocks.map((s: any) => ({ x: s.x, z: s.z, r: R2(s.r), max: s.max, color: s.color })),
      pulses: H.pulses.map((s: any) => ({ x: s.x, z: s.z, r: R2(s.r), max: s.max, t: R2(s.t), delay: s.delay, color: s.color })),
      cones: H.cones.map((c: any) => ({ e: { x: R2(c.e.x), z: R2(c.e.z) }, ang: c.ang, half: c.half, len: c.len, t: R2(c.t), tele: c.tele, color: c.color, fired: c.fired })),
      drains: H.drains.map((d: any) => ({ e: { x: R2(d.e.x), z: R2(d.e.z) }, ang: R2(d.ang), t: R2(d.t), tele: d.tele, dur: d.dur, color: d.color })),
    } : null,
    mech: eng.mech ? { id: eng.mech.id, s: eng.mech.s, o: eng.mech.o, t: eng.mech.t, parts: eng.mech.parts ? eng.mech.parts.map((q: any) => ({ id: q.id, s: q.s, o: q.o, t: q.t })) : undefined } : null,
  };
}

export function applySnapshot(eng: any) {
  const s = eng.snap; if (!s) return; eng.snap = null;
  if (eng.isPvp) {
    if (!eng.pvpOver) { eng.state = 'playing'; if (s.pw !== null && s.pw !== undefined) { eng.pvpOver = true; eng.pvpWinner = s.pw; eng.state = s.pw === eng.myTeam() ? 'won' : 'lost'; eng.endTimer = 2.5; audio.play(eng.state === 'won' ? 'win' : 'lose'); } }
    eng.pvpInfo = s.pv;
  } else eng.state = s.st;
  eng.wires = (s.rw || []).map((w: any) => ({ x1: w[0], z1: w[1], x2: w[2], z2: w[3], k: w[4] }));
  eng.wave = s.wave; eng.snapMeta = { wl: s.wl, title: s.title, left: s.left };
  if (s.banner && (!eng.banner || eng.banner.key !== s.banner.key)) eng.banner = { ...s.banner, t: 2.4 };
  eng.dust = s.dust; eng.score = s.score; eng.stats.kills = s.kills; eng.theme = s.theme; eng.timeFreeze = s.freeze ? 1 : 0;
  const byId = new Map(eng.enemies.map((e: any) => [e.id, e]));
  eng.enemies = s.en.map((n: any) => { let e: any = byId.get(n.id); const def = n.d ? defById(n.d) : undefined; if (!e) { e = { id: n.id, x: n.x, z: n.z, kx: 0, kz: 0, vis: { a: 1, u: 1, y: 0, s: 1 }, hx: n.x, hz: n.z, dead: false, atk: 0, pulledT: -99 }; } e.tx = n.x; e.tz = n.z; e.kind = n.k; e.r = n.r; e.hp = n.hp; e.max = n.mx; e.color = n.c; e.color2 = n.c2; e.shape = n.sh; e.arms = n.ar; e.name = n.n; e.def = def; e.spawnT = n.sp ? 1 : 0; e.flash = n.fl ? 0.05 : 0; e.wob = n.wob; e.boss = n.ca ? { cur: { type: n.ca[0], t: n.ca[1], dur: n.ca[2] } } : (def ? { cur: null } : undefined); e.stasis = !!n.st; return e; });
  eng.projs = s.pr.map((q: any) => ({ x: q[0], z: q[1], vx: q[2], vz: q[3], r: q[4], friendly: !!q[5], color: q[6], big: !!q[7], life: 2, dmg: 0 }));
  eng.zones = s.zn; eng.rings = s.rg; eng.orbs = s.or.map((o: any) => ({ x: o[0], z: o[1], val: 0, t: 1, vx: 0, vz: 0 }));
  eng.haz = s.hz || newHaz(); if (s.mech) eng.mech = s.mech; else eng.mech = null;
  // players
  const me = party.members.length ? null : null; void me;
  eng.pls = s.pl;
  const mine = s.pl.find((x: any) => x.id === eng.myId);
  if (mine) { if (mine.hp < eng.p.hp - 0.5) { eng.hurtFlash = 1; eng.shake = Math.max(eng.shake, 0.3); audio.play('hurt'); } eng.p.hp = mine.hp; eng.p.max = mine.max; }
}
export function clientSmooth(eng: any, dt: number) { for (const e of eng.enemies) if (e.tx !== undefined) { const k = Math.min(1, dt * 14); e.x += (e.tx - e.x) * k; e.z += (e.tz - e.z) * k; if (e.flash > 0) e.flash -= dt; } for (const q of eng.projs) { q.x += q.vx * dt; q.z += q.vz * dt; } }
