import { ALL_DEFS, ATTACK_INFO, AttackType, BossDef, WORLDS } from './data';

/** The Forge of Worlds — custom boss encounters with copy-pasteable Boss Share Codes. */
export interface CustomBoss {
  name: string;
  sil: string; // silhouette = a BossDef id from the Astral Archive
  atk: [AttackType, AttackType, AttackType];
  world: number; // hazard world index (0..29)
  tier: number; // 1..5 health / power tier
  hue?: number; // optional recolour (0..359)
}

export const FORGE_TIERS = [
  { tier: 1, label: 'Skirmisher', hp: 0.6, desc: 'A warm-up duel.' },
  { tier: 2, label: 'Warlord', hp: 1.0, desc: 'A fair fight.' },
  { tier: 3, label: 'Sovereign', hp: 1.6, desc: 'Bring your upgrades.' },
  { tier: 4, label: 'Cataclysm', hp: 2.4, desc: 'For veterans.' },
  { tier: 5, label: 'Mythic', hp: 3.4, desc: 'Not recommended.' },
];

export const ATTACK_IDS = Object.keys(ATTACK_INFO) as AttackType[];
export const CUSTOM_REG = new Map<string, BossDef>();

const CODE_PREFIX = 'VWB1-';

const hsl = (h: number, s: number, l: number) => {
  s /= 100; l /= 100;
  const k = (n: number) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const x = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0');
  return `#${x(f(0))}${x(f(8))}${x(f(4))}`;
};

const hash = (str: string) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };

/** Turn a custom boss recipe into a real BossDef (registered so party clients can resolve it) */
export function customDef(c: CustomBoss): BossDef {
  const base = ALL_DEFS.find((d) => d.id === c.sil) || ALL_DEFS[0];
  const id = 'cb_' + hash(JSON.stringify(c));
  const hit = CUSTOM_REG.get(id); if (hit) return hit;
  const tier = FORGE_TIERS[Math.min(4, Math.max(0, c.tier - 1))];
  const def: BossDef = {
    ...base, id, key: id, model: base.model || base.id, name: c.name || 'Nameless Horror', title: `Forged · ${tier.label} · ${base.name}`,
    color: c.hue === undefined ? base.color : hsl(c.hue, 90, 66), color2: c.hue === undefined ? base.color2 : hsl(c.hue, 70, 14),
    hp: tier.hp, attacks: [...c.atk], lock: base.lock || 'S', lore: 'A creation of the Forge of Worlds.',
  };
  CUSTOM_REG.set(id, def);
  return def;
}

const b64e = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4))));

export function encodeBoss(c: CustomBoss): string {
  const payload = [c.name.slice(0, 24), c.sil, c.atk.map((a) => ATTACK_IDS.indexOf(a)), c.world, c.tier, c.hue ?? -1];
  const body = b64e(JSON.stringify(payload));
  return CODE_PREFIX + body + '-' + hash(body).slice(0, 3).toUpperCase();
}

export function decodeBoss(code: string): CustomBoss | null {
  try {
    const raw = code.trim().replace(/\s+/g, '');
    if (!raw.startsWith(CODE_PREFIX)) return null;
    const rest = raw.slice(CODE_PREFIX.length); const cut = rest.lastIndexOf('-');
    const body = rest.slice(0, cut), chk = rest.slice(cut + 1);
    if (hash(body).slice(0, 3).toUpperCase() !== chk.toUpperCase()) return null;
    const [name, sil, atk, world, tier, hue] = JSON.parse(b64d(body));
    if (typeof name !== 'string' || !ALL_DEFS.some((d) => d.id === sil) || !Array.isArray(atk) || atk.length !== 3) return null;
    const atks = atk.map((i: number) => ATTACK_IDS[i]);
    if (atks.some((a: any) => !a)) return null;
    const w = Math.min(WORLDS.length - 1, Math.max(0, Number(world) | 0)), t = Math.min(5, Math.max(1, Number(tier) | 0));
    return { name: name.slice(0, 24), sil, atk: atks as CustomBoss['atk'], world: w, tier: t, hue: typeof hue === 'number' && hue >= 0 ? hue % 360 : undefined };
  } catch { return null; }
}
