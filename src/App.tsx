import { useEffect, useRef, useState } from 'react';
import { audio } from './game/audio';
import { ALL_SHOP, ENTITY, PLUS_UNLOCK_DUST, SHOP, SHOP_PLUS, STAR_INFO, WORLDS, FORGE_ALL, shopCost } from './game/data';
import { EndResult, GameConfig, Mode, tyrantDef } from './game/engine';
import {
  LeaderEntry, Profile, addLeaderboard, clearCurrent, deleteProfile, getCurrentName, loadLeaderboard, loadProfiles, newProfile, saveProfile,
} from './game/save';
import { party } from './game/net';
import GameView from './components/GameView';
import Menu from './components/Menu';
import Shop from './components/Shop';
import { AudioControl } from './components/ui';
import Archive from './components/Archive';
import PartyScreen from './components/PartyScreen';
import Prologue from './components/Prologue';
import Reunion from './components/Reunion';
import CosmeticShop from './components/CosmeticShop';
import Forge from './components/Forge';
import { CustomBoss } from './game/forgeworlds';
import {
  Collection, EndingChoice, EndingChoice2, Leaderboard, ProfileScreen, Recap, RecapData, ResultScreen, TutorialPrompt, WorldSelect,
} from './components/Screens';

type Screen = 'profile' | 'menu' | 'worlds' | 'game' | 'shop' | 'ending' | 'ending2' | 'recap' | 'leaderboard' | 'collection' | 'accounts' | 'prologue' | 'archive' | 'party' | 'shopmenu' | 'cosmetics' | 'forge' | 'reunion';

interface ResultData {
  title: string; color?: string; lines: string[];
  buttons: { label: string; onClick: () => void; variant?: 'primary' | 'gold' | 'danger' | 'default' }[];
}

const zeroRun = () => ({ kills: 0, bosses: 0, det: 0, dust: 0, time: 0 });
const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${String(Math.floor((s % 1) * 10))}`;
export const plusOpen = (p: Profile) => !!p.plusUnlocked || (p.progress >= 12 && p.stardust >= PLUS_UNLOCK_DUST);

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
  const [partyIntent, setPartyIntent] = useState<'host' | 'join' | null>(null);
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
  const showToast = (t: string) => { setToast(t); setTimeout(() => setToast(null), 5500); };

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
      if (pr.refund) { setTimeout(() => showToast(`☄ Hawking Detonation was removed — ✧ ${pr.refund} refunded.`), 600); commitRefundClear(pr); }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const commitRefundClear = (pr: Profile) => { const np = { ...pr, refund: 0 }; profRef.current = np; saveProfile(np); setProfile(np); };

  // ---- music for non-game screens
  useEffect(() => {
    if (screen === 'game') return;
    audio.setMood(screen === 'shop' || screen === 'shopmenu' || screen === 'cosmetics' ? 'shop' : screen === 'ending' || screen === 'ending2' ? 'boss' : 'menu', screen === 'shop' || screen === 'shopmenu' || screen === 'cosmetics' ? 3 : 0);
    if (screen === 'ending' || screen === 'ending2') audio.setBoss(3);
  }, [screen]);

  // ---- party: clients follow the host into games
  useEffect(() => {
    const h = (_from: string, m: any) => {
      if (m?.t === 'start' && party.role === 'client') {
        const pr = profRef.current; if (!pr) return;
        startGame(m.mode as Mode, m.world || 0, m.tyrant || 0, { role: 'client' }, m.star, !!m.chaos, { pvp: m.pvp || null, custom: m.custom || null });
      }
    };
    party.handlers.add(h);
    return () => { party.handlers.delete(h); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = (p: Profile, fresh = false) => {
    profRef.current = p;
    saveProfile(p);
    setProfile(p);
    setProfiles(loadProfiles());
    goMenu(false);
    if (fresh) setScreen('prologue');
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
  const startGame = (mode: Mode, world = 0, tyrant = 0, net: GameConfig['net'] = null, starOverride?: number, chaosOverride?: boolean, extra?: Partial<GameConfig>) => {
    const p = profRef.current!;
    const duel = mode === 'pvp';
    const cfg: GameConfig = {
      mode, world, tyrant,
      star: mode === 'endless' || mode === 'tutorial' || duel ? 1 : starOverride ?? p.star,
      chaos: mode === 'tutorial' || duel ? false : chaosOverride ?? p.chaos,
      upgrades: duel ? { dash: 2, crush: 2, nova: 2, plating: 2, legs: 2, silk: 2 } : p.upgrades, skin: p.skin, crown: p.crown && p.crownOn, hasSlash: !duel && p.powers.includes('slash'),
      binary: !duel && !!p.binary && p.binaryOn !== false,
      ...(extra || {}),
      hasBanish: !duel && p.powers.includes('banished'), forge: p.forge || {}, prismatic: !!p.prismatic && p.prismaticOn !== false, net,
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

  /** host launches a party run: tell every guest, then start ourselves */
  const startParty = (mode: Mode, world: number, tyrant: number, extra?: { pvp?: GameConfig['pvp']; custom?: CustomBoss }) => {
    const p = profRef.current!;
    const star = mode === 'endless' || mode === 'pvp' ? 1 : p.star;
    party.broadcast({ t: 'start', mode, world, tyrant, star, chaos: mode === 'pvp' ? false : p.chaos, pvp: extra?.pvp || null, custom: extra?.custom || null });
    runRef.current = zeroRun();
    startGame(mode, world, tyrant, { role: 'host' }, star, mode === 'pvp' ? false : undefined, { pvp: extra?.pvp || null, custom: extra?.custom || null });
  };

  // ---- shop
  const buy = (id: string) => {
    const p = profRef.current!;
    const item = ALL_SHOP.find((s) => s.id === id)!;
    const plus = SHOP_PLUS.some((s) => s.id === id);
    if (plus && !plusOpen(p)) { audio.play('deny'); return; }
    const lvl = p.upgrades[id] || 0;
    const cost = shopCost(item, lvl);
    if (lvl >= item.max || p.stardust < cost) { audio.play('deny'); return; }
    audio.play('buy');
    commit({ ...p, stardust: p.stardust - cost, plusUnlocked: p.plusUnlocked || plus || plusOpen(p), upgrades: { ...p.upgrades, [id]: lvl + 1 } });
  };
  const afterShop = () => {
    const g = shopFor;
    setShopFor(null);
    if (!g) return;
    if (g.world === 11) setScreen('ending');
    else if (g.world === 23) setScreen('ending2');
    else startStory(g.world + 1, false);
  };

  // ---- game end handling
  const handleEnd = (res: EndResult) => {
    const g = gameRef.current;
    const p = profRef.current;
    if (!g || !p) return;
    const cfg = g.cfg;
    if (cfg.mode === 'tutorial') return;
    const inParty = !!cfg.net;
    const run = runRef.current;
    run.kills += res.kills; run.bosses += res.bosses; run.det += res.slings; run.dust += res.stardust; run.time += res.time;
    let np: Profile = {
      ...p,
      stardust: p.stardust + res.stardust,
      totals: { ...p.totals, kills: p.totals.kills + res.kills, bosses: p.totals.bosses + res.bosses, slingshots: (p.totals.slingshots || 0) + res.slings, stardust: p.totals.stardust + res.stardust },
    };
    const bestKey = (key: string) => ({ ...np.stars, [key]: Math.max(np.stars[key] || 0, cfg.star) });
    const crownCheck = () => {
      if (cfg.star === 4 && !np.crown) { np = { ...np, crown: true, crownOn: true }; showToast('👑 GOLDEN COLLAPSE CROWN AWARDED!'); return true; }
      return false;
    };
    const dustLine = `Stardust gathered: ✧ ${res.stardust}`;
    const starTxt = `${cfg.star}★ ${STAR_INFO[cfg.star - 1].label}`;
    const lobby = { label: 'Party Lobby', variant: 'primary' as const, onClick: () => { setResult(null); setGame(null); setPartyIntent(null); setScreen('party'); } };
    const menuBtn = { label: 'Main Menu', onClick: () => { if (inParty) party.leave(); goMenu(); } };

    // ---- v2.2: PvP Singularity Duel — no story progress, small participation bounty
    if (cfg.mode === 'pvp') {
      const draw = res.winner === -1; const bounty = res.won ? 160 : 60;
      np = { ...np, stardust: np.stardust + bounty }; commit(np);
      setResult({
        title: draw ? 'DRAW' : res.won ? 'DUEL WON' : 'DUEL LOST', color: draw ? '#ffe27a' : res.won ? '#7fe9ff' : '#ff5577',
        lines: [draw ? 'Both teams fell together.' : res.won ? 'Your team is the last standing.' : 'Your team has been unwoven.', `Duel bounty: ✧ ${bounty}`],
        buttons: [lobby, menuBtn],
      });
      return;
    }
    // guests only keep Stardust & stats — progress belongs to the host's profile
    if (cfg.net?.role === 'client') {
      commit(np);
      setResult({
        title: res.won ? 'PARTY VICTORY' : 'THE PARTY FALLS', color: res.won ? '#7fe9ff' : '#ff5577',
        lines: [`${res.kills} enemies unwoven`, dustLine, 'Guests keep Stardust; clears are recorded on the host\u2019s profile.'], buttons: [lobby, menuBtn],
      });
      return;
    }
    const again = (fn: () => void) => ({ label: inParty ? 'Back to Lobby' : 'Retry', variant: 'primary' as const, onClick: inParty ? lobby.onClick : fn });

    if (cfg.mode === 'custom') {
      const bounty = res.won ? 300 : 40; np = { ...np, stardust: np.stardust + bounty }; commit(np);
      setResult({
        title: res.won ? 'CREATION UNMADE' : 'THE FORGE CLAIMS YOU', color: res.won ? '#ffb347' : '#ff5577',
        lines: [`“${cfg.custom?.name}” · ${WORLDS[cfg.custom?.world ?? 0].name} hazard`, dustLine, `Forge bounty: ✧ ${bounty}`],
        buttons: [
          inParty ? lobby : { label: 'Rematch', variant: 'primary', onClick: () => startGame('custom', cfg.custom?.world ?? 0, 0, null, undefined, undefined, { custom: cfg.custom }) },
          ...(inParty ? [] : [{ label: 'Back to Forge', onClick: () => { setResult(null); setGame(null); setScreen('forge'); } }]),
          menuBtn,
        ],
      });
      return;
    }
    if (cfg.mode === 'story') {
      if (res.won) {
        np = { ...np, progress: Math.max(np.progress, g.world + 1), stars: bestKey('w' + (g.world + 1)) };
        if (g.world === 29) { np = { ...np, binary: true, binaryOn: true, endings: { ...np.endings, origin: true } }; }
        crownCheck();
        if (!np.plusUnlocked && np.progress >= 12 && np.stardust >= PLUS_UNLOCK_DUST) { np = { ...np, plusUnlocked: true }; showToast('🕷✦ SPIDER SHOP+ UNLOCKED'); }
        commit(np);
        if (inParty) {
          setResult({ title: g.world === 29 ? 'THE ORIGIN RIFT CLOSES' : 'WORLD CLEARED', color: '#7fe9ff', lines: [`World ${g.world + 1} · ${WORLDS[g.world].name}`, dustLine, g.world === 29 ? '✦ Binary Singularity unlocked on the host profile.' : ''], buttons: [lobby, menuBtn] });
        } else if (g.world === 29) { setGame(null); setScreen('reunion'); }
        else { setShopFor({ world: g.world }); setScreen('shop'); }
      } else {
        commit(np);
        setResult({
          title: 'CONSUMED', lines: [`World ${g.world + 1} · reached wave ${Math.max(1, res.wave)}`, dustLine, 'Your stardust is kept — spend it by clearing worlds.'],
          buttons: [again(() => startStory(g.world, false)), menuBtn],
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
          inParty ? lobby : { label: 'Loop Again', variant: 'primary', onClick: () => startGame('endless') },
          { label: 'Leaderboard', onClick: () => { setLeader(loadLeaderboard()); setResult(null); setGame(null); setScreen('leaderboard'); } },
          menuBtn,
        ],
      });
    } else if (cfg.mode === 'tyrant') {
      const t = tyrantDef(g.tyrant);
      const key = 't' + (g.tyrant % 10 + 1);
      if (res.won) {
        np = { ...np, stars: bestKey(g.tyrant === 9 ? 't10' : key) };
        let extra = '';
        if (g.tyrant === 9) {
          const titles = Array.from(new Set([...(np.titles || []), 'origin']));
          np = { ...np, titles, title: 'origin' }; extra = '🏅 Title badge earned: ORIGIN ARCHITECT'; showToast('🏅 ORIGIN ARCHITECT — title badge awarded');
        }
        const crowned = crownCheck();
        commit(np);
        setResult({
          title: g.tyrant === 9 ? 'ENTITY 001 UNMADE' : 'TYRANT DETHRONED', color: t.color === '#000000' ? '#ffffff' : t.color,
          lines: [`${t.name}, ${t.title} — defeated on ${starTxt}`, dustLine, extra, crowned ? '👑 Golden Collapse Crown awarded!' : ''],
          buttons: [again(() => startGame('tyrant', 0, g.tyrant)), menuBtn],
        });
      } else {
        commit(np);
        setResult({ title: 'DEVOURED', lines: [`${t.name} remains on the throne.`, dustLine], buttons: [again(() => startGame('tyrant', 0, g.tyrant)), menuBtn] });
      }
    } else if (cfg.mode === 'rush12' || cfg.mode === 'rush24') {
      const k = cfg.mode === 'rush12' ? 'r12' : 'r24';
      const len = cfg.mode === 'rush12' ? 12 : 24;
      if (res.won) {
        const best = np.rushBest?.[k];
        const isBest = !best || res.rushTime < best;
        np = { ...np, stars: bestKey(cfg.mode), rushBest: { ...(np.rushBest || {}), [k]: isBest ? res.rushTime : best } };
        let extra = '';
        if (cfg.mode === 'rush24' && !np.prismatic) { np = { ...np, prismatic: true, prismaticOn: true }; extra = '🌈 PRISMATIC VOIDWEAVER aura unlocked!'; showToast('🌈 PRISMATIC VOIDWEAVER AURA UNLOCKED'); }
        crownCheck();
        commit(np);
        setResult({
          title: `${len}-BOSS GAUNTLET CLEARED`, color: '#ff9ad5',
          lines: [`Clear time ${fmtTime(res.rushTime)}${isBest ? ' — NEW BEST!' : ` (best ${fmtTime(best!)})`}`, `${res.bosses} bosses felled on ${starTxt}`, dustLine, extra],
          buttons: [again(() => startGame(cfg.mode)), menuBtn],
        });
      } else {
        commit(np);
        setResult({ title: 'THE PANTHEON PREVAILS', lines: [`Fell at boss ${Math.max(1, res.wave)} / ${len}`, dustLine], buttons: [again(() => startGame(cfg.mode)), menuBtn] });
      }
    } else {
      // finales
      const m = cfg.mode;
      if (res.won) {
        if (m === 'finale-grey') np = { ...np, skins: Array.from(new Set([...np.skins, 'grey'])), endings: { ...np.endings, grey: true }, stars: bestKey('grey'), progress: Math.max(np.progress, 12) };
        else if (m === 'finale-all') np = { ...np, powers: Array.from(new Set([...np.powers, 'slash'])), endings: { ...np.endings, all: true }, stars: bestKey('all'), progress: Math.max(np.progress, 12) };
        else if (m === 'finale-frost') np = { ...np, skins: Array.from(new Set([...np.skins, 'everfrost'])), skin: 'everfrost', endings: { ...np.endings, frost: true }, stars: bestKey('frost'), progress: Math.max(np.progress, 24) };
        else np = { ...np, powers: Array.from(new Set([...np.powers, 'banished'])), endings: { ...np.endings, release: true }, stars: bestKey('release'), progress: Math.max(np.progress, 24) };
        crownCheck();
        commit(np);
        if (inParty) { setResult({ title: 'ENDING ACHIEVED', color: '#ffe27a', lines: [dustLine], buttons: [lobby, menuBtn] }); return; }
        const ending = m === 'finale-grey' ? 'grey' : m === 'finale-all' ? 'all' : m === 'finale-frost' ? 'frost' : 'release';
        setRecap({ ending, name: p.name, worlds: ending === 'grey' || ending === 'all' ? 12 : 24, kills: run.kills, bosses: run.bosses, det: run.det, dust: run.dust, minutes: run.time / 60 });
        setScreen('recap');
      } else {
        commit(np);
        const ch2 = m === 'finale-frost' || m === 'finale-release';
        setResult({
          title: m === 'finale-grey' ? 'LOST IN GREY' : m === 'finale-all' ? 'THE TWELVE PREVAIL' : m === 'finale-frost' ? 'FROZEN SOLID' : 'RELEASED… INTO NOTHING', lines: [dustLine, 'The ending is still within reach.'],
          buttons: [
            again(() => startGame(m, ch2 ? 23 : 11)),
            { label: 'Choose Ending', onClick: () => { setResult(null); setGame(null); setScreen(ch2 ? 'ending2' : 'ending'); } },
            menuBtn,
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
        onCreate={(n) => { const pr = newProfile(n); login(pr, true); setTutPrompt(true); }}
        onDelete={(n) => { deleteProfile(n); setProfiles(loadProfiles()); if (p?.name === n) { clearCurrent(); setProfile(null); profRef.current = null; setScreen('profile'); } }}
        onImport={(pr) => { saveProfile(pr); login(pr); }}
        onBack={p ? () => setScreen('menu') : undefined}
      />
    );
  } else if (screen === 'prologue') {
    body = <Prologue name={p.name} onDone={() => { update((x) => ({ ...x, seenPrologue: true })); setScreen('menu'); }} />;
  } else if (screen === 'menu') {
    body = (
      <>
        <Menu
          profile={p} onUpdate={update}
          onStory={() => startStory(p.progress >= 30 ? 0 : Math.min(p.progress, 29))}
          onWorlds={() => setScreen('worlds')}
          onEndless={() => startGame('endless')}
          onTutorial={() => startGame('tutorial')}
          onLeaderboard={() => { setLeader(loadLeaderboard()); setScreen('leaderboard'); }}
          onCollection={() => setScreen('collection')}
          onAccounts={() => setScreen('accounts')}
          onTyrant={(i) => startGame('tyrant', 0, i)}
          onFinale={() => setScreen('ending')}
          onFinale2={() => setScreen('ending2')}
          onRush={(n) => startGame(n === 12 ? 'rush12' : 'rush24')}
          onArchive={() => setScreen('archive')}
          onParty={(i) => { setPartyIntent(i); setScreen('party'); }}
          onShop={() => setScreen('shopmenu')}
          onPrologue={() => setScreen('prologue')}
          onCosmetics={() => setScreen('cosmetics')}
          onForgeWorlds={() => setScreen('forge')}
        />
        {tutPrompt && !p.tutorialDone && screen === 'menu' && (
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
  } else if (screen === 'cosmetics') {
    body = <CosmeticShop profile={p} onUpdate={update} onBack={() => setScreen('menu')} />;
  } else if (screen === 'forge') {
    body = <Forge profile={p} onUpdate={update} onBack={() => setScreen('menu')} onBattle={(c) => startGame('custom', c.world, 0, null, undefined, undefined, { custom: c })} />;
  } else if (screen === 'reunion') {
    body = <Reunion name={p.name} onDone={() => goMenu(false)} />;
  } else if (screen === 'archive') {
    body = <Archive profile={p} onBack={() => setScreen('menu')} />;
  } else if (screen === 'party') {
    body = <PartyScreen profile={p} intent={partyIntent} onBack={() => { party.leave(); setPartyIntent(null); setScreen('menu'); }} onStart={startParty} />;
  } else if (screen === 'leaderboard') {
    body = <Leaderboard entries={leader} me={p.name} onBack={() => setScreen('menu')} />;
  } else if (screen === 'ending') {
    body = (
      <EndingChoice
        profile={p}
        onPick={(k) => { if (!runRef.current.kills && !runRef.current.dust) runRef.current = zeroRun(); startGame(k === 'grey' ? 'finale-grey' : 'finale-all', 11); }}
        onChapter2={() => startStory(12)}
        onBack={() => goMenu()}
      />
    );
  } else if (screen === 'ending2') {
    body = (
      <EndingChoice2
        profile={p}
        onPick={(k) => { runRef.current = zeroRun(); startGame(k === 'frost' ? 'finale-frost' : 'finale-release', 23); }}
        onChapter3={() => startStory(24)}
        onBack={() => goMenu()}
      />
    );
  } else if (screen === 'shop' && shopFor) {
    const next = WORLDS[shopFor.world + 1];
    body = (
      <Shop
        key={'shop' + shopFor.world}
        stardust={p.stardust} upgrades={p.upgrades} seconds={30} onBuy={buy} onDone={afterShop}
        plusOpen={plusOpen(p)} progress={p.progress}
        subtitle={`World ${shopFor.world + 1} · ${WORLDS[shopFor.world].name} cleared — the shop closes in 30 seconds.`}
        thought={next ? next.thought : undefined}
      />
    );
  } else if (screen === 'shopmenu') {
    body = (
      <Shop
        key="shopmenu" untimed stardust={p.stardust} upgrades={p.upgrades} seconds={0} onBuy={buy} onDone={() => setScreen('menu')}
        plusOpen={plusOpen(p)} progress={p.progress} subtitle="Spend Stardust any time. Upgrades are saved to your profile."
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
      {toast && (
        <div className="fade-up pointer-events-none fixed bottom-24 left-1/2 z-[70] -translate-x-1/2 rounded-xl border border-amber-300 bg-black/85 px-6 py-3 font-display text-lg font-black text-amber-300 shadow-[0_0_30px_rgba(255,210,63,0.6)]">
          {toast}
        </div>
      )}
      <AudioControl />
    </div>
  );
}

// keep tree-shaking honest for data used only in JSX-less helpers
void SHOP; void ENTITY; void FORGE_ALL;
