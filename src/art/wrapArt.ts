import type { RibbonDef, WrapDef } from '../data/wrapping';
import { Svg, fmt as F } from './svg';

export interface BouquetBounds {
  minX: number;
  maxX: number;
  minY: number;
  tieX: number;
  tieY: number;
}

export const STAGE_W = 1920;
export const STAGE_H = 1080;

// ---------------------------------------------------------------- colour helpers

function hex(c: string): [number, number, number] {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a: string, b: string, t: number): string {
  const A = hex(a), B = hex(b);
  const k = Math.min(1, Math.max(0, t));
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * k));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}

function luminance(c: string): number {
  const [r, g, b] = hex(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/**
 * Shadow tone for a paper: never neutral black on light paper (that reads as
 * dirt), but a deeper, slightly warm version of the paper's own shadow colour.
 */
function shadowTone(w: { palette: [string, string, string] }): string {
  const lo = w.palette[2];
  return luminance(w.palette[0]) < 0.35 ? '#000000' : mix(lo, '#5b4a36', 0.45);
}

// ---------------------------------------------------------------- paper

interface Sheet {
  d: string;
  /** Top (free) edge of the sheet, where the paper rolls over. */
  rim: string;
  /** Curvature axis: shaded at x1, lit through the middle, shaded toward x2. */
  curl: { x1: number; x2: number; y: number };
  /** Soft creases, each from (x0,y0) to (x1,y1) with a bend control offset. */
  creases: [number, number, number, number, number][];
  y0: number;
  y1: number;
  /** 0..1, slightly deepens the whole sheet (sheets further back). */
  shade?: number;
}

function paperPattern(s: Svg, w: WrapDef): string | undefined {
  const id = s.id('p');
  const lo = w.palette[2];
  switch (w.style) {
    case 'embossed':
      s.addDef(
        `<pattern id="${id}" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1.3" fill="${lo}" fill-opacity="0.22"/><circle cx="2" cy="2" r="1" fill="#fff" fill-opacity="0.7"/><circle cx="7" cy="7" r="1.3" fill="${lo}" fill-opacity="0.22"/><circle cx="6.5" cy="6.5" r="1" fill="#fff" fill-opacity="0.7"/></pattern>`,
      );
      return `url(#${id})`;
    case 'tissue':
      s.addDef(
        `<pattern id="${id}" width="90" height="90" patternUnits="userSpaceOnUse" patternTransform="rotate(18)"><path d="M0 14C20 10 45 19 90 12M0 40C30 36 60 46 90 38M0 70C26 74 62 64 90 72" stroke="#fff" stroke-opacity="0.45" fill="none" stroke-width="1.2"/><path d="M0 26C24 23 50 30 90 25M0 56C30 59 58 52 90 57" stroke="${lo}" stroke-opacity="0.18" fill="none" stroke-width="1"/></pattern>`,
      );
      return `url(#${id})`;
    case 'lace':
      s.addDef(
        `<pattern id="${id}" width="64" height="64" patternUnits="userSpaceOnUse">` +
          `<g fill="none" stroke="#ffffff" stroke-opacity="0.9" stroke-width="1.1">` +
          `<circle cx="16" cy="16" r="4"/><path d="M16 8C19 11 19 13 16 12C13 13 13 11 16 8ZM24 16C21 19 19 19 20 16C19 13 21 13 24 16ZM16 24C13 21 13 19 16 20C19 19 19 21 16 24ZM8 16C11 13 13 13 12 16C13 19 11 19 8 16Z"/>` +
          `<path d="M22 22C30 30 36 34 44 36C50 38 54 44 52 50M44 36C46 30 52 28 56 30M36 44C32 48 34 54 38 56"/>` +
          `<circle cx="48" cy="48" r="2.4"/><circle cx="56" cy="30" r="1.6"/><circle cx="38" cy="56" r="1.6"/>` +
          `</g><g fill="#ffffff" fill-opacity="0.14"><circle cx="16" cy="16" r="7"/></g></pattern>`,
      );
      return `url(#${id})`;
    case 'cellophane':
      s.addDef(
        `<pattern id="${id}" width="220" height="220" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)"><rect x="20" width="14" height="220" fill="#fff" fill-opacity="0.3"/><rect x="44" width="3" height="220" fill="#fff" fill-opacity="0.55"/><rect x="140" width="30" height="220" fill="#fff" fill-opacity="0.1"/></pattern>`,
      );
      return `url(#${id})`;
    case 'frosted':
      s.addDef(
        `<pattern id="${id}" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#fff" fill-opacity="0.16"/><circle cx="1" cy="3" r="0.7" fill="#fff" fill-opacity="0.3"/></pattern>`,
      );
      return `url(#${id})`;
    default:
      return undefined;
  }
}

/** Multiply-blended paper grain: fine fibres plus gentle large-scale mottling. */
function grainFilter(s: Svg, seed: number): string {
  const id = s.id('n');
  s.addDef(
    `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
      `<feTurbulence type="fractalNoise" baseFrequency="0.85 0.55" numOctaves="2" seed="${seed}" result="fine"/>` +
      `<feColorMatrix in="fine" type="saturate" values="0" result="fg"/>` +
      `<feComponentTransfer in="fg" result="fibres"><feFuncR type="linear" slope="0.16" intercept="0.86"/><feFuncG type="linear" slope="0.16" intercept="0.86"/><feFuncB type="linear" slope="0.16" intercept="0.86"/><feFuncA type="linear" slope="0" intercept="1"/></feComponentTransfer>` +
      `<feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="2" seed="${seed + 7}" result="big"/>` +
      `<feColorMatrix in="big" type="saturate" values="0" result="bg"/>` +
      `<feComponentTransfer in="bg" result="mottle"><feFuncR type="linear" slope="0.14" intercept="0.9"/><feFuncG type="linear" slope="0.14" intercept="0.9"/><feFuncB type="linear" slope="0.14" intercept="0.9"/><feFuncA type="linear" slope="0" intercept="1"/></feComponentTransfer>` +
      `<feBlend in="fibres" in2="mottle" mode="multiply"/>` +
      `</filter>`,
  );
  return `url(#${id})`;
}

function drawSheet(s: Svg, sh: Sheet, w: WrapDef): void {
  const [base, hi, lo] = w.palette;
  const tone = shadowTone(w);
  const dark = luminance(base) < 0.35;
  const k = Math.max(0.4, w.opacity);
  const clip = s.id('c');
  s.addDef(`<clipPath id="${clip}"><path d="${sh.d}"/></clipPath>`);

  // Cast shadow onto whatever lies behind, in the paper's own shadow tone.
  s.path(sh.d, {
    fill: tone,
    'fill-opacity': (dark ? 0.45 : 0.2) * k,
    transform: 'translate(4 9)',
    filter: s.blur(9),
  });

  // Body: top lit, deepening toward the gathered base.
  const body = s.linear(0, sh.y0, 0, sh.y1, [
    [0, mix(base, hi, 0.7)],
    [0.5, mix(base, lo, (sh.shade ?? 0) * 0.25)],
    [1, mix(base, lo, 0.55 + (sh.shade ?? 0) * 0.2)],
  ]);
  s.open('g', { opacity: w.opacity });
  s.path(sh.d, { fill: body });
  const pat = paperPattern(s, w);
  if (pat) s.path(sh.d, { fill: pat });
  s.close('g');

  s.open('g', { 'clip-path': `url(#${clip})` });
  // Curvature: paper bends, light falls off toward both folds.
  s.path(sh.d, {
    fill: s.linear(sh.curl.x1, sh.curl.y, sh.curl.x2, sh.curl.y, [
      [0, tone, 0.2 * k],
      [0.22, tone, 0.05 * k],
      [0.5, hi, 0.35 * k],
      [0.78, tone, 0.04 * k],
      [1, tone, 0.18 * k],
    ]),
  });
  // Creases: a soft shadow valley with a crisp highlight ridge beside it.
  const blur = s.blur(3.5);
  for (const [x0, y0, x1, y1, bend] of sh.creases) {
    const mx = (x0 + x1) / 2 + bend;
    const my = (y0 + y1) / 2;
    const d = `M${F(x0)} ${F(y0)}Q${F(mx)} ${F(my)} ${F(x1)} ${F(y1)}`;
    s.path(d, { fill: 'none', stroke: tone, 'stroke-opacity': 0.16 * k, 'stroke-width': 12, 'stroke-linecap': 'round', filter: blur });
    s.path(d, { fill: 'none', stroke: hi, 'stroke-opacity': 0.6 * k, 'stroke-width': 1.6, 'stroke-linecap': 'round', transform: 'translate(-3 0)' });
  }
  // Rolled top edge: soft shade under the roll, bright lip on top.
  s.path(sh.rim, { fill: 'none', stroke: tone, 'stroke-opacity': 0.16 * k, 'stroke-width': 16, transform: 'translate(0 10)', filter: s.blur(5) });
  s.path(sh.rim, { fill: 'none', stroke: hi, 'stroke-opacity': 0.9, 'stroke-width': 3, 'stroke-linecap': 'round', transform: 'translate(0 2)' });
  s.close('g');

  // Fine outline so overlapping sheets separate cleanly.
  s.path(sh.d, {
    fill: 'none',
    stroke: dark ? hi : lo,
    'stroke-opacity': w.style === 'cellophane' ? 0.7 : dark ? 0.35 : 0.45,
    'stroke-width': 1.1,
    'stroke-linejoin': 'round',
  });
  if (w.style === 'lace') {
    s.path(sh.rim, { fill: 'none', stroke: '#ffffff', 'stroke-width': 8, 'stroke-dasharray': '0 12', 'stroke-linecap': 'round', 'stroke-opacity': 0.95 });
  }
}

/** Applies grain once over the union of all sheets (cheaper than per sheet). */
function drawGrain(s: Svg, sheets: Sheet[], w: WrapDef, seed: number): void {
  if (w.style === 'cellophane') return;
  const clip = s.id('c');
  s.addDef(`<clipPath id="${clip}">${sheets.map((sh) => `<path d="${sh.d}"/>`).join('')}</clipPath>`);
  s.raw(
    `<g clip-path="url(#${clip})" style="mix-blend-mode:multiply" opacity="${F(w.opacity * (luminance(w.palette[0]) < 0.35 ? 0.5 : 1))}"><rect x="0" y="0" width="${STAGE_W}" height="${STAGE_H}" filter="${grainFilter(s, seed)}"/></g>`,
  );
}

/** Scale a path around a point and rotate it slightly: used for inner paper layers. */
function layerTransform(cx: number, cy: number, scale: number, deg: number): string {
  return `translate(${F(cx)} ${F(cy)}) rotate(${F(deg)}) scale(${F(scale)}) translate(${F(-cx)} ${F(-cy)})`;
}

// ---------------------------------------------------------------- back sheets

export function wrapBackSvg(b: BouquetBounds, w: WrapDef): string {
  const s = new Svg(STAGE_W, STAGE_H);
  const { tieX: tx, tieY: ty } = b;
  const L = b.minX - 40;
  const R = b.maxX + 40;
  const top = Math.max(120, b.minY - 40);
  const h = ty - top;
  const cx = (L + R) / 2;

  const aTop = { x: L + 50, y: top };
  const aEnd = { x: cx + 70, y: top + h * 0.12 };
  const A: Sheet = {
    d:
      `M${F(tx - 10)} ${F(ty + 30)}` +
      `C${F(tx - 120)} ${F(ty - h * 0.25)} ${F(L - 10)} ${F(top + h * 0.55)} ${F(L)} ${F(top + h * 0.3)}` +
      `Q${F(L + 4)} ${F(top + 30)} ${F(aTop.x)} ${F(aTop.y)}` +
      `C${F(aTop.x + 120)} ${F(top + 10)} ${F(aEnd.x - 80)} ${F(aEnd.y - 20)} ${F(aEnd.x)} ${F(aEnd.y)}` +
      // Rounded tip: the paper edge rolls over instead of ending in a cut corner.
      `Q${F(aEnd.x + 34)} ${F(aEnd.y + 12)} ${F(aEnd.x + 22)} ${F(aEnd.y + 70)}` +
      `C${F(aEnd.x + 4)} ${F(ty - h * 0.4)} ${F(tx + 40)} ${F(ty - 60)} ${F(tx + 40)} ${F(ty + 30)}Z`,
    rim: `M${F(L)} ${F(top + h * 0.3)}Q${F(L + 4)} ${F(top + 30)} ${F(aTop.x)} ${F(aTop.y)}C${F(aTop.x + 120)} ${F(top + 10)} ${F(aEnd.x - 80)} ${F(aEnd.y - 20)} ${F(aEnd.x)} ${F(aEnd.y)}Q${F(aEnd.x + 34)} ${F(aEnd.y + 12)} ${F(aEnd.x + 22)} ${F(aEnd.y + 70)}`,
    curl: { x1: L, x2: aEnd.x + 40, y: top + h * 0.4 },
    creases: [
      [tx - 6, ty + 10, L + 70, top + 40, -30],
      [tx + 10, ty, (aTop.x + aEnd.x) / 2 + 20, top + 30, 20],
    ],
    y0: top,
    y1: ty + 30,
  };

  const bTop = { x: R - 30, y: top + h * 0.16 };
  const bStart = { x: cx - 60, y: top + h * 0.26 };
  const B: Sheet = {
    d:
      `M${F(tx - 40)} ${F(ty + 30)}` +
      `C${F(tx - 50)} ${F(ty - 80)} ${F(bStart.x - 10)} ${F(ty - h * 0.45)} ${F(bStart.x - 16)} ${F(bStart.y + 64)}` +
      `Q${F(bStart.x - 26)} ${F(bStart.y + 10)} ${F(bStart.x)} ${F(bStart.y)}` +
      `C${F(bStart.x + 110)} ${F(bStart.y - 40)} ${F(bTop.x - 120)} ${F(bTop.y - 10)} ${F(bTop.x)} ${F(bTop.y)}` +
      `Q${F(R + 16)} ${F(bTop.y + 30)} ${F(R)} ${F(top + h * 0.45)}` +
      `C${F(R + 10)} ${F(ty - h * 0.2)} ${F(tx + 120)} ${F(ty - 60)} ${F(tx + 20)} ${F(ty + 30)}Z`,
    rim: `M${F(bStart.x - 16)} ${F(bStart.y + 64)}Q${F(bStart.x - 26)} ${F(bStart.y + 10)} ${F(bStart.x)} ${F(bStart.y)}C${F(bStart.x + 110)} ${F(bStart.y - 40)} ${F(bTop.x - 120)} ${F(bTop.y - 10)} ${F(bTop.x)} ${F(bTop.y)}Q${F(R + 16)} ${F(bTop.y + 30)} ${F(R)} ${F(top + h * 0.45)}`,
    curl: { x1: R, x2: bStart.x - 40, y: top + h * 0.4 },
    creases: [
      [tx, ty + 10, R - 60, bTop.y + 30, 34],
      [tx - 10, ty, (bStart.x + bTop.x) / 2, bStart.y - 10, -16],
    ],
    y0: top,
    y1: ty + 30,
    shade: 0.6,
  };

  // Inner layers peeking out behind each sheet: a second paper, slightly
  // larger and turned, so the wrap reads as layered rather than one flat cut.
  const innerA: Sheet = { ...A, creases: [], shade: 0.9, d: A.d, rim: A.rim };
  const innerB: Sheet = { ...B, creases: [], shade: 1, d: B.d, rim: B.rim };
  s.open('g', { transform: layerTransform(tx, ty + 30, 1.05, -4) });
  drawSheet(s, innerA, w);
  s.close('g');
  s.open('g', { transform: layerTransform(tx, ty + 30, 1.04, 4) });
  drawSheet(s, innerB, w);
  s.close('g');
  drawSheet(s, A, w);
  drawSheet(s, B, w);
  drawGrain(s, [A, B], w, 11);
  return s.toString();
}

// ---------------------------------------------------------------- front sheets

export function wrapFrontSvg(b: BouquetBounds, w: WrapDef, r: RibbonDef): string {
  const s = new Svg(STAGE_W, STAGE_H);
  const { tieX: tx, tieY: ty } = b;
  const halfW = Math.max(150, (b.maxX - b.minX) / 2);
  const L = tx - halfW * 0.82;
  const R = tx + halfW * 0.82;

  const sleeve: Sheet = {
    d: `M${F(tx - 78)} ${F(ty + 10)}C${F(tx - 70)} ${F(ty + 120)} ${F(tx - 58)} ${F(ty + 200)} ${F(tx - 50)} ${F(ty + 262)}Q${F(tx)} ${F(ty + 276)} ${F(tx + 50)} ${F(ty + 262)}C${F(tx + 58)} ${F(ty + 200)} ${F(tx + 70)} ${F(ty + 120)} ${F(tx + 78)} ${F(ty + 10)}Z`,
    rim: `M${F(tx - 50)} ${F(ty + 262)}Q${F(tx)} ${F(ty + 276)} ${F(tx + 50)} ${F(ty + 262)}`,
    curl: { x1: tx - 80, x2: tx + 80, y: ty + 100 },
    creases: [
      [tx - 34, ty + 24, tx - 26, ty + 258, 4],
      [tx + 6, ty + 30, tx + 4, ty + 262, -5],
      [tx + 36, ty + 24, tx + 28, ty + 256, 3],
    ],
    y0: ty,
    y1: ty + 270,
    shade: 0.5,
  };
  // Front flaps sit high enough to hide the stems above the tie; the left
  // flap leans inward a little more than the right one.
  const left: Sheet = {
    d:
      `M${F(tx + 40)} ${F(ty + 60)}` +
      `C${F(tx - 30)} ${F(ty + 10)} ${F(L + 20)} ${F(ty - 90)} ${F(L + 30)} ${F(ty - 205)}` +
      `C${F(L + 100)} ${F(ty - 182)} ${F(tx - 20)} ${F(ty - 152)} ${F(tx + 60)} ${F(ty - 105)}` +
      `C${F(tx + 40)} ${F(ty - 60)} ${F(tx + 50)} ${F(ty + 20)} ${F(tx + 60)} ${F(ty + 60)}Z`,
    rim: `M${F(L + 30)} ${F(ty - 205)}C${F(L + 100)} ${F(ty - 182)} ${F(tx - 20)} ${F(ty - 152)} ${F(tx + 60)} ${F(ty - 105)}`,
    curl: { x1: L + 30, x2: tx + 60, y: ty - 90 },
    creases: [[tx + 30, ty + 40, (L + tx) / 2 + 10, ty - 195, -12]],
    y0: ty - 205,
    y1: ty + 60,
  };
  const right: Sheet = {
    d:
      `M${F(tx - 50)} ${F(ty + 64)}` +
      `C${F(tx + 20)} ${F(ty + 20)} ${F(R)} ${F(ty - 110)} ${F(R + 30)} ${F(ty - 250)}` +
      `C${F(R - 70)} ${F(ty - 215)} ${F(tx + 30)} ${F(ty - 180)} ${F(tx - 60)} ${F(ty - 115)}` +
      `C${F(tx - 40)} ${F(ty - 60)} ${F(tx - 60)} ${F(ty + 20)} ${F(tx - 70)} ${F(ty + 64)}Z`,
    rim: `M${F(R + 30)} ${F(ty - 250)}C${F(R - 70)} ${F(ty - 215)} ${F(tx + 30)} ${F(ty - 180)} ${F(tx - 60)} ${F(ty - 115)}`,
    curl: { x1: R + 30, x2: tx - 60, y: ty - 100 },
    creases: [[tx - 40, ty + 44, (R + tx) / 2 + 20, ty - 230, 14]],
    y0: ty - 250,
    y1: ty + 64,
    shade: 0.2,
  };
  drawSheet(s, sleeve, w);
  drawSheet(s, left, w);
  drawSheet(s, right, w);
  drawGrain(s, [sleeve, left, right], w, 23);
  ribbon(s, tx, ty + 48, r);
  return s.toString();
}

// ---------------------------------------------------------------- ribbon

/**
 * Ribbon palette with a clean shade colour. Light ribbons are shaded with a
 * neutral, slightly cool grey of their own colour instead of the palette's
 * warm low tone, which read as dirty yellow on white satin.
 */
function ribbonColors(r: RibbonDef): [string, string, string] {
  const [base, hi, lo] = r.palette;
  const light = luminance(base) >= 0.35;
  return [base, hi, light ? mix(base, '#8e949e', 0.55) : lo];
}

type Pt = { x: number; y: number };

function cubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
}

interface RibbonStyle {
  width: number;
  loopW: number;
  loopH: number;
  tailLen: number;
  turns: number;
  opacity: number;
}

const RIBBON_STYLE: Record<RibbonDef['style'], RibbonStyle> = {
  satin: { width: 18, loopW: 92, loopH: 50, tailLen: 220, turns: 0.9, opacity: 1 },
  organza: { width: 30, loopW: 110, loopH: 62, tailLen: 210, turns: 0.7, opacity: 0.6 },
  thin: { width: 7, loopW: 104, loopH: 28, tailLen: 290, turns: 1.6, opacity: 1 },
  lace: { width: 22, loopW: 96, loopH: 52, tailLen: 230, turns: 0.6, opacity: 0.95 },
};

/**
 * A twisting ribbon strip along a cubic centre line. Where the strip turns
 * edge-on it narrows; where it shows its back face it is drawn darker.
 */
function ribbonStrip(s: Svg, c: [Pt, Pt, Pt, Pt], r: RibbonDef, st: RibbonStyle, phase: number, notch: boolean, pattern?: string): void {
  const [base, hi, lo] = ribbonColors(r);
  const N = 36;
  const pts: Pt[] = [];
  for (let i = 0; i <= N; i++) pts.push(cubic(c[0], c[1], c[2], c[3], i / N));
  const edges: { l: Pt; r: Pt; face: number }[] = [];
  for (let i = 0; i <= N; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(N, i + 1)];
    let nx = -(b.y - a.y), ny = b.x - a.x;
    const nl = Math.hypot(nx, ny) || 1;
    nx /= nl;
    ny /= nl;
    const twist = Math.cos(phase + (i / N) * st.turns * Math.PI);
    const hw = (st.width / 2) * Math.max(0.18, Math.abs(twist));
    edges.push({ l: { x: pts[i].x + nx * hw, y: pts[i].y + ny * hw }, r: { x: pts[i].x - nx * hw, y: pts[i].y - ny * hw }, face: twist });
  }
  let outline = '';
  for (let i = 0; i < N; i++) {
    const e0 = edges[i], e1 = edges[i + 1];
    // Both faces are the same material: brightness follows how squarely the
    // strip faces the viewer, so it dims only where it turns edge-on.
    const f = (Math.abs(e0.face) + Math.abs(e1.face)) / 2;
    const col = f > 0.6 ? mix(base, hi, (f - 0.6) * 2) : mix(base, lo, (0.6 - f) * 0.7);
    const quad = `M${F(e0.l.x)} ${F(e0.l.y)}L${F(e1.l.x)} ${F(e1.l.y)}L${F(e1.r.x)} ${F(e1.r.y)}L${F(e0.r.x)} ${F(e0.r.y)}Z`;
    s.path(quad, { fill: col, stroke: col, 'stroke-width': 0.8, 'stroke-linejoin': 'round' });
    outline += quad;
  }
  if (notch) {
    // V-cut end.
    const e = edges[N];
    const back = pts[N - 3];
    const tip = pts[N];
    const vx = tip.x + (back.x - tip.x) * 0.9;
    const vy = tip.y + (back.y - tip.y) * 0.9;
    const af = Math.abs(e.face);
    const col = af > 0.6 ? mix(base, hi, (af - 0.6) * 2) : mix(base, lo, (0.6 - af) * 0.7);
    s.path(`M${F(e.l.x)} ${F(e.l.y)}L${F(e.l.x + (e.l.x - edges[N - 2].l.x))} ${F(e.l.y + (e.l.y - edges[N - 2].l.y))}L${F(vx)} ${F(vy)}L${F(e.r.x + (e.r.x - edges[N - 2].r.x))} ${F(e.r.y + (e.r.y - edges[N - 2].r.y))}L${F(e.r.x)} ${F(e.r.y)}Z`, { fill: col });
  }
  if (pattern) s.path(outline, { fill: pattern });
  // Fine edge lines; sheer fabrics read denser at the edges.
  const edgeL = edges.map((e, i) => `${i ? 'L' : 'M'}${F(e.l.x)} ${F(e.l.y)}`).join('');
  const edgeR = edges.map((e, i) => `${i ? 'L' : 'M'}${F(e.r.x)} ${F(e.r.y)}`).join('');
  const edgeAttrs = { fill: 'none', stroke: r.style === 'organza' ? hi : lo, 'stroke-opacity': r.style === 'organza' ? 0.9 : 0.3, 'stroke-width': r.style === 'organza' ? 1.4 : 0.8 };
  s.path(edgeL, edgeAttrs);
  s.path(edgeR, edgeAttrs);
}

/** One bow loop: a closed ribbon ring, with its inner (back) face visible. */
function bowLoop(s: Svg, x: number, y: number, dir: number, r: RibbonDef, st: RibbonStyle, pattern?: string): void {
  const [base, hi, lo] = ribbonColors(r);
  const W = st.loopW, H = st.loopH, bw = st.width;
  const o = (px: number, py: number) => `${F(x + dir * px)} ${F(y + py)}`;
  const outer = `M${o(4, -bw * 0.35)}C${o(W * 0.3, -H * 1.25)} ${o(W * 1.02, -H * 1.15)} ${o(W, -H * 0.2)}C${o(W * 0.98, H * 0.55)} ${o(W * 0.4, H * 0.55)} ${o(4, bw * 0.35)}Z`;
  const inner = `M${o(bw * 0.9, -bw * 0.1)}C${o(W * 0.36, -H * 1.25 + bw * 1.1)} ${o(W - bw * 0.6, -H * 1.15 + bw)} ${o(W - bw * 0.8, -H * 0.2)}C${o(W - bw * 0.9, H * 0.55 - bw)} ${o(W * 0.42, H * 0.55 - bw * 0.9)} ${o(bw * 0.9, bw * 0.1)}Z`;
  // Visible inside face of the loop (darker), seen through the opening.
  // The loop is hollow: the wrap shows through the opening. Only a thin
  // sliver of the loop's inside face is visible along the lower inner edge.
  const lip = Math.max(3, bw * 0.45);
  const sliver =
    `M${o(W - bw * 0.8, -H * 0.2)}C${o(W - bw * 0.9, H * 0.55 - bw)} ${o(W * 0.42, H * 0.55 - bw * 0.9)} ${o(bw * 0.9, bw * 0.1)}` +
    `C${o(W * 0.42, H * 0.55 - bw * 0.9 - lip)} ${o(W - bw * 0.9 - lip * 0.6, H * 0.55 - bw - lip)} ${o(W - bw * 0.8, -H * 0.2)}Z`;
  s.path(sliver, { fill: mix(base, lo, 0.45), 'fill-opacity': r.style === 'organza' ? 0.5 : 0.9 });
  // The ring itself (outer minus inner hole, top part only: lower lip overlaps the inner face).
  const sheen = s.linear(x, y - H * 1.1, x + dir * W, y + H * 0.4, [
    [0, mix(base, lo, 0.4)],
    [0.35, hi],
    [0.55, base],
    [0.8, mix(base, hi, 0.5)],
    [1, mix(base, lo, 0.5)],
  ]);
  s.path(outer + inner, { fill: sheen, 'fill-rule': 'evenodd' });
  if (pattern) s.path(outer + inner, { fill: pattern, 'fill-rule': 'evenodd' });
  // Satin highlight streak along the top of the loop.
  s.path(`M${o(bw * 0.8, -bw * 0.5)}C${o(W * 0.32, -H * 1.12 + bw * 0.4)} ${o(W * 0.8, -H * 1.08 + bw * 0.4)} ${o(W - bw * 0.3, -H * 0.4)}`, {
    fill: 'none', stroke: '#ffffff', 'stroke-opacity': r.style === 'thin' ? 0.35 : 0.65, 'stroke-width': Math.max(1, bw * 0.12), 'stroke-linecap': 'round', filter: s.blur(0.8),
  });
  s.path(outer, { fill: 'none', stroke: r.style === 'organza' ? hi : lo, 'stroke-opacity': r.style === 'organza' ? 0.9 : 0.45, 'stroke-width': 1 });
  if (r.style === 'lace') {
    s.path(outer, { fill: 'none', stroke: '#ffffff', 'stroke-width': 4, 'stroke-dasharray': '0 7', 'stroke-linecap': 'round' });
  }
}

function ribbon(s: Svg, x: number, y: number, r: RibbonDef): void {
  const [base, hi, lo] = ribbonColors(r);
  const st = RIBBON_STYLE[r.style];
  let pattern: string | undefined;
  if (r.style === 'lace') {
    const id = s.id('p');
    s.addDef(
      `<pattern id="${id}" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="2.4" fill="none" stroke="${lo}" stroke-width="1"/><circle cx="0" cy="0" r="1.2" fill="${lo}"/><circle cx="12" cy="12" r="1.2" fill="${lo}"/></pattern>`,
    );
    pattern = `url(#${id})`;
  }
  const tone = shadowTone(r);
  s.open('g', { opacity: st.opacity });
  // Shadow of the whole bow on the sleeve.
  s.ellipse(x + 4, y + 16, st.loopW * 1.05, st.loopH * 0.8, { fill: tone, 'fill-opacity': 0.2, filter: s.blur(10) });

  // Band wrapped around the sleeve.
  const bw = Math.max(5, st.width * 0.75);
  s.path(`M${F(x - 74)} ${F(y - bw)}Q${F(x)} ${F(y - bw + 12)} ${F(x + 74)} ${F(y - bw)}L${F(x + 72)} ${F(y + bw)}Q${F(x)} ${F(y + bw + 12)} ${F(x - 72)} ${F(y + bw)}Z`, {
    fill: s.linear(x - 74, y, x + 74, y, [[0, mix(base, lo, 0.7)], [0.3, base], [0.5, hi], [0.75, base], [1, mix(base, lo, 0.7)]]),
  });

  // Tails hang from the knot, twisting as they fall.
  ribbonStrip(s, [
    { x, y: y + 4 },
    { x: x - 30, y: y + st.tailLen * 0.3 },
    { x: x + 14, y: y + st.tailLen * 0.65 },
    { x: x - 34, y: y + st.tailLen },
  ], r, st, 0.4, true, pattern);
  ribbonStrip(s, [
    { x, y: y + 4 },
    { x: x + 34, y: y + st.tailLen * 0.28 },
    { x: x + 6, y: y + st.tailLen * 0.6 },
    { x: x + 40, y: y + st.tailLen * 0.88 },
  ], r, st, 2.2, true, pattern);

  bowLoop(s, x, y, -1, r, st, pattern);
  bowLoop(s, x, y, 1, r, st, pattern);

  // Knot: a short wrapped piece with soft folds.
  const kw = Math.max(9, st.width * 0.75), kh = Math.max(11, st.width * 0.95);
  s.path(`M${F(x - kw)} ${F(y - kh)}Q${F(x)} ${F(y - kh - 4)} ${F(x + kw)} ${F(y - kh)}Q${F(x + kw + 3)} ${F(y)} ${F(x + kw)} ${F(y + kh)}Q${F(x)} ${F(y + kh + 4)} ${F(x - kw)} ${F(y + kh)}Q${F(x - kw - 3)} ${F(y)} ${F(x - kw)} ${F(y - kh)}Z`, {
    fill: s.linear(x - kw, y, x + kw, y, [[0, mix(base, lo, 0.6)], [0.4, hi], [0.65, base], [1, mix(base, lo, 0.7)]]),
    stroke: lo, 'stroke-opacity': 0.5, 'stroke-width': 0.8,
  });
  for (const k of [-0.35, 0.3]) {
    s.path(`M${F(x + kw * k)} ${F(y - kh + 2)}Q${F(x + kw * k + 2)} ${F(y)} ${F(x + kw * k)} ${F(y + kh - 2)}`, {
      fill: 'none', stroke: lo, 'stroke-opacity': 0.35, 'stroke-width': 1,
    });
  }
  s.close('g');
}
