import { useEffect, useRef, useState } from 'react';
import { GLORY_TIERS, SLOT_MS, getSkin, rerollCost, slotEnds, slotOf, slotOffers } from '../game/cosmetics';
import { Profile } from '../game/save';
import { audio } from '../game/audio';
import { Backdrop } from './Screens';
import { spider } from './Prologue';
import { Btn, Panel } from './ui';

const TAU = Math.PI * 2;

/** live preview of a glory skin with its tier effects (trail, aura, halo, afterimages) */
export function SkinPreview({ id, tier }: { id: string; tier: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!; const ctx = c.getContext('2d')!; let raf = 0; const t0 = performance.now(); const look = getSkin(id);
    const loop = () => {
      const r = c.getBoundingClientRect(); const dpr = Math.min(devicePixelRatio || 1, 1.5);
      if (c.width !== Math.floor(r.width * dpr)) { c.width = Math.floor(r.width * dpr); c.height = Math.floor(r.height * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const W = r.width, H = r.height, t = (performance.now() - t0) / 1000, cx = W / 2, cy = H * 0.56, R = Math.min(W, H) * 0.13;
      const bg = ctx.createRadialGradient(cx, cy, 4, cx, cy, W * 0.8); bg.addColorStop(0, look.glow + '40'); bg.addColorStop(1, '#05020f'); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      if (tier >= 1) { ctx.strokeStyle = look.ring + '66'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy + R * 1.8, R * 3.4, R * 1.1, 0, 0, TAU); ctx.stroke(); }
      if (tier >= 2) { ctx.strokeStyle = look.ring2 + 'bb'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy + R * 1.8, R * 4.1, R * 1.4, t * 0.9, 0, Math.PI * 1.3); ctx.stroke(); }
      if (tier >= 4) for (let i = 0; i < 7; i++) { const a = t * 1.2 + (i / 7) * TAU; ctx.fillStyle = i % 2 ? '#fff' : look.ring; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * R * 3.6, cy + Math.sin(a) * R * 1.4, 2.2, 0, TAU); ctx.fill(); }
      ctx.globalCompositeOperation = 'source-over';
      if (tier >= 5) for (let k = 3; k >= 1; k--) spider(ctx, cx - Math.sin(t) * R * k * 0.9, cy, R, look.ring, look.ring2, t, 0, 0.14, 0);
      spider(ctx, cx, cy, R, look.ring, look.ring2, t, 0, 1, tier >= 3 ? 1.8 : 0.9);
      if (tier >= 5) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#fff6c8'; ctx.shadowColor = look.ring; ctx.shadowBlur = 16; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx, cy - R * 2.6, R * 1.9, R * 0.55, 0, 0, TAU); ctx.stroke(); ctx.shadowBlur = 0; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t * 0.7; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * R * 2, cy - R * 2.6 + Math.sin(a) * R * 0.58); ctx.lineTo(cx + Math.cos(a) * R * 2.9, cy - R * 2.6 + Math.sin(a) * R * 0.85 - 4); ctx.stroke(); ctx.globalAlpha = 1; } ctx.globalCompositeOperation = 'source-over'; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [id, tier]);
  return <canvas ref={ref} className="h-36 w-full rounded-lg" />;
}

const fmtClock = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

export default function CosmeticShop({ profile, onUpdate, onBack }: { profile: Profile; onUpdate: (fn: (p: Profile) => Profile) => void; onBack: () => void }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(id); }, []);
  const slot = slotOf(now);
  const left = slotEnds(now) - now;
  const rr = profile.shopReroll && profile.shopReroll.slot === slot ? profile.shopReroll.n : 0;
  const offers = slotOffers(slot, rr);
  const cost = rerollCost(rr);
  const owned = (id: string) => profile.skins.includes(id);
  const buy = (id: string, price: number) => {
    if (owned(id) || profile.stardust < price) { audio.play('deny'); return; }
    audio.play('buy');
    onUpdate((p) => (p.skins.includes(id) || p.stardust < price ? p : { ...p, stardust: p.stardust - price, skins: [...p.skins, id], skin: id }));
  };
  const equip = (id: string) => onUpdate((p) => ({ ...p, skin: id }));
  const reroll = () => {
    if (profile.stardust < cost) { audio.play('deny'); return; }
    audio.play('buy');
    onUpdate((p) => (p.stardust < cost ? p : { ...p, stardust: p.stardust - cost, shopReroll: { slot, n: rr + 1 } }));
  };
  return (
    <Backdrop tint="from-[#06021a] via-[#14062e] to-black">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-display text-3xl font-black text-fuchsia-200 drop-shadow-[0_0_16px_rgba(255,106,213,0.7)]">✦ COSMETIC SHOP</div>
          <div className="text-sm text-violet-300/80">Six spider skins rotate every 30 minutes (synced to the real clock, so every Voidweaver sees the same shelf). Skins carry real buffs.</div>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-cyan-300/40 bg-black/60 px-4 py-2 text-center">
            <div className="text-[10px] uppercase tracking-[0.3em] text-cyan-300/80">Shelf refreshes in</div>
            <div className="font-display text-3xl font-black tabular-nums text-cyan-100">{fmtClock(left)}</div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded bg-white/10"><div className="h-full bg-cyan-300" style={{ width: `${(1 - left / SLOT_MS) * 100}%` }} /></div>
          </div>
          <div className="rounded-xl border border-amber-300/40 bg-black/60 px-4 py-2 text-center">
            <div className="text-[10px] uppercase tracking-[0.3em] text-amber-300/80">Stardust</div>
            <div className="font-display text-2xl font-black text-amber-300">✧ {Math.floor(profile.stardust)}</div>
          </div>
          <Btn variant="gold" onClick={reroll} disabled={profile.stardust < cost}>🎲 Reroll shelf · ✧ {cost}</Btn>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {offers.map((o) => {
          const T = GLORY_TIERS[o.tier]; const look = getSkin(o.id); const own = owned(o.id); const eq = profile.skin === o.id; const can = profile.stardust >= T.price;
          return (
            <div key={o.id} className="relative flex flex-col overflow-hidden rounded-xl border bg-black/60 p-3" style={{ borderColor: T.color + '99', boxShadow: `0 0 ${10 + o.tier * 6}px ${T.color}44` }}>
              <div className="flex items-center justify-between">
                <div className="font-display text-sm font-black" style={{ color: T.color }}>{T.label}</div>
                <div className="rounded-full border px-2 py-0.5 font-display text-[10px] font-bold" style={{ borderColor: T.color + '88', color: T.color }}>{T.rarity.toUpperCase()}</div>
              </div>
              <SkinPreview id={o.id} tier={o.tier} />
              <div className="mt-2 font-display text-base font-bold text-white">{T.names[o.variant]}</div>
              <div className="text-[11px] text-emerald-200/90">{T.perk}</div>
              <div className="text-[10px] text-white/50">FX: {T.fx}</div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <div className="font-display text-lg font-black text-amber-300">✧ {T.price.toLocaleString()}</div>
                {own ? <Btn small variant={eq ? 'primary' : 'default'} onClick={() => equip(o.id)}>{eq ? 'Equipped' : 'Equip'}</Btn> : <Btn small variant={can ? 'gold' : 'default'} disabled={!can} onClick={() => buy(o.id, T.price)}>{can ? 'Buy & equip' : 'Need ✧'}</Btn>}
              </div>
              <div className="absolute -right-4 -top-4 h-14 w-14 rounded-full opacity-40 blur-md" style={{ background: look.glow }} />
            </div>
          );
        })}
      </div>

      <Panel>
        <div className="font-display text-sm text-cyan-200">Rarity tiers, odds & prices</div>
        <div className="mt-2 grid gap-2 md:grid-cols-2 lg:grid-cols-3">
          {GLORY_TIERS.map((T) => (
            <div key={T.tier} className="rounded-lg border bg-white/5 p-2 text-[11px]" style={{ borderColor: T.color + '66' }}>
              <div className="flex items-center justify-between"><b className="font-display" style={{ color: T.color }}>{T.label} · {T.rarity}</b><span className="text-white/60">~{T.odds}% · <span className="text-amber-300">✧ {T.price.toLocaleString()}</span></span></div>
              <div className="text-emerald-200/80">{T.perk}</div>
              <div className="text-white/45">{T.fx}</div>
            </div>
          ))}
        </div>
        <div className="mt-2 text-[10px] text-white/40">Glory buffs apply in solo and co-op runs (PvP duels use equalised loadouts). Owned skins live in Wardrobe & Powers and are saved to your profile / .json export.</div>
      </Panel>
      <div><Btn onClick={onBack}>◀ Back</Btn></div>
    </Backdrop>
  );
}
