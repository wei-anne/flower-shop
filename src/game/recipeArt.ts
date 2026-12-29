import { Rectangle, type Application } from 'pixi.js';
import { Bouquet, DEFAULT_TIE, type Stem } from '../workbench/bouquet';
import { BouquetView } from '../workbench/BouquetView';

/**
 * The tutorial's example bouquet, laid out after the reference photo
 * (chainsawman2): a dense dome of nine white gerberas with pink
 * alstroemeria and spray roses tucked between them, small light-blue
 * delphinium sprigs, and nandina reaching out at the sides and top.
 * Positions are in photo pixels (1000×1000) and mapped onto the stage.
 */
const PHOTO: [string, string, number, number, number?][] = [
  // greenery, back-most
  ['nandina', 'green', 215, 200, 1.05],
  ['nandina', 'green', 610, 140, 1.05],
  ['nandina', 'green', 840, 350, 1],
  ['nandina', 'green', 130, 410, 1],
  ['nandina', 'green', 330, 175, 0.9],
  // fillers tucked behind the gerberas
  ['alstroemeria', 'pink', 300, 255, 1.3],
  ['alstroemeria', 'pink', 470, 205, 1.2],
  ['alstroemeria', 'pink', 745, 440, 1.2],
  ['delphinium', 'lightblue', 235, 330, 0.9],
  ['delphinium', 'lightblue', 625, 280, 0.9],
  ['delphinium', 'lightblue', 705, 490, 0.85],
  ['delphinium', 'lightblue', 300, 570, 0.6],
  // white gerberas
  ['gerbera', 'white', 400, 245, 1],
  ['gerbera', 'white', 655, 260, 1],
  ['gerbera', 'white', 520, 325, 1.1],
  ['gerbera', 'white', 270, 465, 1.05],
  ['gerbera', 'white', 435, 380, 1],
  ['gerbera', 'white', 680, 385, 1.05],
  ['gerbera', 'white', 480, 515, 1.1],
  ['gerbera', 'white', 380, 575, 1],
  ['gerbera', 'white', 590, 585, 1.05],
  // pink blooms that sit over the gerbera edges, as in the photo
  ['alstroemeria', 'pink', 350, 350, 1.3],
  ['alstroemeria', 'pink', 600, 455, 1.3],
  ['sprayRose', 'pink', 495, 625, 1.2],
  ['sprayRose', 'pink', 665, 635, 1.1],
];

export function recipeStems(): Stem[] {
  return PHOTO.map(([flowerId, colorId, px, py, scale], i) => ({
    uid: i + 1,
    flowerId,
    colorId,
    x: DEFAULT_TIE.x + (px - 490) * 1.0,
    y: 250 + (py - 140) * 0.72,
    scale: scale ?? 1,
    twist: (((i * 53) % 11) / 11 - 0.5) * 0.5,
  }));
}

let cached: Promise<string> | null = null;

/** Renders the wrapped example bouquet once and returns it as a PNG data URL. */
export function recipeImage(app: Application): Promise<string> {
  cached ??= (async () => {
    const bouquet = new Bouquet(DEFAULT_TIE);
    const view = new BouquetView(bouquet, DEFAULT_TIE, app.renderer);
    bouquet.load(recipeStems());
    await view.setWrapping('matte_white', 'ribbon_white');
    const b = view.bounds();
    const pad = 40;
    const x = Math.max(0, b.minX - pad);
    const y = Math.max(0, b.minY - pad);
    const frame = new Rectangle(x, y, Math.min(1920, b.maxX + pad) - x, Math.min(1080, b.tieY + 300) - y);
    const url = await app.renderer.extract.base64({ target: view.root, frame, resolution: 0.75 });
    view.root.destroy({ children: true });
    return url;
  })();
  return cached;
}
