import { FLOWERS } from '../data/flowers';
import { levelForMaturity } from '../data/levels';
import { RIBBONS, WRAPS } from '../data/wrapping';
import type { Stem } from '../workbench/bouquet';
import { DEFAULT_AUDIO, type AudioSettings } from '../audio/audio';

export interface Work {
  id: string;
  name: string;
  createdAt: number;
  stems: Stem[];
  wrapId: string;
  ribbonId: string;
}

export interface Profile {
  version: 1;
  maturity: number;
  works: Work[];
  tutorialDone: boolean;
  /** Recently served order ids, newest last, so orders don't repeat back to back. */
  recentOrders: string[];
  /** Volume settings. */
  audio: AudioSettings;
}

const KEY = 'annies-floral-shop/profile';

export function newProfile(): Profile {
  return { version: 1, maturity: 0, works: [], tutorialDone: false, recentOrders: [], audio: { ...DEFAULT_AUDIO } };
}

export function loadProfile(storage: Pick<Storage, 'getItem'> = localStorage): Profile {
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return newProfile();
    const p = JSON.parse(raw) as Profile;
    if (p.version !== 1) return newProfile();
    const base = newProfile();
    return { ...base, ...p, audio: { ...base.audio, ...p.audio } };
  } catch {
    return newProfile();
  }
}

export function saveProfile(p: Profile, storage: Pick<Storage, 'setItem'> = localStorage): void {
  storage.setItem(KEY, JSON.stringify(p));
}

export function currentLevel(p: Profile): number {
  return levelForMaturity(p.maturity).level;
}

export function isUnlocked(level: number, item: { unlockLevel: number }): boolean {
  return item.unlockLevel <= level;
}

export function unlockedIds(level: number) {
  return {
    flowers: FLOWERS.filter((f) => isUnlocked(level, f)).map((f) => f.id),
    wraps: WRAPS.filter((w) => isUnlocked(level, w)).map((w) => w.id),
    ribbons: RIBBONS.filter((r) => isUnlocked(level, r)).map((r) => r.id),
  };
}

/** Everything that becomes available at exactly this level. */
export function unlocksAt(level: number) {
  return {
    flowers: FLOWERS.filter((f) => f.unlockLevel === level),
    wraps: WRAPS.filter((w) => w.unlockLevel === level),
    ribbons: RIBBONS.filter((r) => r.unlockLevel === level),
  };
}

export interface MaturityGain {
  before: number;
  after: number;
  levelBefore: number;
  levelAfter: number;
}

/** Adds maturity (orders only) and saves. */
export function gainMaturity(p: Profile, amount: number, storage: Pick<Storage, 'setItem'> = localStorage): MaturityGain {
  const before = p.maturity;
  const levelBefore = currentLevel(p);
  p.maturity += Math.max(0, Math.round(amount));
  saveProfile(p, storage);
  return { before, after: p.maturity, levelBefore, levelAfter: currentLevel(p) };
}
