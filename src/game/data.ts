export type Stance = 'S' | 'M';
export type AttackType = 'ring' | 'aimed' | 'spiral' | 'charge' | 'slam' | 'summon' | 'pull' | 'rain' | 'crossbeam' | 'gravitywell' | 'icewall' | 'rewind' | 'meteor' | 'stardrain';
export type Shape = 'orb' | 'spikes' | 'eye' | 'ring' | 'maw' | 'tendrils' | 'shards' | 'crown' | 'spider';

export interface BossDef {
  id: string;
  name: string;
  title: string;
  color: string;
  color2: string;
  hp: number; // multiplier on base boss hp
  speed: number;
  size: number; // world radius
  attacks: AttackType[];
  shape: Shape;
  arms: number;
  lock?: Stance; // used for 3-star restriction on tyrants
}

export interface WorldDef {
  id: number;
  name: string;
  sub: string;
  sky: [string, string];
  accent: string;
  planet: string;
  boss: BossDef;
  lock: Stance;
}

export const STAR_INFO = [
  { star: 1, label: 'Normal', mult: 1, speed: 1, reward: 1, desc: 'Standard enemies. Both stances free.' },
  { star: 2, label: 'Heightened', mult: 1.5, speed: 1.5, reward: 1.4, desc: '1.5x enemy stats & speed.' },
  { star: 3, label: 'Restriction', mult: 2.2, speed: 1.6, reward: 1.9, desc: '2.2x stats. You are locked into ONE stance per world / fight.' },
  { star: 4, label: 'Collapse Crown', mult: 3, speed: 1.7, reward: 2.5, desc: '3.0x stats. Spider Slash Maxilla (R) disabled. Win the Golden Collapse Crown.' },
];

const B = (b: BossDef) => b;

export const WORLDS: WorldDef[] = [
  { id: 1, name: 'Nebula Nursery', sub: 'Where baby stars scream', sky: ['#0b0220', '#2a0a4a'], accent: '#ff5fd2', planet: '#7a2cff', lock: 'M',
    boss: B({ id: 'b1', name: 'Protostar Maw', title: 'The Unborn Sun', color: '#ff7ad9', color2: '#6a0f5a', hp: 1, speed: 3, size: 4.2, attacks: ['aimed', 'ring', 'slam', 'gravitywell'], shape: 'maw', arms: 8 }) },
  { id: 2, name: 'Asteroid Graveyard', sub: 'Rock remembers', sky: ['#08090f', '#1d2433'], accent: '#9fb4d9', planet: '#59627a', lock: 'S',
    boss: B({ id: 'b2', name: 'Rockjaw Colossus', title: 'Warden of Wrecks', color: '#b8c6e6', color2: '#2a3350', hp: 1.1, speed: 3.4, size: 4.6, attacks: ['charge', 'rain', 'aimed', 'meteor'], shape: 'shards', arms: 7 }) },
  { id: 3, name: 'Pulsar Reef', sub: 'The lighthouse that bites', sky: ['#001a2b', '#003b5c'], accent: '#37e6ff', planet: '#0b7fa8', lock: 'M',
    boss: B({ id: 'b3', name: 'Pulsar Leviathan', title: 'Beacon of Teeth', color: '#52f0ff', color2: '#05364a', hp: 1.15, speed: 3, size: 4.6, attacks: ['spiral', 'ring', 'charge', 'crossbeam'], shape: 'ring', arms: 3 }) },
  { id: 4, name: 'Prism Quasar', sub: 'Light with a grudge', sky: ['#10042a', '#3a0f5a'], accent: '#ffd23f', planet: '#d98b00', lock: 'S',
    boss: B({ id: 'b4', name: 'Prism Warden', title: 'Seven-Colour Judge', color: '#ffe27a', color2: '#5a3a00', hp: 1.2, speed: 3.2, size: 4.4, attacks: ['aimed', 'spiral', 'slam', 'summon', 'stardrain'], shape: 'crown', arms: 7 }) },
  { id: 5, name: 'Dead Sun Foundry', sub: 'Forge of final embers', sky: ['#1a0500', '#4a1200'], accent: '#ff7a1a', planet: '#a82a00', lock: 'M',
    boss: B({ id: 'b5', name: 'Ember Regent', title: 'Last Flame Standing', color: '#ff9a3c', color2: '#5a1400', hp: 1.3, speed: 3.6, size: 4.8, attacks: ['rain', 'ring', 'charge', 'slam', 'meteor'], shape: 'spikes', arms: 12 }) },
  { id: 6, name: 'Lensing Labyrinth', sub: 'Space bends, so do you', sky: ['#02080f', '#0a1f3a'], accent: '#6aa6ff', planet: '#2e56a8', lock: 'S',
    boss: B({ id: 'b6', name: 'The Lensing Eye', title: 'It Sees Every Path', color: '#8fbaff', color2: '#0a2252', hp: 1.35, speed: 2.8, size: 4.6, attacks: ['pull', 'aimed', 'spiral', 'rain', 'gravitywell'], shape: 'eye', arms: 1 }) },
  { id: 7, name: 'Cryo Comet Belt', sub: 'Absolute-zero lullabies', sky: ['#041622', '#0d3b52'], accent: '#bff4ff', planet: '#6fb8cc', lock: 'M',
    boss: B({ id: 'b7', name: 'Frostfang Comet', title: 'Tail of Ten Winters', color: '#d6fbff', color2: '#0b4058', hp: 1.45, speed: 4.2, size: 4.4, attacks: ['charge', 'ring', 'aimed', 'rain', 'icewall'], shape: 'tendrils', arms: 6 }) },
  { id: 8, name: 'Neutron Ocean', sub: 'A sea a teaspoon weighs a mountain', sky: ['#020b1c', '#06335a'], accent: '#2f8bff', planet: '#1457b8', lock: 'S',
    boss: B({ id: 'b8', name: 'Tidal Neutron', title: 'Drowner of Light', color: '#5aa4ff', color2: '#06224a', hp: 1.55, speed: 3.4, size: 5, attacks: ['pull', 'slam', 'ring', 'summon', 'gravitywell'], shape: 'orb', arms: 4 }) },
  { id: 9, name: 'Dark Matter Garden', sub: 'Invisible roses, visible thorns', sky: ['#0b1405', '#1a3a0f'], accent: '#8dff5a', planet: '#3b8a1e', lock: 'M',
    boss: B({ id: 'b9', name: 'Thorn Empress', title: 'Gardener of Nothing', color: '#a6ff7a', color2: '#143a08', hp: 1.65, speed: 3.4, size: 4.8, attacks: ['spiral', 'rain', 'summon', 'aimed', 'icewall'], shape: 'tendrils', arms: 9 }) },
  { id: 10, name: 'Time-Split Rift', sub: 'Yesterday is hunting you', sky: ['#140a1f', '#2e1750'], accent: '#ffb347', planet: '#8a4fd6', lock: 'S',
    boss: B({ id: 'b10', name: 'Chrono Reaper', title: 'Harvester of Hours', color: '#ffc46b', color2: '#3a1c5e', hp: 1.8, speed: 4, size: 4.8, attacks: ['charge', 'spiral', 'slam', 'pull', 'ring', 'rewind'], shape: 'crown', arms: 12 }) },
  { id: 11, name: 'Antimatter Wastes', sub: 'Everything here is the opposite of you', sky: ['#1a0010', '#3d0030'], accent: '#ff2e63', planet: '#b0123f', lock: 'M',
    boss: B({ id: 'b11', name: 'Anti-Spider Prime', title: 'Your Reflection, Reversed', color: '#ff5c86', color2: '#4a0020', hp: 2, speed: 4.4, size: 4.6, attacks: ['aimed', 'charge', 'rain', 'ring', 'pull', 'crossbeam'], shape: 'spider', arms: 8 }) },
  { id: 12, name: 'Edge of Everything', sub: 'The final horizon', sky: ['#000000', '#16161f'], accent: '#ffffff', planet: '#666677', lock: 'S',
    boss: B({ id: 'b12', name: 'The Last Star-Eater', title: 'Hunger Beyond Hunger', color: '#ffffff', color2: '#22222e', hp: 2.3, speed: 3.8, size: 5.6, attacks: ['ring', 'spiral', 'slam', 'charge', 'rain', 'pull', 'summon', 'stardrain'], shape: 'maw', arms: 14 }) },
];

export const GREY_SPIDER: BossDef = {
  id: 'grey', name: 'The Grey Hole Spider', title: 'Neither Light Nor Dark', color: '#c7c9d1', color2: '#33343b', hp: 2.4, speed: 4.6, size: 4.8,
  attacks: ['pull', 'aimed', 'ring', 'charge', 'slam', 'spiral', 'rain'], shape: 'spider', arms: 8,
};

export const TYRANTS: BossDef[] = [
  { id: 't1', name: 'Zhar-Kul', title: 'Tyrant of Hunger', color: '#ff4d4d', color2: '#3a0000', hp: 2.6, speed: 4, size: 6, attacks: ['charge', 'slam', 'ring', 'summon', 'gravitywell'], shape: 'maw', arms: 10, lock: 'S' },
  { id: 't2', name: 'Ophelia Nox', title: 'Tyrant of Silence', color: '#b58cff', color2: '#1a0a3a', hp: 2.7, speed: 4.2, size: 5.6, attacks: ['spiral', 'aimed', 'rain', 'pull', 'rewind'], shape: 'eye', arms: 1, lock: 'M' },
  { id: 't3', name: 'Kraxis Prime', title: 'Tyrant of Iron Suns', color: '#ffb02e', color2: '#3a2000', hp: 2.8, speed: 3.6, size: 6.2, attacks: ['ring', 'rain', 'slam', 'charge', 'meteor'], shape: 'spikes', arms: 14, lock: 'S' },
  { id: 't4', name: 'The Pale Regent', title: 'Tyrant of Bones', color: '#f2efe2', color2: '#2a2a26', hp: 2.9, speed: 4.4, size: 5.8, attacks: ['aimed', 'charge', 'summon', 'spiral', 'icewall'], shape: 'crown', arms: 9, lock: 'M' },
  { id: 't5', name: 'Malgorath', title: 'Tyrant of Unravelling', color: '#3dffb0', color2: '#032a1c', hp: 3, speed: 4.6, size: 6, attacks: ['pull', 'ring', 'spiral', 'slam', 'rain', 'gravitywell'], shape: 'tendrils', arms: 10, lock: 'S' },
  { id: 't6', name: 'Sythe-Ixion', title: 'Tyrant of Strings', color: '#ff6ad5', color2: '#3a0030', hp: 3.1, speed: 4.8, size: 5.6, attacks: ['spiral', 'aimed', 'charge', 'rain', 'crossbeam'], shape: 'ring', arms: 4, lock: 'M' },
  { id: 't7', name: 'Umbra Vast', title: 'Tyrant of Tides', color: '#4aa8ff', color2: '#001a3a', hp: 3.2, speed: 4, size: 6.6, attacks: ['pull', 'slam', 'ring', 'summon', 'rain', 'icewall'], shape: 'orb', arms: 6, lock: 'S' },
  { id: 't8', name: 'Helix Omega', title: 'Tyrant of Clocks', color: '#ffe14a', color2: '#3a3000', hp: 3.4, speed: 5, size: 6, attacks: ['charge', 'spiral', 'ring', 'pull', 'slam', 'rewind'], shape: 'shards', arms: 12, lock: 'M' },
  { id: 't9', name: 'NIHIL', title: 'The Ninth Tyrant', color: '#ffffff', color2: '#000000', hp: 4, speed: 5, size: 7, attacks: ['ring', 'spiral', 'slam', 'charge', 'rain', 'pull', 'summon', 'aimed', 'stardrain'], shape: 'spider', arms: 8, lock: 'S' },
];

export interface ShopItem {
  id: string;
  name: string;
  desc: string;
  max: number;
  base: number;
  ability?: boolean;
  icon: string;
}

export const SHOP: ShopItem[] = [
  { id: 'dash', name: 'Void Step', ability: true, icon: '⟿', desc: 'ABILITY (Shift): blink through space with brief invulnerability. Levels shorten the cooldown.', max: 4, base: 120 },
  { id: 'mend', name: 'Starlight Mend', ability: true, icon: '✚', desc: 'ABILITY: kills restore health. +1.2 HP per level.', max: 5, base: 100 },
  { id: 'crush', name: 'Gravity Crush', icon: '◉', desc: 'Singularity crush damage +22% per level.', max: 6, base: 90 },
  { id: 'horizon', name: 'Event Horizon Reach', icon: '◎', desc: 'Singularity pull radius +2.5 per level.', max: 5, base: 80 },
  { id: 'nova', name: 'Nova Barrage', icon: '✦', desc: 'Multiplicity projectile damage +16% and faster fire per level.', max: 6, base: 90 },
  { id: 'plating', name: 'Horizon Plating', icon: '⛨', desc: '+20 max health per level.', max: 6, base: 70 },
  { id: 'legs', name: 'Warp Legs', icon: '⋔', desc: '+7% movement speed per level.', max: 5, base: 70 },
  { id: 'siphon', name: 'Stardust Siphon', icon: '✧', desc: '+10% stardust and wider auto-collect per level.', max: 5, base: 80 },
  { id: 'chrono', name: 'Chrono Weave', icon: '⌛', desc: '-6% to all cooldowns per level.', max: 5, base: 120 },
];

export const shopCost = (item: ShopItem, lvl: number) => Math.round(item.base * Math.pow(1.6, lvl));

export const SKINS: Record<string, { name: string; desc: string; ring: string; ring2: string; glow: string }> = {
  void: { name: 'Voidweaver', desc: 'The original spider of black holes.', ring: '#b36bff', ring2: '#ff9a3c', glow: '#8a4bff' },
  grey: { name: 'Grey Hole', desc: 'Passive stardust-magnet aura and 20% faster cooldowns.', ring: '#d4d6dd', ring2: '#8e919c', glow: '#aab0c0' },
};


// Expansion registry: Chapter 2 is additive and leaves all v2 world/Tyrant IDs intact.
export { CHAPTER_TWO_WORLDS, LOST_TWIN_LORE, CHAPTER_TWO_ENDINGS, EVERFROST_SKIN, RELEASER, SINGULARITY_ARACHNID, isChapterTwoUnlocked } from './expansion';
export type { ChapterTwoWorld, WorldHazard, HazardKind } from './expansion';
