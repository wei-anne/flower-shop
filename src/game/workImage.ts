import type { Renderer } from 'pixi.js';
import { Bouquet, DEFAULT_TIE } from '../workbench/bouquet';
import { BouquetView } from '../workbench/BouquetView';
import type { Work } from '../state/profile';
import { LITE } from '../ui/dom';

const cache = new Map<string, Promise<string>>();

/**
 * Renders a saved work (stems, wrapping and ribbon) off screen into a PNG data
 * URL, framed around the bouquet. Cached per work id for the session.
 */
export function workImage(renderer: Renderer, work: Work): Promise<string> {
  let p = cache.get(work.id);
  if (!p) {
    p = render(renderer, work);
    cache.set(work.id, p);
  }
  return p;
}

export function forgetWorkImage(id: string): void {
  cache.delete(id);
}

async function render(renderer: Renderer, work: Work): Promise<string> {
  const bouquet = new Bouquet(DEFAULT_TIE);
  const view = new BouquetView(bouquet, DEFAULT_TIE, renderer);
  bouquet.load(work.stems.map((s) => ({ ...s })));
  view.sync();
  await view.setWrapping(work.wrapId, work.ribbonId);
  const canvas = renderer.extract.canvas({ target: view.root, resolution: LITE ? 0.5 : 0.75 }) as HTMLCanvasElement;
  view.destroy();
  const url = trimmed(canvas);
  canvas.width = canvas.height = 0; // release the full-stage bitmap now (iOS keeps canvases alive)
  return url;
}

/** Crops away fully transparent margins (the wrap textures span the whole stage). */
function trimmed(src: HTMLCanvasElement): string {
  const { width: w, height: h } = src;
  const data = src.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 8) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return src.toDataURL('image/png');
  const pad = 8;
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
  x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
  const out = document.createElement('canvas');
  out.width = x1 - x0 + 1;
  out.height = y1 - y0 + 1;
  out.getContext('2d')!.drawImage(src, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  const url = out.toDataURL('image/png');
  out.width = out.height = 0;
  return url;
}
