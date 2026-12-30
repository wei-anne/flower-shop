import { FLOWERS, FLOWER_BY_ID, type FlowerDef } from '../data/flowers';
import { COLOR_FAMILY, FAMILY_LABEL, type ColorFamily, type OrderDef } from '../data/orders';
import { WRAP_BY_ID } from '../data/wrapping';

/** The parts of a stem that scoring looks at. */
export interface ScoredStem {
  flowerId: string;
  colorId: string;
  x: number;
  y: number;
}

export type Category = 'base' | 'meaning' | 'color' | 'structure';

export const CATEGORY_LABEL: Record<Category, string> = {
  base: '基礎分',
  meaning: '花語契合',
  color: '配色',
  structure: '結構與構圖',
};
export const CATEGORY_MAX: Record<Category, number> = { base: 20, meaning: 30, color: 25, structure: 25 };

export type Reaction = 'masterpiece' | 'delighted' | 'satisfied' | 'okay';
export const REACTION_LABEL: Record<Reaction, string> = {
  masterpiece: '稀世珍品',
  delighted: '非常滿意',
  satisfied: '滿意',
  okay: '還可以',
};

export interface Badge {
  id: string;
  name: string;
}

export interface ScoreResult {
  parts: Record<Category, number>;
  total: number;
  reaction: Reaction;
  badges: Badge[];
  /** The shop owner's one-line advice, aimed at the item that lost the most points. */
  advice: string;
}

/** A sub-item that can lose points, with the advice for when it does. */
interface Loss {
  lost: number;
  advice: string;
}

export interface ScoreContext {
  /** x of the binding point; left/right balance is measured around it. */
  tieX: number;
  /** Unlocked flower ids, so advice only suggests flowers the player has. */
  unlocked: string[];
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export function reactionFor(total: number): Reaction {
  if (total >= 90) return 'masterpiece';
  if (total >= 75) return 'delighted';
  if (total >= 60) return 'satisfied';
  return 'okay';
}

/** Wrap papers that go with every colour; others suit some families better. */
const WRAP_HARMONY: Record<string, Partial<Record<ColorFamily, number>>> = {
  matte_cream: { pink: 5, whiteGreen: 5, warm: 5, bluePurple: 3 },
  tissue_pink: { pink: 5, whiteGreen: 5, warm: 3, bluePurple: 2 },
  matte_black: { pink: 5, whiteGreen: 5, bluePurple: 5, warm: 3 },
};

function flowersWithTag(tag: string, unlocked: string[]): FlowerDef[] {
  return FLOWERS.filter((f) => f.role !== 'leaf' && f.tags.includes(tag) && unlocked.includes(f.id));
}

function names(fs: FlowerDef[], max = 2): string {
  return fs.slice(0, max).map((f) => `「${f.name}」`).join('或');
}

export function scoreBouquet(stems: readonly ScoredStem[], wrapId: string, order: OrderDef, ctx: ScoreContext): ScoreResult {
  const losses: Loss[] = [];
  const blooms = stems.filter((s) => FLOWER_BY_ID[s.flowerId].role !== 'leaf');
  const n = Math.max(1, blooms.length);

  // ---- base
  const base = stems.length >= 3 ? 20 : 0;
  if (!base) losses.push({ lost: 20, advice: '一束花至少要有 3 枝花材喔。' });

  // ---- flower language: 24 by share of matching blooms, 6 by intents covered
  const matching = blooms.filter((s) => FLOWER_BY_ID[s.flowerId].tags.some((t) => order.intents.includes(t)));
  const covered = order.intents.filter((t) => blooms.some((s) => FLOWER_BY_ID[s.flowerId].tags.includes(t)));
  const share = matching.length / n;
  let meaning = 24 * share + 6 * (covered.length / order.intents.length);
  const intentText = order.intents.map((t) => `「${t}」`).join('和');
  if (share < 1) {
    const fs = flowersWithTag(order.intents[0], ctx.unlocked);
    losses.push({
      lost: 24 * (1 - share),
      advice: fs.length
        ? `客人想表達${intentText}，可以多選用帶有這份心意的花，例如${names(fs)}。`
        : `客人想表達${intentText}，選花時先看看它們的花語。`,
    });
  }
  const missing = order.intents.filter((t) => !covered.includes(t));
  if (missing.length) {
    const fs = flowersWithTag(missing[0], ctx.unlocked);
    losses.push({
      lost: 6 * (missing.length / order.intents.length) + 0.5,
      advice: `還少了「${missing[0]}」的心意${fs.length ? `，${names(fs)}可以幫上忙` : ''}。`,
    });
  }
  if (order.occasion) {
    const avoided = [...new Set(stems.map((s) => s.flowerId))].filter((id) => FLOWER_BY_ID[id].avoidFor?.includes(order.occasion!));
    if (avoided.length) {
      meaning -= 10 * avoided.length;
      const f = FLOWER_BY_ID[avoided[0]];
      losses.push({ lost: 10 * avoided.length + 1, advice: `「${f.name}」的花語是${f.meaning ?? '離別'}，${order.occasion}時最好避開。` });
    }
  }
  meaning = Math.max(0, Math.min(30, meaning));

  // ---- colour
  const fam = blooms.map((s) => COLOR_FAMILY[s.colorId] ?? 'whiteGreen');
  const famCount = new Map<ColorFamily, number>();
  for (const f of fam) famCount.set(f, (famCount.get(f) ?? 0) + 1);
  let prefPts: number;
  if (order.palette === 'any') {
    const k = famCount.size;
    prefPts = k <= 2 ? 15 : k === 3 ? 9 : 4;
    if (prefPts < 15) losses.push({ lost: 15 - prefPts, advice: '色系太多會有點亂，挑一到兩個色系當主調會更協調。' });
  } else {
    const r = (famCount.get(order.palette) ?? 0) / n;
    prefPts = 15 * r;
    if (r < 1) losses.push({ lost: 15 * (1 - r), advice: `客人喜歡${FAMILY_LABEL[order.palette]}，讓這個色系的花再多一些。` });
  }
  const distinct = new Set(blooms.map((s) => s.colorId)).size;
  const fewPts = distinct <= 3 ? 5 : distinct === 4 ? 2 : 0;
  if (fewPts < 5) losses.push({ lost: 5 - fewPts, advice: '整束花的顏色控制在三種以內，會更有整體感。' });
  const dominant = [...famCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'whiteGreen';
  const wrapPts = WRAP_HARMONY[wrapId]?.[dominant] ?? 5;
  if (wrapPts < 5) {
    losses.push({ lost: 5 - wrapPts, advice: `「${WRAP_BY_ID[wrapId]?.name ?? '這張包裝紙'}」和${FAMILY_LABEL[dominant]}的花不太搭，白色或透明的包裝最百搭。` });
  }
  const color = prefPts + fewPts + wrapPts;

  // ---- structure
  const roles = new Set(stems.map((s) => FLOWER_BY_ID[s.flowerId].role));
  const rolePts = (roles.has('main') ? 4 : 0) + (roles.has('filler') ? 4 : 0) + (roles.has('leaf') ? 4 : 0);
  if (!roles.has('leaf')) losses.push({ lost: 4.2, advice: '試試加一點葉材，讓主花更突出。' });
  if (!roles.has('main')) losses.push({ lost: 4.1, advice: '花束少了主花，找一種花當主角吧。' });
  if (!roles.has('filler')) losses.push({ lost: 4, advice: '加幾枝配花填補空隙，花束會更豐富。' });
  const mains = stems.filter((s) => FLOWER_BY_ID[s.flowerId].role === 'main').length;
  const oddPts = mains > 0 && mains % 2 === 1 ? 3 : 0;
  if (mains > 0 && !oddPts) losses.push({ lost: 3, advice: '主花用奇數枝（3、5、7 枝）看起來比較自然。' });
  const ys = stems.map((s) => s.y);
  const mean = ys.reduce((a, b) => a + b, 0) / Math.max(1, ys.length);
  const sd = Math.sqrt(ys.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, ys.length));
  const layerPts = 5 * Math.min(1, sd / 80);
  if (layerPts < 4.5) losses.push({ lost: 5 - layerPts, advice: '讓花有高有低，花束會更有層次。' });
  const left = stems.filter((s) => s.x < ctx.tieX - 20).length;
  const right = stems.filter((s) => s.x > ctx.tieX + 20).length;
  const diff = left + right ? Math.abs(left - right) / (left + right) : 0;
  const balancePts = 5 * Math.max(0, 1 - diff / 0.5);
  if (balancePts < 4.5) {
    losses.push({ lost: 5 - balancePts, advice: `${left > right ? '左' : '右'}邊的花比較多，往另一邊補幾枝會更平衡。` });
  }
  const structure = rolePts + oddPts + layerPts + balancePts;

  const parts = {
    base,
    meaning: Math.round(meaning),
    color: Math.round(color),
    structure: Math.round(structure),
  };
  const total = parts.base + parts.meaning + parts.color + parts.structure;
  const badges: Badge[] = [];
  if (parts.meaning === 30) badges.push({ id: 'meaning', name: '花語達人' });
  if (parts.color === 25) badges.push({ id: 'color', name: '色彩大師' });
  if (parts.structure === 25) badges.push({ id: 'structure', name: '構圖巧手' });
  losses.sort((a, b) => b.lost - a.lost);
  const worst = losses.find((l) => round1(l.lost) >= 0.5);
  return {
    parts,
    total,
    reaction: reactionFor(total),
    badges,
    advice: worst?.advice ?? '完美！我沒有什麼可以挑剔的了。',
  };
}

/** True when the unlocked flowers can satisfy every intent and the colour preference. */
export function orderAchievable(order: OrderDef, unlocked: string[]): boolean {
  const blooms = FLOWERS.filter((f) => f.role !== 'leaf' && unlocked.includes(f.id));
  const intentsOk = order.intents.every((t) => blooms.some((f) => f.tags.includes(t)));
  const colorOk =
    order.palette === 'any' ||
    blooms.some((f) => f.tags.some((t) => order.intents.includes(t)) && f.colors.some((c) => COLOR_FAMILY[c.id] === order.palette));
  return intentsOk && colorOk;
}
