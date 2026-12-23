export type Stance = 'S' | 'M';
export type AttackType =
  | 'crossbeam' | 'clockhands' | 'prismfan' | 'jetpair' | 'stringweb' | 'gravwells' | 'maelstrom' | 'meteors'
  | 'thornburst' | 'lavalanes' | 'bonespears' | 'silence' | 'icewalls' | 'tidalwave' | 'shockslam' | 'rewind'
  | 'mirrors' | 'sunforge' | 'satellites' | 'stardrain' | 'devour' | 'rift' | 'freezetime' | 'sealbreak';
export type Shape = 'orb' | 'spikes' | 'eye' | 'ring' | 'maw' | 'tendrils' | 'shards' | 'crown' | 'spider';
export type Entrance = 'rift' | 'beam' | 'slam' | 'unfurl';
export type DeathKind = 'fracture' | 'implode' | 'shatter';

export interface BossDef {
  id: string;
  name: string;
  title: string;
  color: string;
  color2: string;
  hp: number; // multiplier on base boss hp
  speed: number;
  size: number; // world radius (hit-box). Visual model spans ~2x this.
  attacks: AttackType[];
  shape: Shape; // only used for minion-style fallbacks
  arms: number;
  lock?: Stance; // used for 3-star restriction on tyrants
  entrance: Entrance;
  death: DeathKind;
  lore: string;
  key: string; // profile.stars key for Archive unlocks
  model?: string; // draw with another boss's model (Forge of Worlds custom bosses)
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
  chapter: 1 | 2 | 3;
  story?: string; // Chapter 3 cutscene narration
  mech: string;
  mechName: string;
  mechDesc: string;
  thought: string;
}

export const STAR_INFO = [
  { star: 1, label: 'Normal', mult: 1, speed: 1, reward: 1, desc: 'Standard enemies. Both stances free.' },
  { star: 2, label: 'Heightened', mult: 1.5, speed: 1.5, reward: 1.4, desc: '1.5x enemy stats & speed.' },
  { star: 3, label: 'Restriction', mult: 2.2, speed: 1.6, reward: 1.9, desc: '2.2x stats. You are locked into ONE stance per world / fight.' },
  { star: 4, label: 'Collapse Crown', mult: 3, speed: 1.7, reward: 2.5, desc: '3.0x stats. Spider Slash Maxilla (R) disabled. Win the Golden Collapse Crown.' },
];

export const ATTACK_INFO: Record<AttackType, { name: string; desc: string; dur: number }> = {
  crossbeam: { name: 'Cross-Beam Sweep', desc: 'Four telegraphed laser beams rotate from the boss like a ticking compass.', dur: 4.2 },
  clockhands: { name: 'Clock Hands', desc: 'Two huge beams sweep at different speeds — find the gap between the hours.', dur: 4.4 },
  prismfan: { name: 'Prism Fan', desc: 'A fan of coloured lances sweeps an arc across the arena.', dur: 3.8 },
  jetpair: { name: 'Polar Jets', desc: 'Two thick opposing jets rotate and pulse.', dur: 4.2 },
  stringweb: { name: 'String Web', desc: 'A web of thin, slow, razor beams that rotates around the boss.', dur: 4.6 },
  gravwells: { name: 'Gravity Wells', desc: 'Three wells open and expand, dragging you into their crushing cores.', dur: 3.8 },
  maelstrom: { name: 'Maelstrom', desc: 'A colossal vortex at the boss drags you inward — fight the current.', dur: 3.6 },
  meteors: { name: 'Meteor Barrage', desc: 'Telegraphed impact circles; meteors streak down from the sky in waves.', dur: 3.8 },
  thornburst: { name: 'Thorn Burst', desc: 'Thorns erupt in an expanding ring — slip through the gaps.', dur: 3.4 },
  lavalanes: { name: 'Lava Lanes', desc: 'Lanes of the floor ignite one after another across the arena.', dur: 3.8 },
  bonespears: { name: 'Bone Spears', desc: 'A chain of spears erupts along the ground toward you.', dur: 3.0 },
  silence: { name: 'Field of Silence', desc: 'Silence fields detonate beneath you — caught inside, your weapons go mute.', dur: 3.2 },
  icewalls: { name: 'Crystal Ice Walls', desc: 'Crystalline walls rise from the grid, blocking shots and cutting off escape.', dur: 3.6 },
  tidalwave: { name: 'Tidal Wall', desc: 'A towering wall sweeps across the arena with one safe gap.', dur: 4.2 },
  shockslam: { name: 'Grid Shockwaves', desc: 'Slams send rings across the spacetime grid — Phase-Dash through them.', dur: 3.6 },
  rewind: { name: 'Rewind Pulse', desc: 'A time pulse expands; if it touches you, you are yanked back two seconds.', dur: 3.2 },
  mirrors: { name: 'Mirror Clones', desc: 'Mirror clones orbit the boss, then dash along your position.', dur: 4.0 },
  sunforge: { name: 'Sun Forge', desc: 'Slow molten suns drift out and burst into rings of fragments.', dur: 3.8 },
  satellites: { name: 'Orbiting Blades', desc: 'Blades circle the boss, then are flung outward.', dur: 4.0 },
  stardrain: { name: 'Star-Drain Beam', desc: 'A tracking beam that drains Stardust and health — break line of sight.', dur: 3.6 },
  devour: { name: 'Devouring Cone', desc: 'A wide maw cone inhales, then chomps.', dur: 3.0 },
  rift: { name: 'Rift Tears', desc: 'Reality tears along telegraphed lines, then slashes open.', dur: 3.4 },
  freezetime: { name: 'FREEZE TIME', desc: 'Time halts. Singularities align. Time resumes — and they fire.', dur: 4.2 },
  sealbreak: { name: 'Seal Break', desc: 'Seals shatter, releasing growing fans of light. More seals break as it weakens.', dur: 4.4 },
};

const bd = (
  id: string, key: string, name: string, title: string, color: string, color2: string, hp: number, speed: number, size: number,
  attacks: AttackType[], entrance: Entrance, death: DeathKind, lore: string, lock?: Stance,
): BossDef => ({ id, key, name, title, color, color2, hp, speed, size, attacks, shape: 'orb', arms: 8, entrance, death, lore, lock });

type W = [string, string, string, string, string, string, Stance, string, string, string, string, string?];
const wd = (id: number, w: W, boss: BossDef): WorldDef => ({
  id, name: w[0], sub: w[1], sky: [w[2], w[3]], accent: w[4], planet: w[5], lock: w[6], chapter: id <= 12 ? 1 : id <= 24 ? 2 : 3,
  mech: w[7], mechName: w[8], mechDesc: w[9], thought: w[10], story: w[11], boss,
});

export const WORLDS: WorldDef[] = [
  wd(1, ['Nebula Nursery', 'Where baby stars scream', '#0b0220', '#2a0a4a', '#ff5fd2', '#7a2cff', 'M', 'nebula', 'Igniting Plasma Clouds', 'Plasma clouds drift and charge. Fire a shot through one — or wait — and it ignites, burning everything inside.', 'A newborn star hums a note I almost remember. Is that you, little twin?'],
    bd('b1', 'w1', 'Protostar Maw', 'The Unborn Sun', '#ff7ad9', '#6a0f5a', 1, 3, 5.2, ['devour', 'gravwells', 'meteors'], 'rift', 'implode', 'A star that was never allowed to finish being born. It eats everything that reminds it of light.')),
  wd(2, ['Asteroid Graveyard', 'Rock remembers', '#08090f', '#1d2433', '#9fb4d9', '#59627a', 'S', 'hulls', 'Drifting Hulls', 'Wrecked hulls drift across the field. Singularity drags them to you — smash them into enemies, or tether and orbit them.', 'The wrecks are cold, but the dust still carries her scent.'],
    bd('b2', 'w2', 'Rockjaw Colossus', 'Warden of Wrecks', '#b8c6e6', '#2a3350', 1.1, 3.4, 5.4, ['satellites', 'shockslam', 'meteors'], 'slam', 'fracture', 'Built from every ship that ever tried to cross. It remembers each captain by taste.')),
  wd(3, ['Pulsar Reef', 'The lighthouse that bites', '#001a2b', '#003b5c', '#37e6ff', '#0b7fa8', 'M', 'pulsar', 'Sweeping Lighthouse Beams', 'Pulsar lighthouses sweep the reef with lethal beams. Time your crossings — beams also burn enemies.', 'A lighthouse that points at nothing. She would have laughed at that.'],
    bd('b3', 'w3', 'Pulsar Leviathan', 'Beacon of Teeth', '#52f0ff', '#05364a', 1.15, 3, 5.6, ['jetpair', 'shockslam', 'prismfan'], 'beam', 'shatter', 'A drowned whale of bone whose spine is a lantern. Ships follow its light. Ships do not leave.')),
  wd(4, ['Prism Quasar', 'Light with a grudge', '#10042a', '#3a0f5a', '#ffd23f', '#d98b00', 'S', 'prism', 'Laser-Refracting Crystals', 'Crystals refract every shot into a triple fan — and fire their own telegraphed laser lines.', 'Every colour is a piece of her. I can almost sort them.'],
    bd('b4', 'w4', 'Prism Warden', 'Seven-Colour Judge', '#ffe27a', '#5a3a00', 1.2, 3.2, 5.4, ['prismfan', 'mirrors', 'crossbeam'], 'beam', 'shatter', 'It weighs every sin in seven colours and sentences in all of them at once.')),
  wd(5, ['Dead Sun Foundry', 'Forge of final embers', '#1a0500', '#4a1200', '#ff7a1a', '#a82a00', 'M', 'foundry', 'Erupting Lava Vents', 'Vents glow, then erupt in fountains. Eruptions scorch enemies and you alike.', 'Dead suns forge nothing but regret. Her signal is cooler here, but closer.'],
    bd('b5', 'w5', 'Ember Regent', 'Last Flame Standing', '#ff9a3c', '#5a1400', 1.3, 3.6, 5.8, ['lavalanes', 'sunforge', 'meteors'], 'slam', 'fracture', 'The last flame of a dead sun, crowned by its own embers, who insists the sun is not dead.')),
  wd(6, ['Lensing Labyrinth', 'Space bends, so do you', '#02080f', '#0a1f3a', '#6aa6ff', '#2e56a8', 'S', 'lens', 'Gravity-Bending Lenses', 'Gravity lenses bend every projectile — yours and theirs — around their rims. Curve shots around cover.', 'Space bends around me. Somewhere past the bend, she bends back.'],
    bd('b6', 'w6', 'The Lensing Eye', 'It Sees Every Path', '#8fbaff', '#0a2252', 1.35, 2.8, 5.6, ['gravwells', 'stardrain', 'rift'], 'rift', 'implode', 'An eye that has already watched this fight end a thousand times, and is bored of your version.')),
  wd(7, ['Cryo Comet Belt', 'Absolute-zero lullabies', '#041622', '#0d3b52', '#bff4ff', '#6fb8cc', 'M', 'cryo', 'Frost Trails', 'Comets streak across the belt leaving frost strips that slow anything inside.', 'Frost on my legs. Even the cold sings her name.'],
    bd('b7', 'w7', 'Frostfang Comet', 'Tail of Ten Winters', '#d6fbff', '#0b4058', 1.45, 4.2, 5.4, ['icewalls', 'meteors', 'shockslam'], 'slam', 'shatter', 'A comet with teeth. Every winter that ever fell on a world came from its tail.')),
  wd(8, ['Neutron Ocean', 'A sea a teaspoon weighs a mountain', '#020b1c', '#06335a', '#2f8bff', '#1457b8', 'S', 'tide', 'Gravity Tides', 'Colossal tides shove everything in one direction, then the other. Ride them — or be pinned to the rim.', 'A sea that weighs more than suns. Even here, I feel her tug.'],
    bd('b8', 'w8', 'Tidal Neutron', 'Drowner of Light', '#5aa4ff', '#06224a', 1.55, 3.4, 6, ['tidalwave', 'maelstrom', 'gravwells'], 'unfurl', 'implode', 'A drowned star so dense that light sinks in it and gets confused about which way is up.')),
  wd(9, ['Dark Matter Garden', 'Invisible roses, visible thorns', '#0b1405', '#1a3a0f', '#8dff5a', '#3b8a1e', 'M', 'thorns', 'Hidden Void-Thorns', 'Invisible void-thorns hide in the grass. Singularity and proximity reveal them. Enemies walk into them too.', 'Roses I cannot see. But I can smell what she planted.'],
    bd('b9', 'w9', 'Thorn Empress', 'Gardener of Nothing', '#a6ff7a', '#143a08', 1.65, 3.4, 5.8, ['thornburst', 'bonespears', 'stringweb'], 'unfurl', 'fracture', 'She tends a garden of things that are not there, and punishes those who step on them.')),
  wd(10, ['Time-Split Rift', 'Yesterday is hunting you', '#140a1f', '#2e1750', '#ffb347', '#8a4fd6', 'S', 'rewind', 'Rewind Zones', 'Rewind zones pulse every few seconds, yanking anything inside back two seconds in time.', 'Yesterday I was closer. Time can be asked to give that back.'],
    bd('b10', 'w10', 'Chrono Reaper', 'Harvester of Hours', '#ffc46b', '#3a1c5e', 1.8, 4, 6, ['clockhands', 'rewind', 'rift'], 'rift', 'fracture', 'A reaper whose scythe cuts hours, not lives. It has been collecting yours since the moment you were born.')),
  wd(11, ['Antimatter Wastes', 'Everything here is the opposite of you', '#1a0010', '#3d0030', '#ff2e63', '#b0123f', 'M', 'polarity', 'Polarity-Flip Fields', 'Polarity fields flip projectile direction. Inside one, your Singularity repels and enemy shots return to sender.', 'Everything here is my opposite. Perhaps that is what she was to me.'],
    bd('b11', 'w11', 'Anti-Spider Prime', 'Your Reflection, Reversed', '#ff5c86', '#4a0020', 2, 4.4, 6, ['mirrors', 'crossbeam', 'gravwells'], 'rift', 'shatter', 'Not your twin — your negative. It wants to be the spider the universe had room for.')),
  wd(12, ['Edge of Everything', 'The final horizon', '#000000', '#16161f', '#ffffff', '#666677', 'S', 'edge', 'Crumbling Edge', 'The rim of reality crumbles inward in pulses. Standing in the nothing burns.', 'The edge. I need an equal to breach it. I need you. Where are you?'],
    bd('b12', 'w12', 'The Last Star-Eater', 'Hunger Beyond Hunger', '#ffffff', '#22222e', 2.3, 3.8, 6.4, ['stardrain', 'maelstrom', 'devour'], 'beam', 'implode', 'The thing that waits at the end of everything, because that is where the food runs out.')),
  // ---------------- Chapter 2 : Beyond the Multiverse
  wd(13, ['Shatterglass Reach', 'A sea of broken skies', '#050b1a', '#1a2c52', '#9fe8ff', '#4a7fb8', 'M', 'windmill', 'Rotating Glass Blades', 'Giant glass blades spin around fixed hubs. They cut everything — and can be tethered for slingshots.', 'Beyond the multiverse, the sky is only glass. Her light shines through every crack.'],
    bd('b13', 'w13', 'Shardwing Archangel', 'Seraph of Broken Skies', '#bff4ff', '#1a4a6a', 2.4, 3.8, 6.2, ['rift', 'prismfan', 'meteors'], 'unfurl', 'shatter', 'An angel carved from a mirror that fell upward. Every feather is a witness to a different ending.')),
  wd(14, ['Magnetar Cathedral', 'Prayers pull both ways', '#12041a', '#38105a', '#e06bff', '#8a2ab8', 'S', 'magnet', 'Reversing Magnetic Poles', 'Two magnetic poles alternately attract and repel every body and projectile. Anchor yourself to ride the flux.', 'Two poles, pulling and pushing. A signal, flickering between two voices.'],
    bd('b14', 'w14', 'Magnetar Hierophant', 'Priest of the Dipole', '#f09bff', '#3a0a5a', 2.5, 3.6, 6.4, ['jetpair', 'maelstrom', 'satellites'], 'beam', 'implode', 'A neutron star that learned to pray. Its sermons are field lines and its congregation is iron.')),
  wd(15, ['Wormhole Bazaar', 'Everything has a price', '#1a1204', '#4a3208', '#ffd27a', '#b87a1a', 'M', 'portal', 'Paired Wormhole Portals', 'Portals teleport you, enemies and shots to their twin. Ambush through them.', 'The merchants sell lost things. I asked the price of a twin. They laughed.'],
    bd('b15', 'w15', 'The Wormhole Broker', 'Dealer in Distances', '#ffd27a', '#4a2a00', 2.6, 3.8, 6.2, ['rift', 'mirrors', 'gravwells'], 'rift', 'implode', 'It sells shortcuts. The fine print says all roads lead back to its table.')),
  wd(16, ['Supernova Orchard', 'Harvest of stars', '#1a0a02', '#4a1a08', '#ff9a5f', '#c0501a', 'S', 'fruit', 'Ripening Star-Fruit', 'Star-fruit ripens, glows, then bursts. Burst chains hurt enemies — and you, if you linger.', 'Stars ripen like fruit here. She was always the sweetest one.'],
    bd('b16', 'w16', 'Nova Orchardist', 'Tender of Dying Stars', '#ffb47a', '#4a1a00', 2.6, 3.4, 6.6, ['sunforge', 'thornburst', 'meteors'], 'unfurl', 'fracture', 'It plants dying stars like seeds and waters them with whatever is nearby.')),
  wd(17, ['Event Horizon Casino', 'The house always collapses', '#14041a', '#3a0a3a', '#ff4fc8', '#a01a7a', 'M', 'roulette', 'Roulette Zones', 'Spinning roulette zones apply a random effect: haste, heal, damage-up — or a curse.', 'All in. I bet everything that she is waiting at the end.'],
    bd('b17', 'w17', 'The Croupier of Collapse', 'Dealer of Last Hands', '#ff6ad5', '#3a0a30', 2.7, 4, 6.2, ['silence', 'mirrors', 'sunforge'], 'slam', 'shatter', 'It deals one hand per universe. You are the card it has been saving.')),
  wd(18, ['Eclipse Citadel', 'Light has a curfew', '#030308', '#140a28', '#c0a0ff', '#4a2a8a', 'S', 'eclipse', 'Solar Flares & Shadow Pillars', 'Periodic solar flares scorch the arena. Pillars cast shadows: hide behind them.', 'Shade is the only mercy here. Hide, hunt, listen for her.'],
    bd('b18', 'w18', 'Eclipse Sovereign', 'The Moon That Ate The Sun', '#e8d8ff', '#1a0a3a', 2.8, 3.6, 6.8, ['stardrain', 'crossbeam', 'shockslam'], 'beam', 'implode', 'It stands exactly between every sun and every world, and is very proud of its timing.')),
  wd(19, ['Zero-Point Glacier', 'Friction is a memory', '#04121c', '#0a3a52', '#9fffee', '#2a8a9a', 'M', 'iceslick', 'Black Ice Slicks', 'Black ice patches remove all friction. Momentum is everything — slide, orbit, and strike.', 'Nothing to hold, nothing to stop me. I slide toward her signal.'],
    bd('b19', 'w19', 'The Glacial Behemoth', 'Mountain That Remembers Snow', '#c8fff6', '#0a3a4a', 2.9, 3, 7, ['icewalls', 'shockslam', 'tidalwave'], 'slam', 'fracture', 'A glacier that decided to walk. Nothing has convinced it to stop.')),
  wd(20, ['Cosmic String Loom', 'Threads of the first dawn', '#0a0414', '#241048', '#ff9aff', '#8a3ab8', 'S', 'strings', 'Sliding Cosmic Strings', 'Cosmic strings slide across the arena in parallel sheets. Pass through the gaps.', 'Strings across the sky. My own web was borrowed from this loom.'],
    bd('b20', 'w20', 'The Cosmic Loom-Lord', 'Weaver Before Weavers', '#ffb0ff', '#2a0a4a', 3, 3.6, 6.8, ['stringweb', 'rift', 'bonespears'], 'unfurl', 'fracture', 'The first weaver. The Voidweaver learned silk from watching its hands, and has not forgiven it.')),
  wd(21, ['Quasar Jetway', 'Highway of light', '#02041a', '#0a1a5a', '#6aa6ff', '#2a56e8', 'M', 'jets', 'Alternating Quasar Jets', 'Two polar jets fire in alternating telegraphed lines across the arena.', 'Jets of light shoot across the void like roads. She went down one of them.'],
    bd('b21', 'w21', 'Quasar Emperor', 'Throne of Pure Radiance', '#9fc8ff', '#0a1a6a', 3.1, 3.8, 7, ['jetpair', 'prismfan', 'stardrain'], 'beam', 'implode', 'A galaxy-core crowned in light, who rules from the middle of everything and cannot be looked at.')),
  wd(22, ['Heat Death Garden', 'The last bloom', '#100a06', '#2a1c10', '#ffd9a0', '#8a6a3a', 'S', 'decay', 'Decaying Sectors', 'Sectors of the floor decay into void, one after another. Pick your footing.', 'Entropy blooms. I cannot let her fragments decay before I find them.'],
    bd('b22', 'w22', 'The Entropy Revenant', 'Skeleton of the Last Second', '#ffe8c0', '#2a1c0a', 3.2, 3.6, 6.8, ['bonespears', 'rewind', 'silence'], 'rift', 'shatter', 'What is left when everything else has finished. It remains, politely, to see you out.')),
  wd(23, ['Chrono Lattice', 'The slow lane', '#06101a', '#103a5a', '#7affe0', '#1a8a7a', 'M', 'dilation', 'Time-Dilation Bubbles', 'Bubbles slow everything inside — you, enemies, and shots. Trade speed for precision.', 'Time grows thick. Every second near her is worth a century.'],
    bd('b23', 'w23', 'Clockwork Titan Aeon', 'Mainspring of the Multiverse', '#7affe0', '#0a3a3a', 3.3, 3.4, 7.2, ['clockhands', 'rewind', 'shockslam'], 'slam', 'fracture', 'The mainspring of everything, wound by no one. It would very much like you to stop interrupting.')),
  wd(24, ['Cradle of the Constellation', 'Where the pieces wait', '#02020a', '#1a0a3a', '#ffffff', '#b36bff', 'S', 'constellation', 'Rotating Constellation Lasers', 'Star nodes are linked by rotating laser lines that sweep the entire cradle.', 'The shards are all here. I can hear her. One last breath to hold.'],
    bd('b24', 'w24', 'Constellation Colossus', 'Guardian of the Broken Sky', '#ffffff', '#2a1a5a', 3.4, 3.8, 7.4, ['stringweb', 'gravwells', 'stardrain', 'crossbeam'], 'unfurl', 'shatter', 'It is the shape her shattering left behind: a giant made of her missing light.')),
  // ---------------- Chapter 3 : The Origin Rift (Worlds 25-30) — mechanics are fused pairs of earlier hazards
  wd(25, ['Fractured Gate', 'The first wound in the sky', '#12020a', '#3a0a2a', '#ff5a7a', '#a01a4a', 'M', 'portal+jets', 'Rift Gates & Quasar Jets', 'Paired wormhole gates teleport everything — while alternating quasar jets cut lanes across the arena. Ambush through the gates, never stand in a lane.', 'The sky is torn here, edges still hot. Her first fragment glows beyond the gate.',
    'The Disruption struck here first. A wound the size of a galaxy still bleeds light, and in the wound — a single warm thread of her. Fragment I of VI.'],
    bd('b25', 'w25', 'Riftwarden Anathema', 'Keeper of the First Wound', '#ff6a8a', '#3a0014', 3.5, 4, 7.4, ['rift', 'jetpair', 'shockslam', 'crossbeam'], 'rift', 'fracture', 'It was a gatekeeper once. Now it only guards the scar, and it will not let anything heal.')),
  wd(26, ['Wake of the Disruption', 'The shockwave never stopped', '#02121a', '#0a3a4a', '#4affd8', '#1a8a7a', 'S', 'pulsar+decay', 'Pulsar Wake & Decaying Sectors', 'Pulsar beams sweep a floor that rots into void sector by sector. Time your crossings and keep moving to solid ground.', 'The wave that scattered her is still travelling. I can surf it to the next shard.',
    'Here the shockwave is frozen mid-crest: a tsunami of broken time. Fragment II of VI hums at its heart, singing a lullaby I almost remember.'],
    bd('b26', 'w26', 'The Echo Behemoth', 'Wavefront That Never Fades', '#5affe0', '#023a3a', 3.6, 4.2, 7.6, ['tidalwave', 'shockslam', 'maelstrom', 'prismfan'], 'slam', 'implode', 'It is the Disruption\u2019s echo given a body: a wall of sound that learned hunger.')),
  wd(27, ['Architect\u2019s Scaffold', 'Someone built this wound', '#0a0a14', '#1a1a38', '#ffd86a', '#8a7a3a', 'M', 'strings+windmill', 'Cosmic Strings & Glass Blades', 'Sliding strings and spinning glass blades share one lattice. Slip the gaps — or tether a hub and slingshot through.', 'Scaffolding. Straight lines. Nothing in nature does this. Something built the wound.',
    'Gold beams and measured angles frame the rift: a construction site for a catastrophe. Fragment III of VI is pinned to the blueprint like a butterfly.'],
    bd('b27', 'w27', 'Surveyor of Ruin', 'Measures Worlds Before It Cuts Them', '#ffe08a', '#2a2208', 3.7, 3.8, 7.6, ['stringweb', 'crossbeam', 'mirrors', 'bonespears'], 'beam', 'shatter', 'It carries a ruler the length of a universe. The Voidweaver is, apparently, within tolerance.')),
  wd(28, ['Eventide Abyss', 'Even the dark flinches', '#000008', '#10042a', '#9a7aff', '#4a2aaa', 'S', 'eclipse+rewind', 'Eclipse Flares & Rewind Zones', 'Solar flares scorch the abyss while rewind zones yank you back two seconds. Hide behind pillars; never fight inside a pulse.', 'The dark has a bottom, and it is afraid of what is down there with her.',
    'Light has a curfew here, and time has a rewind button nobody asked for. Fragment IV of VI drifts in the black like a lantern someone dropped.'],
    bd('b28', 'w28', 'Nyx-Reliquary', 'Hollow Saint of Eventide', '#b8a0ff', '#12062e', 3.8, 4, 7.8, ['silence', 'stardrain', 'devour', 'rewind'], 'unfurl', 'implode', 'A cathedral-sized shroud that holds a stolen piece of light, and prays to it, and eats it a little every night.')),
  wd(29, ['Hollow Constellation', 'Her light, dimmed to a whisper', '#08020f', '#2a0a3a', '#ff9ad5', '#aa3a8a', 'M', 'constellation+magnet', 'Star-Lasers & Magnetic Flux', 'Rotating constellation lasers sweep through reversing magnetic poles. Anchor to a pylon and ride the flux.', 'Almost all of her. I can feel her heartbeat in the lasers. One shard remains.',
    'Five fragments burn in my web, and a sixth star hangs ahead — but it is wearing her shape wrong. Fragment V of VI lies beneath a decoy.'],
    bd('b29', 'w29', 'The Hollow Twin', 'Echo Wearing Her Silhouette', '#ff9ad5', '#3a0a28', 3.9, 4.4, 8, ['stringweb', 'freezetime', 'sealbreak', 'satellites'], 'rift', 'fracture', 'The Disruption\u2019s forgery. It learned her shape from the shards and has been wearing it badly ever since.')),
  wd(30, ['The Origin Rift', 'Where she waits', '#05000f', '#3a1050', '#ffffff', '#ff9ad5', 'S', 'edge+constellation', 'Collapsing Edge & Star-Lasers', 'The rim of reality crumbles inward while constellation lasers sweep the cradle. The final arena of the saga — there is no safe ground.', 'The last shard. The wound at the heart of it all. I am coming, love.',
    'The Origin Rift: the exact point where the Disruption began. Everything I have gathered pulls toward it. Fragment VI of VI — and beyond it, her.'],
    bd('b30', 'w30', 'Rift Sovereign Omega-Null', 'The Wound Itself', '#ffffff', '#3a0a4a', 4.2, 4.4, 8.2, ['rift', 'sealbreak', 'freezetime', 'stardrain', 'crossbeam'], 'beam', 'implode', 'Not a creature. The place where the cosmos was cut, grown a body out of spite. Behind it, something still sings.')),
];

export const GREY_SPIDER: BossDef = bd('grey', 'grey', 'The Grey Hole Spider', 'Neither Light Nor Dark', '#c7c9d1', '#33343b', 2.4, 4.6, 7.4,
  ['maelstrom', 'rewind', 'prismfan'], 'rift', 'implode', 'Half black hole, half white hole, entirely uninterested in picking a side.');

export const FROST_SPIDER: BossDef = bd('frost', 'frost', 'Spider of Everfrost', 'Queen of Absolute Zero', '#aef0ff', '#0a2a4a', 3.6, 4.2, 7.6,
  ['icewalls', 'meteors', 'stringweb'], 'unfurl', 'shatter', 'A spider that wove the first winter. Her web is glass; her silence is the sound of stopped time.');

export const RELEASER: BossDef = bd('release', 'release', 'The Releaser (1% Power)', 'Seal-Bearer of the Edge', '#fff4c8', '#3a2a00', 5, 4, 8.4,
  ['sealbreak', 'shockslam', 'rift', 'crossbeam'], 'beam', 'fracture', 'This is only one percent of it. Ninety-nine seals still hold. The Voidweaver feels the edge listening.');

export const TYRANTS: BossDef[] = [
  bd('t1', 't1', 'Zhar-Kul', 'Tyrant of Hunger', '#ff4d4d', '#3a0000', 2.6, 4, 7.4, ['devour', 'shockslam', 'maelstrom'], 'slam', 'implode', 'A stomach that grew a mind to find more things to put in it.', 'S'),
  bd('t2', 't2', 'Ophelia Nox', 'Tyrant of Silence', '#b58cff', '#1a0a3a', 2.7, 4.2, 7, ['silence', 'stardrain', 'gravwells'], 'rift', 'fracture', 'She hushed her own world so completely it forgot to exist.', 'M'),
  bd('t3', 't3', 'Kraxis Prime', 'Tyrant of Iron Suns', '#ffb02e', '#3a2000', 2.8, 3.6, 7.6, ['sunforge', 'lavalanes', 'crossbeam'], 'slam', 'fracture', 'A foundry that lit itself and cannot be turned off.', 'S'),
  bd('t4', 't4', 'The Pale Regent', 'Tyrant of Bones', '#f2efe2', '#2a2a26', 2.9, 4.4, 7.2, ['bonespears', 'satellites', 'shockslam'], 'unfurl', 'shatter', 'A king who outlived his kingdom, his flesh, and his welcome.', 'M'),
  bd('t5', 't5', 'Malgorath', 'Tyrant of Unravelling', '#3dffb0', '#032a1c', 3, 4.6, 7.4, ['stringweb', 'maelstrom', 'thornburst'], 'unfurl', 'implode', 'Pull one thread of Malgorath and a universe comes apart. Several already have.', 'S'),
  bd('t6', 't6', 'Sythe-Ixion', 'Tyrant of Strings', '#ff6ad5', '#3a0030', 3.1, 4.8, 7, ['stringweb', 'mirrors', 'prismfan'], 'unfurl', 'fracture', 'He believes everything is a puppet. Including you. Especially you.', 'M'),
  bd('t7', 't7', 'Umbra Vast', 'Tyrant of Tides', '#4aa8ff', '#001a3a', 3.2, 4, 8, ['tidalwave', 'gravwells', 'meteors'], 'slam', 'implode', 'A wave that has been breaking for a billion years and is not finished.', 'S'),
  bd('t8', 't8', 'Helix Omega', 'Tyrant of Clocks', '#ffe14a', '#3a3000', 3.4, 5, 7.4, ['clockhands', 'rewind', 'satellites'], 'rift', 'shatter', 'A double-helix of clocks — every one set to a different last second.', 'M'),
  bd('t9', 't9', 'NIHIL', 'The Ninth Tyrant', '#ffffff', '#000000', 4, 5, 8.2, ['rift', 'stardrain', 'silence', 'crossbeam'], 'rift', 'implode', 'A spider-shaped absence. It is not a thing; it is where a thing was.', 'S'),
];

export const ENTITY: BossDef = bd('t10', 't10', 'Singularity Arachnid', 'ENTITY 001', '#b36bff', '#08c8ff', 5, 5, 8.6,
  ['freezetime', 'satellites', 'jetpair', 'gravwells'], 'unfurl', 'implode', 'One hundred and forty-one singularities in the shape of the first spider. It was here before the First Singularity broke. Perhaps it caused it.', 'S');

/** Everything the Astral Archive can list, in display order. */
export const ARCHIVE: { group: string; def: BossDef; world?: number }[] = [
  ...WORLDS.slice(0, 24).map((w, i) => ({ group: w.chapter === 1 ? 'Chapter 1 · Worlds' : 'Chapter 2 · Beyond the Multiverse', def: w.boss, world: i })),
  ...TYRANTS.map((d) => ({ group: 'Menu Tyrants', def: d })),
  { group: 'Menu Tyrants', def: ENTITY },
  { group: 'Endings', def: GREY_SPIDER },
  { group: 'Endings', def: FROST_SPIDER },
  { group: 'Endings', def: RELEASER },
  ...WORLDS.slice(24).map((w, i) => ({ group: 'Chapter 3 · The Origin Rift', def: w.boss, world: 24 + i })),
];

export const ALL_DEFS: BossDef[] = ARCHIVE.map((a) => a.def);

// -------------------------------------------------------------------- lore
export const PROLOGUE = [
  'Once, in the quiet before the stars had names, two cosmic spiders orbited one another in love and harmony.',
  'Two black holes. One thread. Their silk wove the first constellations, and every world in the sky hummed in tune with their dance.',
  'Then the sky screamed. A violent cosmic Disruption tore across the heavens, and the harmony broke.',
  'It struck her. Her radiant essence burst into a thousand fragments and was scattered across the planets of the multiverse.',
  'You are the Voidweaver, the one who was left behind. You carry her last thread, and it is pulling you from world to world.',
  'Reclaim every fragment. Follow her signal across the dying realms, through the Edge, and beyond it.',
  'Weave on, Voidweaver. She is out there, and she is calling.',
];

export const CH3_INTRO = [
  'Chapter 3 — The Origin Rift',
  'Beyond the Cradle, the Disruption left a wound in the sky. Six rift worlds ring it, each holding the last of her essence.',
  'The air itself has teeth. Whatever tore her apart is not finished.',
];

export const ORIGIN_FINALE = [
  'The Rift Sovereign unravels, and the last fragment of her essence rises out of it, warm and bright.',
  'The scattered light finds the Voidweaver\u2019s web. Thread by thread, shard by shard, the radiant constellation re-forms.',
  'She is whole. Two black holes, one thread, orbiting once more in love and harmony.',
  'BINARY SINGULARITY UNLOCKED — two orbiting spider cores, fighting in perfect sync.',
  'Then a signal rolls in from past the Origin Rift: ancient, patient, geometric. THE ARCHITECTS OF THE DISRUPTION.',
  'The sky tears open onto a new frontier. This was never an accident. The saga continues\u2026',
];

export const ENDING_LINES = {
  frost: 'Everfrost falls silent. In her stilled web you see a reflection — not your twin, but a path toward her.',
  release: 'The Releaser dims to a whisper: "One percent was a kindness." Beyond it, the Edge of Everything hums your name.',
};

// -------------------------------------------------------------------- shops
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
  { id: 'silk', name: 'Cosmic Silk', icon: '🕸', desc: 'Web-Tether (F / Right-Click): longer reach and faster recharge per level.', max: 5, base: 100 },
];

export const SHOP_PLUS: ShopItem[] = [
  { id: 'ascend', name: 'Void Ascendant', icon: '⛧', desc: '+45 max health per level. Built for Chapter 2 hazards.', max: 5, base: 4000 },
  { id: 'overclock', name: 'Singularity Overclock', icon: '◍', desc: 'Singularity crush damage +30% per level.', max: 5, base: 5000 },
  { id: 'hypernova', name: 'Hypernova Barrels', icon: '✺', desc: 'Multiplicity damage +25% per level and projectiles pierce lightly.', max: 5, base: 5000 },
  { id: 'starsilk', name: 'Starsilk Tether', icon: '🧵', desc: 'Web-Tether cooldown −15% per level and slingshot speed +10%.', max: 4, base: 3500 },
  { id: 'phase', name: 'Phase Mastery', icon: '⟿', desc: 'Void Step: longer invulnerability, cooldown −10% per level, +20% Style from Phase-Dashes.', max: 4, base: 4500 },
  { id: 'crownres', name: 'Crown Resonance', icon: '👑', desc: '+10% Stardust and +15% damage on 3★ / 4★ runs per level.', max: 5, base: 6000 },
  { id: 'cradle', name: 'Cradle Plating', icon: '⛨', desc: '−10% damage taken inside Chapter 2 worlds and the Boss Rush per level.', max: 4, base: 5000 },
  { id: 'lastlight', name: 'Last Light', icon: '☀', desc: 'Once per run: fall to 0 HP and revive with 50% health and a shockwave.', max: 1, base: 12000 },
];

export const shopCost = (item: ShopItem, lvl: number) => Math.round(item.base * Math.pow(item.base >= 3000 ? 1.45 : 1.6, lvl));
export const ALL_SHOP = [...SHOP, ...SHOP_PLUS];
export const PLUS_UNLOCK_DUST = 15000;

// -------------------------------------------------------------------- skins & forge
export const SKINS: Record<string, { name: string; desc: string; ring: string; ring2: string; glow: string }> = {
  void: { name: 'Voidweaver', desc: 'The original spider of black holes.', ring: '#b36bff', ring2: '#ff9a3c', glow: '#8a4bff' },
  grey: { name: 'Grey Hole', desc: 'Passive stardust-magnet aura and 20% faster cooldowns.', ring: '#d4d6dd', ring2: '#8e919c', glow: '#aab0c0' },
  everfrost: { name: 'Everfrost', desc: 'A chilling frost trail that slows nearby enemies.', ring: '#b8f4ff', ring2: '#5aa8ff', glow: '#7fe0ff' },
};

export interface ForgeOpt { id: string; name: string; color: string; cost: number }
const pal = (slot: string, list: [string, string, number][]): ForgeOpt[] => list.map(([n, c, cost]) => ({ id: `${slot}:${n.toLowerCase().replace(/\s/g, '')}`, name: n, color: c, cost }));
export const FORGE: Record<'core' | 'node' | 'trail', { label: string; desc: string; opts: ForgeOpt[] }> = {
  core: { label: 'Accretion Disk Core Color', desc: 'The glowing ring around your black-hole body.', opts: pal('core', [
    ['Solar Gold', '#ffd23f', 300], ['Magma Red', '#ff3d4d', 300], ['Plasma Teal', '#2effd0', 450], ['Rose Quasar', '#ff6ad5', 450], ['Ion Blue', '#4a8cff', 450], ['Emerald Flare', '#5aff7a', 600], ['Pure White', '#ffffff', 800], ['Abyss Black-Violet', '#6a2cff', 800],
  ]) },
  node: { label: 'Leg Node Neon', desc: 'The neon joints and leg highlights.', opts: pal('node', [
    ['Hot Pink', '#ff3dc8', 250], ['Acid Lime', '#b8ff2e', 250], ['Cyan Pulse', '#2ef0ff', 350], ['Amber Spark', '#ffb02e', 350], ['Ultraviolet', '#9a4cff', 450], ['Crimson', '#ff2e4a', 450], ['Ghost White', '#f0f0ff', 600],
  ]) },
  trail: { label: 'Dash Trail', desc: 'The afterimage left by Void Step and slingshots.', opts: pal('trail', [
    ['Comet Blue', '#5ab4ff', 300], ['Ember Orange', '#ff8a2e', 300], ['Starlime', '#a8ff5a', 450], ['Nebula Pink', '#ff5fd2', 450], ['Gold Dust', '#ffe27a', 600], ['Mono White', '#ffffff', 600], ['Prismatic', 'rainbow', 1500],
  ]) },
};
export const FORGE_ALL: ForgeOpt[] = [...FORGE.core.opts, ...FORGE.node.opts, ...FORGE.trail.opts];

export const STYLE_RANKS = ['D', 'C', 'B', 'A', 'S', 'VOID-GOD'] as const;
export const STYLE_THRESH = [0, 25, 55, 95, 140, 190];
export const STYLE_BONUS = [0, 0.07, 0.15, 0.25, 0.35, 0.5];
