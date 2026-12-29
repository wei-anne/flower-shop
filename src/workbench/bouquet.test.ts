import { describe, expect, it } from 'vitest';
import { Bouquet, DEFAULT_TIE, MAX_STEMS, constrainHead, leanOf } from './bouquet';
import { unlockedIds } from '../state/profile';
import { LEVELS, levelForMaturity } from '../data/levels';
import { FLOWERS } from '../data/flowers';
import { RIBBONS, WRAPS } from '../data/wrapping';

const tie = DEFAULT_TIE;

describe('constrainHead', () => {
  it('keeps positions inside the fan unchanged', () => {
    const p = constrainHead(tie, tie.x + 50, tie.y - 300);
    expect(p.x).toBeCloseTo(tie.x + 50);
    expect(p.y).toBeCloseTo(tie.y - 300);
  });

  it('pushes heads below the tie up to the max lean', () => {
    const p = constrainHead(tie, tie.x + 300, tie.y + 100);
    expect(Math.abs(leanOf(tie, p.x, p.y))).toBeCloseTo(tie.maxLean);
  });

  it('clamps distance to the allowed radius', () => {
    const far = constrainHead(tie, tie.x, tie.y - 5000);
    expect(tie.y - far.y).toBeCloseTo(tie.maxRadius);
    const near = constrainHead(tie, tie.x, tie.y - 5);
    expect(tie.y - near.y).toBeCloseTo(tie.minRadius);
  });
});

describe('Bouquet', () => {
  it('adds, layers, removes and undoes', () => {
    const b = new Bouquet(tie, () => 0.5);
    const a = b.add('gerbera', 'white', 900, 400)!;
    const c = b.add('nandina', 'green', 1000, 400)!;
    expect(b.stems.map((s) => s.uid)).toEqual([a.uid, c.uid]);
    expect(b.depthOf(a.uid)).toBe(0);
    expect(b.shiftLayer(a.uid, 1)).toBe(true);
    expect(b.stems.map((s) => s.uid)).toEqual([c.uid, a.uid]);
    expect(b.shiftLayer(a.uid, 1)).toBe(false);
    b.remove(c.uid);
    expect(b.stems).toHaveLength(1);
    b.undo();
    expect(b.stems).toHaveLength(2);
    b.undo();
    expect(b.stems.map((s) => s.uid)).toEqual([a.uid, c.uid]);
  });

  it('caps the number of stems', () => {
    const b = new Bouquet(tie);
    for (let i = 0; i < MAX_STEMS + 3; i++) b.add('gerbera', 'white', 960, 400);
    expect(b.stems).toHaveLength(MAX_STEMS);
    expect(b.add('gerbera', 'white', 960, 400)).toBeNull();
  });

  it('groups materials by flower and colour', () => {
    const b = new Bouquet(tie);
    b.add('gerbera', 'white', 960, 400);
    b.add('gerbera', 'white', 960, 400);
    b.add('gerbera', 'pink', 960, 400);
    expect(b.materials()).toEqual([
      { flowerId: 'gerbera', colorId: 'white', count: 2 },
      { flowerId: 'gerbera', colorId: 'pink', count: 1 },
    ]);
  });
});

describe('progression data', () => {
  it('starts with the tutorial flowers and packaging', () => {
    const u = unlockedIds(1);
    expect(u.flowers.sort()).toEqual(['alstroemeria', 'delphinium', 'gerbera', 'nandina', 'sprayRose']);
    expect(u.wraps).toEqual(['matte_white']);
    expect(u.ribbons).toEqual(['ribbon_white']);
  });

  it('unlocks exactly one new flower per level and everything by the top level', () => {
    for (let lv = 2; lv <= LEVELS.length; lv++) {
      expect(FLOWERS.filter((f) => f.unlockLevel === lv)).toHaveLength(1);
    }
    const all = unlockedIds(LEVELS.length);
    expect(all.flowers).toHaveLength(FLOWERS.length);
    expect(all.wraps).toHaveLength(WRAPS.length);
    expect(all.ribbons).toHaveLength(RIBBONS.length);
  });

  it('maps maturity to levels', () => {
    expect(levelForMaturity(0).level).toBe(1);
    expect(levelForMaturity(149).level).toBe(1);
    expect(levelForMaturity(150).level).toBe(2);
    expect(levelForMaturity(99999).level).toBe(11);
  });
});
