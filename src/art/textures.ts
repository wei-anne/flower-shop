import { Texture } from 'pixi.js';
import { FLOWERS, type FlowerDef } from '../data/flowers';
import { buildFlowerArt, svgDataUrl, type FlowerArt } from './flowerArt';

/** Supersampling factor for rasterised SVG art. */
export const ART_SCALE = 2;

export interface FlowerTexture {
  texture: Texture;
  art: Omit<FlowerArt, 'svg'>;
  /** Data URL of the 1x art, for DOM thumbnails. */
  url: string;
  /** Alpha mask at 1x art resolution for pixel-accurate picking. */
  alpha: Uint8ClampedArray;
}

const cache = new Map<string, FlowerTexture>();

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function build(def: FlowerDef, colorId: string): Promise<FlowerTexture> {
  const color = def.colors.find((c) => c.id === colorId) ?? def.colors[0];
  const art = buildFlowerArt(def, color, ART_SCALE);
  const img = await loadImage(svgDataUrl(art.svg));
  // Rasterise once to a canvas: gives both the GPU texture and an alpha mask.
  const canvas = document.createElement('canvas');
  canvas.width = art.width * ART_SCALE;
  canvas.height = art.height * ART_SCALE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const small = document.createElement('canvas');
  small.width = art.width;
  small.height = art.height;
  const sctx = small.getContext('2d', { willReadFrequently: true })!;
  sctx.drawImage(canvas, 0, 0, art.width, art.height);
  const data = sctx.getImageData(0, 0, art.width, art.height).data;
  const alpha = new Uint8ClampedArray(art.width * art.height);
  for (let i = 0; i < alpha.length; i++) alpha[i] = data[i * 4 + 3];
  const { svg: _svg, ...meta } = art;
  return {
    texture: Texture.from(canvas),
    art: meta,
    url: small.toDataURL('image/png'),
    alpha,
  };
}

export async function preloadFlowers(onProgress?: (done: number, total: number) => void): Promise<void> {
  const jobs: [FlowerDef, string][] = [];
  for (const f of FLOWERS) for (const c of f.colors) jobs.push([f, c.id]);
  let done = 0;
  await Promise.all(
    jobs.map(async ([f, cid]) => {
      cache.set(`${f.id}:${cid}`, await build(f, cid));
      onProgress?.(++done, jobs.length);
    }),
  );
}

export function flowerTexture(flowerId: string, colorId: string): FlowerTexture {
  const t = cache.get(`${flowerId}:${colorId}`);
  if (!t) throw new Error(`Texture not loaded: ${flowerId}:${colorId}`);
  return t;
}

export async function svgTexture(svg: string, scale = 1): Promise<Texture> {
  const img = await loadImage(svgDataUrl(svg));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return Texture.from(canvas);
}
