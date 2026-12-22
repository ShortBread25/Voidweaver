import type { BossDef, WorldDef } from './data';

/**
 * Chapter 2 content registry.
 *
 * Kept separate from the v2 world table so the original twelve worlds, their
 * balance, and their save identifiers remain unchanged while the expansion is
 * integrated into the engine in later slices.
 */
export type HazardKind =
  | 'plasma-clouds'
  | 'drifting-wreckage'
  | 'pulsar-sweep'
  | 'prism-refraction'
  | 'gravity-lenses'
  | 'frost-trails'
  | 'gravity-tides'
  | 'void-thorns'
  | 'rewind-zones'
  | 'polarity-fields'
  | 'starfall'
  | 'event-horizon-surges';

export interface WorldHazard {
  kind: HazardKind;
  name: string;
  intro: string;
  mechanic: string;
  counterplay: string;
}

export interface ChapterTwoWorld extends WorldDef {
  chapter: 2;
  hazard: WorldHazard;
}

const boss = (def: BossDef): BossDef => def;

/** Worlds 13–24. IDs are stable and deliberately do not overlap Chapter 1. */
export const CHAPTER_TWO_WORLDS: ChapterTwoWorld[] = [
  {
    id: 13, chapter: 2, name: 'Stellar Catacombs', sub: 'Where dead suns keep their names',
    sky: ['#180b2b', '#48204e'], accent: '#ff9f6e', planet: '#9b3e57', lock: 'M',
    hazard: { kind: 'plasma-clouds', name: 'Ignition Front', intro: 'Dormant plasma clouds flare into brilliant arcs.',
      mechanic: 'Plasma clouds periodically ignite in marked lanes, creating temporary damage zones.',
      counterplay: 'Watch the warning glow and move through a safe lane before ignition.' },
    boss: boss({ id: 'b13', name: 'Catacomb Sunwyrm', title: 'Keeper of the Last Ember', color: '#ff9b70', color2: '#521b37', hp: 2.5, speed: 4.1, size: 5.5, attacks: ['ring', 'charge', 'rain', 'meteor'], shape: 'tendrils', arms: 8 }),
  },
  {
    id: 14, chapter: 2, name: 'Shattered Armada', sub: 'A fleet adrift between heartbeats',
    sky: ['#081522', '#23384b'], accent: '#a8c9e8', planet: '#526d8a', lock: 'S',
    hazard: { kind: 'drifting-wreckage', name: 'Graveyard Drift', intro: 'Derelict hulls drift across the arena.',
      mechanic: 'Wreckage slowly crosses the arena and can be pulled or smashed to clear routes.',
      counterplay: 'Use open gaps and avoid being pinned between moving hulls.' },
    boss: boss({ id: 'b14', name: 'Dreadnought Goliath', title: 'Admiral of the Unmoored', color: '#b9d0e5', color2: '#293a52', hp: 2.6, speed: 3.8, size: 6.1, attacks: ['charge', 'slam', 'rain', 'icewall'], shape: 'shards', arms: 10 }),
  },
  {
    id: 15, chapter: 2, name: 'Beaconless Expanse', sub: 'The light arrives before the end',
    sky: ['#001521', '#06415b'], accent: '#4beaff', planet: '#126c8c', lock: 'M',
    hazard: { kind: 'pulsar-sweep', name: 'Pulsar Sweep', intro: 'A lighthouse beam sweeps across the battlefield.',
      mechanic: 'A rotating beam crosses the arena and briefly marks a dangerous strip.',
      counterplay: 'Track its rotation and dash across the beam path after it passes.' },
    boss: boss({ id: 'b15', name: 'Abyssal Beacon Seraph', title: 'The Signal That Hunts', color: '#62efff', color2: '#07364b', hp: 2.7, speed: 4.3, size: 5.8, attacks: ['spiral', 'ring', 'aimed', 'crossbeam'], shape: 'ring', arms: 6 }),
  },
  {
    id: 16, chapter: 2, name: 'Chromatic Rupture', sub: 'Every colour cuts both ways',
    sky: ['#1b092c', '#4b1b62'], accent: '#ffdf70', planet: '#a86cc2', lock: 'S',
    hazard: { kind: 'prism-refraction', name: 'Prismatic Crossfire', intro: 'Crystals split a beam into intersecting rays.',
      mechanic: 'Crystal pylons refract periodic beams into new angles across the arena.',
      counterplay: 'Read the crystal glow to predict the reflected beam directions.' },
    boss: boss({ id: 'b16', name: 'Crown of a Thousand Rays', title: 'The Refraction King', color: '#ffe27d', color2: '#543078', hp: 2.8, speed: 4.1, size: 5.7, attacks: ['aimed', 'spiral', 'summon', 'stardrain'], shape: 'crown', arms: 9 }),
  },
  {
    id: 17, chapter: 2, name: 'Graviton Reliquary', sub: 'The shortest path is a lie',
    sky: ['#050b1a', '#18335a'], accent: '#83b8ff', planet: '#315c9b', lock: 'M',
    hazard: { kind: 'gravity-lenses', name: 'Lens Distortion', intro: 'Gravity lenses bend the grid and distort trajectories.',
      mechanic: 'Lensing fields curve movement and projectile paths near their centres.',
      counterplay: 'Use the warped grid as a guide and avoid fighting inside overlapping lenses.' },
    boss: boss({ id: 'b17', name: 'The Parallax Sovereign', title: 'Architect of False Distance', color: '#9bc5ff', color2: '#14264e', hp: 2.9, speed: 3.7, size: 6, attacks: ['pull', 'aimed', 'spiral', 'rain', 'gravitywell'], shape: 'eye', arms: 3 }),
  },
  {
    id: 18, chapter: 2, name: 'Glacier of Comets', sub: 'The cold remembers every step',
    sky: ['#071a2a', '#18506b'], accent: '#c5f5ff', planet: '#6eb7d2', lock: 'S',
    hazard: { kind: 'frost-trails', name: 'Cryo Wake', intro: 'Comets leave luminous frost trails across the grid.',
      mechanic: 'Passing comets leave slick trails that alter movement until they fade.',
      counterplay: 'Avoid long turns on the trails and use clear ground to regain control.' },
    boss: boss({ id: 'b18', name: 'Permafrost Harrower', title: 'Winter Without Dawn', color: '#d7fbff', color2: '#164b70', hp: 3, speed: 4.6, size: 5.8, attacks: ['charge', 'ring', 'rain', 'slam', 'icewall'], shape: 'spikes', arms: 8 }),
  },
  {
    id: 19, chapter: 2, name: 'Pressure of the Deep', sub: 'A tide measured in collapsing stars',
    sky: ['#020d24', '#074678'], accent: '#4b9eff', planet: '#155bb8', lock: 'M',
    hazard: { kind: 'gravity-tides', name: 'Neutron Tide', intro: 'A gravity tide rolls through the arena.',
      mechanic: 'Alternating tide phases pull toward or push away from the arena centre.',
      counterplay: 'Time movement with the tide and keep room to correct your trajectory.' },
    boss: boss({ id: 'b19', name: 'Abyssal Thalassarch', title: 'Monarch of Crushing Seas', color: '#69b2ff', color2: '#092b5a', hp: 3.1, speed: 4.1, size: 6.2, attacks: ['pull', 'slam', 'ring', 'summon', 'gravitywell'], shape: 'tendrils', arms: 7 }),
  },
  {
    id: 20, chapter: 2, name: 'The Unseen Orchard', sub: 'The garden grows around your shadow',
    sky: ['#0b1608', '#244b18'], accent: '#a8ff70', planet: '#4d922c', lock: 'S',
    hazard: { kind: 'void-thorns', name: 'Umbral Bloom', intro: 'Invisible thorns reveal themselves in brief green pulses.',
      mechanic: 'Void-thorns appear in patches after a warning shimmer and then recede.',
      counterplay: 'Look for the shimmer on the grid and leave the marked patch before it blooms.' },
    boss: boss({ id: 'b20', name: 'The Briar Matriarch', title: 'Root of the Hollow', color: '#b6ff83', color2: '#183c12', hp: 3.2, speed: 4.2, size: 6, attacks: ['spiral', 'rain', 'summon', 'aimed', 'icewall'], shape: 'spider', arms: 8 }),
  },
  {
    id: 21, chapter: 2, name: 'Yesterday’s Wound', sub: 'Time folds where the stars went missing',
    sky: ['#1b0b27', '#45215c'], accent: '#ffc16b', planet: '#8054b8', lock: 'M',
    hazard: { kind: 'rewind-zones', name: 'Temporal Backwash', intro: 'A fracture replays the arena’s recent motion.',
      mechanic: 'Rewind zones briefly pull the player toward a recent position within the marked area.',
      counterplay: 'Leave the zone before its rewind pulse completes.' },
    boss: boss({ id: 'b21', name: 'The Yesterday Engine', title: 'A Future That Refuses', color: '#ffd08a', color2: '#40215c', hp: 3.3, speed: 4.5, size: 6, attacks: ['charge', 'spiral', 'slam', 'pull', 'rewind'], shape: 'crown', arms: 12 }),
  },
  {
    id: 22, chapter: 2, name: 'Antipodal Crown', sub: 'The other side of every force',
    sky: ['#210716', '#520c3a'], accent: '#ff4f86', planet: '#a51d58', lock: 'S',
    hazard: { kind: 'polarity-fields', name: 'Polarity Reversal', intro: 'Opposing fields flip their polarity across the arena.',
      mechanic: 'Marked fields periodically reverse their pull and push behaviour.',
      counterplay: 'Watch the polarity indicator and avoid committing to a long movement line during a flip.' },
    boss: boss({ id: 'b22', name: 'Crimson Mirror-Weaver', title: 'The Counterpart Unmade', color: '#ff789d', color2: '#4b0828', hp: 3.5, speed: 4.7, size: 6, attacks: ['aimed', 'charge', 'rain', 'ring', 'pull', 'crossbeam'], shape: 'spider', arms: 8 }),
  },
  {
    id: 23, chapter: 2, name: 'Starfall Dominion', sub: 'The sky has run out of room',
    sky: ['#14091e', '#351b46'], accent: '#ffbd72', planet: '#8e4567', lock: 'M',
    hazard: { kind: 'starfall', name: 'Falling Constellations', intro: 'Fragments of a broken constellation streak overhead.',
      mechanic: 'Meteor fragments land in telegraphed patches and leave short-lived impact fields.',
      counterplay: 'Move out of the projected impact circles before the fragments arrive.' },
    boss: boss({ id: 'b23', name: 'The Constellation Butcher', title: 'Collector of Broken Names', color: '#ffc17b', color2: '#51233c', hp: 3.7, speed: 4.5, size: 6.4, attacks: ['rain', 'ring', 'slam', 'summon', 'meteor'], shape: 'maw', arms: 12 }),
  },
  {
    id: 24, chapter: 2, name: 'Beyond the Multiverse', sub: 'The edge is only another beginning',
    sky: ['#000000', '#19142b'], accent: '#d8c2ff', planet: '#65558e', lock: 'S',
    hazard: { kind: 'event-horizon-surges', name: 'Edge Collapse', intro: 'The horizon contracts as the final reality gives way.',
      mechanic: 'The arena boundary surges inward in timed pulses, temporarily reducing safe space.',
      counterplay: 'Read the horizon warning and reposition before each contraction.' },
    boss: boss({ id: 'b24', name: 'The Last Horizon', title: 'The Edge That Stares Back', color: '#e3d5ff', color2: '#211738', hp: 4, speed: 4.8, size: 6.8, attacks: ['ring', 'spiral', 'slam', 'charge', 'rain', 'pull', 'summon', 'stardrain'], shape: 'maw', arms: 14 }),
  },
];

export const LOST_TWIN_LORE = {
  title: 'The Shattered Constellation',
  premise: 'When the First Singularity broke, the Voidweaver’s primordial twin was scattered into living fragments across collapsing realities. The Voidweaver follows that signal, searching for its kin—and for an equal capable of breaching the Edge of Everything.',
  reflections: [
    'A familiar pulse. Faint, but unmistakable.',
    'Another fragment. The silence is beginning to answer.',
    'The signal is closer now. Something on the other side is listening.',
    'If my twin can survive the fracture, so can I.',
    'The edge is not a wall. It is a question.',
  ],
};

export const CHAPTER_TWO_ENDINGS = {
  everfrost: {
    id: 'everfrost',
    title: 'The Spider of Everfrost',
    unlock: 'Everfrost skin',
    description: 'Challenge the ancient ice-spider and claim its frost-trailing form.',
  },
  releaser: {
    id: 'releaser',
    title: 'The Releaser (1% Power)',
    unlock: 'The Banished',
    description: 'Face the Releaser and earn a weapon that can place a target in crystalline stasis.',
  },
} as const;

export const EVERFROST_SKIN = {
  id: 'everfrost',
  name: 'Everfrost',
  desc: 'A cosmic-ice spider whose chilled wake slows nearby enemies.',
  ring: '#b9f5ff',
  ring2: '#6c9dff',
  glow: '#9beaff',
} as const;

export const RELEASER: BossDef = {
  id: 'releaser',
  name: 'The Releaser (1% Power)',
  title: 'The Last Permission',
  color: '#e8f6ff',
  color2: '#172b54',
  hp: 5.5,
  speed: 5.2,
  size: 7.2,
  attacks: ['ring', 'spiral', 'charge', 'pull', 'rain', 'slam', 'rewind'],
  shape: 'eye',
  arms: 6,
};

export const SINGULARITY_ARACHNID: BossDef = {
  id: 'entity-001',
  name: 'Singularity Arachnid',
  title: 'Entity 001 · Origin Architect',
  color: '#b58cff',
  color2: '#25e6dc',
  hp: 6,
  speed: 5.4,
  size: 8,
  attacks: ['ring', 'spiral', 'slam', 'charge', 'rain', 'pull', 'summon', 'aimed', 'stardrain'],
  shape: 'spider',
  arms: 141,
};

export const isChapterTwoUnlocked = (chapterOneProgress: number, star: number) =>
  chapterOneProgress >= 12 && star === 1;
