// @ts-nocheck
// Signature boss attack library. Every attack is telegraphed on the spacetime grid, then resolves.
import { ATTACK_INFO, AttackType } from './data';
import { hexA } from './creature';

export const ARENA_R = 48;
const TAU = Math.PI * 2;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const RAINBOW = ['#ff4d4d', '#ff9a3c', '#ffe14a', '#5aff7a', '#4aa8ff', '#8a6aff', '#d04cff'];

export const newHaz = () => ({ beams: [], wells: [], walls: [], lines: [], sweeps: [], clones: [], shocks: [], pulses: [], cones: [], drains: [] as any[] });
export const clearHaz = (eng: any) => { eng.haz = newHaz(); };

export function beginAttack(eng: any, e: any, type: AttackType) {
  const b = e.boss;
  b.cur = { type, t: 0, dur: ATTACK_INFO[type].dur, n: 0, a: Math.random() * TAU, acc: 0, done: false, d: {} };
  eng.audioBossCue();
}

const col = (e: any, i = 0) => (i % 2 ? e.color2 === '#000000' ? '#ffffff' : e.color : e.color);

/** called each frame while a boss attack is active. */
export function runAttack(eng: any, e: any, c: any, dt: number, phase: number) {
  const H = eng.haz;
  const tp = eng.nearest(e.x, e.z);
  const ang0 = Math.atan2(tp.x - e.x, tp.z - e.z); // sin/cos convention: x = sin, z = cos
  const dmg = e.dmg;
  const beam = (a: number, o: any) => H.beams.push({ x: e.x, z: e.z, ang: a, omega: 0, len: 60, w: 1.6, t: 0, tele: 1.2, dur: 3.2, dmg: dmg * 0.55, color: e.color, follow: e, cd: 0, ...o });
  switch (c.type as AttackType) {
    case 'crossbeam': if (!c.n) { c.n = 1; const dir = Math.random() < 0.5 ? 1 : -1; for (let k = 0; k < 4; k++) beam(c.a + k * Math.PI / 2, { omega: dir * (0.5 + phase * 0.12), tele: 1.3, dur: 3.9 }); } break;
    case 'clockhands': if (!c.n) { c.n = 1; beam(c.a, { omega: 0.32, len: 30, w: 2.4, tele: 1.1, dur: 4.0 }); beam(c.a + 2, { omega: -0.85 - phase * 0.1, len: 46, w: 1.2, tele: 1.1, dur: 4.0 }); } break;
    case 'prismfan': if (!c.n) { c.n = 1; for (let k = 0; k < 7; k++) beam(ang0 - 0.85 + k * 0.285, { omega: 0.42, w: 1.1, len: 58, tele: 1.0, dur: 3.4, color: RAINBOW[k], dmg: dmg * 0.45 }); } break;
    case 'jetpair': if (!c.n) { c.n = 1; const dir = Math.random() < 0.5 ? 1 : -1; for (let k = 0; k < 2; k++) beam(ang0 + k * Math.PI, { omega: dir * 0.55, w: 2.7, len: 72, tele: 1.2, dur: 3.9, pulse: true }); } break;
    case 'stringweb': if (!c.n) { c.n = 1; const n = 9 + phase * 2; for (let k = 0; k < n; k++) beam(c.a + (k / n) * TAU, { omega: 0.22, w: 0.55, len: 58, tele: 1.5, dur: 4.2, dmg: dmg * 0.4 }); } break;
    case 'sealbreak': if (!c.n) { c.n = 1; const n = 5 + phase * 3; for (let k = 0; k < n; k++) beam(c.a + (k / n) * TAU, { omega: (k % 2 ? 1 : -1) * 0.3, w: 1.5, len: 62, tele: 0.9, dur: 4.0, color: '#fff4c8' }); eng.rings.push({ x: e.x, z: e.z, r: 1, max: 22, t: 0, dur: 0.6, color: '#ffffff' }); } break;
    case 'gravwells': if (!c.n) { c.n = 1; for (let k = 0; k < 3; k++) { const a = ang0 + (k - 1) * 1.7 + rnd(-.3, .3), r = rnd(9, 16); H.wells.push({ x: clampA(tp.x + Math.sin(a) * r), z: clampA(tp.z + Math.cos(a) * r), r: 2, rmax: 11 + phase * 2, t: -0.4 * k, dur: 3.2, pull: 15, dmg: dmg * 0.6, color: e.color }); } } break;
    case 'maelstrom': if (!c.n) { c.n = 1; H.wells.push({ x: e.x, z: e.z, r: 2, rmax: 27, t: -0.5, dur: 3.1, pull: 19, dmg: dmg * 0.7, color: e.color, follow: e, core: e.r + 1 }); } break;
    case 'meteors': {
      c.acc += dt;
      while (c.acc > 0.26 && c.t < c.dur - 1.0) { c.acc -= 0.26; const tgt = Math.random() < 0.5 ? tp : { x: rnd(-ARENA_R, ARENA_R) * 0.8, z: rnd(-ARENA_R, ARENA_R) * 0.8 }; eng.zones.push({ x: clampA(tgt.x + rnd(-4, 4)), z: clampA(tgt.z + rnd(-4, 4)), r: 5.2, t: 0, dur: 1.0, dmg, color: e.color, kind: 'meteor' }); }
      break;
    }
    case 'thornburst': {
      const wave = Math.floor((c.t - 0.3) / 0.7);
      if (wave >= 0 && wave > c.n - 1 && wave < 4) {
        c.n = wave + 1; const n = 10 + wave * 4, R0 = e.r + 4 + wave * 7, gap = ang0 + rnd(-0.5, 0.5);
        for (let i = 0; i < n; i++) { const a = (i / n) * TAU; if (Math.abs(((a - gap + Math.PI * 3) % TAU) - Math.PI) < 0.42) continue; eng.zones.push({ x: e.x + Math.sin(a) * R0, z: e.z + Math.cos(a) * R0, r: 3, t: 0, dur: 0.85, dmg, color: e.color, kind: 'thorn' }); }
      }
      break;
    }
    case 'lavalanes': {
      if (!c.n) { c.n = 1; const dx = Math.sin(ang0), dz = Math.cos(ang0), px = dz, pz = -dx; const off = rnd(-3, 3);
        for (let k = 0; k < 5; k++) for (let s = -8; s <= 8; s++) eng.zones.push({ x: clampA(px * ((k - 2) * 12 + off) + dx * s * 5.8), z: clampA(pz * ((k - 2) * 12 + off) + dz * s * 5.8), r: 4.2, t: -k * 0.5, dur: 1.0, dmg, color: e.color, kind: 'lava' }); }
      break;
    }
    case 'bonespears': if (!c.n) { c.n = 1; for (let l = -1; l <= (phase > 0 ? 1 : 0); l++) { const a = ang0 + l * 0.38; for (let i = 1; i < 11; i++) eng.zones.push({ x: clampA(e.x + Math.sin(a) * (e.r + i * 4.4)), z: clampA(e.z + Math.cos(a) * (e.r + i * 4.4)), r: 2.5, t: -i * 0.09, dur: 0.65, dmg, color: e.color, kind: 'spear' }); } } break;
    case 'silence': {
      if (c.n < 3 && c.t > 0.3 + c.n * 0.8) { c.n++; const px = tp.x + (c.n > 1 ? tp.vx * 0.5 : 0), pz = tp.z + (c.n > 1 ? tp.vz * 0.5 : 0); eng.zones.push({ x: clampA(px), z: clampA(pz), r: 7.5, t: 0, dur: 1.3, dmg: dmg * 0.5, color: e.color, kind: 'silence', effect: 'silence' }); }
      break;
    }
    case 'icewalls': if (!c.n) { c.n = 1; for (let k = 0; k < 5 + phase; k++) { const a = ang0 + (k / (5 + phase)) * TAU; const r = rnd(9, 15); const cx = tp.x + Math.sin(a) * r, cz = tp.z + Math.cos(a) * r; const o = a + Math.PI / 2 + rnd(-.4, .4); const hl = 8; H.walls.push({ x1: clampA(cx - Math.sin(o) * hl), z1: clampA(cz - Math.cos(o) * hl), x2: clampA(cx + Math.sin(o) * hl), z2: clampA(cz + Math.cos(o) * hl), t: -k * 0.12, rise: 0.8, dur: 3.2, w: 1.4, color: e.color, dmg: dmg * 0.5 }); } } break;
    case 'tidalwave': {
      if (c.n < 2 && c.t > 0.8 + c.n * 1.5) { c.n++; const a = Math.round(ang0 / (Math.PI / 2)) * (Math.PI / 2) + (c.n === 2 ? Math.PI / 2 : 0); const nx = Math.sin(a + Math.PI), nz = Math.cos(a + Math.PI); const px = nz, pz = -nx; const gap = (tp.x * px + tp.z * pz) + rnd(-10, 10);
        H.sweeps.push({ nx, nz, pos: -54, speed: 22, gapC: gap, gapW: 10, w: 3.2, t: 0, color: e.color, dmg: dmg * 1.1 }); }
      break;
    }
    case 'shockslam': {
      if (c.n < 3 && c.t > 0.6 + c.n * 0.75) { c.n++; H.shocks.push({ x: e.x, z: e.z, r: 1, speed: 21 + phase * 3, w: 2.2, max: 70, color: e.color, dmg: dmg * 0.9, hit: new Set() }); eng.shake = Math.max(eng.shake, 0.5); eng.audioImpact(); eng.burst(e.x, 0.6, e.z, 24, e.color, 14, 0.5); }
      break;
    }
    case 'rewind': if (!c.n) { c.n = 1; H.pulses.push({ x: e.x, z: e.z, r: 1, max: 62, speed: 34, t: 0, color: e.color, hit: new Set(), delay: 0.7, e }); } break;
    case 'mirrors': {
      if (!c.n) { c.n = 1; for (let k = 0; k < 4; k++) H.clones.push({ x: e.x, z: e.z, vx: 0, vz: 0, a: (k / 4) * TAU, t: 0, launch: 1.4 + k * 0.42, life: 0, state: 'orbit', color: e.color, boss: e, dmg: dmg * 0.9 }); }
      break;
    }
    case 'sunforge': {
      if (c.n < 4 && c.t > 0.5 + c.n * 0.55) { const a = ang0 + (c.n - 1.5) * 0.45; c.n++; eng.projs.push({ x: e.x + Math.sin(a) * e.r, z: e.z + Math.cos(a) * e.r, vx: Math.sin(a) * 8 * eng.speedM, vz: Math.cos(a) * 8 * eng.speedM, r: 2.1, dmg: dmg * 1.0, life: 6, friendly: false, color: e.color, fuse: 1.7 + 0.2 * c.n, burst: 12 + phase * 3, big: true }); }
      break;
    }
    case 'satellites': {
      if (!c.n) { c.n = 1; c.d.list = []; const n = 6 + phase; for (let k = 0; k < n; k++) { const q = { x: e.x, z: e.z, vx: 0, vz: 0, r: 1.0, dmg: dmg * 0.8, life: 8, friendly: false, color: e.color, orbit: { e, a: (k / n) * TAU, rad: e.r + 3.6, w: 2.3 }, blade: true }; eng.projs.push(q); c.d.list.push(q); } }
      if (c.d.list) { const rel = Math.floor((c.t - 1.7) / 0.2); while (c.d.rel === undefined ? rel >= 0 : (c.d.rel < rel && c.d.rel < c.d.list.length)) { c.d.rel = (c.d.rel ?? -1) + 1; const q = c.d.list[c.d.rel]; if (!q || q.dead) { if (c.d.rel >= c.d.list.length) break; continue; } const a = Math.atan2(tp.x - q.x, tp.z - q.z); q.orbit = null; q.vx = Math.sin(a) * 26 * eng.speedM; q.vz = Math.cos(a) * 26 * eng.speedM; q.life = 3; if (c.d.rel >= c.d.list.length - 1) break; } }
      break;
    }
    case 'stardrain': {
      if (!c.n) { c.n = 1; H.drains.push({ e, ang: ang0, t: 0, tele: 0.9, dur: c.dur - 0.1, turn: 0.75 + phase * 0.12, color: e.color, w: 1.4, acc: 0 }); }
      break;
    }
    case 'devour': {
      if (!c.n) { c.n = 1; H.cones.push({ e, ang: ang0, half: 0.6, len: 36, t: 0, tele: 1.0, suck: 1.0, dur: 1.5, dmg: dmg * 1.6, color: e.color, fired: false }); }
      break;
    }
    case 'rift': {
      if (c.n < 5 && c.t > 0.25 + c.n * 0.32) { c.n++; const a = rnd(0, TAU); const px = tp.x + rnd(-6, 6), pz = tp.z + rnd(-6, 6); const dx = Math.sin(a), dz = Math.cos(a);
        H.lines.push({ x1: clampA(px - dx * 70), z1: clampA(pz - dz * 70), x2: px + dx * 70, z2: pz + dz * 70, t: 0, tele: 1.1, dur: 1.9, w: 2.2, dmg: dmg * 1.0, color: e.color }); }
      break;
    }
    case 'freezetime': {
      if (!c.n) { c.n = 1; eng.timeFreeze = 1.7; eng.banner = { text: 'FREEZE TIME', sub: 'Time has stopped.', key: ++eng.bannerKey, t: 1.8 }; eng.audioFreeze(); const n = 8 + phase * 2; for (let k = 0; k < n; k++) beam(ang0 - 1.1 + (k / (n - 1)) * 2.2, { omega: 0, w: 1.6, tele: 0.6, dur: 1.8, color: k % 2 ? '#08c8ff' : '#b36bff', len: 70 }); for (let k = 0; k < 3; k++) { const a = rnd(0, TAU); H.wells.push({ x: clampA(tp.x + Math.sin(a) * 10), z: clampA(tp.z + Math.cos(a) * 10), r: 2, rmax: 8, t: -0.2, dur: 3.2, pull: 14, dmg: dmg * 0.5, color: '#08c8ff' }); } }
      break;
    }
  }
}

const clampA = (v: number) => Math.max(-ARENA_R + 3, Math.min(ARENA_R - 3, v));

// ---------------------------------------------------------------------------------------------- update
const segDist = (px: number, pz: number, x1: number, z1: number, x2: number, z2: number) => {
  const dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz || 1; let t = ((px - x1) * dx + (pz - z1) * dz) / l2; t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + dx * t), pz - (z1 + dz * t));
};

export function updateHaz(eng: any, dt: number) {
  const H = eng.haz; if (!H) return;
  const players = eng.allPlayers();
  // beams
  for (const b of H.beams) {
    b.t += dt;
    if (b.follow) { if (b.follow.dead) { b.t = 99; continue; } b.x = b.follow.x; b.z = b.follow.z; }
    b.ang += b.omega * dt * (b.t < b.tele ? 0.25 : 1);
    if (b.t > b.tele && b.t < b.dur) {
      const dx = Math.sin(b.ang), dz = Math.cos(b.ang); const w = b.w * (b.pulse ? 0.7 + 0.5 * Math.sin(b.t * 8) : 1);
      b.cd -= dt;
      for (const pl of players) { const rx = pl.x - b.x, rz = pl.z - b.z; const al = rx * dx + rz * dz; if (al > 0 && al < b.len && Math.abs(rx * dz - rz * dx) < w + 0.9) eng.hurtPl(pl, b.dmg, 0.45); }
      if (b.cd <= 0) { b.cd = 0.5; eng.audioBeam(); }
    }
  }
  H.beams = H.beams.filter((b) => b.t < b.dur);
  // wells
  for (const w of H.wells) {
    w.t += dt; if (w.follow) { w.x = w.follow.x; w.z = w.follow.z; }
    if (w.t < 0) continue;
    const k = Math.min(1, w.t / (w.dur * 0.5)); w.r = 2 + (w.rmax - 2) * k;
    if (w.t < 0.8) continue;
    const dr = w.rmax * 1.0;
    for (const pl of players) { const dx = w.x - pl.x, dz = w.z - pl.z, d = Math.hypot(dx, dz) || 1; if (d < dr) { const f = w.pull * (1 - d / dr) * Math.min(1, (w.t - 0.8) / 0.6); if (!pl.tetherLock) { pl.x += dx / d * f * dt; pl.z += dz / d * f * dt; } if (d < (w.core || 2.6)) eng.hurtPl(pl, w.dmg, 0.5); } }
  }
  H.wells = H.wells.filter((w) => w.t < w.dur);
  // walls
  for (const w of H.walls) {
    w.t += dt; if (w.t < w.rise) continue;
    for (const pl of players) { const d = segDist(pl.x, pl.z, w.x1, w.z1, w.x2, w.z2); if (d < w.w + 0.9) { const dx = w.x2 - w.x1, dz = w.z2 - w.z1, l = Math.hypot(dx, dz) || 1; let nx = -dz / l, nz = dx / l; const side = (pl.x - w.x1) * nx + (pl.z - w.z1) * nz; if (side < 0) { nx = -nx; nz = -nz; } pl.x += nx * (w.w + 0.9 - d + 0.1); pl.z += nz * (w.w + 0.9 - d + 0.1); eng.hurtPl(pl, w.dmg, 0.6); } }
    for (const q of eng.projs) { if (q.dead) continue; if (segDist(q.x, q.z, w.x1, w.z1, w.x2, w.z2) < w.w + q.r) { q.dead = true; eng.burst(q.x, 1.4, q.z, 5, '#cfffff', 8, 0.3); } }
  }
  H.walls = H.walls.filter((w) => w.t < w.dur);
  // sweeps (tidal wall)
  for (const s of H.sweeps) {
    s.t += dt; s.pos += s.speed * dt;
    const px = s.nz, pz = -s.nx;
    for (const pl of players) { const along = pl.x * s.nx + pl.z * s.nz; if (Math.abs(along - s.pos) < s.w) { const perp = pl.x * px + pl.z * pz; if (Math.abs(perp - s.gapC) > s.gapW / 2) eng.hurtPl(pl, s.dmg, 0.6); } }
    for (const q of eng.projs) { if (q.friendly || q.dead) continue; const along = q.x * s.nx + q.z * s.nz; if (Math.abs(along - s.pos) < s.w) { const perp = q.x * px + q.z * pz; if (Math.abs(perp - s.gapC) > s.gapW / 2) q.dead = true; } }
  }
  H.sweeps = H.sweeps.filter((s) => s.pos < 56);
  // static rift lines
  for (const l of H.lines) {
    l.t += dt;
    if (l.t > l.tele && l.t < l.dur) { for (const pl of players) if (segDist(pl.x, pl.z, l.x1, l.z1, l.x2, l.z2) < l.w + 0.9) eng.hurtPl(pl, l.dmg, 0.5); if (!l.snd) { l.snd = true; eng.shake = Math.max(eng.shake, 0.25); eng.audioBeam(); } }
  }
  H.lines = H.lines.filter((l) => l.t < l.dur);
  // shock rings
  for (const s of H.shocks) {
    s.r += s.speed * dt;
    for (const pl of players) { if (s.hit.has(pl)) continue; const d = Math.hypot(pl.x - s.x, pl.z - s.z); if (Math.abs(d - s.r) < s.w + 0.8) { s.hit.add(pl); eng.hurtPl(pl, s.dmg, 0.5); } }
  }
  H.shocks = H.shocks.filter((s) => s.r < s.max);
  // rewind pulses
  for (const s of H.pulses) {
    s.t += dt; if (s.t < s.delay) continue; s.r += s.speed * dt;
    for (const pl of players) { if (s.hit.has(pl)) continue; const d = Math.hypot(pl.x - s.x, pl.z - s.z); if (Math.abs(d - s.r) < 2.2) { s.hit.add(pl); if (pl.iframes > 0) continue; eng.rewindPlayer(pl); eng.hurtPl(pl, s.e.dmg * 0.35, 0.4); } }
    for (const q of eng.projs) if (!q.friendly && !q.dead && !q._rw && Math.abs(Math.hypot(q.x - s.x, q.z - s.z) - s.r) < 2.5) { q.vx *= -1; q.vz *= -1; q._rw = true; }
  }
  H.pulses = H.pulses.filter((s) => s.r < s.max);
  // mirror clones
  for (const c of H.clones) {
    c.t += dt; if (c.boss.dead) { c.life = 99; continue; }
    if (c.state === 'orbit') { c.a += dt * 2.6; const rr = c.boss.r + 4.5; c.x = c.boss.x + Math.sin(c.a) * rr; c.z = c.boss.z + Math.cos(c.a) * rr; if (c.t > c.launch) { const tp = eng.nearest(c.x, c.z); const a = Math.atan2(tp.x - c.x, tp.z - c.z); c.vx = Math.sin(a) * 38 * eng.speedM; c.vz = Math.cos(a) * 38 * eng.speedM; c.state = 'tele'; c.tt = 0; c.ang = a; } }
    else if (c.state === 'tele') { c.tt += dt; c.x -= Math.sin(c.ang) * 3 * dt; c.z -= Math.cos(c.ang) * 3 * dt; if (c.tt > 0.55) c.state = 'dash'; }
    else { c.x += c.vx * dt; c.z += c.vz * dt; c.life += dt; for (const pl of players) if (Math.hypot(pl.x - c.x, pl.z - c.z) < 2.6) { eng.hurtPl(pl, c.dmg, 0.5); c.life = 99; eng.burst(c.x, 1.5, c.z, 14, c.color, 12, 0.4); } if (Math.hypot(c.x, c.z) > ARENA_R + 6) c.life = 99; if (c.life > 1.6) c.life = 99; }
  }
  H.clones = H.clones.filter((c) => c.life < 90);
  // cones (devour)
  for (const c of H.cones) {
    c.t += dt; if (c.e.dead) { c.t = 99; continue; }
    if (c.t > c.tele - 0.1 && c.t < c.tele + c.suck) { for (const pl of players) { const dx = c.e.x - pl.x, dz = c.e.z - pl.z, d = Math.hypot(dx, dz) || 1; if (d < c.len && !pl.tetherLock) { pl.x += dx / d * 13 * dt; pl.z += dz / d * 13 * dt; } } }
    if (!c.fired && c.t > c.tele + c.suck * 0.85) { c.fired = true; eng.shake = Math.max(eng.shake, 0.6); eng.audioImpact(); for (const pl of players) { const dx = pl.x - c.e.x, dz = pl.z - c.e.z, d = Math.hypot(dx, dz); const da = Math.abs(((Math.atan2(dx, dz) - c.ang + Math.PI * 3) % TAU) - Math.PI); if (d < c.len && (Math.PI - da) < c.half + 0.12) eng.hurtPl(pl, c.dmg, 0.6); else if (d < c.e.r + 3) eng.hurtPl(pl, c.dmg, 0.6); } eng.burst(c.e.x + Math.sin(c.ang) * c.e.r, 1.5, c.e.z + Math.cos(c.ang) * c.e.r, 30, c.color, 20, 0.5); }
  }
  H.cones = H.cones.filter((c) => c.t < c.dur);
  // star-drain beams
  for (const d of H.drains) {
    d.t += dt; if (d.e.dead) { d.t = 99; continue; }
    const tp = eng.nearest(d.e.x, d.e.z); const want = Math.atan2(tp.x - d.e.x, tp.z - d.e.z); let df = want - d.ang; while (df > Math.PI) df -= TAU; while (df < -Math.PI) df += TAU;
    const k = d.t < d.tele ? 1.6 : 1; d.ang += Math.max(-d.turn * k * dt, Math.min(d.turn * k * dt, df));
    if (d.t > d.tele) { d.acc -= dt; const dx = Math.sin(d.ang), dz = Math.cos(d.ang); for (const pl of players) { const rx = pl.x - d.e.x, rz = pl.z - d.e.z; const al = rx * dx + rz * dz; if (al > 0 && Math.abs(rx * dz - rz * dx) < d.w + 0.9 && !eng.wallBlocks(d.e.x, d.e.z, pl.x, pl.z)) { if (d.acc <= 0) { d.acc = 0.22; eng.hurtPl(pl, d.e.dmg * 0.22, 0.2); if (pl === eng.p) { eng.dust = Math.max(0, eng.dust - 1.2); eng.styleHit(0.98); } } } } }
  }
  H.drains = H.drains.filter((d) => d.t < d.dur);
}

// ---------------------------------------------------------------------------------------------- drawing
export function drawHazGround(eng: any) {
  const H = eng.haz; if (!H) return; const ctx = eng.ctx;
  ctx.globalCompositeOperation = 'lighter';
  const line3 = (pts: number[][], y: number, color: string, w: number, a: number) => { ctx.strokeStyle = hexA(color, a); ctx.lineWidth = w; ctx.beginPath(); eng.strokeLine3(pts, y); ctx.stroke(); };
  for (const b of H.beams) {
    const act = b.t > b.tele; const x2 = b.x + Math.sin(b.ang) * b.len, z2 = b.z + Math.cos(b.ang) * b.len; const w = b.w * (b.pulse && act ? 0.7 + 0.5 * Math.sin(b.t * 8) : 1);
    if (!act) line3([[b.x, b.z], [x2, z2]], 0.15, b.color, 2 + 2 * Math.sin(b.t * 20) ** 2, 0.35 + 0.4 * (b.t / b.tele));
    else { const fade = Math.min(1, (b.dur - b.t) * 3); line3([[b.x, b.z], [x2, z2]], 0.5, b.color, w * 14, 0.15 * fade); line3([[b.x, b.z], [x2, z2]], 0.5, b.color, w * 8, 0.4 * fade); line3([[b.x, b.z], [x2, z2]], 0.6, '#ffffff', w * 3, 0.95 * fade); }
  }
  for (const w of H.wells) { if (w.t < 0) continue; const k = Math.min(1, w.t / 0.8); for (let i = 0; i < 3; i++) { ctx.strokeStyle = hexA(w.color, (0.5 - i * 0.12) * k); ctx.lineWidth = 3 - i * .6; ctx.beginPath(); eng.strokeLine3(eng.circlePts(w.x, w.z, w.r * (1 - i * 0.22), 40), 0.1, true); ctx.stroke(); } ctx.strokeStyle = hexA(w.color, 0.4 * k); ctx.beginPath(); eng.strokeLine3(eng.circlePts(w.x, w.z, w.rmax, 48), 0.08, true); ctx.stroke(); for (let i = 0; i < 6; i++) { const a0 = (i / 6) * TAU + eng.clock * 3; const pts = []; for (let q = 0; q <= 8; q++) { const f = q / 8; const rr = w.rmax * (1 - f * .9); pts.push([w.x + Math.sin(a0 + f * 2.4) * rr, w.z + Math.cos(a0 + f * 2.4) * rr]); } ctx.strokeStyle = hexA(w.color, 0.35 * k); ctx.beginPath(); eng.strokeLine3(pts, 0.1); ctx.stroke(); } ctx.fillStyle = hexA('#000000', 0.6 * k); ctx.globalCompositeOperation = 'source-over'; eng.fillPoly3(eng.circlePts(w.x, w.z, w.core || 2.4, 20), 0.12); ctx.globalCompositeOperation = 'lighter'; }
  for (const l of H.lines) { const act = l.t > l.tele; const pts = [[l.x1, l.z1], [l.x2, l.z2]]; if (!act) line3(pts, 0.1, l.color, 2, 0.3 + 0.4 * (l.t / l.tele)); else { const fade = Math.min(1, (l.dur - l.t) * 3); line3(pts, 0.4, l.color, l.w * 12, 0.25 * fade); line3(pts, 0.5, '#ffffff', l.w * 3, 0.95 * fade); } }
  for (const s of H.shocks) { const k = s.r / s.max; ctx.strokeStyle = hexA(s.color, 0.9 * (1 - k)); ctx.lineWidth = 7 * (1 - k) + 2; ctx.beginPath(); eng.strokeLine3(eng.circlePts(s.x, s.z, s.r, 80), 0.15, true); ctx.stroke(); ctx.strokeStyle = hexA('#ffffff', 0.7 * (1 - k)); ctx.lineWidth = 2; ctx.beginPath(); eng.strokeLine3(eng.circlePts(s.x, s.z, s.r, 80), 0.2, true); ctx.stroke(); }
  for (const s of H.pulses) { if (s.t < s.delay) { ctx.strokeStyle = hexA(s.color, 0.5 + 0.4 * Math.sin(s.t * 20)); ctx.lineWidth = 2; ctx.beginPath(); eng.strokeLine3(eng.circlePts(s.x, s.z, 6 + 6 * (1 - s.t / s.delay), 40), 0.1, true); ctx.stroke(); continue; } const k = s.r / s.max; ctx.strokeStyle = hexA(s.color, 0.8 * (1 - k)); ctx.lineWidth = 6; ctx.beginPath(); eng.strokeLine3(eng.circlePts(s.x, s.z, s.r, 80), 0.15, true); ctx.stroke(); ctx.setLineDash([2, 8]); ctx.strokeStyle = hexA('#ffffff', 0.8 * (1 - k)); ctx.lineWidth = 3; ctx.beginPath(); eng.strokeLine3(eng.circlePts(s.x, s.z, s.r - 2, 80), 0.18, true); ctx.stroke(); ctx.setLineDash([]); }
  for (const c of H.cones) { const k = Math.min(1, c.t / c.tele); const a0 = c.ang - c.half, a1 = c.ang + c.half; const pts = [[c.e.x, c.e.z]]; for (let i = 0; i <= 14; i++) { const a = a0 + (a1 - a0) * i / 14; pts.push([c.e.x + Math.sin(a) * c.len, c.e.z + Math.cos(a) * c.len]); } ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = hexA(c.color, 0.08 + 0.25 * k * k + (c.fired ? 0.2 : 0)); eng.fillPoly3(pts, 0.06); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = hexA(c.color, 0.9); ctx.lineWidth = 2.5; ctx.beginPath(); eng.strokeLine3([...pts, pts[0]], 0.08); ctx.stroke(); }
  for (const d of H.drains) { const act = d.t > d.tele; const x2 = d.e.x + Math.sin(d.ang) * 70, z2 = d.e.z + Math.cos(d.ang) * 70; if (!act) line3([[d.e.x, d.e.z], [x2, z2]], 0.2, d.color, 2, 0.5); else { const fade = Math.min(1, (d.dur - d.t) * 3); line3([[d.e.x, d.e.z], [x2, z2]], 0.7, d.color, 16, 0.25 * fade); line3([[d.e.x, d.e.z], [x2, z2]], 0.8, '#ffffff', 4, 0.9 * fade); } }
  ctx.globalCompositeOperation = 'source-over';
}

/** upright items: ice walls, tidal walls, mirror clones, drawn depth-sorted with the world */
export function drawHazItems(eng: any, items: any[]) {
  const H = eng.haz; if (!H) return; const ctx = eng.ctx; const A = { x: 0, y: 0, s: 0, d: 0 }, B = { x: 0, y: 0, s: 0, d: 0 }, C2 = { x: 0, y: 0, s: 0, d: 0 }, D2 = { x: 0, y: 0, s: 0, d: 0 };
  const quad = (x1: number, z1: number, x2: number, z2: number, h: number, fill: string, stroke: string, depth: number) => {
    if (!eng.proj(x1, 0, z1, A) || !eng.proj(x2, 0, z2, B) || !eng.proj(x2, h, z2, C2) || !eng.proj(x1, h, z1, D2)) return;
    const pts = [[A.x, A.y], [B.x, B.y], [C2.x, C2.y], [D2.x, D2.y]];
    items.push({ d: depth, fn: () => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); } });
  };
  for (const w of H.walls) { const k = Math.max(0, Math.min(1, w.t / w.rise)); if (w.t < 0) continue; const mx = (w.x1 + w.x2) / 2, mz = (w.z1 + w.z2) / 2; if (!eng.proj(mx, 0, mz, A)) continue; quad(w.x1, w.z1, w.x2, w.z2, 4.2 * k, hexA('#aef3ff', 0.35), '#e8ffff', A.d); }
  for (const s of H.sweeps) { const px = s.nz, pz = -s.nx; const ext = 56; const g0 = s.gapC - s.gapW / 2, g1 = s.gapC + s.gapW / 2; const P = (perp: number) => [s.nx * s.pos + px * perp, s.nz * s.pos + pz * perp]; const a = P(-ext), b = P(g0), c = P(g1), d = P(ext); const mid = P(0); if (!eng.proj(mid[0], 0, mid[1], A)) continue; quad(a[0], a[1], b[0], b[1], 7, hexA(s.color, 0.4), '#ffffff', A.d); quad(c[0], c[1], d[0], d[1], 7, hexA(s.color, 0.4), '#ffffff', A.d); }
  for (const c of H.clones) {
    if (!eng.proj(c.x, 1.6, c.z, A)) continue; const cp = { x: A.x, y: A.y, s: A.s, d: A.d };
    items.push({ d: cp.d, fn: () => { ctx.save(); ctx.globalAlpha = 0.85; eng.drawCloneSprite(cp.x, cp.y, 1.6 * cp.s, c.color, c.state === 'tele' ? 1 : 0); ctx.restore(); } });
  }
}
