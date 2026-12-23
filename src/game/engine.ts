import { audio } from './audio';
import { drawCreature, hexA } from './creature';
import {
  ALL_DEFS, BossDef, ENTITY, FROST_SPIDER, GREY_SPIDER, RELEASER, STAR_INFO, STYLE_BONUS, STYLE_RANKS, STYLE_THRESH, Shape, Stance, TYRANTS, WORLDS,
} from './data';
import { GloryBuff, getSkin, gloryBuff, gloryTier } from './cosmetics';
import { CustomBoss, customDef } from './forgeworlds';
import { newHaz, updateHaz, runAttack, beginAttack, drawHazGround, drawHazItems } from './bossai';
import { initMech, updateMech, drawMechGround, drawMechItems } from './mechanics';
import {
  applySnapshot, banish, clientSmooth, cineUpdate, drawBossEntity, drawCine, drawStorm, drawTether, hostSnapshot, gridAnchors, netDestroy, netInit,
  newTether, skipCine, startCine, tetherPress, tetherRelease, tetherUpdate,
} from './engine2';
import { party } from './net';

const NO_BUFF: GloryBuff = { spd: 0, dmg: 0, cd: 0, dust: 0, hp: 0 };
const PVP_PROJ = 0.3, PVP_CRUSH = 0.34, PVP_HP = 140;
export const tyrantDef = (i: number): BossDef => (i === 9 ? ENTITY : TYRANTS[((i % 9) + 9) % 9]);
const bossBase = (i: number) => (i < 12 ? 500 + i * 220 : 2400 + (i - 12) * 150);

export type Mode = 'story' | 'endless' | 'tyrant' | 'finale-grey' | 'finale-all' | 'finale-frost' | 'finale-release' | 'rush12' | 'rush24' | 'tutorial' | 'pvp' | 'custom';

export interface GameConfig {
  mode: Mode;
  world: number; // 0-based
  star: number;
  tyrant: number;
  chaos: boolean;
  upgrades: Record<string, number>;
  skin: string;
  crown: boolean;
  hasSlash: boolean;
  hasBanish?: boolean;
  forge?: { core?: string; node?: string; trail?: string };
  prismatic?: boolean;
  net?: { role: 'host' | 'client' } | null;
  skipIntros?: boolean;
  pvp?: { teams: Record<string, number>; order: string[]; hazard: number } | null;
  custom?: CustomBoss | null;
  binary?: boolean;
}

export interface HudState {
  hp: number; maxHp: number; stance: Stance; lock: Stance | null;
  title: string; waveLabel: string; enemies: number; dust: number; score: number;
  ult: number; ultState: 'locked' | 'disabled' | 'charging' | 'ready';
  dash: number; dashOwned: boolean;
  bossName: string | null; bossHp: number;
  banner: { text: string; sub: string; key: number } | null;
  hazard: string | null; kills: number; combo: string | null;
  tutorial: null | { step: number; total: number; title: string; text: string; kind: 'task' | 'shop' | 'end'; progress: number };
  paused: boolean; state: 'playing' | 'won' | 'lost'; ultActive: boolean;
  style: { letter: string; idx: number; pct: number; bonus: number; label: string };
  tether: number; tetherOn: boolean; banishOwned: boolean; banish: number;
  pvp: null | { a: number; b: number; myTeam: number; count: number; down: boolean };
  cine: null | { kind: string }; silenced: boolean; party: number; down: boolean; rushTime: number | null; freeze: boolean; mechName: string | null; mechSub: string | null; isClient: boolean;
}

export interface EndResult {
  won: boolean; stardust: number; kills: number; bosses: number; detonations: number; slings: number; rushTime: number;
  time: number; wave: number; score: number; damageTaken: number; star: number; winner?: number;
}

interface Callbacks { onHud: (h: HudState) => void; onEnd: (r: EndResult) => void; }

const ARENA = 48;
const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wrapA = (a: number) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

type Kind = 'drifter' | 'swarmer' | 'shooter' | 'brute' | 'dummy' | 'boss';
const KINDS: Record<Exclude<Kind, 'boss'>, { hp: number; speed: number; dmg: number; r: number; val: number; shape: Shape; arms: number }> = {
  drifter: { hp: 30, speed: 5, dmg: 8, r: 1.3, val: 3, shape: 'orb', arms: 2 },
  swarmer: { hp: 12, speed: 7.5, dmg: 5, r: 0.9, val: 1.2, shape: 'spikes', arms: 6 },
  shooter: { hp: 24, speed: 4, dmg: 7, r: 1.2, val: 5, shape: 'eye', arms: 1 },
  brute: { hp: 100, speed: 3, dmg: 18, r: 2.2, val: 12, shape: 'maw', arms: 6 },
  dummy: { hp: 9999, speed: 0, dmg: 0, r: 1.6, val: 0, shape: 'shards', arms: 5 },
};

interface BossState {
  cd: number; ai: number; list: any[];
  cur: null | { type: any; t: number; dur: number; n: number; a: number; acc: number; done: boolean; d: any };
}
interface Enemy {
  [k: string]: any;
  id: number; kind: Kind; x: number; z: number; kx: number; kz: number; hp: number; max: number; r: number;
  speed: number; dmg: number; val: number; spawnT: number; atk: number; pulledT: number; flash: number;
  color: string; color2: string; shape: Shape; arms: number; boss?: BossState; def?: BossDef; hx: number; hz: number;
  wob: number; dead: boolean; name?: string;
}
interface Proj { [k: string]: any; x: number; z: number; vx: number; vz: number; r: number; dmg: number; life: number; friendly: boolean; color: string; dead?: boolean }
interface Orb { x: number; z: number; val: number; t: number; vx: number; vz: number; dead?: boolean }
interface Part { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; size: number; color: string }
interface Ring { x: number; z: number; r: number; max: number; t: number; dur: number; color: string }
interface Zone { [k: string]: any; x: number; z: number; r: number; t: number; dur: number; dmg: number; color: string }
interface FText { x: number; y: number; z: number; text: string; t: number; color: string; size: number }
interface Hole { x: number; z: number; t: number; life: number }

interface Theme { name: string; sky: [string, string]; accent: string; planet: string }

type Hazard = null | { type: 'pulsar' | 'nebula' | 'holes'; t: number; angle: number; holes: Hole[]; reroll: number };

const TUT_STEPS = [
  { title: 'Move through the void', text: 'Use W A S D to skate across the arena. The camera floats behind you.', kind: 'task' as const },
  { title: 'Turn the camera', text: 'Press Q / Z (or ← →) to rotate the camera. It also softly locks on to the nearest enemy.', kind: 'task' as const },
  { title: 'Multiplicity — White Hole', text: 'Press SPACE (or 1 / 2) to switch stance. In Multiplicity, hold J or left-click to blast rapid cosmic projectiles. Hit the dummies 10 times. (Stance: Space or 1 / 2.)', kind: 'task' as const },
  { title: 'Singularity — Black Hole', text: 'Switch to Singularity and HOLD J / click near the dummies. Enemies are dragged in and crushed. Pull a dummy for 2 seconds.', kind: 'task' as const },
  { title: 'Web-Tether', text: 'Press F or Right-Click to fire a cosmic silk tether. Near a boss, hazard or grid anchor you orbit it at high speed — release to SLINGSHOT. With only small enemies near, it yanks them together so Singularity can shred them. Try it now!', kind: 'task' as const },
  { title: 'The Spider Shop', text: 'After every world the Spider Shop opens for 30 seconds. Spend Stardust to buy abilities (Void Step dash, Starlight Mend) and upgrade every power. Upgrades are saved to your profile.', kind: 'shop' as const },
  { title: 'You are ready, Voidweaver', text: 'Chain clean stance swaps, Phase-Dashes and slingshots to rank your Style up to VOID-GOD (+50% Stardust). R = Spider Slash, E = The Banished (once unlocked), Shift = dash, P = pause.', kind: 'end' as const },
];

export class Engine {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  cfg: GameConfig;
  cb: Callbacks;
  W = 800; H = 600; dpr = 1; focal = 600;
  raf = 0; last = 0; running = false;
  keys = new Set<string>();
  mouseDown = false;
  t = 0; clock = 0;
  paused = false;
  state: 'playing' | 'won' | 'lost' = 'playing';
  endTimer = 0; ended = false;

  theme: Theme;
  starM: number; speedM: number; dmgM: number; rewardM: number;
  lock: Stance | null = null;
  worldBase: number;

  // player
  p: any = { x: 0, z: 0, vx: 0, vz: 0, hp: 100, max: 100, stance: 'S' as Stance, facing: 0, iframes: 0, swCd: 0, fireCd: 0, dashCd: 0, dashT: 0, dvx: 0, dvz: 0, walk: 0, moving: 0, channel: false, crushSnd: 0 };
  cam = { yaw: 0, manual: 0, x: 0, y: 7, z: 0, fx: 0, fz: 1, rx: 1, rz: 0, cp: Math.cos(0.32), sp: Math.sin(0.32) };
  lastPull = -99;
  pullingNow = 0;
  meter = 0;
  dust = 0;
  score = 0;
  stats = { kills: 0, bosses: 0, det: 0, dmgTaken: 0, sling: 0 };

  enemies: Enemy[] = [];
  projs: Proj[] = [];
  orbs: Orb[] = [];
  parts: Part[] = [];
  rings: Ring[] = [];
  zones: Zone[] = [];
  texts: FText[] = [];
  nextId = 1;

  // waves
  wave = 0; lastWave = 8; waveState: 'intro' | 'fight' | 'clear' = 'intro'; waveTimer = 1.5;
  queue: { kind: Exclude<Kind, 'boss' | 'dummy'> }[] = []; spawnT = 0;
  bossQueue: { def: BossDef; hpMul: number; x: number; z: number; story: number }[] = [];
  banner: { text: string; sub: string; key: number; t: number } | null = null;
  bannerKey = 0;
  hazard: Hazard = null;
  combo: { text: string; t: number } | null = null;

  shake = 0; flash = 0; hurtFlash = 0; detFlash = 0;
  ult = { active: false, t: 0, hit: false, rift: [] as number[], seeds: [] as number[] };
  hudT = 0;

  // ---- v3 systems
  haz: any = newHaz(); mech: any = null; mechWorld = 0; cine: any = null; camF: { x: number; z: number; d: number; h: number } | null = null;
  tether = newTether(); gridAnch = gridAnchors(); banishCd = 0; hitstop = 0; lastHS = 0; timeFreeze = 0; demo = false;
  style = 0; styleT = 0; rankIdx = 0; styleLabel = ''; lastNear = 0; lastSwap = -9; lastAtk = -9; swapChain = 0;
  hist: { x: number; z: number }[] = []; histT = 0; slick = false; invertPull = false; arenaR = 0; rushT = 0; usedLL = false;
  remotes: any[] = []; netT = 0; snap: any = null; netEnd: any = null; netHandler: any = null; myId = 'me'; pls: any[] = []; snapMeta: any = null; netSendT = 0;
  frostTrail: { x: number; z: number; t: number }[] = []; frostT = 0; bossIntroCount = 0; lastBossTempo = 0; musicBoss = '';

  stars: { a: number; e: number; s: number; tw: number }[] = [];
  tut = { step: 0, dist: 0, rot: 0, hitsM: 0, pullT: 0, det: 0, tethers: 0, px: 0, pz: 0, yaw: 0 };
  aim: Enemy | null = null;

  // projection scratch
  pa = { x: 0, y: 0, s: 0, d: 0 };
  pb = { x: 0, y: 0, s: 0, d: 0 };

  handlers: Array<[EventTarget, string, any]> = [];

  constructor(canvas: HTMLCanvasElement, cfg: GameConfig, cb: Callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.cfg = cfg;
    this.cb = cb;
    const si = STAR_INFO[clamp(cfg.star, 1, 4) - 1];
    this.starM = cfg.mode === 'tutorial' ? 1 : si.mult;
    this.speedM = cfg.mode === 'tutorial' ? 1 : si.speed;
    this.dmgM = Math.pow(this.starM, 0.85);
    this.rewardM = cfg.mode === 'tutorial' ? 0 : si.reward;

    // theme + base difficulty
    this.gb = cfg.mode === 'pvp' ? NO_BUFF : gloryBuff(cfg.skin);
    const w = clamp(cfg.world, 0, 29);
    this.mechWorld = w;
    const m0 = cfg.mode;
    this.worldBase = m0 === 'story' ? w : m0 === 'tyrant' ? 8 : m0 === 'custom' ? 4 + (cfg.custom?.tier || 2) * 4 : m0 === 'pvp' ? 8 : m0 === 'finale-frost' || m0 === 'finale-release' ? 16 : m0.startsWith('finale') ? 11 : 0;
    if (m0 === 'tyrant') {
      const d = tyrantDef(cfg.tyrant);
      this.theme = { name: `${d.name}, ${d.title}`, sky: ['#030007', d.color2 === '#000000' ? '#16161f' : d.color2], accent: d.color, planet: d.color2 };
    } else if (m0 === 'finale-grey') {
      this.theme = { name: 'The Grey Horizon', sky: ['#050507', '#2a2b33'], accent: '#c7c9d1', planet: '#555560' };
    } else if (m0 === 'finale-all') {
      this.theme = { name: 'The Twelve Thrones', sky: ['#000000', '#2a0a2a'], accent: '#ff5fd2', planet: '#552255' };
    } else if (m0 === 'finale-frost') {
      this.theme = { name: 'The Everfrost Web', sky: ['#021018', '#0a3a5a'], accent: '#aef0ff', planet: '#3a8aaa' };
      this.mech = initMech(this, 'iceslick');
    } else if (m0 === 'finale-release') {
      this.theme = { name: 'The Edge of Everything', sky: ['#000000', '#2a2208'], accent: '#fff4c8', planet: '#6a5a20' };
      this.mech = initMech(this, 'edge');
    } else if (m0 === 'pvp' || m0 === 'custom') {
      const hz = clamp(m0 === 'pvp' ? cfg.pvp?.hazard ?? 0 : cfg.custom?.world ?? 0, 0, 29); const H0 = WORLDS[hz];
      this.mechWorld = hz; this.theme = { name: H0.name, sky: H0.sky, accent: H0.accent, planet: H0.planet };
      this.mech = initMech(this, H0.mech);
      if (m0 === 'custom' && cfg.custom) customDef(cfg.custom);
    } else if (m0 === 'rush12' || m0 === 'rush24') {
      const W0 = WORLDS[0]; this.theme = { name: W0.name, sky: W0.sky, accent: W0.accent, planet: W0.planet };
    } else {
      const W0 = WORLDS[w];
      this.theme = { name: W0.name, sky: W0.sky, accent: W0.accent, planet: W0.planet };
      this.mech = initMech(this, W0.mech);
    }
    if (cfg.net) this.myId = cfg.net.role === 'host' ? 'host' : (party.peer?.id || 'me');

    // lock for 3-star restriction
    if (cfg.star === 3 && cfg.mode !== 'tutorial' && cfg.mode !== 'endless') {
      if (cfg.mode === 'story') this.lock = WORLDS[w].lock;
      else if (cfg.mode === 'tyrant') this.lock = tyrantDef(cfg.tyrant).lock || 'S';
      else if (cfg.mode.startsWith('rush')) this.lock = WORLDS[0].lock;
      else this.lock = cfg.mode === 'finale-grey' || cfg.mode === 'finale-frost' ? 'S' : 'M';
    }
    if (this.lock) this.p.stance = this.lock;

    this.p.max = Math.round((100 + 20 * this.lv('plating') + 45 * this.lv('ascend')) * (1 + this.gb.hp));
    if (cfg.mode === 'pvp') this.p.max = PVP_HP;
    this.p.hp = this.p.max;
    if (cfg.mode === 'pvp' && cfg.pvp) { const sp = this.pvpSpawn(this.myId); this.p.x = sp.x; this.p.z = sp.z; this.cam.yaw = Math.atan2(-sp.x, -sp.z); }
    if (cfg.binary && cfg.mode !== 'pvp' && !(cfg.net?.role === 'client')) this.twin = { id: this.myId, name: 'Her Light', x: -4, z: 0, vx: 0, vz: 0, facing: 0, stance: 'S', walk: 0, moving: 0, iframes: 0, channel: false, fireCd: 0, aim: 0, dmgMul: 0.55, crushSnd: 0 };
    for (let i = 0; i < 380; i++) this.stars.push({ a: rnd(-Math.PI, Math.PI), e: rnd(-0.9, 1.5), s: rnd(0.5, 2.1), tw: rnd(0, TAU) });
    if (cfg.mode === 'pvp') { this.waveState = 'intro'; this.wave = 1; this.startWave(1); this.waveTimer = 99; }
    else if (cfg.mode === 'tutorial') {
      this.enemies = [];
      [[0, 20], [-11, 24], [11, 24]].forEach(([x, z]) => this.addDummy(x, z));
      this.waveState = 'fight';
      this.wave = 0;
    } else {
      this.startWave(1);
      const intro = cfg.mode === 'story' && !cfg.net && !cfg.skipIntros;
      if (intro) startCine(this, 'world');
      if (cfg.mode.startsWith('rush') && !cfg.net) this.startStorm();
    }
    this.setup();
    netInit(this);
  }

  lv(id: string) { return this.cfg.upgrades[id] || 0; }
  gb: GloryBuff = NO_BUFF;
  twin: any = null; twinA = 0;
  pvpWinner: number | null = null; pvpOver = false; pvpS = { count: 3.4 }; pvpInfo: any = null;
  wires: any[] = []; wireOn = false;
  get isPvp() { return this.cfg.mode === 'pvp'; }
  get cdMult() { return (1 - 0.06 * this.lv('chrono')) * (this.cfg.skin === 'grey' ? 0.8 : 1) * (1 - this.gb.cd); }
  get ultEnabled() { return this.cfg.hasSlash && this.cfg.star < 4 && this.cfg.mode !== 'tutorial'; }
  get isClient() { return this.cfg.net?.role === 'client'; }
  get isHost() { return this.cfg.net?.role === 'host'; }
  get dmgBonus() { return (this.cfg.star >= 3 ? 1 + 0.15 * this.lv('crownres') : 1) * (1 + this.gb.dmg); }

  // ------------------------------------------------------------ setup
  setup() {
    const on = (t: EventTarget, ev: string, fn: any, opt?: any) => { t.addEventListener(ev, fn, opt); this.handlers.push([t, ev, fn]); };
    on(window, 'keydown', (e: KeyboardEvent) => this.keyDown(e));
    on(window, 'keyup', (e: KeyboardEvent) => { this.keys.delete(e.code); if (e.code === 'KeyF') this.tetherRel(); });
    on(window, 'blur', () => { this.keys.clear(); this.mouseDown = false; if (!this.paused && this.state === 'playing') this.setPaused(true); });
    on(window, 'mouseup', (e: MouseEvent) => { this.mouseDown = false; if (e.button === 2) this.tetherRel(); });
    on(window, 'resize', () => this.resize());
    on(this.canvas, 'mousedown', (e: MouseEvent) => {
      audio.resumeMusic();
      if (this.cine) { skipCine(this); return; }
      if (e.button === 0) this.mouseDown = true;
      if (e.button === 2) tetherPress(this);
    });
    on(this.canvas, 'contextmenu', (e: Event) => e.preventDefault());
    this.resize();
    audio.resumeMusic();
    this.syncMusic();
  }

  syncMusic() {
    const boss = this.enemies.some((e) => e.kind === 'boss');
    const b = this.enemies.find((e) => e.kind === 'boss' && !e.dead);
    if (boss && b?.def) audio.setBoss(Math.max(0, ALL_DEFS.findIndex((d) => d.id === b.def!.id)));
    audio.setMood(boss ? 'boss' : 'battle', (this.worldBase * 5) % 12 - 5);
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.W = Math.max(320, r.width);
    this.H = Math.max(240, r.height);
    this.canvas.width = Math.floor(this.W * this.dpr);
    this.canvas.height = Math.floor(this.H * this.dpr);
    this.focal = Math.min(this.H * 0.95, this.W * 0.8);
  }

  start() {
    this.running = true;
    this.last = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.clock += dt;
      if (!this.paused) this.update(dt);
      this.render();
      this.hudT -= dt;
      if (this.hudT <= 0) { this.hudT = 0.07; this.cb.onHud(this.buildHud()); }
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  destroy() {
    this.running = false;
    netDestroy(this);
    cancelAnimationFrame(this.raf);
    this.handlers.forEach(([t, ev, fn]) => t.removeEventListener(ev, fn));
    this.handlers = [];
  }

  setPaused(v: boolean) { this.paused = v; if (v) { this.keys.clear(); this.mouseDown = false; } this.cb.onHud(this.buildHud()); }

  tetherRel() { tetherRelease(this); }
  skipCutscene() { skipCine(this); }
  keyDown(e: KeyboardEvent) {
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault();
    audio.resumeMusic();
    if (this.cine) { if (!e.repeat && (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape')) skipCine(this); return; }
    if (e.repeat) { this.keys.add(e.code); return; }
    this.keys.add(e.code);
    if (e.code === 'Escape' || e.code === 'KeyP') { if (this.state === 'playing') this.setPaused(!this.paused); return; }
    if (this.paused || this.state !== 'playing' || this.ult.active) return;
    if (e.code === 'Space') this.toggleStance();
    else if (e.code === 'Digit1') this.setStance('S');
    else if (e.code === 'Digit2') this.setStance('M');
    else if (e.code === 'KeyR') this.tryUlt();
    else if (e.code === 'KeyF') tetherPress(this);
    else if (e.code === 'KeyE' && this.cfg.hasBanish) { if (this.isClient) this.clientBanish(); else banish(this); }
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.tryDash();
  }
  clientBanish() {
    if (this.banishCd > 0) return; const t = this.aim; if (!t) return; this.banishCd = 11; audio.play('banish'); party.sendHost({ t: 'ev', k: 'banish', id: t.id });
  }

  advanceTutorial() {
    if (this.cfg.mode !== 'tutorial') return;
    this.tut.step = Math.min(TUT_STEPS.length - 1, this.tut.step + 1);
    this.tut.hitsM = 0; this.tut.pullT = 0; this.tut.det = 0; this.tut.tethers = 0; this.tut.dist = 0; this.tut.rot = 0;
    audio.play('buy');
  }

  // ------------------------------------------------------------ difficulty helpers
  diffW() {
    if (this.cfg.mode === 'endless') return this.wave * 0.3;
    if (this.cfg.mode === 'story') return this.worldBase + this.wave * 0.04;
    return this.worldBase;
  }
  hpScale() { const d = this.diffW(); return (1 + (d <= 11 ? d * 0.3 : 3.3 + (d - 11) * 0.14)) * this.starM; }
  dmgScale() { const d = this.diffW(); return (1 + (d <= 11 ? d * 0.09 : 0.99 + (d - 11) * 0.04)) * this.dmgM; }

  // ------------------------------------------------------------ waves
  setMechWorld(i: number) {
    this.mechWorld = i; const W0 = WORLDS[i];
    this.theme = { name: W0.name, sky: W0.sky, accent: W0.accent, planet: W0.planet };
    this.mech = initMech(this, W0.mech); this.haz = newHaz(); this.arenaR = 0;
    if (this.cfg.star === 3 && this.cfg.mode.startsWith('rush')) { this.lock = W0.lock; this.p.stance = W0.lock; }
  }
  startWave(n: number) {
    this.wave = n;
    this.waveState = 'intro';
    this.waveTimer = 2.0;
    this.queue = [];
    this.bossQueue = [];
    const m = this.cfg.mode;
    const w = this.worldBase;
    let text = '', sub = '';
    if (m === 'story') {
      this.lastWave = 8;
      if (n <= 7) {
        text = `WAVE ${n} / 7`; sub = `World ${w + 1} · ${this.theme.name}`;
        const count = Math.min(30, Math.round(5 + n * 1.8 + Math.min(w, 11) * 0.7 + Math.max(0, w - 11) * 0.5));
        this.fillQueue(count, n, w);
      } else {
        text = 'BOSS'; sub = WORLDS[w].boss.name + ' — ' + WORLDS[w].boss.title;
        this.bossQueue.push({ def: WORLDS[w].boss, hpMul: 1, x: 0, z: 22, story: w });
        for (let i = 0; i < 3; i++) this.queue.push({ kind: 'drifter' });
      }
    } else if (m === 'endless') {
      this.lastWave = 99999;
      if ((n - 1) % 10 === 0) this.setMechWorld(((n - 1) / 10) % 24);
      if (n % 10 === 0) {
        const bi = (n / 10 - 1) % 24;
        text = 'ABYSSAL BOSS'; sub = WORLDS[bi].boss.name;
        this.bossQueue.push({ def: WORLDS[bi].boss, hpMul: 0.5 + n * 0.03, x: 0, z: 22, story: bi });
        for (let i = 0; i < 3; i++) this.queue.push({ kind: 'shooter' });
      } else {
        text = `LOOP WAVE ${n}`; sub = 'The Abyss feeds';
        this.fillQueue(Math.min(34, Math.round(6 + n * 1.4)), Math.min(7, 1 + Math.floor(n / 2)), n * 0.3);
      }
    } else if (m === 'tyrant') {
      this.lastWave = 1;
      const d = tyrantDef(this.cfg.tyrant);
      text = d.name.toUpperCase(); sub = d.title;
      this.bossQueue.push({ def: d, hpMul: 1, x: 0, z: 24, story: -1 });
    } else if (m === 'pvp') {
      this.lastWave = 1; const o = this.cfg.pvp; const a = o ? o.order.filter((id) => (o.teams[id] ?? 0) === 0).length : 1; const b = o ? o.order.length - a : 1;
      text = 'SINGULARITY DUEL'; sub = `${a}v${b} · ${this.theme.name}`;
    } else if (m === 'custom') {
      this.lastWave = 1; const cd = customDef(this.cfg.custom!);
      text = cd.name.toUpperCase(); sub = 'The Forge of Worlds';
      this.bossQueue.push({ def: cd, hpMul: 1, x: 0, z: 24, story: -1 });
    } else if (m === 'finale-grey') {
      this.lastWave = 1;
      text = 'THE GREY HOLE SPIDER'; sub = GREY_SPIDER.title;
      this.bossQueue.push({ def: GREY_SPIDER, hpMul: 1, x: 0, z: 24, story: -1 });
    } else if (m === 'finale-frost') {
      this.lastWave = 1; text = 'SPIDER OF EVERFROST'; sub = FROST_SPIDER.title;
      this.bossQueue.push({ def: FROST_SPIDER, hpMul: 1, x: 0, z: 24, story: -1 });
    } else if (m === 'finale-release') {
      this.lastWave = 1; text = 'THE RELEASER (1% POWER)'; sub = RELEASER.title;
      this.bossQueue.push({ def: RELEASER, hpMul: 1, x: 0, z: 24, story: -1 });
    } else if (m === 'finale-all') {
      this.lastWave = 1;
      text = 'ALL TWELVE'; sub = 'Every boss. One arena. No mercy.';
      WORLDS.slice(0, 12).forEach((wd, i) => {
        const a = (i / 12) * TAU;
        this.bossQueue.push({ def: wd.boss, hpMul: 0.4, x: Math.sin(a) * 30, z: Math.cos(a) * 30, story: i });
      });
    } else if (m === 'rush12' || m === 'rush24') {
      const len = m === 'rush12' ? 12 : 24;
      this.lastWave = len;
      const wi = n - 1;
      this.setMechWorld(wi);
      text = `BOSS ${n} / ${len}`; sub = WORLDS[wi].boss.name + ' — ' + WORLDS[wi].boss.title;
      this.bossQueue.push({ def: WORLDS[wi].boss, hpMul: 0.7, x: 0, z: 22, story: wi });
    }
    this.banner = { text, sub, key: ++this.bannerKey, t: 2.4 };
    if (!(this.cfg.mode.startsWith('rush') && n === 1)) audio.play(this.bossQueue.length ? 'boss' : 'wave');
  }

  startStorm() {
    const len = this.cfg.mode === 'rush12' ? 12 : 24;
    this.waveState = 'intro'; this.waveTimer = 99; this.banner = null;
    startCine(this, 'storm', { n: len, defs: WORLDS.slice(0, len).map((w) => w.boss), short: false });
  }
  afterStorm() { this.waveTimer = 0.3; }

  fillQueue(count: number, n: number, w: number) {
    const weights: [Exclude<Kind, 'boss' | 'dummy'>, number][] = [
      ['drifter', 5],
      ['swarmer', n >= 2 ? 3 : 1],
      ['shooter', n >= 3 ? 2 + w * 0.1 : n === 2 ? 1 : 0],
      ['brute', n >= 5 ? 1 + (n - 5) * 0.6 : 0],
    ];
    const total = weights.reduce((s, x) => s + x[1], 0);
    for (let i = 0; i < count; i++) {
      let r = Math.random() * total;
      for (const [k, wt] of weights) { r -= wt; if (r <= 0) { this.queue.push({ kind: k }); break; } }
    }
  }

  spawnPoint(minFromPlayer = 16) {
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * TAU;
      const x = Math.sin(a) * (ARENA - 3), z = Math.cos(a) * (ARENA - 3);
      if (Math.hypot(x - this.p.x, z - this.p.z) > minFromPlayer) return { x, z };
    }
    return { x: -this.p.x * 0.8, z: -this.p.z * 0.8 };
  }

  makeEnemy(kind: Exclude<Kind, 'boss'>, x: number, z: number): Enemy {
    const k = KINDS[kind];
    const hp = k.hp * this.hpScale();
    const accent = this.theme.accent;
    const colors: Record<string, [string, string]> = {
      drifter: [accent, '#1a0a2a'], swarmer: ['#ffd2f0', '#2a0a20'], shooter: ['#ff5577', '#2a0610'], brute: ['#ff9a3c', '#2a1204'], dummy: ['#7fe9ff', '#06222a'],
    };
    return {
      id: this.nextId++, kind, x, z, kx: 0, kz: 0, hp, max: hp, r: k.r, speed: k.speed * this.speedM * (1 + this.diffW() * 0.015),
      dmg: k.dmg * this.dmgScale(), val: k.val, spawnT: kind === 'dummy' ? 0 : 0.9, atk: 1 + Math.random(), pulledT: -99, flash: 0,
      color: colors[kind][0], color2: colors[kind][1], shape: k.shape, arms: k.arms, hx: x, hz: z, wob: Math.random() * 10, dead: false,
    };
  }

  addDummy(x: number, z: number) {
    const e = this.makeEnemy('dummy', x, z);
    this.enemies.push(e);
  }

  multiBoss() { return this.cfg.mode === 'finale-all'; }
  spawnBoss(q: { def: BossDef; hpMul: number; x: number; z: number; story: number }) {
    const d = q.def;
    let base: number;
    const m = this.cfg.mode;
    if (m === 'tyrant') base = d.id === 't10' ? 2600 : 1500;
    else if (m === 'finale-grey') base = 1500;
    else if (m === 'finale-frost') base = 2400;
    else if (m === 'finale-release') base = 3400;
    else if (m === 'custom') base = 3000;
    else if (m === 'finale-all') base = 500 + q.story * 220;
    else if (m === 'endless') base = 600 + this.wave * 40;
    else if (m.startsWith('rush')) base = bossBase(q.story);
    else base = bossBase(this.worldBase);
    const partyMul = 1 + 0.55 * this.remotes.length;
    const hp = base * d.hp * q.hpMul * this.starM * partyMul;
    const dmg = (13 + Math.min(this.diffW(), 11) * 0.8 + Math.max(0, this.diffW() - 11) * 0.35) * this.dmgM;
    const e: Enemy = {
      id: this.nextId++, kind: 'boss', x: q.x, z: q.z, kx: 0, kz: 0, hp, max: hp, r: d.size, speed: d.speed * this.speedM, dmg,
      val: (m === 'custom' ? 260 : m === 'tyrant' ? 600 : m.startsWith('finale-') && m !== 'finale-all' ? 800 : m === 'finale-all' ? 80 : m === 'endless' ? 150 + this.wave * 5 : m.startsWith('rush') ? 160 + q.story * 20 : 120 + this.worldBase * 25),
      spawnT: 1.4, atk: 1.5, pulledT: -99, flash: 0, color: d.color, color2: d.color2, shape: d.shape, arms: d.arms, def: d, hx: q.x, hz: q.z, wob: Math.random() * 10, dead: false, name: d.name,
      boss: { cd: 2 + Math.random(), ai: Math.floor(Math.random() * d.attacks.length), list: d.attacks, cur: null },
      vis: { a: 1, u: 1, y: 0, s: 1 }, banImm: 0, frozenT: 0,
    };
    this.enemies.push(e);
    this.shake = Math.max(this.shake, 0.4);
    if (!this.multiBoss() && !this.cfg.net && this.cfg.mode !== 'tutorial' && !this.cfg.skipIntros) {
      e.spawnT = 99; this.bossIntroCount++;
      const ent = m.startsWith('rush') && q.story === 0 ? 'slam' : d.entrance;
      e.def = { ...d, entrance: ent } as BossDef;
      this.p.vx = 0; this.p.vz = 0;
      this.syncMusicLight(true);
      startCine(this, 'boss', { boss: e, short: m.startsWith('rush') && q.story > 0 });
    }
  }

  // ------------------------------------------------------------ input actions
  toggleStance() { this.setStance(this.p.stance === 'S' ? 'M' : 'S'); }

  setStance(s: Stance) {
    const p = this.p;
    if (this.state !== 'playing' || this.paused || this.cine) return;
    if (p.stance === s) return;
    if (this.lock) { audio.play('deny'); this.pushText(p.x, 3.5, p.z, `LOCKED: ${this.lock === 'S' ? 'SINGULARITY' : 'MULTIPLICITY'}`, '#ff8080', 1); return; }
    if (p.swCd > 0) return;
    p.stance = s;
    p.swCd = 0.25 * this.cdMult;
    audio.play('switch');
    this.burst(p.x, 1.4, p.z, 14, s === 'S' ? '#b36bff' : '#ffffff', 10, 0.35);
    const now = this.t;
    if (now - this.lastAtk < 2.5 && now - this.lastSwap > 0.35) {
      this.swapChain = now - this.lastSwap < 3.5 ? this.swapChain + 1 : 1;
      this.addStyle(4 + this.swapChain * 1.6, this.swapChain > 1 ? `STANCE CHAIN ×${this.swapChain}` : 'CLEAN SWAP');
    } else if (now - this.lastSwap < 0.35) this.swapChain = 0;
    this.lastSwap = now;
  }

  // ---- style meter D → C → B → A → S → VOID-GOD
  addStyle(n: number, label = '') {
    if (this.state !== 'playing' || this.cfg.mode === 'tutorial' || this.demo) return;
    this.style = Math.min(230, this.style + n); this.styleT = 0;
    if (label) { this.styleLabel = label; if (n >= 3 && !this.cine) this.combo = { text: `${label}  +${Math.round(n)}`, t: 1.0 }; }
    this.refreshRank();
  }
  styleHit(mult: number) { this.style *= mult; this.swapChain = 0; this.refreshRank(); }
  refreshRank() {
    let idx = 0; for (let i = 0; i < STYLE_THRESH.length; i++) if (this.style >= STYLE_THRESH[i]) idx = i;
    if (idx !== this.rankIdx) { const up = idx > this.rankIdx; this.rankIdx = idx; audio.setIntensity(idx); if (up) { audio.play('rank'); this.pushText(this.p.x, 5, this.p.z, STYLE_RANKS[idx] === 'VOID-GOD' ? 'VOID-GOD!!' : `STYLE ${STYLE_RANKS[idx]}`, idx >= 5 ? '#ff5fd2' : '#ffd23f', 1.6); } }
  }
  hitStop(d: number) { if (this.t - this.lastHS > 0.1) { this.hitstop = Math.max(this.hitstop, d); this.lastHS = this.t; } }
  sparks(x: number, z: number, color: string, n = 6) {
    for (let i = 0; i < n; i++) { if (this.parts.length > 800) return; const a = Math.random() * TAU, s = rnd(10, 26); this.parts.push({ x, y: 1.4, z, vx: Math.cos(a) * s, vy: rnd(1, 8), vz: Math.sin(a) * s, life: rnd(0.15, 0.4), max: 0.4, size: rnd(0.12, 0.3), color: i % 3 === 0 ? '#ffffff' : color }); }
    if (Math.random() < 0.5) audio.play('spark');
  }
  trailColor(): string {
    const f = this.cfg.forge?.trail; if (f === 'rainbow') return hsl2hex((this.clock * 120) % 360);
    if (f) return f; if (gloryTier(this.cfg.skin) >= 0) return getSkin(this.cfg.skin).ring;
    return this.cfg.skin === 'everfrost' ? '#7fe0ff' : this.cfg.skin === 'grey' ? '#d4d6dd' : '#b36bff';
  }
  audioPlay(n: any) { audio.play(n); }
  audioImpact() { audio.rumble('impact'); }
  audioFreeze() { audio.rumble('freeze'); }
  audioBossStop() { audio.setMood('off'); }
  audioBossCue() { if (this.enemies.filter((e) => e.kind === 'boss').length < 3) audio.play('pulse'); }
  audioBeam() { const n = performance.now(); if (n - (this.beamSnd || 0) > 350) { this.beamSnd = n; audio.play('beam'); } }
  beamSnd = 0;
  allPlayers(): any[] { return this.isClient ? [this.p] : [...(this.p.dead ? [] : [this.p]), ...this.remotes.filter((r) => !r.dead)]; }
  nearest(x: number, z: number): any {
    let best: any = this.p, bd = Math.hypot(this.p.x - x, this.p.z - z) + (this.p.hp <= 0 ? 999 : 0);
    for (const r of this.remotes) { if (r.dead) continue; const d = Math.hypot(r.x - x, r.z - z); if (d < bd) { bd = d; best = r; } }
    return best;
  }
  takenMul() { return (this.mechWorld >= 12 || this.cfg.mode.startsWith('rush') || this.cfg.mode === 'finale-frost' || this.cfg.mode === 'finale-release') ? 1 - 0.1 * this.lv('cradle') : 1; }
  hurtPl(pl: any, dmg: number, ifr = 0.5) {
    if (this.demo || this.cine) return;
    if (pl === this.p) { this.hurt(dmg, ifr); return; }
    if (pl.iframes > 0 || pl.dead) return;
    pl.hp -= dmg * this.takenMul(); pl.iframes = ifr;
    this.burst(pl.x, 1.4, pl.z, 10, '#ff5577', 8, 0.3);
    if (pl.hp <= 0) { pl.hp = 0; pl.dead = true; this.pushText(pl.x, 4, pl.z, `${pl.name} IS DOWN`, '#ff8080', 1.4); }
  }
  hitP(pl: any, dmg: number, ifr = 0.5) { this.hurtPl(pl, dmg, ifr); }
  harmE(e: any, amt: number) { if (e.dead || e.dying || e.spawnT > 0 || e.kind === 'dummy') return; e.hp -= amt; e.flash = 0.05; if (e.hp <= 0) this.killOrDie(e); }
  rewindPlayer(pl: any) {
    const h = pl.hist; if (!h || !h.length) return; const to = h[0];
    this.burst(pl.x, 1.4, pl.z, 20, '#ffb347', 14, 0.4); pl.x = to.x; pl.z = to.z; if (pl.vx !== undefined) { pl.vx = 0; pl.vz = 0; }
    this.burst(pl.x, 1.4, pl.z, 20, '#ffffff', 14, 0.4); pl.slowM = 0.6; this.pushText(pl.x, 4, pl.z, 'REWOUND', '#ffb347', 1.2); audio.play('freeze');
  }
  wallBlocks(x1: number, z1: number, x2: number, z2: number) {
    for (const w of this.haz.walls) { if (w.t < w.rise) continue; const d1 = (x1 - w.x1) * (w.z2 - w.z1) - (z1 - w.z1) * (w.x2 - w.x1), d2 = (x2 - w.x1) * (w.z2 - w.z1) - (z2 - w.z1) * (w.x2 - w.x1); if (d1 * d2 < 0) return true; }
    return false;
  }
  drawCloneSprite(x: number, y: number, r: number, color: string, flash: number) { drawCreature(this.ctx, x, y, r, color, '#10001a', 'spider', 8, this.clock, 0.9, flash); }
  updateMechDemo(dt: number) { this.demo = true; this.clockT += dt; if (this.mech) updateMech(this, dt); updateHaz(this, dt); this.demo = false; }
  clockT = 0;
  hudWaveLabel() { const m = this.cfg.mode; return m === 'story' ? (this.wave <= 7 ? `WAVE ${this.wave}/7` : 'BOSS WAVE') : m === 'endless' ? `WAVE ${this.wave}` : m === 'tutorial' ? '' : m.startsWith('rush') ? `BOSS ${this.wave}/${this.lastWave}` : m === 'pvp' ? 'FIRST TEAM STANDING' : 'BOSS FIGHT'; }
  hudTitle() { const m = this.cfg.mode; return m === 'story' ? `WORLD ${this.worldBase + 1} · ${this.theme.name}` : m === 'endless' ? 'ABYSSAL LOOP' : m === 'tutorial' ? 'TRAINING VOID' : m.startsWith('rush') ? 'PANTHEON OF THE SINGULARITY' : m === 'pvp' ? `SINGULARITY DUEL · ${this.theme.name}` : m === 'custom' ? `FORGE OF WORLDS · ${this.cfg.custom?.name || 'Custom Boss'}` : this.theme.name; }

  tryDash() {
    const p = this.p;
    const l = this.lv('dash');
    if (l <= 0) { audio.play('deny'); this.pushText(p.x, 3.5, p.z, 'Buy Void Step in the Shop', '#ffd23f', 1); return; }
    if (p.dashCd > 0) return;
    let ix = 0, iz = 0;
    const { fx, fz, rx, rz } = this.cam;
    if (this.keys.has('KeyW')) { ix += fx; iz += fz; }
    if (this.keys.has('KeyS')) { ix -= fx; iz -= fz; }
    if (this.keys.has('KeyD')) { ix += rx; iz += rz; }
    if (this.keys.has('KeyA')) { ix -= rx; iz -= rz; }
    const m = Math.hypot(ix, iz);
    if (m < 0.01) { ix = Math.sin(p.facing); iz = Math.cos(p.facing); } else { ix /= m; iz /= m; }
    if (this.tether.on) tetherRelease(this);
    const ph = this.lv('phase');
    p.dashT = 0.2; p.dvx = ix * 60; p.dvz = iz * 60; p.iframes = Math.max(p.iframes, 0.35 + 0.07 * ph); p.dashIf = 0.35 + 0.07 * ph;
    p.dashCd = (5 - 0.7 * l - 0.45 * ph) * this.cdMult;
    audio.play('dash');
    const tc = this.trailColor();
    this.burst(p.x, 1.2, p.z, 20, tc, 12, 0.3);
    const danger = this.projs.some((q) => !q.friendly && !q.dead && Math.hypot(q.x - p.x, q.z - p.z) < 7.5)
      || this.zones.some((z) => z.t >= 0 && z.dur - z.t < 0.6 && Math.hypot(p.x - z.x, p.z - z.z) < z.r + 3.5)
      || this.haz.shocks.some((s: any) => Math.abs(Math.hypot(p.x - s.x, p.z - s.z) - s.r) < 8)
      || this.haz.clones.some((c: any) => Math.hypot(c.x - p.x, c.z - p.z) < 12)
      || this.enemies.some((e) => !e.dead && e.kind !== 'dummy' && e.spawnT <= 0 && Math.hypot(e.x - p.x, e.z - p.z) < e.r + 3);
    if (danger) this.addStyle(13 * (1 + 0.2 * ph), 'PHASE-DASH');
  }

  tryUlt() {
    if (!this.ultEnabled) { audio.play('deny'); return; }
    if (this.meter < 100) { audio.play('deny'); return; }
    this.meter = 0;
    this.ult.active = true; this.ult.t = 0; this.ult.hit = false;
    this.ult.rift = [];
    let x = 0;
    for (let i = 0; i <= 26; i++) { x += rnd(-0.06, 0.06); x = clamp(x, -0.28, 0.28); this.ult.rift.push(x); }
    this.ult.seeds = Array.from({ length: 40 }, () => Math.random());
    audio.play('slash');
  }

  // ------------------------------------------------------------ damage & helpers
  hurt(dmg: number, ifr = 0.5) {
    const p = this.p;
    if (this.demo || this.cine || this.isClient) return;
    if (p.iframes > 0 || this.state !== 'playing' || this.ult.active) {
      if (p.dashIf > 0 && p.iframes > 0 && this.t - this.lastNear > 0.3) { this.lastNear = this.t; this.addStyle(9 * (1 + 0.2 * this.lv('phase')), 'NEAR MISS'); }
      return;
    }
    dmg *= this.takenMul();
    p.hp -= dmg;
    p.iframes = ifr;
    this.stats.dmgTaken += dmg;
    this.shake = Math.max(this.shake, 0.35);
    this.hurtFlash = 1;
    this.styleHit(0.55);
    audio.play('hurt');
    this.burst(p.x, 1.4, p.z, 12, '#ff5577', 8, 0.3);
    if (p.hp <= 0 && this.isPvp) {
      p.hp = 0; p.dead = true; p.dashT = 0; this.burst(p.x, 1.4, p.z, 70, '#b36bff', 24, 0.5); this.pushText(p.x, 4, p.z, 'ELIMINATED', '#ff8080', 1.6); audio.play('lose'); return;
    }
    if (p.hp <= 0 && this.cfg.mode !== 'tutorial') {
      if (this.lv('lastlight') > 0 && !this.usedLL) {
        this.usedLL = true; p.hp = p.max * 0.5; p.iframes = 2; this.flash = 0.8; this.shake = 1;
        this.rings.push({ x: p.x, z: p.z, r: 1, max: 30, t: 0, dur: 0.8, color: '#ffe27a' }); this.burst(p.x, 1.5, p.z, 80, '#ffe27a', 30, 0.6);
        for (const e of this.enemies) if (!e.dead && e.kind !== 'boss') { const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < 30) { e.kx += (e.x - p.x) / (d || 1) * 60; e.kz += (e.z - p.z) / (d || 1) * 60; } }
        this.combo = { text: 'LAST LIGHT', t: 2 }; audio.play('win'); return;
      }
      p.hp = 0;
      this.state = 'lost';
      this.endTimer = 2;
      audio.play('lose');
      this.burst(p.x, 1.4, p.z, 80, '#b36bff', 24, 0.5);
    } else if (p.hp <= 0) p.hp = p.max;
  }

  damageEnemy(e: Enemy, amt: number, sound = true) {
    if (e.dead || e.dying || e.spawnT > 0) return;
    e.flash = 0.1;
    if (e.kind === 'dummy') { return; }
    e.hp -= amt;
    this.addStyle(Math.min(amt, 40) * 0.012);
    if (!this.ult.active) this.meter = Math.min(100, this.meter + Math.min(amt, 60) * 0.05);
    if (sound) audio.play(e.kind === 'boss' ? 'bossHit' : 'hit');
    if (e.hp <= 0) this.killOrDie(e);
  }

  killOrDie(e: Enemy) {
    if (e.dead || e.dying) return;
    if (e.kind === 'boss' && !this.multiBoss() && !this.cfg.net && this.cfg.mode !== 'tutorial' && !this.cfg.skipIntros) {
      e.dying = true; e.hp = 0;
      this.haz = newHaz(); this.zones = []; this.projs = this.projs.filter((q) => q.friendly && false); this.tether.on = false; this.p.tetherLock = false;
      startCine(this, 'death', { boss: e });
      return;
    }
    this.kill(e);
  }

  kill(e: Enemy, infinite = false) {
    if (e.dead) return;
    e.dead = true;
    this.stats.kills++;
    const boss = e.kind === 'boss';
    if (boss) this.stats.bosses++;
    const siphon = 1 + 0.1 * this.lv('siphon');
    const crownB = this.cfg.star >= 3 ? 1 + 0.1 * this.lv('crownres') : 1;
    const val = e.val * (1 + Math.min(this.diffW(), 14) * 0.12) * this.rewardM * (this.cfg.chaos ? 1.35 : 1) * siphon * crownB * (1 + this.gb.dust) * (1 + STYLE_BONUS[this.rankIdx]);
    const n = boss ? 14 : e.kind === 'brute' ? 3 : e.kind === 'swarmer' ? 1 : 2;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      this.orbs.push({ x: e.x, z: e.z, val: val / n, t: 0, vx: Math.sin(a) * rnd(4, 12), vz: Math.cos(a) * rnd(4, 12) });
    }
    this.score += Math.round(e.max * 0.1 + (boss ? 500 : 10));
    this.burst(e.x, 1.5, e.z, boss ? 120 : 22, e.color, boss ? 30 : 14, boss ? 0.6 : 0.35);
    this.rings.push({ x: e.x, z: e.z, r: 1, max: e.r * 2.5, t: 0, dur: 0.4, color: e.color });
    audio.play('kill');
    if (!boss) this.hitStop(0.03);
    if (infinite) this.pushText(e.x, 3 + e.r, e.z, '∞', '#ffffff', 3);
    if (boss) { this.shake = Math.max(this.shake, 0.9); this.flash = 0.6; this.combo = { text: `${e.name} DEFEATED`, t: 2.5 }; }
    const mend = this.lv('mend');
    if (mend > 0) this.p.hp = Math.min(this.p.max, this.p.hp + 1.2 * mend);
    this.addStyle(boss ? 25 : e.kind === 'brute' ? 4 : 1.5);
    if (!this.ult.active) this.meter = Math.min(100, this.meter + (boss ? 25 : 2));
  }

  eproj(x: number, z: number, ang: number, speed: number, dmg: number) {
    this.projs.push({ x, z, vx: Math.sin(ang) * speed * this.speedM, vz: Math.cos(ang) * speed * this.speedM, r: 0.7, dmg, life: 5, friendly: false, color: '#ff5577' });
  }

  burst(x: number, y: number, z: number, n: number, color: string, speed: number, size: number) {
    for (let i = 0; i < n; i++) {
      if (this.parts.length > 800) return;
      const a = Math.random() * TAU, e = rnd(-0.4, 1), s = rnd(0.3, 1) * speed;
      this.parts.push({ x, y, z, vx: Math.cos(a) * s * (1 - Math.abs(e) * 0.4), vy: e * s * 0.6 + 2, vz: Math.sin(a) * s * (1 - Math.abs(e) * 0.4), life: rnd(0.4, 1), max: 1, size: size * rnd(0.5, 1.2), color });
    }
  }

  pushText(x: number, y: number, z: number, text: string, color: string, size: number) {
    if (this.texts.length > 30) this.texts.shift();
    this.texts.push({ x, y, z, text, t: 1.2, color, size });
  }

  // ------------------------------------------------------------ update
  update(dt: number) {
    if (this.hitstop > 0) { this.hitstop -= dt; this.updateFx(dt * 0.12); return; }
    this.updateFx(dt);
    if (this.state === 'playing' && this.cfg.mode !== 'tutorial') this.rushT += dt;
    if (this.cine) {
      if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 1.8);
      cineUpdate(this, dt);
      if (this.combo) { this.combo.t -= dt; if (this.combo.t <= 0) this.combo = null; }
      return;
    }
    if (this.ult.active) { this.updateUlt(dt); return; }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 1.8);

    if (this.state !== 'playing') {
      this.endTimer -= dt;
      if (this.endTimer <= 0 && !this.ended) this.finish(this.state === 'won');
      if (!this.isClient) { this.updateEnemies(dt * 0.3); if (this.isHost) this.hostTick(dt); }
      else { applySnapshot(this); clientSmooth(this, dt); if (this.netEnd && !this.ended) this.finishClient(); }
      return;
    }
    this.t += dt;
    const p = this.p;
    this.playerStep(dt);
    if (this.isClient) { this.clientTick(dt); return; }

    if (this.timeFreeze > 0) { this.timeFreeze -= dt; this.updateOrbs(dt); if (this.banner) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; } if (this.isHost) this.hostTick(dt); return; }

    if (this.isHost) this.updateRemotes(dt);
    if (this.isHost && !this.isPvp) this.updateResonance(dt);
    // environment & per-frame modifiers
    p.slowM = 1; p.dmgMul = 1; this.slick = false; this.invertPull = false;
    for (const r of this.remotes) { r.slowM = 1; r.dmgMul = 1; }
    for (const e of this.enemies) e.slowM = 1;
    if (this.mech) updateMech(this, dt);
    updateHaz(this, dt);
    this.updateFrost(dt);
    for (const pl of this.allPlayers()) { pl.hist = pl.hist || []; pl.histT = (pl.histT || 0) - dt; if (pl.histT <= 0) { pl.histT = 0.1; pl.hist.push({ x: pl.x, z: pl.z }); if (pl.hist.length > 24) pl.hist.shift(); } }
    this.updateEnemies(dt);
    this.updateProjs(dt);
    this.updateZones(dt);
    this.updateOrbs(dt);
    this.updateHazard(dt);
    if (this.isPvp) this.updatePvp(dt); else if (this.cfg.mode !== 'tutorial') this.updateWaves(dt); else this.updateTutorial(dt);

    // cleanup
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.projs = this.projs.filter((q) => !q.dead && q.life > 0);
    this.orbs = this.orbs.filter((o) => !o.dead);

    if (this.combo) { this.combo.t -= dt; if (this.combo.t <= 0) this.combo = null; }
    if (this.banner) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; }
    this.banishCd -= dt; p.silenced = Math.max(0, (p.silenced || 0) - dt);
    this.updateStyle(dt);
    this.syncMusicLight();
    if (this.isHost) this.hostTick(dt);
  }


  // ------------------------------------------------------------ PvP 'Singularity Duel'
  teamOf(id: string): number { return this.cfg.pvp?.teams[id] ?? 0; }
  myTeam(): number { return this.teamOf(this.myId); }
  pvpSpawn(id: string) {
    const o = this.cfg.pvp!; const team = o.teams[id] ?? 0; const mates = o.order.filter((x) => (o.teams[x] ?? 0) === team);
    const i = Math.max(0, mates.indexOf(id)), n = Math.max(1, mates.length);
    return { x: (i - (n - 1) / 2) * 14, z: team === 0 ? -28 : 28 };
  }
  /** host-side list of every duellist with its id */
  pvpPlayers(): { pl: any; id: string }[] { return [{ pl: this.p, id: this.myId }, ...this.remotes.map((r) => ({ pl: r, id: r.id as string }))]; }
  pvpOpponentsOf(id: string) { const t = this.teamOf(id); return this.pvpPlayers().filter((o) => this.teamOf(o.id) !== t && !o.pl.dead); }
  pvpTargetsForAim(): { x: number; z: number }[] {
    const mt = this.myTeam();
    if (this.isClient) return this.pls.filter((x: any) => x.id !== this.myId && x.hp > 0 && (x.tm ?? 0) !== mt);
    return this.pvpOpponentsOf(this.myId).map((o) => o.pl);
  }
  pvpAlive(team: number) { return this.pvpPlayers().filter((o) => this.teamOf(o.id) === team && !o.pl.dead && o.pl.hp > 0).length; }
  pvpCounts() {
    if (this.isClient && this.pvpInfo) return this.pvpInfo;
    return { a: this.pvpAlive(0), b: this.pvpAlive(1), count: Math.max(0, this.pvpS.count) };
  }
  updatePvp(dt: number) {
    const S = this.pvpS;
    if (S.count > 0) {
      S.count -= dt;
      for (const o of this.pvpPlayers()) o.pl.iframes = Math.max(o.pl.iframes, 0.25);
      if (S.count <= 0) { this.banner = { text: 'FIGHT!', sub: 'Last team standing wins', key: ++this.bannerKey, t: 1.4 }; audio.play('boss'); }
      return;
    }
    if (this.pvpWinner !== null) return;
    const a = this.pvpAlive(0), b = this.pvpAlive(1);
    if (a === 0 || b === 0) {
      this.pvpWinner = a === 0 && b === 0 ? -1 : a > 0 ? 0 : 1; this.pvpOver = true;
      this.state = this.pvpWinner === this.myTeam() ? 'won' : 'lost'; this.endTimer = 3;
      this.banner = { text: this.pvpWinner < 0 ? 'DRAW' : this.pvpWinner === 0 ? 'TEAM A WINS' : 'TEAM B WINS', sub: 'The duel is decided', key: ++this.bannerKey, t: 3 };
      audio.play(this.state === 'won' ? 'win' : 'lose'); this.flash = 0.5;
    }
  }

  // ------------------------------------------------------------ co-op 'Twin-Tether Resonance'
  updateResonance(dt: number) {
    if (!this.isHost) { return; }
    type TP = { pl: any; tx: number; tz: number; tid: number; key: string };
    const L: TP[] = [];
    const T = this.tether;
    if (T.on && T.target && !this.p.dead && !this.p.sling) { const o = T.target.o; L.push({ pl: this.p, tx: o.x, tz: o.z, tid: T.target.kind === 'enemy' ? o.id : 0, key: 'host' }); }
    for (const r of this.remotes) if (!r.dead && r.tt) L.push({ pl: r, tx: r.tt.x, tz: r.tt.z, tid: r.tt.id || 0, key: r.id });
    const wires: any[] = [];
    const segX = (ax: number, az: number, bx: number, bz: number, cx: number, cz: number, dx: number, dz: number) => {
      const d1x = bx - ax, d1z = bz - az, d2x = dx - cx, d2z = dz - cz; const den = d1x * d2z - d1z * d2x; if (Math.abs(den) < 1e-6) return false;
      const t = ((cx - ax) * d2z - (cz - az) * d2x) / den, u = ((cx - ax) * d1z - (cz - az) * d1x) / den; return t > 0.02 && t < 0.98 && u > 0.02 && u < 0.98;
    };
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const A = L[i], B = L[j];
      const same = (A.tid && A.tid === B.tid) || (!A.tid && !B.tid && Math.hypot(A.tx - B.tx, A.tz - B.tz) < 3);
      const cross = !same && segX(A.pl.x, A.pl.z, A.tx, A.tz, B.pl.x, B.pl.z, B.tx, B.tz);
      if (same || cross) wires.push({ x1: A.pl.x, z1: A.pl.z, x2: B.pl.x, z2: B.pl.z, k: same ? 0 : 1 });
    }
    if (wires.length && !this.wireOn) { this.combo = { text: 'TWIN-TETHER RESONANCE', t: 1.6 }; audio.play('beam'); this.shake = Math.max(this.shake, 0.25); this.addStyle(10, 'RESONANCE'); }
    this.wireOn = wires.length > 0; this.wires = wires;
    if (!wires.length) return;
    this.addStyle(dt * 4, '');
    for (const e of this.enemies) {
      if (e.dead || e.dying || e.spawnT > 0 || e.kind === 'dummy') continue;
      e.rwCd = (e.rwCd || 0) - dt;
      for (const w of wires) {
        const dx = w.x2 - w.x1, dz = w.z2 - w.z1, l2 = dx * dx + dz * dz || 1;
        let u = ((e.x - w.x1) * dx + (e.z - w.z1) * dz) / l2; u = Math.max(0, Math.min(1, u));
        const d = Math.hypot(e.x - (w.x1 + dx * u), e.z - (w.z1 + dz * u));
        if (d < e.r * 0.75 + 1.1) {
          if (e.rwCd <= 0) {
            e.rwCd = 0.18; const amt = (e.kind === 'boss' ? 75 : 95) * this.dmgBonus * (w.k ? 1.25 : 1);
            this.damageEnemy(e, amt, false); this.sparks(e.x, e.z, '#ffffff', 7); this.burst(e.x, 1.6, e.z, 4, '#7fe9ff', 14, 0.35); this.hitStop(0.012);
            if (Math.random() < 0.3) audio.play('beam');
          }
          break;
        }
      }
    }
  }

  updateStyle(dt: number) {
    this.styleT += dt;
    if (this.styleT > 2.4 && this.style > 0) { this.style = Math.max(0, this.style - dt * (5 + this.rankIdx * 3.5)); this.refreshRank(); }
  }

  updateFrost(dt: number) {
    if (this.cfg.skin !== 'everfrost') return;
    const p = this.p;
    this.frostT -= dt;
    if (this.frostT <= 0 && (p.moving > 0.3 || this.tether.on || p.dashT > 0)) { this.frostT = 0.05; this.frostTrail.push({ x: p.x, z: p.z, t: 0 }); }
    for (const f of this.frostTrail) f.t += dt;
    this.frostTrail = this.frostTrail.filter((f) => f.t < 2.2);
    for (const e of this.enemies) {
      if (e.dead || e.spawnT > 0) continue;
      if (Math.hypot(e.x - p.x, e.z - p.z) < 11 + e.r * 0.3) e.slowM = Math.min(e.slowM ?? 1, 0.6);
      else for (const f of this.frostTrail) if (Math.hypot(e.x - f.x, e.z - f.z) < 3.6 + e.r * 0.4) { e.slowM = Math.min(e.slowM ?? 1, 0.5); break; }
    }
  }

  updateRemotes(dt: number) {
    for (const r of this.remotes) {
      r.iframes -= dt; r.fireCd -= dt; r.swCd -= dt; r.max = this.p.max;
      if (r.dead) continue;
      r.channel = r.atk && r.stance === 'S';
      if (r.atk) { if (r.stance === 'S') this.singularity(dt, r); else this.multiplicity(r); }
    }
  }

  hostTick(dt: number) {
    this.netSendT -= dt;
    if (this.netSendT <= 0) { this.netSendT = 1 / 15; party.broadcast(hostSnapshot(this)); }
  }

  clientTick(dt: number) {
    applySnapshot(this); clientSmooth(this, dt);
    if (this.netEnd && !this.ended) { this.finishClient(); return; }
    if (this.banner) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; }
    if (this.combo) { this.combo.t -= dt; if (this.combo.t <= 0) this.combo = null; }
    this.banishCd -= dt;
    this.netT -= dt;
    if (this.netT <= 0) {
      this.netT = 1 / 20; const p = this.p;
      party.sendHost({ t: 'in', x: p.x, z: p.z, vx: p.vx, vz: p.vz, f: p.facing, s: p.stance, a: this.mouseDown || this.keys.has('KeyJ') || this.keys.has('KeyK'), aim: this.aim ? Math.atan2(this.aim.x - p.x, this.aim.z - p.z) : this.cam.yaw, w: p.walk, mv: p.moving, inv: p.iframes > 0, tt: this.tether.on && this.tether.target ? { x: this.tether.target.o.x, z: this.tether.target.o.z, id: this.tether.target.kind === 'enemy' ? this.tether.target.o.id : 0 } : 0 });
    }
  }

  finishClient() {
    this.ended = true; const r = this.netEnd || {};
    if (this.isPvp) { const pw = r.pw ?? this.pvpWinner ?? -1; r.won = pw === this.myTeam(); this.pvpWinner = pw; }
    this.cb.onEnd({ winner: this.isPvp ? (this.pvpWinner ?? -1) : undefined, won: !!r.won, stardust: Math.round(r.dust ?? this.dust), kills: r.kills ?? this.stats.kills, bosses: r.bosses ?? 0, detonations: 0, slings: this.stats.sling, rushTime: r.rushTime ?? 0, time: this.t, wave: r.wave ?? this.wave, score: r.score ?? this.score, damageTaken: 0, star: this.cfg.star });
  }

  /** camera, movement, tether, dash & attack input (runs for solo, host and client) */
  playerStep(dt: number) {
    const p = this.p;
    let turn = 0;
    if (this.keys.has('KeyQ') || this.keys.has('ArrowLeft')) turn -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyZ') || (this.keys.has('KeyE') && !this.cfg.hasBanish)) turn += 1;
    if (turn) { this.cam.yaw += turn * 2.4 * dt; this.cam.manual = 1.0; this.tut.rot += 2.4 * dt; }
    this.cam.manual -= dt;

    this.aim = this.findAim();
    if (this.cam.manual <= 0 && this.aim) {
      const ta = Math.atan2(this.aim.x - p.x, this.aim.z - p.z);
      this.cam.yaw += wrapA(ta - this.cam.yaw) * Math.min(1, 1.6 * dt);
    }
    const yaw = this.cam.yaw;
    this.cam.fx = Math.sin(yaw); this.cam.fz = Math.cos(yaw); this.cam.rx = Math.cos(yaw); this.cam.rz = -Math.sin(yaw);

    if (this.isPvp && (this.isClient ? (this.pvpInfo?.count ?? 3) > 0 : this.pvpS.count > 0)) { p.vx = 0; p.vz = 0; p.moving = 0; return; }
    if (this.isPvp && (p.dead || (this.isClient && p.hp <= 0))) { p.vx = 0; p.vz = 0; p.moving = 0; if (this.tether.on) { this.tether.on = false; p.tetherLock = false; } return; }
    tetherUpdate(this, dt);
    let ix = 0, iz = 0;
    const { fx, fz, rx, rz } = this.cam;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) { ix += fx; iz += fz; }
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) { ix -= fx; iz -= fz; }
    if (this.keys.has('KeyD')) { ix += rx; iz += rz; }
    if (this.keys.has('KeyA')) { ix -= rx; iz -= rz; }
    const im = Math.hypot(ix, iz);
    if (im > 0) { ix /= im; iz /= im; }
    p.silenced = Math.max(0, (p.silenced || 0) - (this.isClient ? dt : 0));
    const attack = (this.mouseDown || this.keys.has('KeyJ') || this.keys.has('KeyK')) && !(p.silenced > 0);
    p.channel = attack && p.stance === 'S';
    const slick = this.hazard?.type === 'nebula' || this.slick;
    let speed = 15 * (1 + 0.07 * this.lv('legs')) * (1 + this.gb.spd) * (p.channel ? 0.7 : 1) * (slick ? 1.35 : 1) * (p.slowM ?? 1);
    if (this.tether.on) { /* orbit handled by tetherUpdate */ }
    else if (p.dashT > 0) {
      p.dashT -= dt;
      p.x += p.dvx * dt; p.z += p.dvz * dt;
      if (Math.random() < 0.8) this.burst(p.x, 1.2, p.z, 2, this.trailColor(), 3, 0.35);
      if (p.sling > 0) {
        p.sling -= dt;
        for (const e of this.enemies) { if (e.dead || e.dying || e.spawnT > 0 || e.kind === 'dummy' || p.slingHit?.has(e)) continue; if (Math.hypot(e.x - p.x, e.z - p.z) < e.r + 2.4) { p.slingHit.add(e); this.damageEnemy(e, (e.kind === 'boss' ? 55 : 70) * this.dmgBonus, true); this.sparks(e.x, e.z, this.trailColor(), 12); this.hitStop(0.06); this.shake = Math.max(this.shake, 0.3); } }
      }
    } else if (slick) {
      p.vx += ix * speed * 2.2 * dt; p.vz += iz * speed * 2.2 * dt;
      const vm = Math.hypot(p.vx, p.vz); const cap = speed * 1.8;
      if (vm > cap) { p.vx *= cap / vm; p.vz *= cap / vm; }
      p.x += p.vx * dt; p.z += p.vz * dt;
    } else {
      const k = Math.min(1, 12 * dt);
      p.vx += (ix * speed - p.vx) * k; p.vz += (iz * speed - p.vz) * k;
      p.x += p.vx * dt; p.z += p.vz * dt;
    }
    const pm = Math.hypot(p.vx, p.vz);
    p.moving += ((pm > 1 ? 1 : 0) - p.moving) * Math.min(1, 10 * dt);
    p.walk += pm * dt * 0.7;
    this.tut.dist += pm * dt;
    const pd = Math.hypot(p.x, p.z);
    if (pd > ARENA - 1.2) { p.x *= (ARENA - 1.2) / pd; p.z *= (ARENA - 1.2) / pd; if (slick) { p.vx *= -0.5; p.vz *= -0.5; } }

    let faceT = yaw;
    if (this.aim) faceT = Math.atan2(this.aim.x - p.x, this.aim.z - p.z);
    else if (pm > 2) faceT = Math.atan2(p.vx, p.vz);
    if (!this.tether.on) p.facing += clamp(wrapA(faceT - p.facing), -14 * dt, 14 * dt);

    p.iframes -= dt; p.swCd -= dt; p.fireCd -= dt; p.dashCd -= dt; p.dashIf = (p.dashIf || 0) - dt;
    this.pullingNow = 0;
    if (attack) {
      this.lastAtk = this.t;
      if (!this.isClient) { if (p.stance === 'S') this.singularity(dt); else this.multiplicity(); }
    }
    // glory cosmetic trails
    const gt = gloryTier(this.cfg.skin);
    if (gt >= 0 && (p.moving > 0.3 || p.dashT > 0) && Math.random() < 0.18 + gt * 0.1) this.burst(p.x, 0.5 + Math.random() * 1.2, p.z, 1 + (gt >= 3 ? 1 : 0), gt >= 4 && Math.random() < 0.4 ? '#ffffff' : getSkin(this.cfg.skin).ring, 2 + gt, 0.26 + gt * 0.05);
    if (gt >= 5) { this.aft = this.aft || []; this.aftT = (this.aftT || 0) - dt; if (this.aftT <= 0 && (p.moving > 0.4 || p.dashT > 0)) { this.aftT = 0.07; this.aft.push({ x: p.x, z: p.z, f: p.facing, w: p.walk, t: 0 }); } for (const q of this.aft) q.t += dt; this.aft = this.aft.filter((q: any) => q.t < 0.5); }
    if (this.twin) this.updateTwin(dt, attack);
  }
  aft: any[] = []; aftT = 0;

  /** Binary Singularity: her light orbits the Voidweaver and fights in sync */
  updateTwin(dt: number, attack: boolean) {
    const tw = this.twin, p = this.p;
    this.twinA += dt * (attack ? 3.4 : 1.8);
    const R = attack ? 6.5 : 5;
    const tx = p.x + Math.sin(this.twinA) * R, tz = p.z + Math.cos(this.twinA) * R;
    const k = Math.min(1, 12 * dt); const ox = tw.x, oz = tw.z;
    tw.x += (tx - tw.x) * k; tw.z += (tz - tw.z) * k;
    const sp = Math.hypot(tw.x - ox, tw.z - oz) / Math.max(dt, 0.001);
    tw.moving += ((sp > 2 ? 1 : 0) - tw.moving) * Math.min(1, 10 * dt); tw.walk += sp * dt * 0.7;
    tw.stance = p.stance; tw.fireCd -= dt; tw.channel = attack && p.stance === 'S'; tw.dmgMul = 0.55; tw.id = this.myId;
    tw.aim = this.aim ? Math.atan2(this.aim.x - tw.x, this.aim.z - tw.z) : this.cam.yaw; tw.facing += clamp(wrapA(tw.aim - tw.facing), -14 * dt, 14 * dt);
    if (Math.random() < 0.3) this.burst(tw.x, 1.2, tw.z, 1, '#ff9ad5', 3, 0.3);
    if (attack && !this.isClient) { if (p.stance === 'S') this.singularity(dt, tw); else this.multiplicity(tw); }
  }

  musicMood = '';
  syncMusicLight(force = false) {
    const boss = this.enemies.some((e) => e.kind === 'boss' && !e.dead && !e.dying) || !!(this.cine && this.cine.boss && this.cine.kind === 'boss');
    const m = boss ? 'boss' : 'battle';
    if (force || m !== this.musicMood) { this.musicMood = m; this.syncMusic(); }
    if (boss && this.t - this.lastBossTempo > 0.5) {
      this.lastBossTempo = this.t;
      const bs = this.enemies.filter((e) => e.kind === 'boss' && !e.dead);
      if (bs.length) { const hp = bs.reduce((a, b) => a + Math.max(0, b.hp), 0) / bs.reduce((a, b) => a + b.max, 0); audio.setTempo(1 + (1 - hp) * 0.24); }
    }
  }

  updateFx(dt: number) {
    for (const q of this.parts) {
      q.life -= dt; q.vy -= 9 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      if (q.y < 0) { q.y = 0; q.vy *= -0.3; }
    }
    this.parts = this.parts.filter((q) => q.life > 0);
    for (const r of this.rings) r.t += dt;
    this.rings = this.rings.filter((r) => r.t < r.dur);
    for (const f of this.texts) f.t -= dt;
    this.texts = this.texts.filter((f) => f.t > 0);
    this.flash = Math.max(0, this.flash - dt * 1.5);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.5);
  }

  findAim(): Enemy | null {
    let best: Enemy | null = null, bs = 1e9;
    if (this.isPvp) {
      for (const o of this.pvpTargetsForAim()) {
        const dx = o.x - this.p.x, dz = o.z - this.p.z; const d = Math.hypot(dx, dz); const ang = Math.abs(wrapA(Math.atan2(dx, dz) - this.cam.yaw)); const sc = d + ang * 6;
        if (sc < bs) { bs = sc; best = { id: -1, kind: 'drifter', x: o.x, z: o.z, r: 1.6, dead: false, dying: false, spawnT: 0, hp: 1, max: 1 } as any; }
      }
      return best;
    }
    for (const e of this.enemies) {
      if (e.dead || e.dying || (e.spawnT > 0 && e.kind !== 'boss')) continue;
      const dx = e.x - this.p.x, dz = e.z - this.p.z;
      const d = Math.hypot(dx, dz);
      const ang = Math.abs(wrapA(Math.atan2(dx, dz) - this.cam.yaw));
      const s = d + ang * 6 - (e.kind === 'boss' ? 4 : 0);
      if (s < bs) { bs = s; best = e; }
    }
    return best;
  }

  singularity(dt: number, p: any = this.p) {
    const me = p === this.p;
    const pullR = 16 + 2.5 * this.lv('horizon');
    const crushR = 6.5;
    const dps = 68 * (1 + 0.22 * this.lv('crush') + 0.3 * this.lv('overclock')) * (p.dmgMul ?? 1) * this.dmgBonus;
    const sign = me && this.invertPull ? -1 : 1;
    let crushing = 0, pulled = 0;
    for (const e of this.enemies) {
      if (e.dead || e.dying || e.spawnT > 0) continue;
      const dx = p.x - e.x, dz = p.z - e.z;
      const d = Math.hypot(dx, dz);
      if (d > pullR + e.r || d < 0.01) continue;
      const resist = e.kind === 'boss' ? 0.3 : 1;
      const pull = 15 * resist * (1 - (d / pullR) * 0.35) * sign;
      const stop = 2.2 + e.r * 0.5;
      if (!e.stasis && !(e.frozenT > 0) && (sign < 0 || d > stop)) { e.x += (dx / d) * pull * dt; e.z += (dz / d) * pull * dt; }
      e.pulledT = this.t;
      pulled++;
      if (e.kind === 'dummy' && me) this.tut.pullT += dt;
      if (sign > 0 && d < crushR + e.r) {
        crushing++;
        this.damageEnemy(e, dps * dt, false);
        if (Math.random() < 0.45) this.burst(e.x, 1.5, e.z, 1, '#b36bff', 6, 0.3);
        if (Math.random() < 0.18) this.sparks(e.x, e.z, '#e0b8ff', 3);
      }
    }
    if (this.isPvp) {
      const oid = me ? this.myId : p.id;
      for (const o of this.pvpOpponentsOf(oid)) {
        const pl = o.pl; if (pl.dead) continue;
        if (Math.hypot(pl.x - p.x, pl.z - p.z) < crushR + 1.6) {
          pl.crushAcc = (pl.crushAcc || 0) + dps * dt * PVP_CRUSH;
          if (pl.crushAcc >= 3) { const amt = pl.crushAcc; pl.crushAcc = 0; this.hurtPl(pl, amt, 0.1); this.sparks(pl.x, pl.z, '#e0b8ff', 4); }
        }
      }
    }
    if (me) this.pullingNow = pulled;
    p.crushSnd = (p.crushSnd ?? 0) - dt;
    if (p.crushSnd <= 0) { p.crushSnd = 0.28; if (me) audio.play('crush'); }
    if (crushing && Math.random() < 0.08) audio.play('hit');
  }

  multiplicity(p: any = this.p) {
    const me = p === this.p;
    if (p.fireCd > 0) return;
    p.fireCd = (0.15 / (1 + 0.08 * this.lv('nova'))) * this.cdMult;
    let ang = me ? this.cam.yaw : p.aim;
    if (me && this.aim) ang = Math.atan2(this.aim.x - p.x, this.aim.z - p.z);
    ang += rnd(-0.03, 0.03);
    const hn = this.lv('hypernova');
    const dmg = 18 * (1 + 0.16 * this.lv('nova') + 0.25 * hn) * (p.dmgMul ?? 1) * this.dmgBonus;
    this.projs.push({ x: p.x + Math.sin(ang) * 1.6, z: p.z + Math.cos(ang) * 1.6, vx: Math.sin(ang) * 82, vz: Math.cos(ang) * 82, r: 0.9, dmg, life: 1.0, friendly: true, own: me ? this.myId : p.id, color: me ? '#aef3ff' : '#ffd6ff', pierce: hn > 0 ? 1 : 0, hit: new Set() });
    if (me) audio.play('shoot');
  }

  updateProjs(dt: number) {
    const players = this.allPlayers();
    for (const q of this.projs) {
      if (q.dead) continue;
      q.life -= dt;
      if (q.orbit) {
        const o = q.orbit; if (o.e.dead) { q.dead = true; continue; }
        o.a += o.w * dt; q.x = o.e.x + Math.sin(o.a) * o.rad; q.z = o.e.z + Math.cos(o.a) * o.rad;
      } else { q.x += q.vx * dt; q.z += q.vz * dt; }
      if (q.fuse !== undefined) {
        q.fuse -= dt;
        if (q.fuse <= 0) { q.dead = true; const n = q.burst || 12; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.random() * 0.2; this.projs.push({ x: q.x, z: q.z, vx: Math.sin(a) * 13 * this.speedM, vz: Math.cos(a) * 13 * this.speedM, r: 0.7, dmg: q.dmg * 0.6, life: 3.5, friendly: false, color: q.color }); } this.rings.push({ x: q.x, z: q.z, r: 1, max: 8, t: 0, dur: 0.4, color: q.color }); this.burst(q.x, 1.5, q.z, 20, q.color, 14, 0.5); audio.play('zone'); continue; }
      }
      if (Math.hypot(q.x, q.z) > ARENA + 4) { q.dead = true; continue; }
      if (q.friendly) {
        for (const e of this.enemies) {
          if (e.dead || e.dying || (e.spawnT > 0 && e.kind !== 'dummy') || q.hit?.has(e)) continue;
          if (Math.hypot(e.x - q.x, e.z - q.z) < e.r + q.r) {
            const k = e.kind === 'boss' ? 1.5 : 9;
            e.kx += (q.vx / 82) * k; e.kz += (q.vz / 82) * k;
            this.damageEnemy(e, q.dmg, true);
            if (e.kind === 'dummy') this.tut.hitsM++;
            this.sparks(q.x, q.z, '#aef3ff', 7);
            this.burst(q.x, 1.4, q.z, 3, '#aef3ff', 8, 0.25);
            if (e.kind !== 'dummy') this.hitStop(e.kind === 'boss' ? 0.018 : 0.03);
            if (q.pierce > 0) { q.pierce--; q.hit.add(e); q.dmg *= 0.75; } else q.dead = true;
            break;
          }
        }
        if (this.isPvp && !q.dead && q.own) {
          for (const o of this.pvpOpponentsOf(q.own)) {
            if (o.pl.dead) continue;
            if (Math.hypot(o.pl.x - q.x, o.pl.z - q.z) < 1.7 + q.r) { q.dead = true; this.hurtPl(o.pl, q.dmg * PVP_PROJ, 0.15); this.sparks(q.x, q.z, '#ffd6ff', 6); break; }
          }
        }
      } else {
        for (const pl of players) {
          if (Math.hypot(pl.x - q.x, pl.z - q.z) < 1.3 + q.r) { q.dead = true; this.hurtPl(pl, q.dmg, 0.35); break; }
        }
      }
    }
  }

  updateOrbs(dt: number) {
    const p = this.p;
    const magnet = 9 + 2.5 * this.lv('siphon') + (this.cfg.skin === 'grey' ? 26 : 0);
    for (const o of this.orbs) {
      o.t += dt;
      o.vx *= Math.exp(-3 * dt); o.vz *= Math.exp(-3 * dt);
      const dx = p.x - o.x, dz = p.z - o.z;
      const d = Math.hypot(dx, dz) || 1;
      if (d < magnet && o.t > 0.35) {
        const sp = 20 + (magnet - d) * 2.5;
        o.x += (dx / d) * sp * dt; o.z += (dz / d) * sp * dt;
      }
      o.x += o.vx * dt; o.z += o.vz * dt;
      if (d < 1.8 && o.t > 0.2) { o.dead = true; this.dust += o.val; audio.play('pickup'); }
      if (o.t > 40) o.dead = true;
    }
  }

  updateZones(dt: number) {
    for (const z of this.zones) {
      z.t += dt;
      if (z.t >= z.dur) {
        for (const pl of this.allPlayers()) {
          if (Math.hypot(pl.x - z.x, pl.z - z.z) < z.r) { this.hurtPl(pl, z.dmg, 0.5); if (z.effect === 'silence') { pl.silenced = 1.8; if (pl === this.p) this.pushText(pl.x, 4, pl.z, 'SILENCED', '#b58cff', 1.4); } }
        }
        if (z.harmE) for (const e of this.enemies) if (!e.dead && e.spawnT <= 0 && Math.hypot(e.x - z.x, e.z - z.z) < z.r + e.r * 0.5) this.harmE(e, e.kind === 'boss' ? z.harmE * 0.4 : z.harmE);
        this.rings.push({ x: z.x, z: z.z, r: 1, max: z.r, t: 0, dur: 0.35, color: z.color });
        this.burst(z.x, 1, z.z, 14, z.color, 12, 0.4);
        this.shake = Math.max(this.shake, 0.15);
        audio.play('zone');
      }
    }
    this.zones = this.zones.filter((z) => z.t < z.dur);
  }

  updateHazard(dt: number) {
    const h = this.hazard;
    if (!h || this.waveState !== 'fight') return;
    const p = this.p;
    h.t += dt;
    if (h.type === 'pulsar') {
      h.angle += 0.75 * dt;
      const dx = Math.cos(h.angle), dz = Math.sin(h.angle);
      const perp = Math.abs(p.x * dz - p.z * dx);
      if (perp < 1.8) this.hurt(9 * this.dmgM, 0.45);
      for (const e of this.enemies) {
        if (e.dead || e.spawnT > 0) continue;
        if (Math.abs(e.x * dz - e.z * dx) < 1.8 + e.r) { e.hp -= 30 * dt; e.flash = 0.05; if (e.hp <= 0) this.kill(e); }
      }
    } else if (h.type === 'holes') {
      for (const hole of h.holes) hole.t += dt;
      h.holes = h.holes.filter((x) => x.t < x.life);
      while (h.holes.length < 3) { const a = Math.random() * TAU, r = rnd(6, ARENA - 8); h.holes.push({ x: Math.sin(a) * r, z: Math.cos(a) * r, t: 0, life: rnd(10, 16) }); }
      for (const hole of h.holes) {
        const R = 14;
        let dx = hole.x - p.x, dz = hole.z - p.z, d = Math.hypot(dx, dz) || 1;
        if (d < R) { const pl = 9 * (1 - d / R); p.x += (dx / d) * pl * dt; p.z += (dz / d) * pl * dt; if (d < 2.2) this.hurt(7 * this.dmgM, 0.5); }
        for (const e of this.enemies) {
          if (e.dead || e.spawnT > 0) continue;
          dx = hole.x - e.x; dz = hole.z - e.z; d = Math.hypot(dx, dz) || 1;
          if (d < R) { const pl = (e.kind === 'boss' ? 2 : 8) * (1 - d / R); e.x += (dx / d) * pl * dt; e.z += (dz / d) * pl * dt; if (d < 2.2) { e.hp -= 45 * dt; e.flash = 0.05; if (e.hp <= 0) this.kill(e); } }
        }
      }
    }
    h.reroll -= dt;
  }

  rollHazard() {
    if (!this.cfg.chaos || this.cfg.mode === 'tutorial') { this.hazard = null; return; }
    const types: ('pulsar' | 'nebula' | 'holes')[] = ['pulsar', 'nebula', 'holes'];
    const type = types[Math.floor(Math.random() * 3)];
    this.hazard = { type, t: 0, angle: Math.random() * TAU, holes: [], reroll: 30 };
    const names = { pulsar: 'PULSAR LASERS SWEEP THE ARENA', nebula: 'ZERO-FRICTION NEBULA', holes: 'MINI BLACK HOLES AWAKEN' };
    this.combo = { text: `COSMIC CHAOS — ${names[type]} (+35% stardust)`, t: 3 };
  }

  updateWaves(dt: number) {
    if (this.waveState === 'intro') {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) {
        this.waveState = 'fight';
        this.spawnT = 0;
        this.bossQueue.forEach((q) => this.spawnBoss(q));
        this.bossQueue = [];
        this.rollHazard();
        this.syncMusicLight();
      }
    } else if (this.waveState === 'fight') {
      const alive = this.enemies.filter((e) => !e.dead).length;
      this.spawnT -= dt;
      if (this.queue.length && this.spawnT <= 0 && alive < 22) {
        this.spawnT = 0.45;
        const q = this.queue.shift()!;
        const sp = this.spawnPoint();
        this.enemies.push(this.makeEnemy(q.kind, sp.x, sp.z));
      }
      if (this.hazard) { this.hazard.reroll -= 0; if (this.hazard.reroll <= 0 && this.cfg.mode !== 'story') this.rollHazard(); }
      if (!this.queue.length && alive === 0) {
        this.hazard = null;
        if (this.wave >= this.lastWave) {
          this.state = 'won'; this.endTimer = 3;
          this.banner = { text: this.cfg.mode === 'story' ? 'WORLD CLEARED' : 'VICTORY', sub: 'The void bows to you', key: ++this.bannerKey, t: 3 };
          audio.play('win');
        } else {
          this.waveState = 'clear';
          this.waveTimer = 2.0;
          const heal = this.cfg.mode.startsWith('rush') ? 0.3 : 0.15;
          this.p.hp = Math.min(this.p.max, this.p.hp + this.p.max * heal);
          for (const r of this.remotes) if (!r.dead) r.hp = Math.min(r.max, r.hp + r.max * heal);
          this.pushText(this.p.x, 4, this.p.z, 'WAVE CLEAR', '#7fe9ff', 1.4);
        }
      }
    } else {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) this.startWave(this.wave + 1);
    }
  }

  updateTutorial(dt: number) {
    const t = this.tut;
    const s = t.step;
    const done =
      (s === 0 && t.dist >= 30) ||
      (s === 1 && t.rot >= 1.4) ||
      (s === 2 && t.hitsM >= 10) ||
      (s === 3 && t.pullT >= 2) ||
      (s === 4 && t.tethers >= 1);
    if (done) { this.advanceTutorial(); this.flash = 0.2; }
    void dt;
  }

  updateEnemies(dt: number) {
    const list = this.enemies;
    const multi = list.filter((e) => e.kind === 'boss' && !e.dead).length > 3;
    for (const e of list) {
      if (e.dead) continue;
      e.flash -= dt;
      e.atk -= dt;
      if (e.banImm > 0) e.banImm -= dt;
      if (e.spawnT > 0) { e.spawnT -= dt; continue; }
      if (e.dying) continue;
      e.hsT = (e.hsT || 0) - dt;
      if (e.hsT <= 0 && e.kind !== 'dummy') { e.hsT = 0.25; (e.h ||= []).unshift([e.x, e.z]); if (e.h.length > 9) e.h.pop(); }
      const frozen = e.stasis || e.frozenT > 0 || (e.kind === 'boss' && e.stunT > 0);
      if (e.frozenT > 0 && !e.stasis) e.frozenT -= dt;
      if (e.stunT > 0) e.stunT -= dt;
      const sm = e.slowM ?? 1;
      const tp = this.nearest(e.x, e.z);
      const dx = tp.x - e.x, dz = tp.z - e.z;
      const d = Math.hypot(dx, dz) || 1;
      const nx = dx / d, nz = dz / d;
      let mx = 0, mz = 0;
      if (frozen) { /* crystalline stasis */ }
      else if (e.kind === 'dummy') {
        const hx = e.hx - e.x, hz = e.hz - e.z, hd = Math.hypot(hx, hz);
        if (hd > 0.3) { mx = (hx / hd) * 6; mz = (hz / hd) * 6; }
        e.hp = e.max;
      } else if (e.kind === 'boss') {
        this.updateBoss(e, dt * sm, d, nx, nz, tp, multi);
      } else if (e.stunT > 0) {
        /* yanked & stunned */
      } else if (e.kind === 'shooter') {
        e.wob += dt;
        if (d > 20) { mx = nx * e.speed; mz = nz * e.speed; }
        else if (d < 13) { mx = -nx * e.speed; mz = -nz * e.speed; }
        else { mx = -nz * e.speed * 0.6 * Math.sin(e.wob * 0.7 + e.id); mz = nx * e.speed * 0.6 * Math.sin(e.wob * 0.7 + e.id); }
        if (e.atk <= 0) { e.atk = (2.2 + Math.random()) / this.speedM; this.eproj(e.x, e.z, Math.atan2(dx, dz), 20, e.dmg); }
      } else {
        e.wob += dt;
        const sw = e.kind === 'swarmer' ? Math.sin(e.wob * 6) * 0.5 : 0;
        mx = (nx - nz * sw) * e.speed; mz = (nz + nx * sw) * e.speed;
        if (d < e.r + 1.2 && e.atk <= 0) { e.atk = 1.0; this.hitP(tp, e.dmg, 0.5); }
      }
      e.x += (mx * sm + e.kx) * dt; e.z += (mz * sm + e.kz) * dt;
      const slid = this.t - (e.slickT ?? -9) < 0.15;
      const damp = Math.exp(-(slid ? 0.5 : 3.2) * dt);
      e.kx *= damp; e.kz *= damp;
      if (e.kind === 'boss' && !frozen && d < e.r + 1.2 && e.atk <= 0) { e.atk = 1.1; this.hitP(tp, e.dmg * 0.8, 0.5); }
    }
    // separation
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.dead || a.kind === 'dummy') continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.dead || b.kind === 'dummy') continue;
        const dx = b.x - a.x, dz = b.z - a.z;
        const d = Math.hypot(dx, dz), min = (a.r + b.r) * 0.85;
        if (d < min && d > 0.001) {
          const push = (min - d) * 0.5;
          const wa = a.kind === 'boss' ? 0.2 : (a.stasis ? 0 : 1), wb = b.kind === 'boss' ? 0.2 : (b.stasis ? 0 : 1);
          a.x -= (dx / d) * push * wa; a.z -= (dz / d) * push * wa;
          b.x += (dx / d) * push * wb; b.z += (dz / d) * push * wb;
        }
      }
    }
    for (const e of list) {
      const d = Math.hypot(e.x, e.z), lim = ARENA - e.r * 0.5;
      if (d > lim) { e.x *= lim / d; e.z *= lim / d; }
    }
  }

  updateBoss(e: Enemy, dt: number, d: number, nx: number, nz: number, _tp: any, multi: boolean) {
    const b = e.boss!;
    const phase = e.hp / e.max < 0.33 ? 2 : e.hp / e.max < 0.66 ? 1 : 0;
    const pref = 18 + e.r * 0.8;
    if (!b.cur) {
      let mx = 0, mz = 0;
      if (d > pref + 6) { mx = nx; mz = nz; } else if (d < pref - 6) { mx = -nx; mz = -nz; }
      const sv = Math.sin(this.t * 0.45 + e.id);
      mx += -nz * 0.7 * sv; mz += nx * 0.7 * sv;
      e.x += mx * e.speed * dt; e.z += mz * e.speed * dt;
      b.cd -= dt;
      if (b.cd <= 0) { const type = b.list[b.ai++ % b.list.length]; beginAttack(this, e, type); }
      return;
    }
    const c = b.cur;
    c.t += dt;
    // gentle drift during an attack so the boss never feels glued to the floor
    e.x += -nz * Math.sin(this.t * 0.8 + e.id) * e.speed * 0.25 * dt; e.z += nx * Math.sin(this.t * 0.8 + e.id) * e.speed * 0.25 * dt;
    runAttack(this, e, c, dt, phase);
    if (c.t >= c.dur) { b.cur = null; b.cd = Math.max(0.7, 2.1 - phase * 0.45) * (multi ? 2.4 : 1); }
  }

  // ------------------------------------------------------------ ultimate cinematic
  updateUlt(dt: number) {
    const u = this.ult;
    const prev = u.t;
    u.t += dt;
    const total = 3.4;
    if (prev < 0.7 && u.t >= 0.7) audio.play('snap');
    if (prev < 1.0 && u.t >= 1.0) audio.play('snap');
    if (prev < 1.3 && u.t >= 1.3) audio.play('snap');
    this.shake = Math.max(this.shake, u.t > 0.7 ? 0.5 : 0.15);
    if (!u.hit && u.t >= 1.3) {
      u.hit = true;
      this.flash = 1;
      // v2.2: Spider Slash Maxilla now rips away 50% of every affected enemy's / boss's max HP (plus a stun)
      const victims = this.enemies.filter((e) => !e.dead && !e.dying && e.kind !== 'dummy');
      for (const e of victims) { e.spawnT = 0; e.hp -= e.max * 0.5; e.flash = 0.25; e.stunT = Math.max(e.stunT || 0, e.kind === 'boss' ? 1.4 : 3); this.pushText(e.x, 3 + e.r, e.z, '50%', '#ffffff', 3); this.burst(e.x, 1.5, e.z, e.kind === 'boss' ? 50 : 14, '#ffffff', 22, 0.5); this.addStyle(e.kind === 'boss' ? 14 : 2, e.kind === 'boss' ? 'MANDIBLE RIFT' : ''); }
      for (const e of victims) if (e.hp <= 0) this.killOrDie(e);
      this.projs.forEach((q) => { if (!q.friendly) q.dead = true; });
      this.zones = [];
      this.burst(this.p.x, 1.5, this.p.z, 120, '#ffffff', 40, 0.5);
    }
    if (u.t >= total) {
      u.active = false;
      this.enemies = this.enemies.filter((e) => !e.dead);
      this.projs = this.projs.filter((q) => !q.dead);
    }
  }

  // ------------------------------------------------------------ finish
  finish(won: boolean) {
    this.ended = true;
    const res: EndResult = {
      won, stardust: Math.round(this.dust), kills: this.stats.kills, bosses: this.stats.bosses, detonations: this.stats.det, slings: this.stats.sling, rushTime: this.rushT,
      time: this.t, wave: won && this.cfg.mode !== 'endless' ? this.lastWave : Math.max(0, this.wave - (won ? 0 : 1)), score: Math.round(this.score),
      damageTaken: Math.round(this.stats.dmgTaken), star: this.cfg.star, winner: this.isPvp ? (this.pvpWinner ?? -1) : undefined,
    };
    if (this.isHost) party.broadcast({ t: 'end', res: { won, pw: this.isPvp ? (this.pvpWinner ?? -1) : undefined, dust: res.stardust, kills: res.kills, bosses: res.bosses, rushTime: res.rushTime, wave: res.wave, score: res.score } });
    this.cb.onEnd(res);
  }

  /** Called by UI to force exit (quit) with the stardust gathered so far */
  quit() {
    if (this.ended) return;
    this.state = 'lost';
    this.finish(false);
  }

  // ------------------------------------------------------------ HUD
  buildHud(): HudState {
    const p = this.p;
    const bosses = this.enemies.filter((e) => e.kind === 'boss' && !e.dead);
    let bossName: string | null = null, bossHp = 0;
    if (bosses.length === 1) { bossName = bosses[0].name || 'Boss'; bossHp = Math.max(0, bosses[0].hp / bosses[0].max); }
    else if (bosses.length > 1) {
      bossName = `THE TWELVE — ${bosses.length} remain`;
      bossHp = bosses.reduce((s, b) => s + Math.max(0, b.hp), 0) / bosses.reduce((s, b) => s + b.max, 0);
    }
    const m = this.cfg.mode;
    const title = this.isClient && this.snapMeta ? this.snapMeta.title : this.hudTitle();
    const waveLabel = this.isClient && this.snapMeta ? this.snapMeta.wl : this.hudWaveLabel();
    const ts = TUT_STEPS[this.tut.step];
    const prog = [Math.min(1, this.tut.dist / 30), Math.min(1, this.tut.rot / 1.4), Math.min(1, this.tut.hitsM / 10), Math.min(1, this.tut.pullT / 2), Math.min(1, this.tut.tethers)][this.tut.step] ?? 1;
    const nxt = STYLE_THRESH[Math.min(5, this.rankIdx + 1)], cur = STYLE_THRESH[this.rankIdx];
    const mw = this.mech && WORLDS[this.mechWorld] && m !== 'tyrant' ? WORLDS[this.mechWorld] : null;
    return {
      hp: p.hp, maxHp: p.max, stance: p.stance, lock: this.lock, title, waveLabel,
      enemies: this.isPvp ? 0 : this.isClient && this.snapMeta ? this.snapMeta.left : this.enemies.filter((e) => !e.dead && e.kind !== 'dummy').length + this.queue.length + this.bossQueue.length,
      dust: Math.floor(this.dust), score: Math.round(this.score),
      ult: this.meter, ultState: !this.cfg.hasSlash ? 'locked' : this.cfg.star >= 4 ? 'disabled' : this.meter >= 100 ? 'ready' : 'charging',
      dash: this.lv('dash') > 0 ? clamp(1 - p.dashCd / ((5 - 0.7 * this.lv('dash') - 0.45 * this.lv('phase')) * this.cdMult), 0, 1) : 0, dashOwned: this.lv('dash') > 0,
      bossName, bossHp, banner: this.banner ? { text: this.banner.text, sub: this.banner.sub, key: this.banner.key } : null,
      hazard: this.hazard ? this.hazard.type : null, kills: this.stats.kills, combo: this.combo ? this.combo.text : null,
      tutorial: m === 'tutorial' ? { step: this.tut.step, total: TUT_STEPS.length, title: ts.title, text: ts.text, kind: ts.kind, progress: prog } : null,
      paused: this.paused, state: this.state, ultActive: this.ult.active,
      style: { letter: STYLE_RANKS[this.rankIdx], idx: this.rankIdx, pct: this.rankIdx >= 5 ? 1 : clamp((this.style - cur) / (nxt - cur), 0, 1), bonus: STYLE_BONUS[this.rankIdx], label: this.styleLabel },
      tether: this.tether.on ? 1 : clamp(1 - this.tether.cd / 2.4, 0, 1), tetherOn: this.tether.on, banishOwned: !!this.cfg.hasBanish, banish: clamp(1 - this.banishCd / 11, 0, 1),
      pvp: this.isPvp ? { ...this.pvpCounts(), myTeam: this.myTeam(), down: this.p.dead || (this.isClient && this.p.hp <= 0) } : null,
      cine: this.cine ? { kind: this.cine.kind } : null, silenced: (p.silenced || 0) > 0, party: this.isClient ? (this.pls.length || 1) : 1 + this.remotes.length, down: this.isClient && p.hp <= 0,
      rushTime: m.startsWith('rush') ? this.rushT : null, freeze: this.timeFreeze > 0,
      mechName: mw ? mw.mechName : null, mechSub: mw ? mw.name : null, isClient: this.isClient,
    };
  }

  // ------------------------------------------------------------ rendering
  setCam() {
    const c = this.cam, p = this.p, f = this.camF;
    c.fx = Math.sin(c.yaw); c.fz = Math.cos(c.yaw); c.rx = Math.cos(c.yaw); c.rz = -Math.sin(c.yaw);
    const DIST = f ? f.d : 15;
    c.x = (f ? f.x : p.x) - c.fx * DIST; c.z = (f ? f.z : p.z) - c.fz * DIST; c.y = f ? f.h : 7;
  }

  /** camera-space transform; returns false when behind camera */
  proj(x: number, y: number, z: number, o: { x: number; y: number; s: number; d: number }) {
    const c = this.cam;
    const dx = x - c.x, dz = z - c.z, yr = y - c.y;
    const r = dx * c.rx + dz * c.rz;
    const f = dx * c.fx + dz * c.fz;
    const d = f * c.cp - yr * c.sp;
    if (d < 0.8) return false;
    const up = yr * c.cp + f * c.sp;
    const s = this.focal / d;
    o.x = this.W / 2 + r * s; o.y = this.H / 2 - up * s + this.H * 0.04; o.s = s; o.d = d;
    return true;
  }

  /** project with near-plane clipping for ground polylines. pts: flat [x,z,...] at height y */
  strokeLine3(pts: [number, number][], y: number, close = false) {
    const ctx = this.ctx, c = this.cam;
    const cs = (x: number, z: number) => {
      const dx = x - c.x, dz = z - c.z, yr = y - c.y;
      const r = dx * c.rx + dz * c.rz, f = dx * c.fx + dz * c.fz;
      return { r, up: yr * c.cp + f * c.sp, d: f * c.cp - yr * c.sp };
    };
    const NEAR = 0.8;
    const scr = (q: { r: number; up: number; d: number }) => [this.W / 2 + (q.r / q.d) * this.focal, this.H / 2 - (q.up / q.d) * this.focal + this.H * 0.04];
    const n = pts.length;
    const cnt = close ? n : n - 1;
    let pen = false;
    for (let i = 0; i < cnt; i++) {
      let a = cs(pts[i][0], pts[i][1]), b = cs(pts[(i + 1) % n][0], pts[(i + 1) % n][1]);
      if (a.d < NEAR && b.d < NEAR) { pen = false; continue; }
      let aClip = false;
      if (a.d < NEAR) { const k = (NEAR - a.d) / (b.d - a.d); a = { r: a.r + (b.r - a.r) * k, up: a.up + (b.up - a.up) * k, d: NEAR }; aClip = true; }
      else if (b.d < NEAR) { const k = (NEAR - a.d) / (b.d - a.d); b = { r: a.r + (b.r - a.r) * k, up: a.up + (b.up - a.up) * k, d: NEAR }; }
      const sa = scr(a), sb = scr(b);
      if (!pen || aClip) ctx.moveTo(sa[0], sa[1]);
      ctx.lineTo(sb[0], sb[1]);
      pen = !(b.d === NEAR);
    }
  }

  fillPoly3(pts: [number, number][], y: number) {
    const ctx = this.ctx, c = this.cam;
    const NEAR = 0.8;
    const cam = pts.map(([x, z]) => {
      const dx = x - c.x, dz = z - c.z, yr = y - c.y;
      const f = dx * c.fx + dz * c.fz;
      return { r: dx * c.rx + dz * c.rz, up: yr * c.cp + f * c.sp, d: f * c.cp - yr * c.sp };
    });
    const out: { r: number; up: number; d: number }[] = [];
    for (let i = 0; i < cam.length; i++) {
      const a = cam[i], b = cam[(i + 1) % cam.length];
      const ain = a.d >= NEAR, bin = b.d >= NEAR;
      if (ain) out.push(a);
      if (ain !== bin) {
        const k = (NEAR - a.d) / (b.d - a.d);
        out.push({ r: a.r + (b.r - a.r) * k, up: a.up + (b.up - a.up) * k, d: NEAR });
      }
    }
    if (out.length < 3) return;
    ctx.beginPath();
    out.forEach((q, i) => {
      const sx = this.W / 2 + (q.r / q.d) * this.focal, sy = this.H / 2 - (q.up / q.d) * this.focal + this.H * 0.04;
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    });
    ctx.closePath();
    ctx.fill();
  }

  circlePts(x: number, z: number, r: number, n = 48): [number, number][] {
    const out: [number, number][] = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; out.push([x + Math.sin(a) * r, z + Math.cos(a) * r]); }
    return out;
  }

  render() {
    const ctx = this.ctx;
    const { W, H } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    this.setCam();
    ctx.save();
    if (this.shake > 0) ctx.translate(rnd(-1, 1) * this.shake * 12, rnd(-1, 1) * this.shake * 12);
    this.drawSky();
    this.drawGround();
    this.drawWorld();
    ctx.restore();

    // overlays
    if (this.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${this.flash * 0.7})`; ctx.fillRect(0, 0, W, H); }
    if (this.cine?.kind === 'storm') drawStorm(this);
    if (this.timeFreeze > 0) { ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = 'rgba(128,128,128,0.9)'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(120,200,255,0.1)'; ctx.fillRect(0, 0, W, H); }
    if (!this.cine && (this.hurtFlash > 0 || this.p.hp / this.p.max < 0.3)) {
      const a = Math.max(this.hurtFlash * 0.5, this.p.hp / this.p.max < 0.3 ? 0.18 + 0.1 * Math.sin(this.clock * 6) : 0);
      const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.85);
      g.addColorStop(0, 'rgba(255,0,60,0)'); g.addColorStop(1, `rgba(255,0,60,${a})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    // vignette
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H * 1.0);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

    if (!this.cine) this.drawMinimap();
    if (this.cine) drawCine(this);
    if (this.ult.active) this.drawUlt();
  }

  drawSky() {
    const ctx = this.ctx, { W, H, focal } = this;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, this.theme.sky[0]); g.addColorStop(0.55, this.theme.sky[1]); g.addColorStop(1, '#020106');
    ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
    const yaw = this.cam.yaw;
    // nebula blobs
    const blobs = [[0.6, 0.3, 0.5], [2.4, 0.22, 0.6], [-2.2, 0.35, 0.45], [-0.8, 0.4, 0.35]];
    ctx.globalCompositeOperation = 'lighter';
    blobs.forEach(([a, ey, sz], i) => {
      const x = W / 2 + wrapA(a - yaw) * focal * 0.9;
      const y = H * ey;
      const r = H * sz;
      if (x < -r || x > W + r) return;
      const gg = ctx.createRadialGradient(x, y, 0, x, y, r);
      gg.addColorStop(0, hexA(i % 2 ? this.theme.planet : this.theme.accent, 0.16));
      gg.addColorStop(1, hexA(this.theme.accent, 0));
      ctx.fillStyle = gg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    });
    ctx.globalCompositeOperation = 'source-over';
    // stars
    for (const s of this.stars) {
      const x = W / 2 + wrapA(s.a - yaw) * focal * 0.9;
      if (x < -2 || x > W + 2) continue;
      const y = H * 0.42 - s.e * focal * 0.8;
      if (y < -2 || y > H + 2) continue;
      const tw = 0.6 + 0.4 * Math.sin(this.clock * 2 + s.tw);
      ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.5 * tw})`;
      ctx.fillRect(x, y, s.s, s.s);
    }
    // planet / giant
    const px = W / 2 + wrapA(1.1 - yaw) * focal * 0.9, py = H * 0.2, pr = H * 0.17;
    if (px > -pr * 2 && px < W + pr * 2) {
      const pg = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.3, pr * 0.1, px, py, pr);
      pg.addColorStop(0, this.theme.accent); pg.addColorStop(0.35, this.theme.planet); pg.addColorStop(1, '#000');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
      ctx.strokeStyle = hexA(this.theme.accent, 0.4); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(px, py, pr * 1.7, pr * 0.3, -0.3, 0, TAU); ctx.stroke();
    }
    // distant black hole
    const bx = W / 2 + wrapA(-1.9 - yaw) * focal * 0.9, by = H * 0.26, br = H * 0.07;
    if (bx > -br * 4 && bx < W + br * 4) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = hexA(this.theme.accent, 0.6); ctx.lineWidth = br * 0.25;
      ctx.beginPath(); ctx.ellipse(bx, by, br * 2.2, br * 0.55, 0.2, 0, TAU); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.fill();
    }
  }

  drawGround() {
    const ctx = this.ctx;
    const accent = this.theme.accent;
    const rim = this.circlePts(0, 0, ARENA, 96);
    // platform fill
    ctx.fillStyle = 'rgba(4,2,12,0.82)';
    this.fillPoly3(rim, 0);
    ctx.fillStyle = hexA(accent, 0.05);
    this.fillPoly3(rim, 0);
    // grid
    const nebula = this.hazard?.type === 'nebula';
    ctx.lineWidth = 1;
    ctx.strokeStyle = hexA(nebula ? '#b36bff' : accent, 0.2);
    ctx.beginPath();
    for (let r = 12; r < ARENA; r += 12) this.strokeLine3(this.circlePts(0, 0, r, 72), 0, true);
    for (let c = -40; c <= 40; c += 8) {
      const h = Math.sqrt(ARENA * ARENA - c * c);
      this.strokeLine3([[c, -h], [c, 0], [c, h]], 0);
      this.strokeLine3([[-h, c], [0, c], [h, c]], 0);
    }
    ctx.stroke();
    // rim
    ctx.save();
    ctx.shadowColor = accent; ctx.shadowBlur = 14;
    ctx.strokeStyle = hexA(accent, 0.9); ctx.lineWidth = 3;
    ctx.beginPath(); this.strokeLine3(rim, 0, true); ctx.stroke();
    ctx.restore();
    // underside rim
    ctx.strokeStyle = hexA(accent, 0.25); ctx.lineWidth = 2;
    ctx.beginPath(); this.strokeLine3(rim, -2.5, true); ctx.stroke();
    // rings (shockwaves)
    ctx.globalCompositeOperation = 'lighter';
    for (const r of this.rings) {
      if (r.t < 0) continue;
      const k = r.t / r.dur;
      ctx.strokeStyle = hexA(r.color, (1 - k) * 0.9);
      ctx.lineWidth = 4 * (1 - k) + 1;
      ctx.beginPath(); this.strokeLine3(this.circlePts(r.x, r.z, 1 + (r.max - 1) * (1 - Math.pow(1 - k, 2)), 56), 0.1, true); ctx.stroke();
    }
    // zones
    for (const z of this.zones) {
      if (z.t < 0) continue;
      const k = z.t / z.dur;
      const zc = z.kind === 'silence' ? '#b58cff' : z.color;
      ctx.fillStyle = hexA(zc, 0.08 + 0.3 * k * k);
      this.fillPoly3(this.circlePts(z.x, z.z, z.r, 36), 0.05);
      ctx.strokeStyle = hexA(zc, 0.9); ctx.lineWidth = 2;
      if (z.kind === 'silence') ctx.setLineDash([6, 6]);
      ctx.beginPath(); this.strokeLine3(this.circlePts(z.x, z.z, z.r, 36), 0.05, true); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = hexA(zc, 0.6);
      ctx.beginPath(); this.strokeLine3(this.circlePts(z.x, z.z, z.r * k, 28), 0.05, true); ctx.stroke();
      if (z.kind === 'meteor') {
        const hh = 40 * (1 - k * k);
        if (this.proj(z.x + 5 * (1 - k), hh + 7, z.z + 3 * (1 - k), this.pa) && this.proj(z.x, hh, z.z, this.pb)) {
          ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = hexA('#ffffff', 0.7); ctx.lineWidth = 3 + this.pb.s * 0.08; ctx.beginPath(); ctx.moveTo(this.pa.x, this.pa.y); ctx.lineTo(this.pb.x, this.pb.y); ctx.stroke();
          ctx.fillStyle = hexA(z.color, 0.9); ctx.beginPath(); ctx.arc(this.pb.x, this.pb.y, 4 + this.pb.s * 0.35, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'lighter';
        }
      }
    }
    // everfrost trail
    if (this.frostTrail.length) {
      for (const f of this.frostTrail) { const a = 1 - f.t / 2.2; ctx.fillStyle = hexA('#bff4ff', 0.28 * a); this.fillPoly3(this.circlePts(f.x, f.z, 1.7, 8), 0.04); }
    }
    ctx.globalCompositeOperation = 'source-over';
    drawMechGround(this);
    drawHazGround(this);
    ctx.globalCompositeOperation = 'lighter';
    // hazards on ground
    const h = this.hazard;
    if (h && h.type === 'pulsar') {
      const dx = Math.cos(h.angle), dz = Math.sin(h.angle);
      for (const [w, a] of [[16, 0.15], [8, 0.35], [3, 0.95]] as [number, number][]) {
        ctx.strokeStyle = hexA('#ff7bf0', a); ctx.lineWidth = w;
        ctx.beginPath(); this.strokeLine3([[-dx * ARENA, -dz * ARENA], [0, 0], [dx * ARENA, dz * ARENA]], 0.6); ctx.stroke();
      }
    }
    if (h && h.type === 'holes') {
      for (const hole of h.holes) {
        ctx.strokeStyle = hexA('#b36bff', 0.35); ctx.lineWidth = 2;
        ctx.beginPath(); this.strokeLine3(this.circlePts(hole.x, hole.z, 14, 40), 0.05, true); ctx.stroke();
      }
    }
    // singularity field
    const p = this.p;
    if (p.channel && this.state === 'playing') {
      const R = 16 + 2.5 * this.lv('horizon');
      ctx.strokeStyle = hexA('#b36bff', 0.35); ctx.lineWidth = 2;
      ctx.beginPath(); this.strokeLine3(this.circlePts(p.x, p.z, R, 56), 0.1, true); ctx.stroke();
      ctx.strokeStyle = hexA('#ff9a3c', 0.5);
      for (let i = 0; i < 10; i++) {
        const a0 = (i / 10) * TAU - this.clock * 3;
        const pts: [number, number][] = [];
        for (let k = 0; k <= 12; k++) {
          const q = k / 12; const rr = R * (1 - q * 0.88); const a = a0 + q * 2.6;
          pts.push([p.x + Math.sin(a) * rr, p.z + Math.cos(a) * rr]);
        }
        ctx.beginPath(); this.strokeLine3(pts, 0.15); ctx.stroke();
      }
      ctx.strokeStyle = hexA('#ff5577', 0.5);
      ctx.beginPath(); this.strokeLine3(this.circlePts(p.x, p.z, 6.5, 32), 0.15, true); ctx.stroke();
    }
    if (this.cfg.skin === 'grey') {
      ctx.strokeStyle = hexA('#d4d6dd', 0.12 + 0.06 * Math.sin(this.clock * 3)); ctx.lineWidth = 2;
      ctx.beginPath(); this.strokeLine3(this.circlePts(p.x, p.z, 35, 60), 0.1, true); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  drawWorld() {
    const ctx = this.ctx;
    const a = this.pa;
    type Item = { d: number; fn: () => void };
    const items: Item[] = [];
    // shadows first
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    const shadow = (x: number, z: number, r: number) => {
      if (!this.proj(x, 0, z, a)) return;
      ctx.beginPath(); ctx.ellipse(a.x, a.y, r * a.s * 1.1, r * a.s * 0.45, 0, 0, TAU); ctx.fill();
    };
    shadow(this.p.x, this.p.z, 2.2);
    for (const e of this.enemies) if (!e.dead) shadow(e.x, e.z, e.r);

    const t = this.clock;
    // mini holes
    if (this.hazard?.type === 'holes') {
      for (const hole of this.hazard.holes) {
        if (this.proj(hole.x, 1.2, hole.z, this.pb)) {
          const { x, y, s, d } = this.pb; const cp = { x, y, s, d };
          items.push({ d, fn: () => {
            const r = 2.2 * cp.s;
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = 'rgba(255,154,60,0.8)'; ctx.lineWidth = r * 0.25;
            ctx.beginPath(); ctx.ellipse(cp.x, cp.y, r * 1.8, r * 0.5, t, 0, TAU); ctx.stroke();
            ctx.globalCompositeOperation = 'source-over';
            ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cp.x, cp.y, r, 0, TAU); ctx.fill();
            ctx.strokeStyle = '#b36bff'; ctx.lineWidth = 2; ctx.stroke();
          } });
        }
      }
    }
    // orbs
    for (const o of this.orbs) {
      if (!this.proj(o.x, 1 + Math.sin(t * 5 + o.x) * 0.2, o.z, this.pb)) continue;
      const { x, y, s, d } = this.pb; const cp = { x, y, s };
      items.push({ d, fn: () => {
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(cp.x, cp.y, 0, cp.x, cp.y, 1.1 * cp.s);
        g.addColorStop(0, 'rgba(255,240,150,1)'); g.addColorStop(1, 'rgba(255,200,40,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cp.x, cp.y, 1.1 * cp.s, 0, TAU); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      } });
    }
    // projectiles
    for (const q of this.projs) {
      if (!this.proj(q.x, 1.4, q.z, this.pb)) continue;
      const { x, y, s, d } = this.pb; const cp = { x, y, s };
      items.push({ d, fn: () => {
        ctx.globalCompositeOperation = 'lighter';
        const r = q.r * cp.s * (q.friendly ? 1.1 : 1.5);
        const g = ctx.createRadialGradient(cp.x, cp.y, 0, cp.x, cp.y, r * 2);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, q.color); g.addColorStop(1, hexA(q.color, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cp.x, cp.y, r * 2, 0, TAU); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      } });
    }
    // enemies
    for (const e of this.enemies) {
      if (e.dead) continue;
      const isBoss = e.kind === 'boss' && e.def;
      const hover = isBoss ? e.r * 1.2 + 0.5 + Math.sin(t * 1.5 + e.wob) * 0.3 : 1.2 + e.r * 0.6 + Math.sin(t * 2 + e.wob) * 0.25;
      if (!this.proj(e.x, hover, e.z, this.pb)) continue;
      const { x, y, s, d } = this.pb; const cp = { x, y, s };
      items.push({ d, fn: () => {
        if (isBoss) { drawBossEntity(this, e, cp); return; }
        const spawnA = e.spawnT > 0 ? 0.25 + 0.4 * Math.abs(Math.sin(t * 20)) : 1;
        drawCreature(ctx, cp.x, cp.y, e.r * cp.s, e.color, e.color2, e.shape, e.arms, t + e.wob, spawnA, e.flash > 0 ? 1 : 0);
        if (e.stasis) {
          const rr = e.r * cp.s * 1.55; ctx.save(); ctx.fillStyle = 'rgba(130,225,255,0.22)'; ctx.strokeStyle = 'rgba(210,252,255,0.95)'; ctx.lineWidth = 2.5; ctx.beginPath();
          for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.5; ctx.lineTo(cp.x + Math.cos(a) * rr, cp.y + Math.sin(a) * rr * 1.1); } ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cp.x - rr * 0.5, cp.y - rr * 0.6); ctx.lineTo(cp.x + rr * 0.1, cp.y + rr * 0.2); ctx.lineTo(cp.x + rr * 0.6, cp.y - rr * 0.1); ctx.stroke(); ctx.restore();
        }
        if (e.kind === 'dummy') {
          ctx.fillStyle = '#7fe9ff'; ctx.font = `${Math.max(10, 0.6 * cp.s)}px monospace`; ctx.textAlign = 'center';
          ctx.fillText('TARGET DUMMY', cp.x, cp.y - e.r * cp.s * 1.5);
        } else if (e.kind !== 'boss' && e.hp < e.max) {
          const w = e.r * cp.s * 1.6, hh = Math.max(2, cp.s * 0.2);
          ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(cp.x - w / 2, cp.y - e.r * cp.s * 1.5, w, hh);
          ctx.fillStyle = '#ff5577'; ctx.fillRect(cp.x - w / 2, cp.y - e.r * cp.s * 1.5, w * Math.max(0, e.hp / e.max), hh);
        }
      } });
    }
    drawHazItems(this, items);
    drawMechItems(this, items);
    // party members
    for (const o of this.otherPlayers()) {
      if (this.proj(o.x, 1.4, o.z, this.pb)) {
        const cp = { ...this.pb };
        items.push({ d: cp.d, fn: () => {
          this.drawAura(o, o.prismatic, o.skin || 'void');
          this.drawPlayer(o, o.skin || 'void', !!o.crown, o.forge || {}, !!o.prismatic);
          ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.font = `bold ${Math.max(10, cp.s * 0.7)}px sans-serif`; ctx.textAlign = 'center';
          ctx.strokeText(o.name || 'ally', cp.x, cp.y - cp.s * 3.8); ctx.fillText(o.name || 'ally', cp.x, cp.y - cp.s * 3.8);
        } });
      }
    }
    // binary singularity twin
    if (this.twin && this.proj(this.twin.x, 1.4, this.twin.z, this.pb)) {
      const cp = { ...this.pb }; items.push({ d: cp.d, fn: () => { this.drawPlayer(this.twin, 'twin', false, {}, false, 0.95); } });
    }
    // glory++++ afterimages
    if (this.aft.length && !(this.isPvp && this.p.dead)) for (const q of this.aft) {
      if (!this.proj(q.x, 1.4, q.z, this.pb)) continue; const cp = { ...this.pb }; const k = 1 - q.t / 0.5;
      items.push({ d: cp.d + 0.5, fn: () => { this.drawPlayer({ x: q.x, z: q.z, facing: q.f, walk: q.w, moving: 1, stance: this.p.stance, iframes: 0 }, this.cfg.skin, false, this.cfg.forge || {}, false, 0.35 * k); } });
    }
    // player
    const hostDead = this.isPvp && (this.p.dead || (this.isClient && this.p.hp <= 0));
    if (!hostDead && (this.state !== 'lost' || this.endTimer > 1.6 || this.isPvp)) {
      if (this.proj(this.p.x, 1.4, this.p.z, this.pb)) items.push({ d: this.pb.d, fn: () => { this.drawAura(this.p, !!this.cfg.prismatic); this.drawPlayer(); } });
    }
    items.sort((m, n) => n.d - m.d);
    for (const it of items) it.fn();

    drawTether(this);
    this.drawOtherTethers(); this.drawResonance(); if (this.isPvp) this.drawPvpMarks();
    // singularity pull lines
    if (this.p.channel) {
      ctx.globalCompositeOperation = 'lighter';
      for (const e of this.enemies) {
        if (e.dead || this.t - e.pulledT > 0.1) continue;
        if (!this.proj(e.x, 1.5, e.z, this.pb) || !this.proj(this.p.x, 1.5, this.p.z, a)) continue;
        ctx.strokeStyle = 'rgba(179,107,255,0.45)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(this.pb.x, this.pb.y); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    // particles
    ctx.globalCompositeOperation = 'lighter';
    for (const q of this.parts) {
      if (!this.proj(q.x, q.y, q.z, a)) continue;
      const k = Math.max(0, q.life / q.max);
      ctx.fillStyle = hexA(q.color, Math.min(1, k * 1.4));
      const r = Math.max(1, q.size * a.s * k);
      ctx.fillRect(a.x - r / 2, a.y - r / 2, r, r);
    }
    ctx.globalCompositeOperation = 'source-over';
    // floating texts
    for (const f of this.texts) {
      if (!this.proj(f.x, f.y + (1.2 - f.t) * 2, f.z, a)) continue;
      ctx.globalAlpha = Math.min(1, f.t * 2);
      ctx.fillStyle = f.color; ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
      ctx.font = `bold ${Math.max(11, 0.6 * a.s * f.size)}px sans-serif`; ctx.textAlign = 'center';
      ctx.strokeText(f.text, a.x, a.y); ctx.fillText(f.text, a.x, a.y);
      ctx.globalAlpha = 1;
    }
  }


  /** silk lines of other party members (so everyone can see webs cross) */
  drawOtherTethers() {
    if (this.isPvp) return;
    const ctx = this.ctx, a = this.pa, b = this.pb;
    for (const o of this.otherPlayers()) {
      const tt = Array.isArray(o.tt) ? o.tt : o.tt ? [o.tt.x, o.tt.z] : null; if (!tt) continue;
      if (!this.proj(o.x, 2.4, o.z, a) || !this.proj(tt[0], 2.4, tt[1], b)) continue;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (const [w, al] of [[7, 0.15], [2.4, 0.7]] as number[][]) { ctx.strokeStyle = hexA('#9fe8ff', al); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      ctx.restore();
    }
  }

  /** Twin-Tether Resonance laser wires */
  drawResonance() {
    if (!this.wires.length) return;
    const ctx = this.ctx, a = this.pa, b = this.pb;
    for (const w of this.wires) {
      if (!this.proj(w.x1, 2.2, w.z1, a) || !this.proj(w.x2, 2.2, w.z2, b)) continue;
      const fl = 0.75 + 0.25 * Math.sin(this.clock * 38); const col = w.k ? '#ff9ad5' : '#7fe9ff';
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (const [lw, al, c] of [[22, 0.1, col], [11, 0.3, col], [4.5, 0.9, '#ffffff']] as any[]) {
        ctx.strokeStyle = hexA(c, al * fl); ctx.lineWidth = lw;
        ctx.beginPath(); ctx.moveTo(a.x, a.y);
        const segs = 9; for (let i = 1; i < segs; i++) { const u = i / segs; ctx.lineTo(a.x + (b.x - a.x) * u + Math.sin(this.clock * 30 + i * 2) * 4, a.y + (b.y - a.y) * u + Math.cos(this.clock * 26 + i) * 4); }
        ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      ctx.restore();
      ctx.save(); ctx.textAlign = 'center'; ctx.font = `bold ${Math.max(10, (a.s + b.s) * 0.3)}px Orbitron, sans-serif`; ctx.fillStyle = col; ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - 14; ctx.strokeText(w.k ? 'WEB CROSS · RESONANCE' : 'TWIN-TETHER RESONANCE', mx, my); ctx.fillText(w.k ? 'WEB CROSS · RESONANCE' : 'TWIN-TETHER RESONANCE', mx, my); ctx.restore();
    }
  }

  /** PvP: team rings, names and health bars over every duellist */
  drawPvpMarks() {
    const ctx = this.ctx, a = this.pa, b = this.pb;
    const marks: { x: number; z: number; name: string; hp: number; max: number; team: number; me: boolean }[] = [];
    const myTeam = this.myTeam();
    if (this.isClient) for (const x of this.pls) marks.push({ x: x.id === this.myId ? this.p.x : x.x, z: x.id === this.myId ? this.p.z : x.z, name: x.name, hp: x.hp, max: x.max, team: x.tm ?? 0, me: x.id === this.myId });
    else for (const o of this.pvpPlayers()) marks.push({ x: o.pl.x, z: o.pl.z, name: o.pl.name || party.me.name, hp: o.pl.hp, max: o.pl.max, team: this.teamOf(o.id), me: o.id === this.myId });
    for (const m of marks) {
      if (m.hp <= 0 || !this.proj(m.x, 0.15, m.z, a) || !this.proj(m.x, 4.6, m.z, b)) continue;
      const col = m.team === 0 ? '#4ad8ff' : '#ff5a7a';
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = hexA(col, m.team === myTeam ? 0.9 : 0.8); ctx.lineWidth = Math.max(2, a.s * 0.16);
      ctx.beginPath(); ctx.ellipse(a.x, a.y, a.s * 2.9, a.s * 1.1, 0, 0, TAU); ctx.stroke(); ctx.restore();
      const w = Math.max(30, b.s * 3.2), h = Math.max(4, b.s * 0.3);
      ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(b.x - w / 2, b.y - h, w, h);
      ctx.fillStyle = col; ctx.fillRect(b.x - w / 2, b.y - h, w * Math.max(0, m.hp / m.max), h);
      ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = `bold ${Math.max(10, b.s * 0.65)}px sans-serif`;
      const lab = (m.me ? '▼ YOU · ' : '') + (m.name || 'duelist'); ctx.strokeText(lab, b.x, b.y - h - 4); ctx.fillText(lab, b.x, b.y - h - 4);
    }
  }

  otherPlayers(): any[] {
    if (this.isClient) return this.pls.filter((x: any) => x.id !== this.myId && x.hp > 0).map((x: any) => ({ ...x, facing: x.f, stance: x.s, iframes: x.inv ? 0.1 : 0, walk: x.w, moving: x.mv, channel: !!x.ch, skin: x.sk, crown: !!x.cr, forge: x.fg, prismatic: !!x.pr, team: x.tm }));
    return this.remotes.filter((r) => !r.dead);
  }

  drawAura(pl: any, prismatic: boolean, skinId: string = this.cfg.skin) {
    const gt = gloryTier(skinId), frost = skinId === 'everfrost';
    if (!prismatic && !frost && gt < 1) return;
    const ctx = this.ctx;
    if (!this.proj(pl.x, 0.2, pl.z, this.pa)) return;
    const a = this.pa; ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const t = this.clock, look = getSkin(skinId);
    if (prismatic) for (let i = 0; i < 7; i++) { ctx.strokeStyle = hsl2hex(((t * 70 + i * 51) % 360)); ctx.globalAlpha = 0.55; ctx.lineWidth = Math.max(2, a.s * 0.18); ctx.beginPath(); ctx.ellipse(a.x, a.y, a.s * (3 + i * 0.28), a.s * (1.2 + i * 0.1), t * 0.6 + i * 0.4, 0, TAU); ctx.stroke(); }
    else if (frost) { ctx.strokeStyle = '#aef0ff'; ctx.globalAlpha = 0.35; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(a.x, a.y, a.s * 4, a.s * 1.6, 0, 0, TAU); ctx.stroke(); }
    if (gt >= 1) {
      ctx.strokeStyle = look.ring; ctx.globalAlpha = 0.28 + gt * 0.05; ctx.lineWidth = Math.max(1.5, a.s * 0.12);
      ctx.beginPath(); ctx.ellipse(a.x, a.y, a.s * 3.4, a.s * 1.3, 0, 0, TAU); ctx.stroke();
    }
    if (gt >= 2) {
      ctx.strokeStyle = look.ring2; ctx.globalAlpha = 0.5; ctx.lineWidth = Math.max(1.5, a.s * 0.1);
      ctx.beginPath(); ctx.ellipse(a.x, a.y, a.s * 4.1, a.s * 1.6, t * 0.9, 0, Math.PI * 1.3); ctx.stroke();
    }
    if (gt >= 4) {
      for (let i = 0; i < 3; i++) { ctx.strokeStyle = i % 2 ? look.ring2 : look.ring; ctx.globalAlpha = 0.45; ctx.lineWidth = Math.max(1.5, a.s * 0.1); ctx.beginPath(); ctx.ellipse(a.x, a.y - a.s * (0.4 + i * 0.5), a.s * (3.4 + i * 0.5), a.s * (1.3 + i * 0.2), -t * (0.5 + i * 0.2), 0, TAU * 0.8); ctx.stroke(); }
      for (let i = 0; i < 7; i++) { const an = t * 1.2 + (i / 7) * TAU; const sx = a.x + Math.cos(an) * a.s * 3.8, sy = a.y - a.s * 1.4 + Math.sin(an) * a.s * 1.5; ctx.fillStyle = i % 2 ? '#ffffff' : look.ring; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(sx, sy, Math.max(1.5, a.s * 0.14), 0, TAU); ctx.fill(); }
    }
    if (gt >= 5 && this.proj(pl.x, 5.6, pl.z, this.pb)) {
      const h = this.pb; const R = h.s * 2.2;
      ctx.globalAlpha = 0.95; ctx.strokeStyle = '#fff6c8'; ctx.shadowColor = look.ring; ctx.shadowBlur = 18; ctx.lineWidth = Math.max(2, h.s * 0.16);
      ctx.beginPath(); ctx.ellipse(h.x, h.y, R, R * 0.32, 0, 0, TAU); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.strokeStyle = look.ring; ctx.globalAlpha = 0.6; ctx.lineWidth = Math.max(1, h.s * 0.08); ctx.beginPath(); ctx.ellipse(h.x, h.y, R * 1.25, R * 0.4, 0, 0, TAU); ctx.stroke();
      for (let i = 0; i < 14; i++) { const an = (i / 14) * TAU + t * 0.7; const c0 = Math.cos(an), s0 = Math.sin(an); ctx.globalAlpha = 0.35 + 0.3 * Math.sin(t * 4 + i); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(h.x + c0 * R * 1.05, h.y + s0 * R * 0.34); ctx.lineTo(h.x + c0 * R * 1.55, h.y + s0 * R * 0.5 - R * 0.15); ctx.stroke(); }
    }
    ctx.restore();
  }

  drawPlayer(pl: any = this.p, skinId: string = this.cfg.skin, crownOn: boolean = this.cfg.crown, forge: any = this.cfg.forge || {}, _pris: boolean = false, alpha = 1) {
    const ctx = this.ctx, p = pl;
    const skin = getSkin(skinId); const gt = gloryTier(skinId);
    const S = p.stance === 'S';
    const core = forge.core as string | undefined, node = forge.node as string | undefined;
    const ring = S ? (core || skin.ring) : (core || '#eafcff');
    const ring2 = S ? (core || skin.ring2) : '#7fe9ff';
    const legC = node || ring, nodeC = node || skin.ring2;
    const t = this.clock;
    const f = p.facing;
    const fx = Math.sin(f), fz = Math.cos(f);
    const parts: { d: number; fn: () => void }[] = [];
    const A = { x: 0, y: 0, s: 0, d: 0 }, K = { x: 0, y: 0, s: 0, d: 0 }, F = { x: 0, y: 0, s: 0, d: 0 };
    const angs = [0.5, 1.05, 1.7, 2.3];
    const blink = p.iframes > 0 && Math.floor(t * 20) % 2 === 0 ? 0.5 : 1;
    ctx.globalAlpha = blink * alpha;
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1, k = i >> 1;
      const ang = f + side * angs[k];
      const dx = Math.sin(ang), dz = Math.cos(ang);
      const ph = p.walk * 2 + k * 1.7 + (side > 0 ? Math.PI : 0);
      const reach = 3.6 + 0.6 * Math.cos(ph) * p.moving + Math.sin(t * 2 + i) * 0.08;
      const lift = Math.max(0, Math.sin(ph)) * 1.0 * p.moving;
      const hx = p.x + dx * 0.6, hz = p.z + dz * 0.6;
      const kx = p.x + dx * reach * 0.6, kz = p.z + dz * reach * 0.6;
      const ffx = p.x + dx * reach, ffz = p.z + dz * reach;
      if (!this.proj(hx, 1.3, hz, A) || !this.proj(kx, 3.2 + lift * 0.5, kz, K) || !this.proj(ffx, lift, ffz, F)) continue;
      const ax = A.x, ay = A.y, kx2 = K.x, ky2 = K.y, fx2 = F.x, fy2 = F.y, sc = K.s;
      parts.push({ d: K.d, fn: () => {
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.strokeStyle = hexA(legC, 0.8); ctx.lineWidth = 0.34 * sc;
        if (gt >= 3) { ctx.shadowColor = legC; ctx.shadowBlur = 10 + gt * 2; }
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(kx2, ky2); ctx.lineTo(fx2, fy2); ctx.stroke(); ctx.shadowBlur = 0;
        ctx.strokeStyle = '#050309'; ctx.lineWidth = 0.22 * sc;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(kx2, ky2); ctx.lineTo(fx2, fy2); ctx.stroke();
        ctx.fillStyle = '#000'; ctx.strokeStyle = nodeC; ctx.lineWidth = node ? 2.6 : 1.5;
        if (node) { ctx.shadowColor = node; ctx.shadowBlur = 10; }
        ctx.beginPath(); ctx.arc(kx2, ky2, 0.2 * sc, 0, TAU); ctx.fill(); ctx.stroke();
      } });
    }
    const body = (bx: number, bz: number, by: number, r: number, tilt: number, head: boolean) => {
      if (!this.proj(bx, by, bz, A)) return;
      const cx = A.x, cy = A.y, rr = r * A.s;
      parts.push({ d: A.d, fn: () => {
        // glow
        ctx.globalCompositeOperation = 'lighter';
        const gr = rr * (2.6 + (gt >= 3 ? 0.9 : 0)); const g = ctx.createRadialGradient(cx, cy, rr * 0.8, cx, cy, gr);
        g.addColorStop(0, hexA(S ? skin.glow : '#bff6ff', S ? 0.45 + (gt >= 3 ? 0.3 : 0) : 0.7)); g.addColorStop(1, hexA(skin.glow, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, gr, 0, TAU); ctx.fill();
        // accretion ring back
        const rot = t * (S ? 2.5 : 0.8) + tilt;
        const rg = ctx.createLinearGradient(cx - rr * 2, cy, cx + rr * 2, cy);
        rg.addColorStop(0, ring2); rg.addColorStop(0.5, ring); rg.addColorStop(1, ring2);
        ctx.strokeStyle = rg; ctx.lineWidth = rr * (S ? 0.28 : 0.12);
        ctx.beginPath(); ctx.ellipse(cx, cy, rr * 1.75, rr * 0.5, rot * 0.1 + 0.25, Math.PI, TAU); ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
        // horizon
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, TAU); ctx.fill();
        ctx.strokeStyle = hexA(ring, 0.95); ctx.lineWidth = Math.max(1.5, rr * (S ? 0.07 : 0.14));
        ctx.beginPath(); ctx.arc(cx, cy, rr, 0, TAU); ctx.stroke();
        // ring front
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = rg; ctx.lineWidth = rr * (S ? 0.28 : 0.12);
        ctx.beginPath(); ctx.ellipse(cx, cy, rr * 1.75, rr * 0.5, rot * 0.1 + 0.25, 0, Math.PI); ctx.stroke();
        if (!S) {
          ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5;
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * TAU + t;
            ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * rr * 1.2, cy + Math.sin(a) * rr * 1.2);
            ctx.lineTo(cx + Math.cos(a) * rr * (1.8 + 0.4 * Math.sin(t * 6 + i)), cy + Math.sin(a) * rr * (1.8 + 0.4 * Math.sin(t * 6 + i))); ctx.stroke();
          }
        }
        ctx.globalCompositeOperation = 'source-over';
        if (head) {
          ctx.fillStyle = '#fff';
          for (let i = 0; i < 6; i++) {
            const ex = ((i % 3) - 1) * rr * 0.38, ey = (i < 3 ? -0.15 : 0.18) * rr;
            ctx.beginPath(); ctx.arc(cx + ex, cy + ey, Math.max(1, rr * 0.07), 0, TAU); ctx.fill();
          }
          if (crownOn) {
            ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#fff3a0'; ctx.lineWidth = 1;
            ctx.beginPath();
            const w = rr * 0.9, h0 = cy - rr * 0.95;
            ctx.moveTo(cx - w, h0); ctx.lineTo(cx - w, h0 - rr * 0.7); ctx.lineTo(cx - w * 0.5, h0 - rr * 0.3); ctx.lineTo(cx, h0 - rr * 0.9);
            ctx.lineTo(cx + w * 0.5, h0 - rr * 0.3); ctx.lineTo(cx + w, h0 - rr * 0.7); ctx.lineTo(cx + w, h0); ctx.closePath();
            ctx.fill(); ctx.stroke();
          }
        }
      } });
    };
    body(p.x - fx * 1.5, p.z - fz * 1.5, 1.5, 1.25, 0, false);
    body(p.x + fx * 0.9, p.z + fz * 0.9, 1.6, 0.8, 1, true);
    parts.sort((m, n) => n.d - m.d);
    parts.forEach((q) => q.fn());
    ctx.globalAlpha = 1;
  }

  drawMinimap() {
    const ctx = this.ctx, { H } = this;
    const R = Math.min(70, H * 0.12);
    const cx = R + 16, cy = H - R - 16;
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = 'rgba(5,3,12,0.7)';
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
    ctx.strokeStyle = hexA(this.theme.accent, 0.6); ctx.lineWidth = 2; ctx.stroke();
    ctx.clip();
    const sc = R / (ARENA * 0.8);
    const tx = (x: number, z: number) => {
      const dx = x - this.p.x, dz = z - this.p.z;
      const r = dx * this.cam.rx + dz * this.cam.rz, f = dx * this.cam.fx + dz * this.cam.fz;
      return [cx + r * sc, cy - f * sc];
    };
    // arena edge
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU; const [x, y] = tx(Math.sin(a) * ARENA, Math.cos(a) * ARENA); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke();
    for (const o of this.orbs) { const [x, y] = tx(o.x, o.z); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 1, y - 1, 2, 2); }
    for (const e of this.enemies) {
      if (e.dead) continue;
      const [x, y] = tx(e.x, e.z);
      ctx.fillStyle = e.kind === 'boss' ? '#ff2e63' : e.kind === 'dummy' ? '#7fe9ff' : '#ff9a9a';
      ctx.beginPath(); ctx.arc(x, y, e.kind === 'boss' ? 5 : 2.5, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(cx, cy - 6); ctx.lineTo(cx + 4, cy + 4); ctx.lineTo(cx - 4, cy + 4); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  drawUlt() {
    const ctx = this.ctx, { W, H } = this;
    const u = this.ult, t = u.t;
    const cx = W / 2, cy = H / 2;
    // 1. negative colours: invert the frozen frame
    ctx.save();
    ctx.globalCompositeOperation = 'difference';
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    // strobing inversion pulse
    if (t < 0.5) {
      ctx.fillStyle = `rgba(255,255,255,${0.35 * Math.abs(Math.sin(t * 40))})`;
      ctx.fillRect(0, 0, W, H);
    }

    // 2. rift (drawn first so mandibles overlay it)
    const open = clamp((t - 1.3) / 0.9, 0, 1);
    const fade = clamp((3.4 - t) / 0.5, 0, 1);
    if (open > 0) {
      const n = u.rift.length;
      const pts: [number, number][] = [];
      for (let i = 0; i < n; i++) pts.push([cx + u.rift[i] * W + Math.sin(i * 12.9) * 8, (i / (n - 1)) * (H + 40) - 20]);
      const wid = (i: number) => (Math.sin((i / (n - 1)) * Math.PI) * 0.8 + 0.2) * open * W * 0.07 * (1 + 0.5 * Math.sin(i * 3.1));
      ctx.save();
      ctx.globalAlpha = fade;
      // chromatic ghosts of the screen near the rift
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x - wid(i) - 70, y) : ctx.lineTo(x - wid(i) - 70, y)));
      for (let i = n - 1; i >= 0; i--) ctx.lineTo(pts[i][0] + wid(i) + 70, pts[i][1]);
      ctx.closePath();
      ctx.save();
      ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.45 * fade * open;
      ctx.drawImage(this.canvas, -16 * this.dpr, 0, this.canvas.width, this.canvas.height, 0, 0, W, H);
      ctx.drawImage(this.canvas, 16 * this.dpr, 0, this.canvas.width, this.canvas.height, 0, 0, W, H);
      ctx.restore();
      // void body
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x - wid(i), y) : ctx.lineTo(x - wid(i), y)));
      for (let i = n - 1; i >= 0; i--) ctx.lineTo(pts[i][0] + wid(i), pts[i][1]);
      ctx.closePath();
      const rg = ctx.createLinearGradient(cx - W * 0.1, 0, cx + W * 0.1, 0);
      rg.addColorStop(0, '#300'); rg.addColorStop(0.5, '#000'); rg.addColorStop(1, '#003');
      ctx.fillStyle = rg; ctx.fill();
      // stars inside rift
      ctx.fillStyle = '#fff';
      u.seeds.forEach((s, i) => { const k = (i / 40); const idx = Math.floor(k * (n - 1)); ctx.fillRect(pts[idx][0] + (s - 0.5) * wid(idx) * 1.6, pts[idx][1] + s * 20, 2, 2); });
      // chromatic edge strokes
      ctx.globalCompositeOperation = 'lighter';
      const cols: [string, number][] = [['#ff0033', -7], ['#00ff66', 0], ['#2255ff', 7]];
      for (const [col, off] of cols) {
        ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.shadowColor = col; ctx.shadowBlur = 14;
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x - wid(i) + off, y) : ctx.lineTo(x - wid(i) + off, y)));
        ctx.stroke();
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x + wid(i) + off, y) : ctx.lineTo(x + wid(i) + off, y)));
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. mandibles
    const mandible = (ox: number, oy: number, ang: number, len: number, wd: number, flip: number) => {
      ctx.save();
      ctx.translate(ox, oy); ctx.rotate(ang); ctx.scale(1, flip);
      ctx.beginPath();
      ctx.moveTo(0, -wd);
      ctx.quadraticCurveTo(len * 0.55, -wd * 1.9, len, wd * 0.5);
      ctx.quadraticCurveTo(len * 0.5, -wd * 0.1, 0, wd);
      ctx.closePath();
      ctx.fillStyle = '#050505'; ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
      // serrations
      ctx.fillStyle = '#fff';
      for (let i = 1; i < 7; i++) {
        const q = i / 7;
        const x = len * q, y = (-wd * 0.1 + wd * 0.5 * q) * (1 - q) * 0.6 + wd * 0.25 * (1 - q);
        ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.lineTo(x + 6, y + wd * 0.5 * (1 - q) + 8); ctx.lineTo(x + 12, y); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    };
    const pairs: [number, number, number][] = [[0, 0.4, 0.55], [Math.PI / 2, 0.7, 0.5], [Math.PI / 4, 1.0, 0.45], [-Math.PI / 4, 1.05, 0.45]];
    const M = Math.max(W, H);
    ctx.save(); ctx.globalAlpha = fade;
    for (const [th, start, lf] of pairs) {
      const k = clamp((t - start) / 0.3, 0, 1);
      if (k <= 0) continue;
      const ease = k * k * k;
      const L = M * lf;
      const D = L * (1.15 + (1 - ease) * 1.1);
      const wd = L * 0.2;
      const dx = Math.cos(th), dy = Math.sin(th);
      mandible(cx + dx * D, cy + dy * D, th + Math.PI, L, wd, 1);
      mandible(cx - dx * D, cy - dy * D, th, L, wd, 1);
      if (k >= 1 && t - start - 0.3 < 0.12) {
        ctx.fillStyle = `rgba(255,255,255,${0.6 * (1 - (t - start - 0.3) / 0.12)})`;
        ctx.fillRect(0, 0, W, H);
      }
    }
    ctx.restore();

    // 4. title
    if (t > 0.1 && t < 2.6) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, t * 3) * clamp((2.8 - t) / 0.4, 0, 1);
      ctx.textAlign = 'center';
      ctx.font = `900 ${Math.floor(H * 0.09)}px sans-serif`;
      ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.fillStyle = '#fff';
      const ox = t > 1.3 ? rnd(-6, 6) : 0;
      ctx.strokeText('SPIDER SLASH MAXILLA', cx + ox, H * 0.2); ctx.fillText('SPIDER SLASH MAXILLA', cx + ox, H * 0.2);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = '#ff0033'; ctx.fillText('SPIDER SLASH MAXILLA', cx + ox - 5, H * 0.2);
      ctx.fillStyle = '#2255ff'; ctx.fillText('SPIDER SLASH MAXILLA', cx + ox + 5, H * 0.2);
      ctx.restore();
    }
    // 5. final flash
    if (t >= 1.3 && t < 1.6) { ctx.fillStyle = `rgba(255,255,255,${1 - (t - 1.3) / 0.3})`; ctx.fillRect(0, 0, W, H); }
  }
}

function hsl2hex(h: number) {
  const f = (n: number) => { const k = (n + h / 30) % 12; const a = 0.5; const v = 0.5 - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1))); return Math.round(v * 255).toString(16).padStart(2, '0'); };
  return `#${f(0)}${f(8)}${f(4)}`;
}
