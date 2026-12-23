import { useEffect, useRef, useState } from 'react';
import { ARCHIVE, ATTACK_INFO, ALL_DEFS, BossDef, WORLDS } from '../game/data';
import { drawBoss } from '../game/bossmodels';
import { audio } from '../game/audio';
import { Profile } from '../game/save';
import { Backdrop } from './Screens';
import { Btn, Panel } from './ui';

const unlocked = (p: Profile, d: BossDef) => (p.stars[d.key] || 0) > 0 || (d.id === 't10' && !!p.titles?.includes('origin'));

function Viewer({ def, locked, zoom, atk, unf }: { def: BossDef; locked: boolean; zoom: number; atk: boolean; unf: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const st = useRef({ def, locked, zoom, atk, unf });
  st.current = { def, locked, zoom, atk, unf };
  useEffect(() => {
    const c = ref.current!; const ctx = c.getContext('2d')!; let raf = 0; const t0 = performance.now(); let atkV = 0, unfV = 1;
    const loop = () => {
      const r = c.getBoundingClientRect(); const dpr = Math.min(devicePixelRatio || 1, 1.5);
      if (c.width !== Math.floor(r.width * dpr)) { c.width = Math.floor(r.width * dpr); c.height = Math.floor(r.height * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const W = r.width, H = r.height, t = (performance.now() - t0) / 1000; const s = st.current;
      const g = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, Math.max(W, H) * 0.7); g.addColorStop(0, s.def.color2 === '#000000' ? '#16161f' : s.def.color2); g.addColorStop(1, '#02000a');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 1;
      for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.ellipse(W / 2, H * 0.88, W * (0.08 + i * 0.07), H * (0.02 + i * 0.012), 0, 0, 6.3); ctx.stroke(); }
      atkV += ((s.atk ? 1 : 0.5 + 0.5 * Math.sin(t * 1.3)) - atkV) * 0.08; unfV += ((s.unf ? 1 : 0.35) - unfV) * 0.06;
      const R = Math.min(W, H) * 0.2 * s.zoom;
      ctx.save();
      if (s.locked) { ctx.filter = 'brightness(0) '; ctx.globalAlpha = 0.5; }
      drawBoss(ctx, s.def, W / 2, H * 0.48 + Math.sin(t * 0.9) * 6, R, t, { atk: atkV, unf: unfV });
      ctx.restore();
      if (s.locked) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = `bold ${Math.min(W, H) * 0.12}px Orbitron, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('?', W / 2, H * 0.5); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="h-full w-full" />;
}

export default function Archive({ profile, onBack }: { profile: Profile; onBack: () => void }) {
  const [sel, setSel] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [atk, setAtk] = useState(false);
  const [unf, setUnf] = useState(true);
  const entry = ARCHIVE[sel];
  const d = entry.def;
  const isOpen = unlocked(profile, d);
  const idx = ALL_DEFS.findIndex((x) => x.id === d.id);
  const world = entry.world !== undefined ? WORLDS[entry.world] : null;
  const total = ARCHIVE.length, got = ARCHIVE.filter((a) => unlocked(profile, a.def)).length;
  const groups = Array.from(new Set(ARCHIVE.map((a) => a.group)));
  useEffect(() => () => { audio.setMood('menu'); }, []);
  return (
    <Backdrop tint="from-[#05021a] via-[#0b0626] to-black">
      <div className="flex items-end justify-between">
        <div>
          <div className="font-display text-3xl font-black text-fuchsia-200 drop-shadow-[0_0_16px_rgba(179,107,255,0.7)]">📖 The Astral Archive</div>
          <div className="text-sm text-violet-300/80">Bestiary & Lore Codex · defeat a boss to inscribe it here · {got}/{total} recorded</div>
        </div>
        <Btn onClick={onBack}>◀ Back</Btn>
      </div>
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <Panel className="scroll-thin max-h-[70vh] overflow-y-auto !p-2">
          {groups.map((g) => (
            <div key={g}>
              <div className="px-2 pb-1 pt-2 font-display text-[10px] uppercase tracking-widest text-cyan-300/80">{g}</div>
              {ARCHIVE.map((a, i) => a.group === g && (
                <button key={a.def.id} onClick={() => { setSel(i); setAtk(false); }} className={`mb-1 flex w-full cursor-pointer items-center gap-2 rounded-md border px-2 py-1.5 text-left text-xs ${sel === i ? 'border-fuchsia-300 bg-fuchsia-900/40' : 'border-white/5 bg-white/5 hover:bg-white/10'}`}>
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: unlocked(profile, a.def) ? a.def.color : '#333', boxShadow: unlocked(profile, a.def) ? `0 0 8px ${a.def.color}` : 'none' }} />
                  <span className={unlocked(profile, a.def) ? 'text-white' : 'text-white/35'}>{unlocked(profile, a.def) ? a.def.name : (a.def.id === 't10' ? '▒▒▒▒ 001' : '??? Unrecorded')}</span>
                </button>
              ))}
            </div>
          ))}
        </Panel>
        <div className="flex flex-col gap-3">
          <div className="relative h-[42vh] min-h-[280px] overflow-hidden rounded-xl border border-violet-400/30 bg-black">
            <Viewer def={d} locked={!isOpen} zoom={zoom} atk={atk} unf={unf} />
            <div className="absolute left-3 top-3">
              <div className="font-display text-2xl font-black" style={{ color: d.color === '#000000' ? '#fff' : d.color, textShadow: `0 0 16px ${d.color}` }}>{isOpen ? d.name : '???'}</div>
              <div className="font-display text-xs text-white/70">{isOpen ? d.title : 'Defeat this foe to unlock its entry.'}</div>
            </div>
            <div className="absolute bottom-3 left-3 flex items-center gap-2 text-[11px] text-white/70">
              Zoom <input type="range" min={0.6} max={1.7} step={0.05} value={zoom} onChange={(e) => setZoom(parseFloat(e.target.value))} className="w-28" />
            </div>
            <div className="absolute bottom-3 right-3 flex gap-2">
              <Btn small variant={atk ? 'primary' : 'default'} onClick={() => setAtk(!atk)}>Attack pose</Btn>
              <Btn small variant={unf ? 'primary' : 'default'} onClick={() => setUnf(!unf)}>Unfurl</Btn>
            </div>
          </div>
          {isOpen ? (
            <div className="grid gap-3 md:grid-cols-2">
              <Panel>
                <div className="flex flex-wrap gap-2">
                  <Btn small variant="danger" onClick={() => audio.roar(idx)}>🔊 Replay intro roar</Btn>
                  <Btn small variant="primary" onClick={() => audio.previewTheme(idx)}>♫ Play boss theme</Btn>
                </div>
                <div className="mt-3 font-display text-[11px] uppercase text-cyan-300/80">Lore fragment</div>
                <div className="mt-1 text-sm italic leading-relaxed text-violet-100/90">“{d.lore}”</div>
                <div className="mt-3 text-[11px] text-white/50">Entrance: <b className="text-white/80">{{ rift: 'tears open a rift', beam: 'descends on a sky-beam', slam: 'slams down, shockwaves across the grid', unfurl: 'unfurls its limbs' }[d.entrance]}</b> · Demise: <b className="text-white/80">{{ fracture: 'fractures', implode: 'implodes into a singularity', shatter: 'shatters into stardust shards' }[d.death]}</b></div>
                {world && <div className="mt-2 rounded border border-amber-300/30 bg-amber-950/20 p-2 text-[11px] text-amber-100/90"><b>World {world.id} · {world.name}</b> — {world.mechName}: {world.mechDesc}</div>}
              </Panel>
              <Panel>
                <div className="font-display text-[11px] uppercase text-cyan-300/80">Signature attacks</div>
                <div className="mt-2 flex flex-col gap-2">
                  {d.attacks.map((a) => (
                    <div key={a} className="rounded border border-white/10 bg-white/5 px-2 py-1.5">
                      <div className="font-display text-xs font-bold text-fuchsia-200">{ATTACK_INFO[a].name}</div>
                      <div className="text-[11px] text-white/65">{ATTACK_INFO[a].desc}</div>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>
          ) : (
            <Panel><div className="text-sm text-white/50">This entry is sealed. {entry.group === 'Endings' ? 'Complete the matching ending to record it.' : entry.group === 'Menu Tyrants' ? (d.id === 't10' ? 'A hidden presence. Earn the Golden Collapse Crown (4★), or find the anomaly in the Tyrant selector.' : 'Challenge this Tyrant to record it.') : 'Clear this world’s boss to record it.'}</div></Panel>
          )}
        </div>
      </div>
    </Backdrop>
  );
}
