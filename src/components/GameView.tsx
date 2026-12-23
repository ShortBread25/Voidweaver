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
      {h && h.cine && (
        <div className="pointer-events-none absolute inset-0">
          <div className="pointer-events-auto absolute bottom-[14%] right-5">
            <Btn variant="gold" small onClick={() => eng()?.skipCutscene()}>⏭ Skip cutscene</Btn>
          </div>
        </div>
      )}
      {h && !h.cine && (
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
              {h.silenced && <div className="rounded-md border border-violet-300 bg-violet-950/80 px-2 py-1 font-display text-[10px] text-violet-200">🔇 SILENCED</div>}
            </div>
            {h.mechName && cfg.mode !== 'tutorial' && <div className="mt-1 font-display text-[10px] text-amber-200/90">⚙ {h.mechName}</div>}
            {h.party > 1 && <div className="mt-0.5 font-display text-[10px] text-cyan-200">⚔ PARTY · {h.party} VOIDWEAVERS</div>}
          </div>

          {h.pvp && (
            <div className="absolute left-1/2 top-3 -translate-x-1/2 text-center">
              <div className="flex items-center gap-3 font-display text-sm font-black">
                <div className={`rounded-md border px-3 py-1 ${h.pvp.myTeam === 0 ? 'border-cyan-200 shadow-[0_0_14px_#4ad8ff]' : 'border-cyan-400/40'} bg-cyan-900/50 text-cyan-100`}>TEAM A · {h.pvp.a}</div>
                <div className="text-white/60">VS</div>
                <div className={`rounded-md border px-3 py-1 ${h.pvp.myTeam === 1 ? 'border-rose-200 shadow-[0_0_14px_#ff5a7a]' : 'border-rose-400/40'} bg-rose-900/50 text-rose-100`}>{h.pvp.b} · TEAM B</div>
              </div>
              {h.pvp.count > 0 && <div className="mt-3 font-display text-6xl font-black text-white drop-shadow-[0_0_20px_#fff]">{Math.ceil(h.pvp.count)}</div>}
              {h.pvp.down && <div className="mt-2 font-display text-sm text-rose-300">☠ ELIMINATED — spectating your team</div>}
              <div className="mt-1 text-[10px] text-white/50">You are Team {h.pvp.myTeam === 0 ? 'A' : 'B'} · equalised loadouts · F to tether, J / click to attack</div>
            </div>
          )}
          {/* top-right info */}
          {!isTut && (
            <div className="absolute right-4 top-14 text-right">
              <div className="font-display text-lg font-bold text-amber-300 drop-shadow">✧ {h.dust}</div>
              <div className="text-[11px] text-violet-300">Score {h.score}</div>
              {h.hazard && <div className="mt-1 font-display text-[10px] text-fuchsia-300">⚡ CHAOS: {h.hazard.toUpperCase()}</div>}
              {h.rushTime !== null && <div className="mt-1 font-display text-sm text-rose-200">⏱ {Math.floor(h.rushTime / 60)}:{String(Math.floor(h.rushTime % 60)).padStart(2, '0')}</div>}
            </div>
          )}
          {!isTut && !h.isClient && (
            <div className="absolute right-4 top-[7.5rem] flex flex-col items-end">
              <div className="flex items-baseline gap-2">
                <div className={`font-display font-black leading-none drop-shadow-[0_0_14px_currentColor] ${h.style.idx >= 5 ? 'text-fuchsia-300 text-3xl glow-pulse px-2 rounded' : h.style.idx === 4 ? 'text-amber-300 text-5xl' : h.style.idx === 3 ? 'text-orange-300 text-5xl' : h.style.idx === 2 ? 'text-yellow-200 text-5xl' : h.style.idx === 1 ? 'text-cyan-200 text-5xl' : 'text-white/60 text-5xl'}`}>{h.style.letter}</div>
                <div className="text-right text-[10px] leading-tight text-white/70">STYLE<br /><span className="text-amber-300">+{Math.round(h.style.bonus * 100)}% ✧</span></div>
              </div>
              <div className="mt-1 h-1.5 w-32 overflow-hidden rounded bg-white/10"><div className="h-full bg-gradient-to-r from-cyan-300 via-fuchsia-400 to-amber-300 transition-all" style={{ width: `${h.style.pct * 100}%` }} /></div>
              <div className="mt-0.5 h-3 text-[9px] text-white/50">{h.style.label}</div>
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
              <div className="w-24">
                <div className={`mb-0.5 text-center font-display ${h.tetherOn ? 'text-cyan-200' : 'text-white/70'}`}>🕸 TETHER (F)</div>
                <div className="h-2 overflow-hidden rounded bg-white/10"><div className={`h-full ${h.tetherOn ? 'bg-white' : 'bg-cyan-300'}`} style={{ width: `${h.tether * 100}%` }} /></div>
              </div>
              {h.banishOwned && (
                <div className="w-24">
                  <div className="mb-0.5 text-center font-display text-white/70">❄ BANISH (E)</div>
                  <div className="h-2 overflow-hidden rounded bg-white/10"><div className="h-full bg-sky-200" style={{ width: `${h.banish * 100}%` }} /></div>
                </div>
              )}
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
            WASD move · Q/Z turn · J / Click attack<br />Space stance · 1/2 pick stance · F / Right-click web-tether<br />Shift dash · R ultimate{h.banishOwned ? ' · E banish' : ''} · P pause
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

          {h.down && (
            <div className="absolute inset-x-0 top-1/3 text-center font-display text-4xl font-black text-rose-300 drop-shadow-[0_0_20px_#ff2e63]">YOU ARE DOWN<div className="mt-2 text-sm font-normal text-white/70">Your party fights on…</div></div>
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
