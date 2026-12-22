import { audio } from './audio';
import { CHAPTER_TWO_WORLDS } from './expansion';
import { drawBossCreature, drawCreature, hexA } from './creature';
import {
  AttackType, BossDef, GREY_SPIDER, SKINS, STAR_INFO, Shape, Stance, TYRANTS, WORLDS,
} from './data';

export type Mode = 'story' | 'endless' | 'tyrant' | 'finale-grey' | 'finale-all' | 'bossrush' | 'tutorial';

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
  rushCount?: 12 | 24;
}

export interface HudState {
  hp: number; maxHp: number; stance: Stance; lock: Stance | null;
  title: string; waveLabel: string; enemies: number; dust: number; score: number;
  ult: number; ultState: 'locked' | 'disabled' | 'charging' | 'ready';
  dash: number; dashOwned: boolean;
  tether: boolean; style: string; styleProgress: number; styleBonus: number;
  cinematic: null | { kind: 'world' | 'boss' | 'death'; title: string; subtitle: string; lore: string; key: number; progress: number };
  bossName: string | null; bossHp: number;
  banner: { text: string; sub: string; key: number } | null;
  hazard: string | null; kills: number; combo: string | null;
  tutorial: null | { step: number; total: number; title: string; text: string; kind: 'task' | 'shop' | 'end'; progress: number };
  paused: boolean; state: 'playing' | 'won' | 'lost'; ultActive: boolean;
}

export interface EndResult {
  won: boolean; stardust: number; kills: number; bosses: number; detonations: number;
  time: number; wave: number; score: number; damageTaken: number; star: number;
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
  cd: number; ai: number; list: AttackType[];
  cur: null | { type: AttackType; t: number; dur: number; dx: number; dz: number; n: number; a: number; acc: number; done: boolean };
}
interface Enemy {
  id: number; kind: Kind; x: number; z: number; kx: number; kz: number; hp: number; max: number; r: number;
  speed: number; dmg: number; val: number; spawnT: number; atk: number; pulledT: number; flash: number;
  color: string; color2: string; shape: Shape; arms: number; boss?: BossState; def?: BossDef; hx: number; hz: number;
  wob: number; dead: boolean; name?: string; introT?: number;
}
interface Proj { x: number; z: number; vx: number; vz: number; r: number; dmg: number; life: number; friendly: boolean; color: string; dead?: boolean }
interface Orb { x: number; z: number; val: number; t: number; vx: number; vz: number; dead?: boolean }
interface Part { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; size: number; color: string }
interface BossDeathVisual { def: BossDef; x: number; z: number; t: number; dur: number }
interface Ring { x: number; z: number; r: number; max: number; t: number; dur: number; color: string }
interface Zone { x: number; z: number; r: number; t: number; dur: number; dmg: number; color: string }
interface FText { x: number; y: number; z: number; text: string; t: number; color: string; size: number }
interface Hole { x: number; z: number; t: number; life: number }

interface Theme { name: string; sky: [string, string]; accent: string; planet: string }

type HazardKind2 = 'plasma-clouds' | 'drifting-wreckage' | 'pulsar-sweep' | 'prism-refraction' | 'gravity-lenses' | 'frost-trails' | 'gravity-tides' | 'void-thorns' | 'rewind-zones' | 'polarity-fields' | 'starfall' | 'event-horizon-surges';
type Hazard = null | { type: 'pulsar' | 'nebula' | 'holes'; t: number; angle: number; holes: Hole[]; reroll: number }
  | { type: HazardKind2; t: number; angle: number; reroll: number; phase: number; x: number; z: number; x2: number; z2: number };

const TUT_STEPS = [
  { title: 'Move through the void', text: 'Use W A S D to skate across the arena. The camera floats behind you.', kind: 'task' as const },
  { title: 'Turn the camera', text: 'Press Q / E (or ← →) to rotate the camera. It also softly locks on to the nearest enemy.', kind: 'task' as const },
  { title: 'Multiplicity — White Hole', text: 'Press SPACE (or right-click) to switch stance. In Multiplicity, hold J or left-click to blast rapid cosmic projectiles. Hit the dummies 10 times.', kind: 'task' as const },
  { title: 'Singularity — Black Hole', text: 'Switch to Singularity and HOLD J / click near the dummies. Enemies are dragged in and crushed. Pull a dummy for 2 seconds.', kind: 'task' as const },
  { title: 'The Spider Shop', text: 'After every world the Spider Shop opens for 30 seconds. Spend Stardust to buy abilities (Void Step dash, Starlight Mend) and upgrade every power. Upgrades are saved to your profile.', kind: 'shop' as const },
  { title: 'You are ready, Voidweaver', text: 'Endings, Tyrants, Abyssal Loop and Cosmic Chaos await. R = Spider Slash Maxilla (once unlocked), Shift = dash, P = pause.', kind: 'end' as const },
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
  p = { x: 0, z: 0, vx: 0, vz: 0, hp: 100, max: 100, stance: 'S' as Stance, facing: 0, iframes: 0, swCd: 0, fireCd: 0, dashCd: 0, dashT: 0, dvx: 0, dvz: 0, walk: 0, moving: 0, channel: false, crushSnd: 0 };
  cam = { yaw: 0, manual: 0, x: 0, y: 7, z: 0, fx: 0, fz: 1, rx: 1, rz: 0, cp: Math.cos(0.32), sp: Math.sin(0.32) };
  pullingNow = 0;
  tether: { active: boolean; targetId: number | null; x: number; z: number; angle: number; radius: number; time: number } = { active: false, targetId: null, x: 0, z: 0, angle: 0, radius: 8, time: 0 };
  stylePoints = 0;
  styleTimer = 0;
  styleRank = 'D';
  styleSwaps = 0;
  styleBonus = 0;
  meter = 0;
  dust = 0;
  score = 0;
  stats = { kills: 0, bosses: 0, det: 0, dmgTaken: 0 };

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
  cinematic: null | { kind: 'world' | 'boss' | 'death'; title: string; subtitle: string; lore: string; key: number } = null;
  cinematicTimer = 0;
  cinematicKey = 0;
  bossDeath: BossDeathVisual | null = null;
  hazard: Hazard = null;
  combo: { text: string; t: number } | null = null;

  shake = 0; flash = 0; hurtFlash = 0;
  ult = { active: false, t: 0, hit: false, rift: [] as number[], seeds: [] as number[] };
  hudT = 0;

  stars: { a: number; e: number; s: number; tw: number }[] = [];
  tut = { step: 0, dist: 0, rot: 0, hitsM: 0, pullT: 0, px: 0, pz: 0, yaw: 0 };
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
    const w = clamp(cfg.world, 0, 23);
    this.worldBase = cfg.mode === 'story' ? w : cfg.mode === 'tyrant' ? 8 : cfg.mode.startsWith('finale') ? 11 : cfg.mode === 'endless' ? 0 : 0;
    if (cfg.mode === 'bossrush') {
      this.theme = { name: 'Pantheon of the Singularity', sky: ['#03000b', '#28103f'], accent: '#c5a0ff', planet: '#120b2c' };
    } else if (cfg.mode === 'tyrant') {
      const d = TYRANTS[cfg.tyrant % 9];
      this.theme = { name: `${d.name}, ${d.title}`, sky: ['#030007', d.color2], accent: d.color, planet: d.color2 };
    } else if (cfg.mode === 'finale-grey') {
      this.theme = { name: 'The Grey Horizon', sky: ['#050507', '#2a2b33'], accent: '#c7c9d1', planet: '#555560' };
    } else if (cfg.mode === 'finale-all') {
      this.theme = { name: 'The Twelve Thrones', sky: ['#000000', '#2a0a2a'], accent: '#ff5fd2', planet: '#552255' };
    } else {
      const W0 = w >= 12 ? CHAPTER_TWO_WORLDS[w - 12] : WORLDS[w];
      this.theme = { name: W0.name, sky: W0.sky, accent: W0.accent, planet: W0.planet };
    }

    // lock for 3-star restriction
    if (cfg.star === 3 && cfg.mode !== 'tutorial' && cfg.mode !== 'endless') {
      if (cfg.mode === 'story') this.lock = w >= 12 ? CHAPTER_TWO_WORLDS[w - 12].lock : WORLDS[w].lock;
      else if (cfg.mode === 'tyrant') this.lock = TYRANTS[cfg.tyrant % 9].lock || 'S';
      else this.lock = cfg.mode === 'finale-grey' ? 'S' : 'M';
    }
    if (this.lock) this.p.stance = this.lock;

    this.p.max = 100 + 20 * this.lv('plating');
    this.p.hp = this.p.max;
    for (let i = 0; i < 380; i++) this.stars.push({ a: rnd(-Math.PI, Math.PI), e: rnd(-0.9, 1.5), s: rnd(0.5, 2.1), tw: rnd(0, TAU) });
    if (cfg.mode === 'tutorial') {
      this.enemies = [];
      [[0, 20], [-11, 24], [11, 24]].forEach(([x, z]) => this.addDummy(x, z));
      this.waveState = 'fight';
      this.wave = 0;
    } else {
      this.startWave(1);
    }
    this.setup();
  }

  lv(id: string) { return this.cfg.upgrades[id] || 0; }
  get cdMult() { return (1 - 0.06 * this.lv('chrono')) * (this.cfg.skin === 'grey' ? 0.8 : 1); }
  get ultEnabled() { return this.cfg.hasSlash && this.cfg.star < 4 && this.cfg.mode !== 'tutorial'; }

  // ------------------------------------------------------------ setup
  setup() {
    const on = (t: EventTarget, ev: string, fn: any, opt?: any) => { t.addEventListener(ev, fn, opt); this.handlers.push([t, ev, fn]); };
    on(window, 'keydown', (e: KeyboardEvent) => this.keyDown(e));
    on(window, 'keyup', (e: KeyboardEvent) => this.keys.delete(e.code));
    on(window, 'blur', () => { this.keys.clear(); this.mouseDown = false; if (!this.paused && this.state === 'playing') this.setPaused(true); });
    on(window, 'mouseup', () => (this.mouseDown = false));
    on(window, 'resize', () => this.resize());
    on(this.canvas, 'mousedown', (e: MouseEvent) => {
      audio.resumeMusic();
      if (e.button === 0) this.mouseDown = true;
      if (e.button === 2) this.tryTether();
    });
    on(this.canvas, 'contextmenu', (e: Event) => e.preventDefault());
    this.resize();
    audio.resumeMusic();
    this.syncMusic();
  }

  syncMusic() {
    const boss = this.enemies.some((e) => e.kind === 'boss');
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
    cancelAnimationFrame(this.raf);
    this.handlers.forEach(([t, ev, fn]) => t.removeEventListener(ev, fn));
    this.handlers = [];
  }

  setPaused(v: boolean) { this.paused = v; if (v) { this.keys.clear(); this.mouseDown = false; } this.cb.onHud(this.buildHud()); }

  keyDown(e: KeyboardEvent) {
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault();
    if (e.repeat) { this.keys.add(e.code); return; }
    this.keys.add(e.code);
    audio.resumeMusic();
    if (e.code === 'Escape' || e.code === 'KeyP') { if (this.state === 'playing') this.setPaused(!this.paused); return; }
    if (this.cinematic && (e.code === 'KeyK' || e.code === 'Enter' || e.code === 'Space')) { this.skipCinematic(); return; }
    if (this.paused || this.state !== 'playing' || this.ult.active) return;
    if (e.code === 'Space') this.toggleStance();
    else if (e.code === 'Digit1') this.setStance('S');
    else if (e.code === 'Digit2') this.setStance('M');
    else if (e.code === 'KeyR') this.tryUlt();
    else if (e.code === 'KeyF') this.tryTether();
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.tryDash();
  }

  advanceTutorial() {
    if (this.cfg.mode !== 'tutorial') return;
    this.tut.step = Math.min(TUT_STEPS.length - 1, this.tut.step + 1);
    this.tut.hitsM = 0; this.tut.pullT = 0; this.tut.dist = 0; this.tut.rot = 0;
    audio.play('buy');
  }

  // ------------------------------------------------------------ difficulty helpers
  diffW() {
    if (this.cfg.mode === 'endless') return this.wave * 0.3;
    if (this.cfg.mode === 'story') return this.worldBase + this.wave * 0.04;
    return this.worldBase;
  }
  hpScale() { return (1 + this.diffW() * 0.3) * this.starM; }
  dmgScale() { return (1 + this.diffW() * 0.09) * this.dmgM; }

  // ------------------------------------------------------------ waves
  showCinematic(kind: 'world' | 'boss' | 'death', title: string, subtitle: string, lore = '', duration = 3) {
    this.cinematic = { kind, title, subtitle, lore, key: ++this.cinematicKey };
    this.cinematicTimer = duration;
    // Spawn non-gauntlet bosses behind the intro so their entrance is animated on-screen.
    if (kind === 'boss' && this.cfg.mode !== 'bossrush' && this.waveState === 'intro' && this.bossQueue.length) {
      const waiting = this.bossQueue.splice(0);
      waiting.forEach((entry) => this.spawnBoss(entry));
      this.waveState = 'fight';
      this.rollHazard();
      this.syncMusicLight();
    }
  }

  skipCinematic() {
    if (!this.cinematic) return;
    this.cinematic = null;
    this.cinematicTimer = 0;
    audio.play('snap');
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
        const count = Math.min(28, Math.round(5 + n * 1.8 + w * 0.7));
        this.fillQueue(count, n, w);
      } else {
        const world = w >= 12 ? CHAPTER_TWO_WORLDS[w - 12] : WORLDS[w];
        text = 'BOSS'; sub = world.boss.name + ' — ' + world.boss.title;
        this.bossQueue.push({ def: world.boss, hpMul: 1, x: 0, z: 22, story: w });
        for (let i = 0; i < 4; i++) this.queue.push({ kind: 'drifter' });
      }
    } else if (m === 'endless') {
      this.lastWave = 99999;
      if (n % 10 === 0) {
        const bi = (n / 10 - 1) % 12;
        text = 'ABYSSAL BOSS'; sub = WORLDS[bi].boss.name;
        this.bossQueue.push({ def: WORLDS[bi].boss, hpMul: 0.7 + n * 0.04, x: 0, z: 22, story: bi });
        for (let i = 0; i < 4; i++) this.queue.push({ kind: 'shooter' });
      } else {
        text = `LOOP WAVE ${n}`; sub = 'The Abyss feeds';
        this.fillQueue(Math.min(34, Math.round(6 + n * 1.4)), Math.min(7, 1 + Math.floor(n / 2)), n * 0.3);
      }
    } else if (m === 'tyrant') {
      this.lastWave = 1;
      const d = TYRANTS[this.cfg.tyrant % 9];
      text = d.name.toUpperCase(); sub = d.title;
      this.bossQueue.push({ def: d, hpMul: 1, x: 0, z: 24, story: -1 });
    } else if (m === 'finale-grey') {
      this.lastWave = 1;
      text = 'THE GREY HOLE SPIDER'; sub = GREY_SPIDER.title;
      this.bossQueue.push({ def: GREY_SPIDER, hpMul: 1, x: 0, z: 24, story: -1 });
    } else if (m === 'bossrush') {
      this.lastWave = 1;
      const roster = [...WORLDS.map((wd, i) => ({ def: wd.boss, story: i })), ...CHAPTER_TWO_WORLDS.map((wd, i) => ({ def: wd.boss, story: i + 12 }))].slice(0, this.cfg.rushCount === 12 ? 12 : 24);
      roster.forEach((entry, i) => this.bossQueue.push({ def: entry.def, hpMul: 0.78, x: 0, z: 24, story: entry.story }));
      text = 'PANTHEON OF THE SINGULARITY';
      sub = `${roster.length}-BOSS GAUNTLET · NO WAVES · NO RESPITE`;
      this.waveTimer = 0;
      this.showCinematic('boss', 'THE PANTHEON AWAKENS', 'ALL BOSSES · ONE GAUNTLET', roster.map((q, i) => `${String(i + 1).padStart(2, '0')}  ${q.def.name}`).join('  ·  '), 3.2);
    } else if (m === 'finale-all') {
      this.lastWave = 1;
      text = 'ALL TWELVE'; sub = 'Every boss. One arena. No mercy.';
      WORLDS.forEach((wd, i) => {
        const a = (i / 12) * TAU;
        this.bossQueue.push({ def: { ...wd.boss, attacks: wd.boss.attacks.filter((x) => x !== 'summon') as AttackType[] }, hpMul: 0.4, x: Math.sin(a) * 30, z: Math.cos(a) * 30, story: i });
      });
    }
    if (m === 'story' && n === 1) {
      const reflections = [
        'A familiar pulse stirs beneath the newborn stars.',
        'The wreckage hums with a voice I almost remember.',
        'That signal... it bends the light toward home.',
        'Every prism carries the shape of a missing half.',
        'The embers remember a warmth that was once mine.',
        'A distant eye looks back through the folded dark.',
        'Cold cannot quiet the echo of my other self.',
        'The tide pulls toward a heartbeat beyond time.',
        'Even the thorns grow around a space left empty.',
        'I have crossed this moment before. The signal remains.',
        'My reflection is not my twin. I will find the true one.',
        'At the edge, the signal becomes a name I cannot yet speak.',
      ];
      this.waveTimer = 0;
      const chapterWorld = w >= 12 ? CHAPTER_TWO_WORLDS[w - 12] : null;
      const intro = chapterWorld ? chapterWorld.hazard.intro + ' ' + chapterWorld.hazard.counterplay : 'A REALITY ON THE VERGE OF COLLAPSE';
      this.showCinematic('world', 'WORLD ' + (w + 1) + ' · ' + this.theme.name, intro, reflections[w % 12] || 'The signal draws nearer.');
    } else if ((m === 'story' && n === 8) || m === 'tyrant' || m === 'finale-grey' || m === 'finale-all') {
      this.waveTimer = 0;
      const bossName = this.bossQueue[0]?.def.name || 'THE TWELVE';
      this.showCinematic('boss', bossName, this.bossQueue[0]?.def.title || 'THE MULTIVERSE CONVERGES', 'The air fractures. Something ancient has noticed you.');
    }
    this.banner = { text, sub, key: ++this.bannerKey, t: 2.4 };
    audio.play((this.bossQueue.length || this.enemies.some((e) => e.kind === 'boss' && !e.dead)) ? 'boss' : 'wave');
  }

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

  spawnBoss(q: { def: BossDef; hpMul: number; x: number; z: number; story: number }) {
    const d = q.def;
    let base: number;
    const m = this.cfg.mode;
    if (m === 'bossrush') base = 780 + q.story * 18;
    else if (m === 'tyrant') base = 1500;
    else if (m === 'finale-grey') base = 1500;
    else if (m === 'finale-all') base = 500 + q.story * 220;
    else if (m === 'endless') base = 600 + this.wave * 40;
    else base = 500 + this.worldBase * 220;
    const hp = base * d.hp * q.hpMul * this.starM;
    const dmg = (13 + this.diffW() * 0.8) * this.dmgM;
    const e: Enemy = {
      id: this.nextId++, kind: 'boss', x: q.x, z: q.z, kx: 0, kz: 0, hp, max: hp, r: d.size, speed: d.speed * this.speedM, dmg,
      val: (m === 'tyrant' ? 600 : m === 'finale-grey' ? 800 : m === 'finale-all' ? 80 : m === 'endless' ? 150 + this.wave * 5 : 120 + this.worldBase * 25),
      spawnT: 1.4, atk: 1.5, pulledT: -99, flash: 0, color: d.color, color2: d.color2, shape: d.shape, arms: d.arms, def: d, hx: q.x, hz: q.z, wob: Math.random() * 10, dead: false, name: d.name, introT: 0,
      // Give each boss three deterministic signature patterns and open with one,
      // rather than letting every encounter begin with the same familiar volley.
      boss: (() => {
        const signaturePool: AttackType[] = ['crossbeam', 'gravitywell', 'icewall', 'rewind', 'meteor', 'stardrain'];
        const seed = [...d.id + d.name].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) >>> 0, 7);
        const first = seed % signaturePool.length;
        const signatures = [0, 1, 2].map((offset) => signaturePool[(first + offset * (1 + ((seed >>> 5) % 2))) % signaturePool.length]);
        const list = [...new Set([...d.attacks, ...signatures])];
        return { cd: 1.35, ai: list.indexOf(signatures[0]), list, cur: null };
      })(),
    };
    this.enemies.push(e);
    this.shake = Math.max(this.shake, 0.4);
  }

  // ------------------------------------------------------------ input actions
  toggleStance() { this.setStance(this.p.stance === 'S' ? 'M' : 'S'); }

  setStance(s: Stance) {
    const p = this.p;
    if (this.state !== 'playing' || this.paused) return;
    if (p.stance === s) return;
    if (this.lock) { audio.play('deny'); this.pushText(p.x, 3.5, p.z, `LOCKED: ${this.lock === 'S' ? 'SINGULARITY' : 'MULTIPLICITY'}`, '#ff8080', 1); return; }
    if (p.swCd > 0) return;
    p.stance = s;
    p.swCd = 0.25 * this.cdMult;
    this.addStyle(35, 'STANCE SHIFT');
    audio.play('switch');
    this.burst(p.x, 1.4, p.z, 14, s === 'S' ? '#b36bff' : '#ffffff', 10, 0.35);
  }

  styleName(points = this.stylePoints) {
    return points >= 1000 ? 'VOID-GOD' : points >= 700 ? 'S' : points >= 450 ? 'A' : points >= 250 ? 'B' : points >= 100 ? 'C' : 'D';
  }

  addStyle(points: number, label: string) {
    this.styleTimer = 7;
    this.stylePoints = Math.min(1100, this.stylePoints + points);
    const next = this.styleName();
    if (next !== this.styleRank) {
      this.styleRank = next;
      this.combo = { text: next === 'VOID-GOD' ? 'VOID-GOD' : `STYLE RANK ${next}`, t: 1.8 };
      audio.play('pulse');
      audio.setStyleTier(next === 'VOID-GOD' ? 6 : next === 'S' ? 5 : next === 'A' ? 4 : next === 'B' ? 3 : next === 'C' ? 2 : 1);
    } else {
      this.combo = { text: label, t: 0.8 };
    }
  }

  tryTether() {
    if (this.paused || this.state !== 'playing' || this.ult.active) return;
    const t = this.tether;
    if (t.active) {
      const tx = t.targetId === null ? t.x : (this.enemies.find(e => e.id === t.targetId && !e.dead)?.x ?? t.x);
      const tz = t.targetId === null ? t.z : (this.enemies.find(e => e.id === t.targetId && !e.dead)?.z ?? t.z);
      const tangent = t.angle + Math.PI / 2;
      this.p.dashT = 0.16;
      this.p.dvx = Math.cos(tangent) * 68;
      this.p.dvz = -Math.sin(tangent) * 68;
      this.p.iframes = Math.max(this.p.iframes, 0.18);
      t.active = false;
      t.targetId = null;
      this.addStyle(170, 'WEB SLINGSHOT');
      this.burst(this.p.x, 1.2, this.p.z, 24, '#7fe9ff', 18, 0.4);
      audio.play('dash');
      void tx; void tz;
      return;
    }
    const target = this.findAim();
    if (target && Math.hypot(target.x - this.p.x, target.z - this.p.z) < 34) {
      t.targetId = target.id; t.x = target.x; t.z = target.z;
    } else {
      const a = this.p.facing;
      t.targetId = null; t.x = this.p.x + Math.sin(a) * 12; t.z = this.p.z + Math.cos(a) * 12;
    }
    t.radius = clamp(Math.hypot(this.p.x - t.x, this.p.z - t.z), 6, 15);
    t.angle = Math.atan2(this.p.x - t.x, this.p.z - t.z);
    t.time = 0; t.active = true;
    this.addStyle(70, 'WEB ATTACHED');
    audio.play('pulse');
  }

  repel(radius: number, force: number) {
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - this.p.x, e.z - this.p.z);
      if (d < radius + e.r && d > 0.01) {
        const k = e.kind === 'boss' ? 0.2 : 1;
        e.kx += ((e.x - this.p.x) / d) * force * k;
        e.kz += ((e.z - this.p.z) / d) * force * k;
      }
    }
    this.rings.push({ x: this.p.x, z: this.p.z, r: 1, max: radius, t: 0, dur: 0.35, color: '#ffffff' });
  }

  tryDash() {
    const p = this.p;
    const l = this.lv('dash');
    if (l <= 0) { audio.play('deny'); this.pushText(p.x, 3.5, p.z, 'Buy Void Step in the Shop', '#ffd23f', 1); return; }
    if (p.dashCd > 0) return;
    const nearThreat = this.enemies.some(e => !e.dead && Math.hypot(e.x - p.x, e.z - p.z) < 5.5);
    if (nearThreat) this.addStyle(65, 'PHASE DODGE');
    let ix = 0, iz = 0;
    const { fx, fz, rx, rz } = this.cam;
    if (this.keys.has('KeyW')) { ix += fx; iz += fz; }
    if (this.keys.has('KeyS')) { ix -= fx; iz -= fz; }
    if (this.keys.has('KeyD')) { ix += rx; iz += rz; }
    if (this.keys.has('KeyA')) { ix -= rx; iz -= rz; }
    const m = Math.hypot(ix, iz);
    if (m < 0.01) { ix = Math.sin(p.facing); iz = Math.cos(p.facing); } else { ix /= m; iz /= m; }
    p.dashT = 0.2; p.dvx = ix * 60; p.dvz = iz * 60; p.iframes = Math.max(p.iframes, 0.35);
    p.dashCd = (5 - 0.7 * l) * this.cdMult;
    audio.play('dash');
    this.burst(p.x, 1.2, p.z, 20, '#b36bff', 12, 0.3);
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
    if (p.iframes > 0 || this.state !== 'playing' || this.ult.active) return;
    p.hp -= dmg;
    p.iframes = ifr;
    this.stats.dmgTaken += dmg;
    this.stylePoints = 0; this.styleRank = 'D'; this.styleTimer = 0; this.styleBonus = 0; audio.setStyleTier(0);
    this.shake = Math.max(this.shake, 0.35);
    this.hurtFlash = 1;
    audio.play('hurt');
    this.burst(p.x, 1.4, p.z, 12, '#ff5577', 8, 0.3);
    if (p.hp <= 0 && this.cfg.mode !== 'tutorial') {
      p.hp = 0;
      this.state = 'lost';
      this.endTimer = 2;
      audio.play('lose');
      this.burst(p.x, 1.4, p.z, 80, '#b36bff', 24, 0.5);
    } else if (p.hp <= 0) p.hp = p.max;
  }

  damageEnemy(e: Enemy, amt: number, sound = true) {
    if (e.dead || e.spawnT > 0) return;
    e.flash = 0.1;
    if (e.kind === 'dummy') { return; }
    e.hp -= amt;
    if (!this.ult.active) this.meter = Math.min(100, this.meter + Math.min(amt, 60) * 0.05);
    if (sound) audio.play(e.kind === 'boss' ? 'bossHit' : 'hit');
    if (e.hp <= 0) this.kill(e);
  }

  kill(e: Enemy, infinite = false) {
    if (e.dead) return;
    e.dead = true;
    this.stats.kills++;
    const boss = e.kind === 'boss';
    if (this.styleTimer > 0) this.addStyle(boss ? 110 : 12, boss ? 'BOSS FINISH' : 'CHAIN KILL');
    if (boss) this.stats.bosses++;
    const siphon = 1 + 0.1 * this.lv('siphon');
    const styleReward = this.styleRank === 'VOID-GOD' ? 1.5 : this.styleRank === 'S' ? 1.3 : this.styleRank === 'A' ? 1.2 : 1;
    const val = e.val * (1 + this.diffW() * 0.12) * this.rewardM * (this.cfg.chaos ? 1.35 : 1) * siphon * styleReward;
    const n = boss ? 14 : e.kind === 'brute' ? 3 : e.kind === 'swarmer' ? 1 : 2;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      this.orbs.push({ x: e.x, z: e.z, val: val / n, t: 0, vx: Math.sin(a) * rnd(4, 12), vz: Math.cos(a) * rnd(4, 12) });
    }
    this.score += Math.round(e.max * 0.1 + (boss ? 500 : 10));
    this.burst(e.x, 1.5, e.z, boss ? 120 : 22, e.color, boss ? 30 : 14, boss ? 0.6 : 0.35);
    this.rings.push({ x: e.x, z: e.z, r: 1, max: e.r * 2.5, t: 0, dur: 0.4, color: e.color });
    audio.play('kill');
    if (infinite) this.pushText(e.x, 3 + e.r, e.z, '∞', '#ffffff', 3);
    if (boss) { this.shake = Math.max(this.shake, 1.15); this.flash = 0.32; this.combo = { text: `${e.name} DEFEATED`, t: 2.5 }; this.bossDeath = { def: e.def!, x: e.x, z: e.z, t: 0, dur: 1.8 }; this.showCinematic('death', e.name || 'BOSS DEFEATED', 'THE FORM UNRAVELS INTO STARDUST', 'The signal survives the collapse. It is closer now.', 1.8); audio.play('snap'); }
    const mend = this.lv('mend');
    if (mend > 0) this.p.hp = Math.min(this.p.max, this.p.hp + 1.2 * mend);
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
    // particles and fx always advance
    this.updateFx(dt);
    if (this.cinematic) {
      // Cinematics retain the live simulation/render but freeze player control and attacks.
      this.updateEnemies(dt);
      this.updateWaves(dt);
      this.syncMusicLight();
      return;
    }
    if (this.ult.active) { this.updateUlt(dt); return; }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 1.8);

    if (this.state !== 'playing') {
      this.endTimer -= dt;
      if (this.endTimer <= 0 && !this.ended) this.finish(this.state === 'won');
      // keep world ticking gently
      this.updateEnemies(dt * 0.3);
      return;
    }
    this.t += dt;
    const p = this.p;
    this.styleTimer = Math.max(0, this.styleTimer - dt);
    if (this.styleTimer <= 0 && this.stylePoints > 0) { this.stylePoints = Math.max(0, this.stylePoints - 18 * dt); const rank = this.styleName(); if (rank !== this.styleRank) { this.styleRank = rank; audio.setStyleTier(rank === 'VOID-GOD' ? 6 : rank === 'S' ? 5 : rank === 'A' ? 4 : rank === 'B' ? 3 : rank === 'C' ? 2 : 1); } }

    // camera input
    let turn = 0;
    if (this.keys.has('KeyQ') || this.keys.has('ArrowLeft')) turn -= 1;
    if (this.keys.has('KeyE') || this.keys.has('ArrowRight')) turn += 1;
    if (turn) { this.cam.yaw += turn * 2.4 * dt; this.cam.manual = 1.0; this.tut.rot += 2.4 * dt; }
    this.cam.manual -= dt;

    this.aim = this.findAim();
    if (this.cam.manual <= 0 && this.aim) {
      const ta = Math.atan2(this.aim.x - p.x, this.aim.z - p.z);
      this.cam.yaw += wrapA(ta - this.cam.yaw) * Math.min(1, 1.6 * dt);
    }
    const yaw = this.cam.yaw;
    this.cam.fx = Math.sin(yaw); this.cam.fz = Math.cos(yaw); this.cam.rx = Math.cos(yaw); this.cam.rz = -Math.sin(yaw);

    // movement
    let ix = 0, iz = 0;
    const { fx, fz, rx, rz } = this.cam;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) { ix += fx; iz += fz; }
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) { ix -= fx; iz -= fz; }
    if (this.keys.has('KeyD')) { ix += rx; iz += rz; }
    if (this.keys.has('KeyA')) { ix -= rx; iz -= rz; }
    const im = Math.hypot(ix, iz);
    if (im > 0) { ix /= im; iz /= im; }
    const attack = this.mouseDown || this.keys.has('KeyJ') || this.keys.has('KeyK');
    p.channel = attack && p.stance === 'S';
    const nebula = this.hazard?.type === 'nebula' || this.hazard?.type === 'plasma-clouds';
    let speed = 15 * (1 + 0.07 * this.lv('legs')) * (p.channel ? 0.7 : 1) * (nebula ? 1.35 : 1);
    if (this.tether.active) {
      const tether = this.tether;
      const target = tether.targetId === null ? null : this.enemies.find(e => e.id === tether.targetId && !e.dead);
      if (tether.targetId !== null && !target) tether.active = false;
      else {
        if (target) { tether.x = target.x; tether.z = target.z; }
        tether.time += dt;
        tether.angle += (2.8 + (ix * Math.cos(tether.angle) - iz * Math.sin(tether.angle)) * 1.8) * dt;
        const tx = tether.x + Math.sin(tether.angle) * tether.radius;
        const tz = tether.z + Math.cos(tether.angle) * tether.radius;
        p.vx = (tx - p.x) * Math.min(18, 1 / Math.max(dt, 0.001));
        p.vz = (tz - p.z) * Math.min(18, 1 / Math.max(dt, 0.001));
        p.x = tx; p.z = tz;
        if (target && target.kind !== 'boss') {
          for (const e of this.enemies) {
            if (e.dead || e.id === target.id || e.kind === 'boss' || e.kind === 'dummy') continue;
            const d = Math.hypot(e.x - target.x, e.z - target.z);
            if (d < 12 && d > 0.01) { e.x += (target.x - e.x) / d * 10 * dt; e.z += (target.z - e.z) / d * 10 * dt; }
          }
        }
      }
    } else if (p.dashT > 0) {
      p.dashT -= dt;
      p.x += p.dvx * dt; p.z += p.dvz * dt;
      if (Math.random() < 0.7) this.burst(p.x, 1.2, p.z, 2, '#b36bff', 3, 0.3);
    } else if (nebula) {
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
    if (pd > ARENA - 1.2) { p.x *= (ARENA - 1.2) / pd; p.z *= (ARENA - 1.2) / pd; if (nebula) { p.vx *= -0.5; p.vz *= -0.5; } }

    // facing
    let faceT = yaw;
    if (this.aim) faceT = Math.atan2(this.aim.x - p.x, this.aim.z - p.z);
    else if (pm > 2) faceT = Math.atan2(p.vx, p.vz);
    p.facing += clamp(wrapA(faceT - p.facing), -14 * dt, 14 * dt);

    p.iframes -= dt; p.swCd -= dt; p.fireCd -= dt; p.dashCd -= dt;

    // attacks
    this.pullingNow = 0;
    if (attack) {
      if (p.stance === 'S') this.singularity(dt);
      else this.multiplicity();
    }

    // enemies / world
    this.updateEnemies(dt);
    this.updateProjs(dt);
    this.updateZones(dt);
    this.updateOrbs(dt);
    this.updateHazard(dt);
    if (this.cfg.mode !== 'tutorial') this.updateWaves(dt); else this.updateTutorial(dt);

    // cleanup
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.projs = this.projs.filter((q) => !q.dead && q.life > 0);
    this.orbs = this.orbs.filter((o) => !o.dead);

    if (this.combo) { this.combo.t -= dt; if (this.combo.t <= 0) this.combo = null; }
    if (this.banner) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; }
    this.syncMusicLight();
  }

  musicMood = '';
  syncMusicLight() {
    const boss = this.enemies.some((e) => e.kind === 'boss');
    const m = boss ? 'boss' : 'battle';
    if (m !== this.musicMood) { this.musicMood = m; this.syncMusic(); }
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
    if (this.bossDeath) { this.bossDeath.t += dt; if (this.bossDeath.t >= this.bossDeath.dur) this.bossDeath = null; }
  }

  findAim(): Enemy | null {
    let best: Enemy | null = null, bs = 1e9;
    for (const e of this.enemies) {
      if (e.dead || (e.spawnT > 0 && e.kind !== 'boss')) continue;
      const dx = e.x - this.p.x, dz = e.z - this.p.z;
      const d = Math.hypot(dx, dz);
      const ang = Math.abs(wrapA(Math.atan2(dx, dz) - this.cam.yaw));
      const s = d + ang * 6 - (e.kind === 'boss' ? 4 : 0);
      if (s < bs) { bs = s; best = e; }
    }
    return best;
  }

  singularity(dt: number) {
    const p = this.p;
    const pullR = 16 + 2.5 * this.lv('horizon');
    const crushR = 6.5;
    const dps = 68 * (1 + 0.22 * this.lv('crush'));
    let crushing = 0;
    for (const e of this.enemies) {
      if (e.dead || e.spawnT > 0) continue;
      const dx = p.x - e.x, dz = p.z - e.z;
      const d = Math.hypot(dx, dz);
      if (d > pullR + e.r || d < 0.01) continue;
      const resist = e.kind === 'boss' ? 0.3 : 1;
      const pull = 15 * resist * (1 - (d / pullR) * 0.35);
      const stop = 2.2 + e.r * 0.5;
      if (d > stop) { e.x += (dx / d) * pull * dt; e.z += (dz / d) * pull * dt; }
      e.pulledT = this.t;
      this.pullingNow++;
      if (e.kind === 'dummy') this.tut.pullT += dt;
      if (d < crushR + e.r) {
        crushing++;
        this.damageEnemy(e, dps * dt, false);
        if (Math.random() < 0.3) this.burst(e.x, 1.5, e.z, 1, '#b36bff', 6, 0.3);
      }
    }
    p.crushSnd -= dt;
    if (p.crushSnd <= 0) { p.crushSnd = 0.28; audio.play('crush'); }
    if (crushing && Math.random() < 0.08) audio.play('hit');
  }

  multiplicity() {
    const p = this.p;
    if (p.fireCd > 0) return;
    p.fireCd = (0.15 / (1 + 0.08 * this.lv('nova'))) * this.cdMult;
    let ang = this.cam.yaw;
    if (this.aim) ang = Math.atan2(this.aim.x - p.x, this.aim.z - p.z);
    ang += rnd(-0.035, 0.035);
    const dmg = 18 * (1 + 0.16 * this.lv('nova'));
    this.projs.push({ x: p.x + Math.sin(ang) * 1.6, z: p.z + Math.cos(ang) * 1.6, vx: Math.sin(ang) * 66, vz: Math.cos(ang) * 66, r: 0.8, dmg, life: 1.3, friendly: true, color: '#aef3ff' });
    audio.play('shoot');
  }

  updateProjs(dt: number) {
    const p = this.p;
    for (const q of this.projs) {
      q.life -= dt;
      q.x += q.vx * dt; q.z += q.vz * dt;
      if (Math.hypot(q.x, q.z) > ARENA + 4) { q.dead = true; continue; }
      if (q.friendly) {
        for (const e of this.enemies) {
          if (e.dead || (e.spawnT > 0 && e.kind !== 'dummy')) continue;
          if (Math.hypot(e.x - q.x, e.z - q.z) < e.r + q.r) {
            q.dead = true;
            const k = e.kind === 'boss' ? 1.5 : 9;
            e.kx += (q.vx / 55) * k; e.kz += (q.vz / 55) * k;
            this.damageEnemy(e, q.dmg, true);
            if (e.kind === 'dummy') this.tut.hitsM++;
            this.burst(q.x, 1.4, q.z, 4, '#aef3ff', 8, 0.25);
            break;
          }
        }
      } else if (Math.hypot(p.x - q.x, p.z - q.z) < 1.3 + q.r) {
        q.dead = true;
        this.hurt(q.dmg, 0.35);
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
        if (Math.hypot(this.p.x - z.x, this.p.z - z.z) < z.r) this.hurt(z.dmg, 0.5);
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
    if (h.type !== 'pulsar' && h.type !== 'nebula' && h.type !== 'holes') {
      h.t += dt; h.phase += dt;
      const warn = (h.phase % 8) > 4.8;
      const hit = (h.phase % 8) > 5.5;
      const dx = h.x2 - h.x, dz = h.z2 - h.z, len = Math.hypot(dx, dz) || 1;
      const along = clamp(((p.x-h.x)*dx+(p.z-h.z)*dz)/(len*len),0,1);
      const dist = Math.hypot(p.x-(h.x+dx*along),p.z-(h.z+dz*along));
      if (hit && dist < 2.1) this.hurt(8 * this.dmgM, 0.4);
      if (h.type === 'gravity-tides' || h.type === 'gravity-lenses') {
        const cx = h.type === 'gravity-tides' ? 0 : h.x, cz = h.type === 'gravity-tides' ? 0 : h.z;
        const d = Math.hypot(p.x-cx,p.z-cz) || 1, force = (h.type === 'gravity-tides' ? 5 : 7) * dt * (h.type === 'gravity-tides' && Math.sin(h.phase*1.4)<0 ? -1 : 1);
        p.vx += (cx-p.x)/d*force; p.vz += (cz-p.z)/d*force;
      }
      if (h.type === 'frost-trails' && dist < 3) { p.vx *= Math.max(0,1-dt*1.8); p.vz *= Math.max(0,1-dt*1.8); }
      if (h.type === 'void-thorns' && hit && Math.hypot(p.x-h.x,p.z-h.z)<6) this.hurt(7*this.dmgM,0.5);
      if (h.type === 'rewind-zones' && hit && Math.hypot(p.x-h.x,p.z-h.z)<7) { p.x += (h.x-p.x)*dt*2; p.z += (h.z-p.z)*dt*2; }
      if (h.type === 'polarity-fields' && hit && Math.hypot(p.x-h.x,p.z-h.z)<9) { p.vx *= -1; p.vz *= -1; }
      if (h.type === 'drifting-wreckage') { h.x += Math.sin(h.phase*.35)*dt*2; h.z += Math.cos(h.phase*.28)*dt*1.5; }
      if (h.type === 'event-horizon-surges' && hit) { const d=Math.hypot(p.x,p.z)||1; if(d>ARENA-9){p.x-=p.x/d*dt*12;p.z-=p.z/d*dt*12;} }
      if (h.type === 'starfall' && hit && Math.hypot(p.x-h.x,p.z-h.z)<4) this.hurt(10*this.dmgM,0.45);
      if (h.type === 'prism-refraction' && hit && dist<2) this.hurt(9*this.dmgM,0.45);
      if (h.type === 'plasma-clouds' && hit && dist<4) this.hurt(10*this.dmgM,0.45);
      if (h.phase % 8 > 7.7) { h.x=rnd(-25,25); h.z=rnd(-25,25); h.x2=rnd(-25,25); h.z2=rnd(-25,25); }
      h.reroll -= dt; return;
    }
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
    if (this.cfg.mode === 'story' && this.worldBase >= 12) {
      const def = CHAPTER_TWO_WORLDS[this.worldBase - 12].hazard;
      this.hazard = { type: def.kind, t: 0, angle: Math.random()*TAU, reroll: 30, phase: Math.random()*8, x: rnd(-22,22), z: rnd(-22,22), x2: rnd(-22,22), z2: rnd(-22,22) };
      this.combo = { text: `CHAPTER II — ${def.name}: ${def.mechanic}`, t: 4 };
      return;
    }
    if (!this.cfg.chaos || this.cfg.mode === 'tutorial') { this.hazard = null; return; }
    const types: ('pulsar' | 'nebula' | 'holes')[] = ['pulsar', 'nebula', 'holes'];
    const type = types[Math.floor(Math.random() * 3)];
    this.hazard = { type, t: 0, angle: Math.random() * TAU, holes: [], reroll: 30 };
    const names = { pulsar: 'PULSAR LASERS SWEEP THE ARENA', nebula: 'ZERO-FRICTION NEBULA', holes: 'MINI BLACK HOLES AWAKEN' };
    this.combo = { text: `COSMIC CHAOS — ${names[type]} (+35% stardust)`, t: 3 };
  }

  updateWaves(dt: number) {
    if (this.cinematic) {
      this.cinematicTimer -= dt;
      if (this.cinematicTimer <= 0) {
        const finished = this.cinematic.kind;
        this.cinematic = null;
        if (this.cfg.mode === 'bossrush' && finished === 'boss' && this.waveState === 'intro' && !this.enemies.some((e) => !e.dead)) {
          const first = this.bossQueue.shift();
          if (first) { this.waveState = 'fight'; this.showCinematic('boss', first.def.name, first.def.title, 'THE FIRST CHALLENGER ENTERS THE ARENA.', 1.5); this.spawnBoss(first); }
        } else if (this.cfg.mode === 'bossrush' && finished === 'death' && this.bossQueue.length) {
          const next = this.bossQueue.shift()!;
          this.showCinematic('boss', next.def.name, next.def.title, `PANTHEON ${24 - this.bossQueue.length} / ${this.cfg.rushCount === 12 ? 12 : 24} · THE NEXT CHALLENGER ENTERS`, 1.5);
          this.spawnBoss(next);
        }
      }
      return;
    }
    if (this.waveState === 'intro') {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) {
        this.waveState = 'fight';
        this.spawnT = 0;
        if (this.cfg.mode === 'bossrush') {
          const first = this.bossQueue.shift();
          if (first) this.spawnBoss(first);
        } else {
          this.bossQueue.forEach((q) => this.spawnBoss(q));
          this.bossQueue = [];
        }
        this.rollHazard();
        this.syncMusicLight();
      }
    } else if (this.waveState === 'fight') {
      const alive = this.enemies.filter((e) => !e.dead).length;
      if (this.cfg.mode === 'bossrush' && alive === 0 && this.bossQueue.length) {
        const next = this.bossQueue.shift()!;
        this.showCinematic('boss', next.def.name, next.def.title, 'THE NEXT CHALLENGER ENTERS THE ARENA.', 1.5);
        this.spawnBoss(next);
        return;
      }
      this.spawnT -= dt;
      if (this.queue.length && this.spawnT <= 0 && alive < 22) {
        this.spawnT = 0.45;
        const q = this.queue.shift()!;
        const sp = this.spawnPoint();
        this.enemies.push(this.makeEnemy(q.kind, sp.x, sp.z));
      }
      if (this.hazard) { this.hazard.reroll -= 0; if (this.hazard.reroll <= 0 && this.cfg.mode !== 'story') this.rollHazard(); }
      if (!this.queue.length && alive === 0 && (this.cfg.mode !== 'bossrush' || this.bossQueue.length === 0)) {
        this.hazard = null;
        if (this.wave >= this.lastWave) {
          this.state = 'won'; this.endTimer = 3;
          this.banner = { text: this.cfg.mode === 'story' ? 'WORLD CLEARED' : 'VICTORY', sub: 'The void bows to you', key: ++this.bannerKey, t: 3 };
          audio.play('win');
        } else {
          this.waveState = 'clear';
          this.waveTimer = 2.0;
          this.p.hp = Math.min(this.p.max, this.p.hp + this.p.max * 0.15);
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
      (s === 3 && t.pullT >= 2);
    if (done) { this.advanceTutorial(); this.flash = 0.2; }
    void dt;
  }

  updateEnemies(dt: number) {
    const p = this.p;
    const list = this.enemies;
    for (const e of list) {
      if (e.dead) continue;
      e.flash -= dt;
      e.atk -= dt;
      if (this.cinematic) {
        if (e.kind === 'boss' && this.cinematic.kind === 'boss') {
          e.introT = Math.min(3.2, (e.introT || 0) + dt);
          e.spawnT = Math.max(0, e.spawnT - dt);
        }
        continue;
      }
      if (e.kind === 'boss') e.introT = Math.min(3.2, (e.introT || 0) + dt);
      if (e.spawnT > 0) { e.spawnT -= dt; continue; }
      const dx = p.x - e.x, dz = p.z - e.z;
      const d = Math.hypot(dx, dz) || 1;
      const nx = dx / d, nz = dz / d;
      let mx = 0, mz = 0;
      if (e.kind === 'dummy') {
        const hx = e.hx - e.x, hz = e.hz - e.z, hd = Math.hypot(hx, hz);
        if (hd > 0.3) { mx = (hx / hd) * 6; mz = (hz / hd) * 6; }
        e.hp = e.max;
      } else if (e.kind === 'boss') {
        this.updateBoss(e, dt, d, nx, nz);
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
        if (d < e.r + 1.2 && e.atk <= 0) { e.atk = 1.0; this.hurt(e.dmg, 0.5); }
      }
      if (e.kind === 'boss' && e.boss && e.boss.cur && e.boss.cur.type === 'charge') { mx = 0; mz = 0; }
      e.x += (mx + e.kx) * dt; e.z += (mz + e.kz) * dt;
      const damp = Math.exp(-3.2 * dt);
      e.kx *= damp; e.kz *= damp;
      if (e.kind === 'boss' && d < e.r + 1.2 && e.atk <= 0) { e.atk = 1.1; this.hurt(e.dmg * (e.boss?.cur?.type === 'charge' ? 1.5 : 1), 0.5); }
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
          const wa = a.kind === 'boss' ? 0.2 : 1, wb = b.kind === 'boss' ? 0.2 : 1;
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

  updateBoss(e: Enemy, dt: number, d: number, nx: number, nz: number) {
    const b = e.boss!;
    const p = this.p;
    const phase = e.hp / e.max < 0.33 ? 2 : e.hp / e.max < 0.66 ? 1 : 0;
    const DUR: Record<AttackType, number> = { ring: 1.4, aimed: 1.5, spiral: 3, charge: 2.1, slam: 1.9, summon: 1.4, pull: 2.3, rain: 2.6, crossbeam: 1.9, gravitywell: 2.4, icewall: 2.2, rewind: 2.5, meteor: 2.8, stardrain: 2.6 };
    if (!b.cur) {
      let mx = 0, mz = 0;
      if (d > 19) { mx = nx; mz = nz; } else if (d < 10) { mx = -nx; mz = -nz; }
      const s = Math.sin(this.t * 0.45 + e.id);
      mx += -nz * 0.7 * s; mz += nx * 0.7 * s;
      e.x += mx * e.speed * dt; e.z += mz * e.speed * dt;
      b.cd -= dt;
      if (b.cd <= 0) {
        const type = b.list[b.ai++ % b.list.length];
        b.cur = { type, t: 0, dur: DUR[type], dx: nx, dz: nz, n: 0, a: Math.random() * TAU, acc: 0, done: false };
        if (this.enemies.filter((x) => x.kind === 'boss').length < 3) audio.play('pulse');
      }
      return;
    }
    const c = b.cur;
    c.t += dt;
    const shoot = (ang: number, sp: number, dmgMul = 0.9) => this.eproj(e.x, e.z, ang, sp, e.dmg * dmgMul);
    switch (c.type) {
      case 'ring': {
        if (c.n === 0 && c.t > 0.5) { c.n = 1; const n = 14 + phase * 4; for (let i = 0; i < n; i++) shoot(c.a + (i / n) * TAU, 14); }
        if (c.n === 1 && c.t > 0.95) { c.n = 2; const n = 14 + phase * 4; for (let i = 0; i < n; i++) shoot(c.a + ((i + 0.5) / n) * TAU, 11); }
        break;
      }
      case 'aimed': {
        if (c.n < 3 && c.t > 0.4 + 0.3 * c.n) {
          c.n++;
          const base = Math.atan2(p.x - e.x, p.z - e.z);
          const cnt = 3 + phase * 2;
          for (let i = 0; i < cnt; i++) shoot(base + (i - (cnt - 1) / 2) * 0.17, 22);
        }
        break;
      }
      case 'spiral': {
        c.acc += dt;
        while (c.acc > 0.1) { c.acc -= 0.1; c.a += 0.55; shoot(c.a, 13, 0.7); shoot(c.a + Math.PI, 13, 0.7); if (phase > 0) shoot(c.a + Math.PI / 2, 11, 0.7); }
        break;
      }
      case 'charge': {
        if (c.t < 0.9) { c.dx = nx; c.dz = nz; }
        else if (c.t < 1.6) { e.x += c.dx * 34 * this.speedM * dt; e.z += c.dz * 34 * this.speedM * dt; if (Math.random() < 0.6) this.burst(e.x, 1.5, e.z, 2, e.color, 8, 0.5); }
        break;
      }
      case 'slam': {
        if (c.n === 0) { c.n = 1; this.zones.push({ x: p.x, z: p.z, r: 9, t: 0, dur: 1.1, dmg: e.dmg * 1.3, color: e.color }); }
        if (c.n === 1 && c.t > 0.6) { c.n = 2; this.zones.push({ x: p.x + p.vx * 0.5, z: p.z + p.vz * 0.5, r: 9, t: 0, dur: 1.0, dmg: e.dmg * 1.3, color: e.color }); }
        break;
      }
      case 'summon': {
        if (!c.done && c.t > 0.6) {
          c.done = true;
          if (this.enemies.length < 24) for (let i = 0; i < 3; i++) {
            const a = Math.random() * TAU;
            const x = e.x + Math.sin(a) * (e.r + 3), z = e.z + Math.cos(a) * (e.r + 3);
            const m = this.makeEnemy(i === 0 ? 'shooter' : 'drifter', clamp(x, -ARENA + 3, ARENA - 3), clamp(z, -ARENA + 3, ARENA - 3));
            this.enemies.push(m);
          }
          this.rings.push({ x: e.x, z: e.z, r: 1, max: e.r * 3, t: 0, dur: 0.5, color: e.color });
        }
        break;
      }
      case 'pull': {
        if (c.n === 0) { c.n = 1; this.zones.push({ x: e.x, z: e.z, r: e.r + 6, t: 0, dur: 1.9, dmg: e.dmg * 1.4, color: e.color }); }
        if (c.t > 0.3 && c.t < 1.9) { p.x -= nx * 13 * dt; p.z -= nz * 13 * dt; }
        break;
      }
      case 'rain': {
        c.acc += dt;
        while (c.acc > 0.28) {
          c.acc -= 0.28;
          this.zones.push({ x: clamp(p.x + rnd(-14, 14), -ARENA, ARENA), z: clamp(p.z + rnd(-14, 14), -ARENA, ARENA), r: 5, t: 0, dur: 0.9, dmg: e.dmg, color: e.color });
        }
        break;
      }
      case 'crossbeam': {
        // Two clearly separated crossing volleys: step through the gaps.
        if (c.n < 2 && c.t > 0.62 + c.n * 0.48) {
          c.n++;
          const base = Math.atan2(p.x - e.x, p.z - e.z) + (c.n === 1 ? 0 : Math.PI / 2);
          for (let i = -2; i <= 2; i++) shoot(base + i * 0.12, 20, 0.82);
          this.rings.push({ x: e.x, z: e.z, r: 1, max: e.r * 2.4, t: 0, dur: 0.42, color: e.color });
        }
        break;
      }
      case 'gravitywell': {
        if (c.n === 0) {
          c.n = 1;
          this.zones.push({ x: e.x, z: e.z, r: e.r + 9, t: 0, dur: 2.0, dmg: e.dmg * 0.75, color: e.color });
          this.rings.push({ x: e.x, z: e.z, r: 1, max: e.r + 10, t: 0, dur: 0.65, color: e.color });
        }
        if (c.t > 0.35 && c.t < 2.1) {
          const vx = e.x - p.x, vz = e.z - p.z, dist = Math.hypot(vx, vz) || 1;
          if (dist < e.r + 12) { p.x += vx / dist * 5.5 * dt; p.z += vz / dist * 5.5 * dt; }
        }
        break;
      }
      case 'icewall': {
        // Staggered parallel lanes leave a readable escape gap.
        if (c.n === 0 && c.t > 0.72) {
          c.n = 1;
          const base = Math.atan2(p.x - e.x, p.z - e.z);
          for (let lane = -2; lane <= 2; lane++) {
            const a = base + lane * 0.2;
            shoot(a, 15, 0.72);
            if (lane !== 0) shoot(a + Math.PI * 0.18, 13, 0.65);
          }
          this.rings.push({ x: e.x, z: e.z, r: 1, max: e.r * 2.8, t: 0, dur: 0.55, color: '#bff7ff' });
        }
        break;
      }
      case 'rewind': {
        if (c.n === 0) {
          c.n = 1; c.dx = p.x; c.dz = p.z;
          this.zones.push({ x: c.dx, z: c.dz, r: 5.5, t: 0, dur: 1.15, dmg: e.dmg * 0.8, color: e.color });
          this.pushText(c.dx, 2.5, c.dz, 'REWIND MARK', e.color, 0.9);
        }
        if (c.t > 1.35 && c.t < 2.2) {
          const vx = c.dx - p.x, vz = c.dz - p.z, dist = Math.hypot(vx, vz);
          if (dist > 0.8) { p.x += vx / dist * Math.min(9, dist * 2) * dt; p.z += vz / dist * Math.min(9, dist * 2) * dt; }
        }
        break;
      }
      case 'meteor': {
        c.acc += dt;
        while (c.acc > 0.62) {
          c.acc -= 0.62;
          const tx = clamp(p.x + rnd(-7, 7), -ARENA + 2, ARENA - 2);
          const tz = clamp(p.z + rnd(-7, 7), -ARENA + 2, ARENA - 2);
          this.zones.push({ x: tx, z: tz, r: 4.2, t: 0, dur: 0.82, dmg: e.dmg * 1.15, color: '#ffbd72' });
          this.rings.push({ x: tx, z: tz, r: 0.5, max: 4.2, t: 0, dur: 0.72, color: '#ffbd72' });
        }
        break;
      }
      case 'stardrain': {
        c.acc += dt;
        while (c.acc > 0.32) {
          c.acc -= 0.32;
          c.a += 0.48;
          for (let i = -1; i <= 1; i++) shoot(c.a + i * 0.13, 17, 0.72);
          shoot(c.a + Math.PI, 14, 0.62);
        }
        break;
      }
    }
    if (c.t >= c.dur) { b.cur = null; b.cd = Math.max(0.5, 1.7 - phase * 0.4); }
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
      for (const e of this.enemies) { if (e.dead) continue; e.spawnT = 0; this.kill(e, true); }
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
      won, stardust: Math.round(this.dust), kills: this.stats.kills, bosses: this.stats.bosses, detonations: this.stats.det,
      time: this.t, wave: won && this.cfg.mode !== 'endless' ? this.lastWave : Math.max(0, this.wave - (won ? 0 : 1)), score: Math.round(this.score),
      damageTaken: Math.round(this.stats.dmgTaken), star: this.cfg.star,
    };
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
    const title = m === 'story' ? `WORLD ${this.worldBase + 1} · ${this.theme.name}` : m === 'endless' ? 'ABYSSAL LOOP' : m === 'tutorial' ? 'TRAINING VOID' : m === 'bossrush' ? 'PANTHEON OF THE SINGULARITY' : this.theme.name;
    const waveLabel = m === 'story' ? (this.wave <= 7 ? `WAVE ${this.wave}/7` : 'BOSS WAVE') : m === 'endless' ? `WAVE ${this.wave}` : m === 'tutorial' ? '' : m === 'bossrush' ? `BOSS ${this.stats.bosses + 1} / ${this.cfg.rushCount === 12 ? 12 : 24}` : 'BOSS FIGHT';
    const ts = TUT_STEPS[this.tut.step];
    const prog = [Math.min(1, this.tut.dist / 30), Math.min(1, this.tut.rot / 1.4), Math.min(1, this.tut.hitsM / 10), Math.min(1, this.tut.pullT / 2), 1][this.tut.step] ?? 1;
    return {
      hp: p.hp, maxHp: p.max, stance: p.stance, lock: this.lock, title, waveLabel,
      enemies: this.enemies.filter((e) => !e.dead && e.kind !== 'dummy').length + this.queue.length + this.bossQueue.length,
      dust: Math.floor(this.dust), score: Math.round(this.score),
      ult: this.meter, ultState: !this.cfg.hasSlash ? 'locked' : this.cfg.star >= 4 ? 'disabled' : this.meter >= 100 ? 'ready' : 'charging',
      dash: this.lv('dash') > 0 ? clamp(1 - p.dashCd / ((5 - 0.7 * this.lv('dash')) * this.cdMult), 0, 1) : 0, dashOwned: this.lv('dash') > 0,
      bossName, bossHp, banner: this.banner ? { text: this.banner.text, sub: this.banner.sub, key: this.banner.key } : null,
      hazard: this.hazard ? this.hazard.type : null, kills: this.stats.kills, combo: this.combo ? this.combo.text : null,
      tether: this.tether.active, style: this.styleRank, cinematic: this.cinematic ? { ...this.cinematic, progress: Math.max(0, Math.min(1, this.cinematicTimer / (this.cinematic.kind === 'death' ? 1.8 : 3.2))) } : null, styleProgress: this.stylePoints / 1000, styleBonus: this.styleRank === 'VOID-GOD' ? 50 : this.styleRank === 'S' ? 30 : this.styleRank === 'A' ? 20 : 0,
      tutorial: m === 'tutorial' ? { step: this.tut.step, total: TUT_STEPS.length, title: ts.title, text: ts.text, kind: ts.kind, progress: prog } : null,
      paused: this.paused, state: this.state, ultActive: this.ult.active,
    };
  }

  // ------------------------------------------------------------ rendering
  setCam() {
    const c = this.cam, p = this.p;
    const focusBoss = this.cinematic?.kind === 'boss' ? this.enemies.find((e) => e.kind === 'boss' && !e.dead) : null;
    const introQueue = this.cinematic?.kind === 'boss' ? this.bossQueue[0] : null;
    const death = this.cinematic?.kind === 'death' ? this.bossDeath : null;
    const targetX = death?.x ?? focusBoss?.x ?? introQueue?.x ?? p.x;
    const targetZ = death?.z ?? focusBoss?.z ?? introQueue?.z ?? p.z;
    const cinematicFocus = !!(focusBoss || introQueue || death);
    const DIST = cinematicFocus ? 21 : 15;
    c.fx = Math.sin(c.yaw); c.fz = Math.cos(c.yaw); c.rx = Math.cos(c.yaw); c.rz = -Math.sin(c.yaw);
    const targetCamX = targetX - c.fx * DIST, targetCamZ = targetZ - c.fz * DIST;
    const blend = cinematicFocus ? 0.13 : 0.18;
    c.x += (targetCamX - c.x) * blend; c.z += (targetCamZ - c.z) * blend; c.y += ((cinematicFocus ? 8.2 : 7) - c.y) * blend;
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

  drawBossCinematicFX() {
    const cinematic = this.cinematic;
    if (!cinematic || (cinematic.kind !== 'boss' && cinematic.kind !== 'death')) return;
    const ctx = this.ctx, W = this.W, H = this.H;
    const duration = cinematic.kind === 'death' ? 1.8 : (cinematic.subtitle === 'ALL BOSSES · ONE GAUNTLET' ? 3.2 : 3);
    const p = clamp(1 - this.cinematicTimer / duration, 0, 1);
    const cx = W * 0.5, cy = H * 0.48;
    const intro = cinematic.kind === 'boss';
    const color = intro ? this.theme.accent : '#e9e3ff';
    const fade = intro ? clamp((1 - p) * 1.35, 0, 1) : clamp(1 - p * 0.92, 0, 1);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // A transparent dimensional aperture keeps the live 3D arena readable.
    const pulse = 0.5 + 0.5 * Math.sin(this.clock * 7);
    const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, Math.max(W, H) * 0.48);
    halo.addColorStop(0, hexA(color, intro ? 0.025 + pulse * 0.025 : 0.07 * fade));
    halo.addColorStop(0.55, hexA(color, 0.012 * fade));
    halo.addColorStop(1, hexA(color, 0));
    ctx.fillStyle = halo; ctx.fillRect(0, 0, W, H);

    if (intro) {
      const open = 0.25 + p * 1.1;
      for (let layer = 0; layer < 3; layer++) {
        const rx = Math.min(W, H) * (0.12 + open * (0.16 + layer * 0.13));
        ctx.strokeStyle = hexA(layer === 1 ? '#ffffff' : color, fade * (0.42 - layer * 0.08));
        ctx.lineWidth = Math.max(1.5, 5 - layer);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx * (1.35 + layer * 0.18), rx * (0.34 + layer * 0.05), this.clock * (layer % 2 ? -0.35 : 0.28), 0, Math.PI * 2);
        ctx.stroke();
      }
      // Radial arrival streaks converge on the boss, then flare outward.
      for (let i = 0; i < 32; i++) {
        const a = i * Math.PI * 2 / 32 + this.clock * (i % 2 ? 0.12 : -0.08);
        const inner = Math.min(W, H) * (0.12 + p * 0.08);
        const outer = Math.min(W, H) * (0.28 + 0.12 * Math.sin(this.clock * 2 + i));
        ctx.strokeStyle = hexA(i % 4 === 0 ? '#ffffff' : color, fade * (0.18 + pulse * 0.22));
        ctx.lineWidth = i % 4 === 0 ? 2.5 : 1;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
        ctx.stroke();
      }
      // A vertical rift gives the entrance a strong silhouette behind the boss.
      const riftW = W * (0.025 + 0.055 * Math.sin(p * Math.PI));
      const rg = ctx.createLinearGradient(cx - riftW, 0, cx + riftW, 0);
      rg.addColorStop(0, hexA(color, 0)); rg.addColorStop(0.5, hexA(color, fade * 0.18)); rg.addColorStop(1, hexA(color, 0));
      ctx.fillStyle = rg; ctx.fillRect(cx - riftW, 0, riftW * 2, H);
      for (let i = 0; i < 18; i++) {
        const a = i * 2.399 + this.clock * 0.8;
        const rr = Math.min(W, H) * (0.1 + ((i * 7) % 13) / 30 + p * 0.08);
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.62;
        ctx.fillStyle = hexA(i % 3 ? '#ffffff' : color, fade * 0.8);
        ctx.beginPath(); ctx.arc(x, y, 1.5 + (i % 3), 0, Math.PI * 2); ctx.fill();
      }
    } else {
      // The defeated boss collapses into a dark core, with a shock ring and
      // fragments visibly rushing inward before the cinematic clears.
      const collapse = p;
      const radius = Math.min(W, H) * (0.08 + collapse * 0.36);
      ctx.strokeStyle = hexA('#ffffff', fade * (0.75 - collapse * 0.35));
      ctx.lineWidth = 5 * (1 - collapse) + 1.5;
      ctx.beginPath(); ctx.ellipse(cx, cy, radius * 1.35, radius * 0.42, collapse * 2.5, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = hexA(color, fade * 0.65); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, radius * (0.35 + collapse), 0, Math.PI * 2); ctx.stroke();
      const coreR = Math.max(2, Math.min(W, H) * (0.09 * (1 - collapse) + 0.012));
      const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR * 3.2);
      core.addColorStop(0, '#000000'); core.addColorStop(0.35, hexA(color, fade * 0.55)); core.addColorStop(1, hexA(color, 0));
      ctx.fillStyle = core; ctx.beginPath(); ctx.arc(cx, cy, coreR * 3.2, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 28; i++) {
        const a = i * 2.399 + this.clock * 0.4;
        const start = Math.min(W, H) * (0.12 + (i % 5) * 0.055);
        const rr = start * (1 - collapse * 0.78);
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.62;
        ctx.save(); ctx.translate(x, y); ctx.rotate(a + collapse * 5);
        ctx.fillStyle = hexA(i % 3 ? color : '#ffffff', fade * 0.9);
        ctx.fillRect(-2, -Math.max(4, H * 0.012), 4, Math.max(8, H * 0.024));
        ctx.restore();
      }
    }
    ctx.restore();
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

    // Dedicated screen-space boss cinematics sit above the live 3D arena.
    this.drawBossCinematicFX();

    // overlays
    if (this.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${this.flash * 0.7})`; ctx.fillRect(0, 0, W, H); }
    if (this.hurtFlash > 0 || this.p.hp / this.p.max < 0.3) {
      const a = Math.max(this.hurtFlash * 0.5, this.p.hp / this.p.max < 0.3 ? 0.18 + 0.1 * Math.sin(this.clock * 6) : 0);
      const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.85);
      g.addColorStop(0, 'rgba(255,0,60,0)'); g.addColorStop(1, `rgba(255,0,60,${a})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    // vignette
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H * 1.0);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

    this.drawMinimap();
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
      const k = z.t / z.dur;
      ctx.fillStyle = hexA(z.color, 0.08 + 0.3 * k * k);
      this.fillPoly3(this.circlePts(z.x, z.z, z.r, 36), 0.05);
      ctx.strokeStyle = hexA(z.color, 0.9); ctx.lineWidth = 2;
      ctx.beginPath(); this.strokeLine3(this.circlePts(z.x, z.z, z.r, 36), 0.05, true); ctx.stroke();
      ctx.strokeStyle = hexA(z.color, 0.6);
      ctx.beginPath(); this.strokeLine3(this.circlePts(z.x, z.z, z.r * k, 28), 0.05, true); ctx.stroke();
    }
    // charge telegraph
    for (const e of this.enemies) {
      const c = e.boss?.cur;
      if (c && c.type === 'charge' && c.t < 1.6 && !e.dead) {
        ctx.strokeStyle = hexA(e.color, c.t < 0.9 ? 0.4 + 0.4 * Math.sin(c.t * 30) : 0.2);
        ctx.lineWidth = 6;
        ctx.beginPath(); this.strokeLine3([[e.x, e.z], [e.x + c.dx * 45, e.z + c.dz * 45]], 0.1); ctx.stroke();
      }
    }
    // hazards on ground
    const h = this.hazard;
    if (h && h.type === 'pulsar') {
      const dx = Math.cos(h.angle), dz = Math.sin(h.angle);
      for (const [w, a] of [[16, 0.15], [8, 0.35], [3, 0.95]] as [number, number][]) {
        ctx.strokeStyle = hexA('#ff7bf0', a); ctx.lineWidth = w;
        ctx.beginPath(); this.strokeLine3([[-dx * ARENA, -dz * ARENA], [0, 0], [dx * ARENA, dz * ARENA]], 0.6); ctx.stroke();
      }
    }
    if (h && 'phase' in h) {
      const color = this.theme.accent;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = hexA(color, 0.5); ctx.lineWidth = 3;
      if (h.type === 'event-horizon-surges') { ctx.beginPath(); this.strokeLine3(this.circlePts(0,0,ARENA-((h.phase%8)>5.5?8:0),80),0.1,true); ctx.stroke(); }
      else if (h.type === 'gravity-lenses' || h.type === 'gravity-tides' || h.type === 'rewind-zones' || h.type === 'void-thorns' || h.type === 'starfall') {
        const r = h.type === 'gravity-lenses' ? 8 : h.type === 'gravity-tides' ? 20 : h.type === 'rewind-zones' ? 7 : h.type === 'void-thorns' ? 6 : 4;
        ctx.beginPath(); this.strokeLine3(this.circlePts(h.x,h.z,r,48),0.12,true); ctx.stroke();
      } else if (h.type === 'frost-trails' || h.type === 'drifting-wreckage' || h.type === 'plasma-clouds' || h.type === 'prism-refraction' || h.type === 'pulsar-sweep' || h.type === 'polarity-fields') {
        ctx.beginPath(); this.strokeLine3([[h.x,h.z],[h.x2,h.z2]],0.2); ctx.stroke();
        if (h.type === 'drifting-wreckage') { ctx.fillStyle=hexA(color,0.25); this.fillPoly3([[h.x-3,h.z-1],[h.x+3,h.z-1],[h.x+2,h.z+1],[h.x-2,h.z+1]],0.1); }
      }
      if ((h.phase%8)>4.8) { ctx.strokeStyle=hexA('#ffffff',0.9); ctx.beginPath(); this.strokeLine3([[h.x,h.z],[h.x2,h.z2]],0.25); ctx.stroke(); }
      ctx.restore();
    }
    if (h && h.type === 'holes') {
      for (const hole of h.holes) {
        ctx.strokeStyle = hexA('#b36bff', 0.35); ctx.lineWidth = 2;
        ctx.beginPath(); this.strokeLine3(this.circlePts(hole.x, hole.z, 14, 40), 0.05, true); ctx.stroke();
      }
    }
    // cosmic silk tether
    if (this.tether.active) {
      const target = this.tether.targetId === null ? null : this.enemies.find(e => e.id === this.tether.targetId && !e.dead);
      const tx = target?.x ?? this.tether.x, tz = target?.z ?? this.tether.z;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = hexA('#7fe9ff', 0.9); ctx.lineWidth = 3;
      ctx.shadowColor = '#7fe9ff'; ctx.shadowBlur = 14;
      ctx.beginPath(); this.strokeLine3([[this.p.x, this.p.z], [tx, tz]], 1.1); ctx.stroke();
      ctx.strokeStyle = hexA('#b36bff', 0.5); ctx.lineWidth = 1;
      ctx.beginPath(); this.strokeLine3(this.circlePts(tx, tz, this.tether.radius, 48), 0.08, true); ctx.stroke();
      ctx.restore();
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
      const introLift = e.kind === 'boss' ? (1 - clamp((e.introT || 0) / 2.8, 0, 1)) * 3.2 : 0;
      const hover = 1.2 + e.r * 0.6 + introLift + Math.sin(t * 2 + e.wob) * 0.25;
      if (!this.proj(e.x, hover, e.z, this.pb)) continue;
      const { x, y, s, d } = this.pb; const cp = { x, y, s };
      items.push({ d, fn: () => {
        const spawnA = e.spawnT > 0 ? 0.25 + 0.4 * Math.abs(Math.sin(t * 20)) : 1;
        if (e.kind === 'boss') drawBossCreature(ctx, cp.x, cp.y, e.r * cp.s * 1.08, e.color, e.color2, e.def?.name || e.name || 'Unknown Boss', e.arms, t + e.wob, spawnA, e.flash > 0 ? 1 : 0, clamp((e.introT || 0) / 2.8, 0, 1));
        else drawCreature(ctx, cp.x, cp.y, e.r * cp.s, e.color, e.color2, e.shape, e.arms, t + e.wob, spawnA, e.flash > 0 ? 1 : 0);
        if (e.kind === 'dummy') {
          ctx.fillStyle = '#7fe9ff'; ctx.font = `${Math.max(10, 0.6 * cp.s)}px monospace`; ctx.textAlign = 'center';
          ctx.fillText('TARGET DUMMY', cp.x, cp.y - e.r * cp.s * 1.5);
        } else if (e.kind !== 'boss' && e.hp < e.max) {
          const w = e.r * cp.s * 1.6, hh = Math.max(2, cp.s * 0.2);
          ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(cp.x - w / 2, cp.y - e.r * cp.s * 1.5, w, hh);
          ctx.fillStyle = '#ff5577'; ctx.fillRect(cp.x - w / 2, cp.y - e.r * cp.s * 1.5, w * Math.max(0, e.hp / e.max), hh);
        }
        if (e.kind === 'boss' && e.name) {
          ctx.fillStyle = e.color; ctx.font = `bold ${Math.max(10, 0.7 * cp.s)}px sans-serif`; ctx.textAlign = 'center';
          ctx.fillText(e.name.toUpperCase(), cp.x, cp.y - e.r * cp.s * 1.7);
        }
      } });
    }
    // Boss death: keep the defeated form visible as it fractures and implodes.
    const collapse = this.bossDeath;
    if (collapse && this.proj(collapse.x, 2.2, collapse.z, this.pb)) {
      const { x, y, s, d } = this.pb; const cp = { x, y, s };
      items.push({ d, fn: () => {
        const k = clamp(collapse.t / collapse.dur, 0, 1);
        const swell = 1 + Math.sin(k * Math.PI) * 0.22;
        drawBossCreature(ctx, cp.x, cp.y, collapse.def.size * cp.s * 1.08 * (1 - k * 0.68) * swell, collapse.def.color, collapse.def.color2, collapse.def.name, collapse.def.arms, t + k * 8, 1 - k, 1 - k, 1);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const ringR = collapse.def.size * cp.s * (0.55 + k * 2.8);
        ctx.strokeStyle = hexA(collapse.def.color, (1-k)*0.8); ctx.lineWidth = Math.max(1, cp.s * (0.12-k*0.06));
        ctx.beginPath(); ctx.ellipse(cp.x, cp.y, ringR, ringR * 0.42, k * 1.8, 0, TAU); ctx.stroke();
        const coreR = Math.max(1, collapse.def.size * cp.s * (0.42 * (1-k)));
        const core = ctx.createRadialGradient(cp.x, cp.y, 0, cp.x, cp.y, coreR * 2.4);
        core.addColorStop(0, `rgba(0,0,0,${0.95*(1-k)})`); core.addColorStop(0.55, hexA(collapse.def.color, (1-k)*0.45)); core.addColorStop(1, hexA(collapse.def.color, 0));
        ctx.fillStyle = core; ctx.beginPath(); ctx.arc(cp.x, cp.y, coreR * 2.4, 0, TAU); ctx.fill();
        for (let i=0;i<18;i++) { const a=i*2.399+k*5, rr=ringR*(0.35+(i%4)*0.16); const px=cp.x+Math.cos(a)*rr, py=cp.y+Math.sin(a)*rr*0.55; ctx.fillStyle=hexA(i%2?'#ffffff':collapse.def.color,(1-k)*0.9); ctx.save(); ctx.translate(px,py); ctx.rotate(a+k*4); ctx.fillRect(-Math.max(1,cp.s*.08),-Math.max(1,cp.s*.16),Math.max(2,cp.s*.16),Math.max(2,cp.s*.32)); ctx.restore(); }
        ctx.restore();
      } });
    }
    // player
    if (this.state !== 'lost' || this.endTimer > 1.6) {
      if (this.proj(this.p.x, 1.4, this.p.z, this.pb)) items.push({ d: this.pb.d, fn: () => this.drawPlayer() });
    }
    items.sort((m, n) => n.d - m.d);
    for (const it of items) it.fn();

    // tethers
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

  drawPlayer() {
    const ctx = this.ctx, p = this.p;
    const skin = SKINS[this.cfg.skin] || SKINS.void;
    const S = p.stance === 'S';
    const ring = S ? skin.ring : '#eafcff';
    const ring2 = S ? skin.ring2 : '#7fe9ff';
    const t = this.clock;
    const f = p.facing;
    const fx = Math.sin(f), fz = Math.cos(f);
    const parts: { d: number; fn: () => void }[] = [];
    const A = { x: 0, y: 0, s: 0, d: 0 }, K = { x: 0, y: 0, s: 0, d: 0 }, F = { x: 0, y: 0, s: 0, d: 0 };
    const angs = [0.5, 1.05, 1.7, 2.3];
    const blink = this.p.iframes > 0 && Math.floor(t * 20) % 2 === 0 ? 0.5 : 1;
    ctx.globalAlpha = blink;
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
        ctx.strokeStyle = hexA(ring, 0.8); ctx.lineWidth = 0.34 * sc;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(kx2, ky2); ctx.lineTo(fx2, fy2); ctx.stroke();
        ctx.strokeStyle = '#050309'; ctx.lineWidth = 0.22 * sc;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(kx2, ky2); ctx.lineTo(fx2, fy2); ctx.stroke();
        ctx.fillStyle = '#000'; ctx.strokeStyle = ring2; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(kx2, ky2, 0.2 * sc, 0, TAU); ctx.fill(); ctx.stroke();
      } });
    }
    const body = (bx: number, bz: number, by: number, r: number, tilt: number, head: boolean) => {
      if (!this.proj(bx, by, bz, A)) return;
      const cx = A.x, cy = A.y, rr = r * A.s;
      parts.push({ d: A.d, fn: () => {
        // glow
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(cx, cy, rr * 0.8, cx, cy, rr * 2.6);
        g.addColorStop(0, hexA(S ? skin.glow : '#bff6ff', S ? 0.45 : 0.7)); g.addColorStop(1, hexA(skin.glow, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, rr * 2.6, 0, TAU); ctx.fill();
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
          if (this.cfg.crown) {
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
