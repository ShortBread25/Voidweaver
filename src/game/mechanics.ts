// @ts-nocheck
// Per-world environmental mechanics (one distinct mechanic per world, 24 total).
import { hexA } from './creature';

const TAU = Math.PI * 2;
const AR = 48;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const dist = (a: any, b: any) => Math.hypot(a.x - b.x, a.z - b.z);
const ringPos = (n: number, r: number, off = 0) => Array.from({ length: n }, (_, i) => ({ x: Math.sin(off + (i / n) * TAU) * r, z: Math.cos(off + (i / n) * TAU) * r }));
const segD = (px: number, pz: number, x1: number, z1: number, x2: number, z2: number) => { const dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz || 1; let t = ((px - x1) * dx + (pz - z1) * dz) / l2; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - x1 - dx * t, pz - z1 - dz * t); };

export const LABELS: Record<string, string> = { haste: 'HASTE', mend: 'MEND', over: 'OVERDRIVE', curse: 'CURSE', frail: 'FRAIL' };

export function initMech(eng: any, id: string) {
  // Chapter 3 worlds fuse two hazards: "a+b" runs both mechanics side by side
  if (id.includes('+')) return { id, t: 0, o: [], s: {}, parts: id.split('+').map((p) => initMech(eng, p)) };
  const m: any = { id, t: 0, o: [], s: {} };
  switch (id) {
    case 'nebula': m.o = ringPos(4, 22, 0.7).map((p, i) => ({ ...p, r: 7.5, vx: rnd(-2, 2), vz: rnd(-2, 2), charge: i === 0 ? 0.55 : rnd(0, 0.3), burn: 0 })); break;
    case 'hulls': m.o = Array.from({ length: 6 }, () => ({ x: rnd(-30, 30), z: rnd(-30, 30), vx: rnd(-3.5, 3.5), vz: rnd(-3.5, 3.5), r: 2.6, rot: rnd(0, 6), cd: 0 })); break;
    case 'pulsar': m.o = [{ x: -28, z: -28, ang: 0.4, om: 0.62 }, { x: 28, z: 28, ang: 3.5, om: -0.52 }]; break;
    case 'prism': m.o = ringPos(5, 24, 0.3).map((p, i) => ({ ...p, r: 2.2, fire: 1.5 + i * 1.4, cd: 0 })); break;
    case 'foundry': m.o = Array.from({ length: 7 }, (_, i) => ({ ...ringPos(7, i % 2 ? 14 : 28, 0.5)[i], r: 5.5, st: 'idle', t: 1.0 + i * 0.7 })); break;
    case 'lens': m.o = [{ x: -18, z: 8, r: 4.2 }, { x: 16, z: 18, r: 4.2 }, { x: 4, z: -20, r: 4.8 }]; break;
    case 'cryo': m.s = { next: 1.0, comets: [], trails: [] }; break;
    case 'tide': break;
    case 'thorns': m.o = Array.from({ length: 18 }, () => { const a = rnd(0, TAU), r = rnd(8, 40); return { x: Math.sin(a) * r, z: Math.cos(a) * r, r: 1.9, reveal: 0, cd: 0 }; }); break;
    case 'rewind': m.o = ringPos(3, 22, 0.2).map((p, i) => ({ ...p, r: 9.5, charge: i * 0.3 })); m.s = { next: 2.4 }; break;
    case 'polarity': m.o = ringPos(3, 21, 1.1).map((p, i) => ({ ...p, r: 8.5, vx: rnd(-1.5, 1.5), vz: rnd(-1.5, 1.5) })); break;
    case 'edge': m.s = { R: 46, cycle: 0, ripple: 0 }; break;
    case 'windmill': m.o = [{ x: -26, z: -14, a: 0, om: 0.9, len: 15 }, { x: 26, z: -14, a: 1, om: -0.9, len: 15 }, { x: 0, z: 26, a: 2, om: 1.1, len: 14 }]; break;
    case 'magnet': m.o = [{ x: -24, z: 0, sign: 1 }, { x: 24, z: 0, sign: -1 }]; m.s = { flip: 0, pol: 1 }; break;
    case 'portal': m.o = [{ x: -26, z: -18, pair: 1, c: '#6aa6ff' }, { x: 26, z: 18, pair: 0, c: '#6aa6ff' }, { x: 26, z: -22, pair: 3, c: '#ff9a3c' }, { x: -24, z: 24, pair: 2, c: '#ff9a3c' }]; break;
    case 'fruit': m.s = { next: 1.0 }; break;
    case 'roulette': m.o = ringPos(3, 20, 0.4).map((p, i) => ({ ...p, r: 7.5, fx: ['haste', 'mend', 'over', 'curse', 'frail'][i], spin: 0 })); m.s = { next: 5, mv: 12 }; break;
    case 'eclipse': m.o = ringPos(4, 21, 0.8).map((p) => ({ ...p, r: 2.3 })); m.s = { next: 3, state: 'idle', t: 0, sun: 0.8 }; break;
    case 'iceslick': m.o = ringPos(5, 24, 0.2).map((p) => ({ ...p, r: 10 })); m.o.push({ x: 0, z: 0, r: 9 }); break;
    case 'strings': m.s = { off: 0, axis: 0 }; break;
    case 'jets': m.s = { next: 1.0, side: 1 }; break;
    case 'decay': m.s = { next: 1.2, secs: [] }; break;
    case 'dilation': m.o = ringPos(3, 20, 0.5).map((p) => ({ ...p, r: 9.5, vx: rnd(-1.5, 1.5), vz: rnd(-1.5, 1.5) })); break;
    case 'constellation': m.s = { rot: 0, phase: 0, t: 1.5 }; m.o = ringPos(6, 31).map((p) => ({ ...p })); break;
  }
  return m;
}

export function mechAnchors(eng: any): { x: number; z: number }[] {
  const m = eng.mech; if (!m) return [];
  if (m.parts) { const out: any[] = []; for (const part of m.parts) { eng.mech = part; out.push(...mechAnchors(eng)); } eng.mech = m; return out; }
  if (['hulls', 'prism', 'lens', 'windmill', 'magnet', 'eclipse', 'constellation'].includes(m.id)) return m.o;
  return [];
}

export function updateMech(eng: any, dt: number) {
  const m = eng.mech; if (!m) return;
  if (m.parts) { for (const part of m.parts) { eng.mech = part; updateMech(eng, dt); } eng.mech = m; m.t += dt; return; }
  m.t += dt;
  const pls = eng.allPlayers(); const alive = () => eng.enemies.filter((e: any) => !e.dead && e.spawnT <= 0 && e.kind !== 'dummy');
  const hurtE = (e: any, amt: number) => eng.harmE(e, e.kind === 'boss' ? amt * 0.4 : amt);
  switch (m.id) {
    case 'nebula': {
      for (const c of m.o) {
        c.x += c.vx * dt; c.z += c.vz * dt; if (Math.hypot(c.x, c.z) > AR - c.r) { c.vx *= -1; c.vz *= -1; c.x *= 0.98; c.z *= 0.98; }
        if (c.burn > 0) { c.burn -= dt; for (const pl of pls) if (dist(pl, c) < c.r) eng.hurtPl(pl, 7, 0.35); for (const e of alive()) if (dist(e, c) < c.r + e.r * 0.5) hurtE(e, 55 * dt); if (c.burn <= 0) { c.charge = 0; const a = rnd(0, TAU); c.x = Math.sin(a) * 26; c.z = Math.cos(a) * 26; } continue; }
        c.charge += dt / 5.5; let ign = c.charge >= 1;
        for (const q of eng.projs) if (q.friendly && !q.dead && dist(q, c) < c.r) ign = true;
        if (ign) { c.burn = 1.8; eng.audioPlay('ignite'); eng.burst(c.x, 1.5, c.z, 40, '#ff9a3c', 20, 0.6); eng.rings.push({ x: c.x, z: c.z, r: 1, max: c.r * 1.2, t: 0, dur: 0.5, color: '#ff9a3c' }); eng.shake = Math.max(eng.shake, 0.3); }
      }
      break;
    }
    case 'hulls': {
      const p = eng.p; const pull = p.channel && p.stance === 'S';
      for (const h of m.o) {
        h.rot += dt; h.cd -= dt;
        if (pull) { const dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz) || 1; if (d < 22 && d > 4) { h.vx += dx / d * 46 * dt; h.vz += dz / d * 46 * dt; } }
        const sp = Math.hypot(h.vx, h.vz); if (sp > 26) { h.vx *= 26 / sp; h.vz *= 26 / sp; }
        h.vx *= Math.exp(-0.25 * dt); h.vz *= Math.exp(-0.25 * dt); if (sp < 2.5) { h.vx += rnd(-1, 1) * dt * 4; h.vz += rnd(-1, 1) * dt * 4; }
        h.x += h.vx * dt; h.z += h.vz * dt; const d0 = Math.hypot(h.x, h.z); if (d0 > AR - 3) { const nx = h.x / d0, nz = h.z / d0, dot = h.vx * nx + h.vz * nz; if (dot > 0) { h.vx -= 2 * dot * nx; h.vz -= 2 * dot * nz; } h.x *= (AR - 3) / d0; h.z *= (AR - 3) / d0; }
        const spd = Math.hypot(h.vx, h.vz);
        for (const e of alive()) { if (dist(e, h) < e.r + h.r && h.cd <= 0 && spd > 4) { h.cd = 0.4; hurtE(e, spd * 5 + 18); eng.burst(e.x, 1.5, e.z, 10, '#b8c6e6', 12, 0.4); eng.hitStop(0.05); eng.addStyle(5, 'SMASH'); const dx = e.x - h.x, dz = e.z - h.z, d = Math.hypot(dx, dz) || 1; h.vx -= dx / d * spd * 0.4; h.vz -= dz / d * spd * 0.4; } }
        for (const pl of pls) if (dist(pl, h) < h.r + 1.3 && spd > 3.5) eng.hurtPl(pl, 5 + spd * 0.6, 0.6);
      }
      break;
    }
    case 'pulsar': {
      for (const b of m.o) { b.ang += b.om * dt; const dx = Math.sin(b.ang), dz = Math.cos(b.ang);
        for (const pl of pls) { const rx = pl.x - b.x, rz = pl.z - b.z; if (rx * dx + rz * dz > 0 && Math.abs(rx * dz - rz * dx) < 2.3) eng.hurtPl(pl, 9, 0.45); }
        for (const e of alive()) { const rx = e.x - b.x, rz = e.z - b.z; if (rx * dx + rz * dz > 0 && Math.abs(rx * dz - rz * dx) < 1.8 + e.r) hurtE(e, 38 * dt); } }
      break;
    }
    case 'prism': {
      for (const c of m.o) {
        c.fire -= dt; if (c.fire < 0 && !c.armed) { c.armed = true; const tp = eng.nearest(c.x, c.z); const a = Math.atan2(tp.x - c.x, tp.z - c.z); eng.haz.lines.push({ x1: c.x, z1: c.z, x2: c.x + Math.sin(a) * 90, z2: c.z + Math.cos(a) * 90, t: 0, tele: 1.2, dur: 1.9, w: 1.1, dmg: 10, color: '#ffe27a' }); c.fire = 7; c.armed = false; }
      }
      for (const q of eng.projs) { if (q.dead || (q._pr && eng.t - q._pr < 0.3)) continue; for (const c of m.o) if (dist(q, c) < c.r + q.r) { q.dead = true; const a = Math.atan2(q.vx, q.vz), sp = Math.hypot(q.vx, q.vz); for (let k = -1; k <= 1; k++) eng.projs.push({ ...q, dead: false, x: c.x + Math.sin(a + k * 0.38) * c.r * 1.3, z: c.z + Math.cos(a + k * 0.38) * c.r * 1.3, vx: Math.sin(a + k * 0.38) * sp, vz: Math.cos(a + k * 0.38) * sp, dmg: q.dmg * (q.friendly ? 1.15 : 0.7), _pr: eng.t, color: q.friendly ? '#ffe27a' : q.color }); eng.burst(c.x, 2, c.z, 10, '#ffe27a', 10, 0.3); eng.audioPlay('spark'); break; } }
      break;
    }
    case 'foundry': {
      for (const v of m.o) { v.t -= dt; if (v.st === 'idle' && v.t <= 0) { v.st = 'glow'; eng.zones.push({ x: v.x, z: v.z, r: v.r, t: 0, dur: 1.3, dmg: 12, color: '#ff5a1a', kind: 'lava', harmE: 70 }); v.t = 1.3; } else if (v.st === 'glow' && v.t <= 0) { v.st = 'idle'; v.t = rnd(4, 7); eng.burst(v.x, 1, v.z, 24, '#ff7a1a', 18, 0.5); eng.audioPlay('ignite'); } }
      break;
    }
    case 'lens': {
      for (const l of m.o) {
        for (const q of eng.projs) { if (q.dead) continue; const dx = l.x - q.x, dz = l.z - q.z, d = Math.hypot(dx, dz); const R = l.r * 3; if (d < R && d > 1) { const cross = q.vx * dz - q.vz * dx; const sgn = cross > 0 ? 1 : -1; const w = 2.6 * (1 - d / R) * sgn * dt; const c = Math.cos(w), s = Math.sin(w); const nx = q.vx * c - q.vz * s, nz = q.vx * s + q.vz * c; q.vx = nx; q.vz = nz; } }
        for (const pl of pls) { const dx = pl.x - l.x, dz = pl.z - l.z, d = Math.hypot(dx, dz); if (d < l.r * 3 && d > 0.5) { pl.x += (-dz / d) * 3.2 * dt; pl.z += (dx / d) * 3.2 * dt; } }
      }
      break;
    }
    case 'cryo': {
      const s = m.s; s.next -= dt;
      if (s.next <= 0) { s.next = 4.6; const a = rnd(0, TAU), tp = eng.nearest(0, 0); const off = rnd(-12, 12); const dx = Math.sin(a), dz = Math.cos(a); const px = dz, pz = -dx; const cx = tp.x * 0.5 + px * off, cz = tp.z * 0.5 + pz * off; s.comets.push({ x: cx - dx * 62, z: cz - dz * 62, dx, dz, t: 0, tele: 1.1, x0: cx - dx * 62, z0: cz - dz * 62 }); }
      for (const c of s.comets) { c.t += dt; if (c.t < c.tele) continue; const ox = c.x, oz = c.z; c.x += c.dx * 52 * dt; c.z += c.dz * 52 * dt; s.trails.push({ x1: ox, z1: oz, x2: c.x, z2: c.z, life: 7 }); for (const pl of pls) if (dist(pl, c) < 2.8) eng.hurtPl(pl, 9, 0.5); for (const e of alive()) if (dist(e, c) < 2.8 + e.r) hurtE(e, 60 * dt); if (Math.hypot(c.x, c.z) > 66) c.dead = true; }
      s.comets = s.comets.filter((c) => !c.dead);
      for (const tr of s.trails) tr.life -= dt; s.trails = s.trails.filter((t) => t.life > 0);
      for (const pl of pls) for (const tr of s.trails) if (segD(pl.x, pl.z, tr.x1, tr.z1, tr.x2, tr.z2) < 3.5) { pl.slowM = Math.min(pl.slowM ?? 1, 0.5); break; }
      for (const e of alive()) for (const tr of s.trails) if (segD(e.x, e.z, tr.x1, tr.z1, tr.x2, tr.z2) < 3.5) { e.slowM = Math.min(e.slowM ?? 1, 0.45); break; }
      break;
    }
    case 'tide': {
      const ph = m.t * 0.42; const f = Math.sin(ph) * 8.5; const base = Math.floor((ph + Math.PI / 2) / Math.PI) * 1.2 + 0.4; m.s.f = f; m.s.base = base; const dx = Math.sin(base), dz = Math.cos(base);
      for (const pl of pls) { pl.x += dx * f * dt; pl.z += dz * f * dt; }
      for (const e of alive()) { const k = e.kind === 'boss' ? 0.2 : 1; e.x += dx * f * dt * k; e.z += dz * f * dt * k; }
      break;
    }
    case 'thorns': {
      const p = eng.p; const pull = p.channel && p.stance === 'S';
      for (const th of m.o) { th.cd -= dt; th.reveal = Math.max(0, th.reveal - dt); if (dist(th, p) < 9 || (pull && dist(th, p) < 20)) th.reveal = 3;
        for (const pl of pls) if (dist(pl, th) < th.r + 1.1 && th.cd <= 0) { th.cd = 0.8; th.reveal = 3; eng.hurtPl(pl, 10, 0.6); }
        for (const e of alive()) if (dist(e, th) < th.r + e.r * 0.6) { th.reveal = 3; hurtE(e, 38 * dt); } }
      break;
    }
    case 'rewind': {
      const s = m.s; s.next -= dt; for (const z of m.o) z.charge = Math.max(0, 1 - Math.max(0, s.next) / 1.6) ;
      if (s.next <= 0) { s.next = 8; eng.audioPlay('freeze'); for (const z of m.o) { eng.rings.push({ x: z.x, z: z.z, r: 1, max: z.r, t: 0, dur: 0.5, color: '#ffb347' }); for (const pl of pls) if (dist(pl, z) < z.r) eng.rewindPlayer(pl); for (const e of alive()) if (dist(e, z) < z.r && e.kind !== 'boss' && e.h && e.h.length) { e.x = e.h[0][0]; e.z = e.h[0][1]; } } }
      break;
    }
    case 'polarity': {
      for (const f of m.o) { f.x += f.vx * dt; f.z += f.vz * dt; if (Math.hypot(f.x, f.z) > AR - f.r) { f.vx *= -1; f.vz *= -1; } for (const q of eng.projs) if (!q.dead && dist(q, f) < f.r && (!q._pf || eng.t - q._pf > 0.6)) { q._pf = eng.t; q.vx *= -1; q.vz *= -1; if (q.friendly) q.dmg *= 1.2; } }
      eng.invertPull = m.o.some((f: any) => dist(eng.p, f) < f.r);
      break;
    }
    case 'edge': {
      const s = m.s; s.cycle += dt; const T = 16; const k = (s.cycle % T) / T; s.R = 46 - 14 * k * k; if (s.cycle % T < dt) { s.ripple = 1; eng.shake = Math.max(eng.shake, 0.4); }
      s.ripple = Math.max(0, s.ripple - dt);
      eng.arenaR = s.R + 2;
      for (const pl of pls) if (Math.hypot(pl.x, pl.z) > s.R) { pl.edgeT = (pl.edgeT || 0) - dt; if (pl.edgeT <= 0) { pl.edgeT = 0.35; eng.hurtPl(pl, 5, 0.3); } }
      for (const e of alive()) if (Math.hypot(e.x, e.z) > s.R + e.r) hurtE(e, 35 * dt);
      break;
    }
    case 'windmill': {
      for (const h of m.o) { h.a += h.om * dt;
        for (let side = 0; side < 2; side++) { const a = h.a + side * Math.PI; const ex = h.x + Math.sin(a) * h.len, ez = h.z + Math.cos(a) * h.len;
          for (const pl of pls) if (segD(pl.x, pl.z, h.x, h.z, ex, ez) < 1.7) eng.hurtPl(pl, 11, 0.5);
          for (const e of alive()) if (segD(e.x, e.z, h.x, h.z, ex, ez) < 1.5 + e.r) hurtE(e, 50 * dt);
          for (const q of eng.projs) if (!q.dead && segD(q.x, q.z, h.x, h.z, ex, ez) < 1.3) { q.dead = true; eng.burst(q.x, 1.4, q.z, 4, '#9fe8ff', 8, 0.3); } } }
      break;
    }
    case 'magnet': {
      const s = m.s; s.flip += dt; if (s.flip > 6) { s.flip = 0; s.pol *= -1; eng.audioPlay('portal'); eng.shake = Math.max(eng.shake, 0.2); }
      const kk = 1 - Math.max(0, 1 - s.flip / 0.5) * 2; const pol = kk * s.pol; m.s.cur = pol;
      for (const pole of m.o) {
        const sg = pole.sign * pol * 1; // + attract, - repel
        const apply = (o: any, w: number) => { const dx = pole.x - o.x, dz = pole.z - o.z, d = Math.hypot(dx, dz) || 1; if (d < 40) { const f = (sg * 14 * w * (1 - d / 40)) * dt; o.x += dx / d * f; o.z += dz / d * f; } };
        for (const pl of pls) { if (!pl.tetherLock) apply(pl, 1); if (dist(pl, pole) < 2.6) eng.hurtPl(pl, 6, 0.5); }
        for (const e of alive()) apply(e, e.kind === 'boss' ? 0.2 : 0.8);
        for (const q of eng.projs) { if (q.dead) continue; const dx = pole.x - q.x, dz = pole.z - q.z, d = Math.hypot(dx, dz) || 1; if (d < 36) { q.vx += dx / d * sg * 26 * (1 - d / 36) * dt; q.vz += dz / d * sg * 26 * (1 - d / 36) * dt; } }
      }
      break;
    }
    case 'portal': {
      const tp = (o: any, isProj = false) => { for (const pt of m.o) { if (dist(o, pt) < 2.6 && (!o._pt || eng.t - o._pt > 1.0)) { const to = m.o[pt.pair]; o._pt = eng.t; const dx = isProj ? Math.sign(o.vx || 1) : 0; o.x = to.x + (isProj ? (o.vx / (Math.hypot(o.vx, o.vz) || 1)) * 3.2 : 0); o.z = to.z + (isProj ? (o.vz / (Math.hypot(o.vx, o.vz) || 1)) * 3.2 : 0); void dx; eng.audioPlay('portal'); eng.burst(to.x, 1.5, to.z, 12, pt.c, 10, 0.4); eng.burst(pt.x, 1.5, pt.z, 8, pt.c, 8, 0.3); return; } } };
      for (const pl of pls) tp(pl); for (const e of alive()) if (e.kind !== 'boss') tp(e); for (const q of eng.projs) if (!q.dead) tp(q, true);
      break;
    }
    case 'fruit': {
      const s = m.s; s.next -= dt; if (s.next <= 0 && m.o.length < 8) { s.next = 2.2; const a = rnd(0, TAU), r = rnd(8, 38); m.o.push({ x: Math.sin(a) * r, z: Math.cos(a) * r, t: 0, ripe: 4.2, state: 'grow', boom: 0 }); }
      for (const f of m.o) {
        f.t += dt; if (f.state === 'grow') { for (const q of eng.projs) if (q.friendly && !q.dead && dist(q, f) < 1.8) { f.state = 'boom'; f.boom = 0.25; q.dead = true; } if (f.t > f.ripe) { f.state = 'boom'; f.boom = 0.5; } }
        else if (f.state === 'boom') { f.boom -= dt; if (f.boom <= 0) { f.state = 'dead'; const R = 10; eng.rings.push({ x: f.x, z: f.z, r: 1, max: R, t: 0, dur: 0.5, color: '#ffb47a' }); eng.burst(f.x, 1.5, f.z, 36, '#ffb47a', 18, 0.6); eng.audioPlay('ignite'); eng.shake = Math.max(eng.shake, 0.25); for (const pl of pls) if (dist(pl, f) < R) eng.hurtPl(pl, 14, 0.5); for (const e of alive()) if (dist(e, f) < R + e.r) { hurtE(e, 75); eng.addStyle(3, 'NOVA CHAIN'); } for (const g of m.o) if (g.state === 'grow' && dist(g, f) < R) { g.state = 'boom'; g.boom = 0.3; } } }
      }
      m.o = m.o.filter((f: any) => f.state !== 'dead');
      break;
    }
    case 'roulette': {
      const s = m.s; s.next -= dt; s.mv -= dt; const FX = ['haste', 'mend', 'over', 'curse', 'frail'];
      if (s.next <= 0) { s.next = 5; const pool = [...FX].sort(() => Math.random() - 0.5); m.o.forEach((z: any, i: number) => (z.fx = pool[i])); }
      if (s.mv <= 0) { s.mv = 14; m.o.forEach((z: any, i: number) => { const a = rnd(0, TAU); z.x = Math.sin(a) * rnd(10, 30); z.z = Math.cos(a) * rnd(10, 30); }); }
      for (const z of m.o) { z.spin += dt * 2; for (const pl of pls) if (dist(pl, z) < z.r) { if (z.fx === 'haste') pl.slowM = Math.max(pl.slowM ?? 1, 1.4); else if (z.fx === 'mend') pl.hp = Math.min(pl.max, pl.hp + 5 * dt); else if (z.fx === 'over') pl.dmgMul = 1.5; else if (z.fx === 'curse') { pl.slowM = Math.min(pl.slowM ?? 1, 0.65); pl.curse = (pl.curse || 0) - dt; if (pl.curse <= 0) { pl.curse = 0.8; eng.hurtPl(pl, 3, 0.2); } } else if (z.fx === 'frail') pl.dmgMul = 0.55; } }
      break;
    }
    case 'eclipse': {
      const s = m.s; s.t += dt; if (s.state === 'idle' && s.t > 9) { s.state = 'warn'; s.t = 0; eng.pushText(eng.p.x, 5, eng.p.z, 'SOLAR FLARE — HIDE!', '#ffd23f', 1.6); eng.audioPlay('freeze'); }
      else if (s.state === 'warn' && s.t > 2.3) { s.state = 'flare'; s.t = 0; eng.flash = 0.8; eng.shake = Math.max(eng.shake, 0.6); eng.audioPlay('ignite');
        const inShade = (o: any) => m.o.some((pl: any) => { const dx = o.x - pl.x, dz = o.z - pl.z; const sx = Math.sin(s.sun + Math.PI), sz = Math.cos(s.sun + Math.PI); const al = dx * sx + dz * sz; const pr = Math.abs(dx * sz - dz * sx); return al > 0 && al < 17 && pr < 4.4; });
        for (const pl of pls) if (!inShade(pl)) eng.hurtPl(pl, 24, 0.6); for (const e of alive()) if (!inShade(e)) hurtE(e, 90); }
      else if (s.state === 'flare' && s.t > 0.8) { s.state = 'idle'; s.t = 0; }
      break;
    }
    case 'iceslick': {
      eng.slick = pls[0] && m.o.some((z: any) => dist(eng.p, z) < z.r); for (const e of alive()) if (m.o.some((z: any) => dist(e, z) < z.r)) e.slickT = eng.t;
      break;
    }
    case 'strings': {
      const s = m.s; s.off += dt * 7; s.axis += dt * 0.05; const nx = Math.sin(s.axis), nz = Math.cos(s.axis); const px = nz, pz = -nx;
      const sp = 24; const lines: number[] = []; for (let k = -3; k <= 3; k++) { let q = ((s.off + k * sp + 36) % (sp * 3)) - 36; lines.push(q); } s.lines = lines; s.nx = nx; s.nz = nz;
      for (const q of lines) { for (const pl of pls) if (Math.abs(pl.x * nx + pl.z * nz - q) < 1.1) { pl.slowM = Math.min(pl.slowM ?? 1, 0.4); eng.hurtPl(pl, 7, 0.5); } for (const e of alive()) if (Math.abs(e.x * nx + e.z * nz - q) < 1.1 + e.r * 0.4) hurtE(e, 30 * dt); } void px; void pz;
      break;
    }
    case 'jets': {
      const s = m.s; s.next -= dt; if (s.next <= 0) { s.next = 3.8; s.side *= -1; const ox = 0, oz = s.side * 46; const tp = eng.nearest(ox, oz); const a = Math.atan2(tp.x - ox + rnd(-4, 4), tp.z - oz); eng.haz.lines.push({ x1: ox, z1: oz, x2: ox + Math.sin(a) * 100, z2: oz + Math.cos(a) * 100, t: 0, tele: 1.2, dur: 2.0, w: 2.6, dmg: 14, color: '#6aa6ff' }); }
      break;
    }
    case 'decay': {
      const s = m.s; s.next -= dt; if (s.next <= 0) { s.next = 6; const a = Math.floor(rnd(0, 8)); s.secs.push({ i: a, t: 0 }, { i: (a + 4) % 8, t: 0 }); }
      for (const q of s.secs) { q.t += dt; if (q.t > 1.6 && q.t < 5.6) { const inSec = (o: any) => { if (Math.hypot(o.x, o.z) < 4) return false; let ang = Math.atan2(o.x, o.z); if (ang < 0) ang += TAU; return Math.floor(ang / (TAU / 8)) === q.i; }; for (const pl of pls) if (inSec(pl)) { pl.dcT = (pl.dcT || 0) - dt; if (pl.dcT <= 0) { pl.dcT = 0.4; eng.hurtPl(pl, 7, 0.3); } } for (const e of alive()) if (inSec(e)) hurtE(e, 40 * dt); } }
      s.secs = s.secs.filter((q: any) => q.t < 5.6);
      break;
    }
    case 'dilation': {
      for (const b of m.o) { b.x += b.vx * dt; b.z += b.vz * dt; if (Math.hypot(b.x, b.z) > AR - b.r) { b.vx *= -1; b.vz *= -1; } for (const pl of pls) if (dist(pl, b) < b.r) { pl.slowM = Math.min(pl.slowM ?? 1, 0.5); pl.dmgMul = 1.3; } for (const e of alive()) if (dist(e, b) < b.r) e.slowM = Math.min(e.slowM ?? 1, 0.4); for (const q of eng.projs) if (!q.dead && dist(q, b) < b.r) { q.x -= q.vx * dt * 0.6; q.z -= q.vz * dt * 0.6; } }
      break;
    }
    case 'constellation': {
      const s = m.s; s.rot += dt * 0.28; s.t -= dt; if (s.t <= 0) { s.phase = (s.phase + 1) % 3; s.t = s.phase === 0 ? 2.2 : s.phase === 1 ? 3.6 : 3.2; }
      m.o.forEach((n: any, i: number) => { const a = s.rot + (i / 6) * TAU; n.x = Math.sin(a) * 31; n.z = Math.cos(a) * 31; });
      if (s.phase === 1) for (let i = 0; i < 6; i++) { const A = m.o[i], B = m.o[(i + 1) % 6]; const C = m.o[(i + 2) % 6]; for (const [P, Q] of [[A, B], i % 2 ? [A, C] : [A, B]] as any) { for (const pl of pls) if (segD(pl.x, pl.z, P.x, P.z, Q.x, Q.z) < 1.5) eng.hurtPl(pl, 13, 0.5); for (const e of alive()) if (segD(e.x, e.z, P.x, P.z, Q.x, Q.z) < 1.4 + e.r) hurtE(e, 40 * dt); } }
      break;
    }
  }
}

// ---------------------------------------------------------------------------- drawing
export function drawMechGround(eng: any) {
  const m = eng.mech; if (!m) return;
  if (m.parts) { for (const part of m.parts) { eng.mech = part; drawMechGround(eng); } eng.mech = m; return; } const ctx = eng.ctx;
  const disc = (x: number, z: number, r: number, color: string, fa: number, sa: number, lw = 2) => { ctx.fillStyle = hexA(color, fa); eng.fillPoly3(eng.circlePts(x, z, r, 40), 0.06); ctx.strokeStyle = hexA(color, sa); ctx.lineWidth = lw; ctx.beginPath(); eng.strokeLine3(eng.circlePts(x, z, r, 40), 0.07, true); ctx.stroke(); };
  const line = (pts: number[][], color: string, w: number, a: number, y = 0.1) => { ctx.strokeStyle = hexA(color, a); ctx.lineWidth = w; ctx.beginPath(); eng.strokeLine3(pts, y); ctx.stroke(); };
  const t = eng.clock;
  switch (m.id) {
    case 'nebula': for (const c of m.o) { const hot = c.burn > 0 ? '#ff7a1a' : c.charge > 0.65 ? '#ffb02e' : '#ff5fd2'; disc(c.x, c.z, c.r * (c.burn > 0 ? 1.1 : 1), hot, c.burn > 0 ? 0.35 : 0.1 + c.charge * 0.2, 0.5 + 0.3 * Math.sin(t * 6 * c.charge)); } break;
    case 'pulsar': for (const b of m.o) { const x2 = b.x + Math.sin(b.ang) * 80, z2 = b.z + Math.cos(b.ang) * 80; ctx.globalCompositeOperation = 'lighter'; for (const [w, a] of [[18, 0.12], [9, 0.3], [3, 0.95]] as number[][]) line([[b.x, b.z], [x2, z2]], '#37e6ff', w, a, 0.6); ctx.globalCompositeOperation = 'source-over'; } break;
    case 'foundry': for (const v of m.o) disc(v.x, v.z, v.r * 0.55, v.st === 'glow' ? '#ff5a1a' : '#4a1200', 0.5, 0.8, 2); break;
    case 'lens': for (const l of m.o) { for (let i = 0; i < 3; i++) disc(l.x, l.z, l.r * (1 + i * 0.9), '#6aa6ff', i ? 0.0 : 0.15, 0.5 - i * 0.12, 2 - i * 0.4); } break;
    case 'cryo': for (const tr of m.s.trails) line([[tr.x1, tr.z1], [tr.x2, tr.z2]], '#bff4ff', 3.5 * eng.focal * 0.04, 0.12 * Math.min(1, tr.life), 0.08); for (const c of m.s.comets) if (c.t < c.tele) { ctx.setLineDash([6, 10]); line([[c.x0, c.z0], [c.x0 + c.dx * 130, c.z0 + c.dz * 130]], '#ffffff', 2, 0.6, 0.1); ctx.setLineDash([]); } break;
    case 'tide': { const f = m.s.f || 0, base = m.s.base || 0; const dx = Math.sin(base), dz = Math.cos(base); ctx.globalCompositeOperation = 'lighter'; for (let k = -5; k <= 5; k++) { const off = ((t * f * 1.4 + k * 12) % 60) - 30; const px = dz, pz = -dx; line([[dx * off + px * -50, dz * off + pz * -50], [dx * off + px * 50, dz * off + pz * 50]], '#2f8bff', 2, 0.05 + 0.18 * Math.min(1, Math.abs(f) / 8), 0.05); } ctx.globalCompositeOperation = 'source-over'; break; }
    case 'thorns': for (const th of m.o) { const a = th.reveal > 0 ? Math.min(1, th.reveal) : 0.05 + 0.04 * Math.sin(t * 3 + th.x); disc(th.x, th.z, th.r, '#8dff5a', a * 0.25, a * 0.9, th.reveal > 0 ? 2.5 : 1); } break;
    case 'rewind': for (const z of m.o) disc(z.x, z.z, z.r, '#ffb347', 0.06 + 0.2 * z.charge, 0.4 + 0.5 * z.charge, 2 + 2 * z.charge); break;
    case 'polarity': for (const f of m.o) { disc(f.x, f.z, f.r, '#ff2e63', 0.12, 0.8); disc(f.x, f.z, f.r * 0.6, '#4aa8ff', 0.08, 0.7); } break;
    case 'edge': { const R = m.s.R; ctx.strokeStyle = hexA('#ff2e63', 0.85); ctx.lineWidth = 4 + 3 * Math.sin(t * 6); ctx.beginPath(); eng.strokeLine3(eng.circlePts(0, 0, R, 90), 0.1, true); ctx.stroke(); ctx.fillStyle = 'rgba(0,0,0,0.55)'; const ring: number[][] = eng.circlePts(0, 0, 48, 90); eng.fillPoly3(ring, 0.04); ctx.fillStyle = 'rgba(8,8,14,0.88)'; eng.fillPoly3(eng.circlePts(0, 0, R, 90), 0.05); ctx.fillStyle = hexA('#ffffff', 0.04); eng.fillPoly3(eng.circlePts(0, 0, R, 90), 0.06); if (m.s.ripple > 0) { ctx.strokeStyle = hexA('#ffffff', m.s.ripple); ctx.beginPath(); eng.strokeLine3(eng.circlePts(0, 0, 48 - (1 - m.s.ripple) * 10, 90), 0.2, true); ctx.stroke(); } break; }
    case 'windmill': for (const h of m.o) { for (let s = 0; s < 2; s++) { const a = h.a + s * Math.PI; ctx.globalCompositeOperation = 'lighter'; line([[h.x, h.z], [h.x + Math.sin(a) * h.len, h.z + Math.cos(a) * h.len]], '#9fe8ff', 12, 0.25, 0.5); line([[h.x, h.z], [h.x + Math.sin(a) * h.len, h.z + Math.cos(a) * h.len]], '#ffffff', 3.5, 0.9, 0.6); ctx.globalCompositeOperation = 'source-over'; } disc(h.x, h.z, 1.4, '#9fe8ff', 0.5, 1); } break;
    case 'magnet': for (const p of m.o) { const att = p.sign * (m.s.cur || 1) > 0; const col = att ? '#4aa8ff' : '#ff4d6a'; for (let i = 0; i < 4; i++) disc(p.x, p.z, 4 + i * 5 + ((t * (att ? -6 : 6)) % 5 + 5) % 5, col, 0, 0.25 - i * 0.05, 1.5); disc(p.x, p.z, 2.5, col, 0.4, 1, 3); } break;
    case 'portal': for (const p of m.o) { for (let i = 0; i < 3; i++) disc(p.x, p.z, 2.6 - i * 0.7, p.c, 0.1, 0.8, 2); } break;
    case 'roulette': for (const z of m.o) { const col = { haste: '#37e6ff', mend: '#5aff7a', over: '#ffd23f', curse: '#a02aff', frail: '#ff4d6a' }[z.fx]; disc(z.x, z.z, z.r, col, 0.1, 0.8); for (let i = 0; i < 8; i++) { const a = z.spin + (i / 8) * TAU; line([[z.x + Math.sin(a) * z.r * 0.3, z.z + Math.cos(a) * z.r * 0.3], [z.x + Math.sin(a) * z.r, z.z + Math.cos(a) * z.r]], col, 1.5, 0.3, 0.07); } } break;
    case 'eclipse': { const s = m.s; for (const pl of m.o) { const sx = Math.sin(s.sun + Math.PI), sz = Math.cos(s.sun + Math.PI), px = sz, pz = -sx; const pts = [[pl.x + px * 4.4, pl.z + pz * 4.4], [pl.x + px * 4.4 + sx * 17, pl.z + pz * 4.4 + sz * 17], [pl.x - px * 4.4 + sx * 17, pl.z - pz * 4.4 + sz * 17], [pl.x - px * 4.4, pl.z - pz * 4.4]]; ctx.fillStyle = 'rgba(0,0,0,0.45)'; eng.fillPoly3(pts, 0.07); ctx.strokeStyle = hexA('#c0a0ff', 0.4); ctx.lineWidth = 1.5; ctx.beginPath(); eng.strokeLine3(pts, 0.08, true); ctx.stroke(); } break; }
    case 'iceslick': for (const z of m.o) disc(z.x, z.z, z.r, '#9fffee', 0.07, 0.35, 1.5); break;
    case 'strings': { const s = m.s; if (!s.lines) break; const px = s.nz, pz = -s.nx; ctx.globalCompositeOperation = 'lighter'; for (const q of s.lines) { line([[s.nx * q + px * -60, s.nz * q + pz * -60], [s.nx * q + px * 60, s.nz * q + pz * 60]], '#ff9aff', 8, 0.18, 0.4); line([[s.nx * q + px * -60, s.nz * q + pz * -60], [s.nx * q + px * 60, s.nz * q + pz * 60]], '#ffffff', 2, 0.9, 0.5); } ctx.globalCompositeOperation = 'source-over'; break; }
    case 'jets': for (const side of [-1, 1]) disc(0, side * 46, 3, '#6aa6ff', 0.4, 1, 3); break;
    case 'decay': for (const q of m.s.secs) { const a0 = q.i * (TAU / 8), a1 = (q.i + 1) * (TAU / 8); const pts = [[Math.sin(a0) * 4, Math.cos(a0) * 4]]; for (let i = 0; i <= 10; i++) { const a = a0 + (a1 - a0) * i / 10; pts.push([Math.sin(a) * 48, Math.cos(a) * 48]); } pts.push([Math.sin(a1) * 4, Math.cos(a1) * 4]); const act = q.t > 1.6; ctx.fillStyle = act ? 'rgba(0,0,0,0.85)' : hexA('#ff4d4d', 0.12 + 0.12 * Math.sin(q.t * 14)); eng.fillPoly3(pts, 0.07); ctx.strokeStyle = hexA(act ? '#ffd9a0' : '#ff4d4d', 0.8); ctx.lineWidth = 2; ctx.beginPath(); eng.strokeLine3(pts, 0.08, true); ctx.stroke(); } break;
    case 'dilation': for (const b of m.o) { disc(b.x, b.z, b.r, '#7affe0', 0.1, 0.8); for (let i = 1; i < 4; i++) disc(b.x, b.z, b.r * (i / 4) , '#7affe0', 0, 0.25, 1); } break;
    case 'constellation': { const s = m.s; for (let i = 0; i < 6; i++) { const A = m.o[i], B = m.o[(i + 1) % 6], C = m.o[(i + 2) % 6]; const col = s.phase === 1 ? '#ffffff' : '#b36bff'; const a = s.phase === 1 ? 0.95 : s.phase === 2 ? 0.35 + 0.3 * Math.sin(t * 20) : 0.15; ctx.globalCompositeOperation = 'lighter'; line([[A.x, A.z], [B.x, B.z]], col, s.phase === 1 ? 5 : 1.5, a, 0.5); if (i % 2) line([[A.x, A.z], [C.x, C.z]], col, s.phase === 1 ? 5 : 1.5, a, 0.5); ctx.globalCompositeOperation = 'source-over'; } break; }
  }
}

export function drawMechItems(eng: any, items: any[]) {
  const m = eng.mech; if (!m) return;
  if (m.parts) { for (const part of m.parts) { eng.mech = part; drawMechItems(eng, items); } eng.mech = m; return; } const ctx = eng.ctx; const A = { x: 0, y: 0, s: 0, d: 0 };
  const sprite = (x: number, y: number, z: number, fn: (px: number, py: number, s: number) => void) => { if (!eng.proj(x, y, z, A)) return; const c = { x: A.x, y: A.y, s: A.s, d: A.d }; items.push({ d: c.d, fn: () => fn(c.x, c.y, c.s) }); };
  const t = eng.clock;
  switch (m.id) {
    case 'hulls': for (const h of m.o) sprite(h.x, 1.6, h.z, (x, y, s) => { ctx.save(); ctx.translate(x, y); ctx.rotate(h.rot); ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, r = h.r * s * (0.8 + 0.25 * Math.sin(i * 2.3)); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.8); } ctx.closePath(); ctx.fillStyle = '#39415a'; ctx.fill(); ctx.strokeStyle = '#9fb4d9'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#9fb4d9'; ctx.fillRect(-h.r * s * 0.3, -h.r * s * 0.1, h.r * s * 0.5, h.r * s * 0.12); ctx.restore(); }); break;
    case 'pulsar': for (const b of m.o) sprite(b.x, 3, b.z, (x, y, s) => { ctx.fillStyle = '#04202e'; ctx.fillRect(x - 0.6 * s, y - 2 * s, 1.2 * s, 3 * s); ctx.strokeStyle = '#37e6ff'; ctx.strokeRect(x - 0.6 * s, y - 2 * s, 1.2 * s, 3 * s); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y - 2.3 * s, 0.7 * s, 0, TAU); ctx.fill(); }); break;
    case 'prism': for (const c of m.o) sprite(c.x, 2.2, c.z, (x, y, s) => { ctx.beginPath(); ctx.moveTo(x, y - 2.6 * s); ctx.lineTo(x + 1.3 * s, y); ctx.lineTo(x, y + 2.2 * s); ctx.lineTo(x - 1.3 * s, y); ctx.closePath(); const g = ctx.createLinearGradient(x - s, y, x + s, y); ['#ff4d4d', '#ffe14a', '#5aff7a', '#4aa8ff', '#c04cff'].forEach((c2, i) => g.addColorStop(i / 4, hexA(c2, 0.7))); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }); break;
    case 'lens': for (const l of m.o) sprite(l.x, 2, l.z, (x, y, s) => { ctx.strokeStyle = '#8fbaff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, l.r * s * 0.55, l.r * s * 0.8, 0, 0, TAU); ctx.stroke(); const g = ctx.createRadialGradient(x, y, 0, x, y, l.r * s * 0.7); g.addColorStop(0, 'rgba(143,186,255,0.35)'); g.addColorStop(1, 'rgba(143,186,255,0)'); ctx.fillStyle = g; ctx.fill(); }); break;
    case 'thorns': for (const th of m.o) if (th.reveal > 0) sprite(th.x, 0.5, th.z, (x, y, s) => { ctx.fillStyle = '#a6ff7a'; for (let i = 0; i < 5; i++) { const dx = (i - 2) * 0.35 * s; ctx.beginPath(); ctx.moveTo(x + dx - 0.15 * s, y); ctx.lineTo(x + dx, y - (1.6 + (i % 2) * 0.6) * s * Math.min(1, th.reveal)); ctx.lineTo(x + dx + 0.15 * s, y); ctx.fill(); } }); break;
    case 'magnet': for (const p of m.o) sprite(p.x, 1.5, p.z, (x, y, s) => { const att = p.sign * (m.s.cur || 1) > 0; ctx.fillStyle = att ? '#4aa8ff' : '#ff4d6a'; ctx.beginPath(); ctx.arc(x, y, 1.6 * s, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.max(10, 1.6 * s)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(att ? '+' : '−', x, y + 0.5 * s); }); break;
    case 'portal': for (const p of m.o) sprite(p.x, 2.2, p.z, (x, y, s) => { for (let i = 0; i < 4; i++) { ctx.strokeStyle = hexA(p.c, 0.9 - i * 0.2); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, (1.8 - i * 0.35) * s, (2.6 - i * 0.5) * s, t * (i % 2 ? 1 : -1) * 0.5, 0, TAU); ctx.stroke(); } ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, y, 0.6 * s, 1 * s, 0, 0, TAU); ctx.fill(); }); break;
    case 'fruit': for (const f of m.o) sprite(f.x, 1.4, f.z, (x, y, s) => { const k = f.state === 'boom' ? 1 : Math.min(1, f.t / f.ripe); const r = (0.6 + 0.7 * k) * s * (f.state === 'boom' ? 1 + (0.5 - f.boom) : 1); const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4); g.addColorStop(0, hexA(k > 0.7 ? '#ff4d1a' : '#ffb47a', 0.7)); g.addColorStop(1, 'rgba(255,150,80,0)'); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = k > 0.7 ? '#ffe27a' : '#ff9a5f'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.fill(); }); break;
    case 'roulette': for (const z of m.o) sprite(z.x, 3.2, z.z, (x, y, s) => { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.font = `bold ${Math.max(11, 1.4 * s)}px sans-serif`; ctx.textAlign = 'center'; const L = LABELS[z.fx]; ctx.strokeText(L, x, y); ctx.fillText(L, x, y); }); break;
    case 'eclipse': for (const p of m.o) sprite(p.x, 3, p.z, (x, y, s) => { ctx.fillStyle = '#1a0f33'; ctx.strokeStyle = '#c0a0ff'; ctx.lineWidth = 2; ctx.fillRect(x - 1.1 * s, y - 3.6 * s, 2.2 * s, 6.4 * s); ctx.strokeRect(x - 1.1 * s, y - 3.6 * s, 2.2 * s, 6.4 * s); }); break;
    case 'jets': for (const side of [-1, 1]) sprite(0, 3, side * 46, (x, y, s) => { ctx.fillStyle = '#6aa6ff'; ctx.beginPath(); ctx.arc(x, y, 1.4 * s, 0, TAU); ctx.fill(); }); break;
    case 'constellation': for (const n of m.o) sprite(n.x, 2.5, n.z, (x, y, s) => { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, 2.4 * s); g.addColorStop(0, 'rgba(200,220,255,0.9)'); g.addColorStop(1, 'rgba(180,120,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 2.4 * s, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#fff'; ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? 0.3 * s : 0.95 * s; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.fill(); }); break;
  }
}
