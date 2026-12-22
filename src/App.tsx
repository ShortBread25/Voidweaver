import { useEffect, useRef, useState } from 'react';
import { audio } from './game/audio';
import { SHOP, TYRANTS, WORLDS, shopCost, STAR_INFO } from './game/data';
import { EndResult, GameConfig, Mode } from './game/engine';
import {
  LeaderEntry, Profile, addLeaderboard, clearCurrent, deleteProfile, getCurrentName, loadLeaderboard, loadProfiles, newProfile, saveProfile,
} from './game/save';
import GameView from './components/GameView';
import Menu from './components/Menu';
import Shop from './components/Shop';
import { AudioControl } from './components/ui';
import {
  Collection, EndingChoice, Leaderboard, ProfileScreen, Recap, RecapData, ResultScreen, TutorialPrompt, WorldSelect,
} from './components/Screens';

type Screen = 'profile' | 'menu' | 'worlds' | 'game' | 'shop' | 'ending' | 'recap' | 'leaderboard' | 'collection' | 'accounts';

interface ResultData {
  title: string; color?: string; lines: string[];
  buttons: { label: string; onClick: () => void; variant?: 'primary' | 'gold' | 'danger' | 'default' }[];
}

const zeroRun = () => ({ kills: 0, bosses: 0, det: 0, dust: 0, time: 0 });

export default function App() {
  const [profiles, setProfiles] = useState<Record<string, Profile>>(() => loadProfiles());
  const [profile, setProfile] = useState<Profile | null>(null);
  const profRef = useRef<Profile | null>(null);
  const [screen, setScreen] = useState<Screen>('profile');
  const [game, setGame] = useState<{ cfg: GameConfig; key: number; world: number; tyrant: number } | null>(null);
  const gameRef = useRef<typeof game>(null);
  const [result, setResult] = useState<ResultData | null>(null);
  const [shopFor, setShopFor] = useState<{ world: number } | null>(null);
  const [recap, setRecap] = useState<RecapData | null>(null);
  const [tutPrompt, setTutPrompt] = useState(false);
  const [prologueOpen, setPrologueOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [leader, setLeader] = useState<LeaderEntry[]>([]);
  const runRef = useRef(zeroRun());

  gameRef.current = game;

  const commit = (p: Profile) => {
    profRef.current = p;
    saveProfile(p);
    setProfile(p);
    setProfiles((all) => ({ ...all, [p.name]: p }));
  };
  const update = (fn: (p: Profile) => Profile) => { if (profRef.current) commit(fn(profRef.current)); };
  const showToast = (t: string) => { setToast(t); setTimeout(() => setToast(null), 5000); };

  // ---- boot
  useEffect(() => {
    const cur = getCurrentName();
    const all = loadProfiles();
    if (cur && all[cur]) {
      let pr = all[cur];
      if (pr.endings.grey || pr.endings.all) { pr = { ...pr, tyrantIdx: (pr.tyrantIdx + 1) % 9 }; saveProfile(pr); }
      profRef.current = pr;
      setProfile(pr);
      setScreen('menu');
    }
  }, []);

  // ---- music for non-game screens
  useEffect(() => {
    if (screen === 'game') return;
    audio.setMood(screen === 'shop' ? 'shop' : screen === 'ending' ? 'boss' : 'menu', screen === 'shop' ? 3 : 0);
  }, [screen]);

  const login = (p: Profile) => {
    profRef.current = p;
    saveProfile(p);
    setProfile(p);
    setProfiles(loadProfiles());
    goMenu(false);
  };

  const goMenu = (rotate = true) => {
    setResult(null);
    setGame(null);
    setShopFor(null);
    setRecap(null);
    const p = profRef.current;
    if (p && rotate && (p.endings.grey || p.endings.all)) {
      commit({ ...p, tyrantIdx: (p.tyrantIdx + 1) % 9 });
    }
    setScreen('menu');
  };

  // ---- starting games
  const startGame = (mode: Mode, world = 0, tyrant = 0, rushCount?: 12 | 24) => {
    const p = profRef.current!;
    const cfg: GameConfig = {
      mode, world, tyrant, rushCount,
      star: mode === 'endless' || mode === 'tutorial' ? 1 : p.star,
      chaos: mode === 'tutorial' ? false : p.chaos,
      upgrades: p.upgrades, skin: p.skin, crown: p.crown && p.crownOn, hasSlash: p.powers.includes('slash'),
    };
    setResult(null);
    setShopFor(null);
    setGame({ cfg, key: Date.now() + Math.random(), world, tyrant });
    setScreen('game');
  };
  const startStory = (world: number, fresh = true) => {
    if (fresh) runRef.current = zeroRun();
    startGame('story', world);
  };

  // ---- shop
  const buy = (id: string) => {
    const p = profRef.current!;
    const item = SHOP.find((s) => s.id === id)!;
    const lvl = p.upgrades[id] || 0;
    const cost = shopCost(item, lvl);
    if (lvl >= item.max || p.stardust < cost) { audio.play('deny'); return; }
    audio.play('buy');
    commit({ ...p, stardust: p.stardust - cost, upgrades: { ...p.upgrades, [id]: lvl + 1 } });
  };
  const afterShop = () => {
    const g = shopFor;
    setShopFor(null);
    if (!g) return;
    if (g.world === 11 || g.world >= 23) setScreen('ending');
    else startStory(g.world + 1, false);
  };

  // ---- game end handling
  const handleEnd = (res: EndResult) => {
    const g = gameRef.current;
    const p = profRef.current;
    if (!g || !p) return;
    const cfg = g.cfg;
    if (cfg.mode === 'tutorial') return;
    const run = runRef.current;
    run.kills += res.kills; run.bosses += res.bosses; run.det += res.detonations; run.dust += res.stardust; run.time += res.time;
    let np: Profile = {
      ...p,
      stardust: p.stardust + res.stardust,
      totals: { kills: p.totals.kills + res.kills, bosses: p.totals.bosses + res.bosses, detonations: p.totals.detonations + res.detonations, stardust: p.totals.stardust + res.stardust },
    };
    const bestKey = (key: string) => ({ ...np.stars, [key]: Math.max(np.stars[key] || 0, cfg.star) });
    const crownCheck = () => {
      if (cfg.star === 4 && !np.crown) { np = { ...np, crown: true, crownOn: true }; showToast('👑 GOLDEN COLLAPSE CROWN AWARDED!'); return true; }
      return false;
    };
    const dustLine = `Stardust gathered: ✧ ${res.stardust}`;
    const starTxt = `${cfg.star}★ ${STAR_INFO[cfg.star - 1].label}`;

    if (cfg.mode === 'story') {
      if (res.won) {
        np = { ...np, progress: Math.max(np.progress, g.world + 1), stars: bestKey('w' + (g.world + 1)) };
        crownCheck();
        commit(np);
        setShopFor({ world: g.world });
        setScreen('shop');
      } else {
        commit(np);
        setResult({
          title: 'CONSUMED', lines: [`World ${g.world + 1} · reached wave ${Math.max(1, res.wave)}`, dustLine, 'Your stardust is kept — spend it by clearing worlds.'],
          buttons: [
            { label: 'Retry World', variant: 'primary', onClick: () => startStory(g.world, false) },
            { label: 'Main Menu', onClick: () => goMenu() },
          ],
        });
      }
    } else if (cfg.mode === 'endless') {
      np = { ...np, bestLoop: Math.max(np.bestLoop, res.wave) };
      commit(np);
      if (res.score > 0) addLeaderboard({ name: p.name, wave: res.wave, score: res.score, chaos: cfg.chaos, date: Date.now() });
      setResult({
        title: 'THE ABYSS CLAIMS YOU', color: '#b36bff',
        lines: [`Reached wave ${res.wave} · Score ${res.score}`, `${res.kills} enemies unwoven · ${dustLine}`, cfg.chaos ? 'Cosmic Chaos was active (+35% stardust)' : ''],
        buttons: [
          { label: 'Loop Again', variant: 'primary', onClick: () => startGame('endless') },
          { label: 'Leaderboard', onClick: () => { setLeader(loadLeaderboard()); setResult(null); setGame(null); setScreen('leaderboard'); } },
          { label: 'Main Menu', onClick: () => goMenu() },
        ],
      });
    } else if (cfg.mode === 'bossrush') {
      const key = cfg.rushCount === 12 ? 'chapter1' : 'multiverse';
      const previous = np.bossRushBest[key] || 0;
      const record = res.won && (!previous || res.time < previous);
      if (res.won) addLeaderboard({ name: p.name, wave: res.bosses, score: 0, chaos: false, date: Date.now(), mode: key === 'chapter1' ? 'Chapter I Rush' : 'Full Multiverse Rush', time: res.time });
      np = { ...np, bossRushBest: { ...np.bossRushBest, [key]: record ? res.time : previous } };
      commit(np);
      const format = (seconds: number) => `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(2).padStart(5, '0')}`;
      setResult({
        title: res.won ? 'PANTHEON CONQUERED' : 'THE PANTHEON CLAIMS YOU', color: '#b58cff',
        lines: [`${res.bosses} / ${cfg.rushCount === 12 ? 12 : 24} bosses defeated`, `Clear time: ${format(res.time)}`, `${dustLine}`, record ? '✦ NEW PERSONAL BEST — recorded to this profile.' : previous ? `Personal best: ${format(previous)}` : 'No clear record yet. The gauntlet awaits.', 'Every boss was fought sequentially, with no regular waves.'],
        buttons: [
          { label: 'Run Gauntlet Again', variant: 'primary', onClick: () => startGame('bossrush', 0, 0, cfg.rushCount === 12 ? 12 : 24) },
          { label: 'Main Menu', onClick: () => goMenu() },
        ],
      });
    } else if (cfg.mode === 'tyrant') {
      const t = TYRANTS[g.tyrant % 9];
      if (res.won) {
        np = { ...np, stars: bestKey('t' + (g.tyrant % 9 + 1)) };
        const crowned = crownCheck();
        commit(np);
        setResult({
          title: 'TYRANT DETHRONED', color: t.color,
          lines: [`${t.name}, ${t.title} — defeated on ${starTxt}`, dustLine, crowned ? '👑 Golden Collapse Crown awarded!' : ''],
          buttons: [{ label: 'Challenge Again', variant: 'primary', onClick: () => startGame('tyrant', 0, g.tyrant) }, { label: 'Main Menu', onClick: () => goMenu() }],
        });
      } else {
        commit(np);
        setResult({
          title: 'DEVOURED', lines: [`${t.name} remains on the throne.`, dustLine],
          buttons: [{ label: 'Retry', variant: 'primary', onClick: () => startGame('tyrant', 0, g.tyrant) }, { label: 'Main Menu', onClick: () => goMenu() }],
        });
      }
    } else {
      // finales
      const grey = cfg.mode === 'finale-grey';
      if (res.won) {
        np = grey
          ? { ...np, skins: Array.from(new Set([...np.skins, 'grey'])), endings: { ...np.endings, grey: true }, stars: bestKey('grey'), progress: 12 }
          : { ...np, powers: Array.from(new Set([...np.powers, 'slash'])), endings: { ...np.endings, all: true }, stars: bestKey('all'), progress: 12 };
        crownCheck();
        commit(np);
        setRecap({ ending: grey ? 'grey' : 'all', name: p.name, worlds: 12, kills: run.kills, bosses: run.bosses, det: run.det, dust: run.dust, minutes: run.time / 60 });
        setScreen('recap');
      } else {
        commit(np);
        setResult({
          title: grey ? 'LOST IN GREY' : 'THE TWELVE PREVAIL', lines: [dustLine, 'The ending is still within reach.'],
          buttons: [
            { label: 'Retry', variant: 'primary', onClick: () => startGame(cfg.mode, 11) },
            { label: 'Choose Ending', onClick: () => { setResult(null); setGame(null); setScreen('ending'); } },
            { label: 'Main Menu', onClick: () => goMenu() },
          ],
        });
      }
    }
  };

  const finishTutorial = () => {
    update((p) => ({ ...p, tutorialDone: true }));
    goMenu(false);
  };

  // ---------------------------------------------------------------- render
  const p = profile;
  let body: React.ReactNode = null;
  if (screen === 'profile' || screen === 'accounts' || !p) {
    body = (
      <ProfileScreen
        profiles={profiles} current={p?.name ?? null}
        onSelect={(n) => { const pr = loadProfiles()[n]; if (pr) login(pr); }}
        onCreate={(n) => { const pr = newProfile(n); login(pr); setTutPrompt(true); setPrologueOpen(true); }}
        onDelete={(n) => { deleteProfile(n); setProfiles(loadProfiles()); if (p?.name === n) { clearCurrent(); setProfile(null); profRef.current = null; setScreen('profile'); } }}
        onImport={(pr) => { saveProfile(pr); login(pr); }}
        onBack={p ? () => setScreen('menu') : undefined}
      />
    );
  } else if (screen === 'menu') {
    body = (
      <>
        <Menu
          profile={p} onUpdate={update}
          onStory={() => startStory(p.progress >= 24 ? 0 : Math.min(p.progress, 23))}
          onWorlds={() => setScreen('worlds')}
          onEndless={() => startGame('endless')}
          onBossRush={(count) => startGame('bossrush', 0, 0, count)}
          onTutorial={() => startGame('tutorial')}
          onLeaderboard={() => { setLeader(loadLeaderboard()); setScreen('leaderboard'); }}
          onCollection={() => setScreen('collection')}
          onAccounts={() => setScreen('accounts')}
          onTyrant={(i) => startGame('tyrant', 0, i)}
          onFinale={() => setScreen('ending')}
        />
        {tutPrompt && !p.tutorialDone && (
          <TutorialPrompt
            onStart={() => { setTutPrompt(false); startGame('tutorial'); }}
            onSkip={() => { setTutPrompt(false); update((x) => ({ ...x, tutorialDone: true })); }}
          />
        )}
      </>
    );
  } else if (screen === 'worlds') {
    body = <WorldSelect profile={p} onPick={(i) => startStory(i)} onBack={() => setScreen('menu')} />;
  } else if (screen === 'collection') {
    body = <Collection profile={p} onUpdate={update} onBack={() => setScreen('menu')} />;
  } else if (screen === 'leaderboard') {
    body = <Leaderboard entries={leader} me={p.name} onBack={() => setScreen('menu')} />;
  } else if (screen === 'ending') {
    body = <EndingChoice profile={p} onPick={(k) => { if (!runRef.current.kills && !runRef.current.dust) runRef.current = zeroRun(); startGame(k === 'grey' ? 'finale-grey' : 'finale-all', 11); }} onBack={() => goMenu()} />;
  } else if (screen === 'shop' && shopFor) {
    body = (
      <Shop
        key={'shop' + shopFor.world}
        stardust={p.stardust} upgrades={p.upgrades} seconds={30} onBuy={buy} onDone={afterShop}
        subtitle={`World ${shopFor.world + 1} · ${WORLDS[shopFor.world].name} cleared — the shop closes in 30 seconds.`}
      />
    );
  } else if (screen === 'recap' && recap) {
    body = <Recap data={recap} onDone={() => goMenu()} />;
  } else if (screen === 'game' && game) {
    body = (
      <>
        <GameView key={game.key} cfg={game.cfg} onEnd={handleEnd} onSkipTutorial={finishTutorial} />
        {result && <ResultScreen title={result.title} color={result.color} lines={result.lines.filter(Boolean)} buttons={result.buttons} />}
      </>
    );
  }

  return (
    <div className="fixed inset-0 overflow-hidden bg-black text-white">
      {body}
      {prologueOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/90 px-6 backdrop-blur-md">
          <div className="max-w-2xl text-center">
            <div className="font-display text-[10px] tracking-[0.6em] text-fuchsia-200">VOIDWEAVER · PROLOGUE</div>
            <h1 className="mt-5 font-display text-4xl font-black uppercase tracking-[0.12em] text-white md:text-6xl">The Shattered Constellation</h1>
            <p className="mt-7 text-sm leading-8 text-white/75 md:text-base">Before time had edges, the First Singularity broke. Two primordial beings were torn apart, their shared essence scattered across the collapsing cosmos. One remains: the Voidweaver.</p>
            <p className="mt-4 text-sm leading-8 text-white/75 md:text-base">Now it crosses dying realities, following the faint signal of its lost twin—and searching for an equal strong enough to breach the Edge of Everything.</p>
            <p className="mt-5 font-display text-xs tracking-[0.3em] text-cyan-200">THE SIGNAL HAS BEGUN.</p>
            <button onClick={() => setPrologueOpen(false)} className="mt-9 rounded-full border border-cyan-200/50 bg-cyan-950/50 px-8 py-3 font-display text-xs tracking-[0.25em] text-cyan-100 hover:bg-cyan-900/70">BEGIN THE JOURNEY</button>
            <button onClick={() => setPrologueOpen(false)} className="ml-4 mt-9 px-4 py-3 font-display text-[10px] tracking-[0.2em] text-white/45 hover:text-white">SKIP</button>
          </div>
        </div>
      )}
      {toast && (
        <div className="fade-up pointer-events-none fixed bottom-24 left-1/2 z-[70] -translate-x-1/2 rounded-xl border border-amber-300 bg-black/85 px-6 py-3 font-display text-lg font-black text-amber-300 shadow-[0_0_30px_rgba(255,210,63,0.6)]">
          {toast}
        </div>
      )}
      <AudioControl />
    </div>
  );
}
