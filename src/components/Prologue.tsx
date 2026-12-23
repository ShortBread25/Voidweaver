import { useEffect, useRef, useState } from 'react';
import { PROLOGUE } from '../game/data';
import { audio } from '../game/audio';
import { Btn } from './ui';

const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (k: number) => k * k * (3 - 2 * k);

/** one articulated cosmic spider: two black-hole cores, an accretion ring each, and eight jointed legs */
export function spider(ctx: CanvasRenderingContext2D, x: number, y: number, R: number, ring: string, ring2: string, t: number, face: number, alpha = 1, glowK = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.rotate(face);
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(0, 0, R * 0.4, 0, 0, R * 3.2); g.addColorStop(0, ring + '55'); g.addColorStop(1, ring + '00'); ctx.fillStyle = g; ctx.globalAlpha = alpha * glowK; ctx.beginPath(); ctx.arc(0, 0, R * 3.2, 0, TAU); ctx.fill(); ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1, k = i >> 1; const a = side * (0.55 + k * 0.5) - Math.PI / 2 * 0 ; const sw = Math.sin(t * 2.2 + i * 0.9) * 0.12;
    const ax = Math.sin(a) * R * 0.6, ay = -Math.cos(a) * R * 0.6;
    const kx = Math.sin(a + sw) * R * 1.9, ky = -Math.cos(a + sw) * R * 1.5 - R * 0.5; const fx = Math.sin(a + sw) * R * 2.8, fy = -Math.cos(a + sw) * R * 0.5 + R * 0.9;
    ctx.strokeStyle = ring2; ctx.lineWidth = R * 0.2; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
    ctx.strokeStyle = '#05030a'; ctx.lineWidth = R * 0.12; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
    ctx.fillStyle = '#000'; ctx.strokeStyle = ring; ctx.lineWidth = R * 0.05; ctx.beginPath(); ctx.arc(kx, ky, R * 0.09, 0, TAU); ctx.fill(); ctx.stroke();
  }
  for (const [by, br] of [[R * 0.55, R * 0.8], [-R * 0.35, R * 0.55]]) {
    ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = ring2; ctx.lineWidth = br * 0.2; ctx.beginPath(); ctx.ellipse(0, by, br * 1.7, br * 0.5, 0.25 + t * 0.1, 0, TAU); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, by, br, 0, TAU); ctx.fill(); ctx.strokeStyle = ring; ctx.lineWidth = br * 0.09; ctx.stroke();
  }
  ctx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc((i - 1.5) * R * 0.15, -R * 0.4, R * 0.04, 0, TAU); ctx.fill(); }
  ctx.restore();
}

/** Skippable animated prologue: two spiders in love and harmony → the Disruption → her essence scattered across the planets */
export default function Prologue({ name, onDone }: { name: string; onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [i, setI] = useState(0);
  const iRef = useRef(0);
  const kT = useRef(performance.now());
  iRef.current = i;
  useEffect(() => { kT.current = performance.now(); }, [i]);
  useEffect(() => {
    audio.setMood('menu'); audio.roar(2);
    const id = setInterval(() => setI((v) => { if (v + 1 >= PROLOGUE.length) { clearInterval(id); setTimeout(onDone, 4200); return v; } return v + 1; }), 4600);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const c = ref.current!; const ctx = c.getContext('2d')!;
    const stars = Array.from({ length: 260 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() * 1.8 + 0.3, sp: Math.random() * 0.02 + 0.004 }));
    const planets = Array.from({ length: 9 }, (_, n) => ({ ax: 0.08 + ((n * 0.37 + 0.11) % 0.84), ay: 0.12 + ((n * 0.53 + 0.2) % 0.62), r: 0.012 + ((n * 0.29) % 0.02), h: (n * 47 + 200) % 360 }));
    const frags = Array.from({ length: 36 }, (_, n) => { const pl = planets[n % planets.length]; return { pl, a: (n / 36) * TAU, v: 0.6 + (n % 5) * 0.12, d: (n % 7) / 7 }; });
    let raf = 0; const t0 = performance.now();
    const loop = () => {
      const r = c.getBoundingClientRect(); const dpr = Math.min(devicePixelRatio || 1, 1.5);
      if (c.width !== Math.floor(r.width * dpr)) { c.width = Math.floor(r.width * dpr); c.height = Math.floor(r.height * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const W = r.width, H = r.height, now = performance.now(), t = (now - t0) / 1000, k = iRef.current; const lt = (now - kT.current) / 1000;
      ctx.fillStyle = '#02000a'; ctx.fillRect(0, 0, W, H);
      for (const s of stars) { s.x = (s.x + s.sp * 0.002) % 1; ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * Math.abs(Math.sin(t + s.y * 30))})`; ctx.fillRect(s.x * W, s.y * H, s.s, s.s); }
      const cx = W / 2, cy = H * 0.4, R = Math.min(W, H) * 0.055;
      // scene phases: 0-1 harmony · 2 disruption · 3 scatter · 4+ aftermath
      const disrupt = k < 2 ? 0 : k === 2 ? clamp(lt / 2.6, 0, 1) : 1;
      const scatter = k < 3 ? 0 : k === 3 ? ease(clamp(lt / 4, 0, 1)) : 1;
      const lonely = k >= 3;
      // planets (appear as essence reaches them)
      for (const p of planets) {
        const px = p.ax * W, py = p.ay * H, rr = Math.min(W, H) * p.r * 1.6; const vis = k >= 3 ? 0.35 + 0.5 * scatter : 0.1;
        const gg = ctx.createRadialGradient(px - rr * 0.3, py - rr * 0.3, rr * 0.1, px, py, rr); gg.addColorStop(0, `hsla(${p.h},60%,55%,${vis})`); gg.addColorStop(1, `hsla(${p.h},60%,12%,${vis})`);
        ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(px, py, rr, 0, TAU); ctx.fill();
        if (k >= 3) { ctx.globalCompositeOperation = 'lighter'; const gl = ctx.createRadialGradient(px, py, 0, px, py, rr * 3); gl.addColorStop(0, `rgba(255,154,213,${0.55 * scatter * (0.7 + 0.3 * Math.sin(t * 2 + p.h))})`); gl.addColorStop(1, 'rgba(255,154,213,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(px, py, rr * 3, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
      }
      // shake during the disruption
      ctx.save();
      if (k === 2) ctx.translate((Math.random() - 0.5) * 10 * disrupt, (Math.random() - 0.5) * 10 * disrupt);
      // the two spiders
      const orbR = R * (2.6 + 0.4 * Math.sin(t * 0.6)) * (k === 2 ? 1 + disrupt * 0.9 : 1);
      const ang = t * 0.9;
      const mx = cx + Math.cos(ang) * orbR, my = cy + Math.sin(ang) * orbR * 0.45;
      const fx = cx - Math.cos(ang) * orbR, fy = cy - Math.sin(ang) * orbR * 0.45;
      if (k <= 2) {
        // silk thread binding them
        ctx.globalCompositeOperation = 'lighter';
        for (const [lw, al] of [[R * 0.22, 0.12], [R * 0.08, 0.6]] as number[][]) { ctx.strokeStyle = `rgba(255,170,230,${al * (1 - disrupt)})`; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(mx, my); ctx.quadraticCurveTo(cx, cy + Math.sin(t * 2) * R * 0.8, fx, fy); ctx.stroke(); }
        // little sparks of harmony
        for (let q = 0; q < 14; q++) { const a2 = t * 0.9 + q * 0.45; const rr = R * (1.2 + (q % 5) * 0.55); ctx.fillStyle = `rgba(255,230,250,${0.5 * (1 - disrupt)})`; ctx.fillRect(cx + Math.cos(a2) * rr * 2.6, cy + Math.sin(a2) * rr * 1.2, 2.2, 2.2); }
        ctx.globalCompositeOperation = 'source-over';
        spider(ctx, mx, my, R, '#b36bff', '#ff9a3c', t, Math.sin(ang) * 0.3, 1);
        // her: radiant, rose-gold
        const fa = k < 2 ? 1 : 1 - disrupt;
        spider(ctx, fx, fy, R * (1 + 0.05 * Math.sin(t * 3)), '#ff8ad0', '#ffe27a', t + 1.3, -Math.sin(ang) * 0.3, fa, 1.4);
      } else {
        // lone Voidweaver drifting, searching
        const lx = cx + Math.sin(t * 0.5) * W * 0.03, ly = cy + H * 0.2 + Math.cos(t * 0.7) * 6;
        spider(ctx, lx, ly, R * 0.9, '#b36bff', '#ff9a3c', t, Math.sin(t * 0.5) * 0.15, 1);
        if (k >= 4) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,170,230,0.22)'; ctx.lineWidth = 1.2; ctx.beginPath(); planets.forEach((p, n) => { n ? ctx.lineTo(p.ax * W, p.ay * H) : ctx.moveTo(p.ax * W, p.ay * H); }); ctx.stroke(); ctx.beginPath(); planets.forEach((p) => { ctx.moveTo(lx, ly); ctx.lineTo(p.ax * W, p.ay * H); }); ctx.strokeStyle = 'rgba(255,170,230,0.07)'; ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; }
      }
      ctx.restore();
      // the Disruption: a violent tear and shockwave
      if (k === 2 || (k === 3 && lt < 1.2)) {
        const kk = k === 2 ? disrupt : 1 - lt / 1.2; ctx.globalCompositeOperation = 'lighter';
        for (const [lw, al, col] of [[18, 0.18, '255,60,90'], [7, 0.5, '255,140,120'], [2.5, 1, '255,255,255']] as any[]) {
          ctx.strokeStyle = `rgba(${col},${al * kk})`; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-10, H * 0.18);
          const n = 16; for (let q = 1; q <= n; q++) { const u = q / n; ctx.lineTo(u * W * Math.min(1, disrupt * 1.3 + 0.05), H * 0.18 + u * H * 0.3 + Math.sin(q * 3.1 + t * 14) * H * 0.04 * (1 - u * 0.3)); }
          ctx.stroke();
        }
        if (k === 2) for (let q = 0; q < 3; q++) { const rr = ((lt * 0.6 + q * 0.3) % 1) * Math.max(W, H) * 0.8; ctx.strokeStyle = `rgba(255,120,150,${0.4 * (1 - rr / (Math.max(W, H) * 0.8)) * disrupt})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx, cy, rr, rr * 0.55, 0, 0, TAU); ctx.stroke(); }
        if (k === 2 && lt > 1.6 && lt < 2) { ctx.fillStyle = `rgba(255,255,255,${(1 - (lt - 1.6) / 0.4) * 0.8})`; ctx.fillRect(0, 0, W, H); }
        ctx.globalCompositeOperation = 'source-over';
      }
      // her radiant essence bursting into fragments that fly to the planets
      if (k >= 3) {
        ctx.globalCompositeOperation = 'lighter';
        for (const f of frags) {
          const sx = cx - orbR * 0.2, sy = cy; const tx = f.pl.ax * W + Math.cos(f.a) * 14, ty = f.pl.ay * H + Math.sin(f.a) * 8;
          const u = clamp(scatter * 1.2 - f.d * 0.2, 0, 1); const e = ease(u);
          const x = sx + (tx - sx) * e + Math.sin(u * 8 + f.a) * 18 * (1 - u), y = sy + (ty - sy) * e - Math.sin(u * Math.PI) * H * 0.08 * f.v;
          const gl = ctx.createRadialGradient(x, y, 0, x, y, 12 + f.v * 8); gl.addColorStop(0, `rgba(255,230,248,${0.95})`); gl.addColorStop(0.4, 'rgba(255,140,210,0.55)'); gl.addColorStop(1, 'rgba(255,140,210,0)');
          ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, 12 + f.v * 8, 0, TAU); ctx.fill();
          if (u < 1) { ctx.strokeStyle = 'rgba(255,170,220,0.15)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - (tx - sx) * 0.03, y - (ty - sy) * 0.03); ctx.stroke(); }
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      if (k >= 5) { const gx = W * 0.5, gy = H * 0.18; ctx.fillStyle = `rgba(255,255,255,${0.5 + 0.3 * Math.sin(t * 3)})`; ctx.fillRect(gx - 2, gy - 2, 4, 4); }
      void lonely;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="absolute inset-0 z-50 bg-black">
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-x-0 top-8 text-center font-display text-xs uppercase tracking-[0.5em] text-violet-300/70">Prologue · The Shattered Constellation</div>
      <div className="absolute inset-x-0 bottom-[14%] flex justify-center px-6">
        <div key={i} className="fade-up max-w-2xl text-center font-display text-lg font-bold leading-relaxed text-white drop-shadow-[0_0_14px_rgba(179,107,255,0.9)] md:text-2xl">
          {PROLOGUE[i].replace('You are the Voidweaver', `You are ${name}, the Voidweaver`)}
        </div>
      </div>
      <div className="absolute bottom-6 right-6"><Btn variant="gold" onClick={onDone}>⏭ SKIP PROLOGUE</Btn></div>
    </div>
  );
}
