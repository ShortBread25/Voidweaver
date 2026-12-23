export interface Profile {
  name: string;
  created: number;
  stardust: number;
  upgrades: Record<string, number>;
  skins: string[];
  skin: string;
  powers: string[]; // 'slash'
  endings: { grey: boolean; all: boolean; frost?: boolean; release?: boolean; origin?: boolean };
  progress: number; // worlds cleared (0..30)
  stars: Record<string, number>; // best star per key (w1..w12, t1..t9, grey, all)
  crown: boolean;
  crownOn: boolean;
  tyrantIdx: number;
  chaos: boolean;
  star: number; // selected difficulty
  tutorialDone: boolean;
  bestLoop: number;
  totals: { kills: number; bosses: number; detonations: number; stardust: number; slingshots?: number };
  // ---- v3 additions (all optional / defaulted so v1/v2 .json saves still load)
  plusUnlocked?: boolean;
  titles?: string[];
  title?: string;
  forge?: { core?: string; node?: string; trail?: string };
  forgeOwned?: string[];
  prismatic?: boolean;
  prismaticOn?: boolean;
  rushBest?: { r12?: number; r24?: number };
  anomaly?: boolean;
  seenPrologue?: boolean;
  refund?: number;
  // ---- v2.2 additions (optional so v2.1 .json saves still load)
  binary?: boolean; // Binary Singularity form (unlocked at the climax of World 30)
  binaryOn?: boolean;
  shopReroll?: { slot: number; n: number };
  forgeBosses?: { name: string; code: string }[]; // Forge of Worlds saved boss codes
}

export interface Settings {
  volume: number;
  muted: boolean;
}

export interface LeaderEntry {
  name: string;
  wave: number;
  score: number;
  chaos: boolean;
  date: number;
}

const K_PROFILES = 'voidweaver.profiles.v1';
const K_CURRENT = 'voidweaver.current.v1';
const K_SETTINGS = 'voidweaver.settings.v1';
const K_LEADER = 'voidweaver.leaderboard.v1';

export const newProfile = (name: string): Profile => ({
  name,
  created: Date.now(),
  stardust: 0,
  upgrades: {},
  skins: ['void'],
  skin: 'void',
  powers: [],
  endings: { grey: false, all: false },
  progress: 0,
  stars: {},
  crown: false,
  crownOn: true,
  tyrantIdx: Math.floor(Math.random() * 9),
  chaos: false,
  star: 1,
  tutorialDone: false,
  bestLoop: 0,
  totals: { kills: 0, bosses: 0, detonations: 0, stardust: 0, slingshots: 0 },
  plusUnlocked: false, titles: [], title: '', forge: {}, forgeOwned: [], prismatic: false, prismaticOn: true, rushBest: {}, anomaly: false, seenPrologue: false,
});

const sanitize = (p: any): Profile => {
  const base = newProfile(String(p?.name ?? 'Spider').slice(0, 20));
  const merged: Profile = { ...base, ...p };
  merged.endings = { ...base.endings, ...(p?.endings || {}) };
  merged.totals = { ...base.totals, ...(p?.totals || {}) };
  merged.upgrades = { ...(p?.upgrades || {}) };
  merged.stars = { ...(p?.stars || {}) };
  if (!Array.isArray(merged.skins) || !merged.skins.includes('void')) merged.skins = ['void', ...(merged.skins || [])];
  if (!Array.isArray(merged.powers)) merged.powers = [];
  if (!Array.isArray(merged.titles)) merged.titles = [];
  if (!Array.isArray(merged.forgeOwned)) merged.forgeOwned = [];
  merged.forge = { ...(p?.forge || {}) };
  merged.rushBest = { ...(p?.rushBest || {}) };
  if (!Array.isArray(merged.forgeBosses)) merged.forgeBosses = [];
  if (typeof p?.seenPrologue !== 'boolean') merged.seenPrologue = true; // old saves never see the prologue again
  // Hawking Detonation was removed in v3: refund anything spent on its amplifier
  const hk = merged.upgrades.hawking || 0;
  if (hk > 0) {
    let refund = 0;
    for (let i = 0; i < hk; i++) refund += Math.round(110 * Math.pow(1.6, i));
    delete merged.upgrades.hawking;
    merged.stardust += refund;
    merged.refund = (merged.refund || 0) + refund;
  }
  return merged;
};

const read = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, v: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* ignore quota */
  }
};

export const loadProfiles = (): Record<string, Profile> => {
  const raw = read<Record<string, any>>(K_PROFILES, {});
  const out: Record<string, Profile> = {};
  let dirty = false;
  Object.keys(raw).forEach((k) => { out[k] = sanitize(raw[k]); if (raw[k]?.upgrades?.hawking) dirty = true; });
  if (dirty) write(K_PROFILES, out);
  return out;
};
export const saveProfile = (p: Profile) => {
  const all = read<Record<string, Profile>>(K_PROFILES, {});
  all[p.name] = p;
  write(K_PROFILES, all);
  localStorage.setItem(K_CURRENT, p.name);
};
export const deleteProfile = (name: string) => {
  const all = read<Record<string, Profile>>(K_PROFILES, {});
  delete all[name];
  write(K_PROFILES, all);
  if (localStorage.getItem(K_CURRENT) === name) localStorage.removeItem(K_CURRENT);
};
export const getCurrentName = (): string | null => localStorage.getItem(K_CURRENT);
export const clearCurrent = () => localStorage.removeItem(K_CURRENT);

export const exportProfile = (p: Profile) => {
  const blob = new Blob([JSON.stringify({ game: 'VOIDWEAVER', version: 4, profile: p }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `voidweaver-${p.name.replace(/[^a-z0-9_-]/gi, '_')}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const importProfileFile = async (file: File): Promise<Profile> => {
  const text = await file.text();
  const data = JSON.parse(text);
  const raw = data?.profile ?? data;
  if (!raw || typeof raw !== 'object' || typeof raw.name !== 'string') throw new Error('Not a VOIDWEAVER save file');
  return sanitize(raw);
};

export const loadSettings = (): Settings => ({ volume: 0.6, muted: false, ...read<Partial<Settings>>(K_SETTINGS, {}) });
export const saveSettings = (s: Settings) => write(K_SETTINGS, s);

export const loadLeaderboard = (): LeaderEntry[] => read<LeaderEntry[]>(K_LEADER, []);
export const addLeaderboard = (e: LeaderEntry) => {
  const list = loadLeaderboard();
  list.push(e);
  list.sort((a, b) => b.score - a.score);
  write(K_LEADER, list.slice(0, 25));
};
