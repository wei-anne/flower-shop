import { FLOWERS } from '../data/flowers';
import { levelForMaturity } from '../data/levels';
import { RIBBONS, WRAPS } from '../data/wrapping';
import type { Stem } from '../workbench/bouquet';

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
}

const KEY = 'annies-floral-shop/profile';

export function newProfile(): Profile {
  return { version: 1, maturity: 0, works: [], tutorialDone: false };
}

export function loadProfile(storage: Pick<Storage, 'getItem'> = localStorage): Profile {
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return newProfile();
    const p = JSON.parse(raw) as Profile;
    if (p.version !== 1) return newProfile();
    return { ...newProfile(), ...p };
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
