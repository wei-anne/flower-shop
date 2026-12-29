import { FLOWER_BY_ID } from './flowers';
import { DEFAULT_TIE, type Stem } from '../workbench/bouquet';

/**
 * The shop owner's demonstration 鏈鋸人花束, traced from the player's own
 * in-game arrangement (a screenshot where the binding knot sits at image
 * pixel (515, 920) and 1 stage px = 1.46 image px).
 *
 * Each entry is [flower, colour, visible centre x, y (image px), scale].
 * For flowers drawn "along" the stem the stage anchor is the base of the
 * head, so it is derived from the visible centre by stepping toward the tie.
 */
const TRACE: [string, string, number, number, number][] = [
  // back: greenery and delphinium
  ['nandina', 'green', 130, 220, 0.95],
  ['nandina', 'green', 225, 200, 0.8],
  ['nandina', 'green', 720, 115, 0.85],
  ['nandina', 'green', 820, 130, 0.75],
  ['delphinium', 'lightblue', 232, 345, 0.69],
  ['delphinium', 'lightblue', 742, 300, 0.98],
  // upper fillers and the gerberas behind them
  ['alstroemeria', 'pink', 535, 175, 0.74],
  ['alstroemeria', 'pink', 710, 225, 0.82],
  ['gerbera', 'white', 405, 208, 0.84],
  ['gerbera', 'white', 845, 255, 0.77],
  ['gerbera', 'white', 470, 345, 0.78],
  ['gerbera', 'white', 612, 308, 0.93],
  ['alstroemeria', 'pink', 300, 255, 1.2],
  ['alstroemeria', 'pink', 345, 370, 1.02],
  ['gerbera', 'white', 838, 420, 1.0],
  ['alstroemeria', 'pink', 690, 455, 0.92],
  ['alstroemeria', 'pink', 405, 470, 0.92],
  ['alstroemeria', 'pink', 545, 430, 0.92],
  ['sprayRose', 'pink', 520, 655, 0.77],
  ['sprayRose', 'pink', 350, 525, 0.72],
  // front gerberas
  ['gerbera', 'white', 255, 492, 0.9],
  ['gerbera', 'white', 518, 563, 0.93],
  ['gerbera', 'white', 418, 627, 0.83],
  ['gerbera', 'white', 683, 590, 0.91],
];

/** Art box per shape: width, height and anchor y, used to find the anchor offset. */
const ART: Record<string, [number, number, number]> = {
  nandina: [180, 230, 226],
  delphinium: [110, 260, 255],
  alstroemeria: [190, 190, 182],
  sprayRose: [180, 180, 174],
};

const K = 1.46;
const IMG_TIE = { x: 515, y: 920 };

export function tutorialStems(): Stem[] {
  const tie = DEFAULT_TIE;
  return TRACE.map(([flowerId, colorId, ix, iy, scale], i) => {
    let x = tie.x + (ix - IMG_TIE.x) / K;
    let y = tie.y + (iy - IMG_TIE.y) / K;
    const art = ART[flowerId];
    if (art) {
      const [w, h, ay] = art;
      const off = ((ay - h / 2) * FLOWER_BY_ID[flowerId].size * scale) / w;
      const d = Math.hypot(tie.x - x, tie.y - y) || 1;
      x += ((tie.x - x) / d) * off;
      y += ((tie.y - y) / d) * off;
    }
    return { uid: i + 1, flowerId, colorId, x: Math.round(x), y: Math.round(y), scale, twist: 0 };
  });
}
