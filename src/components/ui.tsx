import { useEffect, useState } from 'react';
import { audio } from '../game/audio';
import { STAR_INFO } from '../game/data';

export function Btn({
  children, onClick, variant = 'default', className = '', disabled = false, small = false,
}: {
  children: React.ReactNode; onClick?: () => void; variant?: 'default' | 'primary' | 'gold' | 'danger' | 'ghost';
  className?: string; disabled?: boolean; small?: boolean;
}) {
  const v = {
    default: 'border-violet-400/40 bg-violet-950/60 hover:bg-violet-800/60 hover:border-violet-300 text-violet-100',
    primary: 'border-fuchsia-300/70 bg-gradient-to-r from-fuchsia-700/70 to-violet-700/70 hover:from-fuchsia-600 hover:to-violet-600 text-white shadow-[0_0_18px_rgba(217,70,239,0.45)]',
    gold: 'border-amber-300 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black font-black shadow-[0_0_22px_rgba(255,210,63,0.7)]',
    danger: 'border-rose-400/60 bg-rose-950/60 hover:bg-rose-800/60 text-rose-100',
    ghost: 'border-white/10 bg-white/5 hover:bg-white/15 text-white/80',
  }[variant];
  return (
    <button
      disabled={disabled}
      onClick={() => { audio.play(disabled ? 'deny' : 'click'); if (!disabled) onClick?.(); }}
      className={`rounded-lg border font-display uppercase transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${small ? 'px-3 py-1.5 text-[11px]' : 'px-5 py-3 text-sm'} ${v} ${className}`}
    >
      {children}
    </button>
  );
}

export function Stars({ n, size = 'text-base' }: { n: number; size?: string }) {
  return (
    <span className={`${size} tracking-tight`}>
      {[1, 2, 3, 4].map((i) => (
        <span key={i} className={i <= n ? (n === 4 ? 'text-amber-300 drop-shadow-[0_0_6px_#ffd23f]' : 'text-yellow-300') : 'text-white/20'}>★</span>
      ))}
    </span>
  );
}

export function StarSelect({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const info = STAR_INFO[value - 1];
  return (
    <div className="w-full">
      <div className="mb-1 text-[10px] uppercase tracking-[0.3em] text-violet-300/70">Difficulty</div>
      <div className="grid grid-cols-4 gap-1.5">
        {STAR_INFO.map((s) => (
          <button
            key={s.star}
            onClick={() => { audio.play('click'); onChange(s.star); }}
            className={`cursor-pointer rounded-md border px-1 py-1.5 text-center transition-all ${value === s.star ? 'border-amber-300 bg-amber-400/15 shadow-[0_0_14px_rgba(255,210,63,0.4)]' : 'border-white/10 bg-white/5 hover:bg-white/10'}`}
          >
            <Stars n={s.star} size="text-xs" />
            <div className="font-display text-[9px] uppercase text-white/70">{s.star === 4 ? 'Crown' : s.star === 3 ? 'Restrict' : s.star === 2 ? 'Heavy' : 'Normal'}</div>
          </button>
        ))}
      </div>
      <div className="mt-1.5 min-h-[32px] text-[11px] leading-snug text-violet-200/80">
        <span className="font-bold text-amber-300">{info.star}★ {info.label}:</span> {info.desc}
      </div>
    </div>
  );
}

export function AudioControl() {
  const [vol, setVol] = useState(audio.volume);
  const [muted, setMuted] = useState(audio.muted);
  useEffect(() => {
    const unlock = () => audio.resumeMusic();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => { window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); };
  }, []);
  return (
    <div className="fixed right-3 top-3 z-[60] flex items-center gap-2 rounded-full border border-violet-400/30 bg-black/60 px-3 py-1.5 backdrop-blur">
      <button
        title={muted ? 'Unmute' : 'Mute'}
        className="cursor-pointer text-lg leading-none"
        onClick={() => { const m = !audio.muted; audio.setMuted(m); setMuted(m); audio.resumeMusic(); if (!m) audio.play('click'); }}
      >
        {muted || vol === 0 ? '🔇' : vol < 0.4 ? '🔈' : '🔊'}
      </button>
      <input
        aria-label="Volume"
        type="range" min={0} max={1} step={0.01} value={muted ? 0 : vol}
        onChange={(e) => {
          const v = parseFloat(e.target.value);
          setVol(v); audio.setVolume(v);
          if (audio.muted && v > 0) { audio.setMuted(false); setMuted(false); }
          audio.resumeMusic();
        }}
        className="w-24"
      />
    </div>
  );
}

export function Panel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-violet-400/25 bg-black/60 p-4 backdrop-blur-md ${className}`}>{children}</div>;
}
