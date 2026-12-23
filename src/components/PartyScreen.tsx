import { useEffect, useState } from 'react';
import { TYRANTS, ENTITY, WORLDS, SKINS } from '../game/data';
import { Mode } from '../game/engine';
import { MAX_PARTY, party } from '../game/net';
import { Profile } from '../game/save';
import { Backdrop } from './Screens';
import { Btn, Panel } from './ui';

export default function PartyScreen({ profile, intent, onBack, onStart }: { profile: Profile; intent?: 'host' | 'join' | null; onBack: () => void; onStart: (m: Mode, world: number, tyrant: number) => void }) {
  const [, force] = useState(0);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [mode, setMode] = useState<'ch1' | 'ch2' | 'rush12' | 'rush24' | 'tyrant' | 'endless'>('ch1');
  const [world, setWorld] = useState(0);
  const [tyrant, setTyrant] = useState(0);
  useEffect(() => party.subscribe(() => force((n) => n + 1)), []);
  useEffect(() => { if (intent === 'host' && party.role === 'none') host(); /* eslint-disable-next-line */ }, []);
  const me = { id: 'me', name: profile.name, skin: profile.skin, crown: profile.crown && profile.crownOn, forge: profile.forge, prismatic: !!profile.prismatic && profile.prismaticOn !== false };
  const host = async () => { setBusy(true); try { await party.host(me); } catch { /* shown via party.error */ } setBusy(false); };
  const join = async () => { setBusy(true); try { await party.join(code, me); } catch { /* shown */ } setBusy(false); };
  const copy = async () => { try { await navigator.clipboard.writeText(party.display); } catch { const i = document.createElement('input'); i.value = party.display; document.body.appendChild(i); i.select(); document.execCommand('copy'); i.remove(); } setCopied(true); setTimeout(() => setCopied(false), 1600); };
  const isHost = party.role === 'host', isClient = party.role === 'client';
  const ch1Max = Math.min(profile.progress, 11), ch2Min = 12, ch2Max = Math.min(profile.progress, 23);
  const modes: { id: typeof mode; label: string; ok: boolean; why: string }[] = [
    { id: 'ch1', label: 'Chapter 1', ok: true, why: '' },
    { id: 'ch2', label: 'Chapter 2', ok: profile.progress >= 12, why: 'Clear World 12' },
    { id: 'rush12', label: 'Boss Rush · 12', ok: profile.progress >= 12, why: 'Clear World 12' },
    { id: 'rush24', label: 'Boss Rush · 24', ok: profile.progress >= 24, why: 'Clear World 24' },
    { id: 'tyrant', label: 'Tyrants', ok: profile.endings.grey || profile.endings.all, why: 'Complete an ending' },
    { id: 'endless', label: 'Endless', ok: true, why: '' },
  ];
  const launch = () => {
    if (mode === 'ch1') onStart('story', Math.min(world, ch1Max), 0);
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
              {party.members.map((m) => (
                <div key={m.id} className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                  <div className="h-8 w-8 rounded-full border-2" style={{ borderColor: (SKINS[m.skin] || SKINS.void).ring, background: '#000', boxShadow: `0 0 10px ${(SKINS[m.skin] || SKINS.void).glow}` }} />
                  <div className="flex-1"><div className="font-display text-sm font-bold">{m.name} {m.host && <span className="text-[10px] text-amber-300">HOST</span>}{m.crown && ' 👑'}</div><div className="text-[10px] text-white/50">{(SKINS[m.skin] || SKINS.void).name}{m.prismatic ? ' · Prismatic' : ''}</div></div>
                </div>
              ))}
              {Array.from({ length: MAX_PARTY - party.members.length }).map((_, i) => <div key={i} className="rounded-lg border border-dashed border-white/10 px-3 py-3 text-xs text-white/30">Waiting for a Voidweaver…</div>)}
            </div>
            <Btn variant="danger" className="mt-3" small onClick={() => { party.leave(); }}>Leave party</Btn>
          </Panel>
          <Panel>
            {isHost ? (
              <>
                <div className="font-display text-sm text-cyan-200">Choose the run (host)</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {modes.map((m) => <Btn key={m.id} small variant={mode === m.id ? 'primary' : 'default'} disabled={!m.ok} onClick={() => setMode(m.id)}>{m.label}{!m.ok ? ' 🔒' : ''}</Btn>)}
                </div>
                {(mode === 'ch1' || mode === 'ch2') && (
                  <div className="mt-3 grid max-h-44 grid-cols-2 gap-1 overflow-y-auto">
                    {WORLDS.filter((w) => (mode === 'ch1' ? w.chapter === 1 : w.chapter === 2)).map((w) => { const i = w.id - 1; const open = i <= profile.progress; return <button key={w.id} disabled={!open} onClick={() => setWorld(i)} className={`cursor-pointer rounded border px-2 py-1 text-left text-[11px] disabled:cursor-not-allowed disabled:opacity-30 ${world === i ? 'border-cyan-300 bg-cyan-900/40' : 'border-white/10 bg-white/5'}`}>{w.id}. {w.name}</button>; })}
                  </div>
                )}
                {mode === 'tyrant' && <div className="mt-3 grid grid-cols-2 gap-1">{tList.map((t, i) => <button key={t.id} onClick={() => setTyrant(i)} className={`cursor-pointer rounded border px-2 py-1 text-left text-[11px] ${tyrant === i ? 'border-rose-300 bg-rose-900/40' : 'border-white/10 bg-white/5'}`}>{t.name}</button>)}</div>}
                <div className="mt-3 text-[11px] text-white/50">Difficulty {profile.star}★ · enemy health scales with party size. Guests keep the Stardust they earn.</div>
                <Btn variant="gold" className="mt-3 w-full !py-4" onClick={launch}>▶ START RUN ({party.members.length} {party.members.length === 1 ? 'player' : 'players'})</Btn>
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
