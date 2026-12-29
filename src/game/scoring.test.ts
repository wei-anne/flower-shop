import { describe, expect, it } from 'vitest';
import { scoreBouquet, orderAchievable, reactionFor, type ScoredStem } from './scoring';
import { pickOrder } from './orderPicker';
import { ORDERS, ORDER_BY_ID } from '../data/orders';
import { unlockedIds, gainMaturity, newProfile } from '../state/profile';
import { demoStems } from '../dev/demo';

const ALL = unlockedIds(11).flowers;
const LV1 = unlockedIds(1).flowers;
const ctx = { tieX: 960, unlocked: ALL };
const s = (flowerId: string, colorId: string, x: number, y: number): ScoredStem => ({ flowerId, colorId, x, y });

/** A balanced, layered pink confession bouquet: should be near perfect. */
const confession = [
  s('sprayRose', 'pink', 960, 300),
  s('sprayRose', 'pink', 800, 420),
  s('sprayRose', 'pink', 1120, 420),
  s('tulip', 'pink', 880, 520),
  s('tulip', 'pink', 1040, 520),
  s('tulip', 'pink', 960, 620),
  s('nandina', 'green', 700, 560),
  s('nandina', 'green', 1220, 560),
];

describe('scoreBouquet', () => {
  it('gives full marks for a well-made bouquet that fits the order', () => {
    const r = scoreBouquet(confession, 'matte_white', ORDER_BY_ID.confess_pink, ctx);
    expect(r.parts).toEqual({ base: 20, meaning: 30, color: 25, structure: 25 });
    expect(r.total).toBe(100);
    expect(r.reaction).toBe('masterpiece');
    expect(r.badges.map((b) => b.name)).toEqual(['花語達人', '色彩大師', '構圖巧手']);
  });

  it('parts never exceed their maximum and total is their sum', () => {
    for (const o of ORDERS) {
      const r = scoreBouquet(demoStems(), 'matte_white', o, ctx);
      expect(r.parts.meaning).toBeLessThanOrEqual(30);
      expect(r.parts.color).toBeLessThanOrEqual(25);
      expect(r.parts.structure).toBeLessThanOrEqual(25);
      expect(r.total).toBe(r.parts.base + r.parts.meaning + r.parts.color + r.parts.structure);
      expect(r.advice.length).toBeGreaterThan(0);
    }
  });

  it('advises adding leaves when there are none', () => {
    const noLeaf = confession.filter((x) => x.flowerId !== 'nandina');
    const r = scoreBouquet(noLeaf, 'matte_white', ORDER_BY_ID.confess_pink, ctx);
    expect(r.parts.structure).toBe(21);
    expect(r.advice).toContain('葉材');
  });

  it('wrong colour family loses colour points and advises the preferred family', () => {
    const blue = confession.map((x) => (x.flowerId === 'nandina' ? x : { ...x, flowerId: 'delphinium', colorId: 'lightblue' }));
    const r = scoreBouquet(blue, 'matte_white', ORDER_BY_ID.confess_pink, ctx);
    expect(r.parts.color).toBe(10);
  });

  it('penalises flowers to avoid for the occasion', () => {
    const order = ORDER_BY_ID.visit_hospital;
    const ok = [s('gerbera', 'white', 960, 300), s('gerbera', 'white', 860, 450), s('gerbera', 'white', 1060, 450), s('nandina', 'green', 960, 600)];
    const bad = [...ok, s('sweetPea', 'pink', 960, 520)];
    const a = scoreBouquet(ok, 'matte_white', order, ctx);
    const b = scoreBouquet(bad, 'matte_white', order, ctx);
    expect(a.parts.meaning - b.parts.meaning).toBeGreaterThanOrEqual(10);
    expect(b.advice).toContain('香豌豆');
  });

  it('even number of main flowers loses 3 points', () => {
    const even = confession.filter((_x, i) => i !== 5);
    const r = scoreBouquet(even, 'matte_white', ORDER_BY_ID.confess_pink, ctx);
    expect(r.parts.structure).toBeLessThanOrEqual(22);
  });

  it('reaction thresholds follow the spec', () => {
    expect(reactionFor(90)).toBe('masterpiece');
    expect(reactionFor(89)).toBe('delighted');
    expect(reactionFor(75)).toBe('delighted');
    expect(reactionFor(74)).toBe('satisfied');
    expect(reactionFor(60)).toBe('satisfied');
    expect(reactionFor(59)).toBe('okay');
  });
});

describe('orders', () => {
  it('has about 20 order templates with valid fields', () => {
    expect(ORDERS.length).toBe(20);
    for (const o of ORDERS) expect(o.intents.length).toBeGreaterThanOrEqual(1);
  });

  it('level 1 has several achievable orders, and those needing locked flowers are excluded', () => {
    const doable = ORDERS.filter((o) => orderAchievable(o, LV1));
    expect(doable.length).toBeGreaterThanOrEqual(10);
    expect(orderAchievable(ORDER_BY_ID.sorry_gf, LV1)).toBe(false); // 道歉 needs 洋甘菊 (Lv3)
    expect(orderAchievable(ORDER_BY_ID.office_anniversary, LV1)).toBe(false); // 慶祝 needs 海芋
    for (let i = 0; i < 50; i++) expect(orderAchievable(pickOrder(LV1, [], Math.random), LV1)).toBe(true);
  });

  it('avoids recently served orders', () => {
    const recent = ORDERS.filter((o) => orderAchievable(o, LV1)).slice(1).map((o) => o.id);
    const first = ORDERS.filter((o) => orderAchievable(o, LV1))[0];
    expect(pickOrder(LV1, recent, () => 0.99).id).toBe(first.id);
  });
});

describe('maturity', () => {
  it('adds score as maturity and reports level changes', () => {
    const p = newProfile();
    const store = { setItem: () => {} };
    const g1 = gainMaturity(p, 100, store);
    expect(g1).toEqual({ before: 0, after: 100, levelBefore: 1, levelAfter: 1 });
    const g2 = gainMaturity(p, 60, store);
    expect(g2.levelAfter).toBe(2);
  });
});
