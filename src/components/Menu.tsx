import { useEffect, useRef, useState } from 'react';
import { TYRANTS, STAR_INFO, BossDef } from '../game/data';
import { drawCreature, hexA } from '../game/creature';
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
        const R = Math.min(W, H) * 0.3 * (0.75 + 0.25 * appear) * (1 + 0.03 * Math.sin(t * 1.2));
        ctx.globalAlpha = 0.25 + 0.75 * appear;
        drawCreature(ctx, cx, cy + Math.sin(t * 0.8) * 8, R, ty.color, ty.color2, ty.shape, ty.arms, t);
        ctx.globalAlpha = 1;
        const gg = ctx.createRadialGradient(cx, cy, R, cx, cy, R * 3);
        gg.addColorStop(0, hexA(ty.color, 0.0)); gg.addColorStop(1, 'rgba(0,0,0,0.5)');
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
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="absolute inset-0 h-full w-full" />;
}

export default function Menu({
  profile, onUpdate, onStory, onWorlds, onEndless, onBossRush, onTutorial, onLeaderboard, onCollection, onAccounts, onTyrant, onFinale,
}: {
  profile: Profile; onUpdate: (fn: (p: Profile) => Profile) => void;
  onStory: () => void; onWorlds: () => void; onEndless: () => void; onBossRush: (count: 12 | 24) => void; onTutorial: () => void; onLeaderboard: () => void;
  onCollection: () => void; onAccounts: () => void; onTyrant: (idx: number) => void; onFinale: () => void;
}) {
  const unlocked = profile.endings.grey || profile.endings.all;
  const [ty, setTy] = useState(profile.tyrantIdx % 9);
  const def = unlocked ? TYRANTS[ty] : null;
  const cycle = (d: number) => {
    const n = (ty + d + 9) % 9;
    setTy(n);
    onUpdate((p) => ({ ...p, tyrantIdx: n }));
  };
  const nextWorld = Math.min(profile.progress, 23);
  const chapterOneDone = profile.progress >= 12;
  const allWorldsDone = profile.progress >= 24;
  const tBest = def ? profile.stars['t' + (ty + 1)] || 0 : 0;
  const rushTime = (seconds: number) => seconds ? `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(2).padStart(5, '0')}` : '—';
  const bossMsg = (
    def && (
      <Panel className="fade-up w-full max-w-sm">
        <div className="text-[10px] uppercase tracking-[0.35em] text-rose-300/80">Looming in the void · Tyrant {ty + 1}/9</div>
        <div className="mt-1 font-display text-2xl font-black" style={{ color: def.color, textShadow: `0 0 18px ${def.color}` }}>{def.name}</div>
        <div className="font-display text-xs text-white/70">{def.title}</div>
        <div className="mt-1 text-[11px] text-white/60">Best clear: {tBest ? <Stars n={tBest} /> : <span className="text-white/40">none yet</span>} · 3★ lock: {def.lock === 'S' ? 'Singularity' : 'Multiplicity'}</div>
        <div className="mt-3 flex items-center gap-2">
          <Btn small onClick={() => cycle(-1)}>◀</Btn>
          <Btn small onClick={() => cycle(1)}>Cycle ▶</Btn>
          <Btn variant="danger" className="flex-1" small onClick={() => onTyrant(ty)}>☠ Challenge {profile.star}★</Btn>
        </div>
      </Panel>
    )
  );
  return (
    <div className="absolute inset-0 overflow-hidden">
      <MenuBackground tyrant={def} />
      <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/30 to-transparent" />
      <div className="scroll-thin absolute inset-0 flex flex-col gap-6 overflow-y-auto p-6 md:flex-row md:p-10">
        <div className="flex w-full max-w-md flex-col gap-3 pb-8">
          <div>
            <div className="font-display text-5xl font-black leading-none text-transparent bg-clip-text bg-gradient-to-b from-white via-fuchsia-200 to-violet-500 drop-shadow-[0_0_24px_rgba(179,107,255,0.7)] md:text-6xl">VOID<br />WEAVER</div>
            <div className="mt-2 text-xs text-violet-300/80">A spider made of black holes. Twenty-four worlds. One hunger.</div>
          </div>
          <button onClick={onAccounts} className="flex w-fit cursor-pointer items-center gap-2 rounded-full border border-violet-400/40 bg-black/60 px-3 py-1.5 text-xs hover:bg-violet-900/50">
            <span className="text-lg">🕷</span><span className="font-display font-bold text-fuchsia-200">{profile.name}</span>
            <span className="text-amber-300">✧ {Math.floor(profile.stardust)}</span>
            <span className="text-white/50">· switch / import ▾</span>
          </button>
          <StarSelect value={profile.star} onChange={(n) => onUpdate((p) => ({ ...p, star: n }))} />
          <Btn variant="primary" onClick={onStory}>▶ {allWorldsDone ? 'Replay Story · World 1' : profile.progress > 0 ? `Continue · World ${nextWorld + 1}` : 'Story Mode · World 1'}</Btn>
          <div className="grid grid-cols-2 gap-2">
            <Btn onClick={onWorlds}>World Select</Btn>
            <Btn onClick={onEndless}>∞ Abyssal Loop</Btn>
          </div>
          {chapterOneDone && <Btn variant="gold" onClick={onFinale}>✦ The Final Choice (Dual Endings)</Btn>}
          <Panel className="w-full">
            <div className="font-display text-xs font-black tracking-[0.28em] text-fuchsia-200">PANTHEON OF THE SINGULARITY</div>
            <div className="mt-1 text-[11px] text-white/55">TRUE BOSS RUSH · sequential boss fights · no regular waves</div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Btn variant="danger" small onClick={() => onBossRush(12)}>CHAPTER I · 12 BOSSES</Btn>
              <Btn variant="danger" small onClick={() => onBossRush(24)}>FULL MULTIVERSE · 24</Btn>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-[10px] text-white/50">
              <span>Best: {rushTime(profile.bossRushBest?.chapter1 || 0)}</span>
              <span>Best: {rushTime(profile.bossRushBest?.multiverse || 0)}</span>
            </div>
          </Panel>
          <label className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-xs ${profile.chaos ? 'border-fuchsia-300 bg-fuchsia-900/40' : 'border-white/10 bg-black/50'}`}>
            <input type="checkbox" checked={profile.chaos} onChange={(e) => onUpdate((p) => ({ ...p, chaos: e.target.checked }))} className="h-4 w-4" />
            <span><b className="font-display text-fuchsia-200">COSMIC CHAOS</b> <span className="text-white/60">· +35% stardust · random Pulsar lasers / zero-friction nebula / mini black holes</span></span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <Btn small onClick={onTutorial}>Tutorial</Btn>
            <Btn small onClick={onLeaderboard}>Leaderboard</Btn>
            <Btn small onClick={onCollection}>Wardrobe & Powers</Btn>
            <Btn small variant="ghost" onClick={() => exportProfile(profile)}>⬇ Export Save</Btn>
          </div>
          {!unlocked && (
            <div className="text-[11px] text-white/40">☠ The 9 Menu Tyrants awaken once you complete either ending after World 12.</div>
          )}
          <div className="text-[11px] text-white/35">
            Endings: Grey Hole {profile.endings.grey ? '✔' : '—'} · Spider Slash {profile.endings.all ? '✔' : '—'} · Best loop wave {profile.bestLoop} · {profile.crown ? '👑 Golden Collapse Crown' : 'no crown yet'}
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
