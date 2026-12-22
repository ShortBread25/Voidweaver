import { useEffect, useRef, useState } from 'react';
import { SHOP, shopCost } from '../game/data';
import { Btn } from './ui';

export default function Shop({
  stardust, upgrades, onBuy, seconds, onDone, demo = false, subtitle,
}: {
  stardust: number; upgrades: Record<string, number>; onBuy: (id: string) => void; seconds: number;
  onDone: () => void; demo?: boolean; subtitle?: string;
}) {
  const [left, setLeft] = useState(seconds);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    if (demo) return;
    const end = Date.now() + seconds * 1000;
    const id = setInterval(() => {
      const l = Math.max(0, (end - Date.now()) / 1000);
      setLeft(l);
      if (l <= 0) { clearInterval(id); doneRef.current(); }
    }, 200);
    return () => clearInterval(id);
  }, [seconds, demo]);

  return (
    <div className="absolute inset-0 z-40 flex flex-col overflow-hidden bg-gradient-to-b from-[#07021a] via-[#10052a] to-black">
      <div className="pointer-events-none absolute inset-0 opacity-40" style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, rgba(179,107,255,0.25), transparent 40%), radial-gradient(circle at 80% 70%, rgba(255,210,63,0.15), transparent 40%)' }} />
      <div className="relative z-10 flex flex-wrap items-end justify-between gap-3 px-6 pb-3 pt-5 pr-48">
        <div>
          <div className="font-display text-2xl font-black text-fuchsia-200 md:text-3xl">🕷 SPIDER SHOP</div>
          <div className="text-xs text-violet-300/80">{subtitle ?? 'Spend Stardust to buy abilities and upgrade your powers.'}</div>
        </div>
        <div className="flex items-center gap-4">
          <div className="rounded-lg border border-amber-300/50 bg-black/60 px-4 py-2 font-display text-xl font-bold text-amber-300">✧ {Math.floor(stardust)}</div>
          {!demo && (
            <div className="w-40">
              <div className="font-display text-xs text-violet-200">CLOSES IN {Math.ceil(left)}s</div>
              <div className="mt-1 h-2 overflow-hidden rounded bg-white/10"><div className={`h-full ${left < 8 ? 'bg-rose-500' : 'bg-fuchsia-400'}`} style={{ width: `${(left / seconds) * 100}%` }} /></div>
            </div>
          )}
          <Btn variant="gold" onClick={onDone}>{demo ? 'Close Preview' : 'Continue ▶'}</Btn>
        </div>
      </div>
      <div className="scroll-thin relative z-10 grid flex-1 grid-cols-1 gap-3 overflow-y-auto px-6 pb-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 auto-rows-min">
        {SHOP.map((it) => {
          const lvl = upgrades[it.id] || 0;
          const maxed = lvl >= it.max;
          const cost = shopCost(it, lvl);
          const can = !maxed && stardust >= cost;
          return (
            <div key={it.id} className={`flex flex-col rounded-xl border p-3 ${it.ability ? 'border-cyan-300/40 bg-cyan-950/30' : 'border-violet-400/30 bg-violet-950/30'}`}>
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-white/10 bg-black/60 text-2xl text-fuchsia-200">{it.icon}</div>
                <div>
                  <div className="font-display text-sm font-bold text-white">{it.name}</div>
                  <div className="text-[10px] uppercase tracking-widest text-cyan-300/80">{it.ability ? 'Ability' : 'Upgrade'}</div>
                </div>
              </div>
              <div className="mt-2 flex-1 text-xs text-violet-200/80">{it.desc}</div>
              <div className="mt-2 flex gap-1">
                {Array.from({ length: it.max }).map((_, i) => (
                  <div key={i} className={`h-2 flex-1 rounded ${i < lvl ? 'bg-amber-300 shadow-[0_0_8px_#ffd23f]' : 'bg-white/10'}`} />
                ))}
              </div>
              <div className="mt-2">
                <Btn small variant={can ? 'primary' : 'default'} disabled={maxed || !can} className="w-full" onClick={() => onBuy(it.id)}>
                  {maxed ? 'MAXED' : lvl === 0 && it.ability ? `Unlock ✧ ${cost}` : `Upgrade ✧ ${cost}`}
                </Btn>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
