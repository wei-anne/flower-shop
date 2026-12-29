import type { Stem } from '../workbench/bouquet';

/**
 * The shop owner's demonstration 鏈鋸人花束: the player's own in-game
 * arrangement, exported from a saved work. Array order is layer order
 * (back first). Coordinates are stage px around the default tie.
 *
 * Each entry is [flower, colour, x, y, scale, twist].
 */
const DEMO: [string, string, number, number, number, number][] = [
  ['gerbera', 'white', 947.3, 333.7, 0.96, -0.168],
  ['alstroemeria', 'pink', 883.2, 391.6, 1.012, 0.12],
  ['gerbera', 'white', 1066.1, 472.0, 0.966, 0.103],
  ['nandina', 'green', 816.8, 411.5, 0.947, -0.071],
  ['alstroemeria', 'pink', 981.2, 628.3, 0.979, -0.066],
  ['nandina', 'green', 1042.4, 387.3, 0.997, 0.036],
  ['gerbera', 'white', 809.3, 397.4, 1.047, -0.108],
  ['gerbera', 'white', 1058.2, 356.9, 0.991, -0.09],
  ['sprayRose', 'pink', 927.2, 432.2, 0.931, -0.127],
  ['nandina', 'green', 840.2, 584.5, 1.004, -0.063],
  ['gerbera', 'white', 906.2, 507.9, 0.951, -0.024],
  ['delphinium', 'lightblue', 818.4, 547.5, 0.863, 0.119],
  ['alstroemeria', 'pink', 940.9, 537.4, 1.5, -0.185],
  ['sprayRose', 'pink', 848.3, 536.7, 0.944, 0.188],
  ['delphinium', 'lightblue', 1096.1, 437.0, 0.959, 0.205],
  ['sprayRose', 'pink', 995.9, 472.5, 0.948, 0.222],
  ['gerbera', 'white', 995.5, 478.2, 0.978, 0.151],
  ['gerbera', 'white', 1153.0, 432.6, 1.021, 0.054],
  ['alstroemeria', 'pink', 1060.8, 565.9, 0.933, 0.033],
  ['delphinium', 'lightblue', 1059.6, 633.0, 0.72, -0.001],
];

export function tutorialStems(): Stem[] {
  return DEMO.map(([flowerId, colorId, x, y, scale, twist], i) => ({
    uid: i + 1, flowerId, colorId, x, y, scale, twist,
  }));
}
