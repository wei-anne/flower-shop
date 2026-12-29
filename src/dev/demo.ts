import type { Stem } from '../workbench/bouquet';

/** A pre-arranged version of the tutorial bouquet, used for dev previews. */
export function demoStems(): Stem[] {
  const raw: [string, string, number, number][] = [
    ['nandina', 'green', 640, 420],
    ['nandina', 'green', 1270, 400],
    ['nandina', 'green', 960, 250],
    ['delphinium', 'lightblue', 760, 330],
    ['delphinium', 'lightblue', 1160, 300],
    ['alstroemeria', 'pink', 820, 470],
    ['alstroemeria', 'pink', 1110, 440],
    ['sprayRose', 'pink', 980, 380],
    ['sprayRose', 'pink', 720, 560],
    ['gerbera', 'white', 870, 360],
    ['gerbera', 'white', 1060, 330],
    ['gerbera', 'white', 960, 470],
    ['gerbera', 'white', 1180, 520],
    ['gerbera', 'white', 780, 600],
    ['alstroemeria', 'pink', 1000, 600],
  ];
  return raw.map(([flowerId, colorId, x, y], i) => ({
    uid: i + 1, flowerId, colorId, x, y,
    scale: 0.95 + ((i * 37) % 10) / 100,
    twist: (((i * 53) % 11) / 11 - 0.5) * 0.5,
  }));
}
