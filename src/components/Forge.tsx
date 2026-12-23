import { useEffect, useMemo, useRef, useState } from 'react';
import { ARCHIVE, ATTACK_INFO, AttackType, WORLDS } from '../game/data';
import { drawBoss } from '../game/bossmodels';
import { ATTACK_IDS, CustomBoss, FORGE_TIERS, customDef, decodeBoss, encodeBoss } from '../game/forgeworlds';
import { Profile } from '../game/save';
import { audio } from '../game/audio';
import { Backdrop } from './Screens';
import { Btn, Panel } from './ui';

const discovered = (p: Profile, key: string, id: string) => (p.stars[key] || 0) > 0 || (id === 't10' && !!p.titles?.includes('origin'));

function Preview({ boss, silhouette }: { boss: CustomBoss; silhouette: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const st = useRef({ boss, silhouette }); st.current = { boss, silhouette };
  useEffect(() => {
    const c = ref.current!; const ctx = c.getContext('2d')!; let raf = 0; const t0 = performance.now();
    const loop = () => {
      const r = c.getBoundingClientRect(); const dpr = Math.min(devicePixelRatio || 1, 1.5);
      if (c.width !== Math.floor(r.width * dpr)) { c.width = Math.floor(r.width * dpr); c.height = Math.floor(r.height * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const W = r.width, H = r.height, t = (performance.now() - t0) / 1000; const { boss: b, silhouette: sil } = st.current; const def = customDef(b);
      const g = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, Math.max(W, H) * 0.7); g.addColorStop(0, def.color2 === '#000000' ? '#16161f' : def.color2); g.addColorStop(1, '#02000a'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const R = Math.min(W, H) * 0.19;
      ctx.save();
      if (sil) { ctx.filter = 'brightness(0)'; ctx.shadowColor = def.color; ctx.shadowBlur = 18; }
      drawBoss(ctx, def, W / 2, H * 0.52 + Math.sin(t) * 5, R, t, { atk: 0.5 + 0.5 * Math.sin(t * 1.3), unf: 1 });
      ctx.restore();
      if (sil) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('SILHOUETTE · defeat the original boss to reveal its true form (it still fights fully!)', W / 2, H - 10); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="h-64 w-full rounded-xl border border-white/10" />;
}

const DEFAULT: CustomBoss = { name: 'The Unwritten', sil: 'b1', atk: ['devour', 'gravwells', 'meteors'], world: 16, tier: 2 };

export default function Forge({ profile, onUpdate, onBattle, onBack }: { profile: Profile; onUpdate: (fn: (p: Profile) => Profile) => void; onBattle: (c: CustomBoss) => void; onBack: () => void }) {
  const [boss, setBoss] = useState<CustomBoss>(DEFAULT);
  const [code, setCode] = useState('');
  const [loadTxt, setLoadTxt] = useState('');
  const [msg, setMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const entry = ARCHIVE.find((a) => a.def.id === boss.sil) || ARCHIVE[0];
  const sil = !discovered(profile, entry.def.key, entry.def.id);
  const shareCode = useMemo(() => encodeBoss(boss), [boss]);
  useEffect(() => { setCode(''); setCopied(false); }, [boss]);
  const set = (patch: Partial<CustomBoss>) => setBoss((b) => ({ ...b, ...patch }));
  const setAtk = (i: number, a: AttackType) => setBoss((b) => { const atk = [...b.atk] as CustomBoss['atk']; atk[i] = a; return { ...b, atk }; });
  const groups = Array.from(new Set(ARCHIVE.map((a) => a.group)));
  const copy = async () => { try { await navigator.clipboard.writeText(shareCode); } catch { const i = document.createElement('textarea'); i.value = shareCode; document.body.appendChild(i); i.select(); document.execCommand('copy'); i.remove(); } setCopied(true); setTimeout(() => setCopied(false), 1600); };
  const load = (txt: string) => { const d = decodeBoss(txt); if (!d) { setMsg('✖ That Boss Share Code is not valid.'); audio.play('deny'); return; } setBoss(d); setMsg(`✔ Loaded “${d.name}”.`); audio.play('buy'); };
  const vault = profile.forgeBosses || [];
  return (
    <Backdrop tint="from-[#14040a] via-[#240a10] to-black">
      <div>
        <div className="font-display text-3xl font-black text-orange-200 drop-shadow-[0_0_16px_rgba(255,154,60,0.7)]">⚒ THE FORGE OF WORLDS</div>
        <div className="text-sm text-orange-200/70">Forge a custom boss: pick a silhouette from the Astral Archive, mix 3 signature attacks, choose a world hazard — then share the code and let friends battle your creation.</div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col gap-3">
          <Preview boss={boss} silhouette={sil} />
          <Panel>
            <div className="font-display text-xs text-orange-200">1 · Name & power</div>
            <div className="mt-2 flex flex-wrap gap-2">
              <input value={boss.name} maxLength={24} onChange={(e) => set({ name: e.target.value })} className="min-w-[10rem] flex-1 rounded-lg border border-orange-300/40 bg-black/60 px-3 py-2 font-display outline-none focus:border-orange-200" placeholder="Boss name" />
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {FORGE_TIERS.map((t) => <Btn key={t.tier} small variant={boss.tier === t.tier ? 'gold' : 'default'} onClick={() => set({ tier: t.tier })}>{t.label}</Btn>)}
            </div>
            <div className="mt-1 text-[11px] text-white/50">{FORGE_TIERS[boss.tier - 1].desc} · health ×{FORGE_TIERS[boss.tier - 1].hp}</div>
            <label className="mt-2 flex items-center gap-3 text-[11px] text-white/70">Recolour
              <input type="range" min={0} max={359} value={boss.hue ?? 0} onChange={(e) => set({ hue: +e.target.value })} className="flex-1" />
              <button className="cursor-pointer rounded border border-white/20 px-2 py-0.5" onClick={() => set({ hue: undefined })}>original</button>
            </label>
          </Panel>
          <Panel>
            <div className="font-display text-xs text-orange-200">2 · Three signature attacks</div>
            <div className="mt-2 grid gap-2">
              {boss.atk.map((a, i) => (
                <div key={i} className="rounded-lg border border-white/10 bg-white/5 p-2">
                  <select value={a} onChange={(e) => setAtk(i, e.target.value as AttackType)} className="w-full cursor-pointer rounded border border-orange-300/30 bg-black/70 px-2 py-1 text-sm">
                    {ATTACK_IDS.map((id) => <option key={id} value={id}>{ATTACK_INFO[id].name}</option>)}
                  </select>
                  <div className="mt-1 text-[11px] text-white/55">{ATTACK_INFO[a].desc}</div>
                </div>
              ))}
            </div>
          </Panel>
          <Panel>
            <div className="font-display text-xs text-orange-200">3 · World hazard</div>
            <div className="mt-2 grid max-h-48 grid-cols-1 gap-1 overflow-y-auto sm:grid-cols-2">
              {WORLDS.map((w, i) => (
                <button key={w.id} onClick={() => set({ world: i })} className={`cursor-pointer rounded border px-2 py-1 text-left text-[11px] ${boss.world === i ? 'border-orange-300 bg-orange-900/40' : 'border-white/10 bg-white/5'}`}>
                  <b style={{ color: w.accent }}>{w.id}. {w.name}</b><div className="text-white/50">⚙ {w.mechName}</div>
                </button>
              ))}
            </div>
          </Panel>
        </div>
        <div className="flex flex-col gap-3">
          <Panel>
            <div className="font-display text-xs text-orange-200">Silhouette · Astral Archive</div>
            <div className="scroll-thin mt-2 max-h-[22rem] overflow-y-auto pr-1">
              {groups.map((g) => (
                <div key={g} className="mb-2">
                  <div className="text-[10px] uppercase tracking-[0.25em] text-white/40">{g}</div>
                  <div className="mt-1 grid grid-cols-2 gap-1">
                    {ARCHIVE.filter((a) => a.group === g).map((a) => {
                      const open = discovered(profile, a.def.key, a.def.id);
                      return <button key={a.def.id} onClick={() => set({ sil: a.def.id })} className={`cursor-pointer truncate rounded border px-2 py-1 text-left text-[11px] ${boss.sil === a.def.id ? 'border-orange-300 bg-orange-900/40' : 'border-white/10 bg-white/5'}`}>{open ? a.def.name : '▮ ??? (silhouette)'}</button>;
                    })}
                  </div>
                </div>
              ))}
            </div>
          </Panel>
          <Panel>
            <div className="font-display text-xs text-orange-200">Boss Share Code</div>
            {code ? (
              <>
                <textarea readOnly value={code} onFocus={(e) => e.currentTarget.select()} className="mt-2 h-20 w-full resize-none rounded-lg border border-orange-300/40 bg-black/70 p-2 font-mono text-xs text-amber-200 outline-none" />
                <div className="mt-2 flex flex-wrap gap-2">
                  <Btn small variant={copied ? 'gold' : 'primary'} onClick={copy}>{copied ? '✔ Copied' : '⧉ Copy code'}</Btn>
                  <Btn small onClick={() => { onUpdate((p) => ({ ...p, forgeBosses: [{ name: boss.name, code: shareCode }, ...(p.forgeBosses || []).filter((v) => v.code !== shareCode)].slice(0, 12) })); setMsg('✔ Saved to your vault.'); }}>💾 Save to vault</Btn>
                </div>
              </>
            ) : <Btn className="mt-2 w-full" variant="gold" onClick={() => { setCode(shareCode); audio.play('buy'); }}>⚙ Generate Boss Share Code</Btn>}
            <div className="mt-3 font-display text-xs text-orange-200">Load a friend’s code</div>
            <div className="mt-2 flex gap-2">
              <input value={loadTxt} onChange={(e) => setLoadTxt(e.target.value)} placeholder="VWB1-…" className="min-w-0 flex-1 rounded-lg border border-orange-300/40 bg-black/60 px-3 py-2 font-mono text-xs outline-none focus:border-orange-200" />
              <Btn small onClick={() => load(loadTxt)}>Load</Btn>
            </div>
            {msg && <div className="mt-2 text-[11px] text-amber-200">{msg}</div>}
          </Panel>
          {vault.length > 0 && (
            <Panel>
              <div className="font-display text-xs text-orange-200">💾 Vault</div>
              <div className="mt-2 flex flex-col gap-1">
                {vault.map((v) => (
                  <div key={v.code} className="flex items-center gap-2 rounded border border-white/10 bg-white/5 px-2 py-1 text-[11px]">
                    <span className="flex-1 truncate font-bold">{v.name}</span>
                    <Btn small onClick={() => load(v.code)}>Load</Btn>
                    <Btn small variant="ghost" onClick={() => onUpdate((p) => ({ ...p, forgeBosses: (p.forgeBosses || []).filter((x) => x.code !== v.code) }))}>✕</Btn>
                  </div>
                ))}
              </div>
            </Panel>
          )}
          <Btn variant="danger" className="!py-4" onClick={() => onBattle(boss)}>☠ BATTLE “{boss.name || 'Nameless'}” · {profile.star}★</Btn>
          <div className="text-[11px] text-white/45">Custom fights earn a small Stardust bounty and never change story progress. Hosts can also run a code in a Party lobby (Co-op → Custom Boss).</div>
        </div>
      </div>
      <div><Btn onClick={onBack}>◀ Back</Btn></div>
    </Backdrop>
  );
}
