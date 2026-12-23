import { useEffect, useRef, useState } from 'react';
import { ORIGIN_FINALE } from '../game/data';
import { audio } from '../game/audio';
import { Btn } from './ui';
import { spider } from './Prologue';

const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (k: number) => k * k * (3 - 2 * k);

/** World 30 climax: the last fragment, the reunion, the Binary Singularity — and the Architects' signal. */
export default function Reunion({ name, onDone }: { name: string; onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [i, setI] = useState(0);
  const iRef = useRef(0); iRef.current = i;
  const kT = useRef(performance.now());
  useEffect(() => { kT.current = performance.now(); if (i === 3) audio.play('win'); if (i === 4) audio.rumble('impact'); if (i === 5) audio.stormBrass?.(3); }, [i]);
  useEffect(() => {
    audio.setMood('menu'); audio.play('win');
    const id = setInterval(() => setI((v) => { if (v + 1 >= ORIGIN_FINALE.length) { clearInterval(id); return v; } return v + 1; }), 5200);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    const c = ref.current!; const ctx = c.getContext('2d')!;
    const stars = Array.from({ length: 280 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() * 1.8 + 0.3 }));
    const shards = Array.from({ length: 60 }, (_, n) => ({ a: (n / 60) * TAU, r: 0.25 + ((n * 0.37) % 0.5), h: (n * 29) % 360, v: 0.5 + ((n * 0.13) % 0.7) }));
    let raf = 0; const t0 = performance.now();
    const loop = () => {
      const r = c.getBoundingClientRect(); const dpr = Math.min(devicePixelRatio || 1, 1.5);
      if (c.width !== Math.floor(r.width * dpr)) { c.width = Math.floor(r.width * dpr); c.height = Math.floor(r.height * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const W = r.width, H = r.height, now = performance.now(), t = (now - t0) / 1000, k = iRef.current, lt = (now - kT.current) / 1000;
      ctx.fillStyle = '#02000a'; ctx.fillRect(0, 0, W, H);
      for (const s of stars) { ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * Math.abs(Math.sin(t + s.y * 30))})`; ctx.fillRect(s.x * W, s.y * H, s.s, s.s); }
      const cx = W / 2, cy = H * 0.4, R = Math.min(W, H) * 0.06;
      // ambient warmth grows as she returns
      const warm = k < 1 ? 0.15 : k === 1 ? 0.15 + 0.4 * clamp(lt / 4, 0, 1) : 0.6;
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.6); g.addColorStop(0, `rgba(255,154,213,${warm * 0.5})`); g.addColorStop(1, 'rgba(255,154,213,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
      if (k === 0) {
        // the Rift Sovereign unravels; one fragment rises
        const u = clamp(lt / 4.5, 0, 1);
        ctx.globalCompositeOperation = 'lighter';
        for (let q = 0; q < 24; q++) { const a = (q / 24) * TAU + t * 0.4; const rr = R * (1.5 + u * 8) * (0.6 + (q % 5) * 0.12); ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - u)})`; ctx.fillRect(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.8, 3, 3); }
        ctx.strokeStyle = `rgba(255,255,255,${1 - u})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy - H * 0.3); ctx.lineTo(cx, cy + H * 0.3); ctx.stroke();
        const fy = cy + H * 0.15 - ease(u) * H * 0.2; const gg = ctx.createRadialGradient(cx, fy, 0, cx, fy, R * 3); gg.addColorStop(0, 'rgba(255,240,250,1)'); gg.addColorStop(0.35, 'rgba(255,154,213,0.7)'); gg.addColorStop(1, 'rgba(255,154,213,0)'); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(cx, fy, R * 3, 0, TAU); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        spider(ctx, cx, cy + H * 0.22, R * 0.9, '#b36bff', '#ff9a3c', t, 0, 1);
      } else if (k === 1) {
        // every shard streams to the web and re-forms her
        const u = ease(clamp(lt / 4.6, 0, 1));
        ctx.globalCompositeOperation = 'lighter';
        for (const s of shards) { const sx = cx + Math.cos(s.a + t * 0.2) * W * s.r, sy = cy + Math.sin(s.a + t * 0.2) * H * s.r * 0.8; const x = sx + (cx + Math.cos(s.a * 3) * R * 0.8 - sx) * u, y = sy + (cy + Math.sin(s.a * 3) * R * 0.5 - sy) * u; const gl = ctx.createRadialGradient(x, y, 0, x, y, 10); gl.addColorStop(0, `hsla(${s.h},90%,80%,0.9)`); gl.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, 10, 0, TAU); ctx.fill(); }
        ctx.globalCompositeOperation = 'source-over';
        spider(ctx, cx - R * 3, cy, R, '#b36bff', '#ff9a3c', t, 0.1, 1);
        spider(ctx, cx + R * 3, cy, R, '#ff8ad0', '#ffe27a', t, -0.1, clamp(u * 1.3 - 0.3, 0, 1), 1.5);
      } else {
        // two spiders, orbiting once more — in love and harmony
        const sep = k >= 3 ? 1 : 0; const ang = t * 1.1; const orb = R * (2.8 + (k === 3 ? Math.sin(clamp(lt / 1.2, 0, 1) * Math.PI) * 1.5 : 0));
        const mx = cx + Math.cos(ang) * orb, my = cy + Math.sin(ang) * orb * 0.45, fx = cx - Math.cos(ang) * orb, fy = cy - Math.sin(ang) * orb * 0.45;
        ctx.globalCompositeOperation = 'lighter';
        for (const [lw, al] of [[R * 0.22, 0.14], [R * 0.08, 0.7]] as number[][]) { ctx.strokeStyle = `rgba(255,190,235,${al})`; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(mx, my); ctx.quadraticCurveTo(cx, cy + Math.sin(t * 2) * R * 0.8, fx, fy); ctx.stroke(); }
        for (let q = 0; q < 30; q++) { const a2 = t * 0.7 + q * 0.3; const rr = R * (3 + (q % 7) * 0.5); ctx.fillStyle = `rgba(255,230,250,${0.45})`; ctx.fillRect(cx + Math.cos(a2) * rr * 1.7, cy + Math.sin(a2) * rr * 0.8, 2.4, 2.4); }
        ctx.globalCompositeOperation = 'source-over';
        spider(ctx, mx, my, R, '#b36bff', '#ff9a3c', t, 0, 1);
        spider(ctx, fx, fy, R, '#ff8ad0', '#ffe27a', t + 1.3, 0, 1, 1.5);
        if (k === 3 && lt < 1.4) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - lt / 1.4)})`; ctx.fillRect(0, 0, W, H); }
        if (sep && k === 3) { ctx.save(); ctx.textAlign = 'center'; ctx.font = `800 ${Math.max(16, H * 0.04)}px Orbitron, sans-serif`; ctx.fillStyle = '#ffe0f2'; ctx.shadowColor = '#ff9ad5'; ctx.shadowBlur = 24; ctx.globalAlpha = clamp(lt / 0.8, 0, 1); ctx.fillText('BINARY SINGULARITY', cx, H * 0.14); ctx.restore(); }
      }
      // the Architects' signal (k >= 4)
      if (k >= 4) {
        const u = k === 4 ? clamp(lt / 4, 0, 1) : 1;
        ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,216,106,${0.55 * u})`; ctx.lineWidth = 1.5;
        for (let q = 0; q < 12; q++) { const y = H * (0.04 + q * 0.014); ctx.beginPath(); ctx.moveTo(W * 0.5 - W * 0.45 * u, y); ctx.lineTo(W * 0.5 + W * 0.45 * u, y); ctx.stroke(); }
        for (let q = 0; q < 9; q++) { const x = W * (0.5 + (q - 4) * 0.1); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H * 0.04 + H * 0.15 * u); ctx.stroke(); }
        ctx.save(); ctx.translate(cx, H * 0.13); ctx.strokeStyle = `rgba(255,216,106,${0.9 * u})`; ctx.lineWidth = 2; ctx.rotate(t * 0.3);
        for (let q = 0; q < 3; q++) { ctx.beginPath(); ctx.moveTo(0, -R * (1 + q * 0.7)); ctx.lineTo(R * (0.87 + q * 0.6), R * (0.5 + q * 0.35)); ctx.lineTo(-R * (0.87 + q * 0.6), R * (0.5 + q * 0.35)); ctx.closePath(); ctx.stroke(); }
        ctx.restore();
        ctx.globalCompositeOperation = 'source-over';
      }
      if (k >= 5) {
        const u = clamp(lt / 4.5, 0, 1); ctx.globalCompositeOperation = 'lighter';
        for (let q = 0; q < 3; q++) { const rr = (R * 1.2 + ease(u) * Math.max(W, H) * 0.5) * (1 + q * 0.18); ctx.strokeStyle = `rgba(255,216,106,${0.5 * (1 - u * 0.6)})`; ctx.lineWidth = 3 - q; ctx.beginPath(); ctx.ellipse(cx, H * 0.13, rr, rr * 0.4, 0, 0, TAU); ctx.stroke(); }
        ctx.globalCompositeOperation = 'source-over';
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  const last = i >= ORIGIN_FINALE.length - 1;
  return (
    <div className="absolute inset-0 z-50 bg-black">
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-x-0 top-6 text-center font-display text-xs uppercase tracking-[0.5em] text-pink-200/80">Chapter 3 · The Origin Rift · Finale · {name}</div>
      <div className="absolute inset-x-0 bottom-[15%] flex justify-center px-6">
        <div key={i} className="fade-up max-w-2xl text-center font-display text-lg font-bold leading-relaxed text-white drop-shadow-[0_0_14px_rgba(255,154,213,0.9)] md:text-2xl">
          {ORIGIN_FINALE[i]}
        </div>
      </div>
      <div className="absolute bottom-6 right-6 flex gap-2">
        {last && <div className="mr-2 self-center font-display text-xs text-amber-200/80">📡 The Architects of the Disruption · Chapter 4 — coming soon</div>}
        <Btn variant="gold" onClick={onDone}>{last ? 'Continue ▶' : '⏭ Skip'}</Btn>
      </div>
    </div>
  );
}
