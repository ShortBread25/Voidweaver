import { useEffect, useState } from 'react';
import { TYRANTS, ENTITY, WORLDS } from '../game/data';
import { getSkin } from '../game/cosmetics';
import { CustomBoss, decodeBoss } from '../game/forgeworlds';
import { Mode } from '../game/engine';
import { MAX_PARTY, party } from '../game/net';
import { Profile } from '../game/save';
import { Backdrop } from './Screens';
import { Btn, Panel } from './ui';

export default function PartyScreen({ profile, intent, onBack, onStart }: { profile: Profile; intent?: 'host' | 'join' | null; onBack: () => void; onStart: (m: Mode, world: number, tyrant: number, extra?: { pvp?: { teams: Record<string, number>; order: string[]; hazard: number }; custom?: CustomBoss }) => void }) {
  const [, force] = useState(0);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [mode, setMode] = useState<'ch1' | 'ch2' | 'ch3' | 'rush12' | 'rush24' | 'tyrant' | 'endless' | 'custom'>('ch1');
  const [pvp, setPvp] = useState(false);
  const [teams, setTeams] = useState<Record<string, number>>({});
  const [hazard, setHazard] = useState(16);
  const [bossCode, setBossCode] = useState('');
  const [world, setWorld] = useState(0);
  const [tyrant, setTyrant] = useState(0);
  useEffect(() => party.subscribe(() => force((n) => n + 1)), []);
  useEffect(() => { if (intent === 'host' && party.role === 'none') host(); /* eslint-disable-next-line */ }, []);
  const me = { id: 'me', name: profile.name, skin: profile.skin, crown: profile.crown && profile.crownOn, forge: profile.forge, prismatic: !!profile.prismatic && profile.prismaticOn !== false };
  const host = async () => { setBusy(true); try { await party.host(me); } catch { /* shown via party.error */ } setBusy(false); };
  const join = async () => { setBusy(true); try { await party.join(code, me); } catch { /* shown */ } setBusy(false); };
  const copy = async () => { try { await navigator.clipboard.writeText(party.display); } catch { const i = document.createElement('input'); i.value = party.display; document.body.appendChild(i); i.select(); document.execCommand('copy'); i.remove(); } setCopied(true); setTimeout(() => setCopied(false), 1600); };
  const isHost = party.role === 'host', isClient = party.role === 'client';
  const ch1Max = Math.min(profile.progress, 11), ch2Min = 12, ch2Max = Math.min(profile.progress, 23), ch3Min = 24, ch3Max = Math.min(profile.progress, 29);
  const teamOf = (id: string, idx: number) => teams[id] ?? idx % 2;
  const modes: { id: typeof mode; label: string; ok: boolean; why: string }[] = [
    { id: 'ch1', label: 'Chapter 1', ok: true, why: '' },
    { id: 'ch2', label: 'Chapter 2', ok: profile.progress >= 12, why: 'Clear World 12' },
    { id: 'ch3', label: 'Chapter 3', ok: profile.progress >= 24, why: 'Clear World 24' },
    { id: 'rush12', label: 'Boss Rush · 12', ok: profile.progress >= 12, why: 'Clear World 12' },
    { id: 'rush24', label: 'Boss Rush · 24', ok: profile.progress >= 24, why: 'Clear World 24' },
    { id: 'tyrant', label: 'Tyrants', ok: profile.endings.grey || profile.endings.all, why: 'Complete an ending' },
    { id: 'endless', label: 'Endless', ok: true, why: '' },
    { id: 'custom', label: 'Custom Boss', ok: true, why: '' },
  ];
  const dueling = party.members.map((m, i) => ({ id: m.id, team: teamOf(m.id, i) }));
  const nA = dueling.filter((d) => d.team === 0).length, nB = dueling.length - nA;
  const pvpOk = nA > 0 && nB > 0;
  const parsedBoss = mode === 'custom' ? decodeBoss(bossCode) : null;
  const launch = () => {
    if (pvp) { onStart('pvp', hazard, 0, { pvp: { teams: Object.fromEntries(dueling.map((d) => [d.id, d.team])), order: dueling.map((d) => d.id), hazard } }); return; }
    if (mode === 'custom') { if (parsedBoss) onStart('custom', parsedBoss.world, 0, { custom: parsedBoss }); return; }
    if (mode === 'ch3') onStart('story', Math.max(ch3Min, Math.min(world, ch3Max)), 0);
    else if (mode === 'ch1') onStart('story', Math.min(world, ch1Max), 0);
    else if (mode === 'ch2') onStart('story', Math.max(ch2Min, Math.min(world, ch2Max)), 0);
    else if (mode === 'rush12') onStart('rush12', 0, 0);
    else if (mode === 'rush24') onStart('rush24', 0, 0);
    else if (mode === 'tyrant') onStart('tyrant', 0, tyrant);
    else onStart('endless', 0, 0);
  };
  const tList = [...TYRANTS, ...(profile.crown || profile.anomaly ? [ENTITY] : [])];
  return (
    <Backdrop tint="from-[#03061a] via-[#0a0a2a] to-black">
      <div>
        <div className="font-display text-3xl font-black text-cyan-200 drop-shadow-[0_0_16px_rgba(127,233,255,0.7)]">⚔ Co-op Party</div>
        <div className="text-sm text-violet-300/80">Peer-to-peer over WebRTC (PeerJS) — no paid server. Up to {MAX_PARTY} Voidweavers. Cutscenes are skipped in party runs so everyone stays in sync.</div>
      </div>
      {party.role === 'none' ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Panel>
            <div className="font-display text-sm text-cyan-200">Host a Party</div>
            <div className="mt-1 text-xs text-white/60">Generates a short room code. Share it with up to 3 friends.</div>
            <Btn variant="gold" className="mt-3 w-full !py-4" disabled={busy} onClick={host}>{busy ? 'Opening room…' : '★ HOST PARTY'}</Btn>
          </Panel>
          <Panel>
            <div className="font-display text-sm text-cyan-200">Join a Party</div>
            <div className="mt-2 flex gap-2">
              <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => e.key === 'Enter' && join()} maxLength={10} placeholder="VOID-7X9K2" className="flex-1 rounded-lg border border-violet-400/40 bg-black/60 px-3 py-2 font-display text-lg tracking-widest outline-none focus:border-cyan-300" />
            </div>
            <Btn variant="primary" className="mt-3 w-full !py-4" disabled={busy || code.replace(/^VOID-?/, '').length < 5} onClick={join}>{busy ? 'Connecting…' : '⇄ JOIN PARTY'}</Btn>
          </Panel>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-[1fr_1.2fr]">
          <Panel>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-[0.3em] text-cyan-300/80">Room code</div>
                <div className="font-display text-4xl font-black tracking-widest text-amber-300 drop-shadow-[0_0_14px_rgba(255,210,63,0.6)]">{party.display}</div>
              </div>
              <Btn variant={copied ? 'gold' : 'primary'} onClick={copy}>{copied ? '✔ Copied' : '⧉ Copy'}</Btn>
            </div>
            <div className="mt-1 text-xs text-white/60">{party.status}</div>
            <div className="mt-3 font-display text-xs text-cyan-200">Party ({party.members.length}/{MAX_PARTY})</div>
            <div className="mt-2 flex flex-col gap-2">
              {party.members.map((m, mi) => (
                <div key={m.id} className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                  <div className="h-8 w-8 rounded-full border-2" style={{ borderColor: getSkin(m.skin).ring, background: '#000', boxShadow: `0 0 10px ${getSkin(m.skin).glow}` }} />
                  <div className="flex-1"><div className="font-display text-sm font-bold">{m.name} {m.host && <span className="text-[10px] text-amber-300">HOST</span>}{m.crown && ' 👑'}</div><div className="text-[10px] text-white/50">{getSkin(m.skin).name}{m.prismatic ? ' · Prismatic' : ''}</div></div>
                  {pvp && <button disabled={!isHost} onClick={() => setTeams((t) => ({ ...t, [m.id]: teamOf(m.id, mi) === 0 ? 1 : 0 }))} className={`cursor-pointer rounded-full border px-3 py-1 font-display text-[10px] font-black ${teamOf(m.id, mi) === 0 ? 'border-cyan-300 bg-cyan-900/50 text-cyan-100' : 'border-rose-300 bg-rose-900/50 text-rose-100'}`}>TEAM {teamOf(m.id, mi) === 0 ? 'A' : 'B'}</button>}
                </div>
              ))}
              {Array.from({ length: MAX_PARTY - party.members.length }).map((_, i) => <div key={i} className="rounded-lg border border-dashed border-white/10 px-3 py-3 text-xs text-white/30">Waiting for a Voidweaver…</div>)}
            </div>
            <Btn variant="danger" className="mt-3" small onClick={() => { party.leave(); }}>Leave party</Btn>
          </Panel>
          <Panel>
            {isHost ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="font-display text-sm text-cyan-200">{pvp ? 'Singularity Duel (host)' : 'Choose the run (host)'}</div>
                  <button onClick={() => setPvp((v) => !v)} className={`cursor-pointer rounded-full border px-3 py-1.5 font-display text-xs font-black transition-all ${pvp ? 'border-rose-300 bg-rose-700/60 text-white shadow-[0_0_16px_#ff5577]' : 'border-white/25 bg-white/5 text-white/70 hover:bg-white/10'}`}>⚔ PVP DUEL: {pvp ? 'ON' : 'OFF'}</button>
                </div>
                {pvp && (
                  <div className="mt-3">
                    <div className="text-[11px] text-white/60">Friends fight each other across the curved arena. Assign teams in the party list ({nA}v{nB}) — 1v1 with two players, 2v2 with four. Loadouts are equalised, first team standing wins.</div>
                    <div className="mt-2 text-[11px] font-display text-rose-200">World hazard</div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      <Btn small variant={hazard === 16 ? 'danger' : 'default'} onClick={() => setHazard(16)}>🎰 Event Horizon Casino · roulette zones</Btn>
                      <Btn small variant={hazard === 2 ? 'danger' : 'default'} onClick={() => setHazard(2)}>🔦 Pulsar Reef · sweeping beams</Btn>
                    </div>
                    <div className="mt-2 grid max-h-32 grid-cols-2 gap-1 overflow-y-auto">
                      {WORLDS.map((w, i) => <button key={w.id} onClick={() => setHazard(i)} className={`cursor-pointer rounded border px-2 py-1 text-left text-[10px] ${hazard === i ? 'border-rose-300 bg-rose-900/40' : 'border-white/10 bg-white/5'}`}>{w.id}. {w.name}<div className="text-white/45">⚙ {w.mechName}</div></button>)}
                    </div>
                    {!pvpOk && <div className="mt-2 text-[11px] text-amber-300">Both teams need at least one duellist{party.members.length < 2 ? ' — wait for a friend to join' : ''}.</div>}
                  </div>
                )}
                <div className={`mt-2 flex flex-wrap gap-2 ${pvp ? 'hidden' : ''}`}>
                  {modes.map((m) => <Btn key={m.id} small variant={mode === m.id ? 'primary' : 'default'} disabled={!m.ok} onClick={() => { setMode(m.id); setWorld(m.id === 'ch3' ? ch3Min : m.id === 'ch2' ? ch2Min : 0); }}>{m.label}{!m.ok ? ' 🔒' : ''}</Btn>)}
                </div>
                {mode === 'custom' && !pvp && (
                  <div className="mt-3">
                    <div className="text-[11px] text-white/60">Paste a Boss Share Code from The Forge of Worlds. Everyone in the party fights the same creation.</div>
                    <input value={bossCode} onChange={(e) => setBossCode(e.target.value)} placeholder="VWB1-…" className="mt-2 w-full rounded-lg border border-orange-300/40 bg-black/60 px-3 py-2 font-mono text-xs outline-none focus:border-orange-200" />
                    <div className="mt-1 text-[11px]">{bossCode ? (parsedBoss ? <span className="text-emerald-300">✔ “{parsedBoss.name}” · {WORLDS[parsedBoss.world].name} hazard</span> : <span className="text-rose-300">✖ invalid code</span>) : null}</div>
                  </div>
                )}
                {(mode === 'ch1' || mode === 'ch2' || mode === 'ch3') && !pvp && (
                  <div className="mt-3 grid max-h-44 grid-cols-2 gap-1 overflow-y-auto">
                    {WORLDS.filter((w) => (mode === 'ch1' ? w.chapter === 1 : mode === 'ch2' ? w.chapter === 2 : w.chapter === 3)).map((w) => { const i = w.id - 1; const open = i <= profile.progress; return <button key={w.id} disabled={!open} onClick={() => setWorld(i)} className={`cursor-pointer rounded border px-2 py-1 text-left text-[11px] disabled:cursor-not-allowed disabled:opacity-30 ${world === i ? 'border-cyan-300 bg-cyan-900/40' : 'border-white/10 bg-white/5'}`}>{w.id}. {w.name}</button>; })}
                  </div>
                )}
                {mode === 'tyrant' && !pvp && <div className="mt-3 grid grid-cols-2 gap-1">{tList.map((t, i) => <button key={t.id} onClick={() => setTyrant(i)} className={`cursor-pointer rounded border px-2 py-1 text-left text-[11px] ${tyrant === i ? 'border-rose-300 bg-rose-900/40' : 'border-white/10 bg-white/5'}`}>{t.name}</button>)}</div>}
                <div className="mt-3 text-[11px] text-white/50">Difficulty {profile.star}★ · enemy health scales with party size. Guests keep the Stardust they earn.</div>
                <Btn variant={pvp ? 'danger' : 'gold'} className="mt-3 w-full !py-4" disabled={pvp ? !pvpOk : mode === 'custom' && !parsedBoss} onClick={launch}>{pvp ? `⚔ START DUEL (${nA}v${nB})` : `▶ START RUN (${party.members.length} ${party.members.length === 1 ? 'player' : 'players'})`}</Btn>
              </>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 py-10 text-center">
                <div className="text-4xl">🕸</div>
                <div className="font-display text-lg text-cyan-200">{isClient ? 'Connected to the host' : ''}</div>
                <div className="text-sm text-white/60">Waiting for the host to start the run…</div>
              </div>
            )}
          </Panel>
        </div>
      )}
      {party.error && <div className="rounded-lg border border-rose-400/50 bg-rose-950/50 px-4 py-2 text-sm text-rose-200">{party.error}</div>}
      <div><Btn onClick={onBack}>◀ Back</Btn></div>
    </Backdrop>
  );
}
