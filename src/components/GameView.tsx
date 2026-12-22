import { useEffect, useRef, useState } from 'react';
import { Engine, EndResult, GameConfig, HudState } from '../game/engine';
import { Btn } from './ui';
import Shop from './Shop';

export default function GameView({
  cfg, onEnd, onSkipTutorial,
}: {
  cfg: GameConfig; onEnd: (r: EndResult) => void; onSkipTutorial?: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  const [hud, setHud] = useState<HudState | null>(null);
  const [demoShop, setDemoShop] = useState(false);
  const [demoDust, setDemoDust] = useState(400);
  const [demoUp, setDemoUp] = useState<Record<string, number>>({});

  useEffect(() => {
    const canvas = canvasRef.current!;
    const eng = new Engine(canvas, cfg, { onHud: setHud, onEnd: (r) => endRef.current(r) });
    engineRef.current = eng;
    eng.start();
    return () => { eng.destroy(); engineRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const eng = () => engineRef.current;
  const h = hud;
  const hpPct = h ? (h.hp / h.maxHp) * 100 : 100;
  const isTut = cfg.mode === 'tutorial';

  return (
    <div className="absolute inset-0 bg-black">
      <canvas ref={canvasRef} className="h-full w-full" style={{ cursor: 'crosshair' }} />
      {h?.cinematic && (
        <div key={h.cinematic.key} className="pointer-events-none absolute inset-0 z-40 flex items-start justify-center bg-transparent px-6 pt-8 text-center md:pt-10">
          <div className="cinematic-enter max-w-3xl">
            <div className="mb-4 font-display text-[10px] [font-variant:small-caps] tracking-[0.55em] text-cyan-200/80">
              {h.cinematic.kind === 'world' ? 'REALITY TRANSIT' : h.cinematic.kind === 'boss' && h.cinematic.subtitle === 'ALL BOSSES · ONE GAUNTLET' ? 'PANTHEON STORM-IN' : h.cinematic.kind === 'boss' ? 'THREAT DETECTED' : 'ENTITY COLLAPSE'}
            </div>
            <div className="font-display text-3xl font-black [font-variant:small-caps] tracking-[0.12em] text-white drop-shadow-[0_0_28px_rgba(127,233,255,0.65)] md:text-6xl">{h.cinematic.title}</div>
            <div className="mt-3 font-display text-xs tracking-[0.28em] text-fuchsia-200 md:text-sm">{h.cinematic.subtitle}</div>
            <div className="mx-auto mt-7 h-px w-40 bg-gradient-to-r from-transparent via-cyan-200 to-transparent" />
            {h.cinematic.subtitle === 'ALL BOSSES · ONE GAUNTLET' ? (
              <div className="mx-auto mt-5 grid max-h-36 max-w-3xl grid-cols-2 gap-x-5 gap-y-1 overflow-hidden text-left text-[9px] font-display tracking-[0.12em] text-white/60 sm:grid-cols-3 md:grid-cols-4">
                {h.cinematic.lore.split('  ·  ').map((name, i) => <div key={i} className="animate-pulse" style={{ animationDelay: `${i * 35}ms` }}>{name}</div>)}
              </div>
            ) : <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-white/75 md:text-base">{h.cinematic.lore}</p>}
            <div className="mx-auto mt-8 h-1 w-48 overflow-hidden rounded-full bg-white/15"><div className="h-full bg-cyan-200" style={{ width: (h.cinematic.progress * 100) + '%' }} /></div>
            <button onClick={() => eng()?.skipCinematic()} className="pointer-events-auto mt-6 rounded-full border border-white/25 bg-black/60 px-5 py-2 font-display text-[10px] tracking-[0.25em] text-white/75 hover:border-cyan-200 hover:text-cyan-100">SKIP · K / ENTER</button>
          </div>
        </div>
      )}
      {h && !h.cinematic && (
        <div className="pointer-events-none absolute inset-0 text-white">
          {/* top-left */}
          <div className="absolute left-4 top-3 w-72 max-w-[45vw]">
            <div className="font-display text-xs font-bold text-fuchsia-200 drop-shadow">{h.title}</div>
            <div className="font-display text-[11px] text-violet-300">{h.waveLabel}{h.waveLabel && !isTut ? ` · ${h.enemies} foes` : ''}</div>
            <div className="mt-1 h-4 overflow-hidden rounded border border-rose-300/40 bg-black/60">
              <div className={`h-full transition-all ${hpPct < 30 ? 'bg-rose-600' : 'bg-gradient-to-r from-rose-500 to-fuchsia-400'}`} style={{ width: `${hpPct}%` }} />
            </div>
            <div className="mt-0.5 text-[10px] text-rose-200/80">{Math.ceil(h.hp)} / {h.maxHp}</div>
            <div className="mt-2 flex items-center gap-2">
              <div className={`rounded-md border px-2 py-1 font-display text-[11px] font-bold ${h.stance === 'S' ? 'border-violet-300 bg-violet-900/70 text-violet-100 shadow-[0_0_14px_#8a4bff]' : 'border-cyan-200 bg-cyan-900/60 text-cyan-50 shadow-[0_0_14px_#7fe9ff]'}`}>
                {h.stance === 'S' ? '● SINGULARITY' : '○ MULTIPLICITY'}
              </div>
              {h.lock && <div className="rounded-md border border-rose-400 bg-rose-950/80 px-2 py-1 font-display text-[10px] text-rose-200">🔒 LOCKED</div>}
            </div>
          </div>

          {/* top-right info */}
          {!isTut && (
            <div className="absolute right-4 top-14 text-right">
              <div className="font-display text-lg font-bold text-amber-300 drop-shadow">✧ {h.dust}</div>
              <div className="text-[11px] text-violet-300">Score {h.score}</div>
              <div className={`mt-1 font-display text-sm font-black ${h.style === 'VOID-GOD' ? 'text-cyan-200 drop-shadow-[0_0_12px_#7fe9ff]' : 'text-amber-200'}`}>STYLE · {h.style}</div>
              <div className="mt-1 h-1.5 w-32 overflow-hidden rounded bg-white/10"><div className="h-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-cyan-200 transition-all" style={{ width: `${Math.max(0, Math.min(100, h.styleProgress * 100))}%` }} /></div>
              {h.styleBonus > 0 && <div className="text-[10px] text-cyan-200">+{h.styleBonus}% STARDUST</div>}
              {h.hazard && <div className="mt-1 font-display text-[10px] text-fuchsia-300">⚡ CHAOS: {h.hazard.toUpperCase()}</div>}
            </div>
          )}

          {/* boss bar */}
          {h.bossName && (
            <div className="absolute left-1/2 top-3 w-[min(520px,40vw)] -translate-x-1/2">
              <div className="text-center font-display text-sm font-bold text-rose-200 drop-shadow">{h.bossName}</div>
              <div className="h-3 overflow-hidden rounded border border-rose-300/60 bg-black/70">
                <div className="h-full bg-gradient-to-r from-rose-700 to-orange-400 transition-all" style={{ width: `${h.bossHp * 100}%` }} />
              </div>
            </div>
          )}

          {/* banner */}
          {h.banner && (
            <div key={h.banner.key} className="banner-anim absolute left-1/2 top-[28%] -translate-x-1/2 text-center">
              <div className="font-display text-4xl font-black text-white drop-shadow-[0_0_20px_#b36bff] md:text-6xl">{h.banner.text}</div>
              <div className="mt-1 font-display text-sm text-fuchsia-200 md:text-lg">{h.banner.sub}</div>
            </div>
          )}
          {h.combo && (
            <div key={h.combo} className="combo-anim absolute left-1/2 top-[40%] -translate-x-1/2 text-center font-display text-2xl font-black text-amber-300 drop-shadow-[0_0_18px_#ff9a3c] md:text-4xl">
              {h.combo}
            </div>
          )}

          {/* bottom center */}
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2">
            <div className="pointer-events-auto flex items-center gap-3">
              <button onClick={() => eng()?.setStance('S')} className={`cursor-pointer rounded-lg border px-3 py-2 font-display text-[11px] ${h.stance === 'S' ? 'border-violet-300 bg-violet-800/80' : 'border-white/10 bg-black/60 text-white/60'}`}>1 · SINGULARITY</button>
              <button onClick={() => eng()?.setStance('M')} className={`cursor-pointer rounded-lg border px-3 py-2 font-display text-[11px] ${h.stance === 'M' ? 'border-cyan-200 bg-cyan-800/70' : 'border-white/10 bg-black/60 text-white/60'}`}>2 · MULTIPLICITY</button>
            </div>
            <div className="flex items-end gap-3 text-[10px]">
              <div className="w-28">
                <div className="mb-0.5 text-center font-display text-white/70">⟿ DASH (Shift)</div>
                <div className="h-2 overflow-hidden rounded bg-white/10"><div className={`h-full ${h.dashOwned ? 'bg-cyan-300' : 'bg-white/20'}`} style={{ width: `${h.dashOwned ? h.dash * 100 : 0}%` }} /></div>
                {!h.dashOwned && <div className="text-center text-white/40">buy in shop</div>}
              </div>
              <button onClick={() => eng()?.tryTether()} className={`rounded-lg border px-3 py-2 font-display text-[10px] ${h.tether ? 'border-cyan-200 bg-cyan-900/80 text-cyan-100' : 'border-cyan-300/30 bg-black/60 text-cyan-200'}`}>{h.tether ? 'RELEASE WEB · F' : 'WEB TETHER · F'}</button>
              <div className="w-44">
                <div className={`mb-0.5 text-center font-display ${h.ultState === 'ready' ? 'text-amber-300' : 'text-white/70'}`}>
                  {h.ultState === 'locked' ? '🔒 SPIDER SLASH MAXILLA (R)' : h.ultState === 'disabled' ? '✖ R DISABLED (4★)' : h.ultState === 'ready' ? '⚡ PRESS R — SPIDER SLASH!' : 'SPIDER SLASH MAXILLA (R)'}
                </div>
                <div className="h-2.5 overflow-hidden rounded border border-white/10 bg-white/10">
                  <div className={`h-full ${h.ultState === 'ready' ? 'glow-pulse bg-amber-300' : h.ultState === 'locked' || h.ultState === 'disabled' ? 'bg-white/10' : 'bg-fuchsia-400'}`} style={{ width: `${h.ultState === 'locked' || h.ultState === 'disabled' ? 0 : h.ult}%` }} />
                </div>
              </div>
            </div>
          </div>

          <div className="absolute bottom-3 right-4 hidden text-right text-[10px] leading-relaxed text-white/45 md:block">
            WASD move · Q/E turn · J / Click attack<br />Space stance · 1/2 pick · F / Right-click web tether<br />Shift dash · R ultimate · P pause
          </div>

          {/* tutorial */}
          {h.tutorial && !demoShop && (
            <div className="pointer-events-auto absolute left-1/2 top-16 w-[min(620px,92vw)] -translate-x-1/2 rounded-xl border border-cyan-300/50 bg-black/80 p-4 shadow-[0_0_30px_rgba(127,233,255,0.25)] backdrop-blur">
              <div className="flex items-center justify-between gap-3">
                <div className="font-display text-[11px] text-cyan-300">TUTORIAL · STEP {h.tutorial.step + 1} / {h.tutorial.total}</div>
                <Btn variant="gold" onClick={() => onSkipTutorial?.()} className="!py-2 !text-xs animate-pulse">⏭ SKIP TUTORIAL</Btn>
              </div>
              <div className="mt-2 font-display text-lg font-bold text-white">{h.tutorial.title}</div>
              <div className="mt-1 text-sm text-violet-100/90">{h.tutorial.text}</div>
              {h.tutorial.kind === 'task' && (
                <div className="mt-3 h-2 overflow-hidden rounded bg-white/10"><div className="h-full bg-cyan-300 transition-all" style={{ width: `${h.tutorial.progress * 100}%` }} /></div>
              )}
              {h.tutorial.kind === 'shop' && (
                <div className="mt-3 flex gap-2">
                  <Btn variant="primary" onClick={() => { eng()?.setPaused(true); setDemoShop(true); }}>🕷 Preview the Shop</Btn>
                  <Btn onClick={() => eng()?.advanceTutorial()}>Next ▶</Btn>
                </div>
              )}
              {h.tutorial.kind === 'end' && (
                <div className="mt-3"><Btn variant="gold" onClick={() => onSkipTutorial?.()}>Finish Tutorial ✔</Btn></div>
              )}
            </div>
          )}

          {/* pause */}
          {h.paused && !demoShop && (
            <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-black/70 backdrop-blur-sm">
              <div className="flex flex-col items-center gap-3 rounded-xl border border-violet-400/40 bg-black/80 p-8">
                <div className="font-display text-3xl font-black text-fuchsia-200">PAUSED</div>
                <Btn variant="primary" onClick={() => eng()?.setPaused(false)}>Resume</Btn>
                {isTut ? <Btn variant="gold" onClick={() => onSkipTutorial?.()}>Skip Tutorial</Btn> : <Btn variant="danger" onClick={() => eng()?.quit()}>Abandon Run</Btn>}
              </div>
            </div>
          )}
        </div>
      )}
      {demoShop && (
        <Shop
          demo stardust={demoDust} upgrades={demoUp} seconds={30}
          subtitle="TUTORIAL PREVIEW — demo Stardust, nothing here is saved."
          onBuy={(id) => { setDemoUp((u) => ({ ...u, [id]: (u[id] || 0) + 1 })); setDemoDust((d) => Math.max(0, d - 80)); }}
          onDone={() => { setDemoShop(false); eng()?.setPaused(false); eng()?.advanceTutorial(); }}
        />
      )}
    </div>
  );
}
