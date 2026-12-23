import { SKINS } from './data';

/** Rotating Cosmic Cosmetic Shop — six glory rarities, weighted odds, scaled Stardust prices. */
export const SLOT_MS = 30 * 60 * 1000;
export const REROLL_BASE = 400;

export interface GloryBuff { spd: number; dmg: number; cd: number; dust: number; hp: number }
export interface GloryTier {
  tier: number; label: string; rarity: string; price: number; odds: number; color: string;
  buff: GloryBuff; perk: string; fx: string; names: string[]; hues: number[];
}

export const GLORY_TIERS: GloryTier[] = [
  { tier: 0, label: 'glory-', rarity: 'Common', price: 500, odds: 42, color: '#aeb6c8', buff: { spd: 0.03, dmg: 0, cd: 0, dust: 0.04, hp: 0 }, perk: '+3% speed · +4% Stardust', fx: 'Faint dust-mote trail',
    names: ['Dust Mote', 'Pale Ember', 'Faint Gleam', 'Tin Halo', 'Grey Spark', 'Ash Bloom'], hues: [210, 30, 55, 190, 260, 15] },
  { tier: 1, label: 'glory', rarity: 'Uncommon', price: 1500, odds: 26, color: '#5aff9a', buff: { spd: 0.05, dmg: 0.06, cd: 0, dust: 0.05, hp: 0 }, perk: '+6% damage · +5% speed · +5% Stardust', fx: 'Soft ribbon trail & ground ring',
    names: ['Cobalt Thread', 'Verdant Drift', 'Amber Wisp', 'Rose Filament', 'Teal Ripple', 'Violet Strand'], hues: [220, 130, 40, 335, 175, 275] },
  { tier: 2, label: 'glory+', rarity: 'Rare', price: 4000, odds: 16, color: '#4aa8ff', buff: { spd: 0.05, dmg: 0.1, cd: 0.07, dust: 0.07, hp: 0 }, perk: '+10% stance damage · −7% cooldowns · +7% Stardust', fx: 'Bright comet trail & orbit ring',
    names: ['Solar Flare', 'Frostbite Arc', 'Neon Warden', 'Crimson Orbit', 'Jade Pulsar', 'Indigo Tide'], hues: [45, 195, 305, 355, 150, 240] },
  { tier: 3, label: 'glory++', rarity: 'Epic', price: 10000, odds: 9, color: '#c46bff', buff: { spd: 0.07, dmg: 0.16, cd: 0.1, dust: 0.1, hp: 0.05 }, perk: '+16% damage · −10% cooldowns · +7% speed · +10% Stardust', fx: 'Glowing legs, burning core & dense trail',
    names: ['Phoenix Core', 'Abyss Prism', 'Stormcaller', 'Wraith Bloom', 'Aurora Knot', 'Quasar Fang'], hues: [20, 265, 200, 300, 160, 340] },
  { tier: 4, label: 'glory+++', rarity: 'Mythic', price: 25000, odds: 5, color: '#ffb02e', buff: { spd: 0.1, dmg: 0.24, cd: 0.14, dust: 0.16, hp: 0.12 }, perk: '+24% damage · −14% cooldowns · +10% speed · +16% Stardust · +12% HP', fx: 'Multi-ring cosmic aura & orbiting stars',
    names: ['Nebula Sovereign', 'Eclipse Regent', 'Starforged Queen', 'Void Monarch', 'Prism Tyrant', 'Cosmic Oracle'], hues: [285, 255, 45, 330, 180, 210] },
  { tier: 5, label: 'glory++++', rarity: 'Transcendent', price: 50000, odds: 2, color: '#ffffff', buff: { spd: 0.14, dmg: 0.36, cd: 0.2, dust: 0.28, hp: 0.22 }, perk: '+36% damage · −20% cooldowns · +14% speed · +28% Stardust · +22% HP', fx: 'Animated celestial halo & afterimages',
    names: ['Celestial Archon', 'Genesis Halo', 'Omega Seraph', 'Eternal Helix', 'Aeon Crown', 'Origin Ascendant'], hues: [50, 190, 320, 270, 20, 160] },
];

const ZERO: GloryBuff = { spd: 0, dmg: 0, cd: 0, dust: 0, hp: 0 };
export const gloryId = (tier: number, variant: number) => `g${tier}_${variant}`;
export const isGlory = (id?: string) => !!id && /^g[0-5]_[0-5]$/.test(id);
const parse = (id: string) => ({ tier: +id[1], variant: +id.slice(3) });

export interface SkinLook { name: string; desc: string; ring: string; ring2: string; glow: string; tier?: number }

const hsl = (h: number, s: number, l: number) => {
  s /= 100; l /= 100;
  const k = (n: number) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const x = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0');
  return `#${x(f(0))}${x(f(8))}${x(f(4))}`;
};

export function gloryLook(id: string): SkinLook | null {
  if (!isGlory(id)) return null;
  const { tier, variant } = parse(id); const T = GLORY_TIERS[tier]; const h = T.hues[variant];
  const sat = 55 + tier * 8, lit = 58 + (tier >= 4 ? 8 : 0);
  return { name: `${T.names[variant]} (${T.label})`, desc: `${T.rarity} · ${T.perk}`, ring: hsl(h, sat, lit), ring2: hsl((h + 40) % 360, sat, lit - 6), glow: hsl(h, 90, 55), tier };
}

export const TWIN_LOOK: SkinLook = { name: 'Her Light', desc: 'The twin core.', ring: '#ff9ad5', ring2: '#ffe0f2', glow: '#ff7ac8' };

/** resolve any skin id (base skins, glory cosmetics, the binary twin) to a look */
export const getSkin = (id: string): SkinLook => (id === 'twin' ? TWIN_LOOK : SKINS[id] || gloryLook(id) || SKINS.void);
export const gloryTier = (id?: string): number => (isGlory(id) ? parse(id!).tier : -1);
export const gloryBuff = (id?: string): GloryBuff => (isGlory(id) ? GLORY_TIERS[parse(id!).tier].buff : ZERO);

// ---------------------------------------------------------------- rotating shop
export const slotOf = (now = Date.now()) => Math.floor(now / SLOT_MS);
export const slotEnds = (now = Date.now()) => (slotOf(now) + 1) * SLOT_MS;

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export interface Offer { id: string; tier: number; variant: number }

/** Six deterministic offers for a 30-minute slot (same for everyone). `reroll` re-seeds them. */
export function slotOffers(slot: number, reroll = 0): Offer[] {
  const rnd = mulberry(slot * 2654435761 + reroll * 97531 + 12345);
  const out: Offer[] = []; const seen = new Set<string>();
  const total = GLORY_TIERS.reduce((s, t) => s + t.odds, 0);
  let guard = 0;
  while (out.length < 6 && guard++ < 200) {
    let r = rnd() * total, tier = 0;
    for (const t of GLORY_TIERS) { r -= t.odds; if (r <= 0) { tier = t.tier; break; } }
    let variant = Math.floor(rnd() * 6);
    for (let k = 0; k < 6 && seen.has(gloryId(tier, variant)); k++) variant = (variant + 1) % 6; // dodge duplicates inside the same rarity
    const id = gloryId(tier, variant);
    if (seen.has(id)) continue; seen.add(id); out.push({ id, tier, variant });
  }
  return out;
}

export const rerollCost = (n: number) => REROLL_BASE + n * 250;
