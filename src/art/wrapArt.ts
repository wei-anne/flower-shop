import type { RibbonDef, WrapDef } from '../data/wrapping';
import { Svg, fmt as F, type Stop } from './svg';

export interface BouquetBounds {
  minX: number;
  maxX: number;
  minY: number;
  tieX: number;
  tieY: number;
}

export const STAGE_W = 1920;
export const STAGE_H = 1080;

/** Paper fill + texture overlay for a given wrap style. */
function paper(s: Svg, w: WrapDef, y0: number, y1: number, shade = 0): { fill: string; overlay?: string; opacity: number } {
  const [base, hi, lo] = w.palette;
  const stops: Stop[] = [
    [0, hi],
    [0.55 - shade * 0.2, base],
    [1, lo],
  ];
  const fill = s.linear(0, y0, 0, y1, stops);
  let overlay: string | undefined;
  if (w.style === 'embossed') {
    const id = s.id('p');
    s.addDef(
      `<pattern id="${id}" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#000" fill-opacity="0.07"/><circle cx="5.5" cy="5.5" r="0.9" fill="#fff" fill-opacity="0.5"/></pattern>`,
    );
    overlay = `url(#${id})`;
  } else if (w.style === 'tissue') {
    const id = s.id('p');
    s.addDef(
      `<pattern id="${id}" width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="rotate(18)"><path d="M0 12C15 9 30 16 60 11M0 33C20 30 40 38 60 31M0 50C18 53 42 46 60 52" stroke="#fff" stroke-opacity="0.35" fill="none" stroke-width="1"/></pattern>`,
    );
    overlay = `url(#${id})`;
  } else if (w.style === 'lace') {
    const id = s.id('p');
    s.addDef(
      `<pattern id="${id}" width="64" height="64" patternUnits="userSpaceOnUse">` +
        `<g fill="none" stroke="#ffffff" stroke-opacity="0.85" stroke-width="1.1">` +
        `<circle cx="16" cy="16" r="4"/><path d="M16 8C19 11 19 13 16 12C13 13 13 11 16 8ZM24 16C21 19 19 19 20 16C19 13 21 13 24 16ZM16 24C13 21 13 19 16 20C19 19 19 21 16 24ZM8 16C11 13 13 13 12 16C13 19 11 19 8 16Z"/>` +
        `<path d="M22 22C30 30 36 34 44 36C50 38 54 44 52 50M44 36C46 30 52 28 56 30M36 44C32 48 34 54 38 56"/>` +
        `<circle cx="48" cy="48" r="2.4"/><circle cx="56" cy="30" r="1.6"/><circle cx="38" cy="56" r="1.6"/>` +
        `</g><g fill="#ffffff" fill-opacity="0.12"><circle cx="16" cy="16" r="7"/></g></pattern>`,
    );
    overlay = `url(#${id})`;
  } else if (w.style === 'cellophane') {
    const id = s.id('p');
    s.addDef(
      `<pattern id="${id}" width="180" height="180" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)"><rect x="20" width="10" height="180" fill="#fff" fill-opacity="0.35"/><rect x="42" width="3" height="180" fill="#fff" fill-opacity="0.5"/><rect x="120" width="22" height="180" fill="#fff" fill-opacity="0.12"/></pattern>`,
    );
    overlay = `url(#${id})`;
  } else if (w.style === 'frosted') {
    const id = s.id('p');
    s.addDef(
      `<pattern id="${id}" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#fff" fill-opacity="0.14"/><circle cx="1" cy="3" r="0.7" fill="#fff" fill-opacity="0.25"/></pattern>`,
    );
    overlay = `url(#${id})`;
  }
  return { fill, overlay, opacity: w.opacity };
}

interface Curl {
  /** Gradient axis across the sheet: dark at x1, lit toward the middle, shaded again at x2. */
  x1: number;
  x2: number;
  y: number;
}

function sheet(s: Svg, d: string, w: WrapDef, y0: number, y1: number, rimD: string, curl: Curl, shade = 0): void {
  const p = paper(s, w, y0, y1, shade);
  const clip = s.id('c');
  s.addDef(`<clipPath id="${clip}"><path d="${d}"/></clipPath>`);
  const dark = w.palette[2];
  const light = w.palette[1];
  const k = Math.max(0.45, w.opacity);
  // Each sheet casts its own shadow onto whatever lies behind it.
  s.open('g', { filter: s.shadow(5, 8, 0.32 * k) });
  s.open('g', { opacity: p.opacity });
  s.path(d, { fill: p.fill });
  if (p.overlay) s.path(d, { fill: p.overlay });
  s.close('g');
  s.close('g');
  s.open('g', { 'clip-path': `url(#${clip})` });
  // Curvature: paper bends, so light falls off toward the folds.
  s.path(d, {
    fill: s.linear(curl.x1, curl.y, curl.x2, curl.y, [
      [0, '#000', 0.16 * k],
      [0.25, '#000', 0.04 * k],
      [0.55, light, 0.28 * k],
      [0.85, '#000', 0.06 * k],
      [1, '#000', 0.2 * k],
    ]),
  });
  // Soft shade just inside the top edge, where the paper rolls over.
  s.path(rimD, { fill: 'none', stroke: dark, 'stroke-opacity': 0.22 * k, 'stroke-width': 18, transform: 'translate(0 9)' });
  s.path(rimD, { fill: 'none', stroke: light, 'stroke-opacity': 0.95, 'stroke-width': 5 });
  s.close('g');
  s.path(d, { fill: 'none', stroke: dark, 'stroke-opacity': w.style === 'cellophane' ? 0.6 : 0.35, 'stroke-width': 1.2, 'stroke-linejoin': 'round' });
  if (w.style === 'lace') {
    // Scalloped embroidered edge.
    s.path(rimD, { fill: 'none', stroke: '#ffffff', 'stroke-width': 7, 'stroke-dasharray': '0 11', 'stroke-linecap': 'round', 'stroke-opacity': 0.9 });
  }
}

export function wrapBackSvg(b: BouquetBounds, w: WrapDef): string {
  const s = new Svg(STAGE_W, STAGE_H);
  const { tieX: tx, tieY: ty } = b;
  const L = b.minX - 40;
  const R = b.maxX + 40;
  const top = Math.max(120, b.minY - 40);
  const h = ty - top;
  const cx = (L + R) / 2;
  // Left-back sheet: a tall cone leaning left, top edge sloping down to the right.
  const aTop = { x: L + 50, y: top };
  const aEnd = { x: cx + 70, y: top + h * 0.12 };
  const dA =
    `M${F(tx - 10)} ${F(ty + 30)}` +
    `C${F(tx - 120)} ${F(ty - h * 0.25)} ${F(L - 10)} ${F(top + h * 0.55)} ${F(L)} ${F(top + h * 0.3)}` +
    `Q${F(L + 4)} ${F(top + 30)} ${F(aTop.x)} ${F(aTop.y)}` +
    `C${F(aTop.x + 120)} ${F(top + 10)} ${F(aEnd.x - 80)} ${F(aEnd.y - 20)} ${F(aEnd.x)} ${F(aEnd.y)}` +
    `C${F(aEnd.x - 20)} ${F(ty - h * 0.4)} ${F(tx + 40)} ${F(ty - 60)} ${F(tx + 40)} ${F(ty + 30)}Z`;
  const rimA = `M${F(L)} ${F(top + h * 0.3)}Q${F(L + 4)} ${F(top + 30)} ${F(aTop.x)} ${F(aTop.y)}C${F(aTop.x + 120)} ${F(top + 10)} ${F(aEnd.x - 80)} ${F(aEnd.y - 20)} ${F(aEnd.x)} ${F(aEnd.y)}`;
  sheet(s, dA, w, top, ty + 30, rimA, { x1: L, x2: aEnd.x + 40, y: top + h * 0.4 });
  // Right-back sheet: lower, leaning right, curling outward at its corner.
  const bTop = { x: R - 30, y: top + h * 0.16 };
  const bStart = { x: cx - 60, y: top + h * 0.26 };
  const dB =
    `M${F(tx - 40)} ${F(ty + 30)}` +
    `C${F(tx - 50)} ${F(ty - 80)} ${F(bStart.x + 20)} ${F(ty - h * 0.45)} ${F(bStart.x)} ${F(bStart.y)}` +
    `C${F(bStart.x + 110)} ${F(bStart.y - 40)} ${F(bTop.x - 120)} ${F(bTop.y - 10)} ${F(bTop.x)} ${F(bTop.y)}` +
    `Q${F(R + 16)} ${F(bTop.y + 30)} ${F(R)} ${F(top + h * 0.45)}` +
    `C${F(R + 10)} ${F(ty - h * 0.2)} ${F(tx + 120)} ${F(ty - 60)} ${F(tx + 20)} ${F(ty + 30)}Z`;
  const rimB = `M${F(bStart.x)} ${F(bStart.y)}C${F(bStart.x + 110)} ${F(bStart.y - 40)} ${F(bTop.x - 120)} ${F(bTop.y - 10)} ${F(bTop.x)} ${F(bTop.y)}Q${F(R + 16)} ${F(bTop.y + 30)} ${F(R)} ${F(top + h * 0.45)}`;
  sheet(s, dB, w, top, ty + 30, rimB, { x1: R, x2: bStart.x - 40, y: top + h * 0.4 }, 1);
  return s.toString();
}

export function wrapFrontSvg(b: BouquetBounds, w: WrapDef, r: RibbonDef): string {
  const s = new Svg(STAGE_W, STAGE_H);
  const { tieX: tx, tieY: ty } = b;
  const halfW = Math.max(150, (b.maxX - b.minX) / 2);
  const L = tx - halfW * 0.82;
  const R = tx + halfW * 0.82;
  // Sleeve below the tie.
  const dS = `M${F(tx - 78)} ${F(ty + 10)}C${F(tx - 70)} ${F(ty + 120)} ${F(tx - 58)} ${F(ty + 200)} ${F(tx - 50)} ${F(ty + 262)}Q${F(tx)} ${F(ty + 276)} ${F(tx + 50)} ${F(ty + 262)}C${F(tx + 58)} ${F(ty + 200)} ${F(tx + 70)} ${F(ty + 120)} ${F(tx + 78)} ${F(ty + 10)}Z`;
  sheet(s, dS, w, ty, ty + 270, `M${F(tx - 50)} ${F(ty + 262)}Q${F(tx)} ${F(ty + 276)} ${F(tx + 50)} ${F(ty + 262)}`, { x1: tx - 80, x2: tx + 80, y: ty + 100 }, 1);
  for (const k of [-30, 8, 34]) {
    s.path(`M${F(tx + k)} ${F(ty + 20)}Q${F(tx + k * 0.8 + 6)} ${F(ty + 140)} ${F(tx + k * 0.6)} ${F(ty + 258)}`, {
      stroke: w.palette[2], 'stroke-opacity': 0.4, 'stroke-width': 2, fill: 'none',
    });
  }
  // Front-left fold.
  const dL =
    `M${F(tx + 40)} ${F(ty + 60)}` +
    `C${F(tx - 30)} ${F(ty + 10)} ${F(L - 10)} ${F(ty - 70)} ${F(L - 30)} ${F(ty - 170)}` +
    `C${F(L + 60)} ${F(ty - 150)} ${F(tx - 20)} ${F(ty - 120)} ${F(tx + 60)} ${F(ty - 70)}` +
    `C${F(tx + 40)} ${F(ty - 20)} ${F(tx + 50)} ${F(ty + 20)} ${F(tx + 60)} ${F(ty + 60)}Z`;
  sheet(s, dL, w, ty - 170, ty + 60, `M${F(L - 30)} ${F(ty - 170)}C${F(L + 60)} ${F(ty - 150)} ${F(tx - 20)} ${F(ty - 120)} ${F(tx + 60)} ${F(ty - 70)}`, { x1: L - 30, x2: tx + 60, y: ty - 60 });
  // Front-right fold, taller, crossing over.
  const dR =
    `M${F(tx - 50)} ${F(ty + 64)}` +
    `C${F(tx + 20)} ${F(ty + 20)} ${F(R)} ${F(ty - 90)} ${F(R + 30)} ${F(ty - 230)}` +
    `C${F(R - 70)} ${F(ty - 190)} ${F(tx + 30)} ${F(ty - 150)} ${F(tx - 60)} ${F(ty - 80)}` +
    `C${F(tx - 40)} ${F(ty - 30)} ${F(tx - 60)} ${F(ty + 20)} ${F(tx - 70)} ${F(ty + 64)}Z`;
  sheet(s, dR, w, ty - 230, ty + 64, `M${F(R + 30)} ${F(ty - 230)}C${F(R - 70)} ${F(ty - 190)} ${F(tx + 30)} ${F(ty - 150)} ${F(tx - 60)} ${F(ty - 80)}`, { x1: R + 30, x2: tx - 60, y: ty - 80 }, 0.5);
  ribbon(s, tx, ty + 48, r);
  return s.toString();
}

function ribbon(s: Svg, x: number, y: number, r: RibbonDef): void {
  const [base, hi, lo] = r.palette;
  const thin = r.style === 'thin';
  const k = thin ? 0.65 : r.style === 'organza' ? 1.25 : 1;
  const opacity = r.style === 'organza' ? 0.62 : 1;
  const sheen = s.linear(x - 90 * k, y - 50, x + 90 * k, y + 50, [[0, lo], [0.35, hi], [0.6, base], [1, lo]]);
  let lacePattern: string | undefined;
  if (r.style === 'lace') {
    const id = s.id('p');
    s.addDef(
      `<pattern id="${id}" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="2.4" fill="none" stroke="${lo}" stroke-width="1"/><circle cx="0" cy="0" r="1.2" fill="${lo}"/><circle cx="12" cy="12" r="1.2" fill="${lo}"/></pattern>`,
    );
    lacePattern = `url(#${id})`;
  }
  const band = thin ? 5 : 14;
  s.open('g', { filter: s.shadow(3, 4, 0.4), opacity });
  // Wrap band around the sleeve.
  s.path(`M${F(x - 72)} ${F(y - band)}Q${F(x)} ${F(y - band + 10)} ${F(x + 72)} ${F(y - band)}L${F(x + 70)} ${F(y + band)}Q${F(x)} ${F(y + band + 10)} ${F(x - 70)} ${F(y + band)}Z`, { fill: sheen });
  // Tails.
  const tail = (dir: number, len: number) => {
    const w0 = thin ? 4 : 13;
    const ex = x + dir * 40 * k;
    const ey = y + len;
    return `M${F(x - w0 / 2)} ${F(y)}C${F(x + dir * 30)} ${F(y + len * 0.35)} ${F(ex - dir * 40)} ${F(y + len * 0.65)} ${F(ex)} ${F(ey)}L${F(ex + w0 * 0.9)} ${F(ey - 10)}C${F(ex - dir * 30 + w0)} ${F(y + len * 0.65)} ${F(x + dir * 30 + w0)} ${F(y + len * 0.35)} ${F(x + w0 / 2)} ${F(y)}Z`;
  };
  for (const [dir, len] of [[-1, thin ? 290 : 230], [1, thin ? 250 : 200]] as const) {
    const d = tail(dir, len);
    s.path(d, { fill: sheen });
    if (lacePattern) s.path(d, { fill: lacePattern });
  }
  // Loops.
  for (const dir of [-1, 1]) {
    const lw = 86 * k, lh = (thin ? 30 : 44) * k;
    const d = `M${F(x)} ${F(y)}C${F(x + dir * lw * 0.4)} ${F(y - lh * 1.3)} ${F(x + dir * lw * 1.1)} ${F(y - lh * 1.1)} ${F(x + dir * lw)} ${F(y - lh * 0.1)}C${F(x + dir * lw * 0.95)} ${F(y + lh * 0.7)} ${F(x + dir * lw * 0.4)} ${F(y + lh * 0.6)} ${F(x)} ${F(y)}Z`;
    s.path(d, { fill: sheen, stroke: lo, 'stroke-opacity': 0.5, 'stroke-width': 1 });
    if (lacePattern) s.path(d, { fill: lacePattern });
    if (!thin) {
      s.path(`M${F(x + dir * 10)} ${F(y - 4)}C${F(x + dir * lw * 0.4)} ${F(y - lh * 0.8)} ${F(x + dir * lw * 0.8)} ${F(y - lh * 0.7)} ${F(x + dir * lw * 0.9)} ${F(y - lh * 0.1)}`, {
        fill: 'none', stroke: hi, 'stroke-opacity': 0.8, 'stroke-width': 2, 'stroke-linecap': 'round',
      });
    }
  }
  s.ellipse(x, y, thin ? 7 : 15, thin ? 7 : 13, { fill: s.radial(x - 3, y - 3, 16, [[0, hi], [0.6, base], [1, lo]]) });
  s.close('g');
}
