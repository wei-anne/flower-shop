/** Small helpers for building SVG artwork as strings. */

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const f = (n: number) => (Math.round(n * 100) / 100).toString();

export type Stop = [offset: number, color: string, opacity?: number];

export class Svg {
  private defs: string[] = [];
  private body: string[] = [];
  private n = 0;

  constructor(
    readonly width: number,
    readonly height: number,
  ) {}

  id(prefix = 'g'): string {
    return `${prefix}${this.n++}`;
  }

  private stops(stops: Stop[]): string {
    return stops
      .map(([o, c, a]) => `<stop offset="${f(o)}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${f(a)}"`}/>`)
      .join('');
  }

  linear(x1: number, y1: number, x2: number, y2: number, stops: Stop[]): string {
    const id = this.id('l');
    this.defs.push(
      `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}">${this.stops(stops)}</linearGradient>`,
    );
    return `url(#${id})`;
  }

  radial(cx: number, cy: number, r: number, stops: Stop[], fx = cx, fy = cy): string {
    const id = this.id('r');
    this.defs.push(
      `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fx="${f(fx)}" fy="${f(fy)}">${this.stops(stops)}</radialGradient>`,
    );
    return `url(#${id})`;
  }

  /** Soft drop shadow filter; returns the filter attribute value. */
  shadow(dy = 3, blur = 3, opacity = 0.35): string {
    const id = this.id('s');
    this.defs.push(
      `<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="${f(dy)}" stdDeviation="${f(blur)}" flood-color="#0b1410" flood-opacity="${f(opacity)}"/></filter>`,
    );
    return `url(#${id})`;
  }

  blur(sd: number): string {
    const id = this.id('b');
    this.defs.push(`<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${f(sd)}"/></filter>`);
    return `url(#${id})`;
  }

  addDef(raw: string): void {
    this.defs.push(raw);
  }

  path(d: string, attrs: Record<string, string | number> = {}): this {
    this.body.push(`<path d="${d}"${attr(attrs)}/>`);
    return this;
  }

  circle(cx: number, cy: number, r: number, attrs: Record<string, string | number> = {}): this {
    this.body.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}"${attr(attrs)}/>`);
    return this;
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, attrs: Record<string, string | number> = {}): this {
    this.body.push(`<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}"${attr(attrs)}/>`);
    return this;
  }

  open(tag: string, attrs: Record<string, string | number> = {}): this {
    this.body.push(`<${tag}${attr(attrs)}>`);
    return this;
  }

  close(tag: string): this {
    this.body.push(`</${tag}>`);
    return this;
  }

  raw(s: string): this {
    this.body.push(s);
    return this;
  }

  toString(scale = 1): string {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.width * scale}" height="${this.height * scale}" viewBox="0 0 ${this.width} ${this.height}"><defs>${this.defs.join('')}</defs>${this.body.join('')}</svg>`;
  }
}

function attr(a: Record<string, string | number>): string {
  let s = '';
  for (const k in a) s += ` ${k}="${typeof a[k] === 'number' ? f(a[k] as number) : a[k]}"`;
  return s;
}

export function pt(cx: number, cy: number, ang: number, r: number): [number, number] {
  return [cx + Math.cos(ang) * r, cy + Math.sin(ang) * r];
}

/** A narrow pointed petal (daisy / gerbera ray). */
export function rayPetal(cx: number, cy: number, ang: number, r0: number, len: number, w: number): string {
  const [bx, by] = pt(cx, cy, ang, r0);
  const [tx, ty] = pt(cx, cy, ang, r0 + len);
  const px = -Math.sin(ang);
  const py = Math.cos(ang);
  const [m1x, m1y] = pt(cx, cy, ang, r0 + len * 0.35);
  const [m2x, m2y] = pt(cx, cy, ang, r0 + len * 0.88);
  return (
    `M${f(bx)} ${f(by)}` +
    `C${f(m1x + px * w)} ${f(m1y + py * w)} ${f(m2x + px * w * 0.75)} ${f(m2y + py * w * 0.75)} ${f(tx)} ${f(ty)}` +
    `C${f(m2x - px * w * 0.75)} ${f(m2y - py * w * 0.75)} ${f(m1x - px * w)} ${f(m1y - py * w)} ${f(bx)} ${f(by)}Z`
  );
}

/**
 * A fan-shaped petal with a wavy outer edge (rose, peony, lisianthus...).
 * Base sits at radius r0, the outer edge spans [ang - spread, ang + spread] at radius r1.
 */
export function fanPetal(
  cx: number,
  cy: number,
  ang: number,
  r0: number,
  r1: number,
  spread: number,
  bumps: number,
  amp: number,
  rng: () => number,
): string {
  const [b1x, b1y] = pt(cx, cy, ang - spread * 0.3, r0);
  const [b2x, b2y] = pt(cx, cy, ang + spread * 0.3, r0);
  const edge: [number, number][] = [];
  for (let i = 0; i <= bumps; i++) {
    const t = i / bumps;
    const a = ang - spread + t * spread * 2;
    // Edge droops toward the sides so the petal reads as rounded.
    const rr = r1 * (0.86 + 0.14 * Math.sin(t * Math.PI)) * (1 + (rng() - 0.5) * amp * 0.6);
    edge.push(pt(cx, cy, a, rr));
  }
  let d = `M${f(b1x)} ${f(b1y)}`;
  const [e0x, e0y] = edge[0];
  const [c0x, c0y] = pt(cx, cy, ang - spread * 1.05, (r0 + r1) * 0.55);
  d += `Q${f(c0x)} ${f(c0y)} ${f(e0x)} ${f(e0y)}`;
  for (let i = 1; i < edge.length; i++) {
    const [ax, ay] = edge[i - 1];
    const [bx, by] = edge[i];
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2;
    const ma = Math.atan2(my - cy, mx - cx);
    const mr = Math.hypot(mx - cx, my - cy) * (1 + amp * (0.6 + rng() * 0.8));
    const [qx, qy] = pt(cx, cy, ma, mr);
    d += `Q${f(qx)} ${f(qy)} ${f(bx)} ${f(by)}`;
  }
  const [c1x, c1y] = pt(cx, cy, ang + spread * 1.05, (r0 + r1) * 0.55);
  d += `Q${f(c1x)} ${f(c1y)} ${f(b2x)} ${f(b2y)}Z`;
  return d;
}

/** Pointed leaf from (x, y) along angle. */
export function leafPath(x: number, y: number, ang: number, len: number, w: number, bend = 0): string {
  const px = -Math.sin(ang);
  const py = Math.cos(ang);
  const tx = x + Math.cos(ang) * len + px * bend;
  const ty = y + Math.sin(ang) * len + py * bend;
  const m1x = x + Math.cos(ang) * len * 0.3;
  const m1y = y + Math.sin(ang) * len * 0.3;
  const m2x = x + Math.cos(ang) * len * 0.72 + px * bend * 0.5;
  const m2y = y + Math.sin(ang) * len * 0.72 + py * bend * 0.5;
  return (
    `M${f(x)} ${f(y)}` +
    `C${f(m1x + px * w)} ${f(m1y + py * w)} ${f(m2x + px * w * 0.8)} ${f(m2y + py * w * 0.8)} ${f(tx)} ${f(ty)}` +
    `C${f(m2x - px * w * 0.8)} ${f(m2y - py * w * 0.8)} ${f(m1x - px * w)} ${f(m1y - py * w)} ${f(x)} ${f(y)}Z`
  );
}

export const fmt = f;
