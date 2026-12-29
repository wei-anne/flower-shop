import { Svg, fmt as F, leafPath, mulberry32 } from './svg';

/**
 * Decorative plants for the street and the shop: a soft painted style that
 * matches the geraniums on the balcony (simple rounded blooms and leaves),
 * independent of the bouquet flowers. Everything is drawn plant first and
 * container last, so stems disappear into the pot.
 */

type Rng = () => number;
export type Bloom = 'round' | 'daisy' | 'rose' | 'hydrangea' | 'lavender' | 'tulip';

export interface PlantSpec {
  bloom: Bloom;
  /** Base, light and dark petal colours. */
  colors: [string, string, string];
  count: number;
}

const LEAF = ['#3f6e3c', '#4f8746', '#2f5a30', '#5e9a52'];

function leafMound(s: Svg, rng: Rng, cx: number, base: number, w: number, h: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const t = n <= 1 ? 0.5 : i / (n - 1);
    const x = cx + (t - 0.5) * w * 0.8 + (rng() - 0.5) * 10;
    const ang = -Math.PI / 2 + (t - 0.5) * 2.4 + (rng() - 0.5) * 0.4;
    s.path(leafPath(x, base, ang, h * (0.55 + rng() * 0.45), 7 + rng() * 5, (rng() - 0.5) * 0.6), { fill: LEAF[i % LEAF.length] });
  }
}

function roundBloom(s: Svg, x: number, y: number, r: number, [base, light, dark]: [string, string, string]): void {
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
    s.circle(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.55, { fill: base });
  }
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
    s.circle(x + Math.cos(a) * r * 0.42 - r * 0.08, y + Math.sin(a) * r * 0.42 - r * 0.1, r * 0.26, { fill: light, opacity: 0.8 });
  }
  s.circle(x, y, r * 0.22, { fill: dark });
}

function daisy(s: Svg, x: number, y: number, r: number, [base, light]: [string, string, string]): void {
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * 360;
    s.ellipse(x, y - r * 0.55, r * 0.17, r * 0.5, { fill: k % 2 ? base : light, transform: `rotate(${a} ${F(x)} ${F(y)})` });
  }
  s.circle(x, y, r * 0.3, { fill: '#e9b949' });
  s.circle(x - r * 0.08, y - r * 0.08, r * 0.14, { fill: '#f6d77a' });
}

function rose(s: Svg, x: number, y: number, r: number, [base, light, dark]: [string, string, string]): void {
  s.circle(x, y, r, { fill: base });
  s.circle(x - r * 0.2, y - r * 0.25, r * 0.55, { fill: light, opacity: 0.55 });
  s.path(`M${F(x - r * 0.55)} ${F(y + r * 0.1)}a${F(r * 0.55)} ${F(r * 0.5)} 0 0 0 ${F(r * 1.1)} 0`, { stroke: dark, 'stroke-width': r * 0.14, fill: 'none', opacity: 0.6 });
  s.path(`M${F(x - r * 0.3)} ${F(y - r * 0.05)}a${F(r * 0.3)} ${F(r * 0.28)} 0 1 1 ${F(r * 0.5)} ${F(r * 0.1)}`, { stroke: dark, 'stroke-width': r * 0.12, fill: 'none', opacity: 0.65 });
}

function hydrangea(s: Svg, rng: Rng, x: number, y: number, r: number, [base, light, dark]: [string, string, string]): void {
  s.circle(x, y, r, { fill: dark, opacity: 0.55 });
  for (let k = 0; k < 16; k++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * r * 0.78;
    const fx = x + Math.cos(a) * d, fy = y + Math.sin(a) * d;
    const fr = r * 0.2;
    for (let p = 0; p < 4; p++) {
      const pa = (p / 4) * Math.PI * 2 + a;
      s.circle(fx + Math.cos(pa) * fr * 0.55, fy + Math.sin(pa) * fr * 0.55, fr * 0.55, { fill: k % 3 ? base : light });
    }
    s.circle(fx, fy, fr * 0.18, { fill: dark });
  }
}

function lavender(s: Svg, rng: Rng, x: number, base: number, len: number, [c, light]: [string, string, string]): void {
  const lean = (rng() - 0.5) * 0.5;
  const tx = x + Math.sin(lean) * len, ty = base - Math.cos(lean) * len;
  s.path(`M${F(x)} ${F(base)}L${F(tx)} ${F(ty)}`, { stroke: '#4f7a45', 'stroke-width': 2 });
  for (let k = 0; k < 9; k++) {
    const t = 0.45 + (k / 8) * 0.55;
    const px = x + (tx - x) * t, py = base + (ty - base) * t;
    s.ellipse(px - 3, py, 3.4, 5, { fill: k % 2 ? c : light });
    s.ellipse(px + 3, py - 2, 3.4, 5, { fill: c });
  }
}

function tulip(s: Svg, x: number, y: number, r: number, [base, light, dark]: [string, string, string]): void {
  s.path(`M${F(x - r)} ${F(y - r * 0.2)}Q${F(x - r)} ${F(y + r * 1.1)} ${F(x)} ${F(y + r)}Q${F(x + r)} ${F(y + r * 1.1)} ${F(x + r)} ${F(y - r * 0.2)}L${F(x + r * 0.45)} ${F(y + r * 0.2)}L${F(x)} ${F(y - r)}L${F(x - r * 0.45)} ${F(y + r * 0.2)}Z`, { fill: base });
  s.path(`M${F(x)} ${F(y - r)}L${F(x - r * 0.45)} ${F(y + r * 0.2)}Q${F(x - r * 0.2)} ${F(y + r * 0.8)} ${F(x)} ${F(y + r)}Z`, { fill: light, opacity: 0.6 });
  s.path(`M${F(x + r * 0.2)} ${F(y + r * 0.9)}Q${F(x + r * 0.8)} ${F(y + r * 0.6)} ${F(x + r * 0.9)} ${F(y)}`, { stroke: dark, 'stroke-width': 1.5, fill: 'none', opacity: 0.5 });
}

/** Blooms (with stems and leaves) rising from `base` across `width`. */
export function plant(s: Svg, seed: number, cx: number, base: number, width: number, height: number, spec: PlantSpec): void {
  const rng = mulberry32(seed);
  leafMound(s, rng, cx, base, width, height * 0.55, Math.max(5, spec.count + 2));
  const r = spec.bloom === 'hydrangea' ? width * 0.2 : spec.bloom === 'lavender' ? 0 : Math.min(18, width * 0.12);
  for (let i = 0; i < spec.count; i++) {
    const t = spec.count <= 1 ? 0.5 : i / (spec.count - 1);
    const x = cx + (t - 0.5) * width * 0.78 + (rng() - 0.5) * 8;
    // A dome: tallest in the middle.
    const y = base - height * (0.45 + 0.4 * Math.sin(Math.PI * (0.15 + t * 0.7))) + (rng() - 0.5) * 10;
    if (spec.bloom === 'lavender') {
      lavender(s, rng, x, base, height * (0.75 + rng() * 0.3), spec.colors);
      continue;
    }
    s.path(`M${F(x)} ${F(base)}Q${F(x + (cx - x) * 0.3)} ${F((base + y) / 2)} ${F(x)} ${F(y)}`, { stroke: '#4f7a45', 'stroke-width': 2.2, fill: 'none' });
    if (spec.bloom === 'round') roundBloom(s, x, y, r, spec.colors);
    else if (spec.bloom === 'daisy') daisy(s, x, y, r, spec.colors);
    else if (spec.bloom === 'rose') rose(s, x, y, r * 0.9, spec.colors);
    else if (spec.bloom === 'tulip') tulip(s, x, y, r * 0.85, spec.colors);
    else hydrangea(s, rng, x, y, r, spec.colors);
  }
}

// ------------------------------------------------------------------ containers

export function terracottaPot(s: Svg, cx: number, bottom: number, w: number, h: number): number {
  const top = bottom - h;
  s.path(`M${F(cx - w * 0.42)} ${F(top + h * 0.18)}L${F(cx - w * 0.33)} ${F(bottom)}H${F(cx + w * 0.33)}L${F(cx + w * 0.42)} ${F(top + h * 0.18)}Z`, {
    fill: s.linear(cx - w / 2, 0, cx + w / 2, 0, [[0, '#8a4a2a'], [0.35, '#c97a4e'], [0.7, '#b0643c'], [1, '#7a3f22']]),
  });
  s.path(`M${F(cx - w / 2)} ${F(top)}h${F(w)}v${F(h * 0.2)}h${F(-w)}Z`, { fill: s.linear(0, top, 0, top + h * 0.2, [[0, '#d98a5c'], [1, '#a95d38']]) });
  return top;
}

/** A long rectangular planter box, painted cream with a darker rim. */
export function trough(s: Svg, cx: number, bottom: number, w: number, h: number, paint = '#e9dcc2', shade = '#bfae8e'): number {
  const top = bottom - h;
  s.path(`M${F(cx - w / 2 + 6)} ${F(top + 8)}H${F(cx + w / 2 - 6)}L${F(cx + w / 2 - 12)} ${F(bottom)}H${F(cx - w / 2 + 12)}Z`, {
    fill: s.linear(0, top, 0, bottom, [[0, paint], [1, shade]]),
  });
  s.path(`M${F(cx - w / 2)} ${F(top)}h${F(w)}v10h${F(-w)}Z`, { fill: shade });
  s.path(`M${F(cx - w / 2 + 22)} ${F(top + 20)}h${F(w - 44)}v${F(h - 34)}h${F(-(w - 44))}Z`, { fill: 'none', stroke: shade, 'stroke-width': 2, opacity: 0.8 });
  for (const x of [cx - w / 2 + 14, cx + w / 2 - 22]) s.path(`M${F(x)} ${F(bottom)}h8v6h-8Z`, { fill: '#5a3a22' });
  return top;
}

export function woodCrate(s: Svg, cx: number, bottom: number, w: number, h: number): number {
  const top = bottom - h;
  s.path(`M${F(cx - w / 2)} ${F(top)}h${F(w)}v${F(h)}h${F(-w)}Z`, { fill: s.linear(0, top, 0, bottom, [[0, '#b58456'], [1, '#7d5531']]) });
  for (let k = 1; k < 3; k++) s.path(`M${F(cx - w / 2)} ${F(top + (h / 3) * k)}h${F(w)}`, { stroke: '#5a3a1e', 'stroke-width': 2, opacity: 0.7 });
  for (const x of [cx - w / 2 + 4, cx + w / 2 - 12]) s.path(`M${F(x)} ${F(top)}h8v${F(h)}h-8Z`, { fill: '#6b4526' });
  return top;
}

export function glassVase(s: Svg, cx: number, bottom: number, w: number, h: number): number {
  const top = bottom - h;
  s.path(`M${F(cx - w * 0.3)} ${F(top)}h${F(w * 0.6)}q${F(-w * 0.05)} ${F(h * 0.3)} ${F(w * 0.15)} ${F(h * 0.6)}q${F(w * 0.12)} ${F(h * 0.25)} ${F(-w * 0.1)} ${F(h * 0.4)}h${F(-w * 0.7)}q${F(-w * 0.22)} ${F(-h * 0.15)} ${F(-w * 0.1)} ${F(-h * 0.4)}q${F(w * 0.2)} ${F(-h * 0.3)} ${F(w * 0.15)} ${F(-h * 0.6)}Z`, {
    fill: '#d6ebe6', opacity: 0.5,
  });
  s.path(`M${F(cx - w * 0.22)} ${F(top + h * 0.1)}q${F(-w * 0.04)} ${F(h * 0.35)} ${F(-w * 0.14)} ${F(h * 0.62)}`, { stroke: '#fff', 'stroke-width': 3, opacity: 0.45, fill: 'none' });
  s.path(`M${F(cx - w * 0.42)} ${F(bottom - h * 0.28)}h${F(w * 0.84)}`, { stroke: '#9cc2b8', 'stroke-width': 3, opacity: 0.6 });
  return top;
}

// ------------------------------------------------------------------ palettes

export const PAL = {
  pink: ['#ef9aac', '#fcd3dc', '#b85a6e'] as [string, string, string],
  rose: ['#d9465a', '#f08a98', '#8f2236'] as [string, string, string],
  white: ['#f6f1e6', '#ffffff', '#c9bfa8'] as [string, string, string],
  peach: ['#f5b38a', '#fde0c6', '#c9774a'] as [string, string, string],
  yellow: ['#f2cf5b', '#fbe9a6', '#c49a2a'] as [string, string, string],
  blue: ['#8fb0e0', '#c9dbf5', '#4f6fa8'] as [string, string, string],
  lilac: ['#a58fd0', '#d4c6ef', '#6a5596'] as [string, string, string],
};

// ------------------------------------------------------------------ standalone pieces

/** Street display in front of the shop (one of four arrangements). */
export function streetPlanterSvg(variant: number): string {
  const s = new Svg(190, 210);
  const b = 204;
  if (variant === 0) {
    plant(s, 11, 95, b - 70, 150, 120, { bloom: 'rose', colors: PAL.pink, count: 6 });
    terracottaPot(s, 95, b, 160, 80);
  } else if (variant === 1) {
    plant(s, 12, 95, b - 64, 160, 128, { bloom: 'lavender', colors: PAL.lilac, count: 9 });
    woodCrate(s, 95, b, 170, 68);
  } else if (variant === 2) {
    plant(s, 13, 95, b - 70, 150, 110, { bloom: 'hydrangea', colors: PAL.blue, count: 3 });
    terracottaPot(s, 95, b, 160, 80);
  } else {
    plant(s, 14, 95, b - 64, 160, 116, { bloom: 'daisy', colors: PAL.white, count: 7 });
    woodCrate(s, 95, b, 170, 68);
  }
  return s.toString();
}

/** What you see through a shop window: vases of flowers on a shelf. */
export function windowDisplaySvg(w: number, h: number, variant: number): string {
  const s = new Svg(w, h);
  const b = h - 30;
  const items: [number, PlantSpec][] = variant === 0
    ? [[0.2, { bloom: 'tulip', colors: PAL.pink, count: 5 }], [0.5, { bloom: 'daisy', colors: PAL.white, count: 6 }], [0.8, { bloom: 'round', colors: PAL.peach, count: 5 }]]
    : [[0.2, { bloom: 'rose', colors: PAL.rose, count: 5 }], [0.5, { bloom: 'hydrangea', colors: PAL.lilac, count: 2 }], [0.8, { bloom: 'lavender', colors: PAL.blue, count: 8 }]];
  items.forEach(([t, spec], i) => {
    const cx = w * t;
    plant(s, 30 + variant * 10 + i, cx, b - 46, 96, 92, spec);
    glassVase(s, cx, b, 64, 50);
  });
  return s.toString();
}
