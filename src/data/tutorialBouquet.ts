import type { Stem } from '../workbench/bouquet';

/**
 * The shop owner's demonstration 鏈鋸人花束: the player's own in-game
 * arrangement, exported from a saved work. Array order is layer order
 * (back first). Coordinates are stage px around the default tie.
 *
 * Each entry is [flower, colour, x, y, scale, twist].
 */
const DEMO: [string, string, number, number, number, number][] = [
  ['nandina', 'green', 779.8, 382.5, 0.856, 0],
  ['delphinium', 'lightblue', 799.8, 499.8, 0.69, 0],
  ['nandina', 'green', 1062.1, 372.7, 0.905, 0],
  ['alstroemeria', 'pink', 965.0, 359.4, 0.85, 0],
  ['alstroemeria', 'pink', 1084.1, 374.1, 0.82, 0],
  ['gerbera', 'white', 887.5, 294.6, 0.856, 0],
  ['gerbera', 'white', 1174.8, 360.8, 0.77, 0],
  ['delphinium', 'lightblue', 1079, 475, 0.98, 0],
  ['gerbera', 'white', 925.5, 390.6, 0.878, 0],
  ['delphinium', 'lightblue', 823.4, 473.3, 0.817, -0.207],
  ['gerbera', 'white', 1026, 381, 0.93, 0],
  ['alstroemeria', 'pink', 962.4, 530.1, 0.963, 0],
  ['alstroemeria', 'pink', 837.6, 559.6, 0.747, 0.031],
  ['alstroemeria', 'pink', 826.2, 405.4, 1.213, 0],
  ['sprayRose', 'pink', 984.3, 672.3, 0.991, 0],
  ['alstroemeria', 'pink', 857.3, 465.5, 1.349, 0],
  ['alstroemeria', 'pink', 894.3, 542.6, 1.163, 0],
  ['sprayRose', 'pink', 939.9, 671.6, 1.229, 0],
  ['gerbera', 'white', 762.0, 490.4, 0.9, 0],
  ['gerbera', 'white', 869.2, 578.8, 0.83, 0],
  ['delphinium', 'lightblue', 1096.8, 496.6, 0.678, 0.125],
  ['gerbera', 'white', 1168.0, 476.2, 1.018, 0],
  ['alstroemeria', 'pink', 1035.7, 571.8, 1.235, 0],
  ['gerbera', 'white', 1080.6, 577.6, 0.937, 0],
  ['gerbera', 'white', 967.5, 549.3, 1.033, 0],
];

export function tutorialStems(): Stem[] {
  return DEMO.map(([flowerId, colorId, x, y, scale, twist], i) => ({
    uid: i + 1, flowerId, colorId, x, y, scale, twist,
  }));
}
