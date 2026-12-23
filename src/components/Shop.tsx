import { useEffect, useRef, useState } from 'react';
import { PLUS_UNLOCK_DUST, SHOP, SHOP_PLUS, ShopItem, shopCost } from '../game/data';
import { Btn } from './ui';

export default function Shop({
  stardust, upgrades, onBuy, seconds, onDone, demo = false, subtitle, plusOpen = false, progress = 0, untimed = false, thought,
}: {
  stardust: number; upgrades: Record<string, number>; onBuy: (id: string) => void; seconds: number;
  onDone: () => void; demo?: boolean; subtitle?: string; plusOpen?: boolean; progress?: number; untimed?: boolean; thought?: string;
}) {
  const [left, setLeft] = useState(seconds);
  const [tab, setTab] = useState<'reg' | 'plus'>('reg');
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const timed = !demo && !untimed;
  useEffect(() => {
    if (!timed) return;
    const end = Date.now() + seconds * 1000;
    const id = setInterval(() => {
      const l = Math.max(0, (end - Date.now()) / 1000);
      setLeft(l);
      if (l <= 0) { clearInterval(id); doneRef.current(); }
    }, 200);
    return () => clearInterval(id);
  }, [seconds, timed]);

  const items: ShopItem[] = tab === 'reg' ? SHOP : SHOP_PLUS;
  const ch1 = progress >= 12, rich = stardust >= PLUS_UNLOCK_DUST;
  const locked = tab === 'plus' && !plusOpen;
  const showPlusTab = !demo;

  return (
    <div className="absolute inset-0 z-40 flex flex-col overflow-hidden bg-gradient-to-b from-[#07021a] via-[#10052a] to-black">
      <div className="pointer-events-none absolute inset-0 opacity-40" style={{ backgroundImage: tab === 'plus' ? 'radial-gradient(circle at 20% 20%, rgba(255,210,63,0.25), transparent 40%), radial-gradient(circle at 80% 70%, rgba(255,95,210,0.2), transparent 40%)' : 'radial-gradient(circle at 20% 20%, rgba(179,107,255,0.25), transparent 40%), radial-gradient(circle at 80% 70%, rgba(255,210,63,0.15), transparent 40%)' }} />
      <div className="relative z-10 flex flex-wrap items-end justify-between gap-3 px-6 pb-3 pt-5 pr-48">
        <div>
          <div className="font-display text-2xl font-black text-fuchsia-200 md:text-3xl">{tab === 'plus' ? '🕷✦ SPIDER SHOP+' : '🕷 SPIDER SHOP'}</div>
          <div className="text-xs text-violet-300/80">{subtitle ?? 'Spend Stardust to buy abilities and upgrade your powers.'}</div>
          {thought && <div className="mt-1 text-xs italic text-fuchsia-200/80">“{thought}”</div>}
        </div>
        <div className="flex items-center gap-4">
          <div className="rounded-lg border border-amber-300/50 bg-black/60 px-4 py-2 font-display text-xl font-bold text-amber-300">✧ {Math.floor(stardust)}</div>
          {timed && (
            <div className="w-40">
              <div className="font-display text-xs text-violet-200">CLOSES IN {Math.ceil(left)}s</div>
              <div className="mt-1 h-2 overflow-hidden rounded bg-white/10"><div className={`h-full ${left < 8 ? 'bg-rose-500' : 'bg-fuchsia-400'}`} style={{ width: `${(left / seconds) * 100}%` }} /></div>
            </div>
          )}
          <Btn variant="gold" onClick={onDone}>{demo ? 'Close Preview' : untimed ? '◀ Back' : 'Continue ▶'}</Btn>
        </div>
      </div>
      {showPlusTab && (
        <div className="relative z-10 flex gap-2 px-6 pb-2">
          <button onClick={() => setTab('reg')} className={`cursor-pointer rounded-t-lg border px-4 py-2 font-display text-xs ${tab === 'reg' ? 'border-fuchsia-300 bg-fuchsia-900/50 text-white' : 'border-white/10 bg-black/40 text-white/60'}`}>🕷 SPIDER SHOP</button>
          <button onClick={() => setTab('plus')} className={`cursor-pointer rounded-t-lg border px-4 py-2 font-display text-xs ${tab === 'plus' ? 'border-amber-300 bg-amber-900/40 text-amber-200' : 'border-white/10 bg-black/40 text-white/60'}`}>🕷✦ SPIDER SHOP+ {plusOpen ? '' : '🔒'}</button>
        </div>
      )}
      {locked ? (
        <div className="relative z-10 mx-6 mt-4 max-w-xl rounded-xl border border-amber-300/40 bg-black/60 p-6">
          <div className="font-display text-lg font-black text-amber-300">Endgame shop — locked</div>
          <div className="mt-2 text-sm text-violet-100/80">An expensive high-tier shop for Chapter 2 and 3★ / 4★ Crown runs. To open it you must:</div>
          <div className={`mt-3 font-display text-sm ${ch1 ? 'text-emerald-300' : 'text-rose-300'}`}>{ch1 ? '✔' : '✖'} Clear Chapter 1 (World 12 · Edge of Everything)</div>
          <div className={`mt-1 font-display text-sm ${rich ? 'text-emerald-300' : 'text-rose-300'}`}>{rich ? '✔' : '✖'} Own {PLUS_UNLOCK_DUST.toLocaleString()}+ Stardust (you have {Math.floor(stardust).toLocaleString()})</div>
          <div className="mt-3 text-[11px] text-white/50">Once opened it stays open on your profile.</div>
        </div>
      ) : (
        <div className="scroll-thin relative z-10 grid flex-1 grid-cols-1 gap-3 overflow-y-auto px-6 pb-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 auto-rows-min">
          {items.map((it) => {
            const lvl = upgrades[it.id] || 0;
            const maxed = lvl >= it.max;
            const cost = shopCost(it, lvl);
            const can = !maxed && stardust >= cost;
            return (
              <div key={it.id} className={`flex flex-col rounded-xl border p-3 ${tab === 'plus' ? 'border-amber-300/40 bg-amber-950/20' : it.ability ? 'border-cyan-300/40 bg-cyan-950/30' : 'border-violet-400/30 bg-violet-950/30'}`}>
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-white/10 bg-black/60 text-2xl text-fuchsia-200">{it.icon}</div>
                  <div>
                    <div className="font-display text-sm font-bold text-white">{it.name}</div>
                    <div className="text-[10px] uppercase tracking-widest text-cyan-300/80">{tab === 'plus' ? 'Endgame' : it.ability ? 'Ability' : 'Upgrade'}</div>
                  </div>
                </div>
                <div className="mt-2 flex-1 text-xs text-violet-200/80">{it.desc}</div>
                <div className="mt-2 flex gap-1">
                  {Array.from({ length: it.max }).map((_, i) => (
                    <div key={i} className={`h-2 flex-1 rounded ${i < lvl ? 'bg-amber-300 shadow-[0_0_8px_#ffd23f]' : 'bg-white/10'}`} />
                  ))}
                </div>
                <div className="mt-2">
                  <Btn small variant={can ? (tab === 'plus' ? 'gold' : 'primary') : 'default'} disabled={maxed || !can} className="w-full" onClick={() => onBuy(it.id)}>
                    {maxed ? 'MAXED' : lvl === 0 && it.ability ? `Unlock ✧ ${cost}` : `Upgrade ✧ ${cost.toLocaleString()}`}
                  </Btn>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
