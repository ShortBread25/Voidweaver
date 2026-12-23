import { useEffect, useRef, useState } from 'react';
import { PROLOGUE } from '../game/data';
import { audio } from '../game/audio';
import { Btn } from './ui';

/** Skippable animated prologue: "The Shattered Constellation" */
export default function Prologue({ name, onDone }: { name: string; onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [i, setI] = useState(0);
  const iRef = useRef(0);
  iRef.current = i;
  useEffect(() => {
    audio.setMood('menu'); audio.roar(2);
    const id = setInterval(() => setI((v) => { if (v + 1 >= PROLOGUE.length) { clearInterval(id); setTimeout(onDone, 3500); return v; } return v + 1; }), 4300);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const c = ref.current!; const ctx = c.getContext('2d')!;
    const stars = Array.from({ length: 260 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() * 1.8 + 0.3, sp: Math.random() * 0.02 + 0.004 }));
    const shards = Array.from({ length: 48 }, (_, k) => ({ a: (k / 48) * Math.PI * 2, r: 0.05 + Math.random() * 0.4, v: 0.3 + Math.random() * 0.7, h: Math.random() * 360 }));
    let raf = 0; const t0 = performance.now();
    const loop = () => {
      const r = c.getBoundingClientRect(); const dpr = Math.min(devicePixelRatio || 1, 1.5);
      if (c.width !== Math.floor(r.width * dpr)) { c.width = Math.floor(r.width * dpr); c.height = Math.floor(r.height * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const W = r.width, H = r.height, t = (performance.now() - t0) / 1000, k = iRef.current;
      ctx.fillStyle = '#02000a'; ctx.fillRect(0, 0, W, H);
      for (const s of stars) { s.x = (s.x + s.sp * 0.002) % 1; ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * Math.abs(Math.sin(t + s.y * 30))})`; ctx.fillRect(s.x * W, s.y * H, s.s, s.s); }
      const cx = W / 2, cy = H * 0.42, R = Math.min(W, H) * 0.12;
      // before the break: two entwined black holes; after: shattered into a constellation
      const split = k < 2 ? 0 : Math.min(1, (t - 8.6) / 3 + (k - 2) * 0.5);
      ctx.globalCompositeOperation = 'lighter';
      for (let q = 0; q < 2; q++) {
        const sgn = q ? 1 : -1; const bx = cx + sgn * R * (1.4 - (k === 0 ? 0 : 0.4) + split * 0.0) * (k < 2 ? 1 : 1 - split * 0.2); const by = cy + Math.sin(t + q * 3) * 6;
        if (split < 0.98) {
          for (let i = 0; i < 3; i++) { ctx.strokeStyle = `rgba(${q ? '255,154,60' : '179,107,255'},${(0.55 - i * 0.14) * (1 - split)})`; ctx.lineWidth = R * 0.12; ctx.beginPath(); ctx.ellipse(bx, by, R * (1.5 + i * 0.4), R * (0.4 + i * 0.1), 0.3 * sgn + t * 0.2, 0, 6.28); ctx.stroke(); }
          ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.globalAlpha = 1 - split; ctx.beginPath(); ctx.arc(bx, by, R * 0.8, 0, 6.28); ctx.fill(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter';
        }
      }
      if (k >= 2) for (const sh of shards) {
        const a = sh.a + t * 0.05 * sh.v, d = (R * 0.5 + split * W * sh.r) * (1 + 0.04 * Math.sin(t + sh.h));
        const x = cx + Math.cos(a) * d * 1.3, y = cy + Math.sin(a) * d * 0.7;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 12 + sh.v * 8); g.addColorStop(0, `hsla(${sh.h},90%,75%,${0.9 * split})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 12 + sh.v * 8, 0, 6.28); ctx.fill();
      }
      if (k >= 4) { ctx.strokeStyle = `rgba(255,255,255,${0.16 + 0.1 * Math.sin(t * 2)})`; ctx.lineWidth = 1; ctx.beginPath(); shards.slice(0, 14).forEach((sh, n) => { const a = sh.a + t * 0.05 * sh.v, d = (R * 0.5 + split * W * sh.r); const x = cx + Math.cos(a) * d * 1.3, y = cy + Math.sin(a) * d * 0.7; if (n) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.stroke(); }
      if (k >= 5) { const gx = W * 0.5, gy = H * 0.2; ctx.fillStyle = `rgba(255,255,255,${0.5 + 0.3 * Math.sin(t * 3)})`; ctx.fillRect(gx - 2, gy - 2, 4, 4); ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(cx, cy); ctx.stroke(); }
      ctx.globalCompositeOperation = 'source-over';
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="absolute inset-0 z-50 bg-black">
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-x-0 top-8 text-center font-display text-xs uppercase tracking-[0.5em] text-violet-300/70">Prologue · The Shattered Constellation</div>
      <div className="absolute inset-x-0 bottom-[16%] flex justify-center px-6">
        <div key={i} className="fade-up max-w-2xl text-center font-display text-xl font-bold leading-relaxed text-white drop-shadow-[0_0_14px_rgba(179,107,255,0.9)] md:text-3xl">
          {PROLOGUE[i].replace('You are the Voidweaver', `You are ${name}, the Voidweaver`)}
        </div>
      </div>
      <div className="absolute bottom-6 right-6"><Btn variant="gold" onClick={onDone}>⏭ SKIP PROLOGUE</Btn></div>
    </div>
  );
}
