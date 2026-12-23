import { useEffect, useRef, useState } from 'react';
import { TYRANTS, ENTITY, STAR_INFO, BossDef, PLUS_UNLOCK_DUST } from '../game/data';
import { drawBoss } from '../game/bossmodels';
import { hexA } from '../game/creature';
import { Profile, exportProfile } from '../game/save';
import { Btn, StarSelect, Stars, Panel } from './ui';

export function MenuBackground({ tyrant }: { tyrant: BossDef | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const tyRef = useRef(tyrant);
  tyRef.current = tyrant;
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext('2d')!;
    const stars = Array.from({ length: 220 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() * 1.8 + 0.3, v: Math.random() * 0.02 + 0.003 }));
    let raf = 0;
    const t0 = performance.now();
    let appear = 0;
    let lastId = '';
    const loop = () => {
      const r = c.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      if (c.width !== Math.floor(r.width * dpr)) { c.width = Math.floor(r.width * dpr); c.height = Math.floor(r.height * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const W = r.width, H = r.height;
      const t = (performance.now() - t0) / 1000;
      const ty = tyRef.current;
      if ((ty?.id || '') !== lastId) { lastId = ty?.id || ''; appear = 0; }
      appear = Math.min(1, appear + 0.015);
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#030010'); g.addColorStop(1, ty ? '#0a0212' : '#12042a');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (const s of stars) {
        s.x = (s.x + s.v * 0.01) % 1;
        ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * Math.abs(Math.sin(t + s.y * 20))})`;
        ctx.fillRect(s.x * W, s.y * H, s.s, s.s);
      }
      const cx = W * (W > 800 ? 0.68 : 0.5), cy = H * 0.48;
      if (ty) {
        const R = Math.min(W, H) * 0.19 * (0.75 + 0.25 * appear) * (1 + 0.03 * Math.sin(t * 1.2));
        ctx.globalAlpha = 0.25 + 0.75 * appear;
        drawBoss(ctx, ty, cx, cy + Math.sin(t * 0.8) * 8, R, t, { atk: 0.5 + 0.5 * Math.sin(t * 0.7) });
        ctx.globalAlpha = 1;
        const gg = ctx.createRadialGradient(cx, cy, R, cx, cy, R * 3.4);
        gg.addColorStop(0, hexA(ty.color === '#000000' ? '#ffffff' : ty.color, 0.0)); gg.addColorStop(1, 'rgba(0,0,0,0.5)');
        ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H);
      } else {
        const R = Math.min(W, H) * 0.17;
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 4; i++) {
          ctx.strokeStyle = `rgba(${i % 2 ? '255,154,60' : '179,107,255'},${0.5 - i * 0.1})`;
          ctx.lineWidth = R * (0.18 - i * 0.03);
          ctx.beginPath(); ctx.ellipse(cx, cy, R * (1.8 + i * 0.4), R * (0.45 + i * 0.1), 0.3 + t * 0.05, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#d6b3ff'; ctx.lineWidth = 3; ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const side = i < 4 ? -1 : 1, k = i % 4;
          ctx.strokeStyle = 'rgba(179,107,255,0.7)'; ctx.lineWidth = 6;
          ctx.beginPath(); ctx.moveTo(cx + side * R * 0.8, cy + (k - 1.5) * R * 0.3);
          ctx.lineTo(cx + side * R * (1.6 + 0.1 * k), cy + (k - 2.6) * R * 0.5 + Math.sin(t * 2 + i) * 6);
          ctx.lineTo(cx + side * R * (2.4 + 0.2 * k), cy + (k - 0.6) * R * 0.8);
          ctx.stroke();
        }
        // her distant signal
        ctx.globalCompositeOperation = 'lighter';
        const sx = W * 0.2, sy = H * 0.18; const pulse = 0.5 + 0.5 * Math.sin(t * 2);
        const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 30 + pulse * 18); sg.addColorStop(0, 'rgba(255,255,255,0.9)'); sg.addColorStop(1, 'rgba(255,154,60,0)'); ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, 30 + pulse * 18, 0, 6.3); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="absolute inset-0 h-full w-full" />;
}

const fmt = (s?: number) => (s ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '—');

export default function Menu({
  profile, onUpdate, onStory, onWorlds, onEndless, onTutorial, onLeaderboard, onCollection, onAccounts, onTyrant, onFinale, onFinale2, onRush, onArchive, onParty, onShop, onPrologue, onCosmetics, onForgeWorlds,
}: {
  profile: Profile; onUpdate: (fn: (p: Profile) => Profile) => void;
  onStory: () => void; onWorlds: () => void; onEndless: () => void; onTutorial: () => void; onLeaderboard: () => void;
  onCollection: () => void; onAccounts: () => void; onTyrant: (idx: number) => void; onFinale: () => void; onFinale2: () => void;
  onRush: (n: 12 | 24) => void; onArchive: () => void; onParty: (intent: 'host' | 'join') => void; onShop: () => void; onPrologue: () => void; onCosmetics: () => void; onForgeWorlds: () => void;
}) {
  const unlocked = profile.endings.grey || profile.endings.all;
  const entityOpen = profile.crown || !!profile.anomaly;
  const count = entityOpen ? 10 : 9;
  const [ty, setTy] = useState(Math.min(profile.tyrantIdx % 9, count - 1));
  const list: BossDef[] = [...TYRANTS, ENTITY];
  const def = unlocked ? list[Math.min(ty, count - 1)] : null;
  const cycle = (d: number) => {
    const n = (ty + d + count) % count;
    setTy(n);
    if (n < 9) onUpdate((p) => ({ ...p, tyrantIdx: n }));
  };
  const progress = profile.progress;
  const nextWorld = Math.min(progress, 29);
  const done = progress >= 30;
  const tBest = def ? profile.stars[ty === 9 ? 't10' : 't' + (ty + 1)] || 0 : 0;
  const plusReady = !!profile.plusUnlocked || (progress >= 12 && profile.stardust >= PLUS_UNLOCK_DUST);
  const bossMsg = (
    def && (
      <Panel className="fade-up relative w-full max-w-sm">
        <div className="text-[10px] uppercase tracking-[0.35em] text-rose-300/80">Looming in the void · Tyrant {ty === 9 ? '???' : `${ty + 1}/9`}</div>
        <div className="mt-1 font-display text-2xl font-black" style={{ color: def.color === '#000000' ? '#fff' : def.color, textShadow: `0 0 18px ${def.color}` }}>{ty === 9 ? 'ENTITY 001' : def.name}</div>
        <div className="font-display text-xs text-white/70">{ty === 9 ? 'The Singularity Arachnid · 141 singularities' : def.title}</div>
        <div className="mt-1 text-[11px] text-white/60">Best clear: {tBest ? <Stars n={tBest} /> : <span className="text-white/40">none yet</span>} · 3★ lock: {def.lock === 'S' ? 'Singularity' : 'Multiplicity'}</div>
        <div className="mt-3 flex items-center gap-2">
          <Btn small onClick={() => cycle(-1)}>◀</Btn>
          <Btn small onClick={() => cycle(1)}>Cycle ▶</Btn>
          <Btn variant="danger" className="flex-1" small onClick={() => onTyrant(ty)}>☠ Challenge {profile.star}★</Btn>
        </div>
        {!entityOpen && (
          <button title="…" aria-label="anomaly" onClick={() => { onUpdate((p) => ({ ...p, anomaly: true })); setTy(9); }} className="absolute -bottom-2 right-2 cursor-pointer select-none text-[9px] text-white/10 transition-colors hover:text-cyan-300/80" style={{ animation: 'float-y 5s ease-in-out infinite' }}>
            ◈ 001
          </button>
        )}
      </Panel>
    )
  );
  const badge = profile.title === 'origin' ? <span className="rounded-full border border-cyan-300/60 bg-cyan-900/40 px-2 py-0.5 font-display text-[9px] text-cyan-200">🏅 ORIGIN ARCHITECT</span> : null;
  return (
    <div className="absolute inset-0 overflow-hidden">
      <MenuBackground tyrant={def} />
      <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/35 to-transparent" />
      <div className="scroll-thin absolute inset-0 flex flex-col gap-6 overflow-y-auto p-6 md:flex-row md:p-10">
        <div className="flex w-full max-w-md flex-col gap-3 pb-8">
          <div>
            <div className="font-display text-5xl font-black leading-none text-transparent bg-clip-text bg-gradient-to-b from-white via-fuchsia-200 to-violet-500 drop-shadow-[0_0_24px_rgba(179,107,255,0.7)] md:text-6xl">VOID<br />WEAVER</div>
            <div className="mt-2 text-xs text-violet-300/80">The Shattered Constellation — thirty worlds, one scattered love, one Origin Rift to close.</div>
          </div>
          <button onClick={onAccounts} className="flex w-fit cursor-pointer flex-wrap items-center gap-2 rounded-full border border-violet-400/40 bg-black/60 px-3 py-1.5 text-xs hover:bg-violet-900/50">
            <span className="text-lg">🕷</span><span className="font-display font-bold text-fuchsia-200">{profile.name}</span>
            <span className="text-amber-300">✧ {Math.floor(profile.stardust)}</span>
            {badge}
            <span className="text-white/50">· switch / import ▾</span>
          </button>
          <StarSelect value={profile.star} onChange={(n) => onUpdate((p) => ({ ...p, star: n }))} />
          <Btn variant="primary" onClick={onStory}>▶ {done ? 'Replay Story · World 1' : progress > 0 ? `Continue · World ${nextWorld + 1}${nextWorld >= 24 ? ' · Ch.3' : nextWorld >= 12 ? ' · Ch.2' : ''}` : 'Story Mode · World 1'}</Btn>
          <div className="grid grid-cols-2 gap-2">
            <Btn onClick={onWorlds}>World Select</Btn>
            <Btn onClick={onEndless}>∞ Abyssal Loop</Btn>
          </div>
          {progress >= 12 && <Btn variant="gold" onClick={onFinale}>✦ Chapter 1 Final Choice (Dual Endings)</Btn>}
          {progress >= 24 && <Btn variant="gold" onClick={onFinale2}>❄☀ Chapter 2 Final Choice — Everfrost / The Releaser</Btn>}

          <Panel className="!p-3">
            <div className="flex items-center justify-between"><div className="font-display text-sm font-black text-rose-200">☠ TRUE BOSS RUSH</div><div className="text-[10px] text-white/45">Pantheon of the Singularity</div></div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Btn small variant="danger" disabled={progress < 12} onClick={() => onRush(12)}>{progress < 12 ? '🔒 ' : ''}12-Boss Gauntlet</Btn>
              <Btn small variant="danger" disabled={progress < 24} onClick={() => onRush(24)}>{progress < 24 ? '🔒 ' : ''}24-Boss Multiverse</Btn>
            </div>
            <div className="mt-1 text-[10px] text-white/45">{progress < 12 ? 'Chapter 1 gauntlet: clear World 12.' : progress < 24 ? '24-boss gauntlet: clear World 24.' : 'No wave filler. Prismatic aura for the full clear.'} Best: 12→ {fmt(profile.rushBest?.r12)} · 24→ {fmt(profile.rushBest?.r24)}</div>
          </Panel>

          <div className="grid grid-cols-2 gap-2">
            <Btn variant="gold" className="!py-4" onClick={() => onParty('host')}>★ HOST PARTY</Btn>
            <Btn variant="primary" className="!py-4" onClick={() => onParty('join')}>⇄ JOIN PARTY</Btn>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Btn variant="primary" className="!border-fuchsia-300/60 !py-3" onClick={onCosmetics}>✦ COSMETIC SHOP</Btn>
            <Btn variant="danger" className="!py-3" onClick={onForgeWorlds}>⚒ THE FORGE OF WORLDS</Btn>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Btn small onClick={onShop}>🕷 Spider Shop</Btn>
            <Btn small variant={plusReady ? 'gold' : 'default'} onClick={onShop}>🕷✦ Spider Shop+ {plusReady ? '' : '🔒'}</Btn>
          </div>
          <label className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-xs ${profile.chaos ? 'border-fuchsia-300 bg-fuchsia-900/40' : 'border-white/10 bg-black/50'}`}>
            <input type="checkbox" checked={profile.chaos} onChange={(e) => onUpdate((p) => ({ ...p, chaos: e.target.checked }))} className="h-4 w-4" />
            <span><b className="font-display text-fuchsia-200">COSMIC CHAOS</b> <span className="text-white/60">· +35% stardust · random Pulsar lasers / zero-friction nebula / mini black holes</span></span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <Btn small onClick={onArchive}>📖 Astral Archive</Btn>
            <Btn small onClick={onCollection}>Wardrobe, Powers & Forge</Btn>
            <Btn small onClick={onTutorial}>Tutorial</Btn>
            <Btn small onClick={onLeaderboard}>Leaderboard</Btn>
            <Btn small variant="ghost" onClick={onPrologue}>▶ Replay Prologue</Btn>
            <Btn small variant="ghost" onClick={() => exportProfile(profile)}>⬇ Export Save</Btn>
          </div>
          {profile.endings.origin && (
            <div className="rounded-lg border border-amber-300/40 bg-amber-900/20 px-3 py-2 text-[11px] text-amber-100/90">📡 <b className="font-display">Incoming signal</b> — The Architects of the Disruption have opened a new frontier. Chapter 4 awaits in a future update.</div>
          )}
          {!unlocked && (
            <div className="text-[11px] text-white/40">☠ The 9 Menu Tyrants awaken once you complete either ending after World 12.</div>
          )}
          <div className="text-[11px] text-white/35">
            Endings: Origin Rift {profile.endings.origin ? '✔' : '—'} · Grey Hole {profile.endings.grey ? '✔' : '—'} · Spider Slash {profile.endings.all ? '✔' : '—'} · Everfrost {profile.endings.frost ? '✔' : '—'} · Releaser {profile.endings.release ? '✔' : '—'} · Best loop wave {profile.bestLoop} · {profile.crown ? '👑 Golden Collapse Crown' : 'no crown yet'}{profile.prismatic ? ' · 🌈 Prismatic' : ''}
          </div>
        </div>
        <div className="flex flex-1 items-end justify-center md:items-end md:justify-end md:pb-8">{bossMsg}</div>
      </div>
      <div className="pointer-events-none absolute bottom-2 left-1/2 hidden -translate-x-1/2 text-[10px] text-white/25 md:block">
        {STAR_INFO.length} difficulty tiers · progress auto-saved locally
      </div>
    </div>
  );
}
