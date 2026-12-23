import { useEffect, useRef, useState } from 'react';
import { WORLDS, SKINS, ALL_SHOP, STAR_INFO, FORGE, ENDING_LINES, FORGE_ALL } from '../game/data';
import { LeaderEntry, Profile, importProfileFile, exportProfile } from '../game/save';
import { getSkin, isGlory, gloryTier, GLORY_TIERS } from '../game/cosmetics';
import { Btn, Panel, Stars } from './ui';
import { audio } from '../game/audio';

export const Backdrop = ({ children, tint = 'from-[#07021a] via-[#10052a] to-black' }: { children: React.ReactNode; tint?: string }) => (
  <div className={`scroll-thin absolute inset-0 overflow-y-auto bg-gradient-to-b ${tint}`}>
    <div className="pointer-events-none absolute inset-0 opacity-50" style={{ backgroundImage: 'radial-gradient(circle at 15% 25%, rgba(179,107,255,0.22), transparent 40%), radial-gradient(circle at 85% 75%, rgba(255,95,210,0.14), transparent 40%)' }} />
    <div className="relative z-10 mx-auto flex min-h-full max-w-5xl flex-col gap-4 p-6 pt-14">{children}</div>
  </div>
);

const Title = ({ children, sub }: { children: React.ReactNode; sub?: string }) => (
  <div>
    <div className="font-display text-3xl font-black text-fuchsia-200 drop-shadow-[0_0_16px_rgba(179,107,255,0.7)]">{children}</div>
    {sub && <div className="text-sm text-violet-300/80">{sub}</div>}
  </div>
);

/* ------------------------------------------------------------------ profiles */
export function ProfileScreen({
  profiles, current, onSelect, onCreate, onDelete, onImport, onBack,
}: {
  profiles: Record<string, Profile>; current: string | null; onSelect: (n: string) => void; onCreate: (n: string) => void;
  onDelete: (n: string) => void; onImport: (p: Profile) => void; onBack?: () => void;
}) {
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const names = Object.keys(profiles);
  const create = () => {
    const n = name.trim().slice(0, 20);
    if (!n) { setMsg('Enter a name for your spider.'); return; }
    if (profiles[n]) { setMsg('That profile already exists — select it below.'); return; }
    onCreate(n);
  };
  return (
    <Backdrop>
      <Title sub="Local profiles live in your browser. Export a .json to move them elsewhere.">🕷 Accounts</Title>
      <div className="grid gap-4 md:grid-cols-2">
        <Panel>
          <div className="font-display text-sm text-cyan-200">Create Profile</div>
          <div className="mt-2 flex gap-2">
            <input
              value={name} maxLength={20} placeholder="Spider name…"
              onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && create()}
              className="flex-1 rounded-lg border border-violet-400/40 bg-black/60 px-3 py-2 text-sm outline-none focus:border-fuchsia-300"
            />
            <Btn variant="primary" onClick={create}>Create</Btn>
          </div>
          {msg && <div className="mt-2 text-xs text-rose-300">{msg}</div>}
          <div className="mt-4 font-display text-sm text-cyan-200">Import / Export Save</div>
          <div className="mt-2 flex flex-wrap gap-2">
            <Btn onClick={() => file.current?.click()}>⬆ Import .json</Btn>
            {current && profiles[current] && <Btn onClick={() => exportProfile(profiles[current])}>⬇ Export “{current}”</Btn>}
            <input
              ref={file} type="file" accept="application/json,.json" className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try { const p = await importProfileFile(f); onImport(p); setMsg(`Imported “${p.name}”.`); } catch (err: any) { setMsg('Import failed: ' + (err?.message || 'invalid file')); }
                e.target.value = '';
              }}
            />
          </div>
        </Panel>
        <Panel>
          <div className="font-display text-sm text-cyan-200">Login / Switch Account</div>
          <div className="scroll-thin mt-2 flex max-h-72 flex-col gap-2 overflow-y-auto">
            {names.length === 0 && <div className="text-sm text-white/50">No profiles yet — create one to begin.</div>}
            {names.map((n) => {
              const p = profiles[n];
              return (
                <div key={n} className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 ${n === current ? 'border-fuchsia-300 bg-fuchsia-900/30' : 'border-white/10 bg-white/5'}`}>
                  <div>
                    <div className="font-display text-sm font-bold">{n}{n === current && <span className="ml-2 text-[10px] text-fuchsia-300">ACTIVE</span>}</div>
                    <div className="text-[11px] text-white/60">Worlds {p.progress}/30 · ✧ {Math.floor(p.stardust)} · {p.endings.grey || p.endings.all ? 'Endings ' + (+p.endings.grey + +p.endings.all) + '/2' : 'story in progress'}</div>
                  </div>
                  <div className="flex gap-1.5">
                    <Btn small variant="primary" onClick={() => onSelect(n)}>Login</Btn>
                    <Btn small variant="danger" onClick={() => { if (confirm(`Delete profile “${n}”?`)) onDelete(n); }}>✕</Btn>
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>
      {onBack && <div><Btn onClick={onBack}>◀ Back</Btn></div>}
    </Backdrop>
  );
}

/* ------------------------------------------------------------------ world select */
export function WorldSelect({ profile, onPick, onBack }: { profile: Profile; onPick: (i: number) => void; onBack: () => void }) {
  const info = STAR_INFO[profile.star - 1];
  const card = (w: (typeof WORLDS)[number]) => {
    const i = w.id - 1;
    const open = i <= profile.progress;
    const best = profile.stars['w' + w.id] || 0;
    return (
      <button
        key={w.id} disabled={!open}
        onClick={() => onPick(i)}
        className="group relative cursor-pointer overflow-hidden rounded-xl border p-3 text-left transition-all enabled:hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40"
        style={{ borderColor: w.accent + '88', background: `linear-gradient(135deg, ${w.sky[0]}, ${w.sky[1]})` }}
      >
        <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-60 blur-sm" style={{ background: `radial-gradient(circle at 30% 30%, ${w.accent}, ${w.planet} 50%, transparent 70%)` }} />
        <div className="relative">
          <div className="font-display text-[10px] text-white/60">WORLD {w.id}</div>
          <div className="font-display text-base font-bold" style={{ color: w.accent }}>{open ? w.name : '??? Locked'}</div>
          <div className="text-[11px] text-white/60">{open ? w.sub : `Clear World ${w.id - 1} to unlock`}</div>
          {open && (
            <>
              <div className="mt-2 text-[11px] text-white/80">Boss: <b>{w.boss.name}</b></div>
              <div className="text-[10px] text-amber-200/80">⚙ {w.mechName}</div>
              <div className="text-[10px] text-white/50">7 waves + boss · 3★ lock: {w.lock === 'S' ? 'Singularity only' : 'Multiplicity only'}</div>
              <div className="mt-1">{best ? <Stars n={best} /> : <span className="text-[10px] text-white/40">uncleared</span>}</div>
            </>
          )}
        </div>
      </button>
    );
  };
  return (
    <Backdrop>
      <Title sub={`Difficulty ${info.star}★ ${info.label} — ${info.desc}`}>Choose a World</Title>
      <div className="font-display text-xs uppercase tracking-[0.3em] text-cyan-300/80">Chapter 1 · The Twelve Worlds</div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{WORLDS.filter((w) => w.chapter === 1).map(card)}</div>
      <div className="mt-2 font-display text-xs uppercase tracking-[0.3em] text-fuchsia-300/90">Chapter 2 · Beyond the Multiverse {profile.progress < 12 && <span className="text-white/40">— clear World 12 to begin</span>}</div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{WORLDS.filter((w) => w.chapter === 2).map(card)}</div>
      <div className="mt-2 font-display text-xs uppercase tracking-[0.3em] text-pink-300/90">Chapter 3 · The Origin Rift {profile.progress < 24 && <span className="text-white/40">— clear World 24 to begin</span>}</div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{WORLDS.filter((w) => w.chapter === 3).map(card)}</div>
      <div><Btn onClick={onBack}>◀ Back</Btn></div>
    </Backdrop>
  );
}

/* ------------------------------------------------------------------ collection */
export function Collection({ profile, onUpdate, onBack }: { profile: Profile; onUpdate: (fn: (p: Profile) => Profile) => void; onBack: () => void }) {
  const hasSlash = profile.powers.includes('slash');
  const hasBan = profile.powers.includes('banished');
  const lockMsg: Record<string, string> = { grey: 'Beat “Fight the Grey Hole Spider” to unlock.', everfrost: 'Beat the Spider of Everfrost (Chapter 2 ending).' };
  const owned = profile.forgeOwned || [];
  const forge = profile.forge || {};
  const buyForge = (slot: 'core' | 'node' | 'trail', id: string, cost: number, color: string) => {
    audio.play(profile.stardust >= cost ? 'buy' : 'deny');
    onUpdate((p) => (p.stardust < cost ? p : { ...p, stardust: p.stardust - cost, forgeOwned: [...(p.forgeOwned || []), id], forge: { ...(p.forge || {}), [slot]: color } }));
  };
  const equip = (slot: 'core' | 'node' | 'trail', color?: string) => onUpdate((p) => ({ ...p, forge: { ...(p.forge || {}), [slot]: color } }));
  return (
    <Backdrop>
      <Title sub="Unlocked skins, powers and upgrades — saved to your profile.">Wardrobe & Powers</Title>
      <div className="grid gap-4 md:grid-cols-2">
        <Panel>
          <div className="font-display text-sm text-cyan-200">Skins</div>
          <div className="mt-2 flex flex-col gap-2">
            {Object.entries(SKINS).map(([id, s]) => {
              const own = profile.skins.includes(id);
              return (
                <div key={id} className={`flex items-center justify-between gap-2 rounded-lg border p-3 ${profile.skin === id ? 'border-fuchsia-300 bg-fuchsia-900/30' : 'border-white/10 bg-white/5'}`}>
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full border-2" style={{ background: '#000', borderColor: s.ring, boxShadow: `0 0 14px ${s.glow}` }} />
                    <div>
                      <div className="font-display text-sm font-bold">{s.name}</div>
                      <div className="text-[11px] text-white/60">{own ? s.desc : '🔒 ' + (lockMsg[id] || '') + ' ' + s.desc}</div>
                    </div>
                  </div>
                  <Btn small disabled={!own} variant={profile.skin === id ? 'primary' : 'default'} onClick={() => onUpdate((p) => ({ ...p, skin: id }))}>{profile.skin === id ? 'Equipped' : 'Equip'}</Btn>
                </div>
              );
            })}
            {profile.skins.filter(isGlory).map((id) => {
              const s = getSkin(id); const T = GLORY_TIERS[gloryTier(id)];
              return (
                <div key={id} className={`flex items-center justify-between gap-2 rounded-lg border p-3 ${profile.skin === id ? 'border-fuchsia-300 bg-fuchsia-900/30' : 'border-white/10 bg-white/5'}`} style={{ borderColor: profile.skin === id ? undefined : T.color + '55' }}>
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full border-2" style={{ background: '#000', borderColor: s.ring, boxShadow: `0 0 14px ${s.glow}` }} />
                    <div><div className="font-display text-sm font-bold" style={{ color: T.color }}>{s.name}</div><div className="text-[11px] text-white/60">{s.desc}</div></div>
                  </div>
                  <Btn small variant={profile.skin === id ? 'primary' : 'default'} onClick={() => onUpdate((p) => ({ ...p, skin: id }))}>{profile.skin === id ? 'Equipped' : 'Equip'}</Btn>
                </div>
              );
            })}
            <div className={`flex items-center justify-between gap-2 rounded-lg border p-3 ${profile.binary && profile.binaryOn !== false ? 'border-pink-300 bg-pink-900/20' : 'border-white/10 bg-white/5'}`}>
              <div>
                <div className="font-display text-sm font-bold text-pink-200">✦ Binary Singularity (dual-core)</div>
                <div className="text-[11px] text-white/60">{profile.binary ? 'Her light orbits beside you — a second spider core that fires and crushes in sync (+55% damage).' : '🔒 Reunite with her at the climax of World 30 · The Origin Rift.'}</div>
              </div>
              <Btn small disabled={!profile.binary} onClick={() => onUpdate((p) => ({ ...p, binaryOn: p.binaryOn === false }))}>{profile.binary && profile.binaryOn !== false ? 'On' : 'Off'}</Btn>
            </div>
            <div className={`flex items-center justify-between gap-2 rounded-lg border p-3 ${profile.crown && profile.crownOn ? 'border-amber-300 bg-amber-900/20' : 'border-white/10 bg-white/5'}`}>
              <div>
                <div className="font-display text-sm font-bold text-amber-300">👑 Golden Collapse Crown</div>
                <div className="text-[11px] text-white/60">{profile.crown ? 'Cosmetic crown for any skin.' : '🔒 Clear any World or Tyrant on 4★ Collapse Crown difficulty.'}</div>
              </div>
              <Btn small disabled={!profile.crown} onClick={() => onUpdate((p) => ({ ...p, crownOn: !p.crownOn }))}>{profile.crownOn ? 'On' : 'Off'}</Btn>
            </div>
            <div className={`flex items-center justify-between gap-2 rounded-lg border p-3 ${profile.prismatic && profile.prismaticOn !== false ? 'border-fuchsia-300 bg-gradient-to-r from-red-900/20 via-yellow-900/20 to-cyan-900/20' : 'border-white/10 bg-white/5'}`}>
              <div>
                <div className="font-display text-sm font-bold" style={{ background: 'linear-gradient(90deg,#ff5577,#ffd23f,#5aff7a,#4aa8ff,#d04cff)', WebkitBackgroundClip: 'text', color: 'transparent' }}>🌈 Prismatic Voidweaver Aura</div>
                <div className="text-[11px] text-white/60">{profile.prismatic ? 'A rainbow aura for any skin.' : '🔒 Clear the 24-Boss Multiverse Gauntlet.'}</div>
              </div>
              <Btn small disabled={!profile.prismatic} onClick={() => onUpdate((p) => ({ ...p, prismaticOn: p.prismaticOn === false }))}>{profile.prismatic && profile.prismaticOn !== false ? 'On' : 'Off'}</Btn>
            </div>
            {(profile.titles || []).includes('origin') && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-cyan-300/60 bg-gradient-to-r from-violet-900/30 to-cyan-900/30 p-3">
                <div><div className="font-display text-sm font-bold text-cyan-200">🏅 ORIGIN ARCHITECT</div><div className="text-[11px] text-white/60">Title badge for unmaking Entity 001.</div></div>
                <Btn small onClick={() => onUpdate((p) => ({ ...p, title: p.title === 'origin' ? '' : 'origin' }))}>{profile.title === 'origin' ? 'Shown' : 'Show'}</Btn>
              </div>
            )}
          </div>
        </Panel>
        <Panel>
          <div className="font-display text-sm text-cyan-200">Powers</div>
          <div className={`mt-2 rounded-lg border p-3 ${hasSlash ? 'border-amber-300 bg-amber-900/20' : 'border-white/10 bg-white/5'}`}>
            <div className="font-display text-sm font-bold">{hasSlash ? '⚡' : '🔒'} Spider Slash Maxilla (R)</div>
            <div className="text-[11px] text-white/60">{hasSlash ? 'Freeze reality, snap the mandibles, tear open the rift: every enemy and boss loses 50% of its max HP and is stunned. Charges by dealing damage. Disabled on 4★.' : 'Beat “Fight all 12 bosses at once” after World 12.'}</div>
          </div>
          <div className={`mt-2 rounded-lg border p-3 ${hasBan ? 'border-cyan-300 bg-cyan-900/20' : 'border-white/10 bg-white/5'}`}>
            <div className="font-display text-sm font-bold">{hasBan ? '❄' : '🔒'} The Banished (E)</div>
            <div className="text-[11px] text-white/60">{hasBan ? 'Entomb a targeted enemy (and its neighbours) in absolute crystalline stasis — permanently. Bosses resist after 5 seconds. E no longer turns the camera; use Q / Z or ← →.' : 'Beat The Releaser (1% Power) — Chapter 2 ending.'}</div>
          </div>
          <div className="mt-2 rounded-lg border border-white/10 bg-white/5 p-3">
            <div className="font-display text-sm font-bold">🕸 Web-Tether (F / Right-Click)</div>
            <div className="text-[11px] text-white/60">Always available. Anchor to bosses, hazards or grid pylons; orbit and slingshot. Upgrade it in the shops.</div>
          </div>
          <div className="mt-4 font-display text-sm text-cyan-200">Shop upgrades</div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {ALL_SHOP.map((s) => (
              <div key={s.id} className="rounded border border-white/10 bg-white/5 px-2 py-1.5 text-[11px]">
                <div className="font-bold text-violet-100">{s.icon} {s.name}</div>
                <div className="text-amber-300">Lv {profile.upgrades[s.id] || 0}/{s.max}</div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
      <Panel>
        <div className="flex items-center justify-between"><div className="font-display text-sm text-fuchsia-200">⚒ Custom Colorway & Trail Forge</div><div className="font-display text-amber-300">✧ {Math.floor(profile.stardust)}</div></div>
        <div className="text-[11px] text-white/50">Spend Stardust to forge permanent colours. Buy once, swap freely. Works in solo runs and co-op parties.</div>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          {(['core', 'node', 'trail'] as const).map((slot) => (
            <div key={slot}>
              <div className="font-display text-xs text-cyan-200">{FORGE[slot].label}</div>
              <div className="text-[10px] text-white/45">{FORGE[slot].desc}</div>
              <div className="mt-2 flex flex-wrap gap-2">
                <button title="Default" onClick={() => equip(slot, undefined)} className={`h-9 w-9 cursor-pointer rounded-full border-2 text-[9px] ${!forge[slot] ? 'border-white' : 'border-white/20'} bg-black text-white/60`}>DEF</button>
                {FORGE[slot].opts.map((o) => {
                  const have = owned.includes(o.id); const on = forge[slot] === o.color;
                  return (
                    <button key={o.id} title={`${o.name}${have ? '' : ` — ✧ ${o.cost}`}`} onClick={() => (have ? equip(slot, o.color) : buyForge(slot, o.id, o.cost, o.color))}
                      className={`relative h-9 w-9 cursor-pointer rounded-full border-2 transition-transform hover:scale-110 ${on ? 'border-white shadow-[0_0_12px_#fff]' : 'border-white/20'} ${!have && profile.stardust < o.cost ? 'opacity-40' : ''}`}
                      style={{ background: o.color === 'rainbow' ? 'conic-gradient(#ff4d4d,#ffe14a,#5aff7a,#4aa8ff,#d04cff,#ff4d4d)' : o.color }}>
                      {!have && <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap text-[8px] text-amber-300">{o.cost}</span>}
                    </button>
                  );
                })}
              </div>
              <div className="mt-4 text-[10px] text-white/40">{forge[slot] ? `Equipped: ${FORGE_ALL.find((o) => o.color === forge[slot] && o.id.startsWith(slot))?.name ?? 'custom'}` : 'Default'}</div>
            </div>
          ))}
        </div>
      </Panel>
      <div><Btn onClick={onBack}>◀ Back</Btn></div>
    </Backdrop>
  );
}

/* ------------------------------------------------------------------ leaderboard */
export function Leaderboard({ entries, me, onBack }: { entries: LeaderEntry[]; me: string; onBack: () => void }) {
  return (
    <Backdrop>
      <Title sub="Abyssal Loop — local top scores on this device.">∞ Leaderboard</Title>
      <Panel>
        {entries.length === 0 ? (
          <div className="py-8 text-center text-white/50">No runs yet. Descend into the Abyssal Loop to claim a place.</div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="font-display text-[11px] text-cyan-200"><tr><th className="p-2">#</th><th>Spider</th><th>Wave</th><th>Score</th><th>Chaos</th><th>Date</th></tr></thead>
            <tbody>
              {entries.slice(0, 15).map((e, i) => (
                <tr key={i} className={`border-t border-white/5 ${e.name === me ? 'bg-fuchsia-900/20' : ''}`}>
                  <td className="p-2 font-display text-amber-300">{i + 1}</td><td className="font-bold">{e.name}</td><td>{e.wave}</td><td>{e.score}</td><td>{e.chaos ? '⚡' : ''}</td>
                  <td className="text-xs text-white/50">{new Date(e.date).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
      <div><Btn onClick={onBack}>◀ Back</Btn></div>
    </Backdrop>
  );
}

/* ------------------------------------------------------------------ ending choice */
export function EndingChoice({ profile, onPick, onChapter2, onBack }: { profile: Profile; onPick: (k: 'grey' | 'all') => void; onChapter2: () => void; onBack: () => void }) {
  const info = STAR_INFO[profile.star - 1];
  return (
    <Backdrop tint="from-black via-[#12041f] to-black">
      <Title sub={`All twelve worlds are silent. Two fates remain. (Fought on ${info.star}★ ${info.label})`}>The Final Choice</Title>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col rounded-2xl border border-slate-300/40 bg-gradient-to-b from-slate-700/30 to-black/60 p-5">
          <div className="text-5xl">🕸</div>
          <div className="mt-2 font-display text-xl font-black text-slate-100">Fight the Grey Hole Spider</div>
          <div className="mt-2 flex-1 text-sm text-slate-200/80">A being that is neither black hole nor white. Defeat it to unlock the <b>Grey Hole skin</b>: a passive Stardust-magnet aura and <b>20% faster cooldowns</b> while equipped.</div>
          <div className="mt-2 text-xs text-slate-300/60">{profile.endings.grey ? '✔ Already completed' : 'Not yet completed'}</div>
          <Btn className="mt-3" variant="primary" onClick={() => onPick('grey')}>Face the Grey Hole</Btn>
        </div>
        <div className="flex flex-col rounded-2xl border border-rose-300/40 bg-gradient-to-b from-rose-900/30 to-black/60 p-5">
          <div className="text-5xl">☠</div>
          <div className="mt-2 font-display text-xl font-black text-rose-100">Fight All 12 Bosses at Once</div>
          <div className="mt-2 flex-1 text-sm text-rose-100/80">Every world's guardian, one arena. Survive to unlock <b>Spider Slash Maxilla (R)</b>: freeze the screen in negative colours, snap cosmic mandibles across the viewport, tear a chromatic rift and rip away 50% of every enemy's and boss's health.</div>
          <div className="mt-2 text-xs text-rose-200/60">{profile.endings.all ? '✔ Already completed' : 'Not yet completed'}</div>
          <Btn className="mt-3" variant="danger" onClick={() => onPick('all')}>Unleash the Twelve</Btn>
        </div>
      </div>
      <div className="rounded-2xl border border-fuchsia-300/40 bg-gradient-to-r from-fuchsia-900/30 to-black/60 p-5">
        <div className="font-display text-lg font-black text-fuchsia-200">✦ Chapter 2 — Beyond the Multiverse</div>
        <div className="mt-1 text-sm text-fuchsia-100/80">The Edge of Everything is only the first wall. Twelve more collapsing realities lie beyond, and her signal is stronger there.</div>
        <Btn className="mt-3" variant="gold" onClick={onChapter2}>Continue to World 13 ▶</Btn>
      </div>
      <div><Btn onClick={onBack}>◀ Return to Menu</Btn></div>
    </Backdrop>
  );
}

export function EndingChoice2({ profile, onPick, onChapter3, onBack }: { profile: Profile; onPick: (k: 'frost' | 'release') => void; onChapter3: () => void; onBack: () => void }) {
  const info = STAR_INFO[profile.star - 1];
  return (
    <Backdrop tint="from-black via-[#06121f] to-black">
      <Title sub={`All twenty-four worlds are silent. The Edge of Everything awaits. (Fought on ${info.star}★ ${info.label})`}>Beyond the Multiverse — The Final Choice</Title>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col rounded-2xl border border-cyan-300/40 bg-gradient-to-b from-cyan-800/30 to-black/60 p-5">
          <div className="text-5xl">❄🕷</div>
          <div className="mt-2 font-display text-xl font-black text-cyan-100">Fight the Spider of Everfrost</div>
          <div className="mt-2 flex-1 text-sm text-cyan-100/80">Defeat the queen of absolute zero to unlock the <b>Everfrost skin</b>: a chilling frost trail that <b>slows nearby enemies</b>.</div>
          <div className="mt-2 text-xs text-cyan-200/60">{profile.endings.frost ? '✔ Already completed' : 'Not yet completed'}</div>
          <Btn className="mt-3" variant="primary" onClick={() => onPick('frost')}>Face the Everfrost</Btn>
        </div>
        <div className="flex flex-col rounded-2xl border border-amber-300/40 bg-gradient-to-b from-amber-800/30 to-black/60 p-5">
          <div className="text-5xl">☀</div>
          <div className="mt-2 font-display text-xl font-black text-amber-100">Fight The Releaser (1% Power)</div>
          <div className="mt-2 flex-1 text-sm text-amber-100/80">The super-boss at the Edge, holding back 99%. Defeat it to unlock <b>The Banished (E)</b>: permanently entomb targeted enemies in <b>absolute crystalline stasis</b>.</div>
          <div className="mt-2 text-xs text-amber-200/60">{profile.endings.release ? '✔ Already completed' : 'Not yet completed'}</div>
          <Btn className="mt-3" variant="gold" onClick={() => onPick('release')}>Release the Seal</Btn>
        </div>
      </div>
      <div className="rounded-2xl border border-pink-300/40 bg-gradient-to-r from-pink-900/30 to-black/60 p-5">
        <div className="font-display text-lg font-black text-pink-200">✦ Chapter 3 — The Origin Rift</div>
        <div className="mt-1 text-sm text-pink-100/80">Beyond the Cradle, the Disruption left a wound in the sky. Six rift worlds ring it — each holding a last fragment of her essence. {profile.progress >= 30 ? '✔ Cleared' : ''}</div>
        <Btn className="mt-3" variant="gold" onClick={onChapter3}>Continue to World 25 ▶</Btn>
      </div>
      <div className="text-center text-xs italic text-violet-300/70">{ENDING_LINES.frost} / {ENDING_LINES.release}</div>
      <div><Btn onClick={onBack}>◀ Return to Menu</Btn></div>
    </Backdrop>
  );
}

/* ------------------------------------------------------------------ result */
export function ResultScreen({
  title, color = '#ff5577', lines, buttons,
}: { title: string; color?: string; lines: string[]; buttons: { label: string; onClick: () => void; variant?: 'primary' | 'gold' | 'danger' | 'default' }[] }) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/85 backdrop-blur">
      <div className="fade-up flex max-w-lg flex-col items-center gap-3 rounded-2xl border bg-black/80 p-8 text-center" style={{ borderColor: color + '88', boxShadow: `0 0 40px ${color}44` }}>
        <div className="font-display text-4xl font-black" style={{ color, textShadow: `0 0 20px ${color}` }}>{title}</div>
        <div className="text-sm text-violet-100/80">{lines.map((l, i) => <div key={i}>{l}</div>)}</div>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {buttons.map((b) => <Btn key={b.label} variant={b.variant ?? 'default'} onClick={b.onClick}>{b.label}</Btn>)}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ tutorial prompt */
export function TutorialPrompt({ onStart, onSkip }: { onStart: () => void; onSkip: () => void }) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/80 backdrop-blur">
      <div className="fade-up flex max-w-md flex-col items-center gap-3 rounded-2xl border border-cyan-300/50 bg-black/80 p-8 text-center">
        <div className="font-display text-2xl font-black text-cyan-200">New Voidweaver?</div>
        <div className="text-sm text-violet-100/80">A quick training void teaches movement, stances, the Web-Tether slingshot and the Spider Shop.</div>
        <Btn variant="primary" onClick={onStart}>Start Tutorial</Btn>
        <Btn variant="gold" className="!px-8 !py-4 !text-base" onClick={onSkip}>⏭ SKIP TUTORIAL</Btn>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ recap cutscene */
export interface RecapData {
  ending: 'grey' | 'all' | 'frost' | 'release';
  name: string;
  worlds: number;
  kills: number;
  bosses: number;
  det: number;
  dust: number;
  minutes: number;
}

export function Recap({ data, onDone }: { data: RecapData; onDone: () => void }) {
  const cards = [
    { big: `${data.worlds}`, small: 'WORLDS CONQUERED', icon: '🌌', color: '#b36bff' },
    { big: `${data.kills}`, small: 'ENEMIES UNWOVEN', icon: '🕷', color: '#ff5fd2' },
    { big: `${data.det}`, small: 'WEB SLINGSHOTS', icon: '🕸', color: '#ffd23f' },
    { big: `${data.bosses}`, small: 'BOSSES FELLED', icon: '☠', color: '#ff5577' },
    { big: `${Math.round(data.dust)}`, small: 'STARDUST HARVESTED', icon: '✧', color: '#ffe27a' },
    data.ending === 'grey'
      ? { big: 'GREY HOLE', small: 'SKIN UNLOCKED · STARDUST MAGNET · −20% COOLDOWNS', icon: '🕸', color: '#d4d6dd' }
      : data.ending === 'frost'
        ? { big: 'EVERFROST', small: 'SKIN UNLOCKED · FROST TRAIL SLOWS NEARBY ENEMIES', icon: '❄', color: '#aef0ff' }
        : data.ending === 'release'
          ? { big: 'THE BANISHED', small: 'POWER UNLOCKED · PRESS E · PERMANENT CRYSTALLINE STASIS', icon: '☀', color: '#fff4c8' }
          : { big: 'SPIDER SLASH', small: 'MAXILLA UNLOCKED · PRESS R · 50% HP DAMAGE', icon: '⚡', color: '#ffffff' },
    { big: 'VOIDWEAVER', small: `THE LEGEND OF ${data.name.toUpperCase()}`, icon: '✦', color: '#b36bff' },
  ];
  const [i, setI] = useState(0);
  useEffect(() => {
    audio.play('win');
    const id = setTimeout(() => (i + 1 >= cards.length ? onDone() : setI(i + 1)), i === cards.length - 1 ? 4200 : 3200);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);
  const c = cards[i];
  return (
    <div className="absolute inset-0 z-50 overflow-hidden bg-black">
      <div key={'bg' + i} className="zoom-bg absolute inset-0" style={{ background: `radial-gradient(circle at 50% 50%, ${c.color}44, transparent 55%), radial-gradient(circle at 50% 50%, #1a0a3a, #000 70%)` }}>
        {Array.from({ length: 60 }).map((_, k) => (
          <div key={k} className="absolute rounded-full bg-white" style={{ left: `${(k * 37) % 100}%`, top: `${(k * 53) % 100}%`, width: 1 + (k % 3), height: 1 + (k % 3), opacity: 0.3 + (k % 5) * 0.12 }} />
        ))}
      </div>
      {/* viewfinder brackets */}
      <div className="pointer-events-none absolute inset-6 border border-white/10">
        {['left-0 top-0 border-l-2 border-t-2', 'right-0 top-0 border-r-2 border-t-2', 'left-0 bottom-0 border-l-2 border-b-2', 'right-0 bottom-0 border-r-2 border-b-2'].map((cl) => (
          <div key={cl} className={`absolute h-10 w-10 ${cl}`} style={{ borderColor: c.color }} />
        ))}
        <div className="absolute left-3 top-3 font-display text-[11px] tracking-[0.4em]" style={{ color: c.color }}>● HIGHLIGHT {i + 1}/{cards.length}</div>
      </div>
      <div className="absolute inset-0 flex items-center justify-center">
        <div key={'c' + i} className="zoom-highlight text-center">
          <div className="text-6xl md:text-8xl">{c.icon}</div>
          <div className="font-display text-5xl font-black md:text-8xl" style={{ color: c.color, textShadow: `0 0 40px ${c.color}` }}>{c.big}</div>
          <div className="mt-2 font-display text-sm text-white/80 md:text-xl">{c.small}</div>
        </div>
      </div>
      <div className="absolute bottom-6 right-6"><Btn variant="ghost" small onClick={onDone}>Skip recap ▶▶</Btn></div>
    </div>
  );
}
