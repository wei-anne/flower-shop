import type { FlowerColor, FlowerDef, FlowerShape } from '../data/flowers';
import { Svg, fanPetal, fmt as F, hashString, leafPath, mulberry32, pt, rayPetal } from './svg';

export interface FlowerArt {
  svg: string;
  width: number;
  height: number;
  /** Where the stem joins the head, in art pixels. */
  anchorX: number;
  anchorY: number;
  /**
   * 'face': bloom faces the viewer; only tilts slightly with the stem.
   * 'along': art is drawn upright and rotates fully with the stem.
   */
  orient: 'face' | 'along';
}

type Pal = [string, string, string];

const GREEN: Pal = ['#5d8f4e', '#9cc77f', '#2f5a30'];
const STEM = '#4f7d3f';
const STEM_DARK = '#33572b';

type Draw = (s: Svg, pal: Pal, rng: () => number) => void;

interface ShapeSpec {
  w: number;
  h: number;
  ax: number;
  ay: number;
  orient: 'face' | 'along';
  draw: Draw;
}

// ---------------------------------------------------------------- primitives

function petalFill(s: Svg, cx: number, cy: number, r: number, pal: Pal, inner = 0.15): string {
  return s.radial(cx, cy, r, [
    [inner, pal[2]],
    [0.55, pal[0]],
    [1, pal[1]],
  ]);
}

function subStem(s: Svg, x0: number, y0: number, x1: number, y1: number, w = 2.4, bend = 0): void {
  const mx = (x0 + x1) / 2 + bend;
  const my = (y0 + y1) / 2;
  s.path(`M${F(x0)} ${F(y0)}Q${F(mx)} ${F(my)} ${F(x1)} ${F(y1)}`, {
    fill: 'none',
    stroke: STEM,
    'stroke-width': w,
    'stroke-linecap': 'round',
  });
}

function rosette(s: Svg, cx: number, cy: number, r: number, pal: Pal, rng: () => number, bloom = 1): void {
  const rot = rng() * Math.PI * 2;
  const layers = [
    { n: 5, r0: 0.12, r1: 1.0, spread: 0.72, off: 0 },
    { n: 5, r0: 0.1, r1: 0.8, spread: 0.68, off: Math.PI / 5 },
    { n: 4, r0: 0.06, r1: 0.6, spread: 0.75, off: 0.3 },
    { n: 3, r0: 0.04, r1: 0.42, spread: 0.9, off: 1.1 },
  ].slice(bloom >= 1 ? 0 : 1);
  for (const L of layers) {
    const fill = petalFill(s, cx, cy, r * L.r1, pal, 0.05);
    for (let i = 0; i < L.n; i++) {
      const a = rot + L.off + (i / L.n) * Math.PI * 2 + (rng() - 0.5) * 0.25;
      s.path(fanPetal(cx, cy, a, r * L.r0, r * L.r1 * (0.92 + rng() * 0.12), L.spread, 3, 0.05, rng), {
        fill,
        stroke: pal[2],
        'stroke-opacity': 0.35,
        'stroke-width': 0.8,
      });
      // Bright rolled rim.
      const [ex, ey] = pt(cx, cy, a, r * L.r1 * 0.9);
      const [lx, ly] = pt(cx, cy, a - L.spread * 0.6, r * L.r1 * 0.82);
      s.path(`M${F(lx)} ${F(ly)}Q${F(ex)} ${F(ey)} ${F(pt(cx, cy, a + L.spread * 0.55, r * L.r1 * 0.8)[0])} ${F(pt(cx, cy, a + L.spread * 0.55, r * L.r1 * 0.8)[1])}`, {
        fill: 'none',
        stroke: pal[1],
        'stroke-opacity': 0.7,
        'stroke-width': 1.1,
        'stroke-linecap': 'round',
      });
    }
  }
  // Tight spiral centre.
  s.circle(cx, cy, r * 0.24, { fill: s.radial(cx, cy, r * 0.24, [[0, pal[2]], [1, pal[0]]]) });
  let d = '';
  for (let i = 0; i < 3; i++) {
    const a0 = rot + i * 2.1;
    const [x0, y0] = pt(cx, cy, a0, r * 0.05);
    const [x1, y1] = pt(cx, cy, a0 + 1.6, r * 0.2);
    const [qx, qy] = pt(cx, cy, a0 + 0.8, r * 0.22);
    d += `M${F(x0)} ${F(y0)}Q${F(qx)} ${F(qy)} ${F(x1)} ${F(y1)}`;
  }
  s.path(d, { fill: 'none', stroke: pal[2], 'stroke-width': 1.3, 'stroke-linecap': 'round', 'stroke-opacity': 0.8 });
  s.path(d, { fill: 'none', stroke: pal[1], 'stroke-width': 0.6, 'stroke-linecap': 'round', transform: 'translate(-0.8 -0.8)', 'stroke-opacity': 0.8 });
}

function rosebud(s: Svg, x: number, y: number, len: number, ang: number, pal: Pal): void {
  const deg = (ang * 180) / Math.PI + 90;
  s.open('g', { transform: `translate(${F(x)} ${F(y)}) rotate(${F(deg)})` });
  s.path(`M0 0C${F(-len * 0.45)} ${F(-len * 0.3)} ${F(-len * 0.3)} ${F(-len)} 0 ${F(-len * 1.05)}C${F(len * 0.3)} ${F(-len)} ${F(len * 0.45)} ${F(-len * 0.3)} 0 0Z`, {
    fill: s.linear(0, 0, 0, -len, [[0, pal[2]], [0.5, pal[0]], [1, pal[1]]]),
  });
  for (const sx of [-1, 1]) {
    s.path(`M0 0C${F(sx * len * 0.5)} ${F(-len * 0.1)} ${F(sx * len * 0.45)} ${F(-len * 0.5)} ${F(sx * len * 0.2)} ${F(-len * 0.75)}C${F(sx * len * 0.25)} ${F(-len * 0.4)} ${F(sx * len * 0.1)} ${F(-len * 0.15)} 0 0Z`, {
      fill: GREEN[0],
    });
  }
  s.close('g');
}

function daisy(s: Svg, cx: number, cy: number, r: number, pal: Pal, rng: () => number, center: Pal): void {
  const n = 13;
  const rot = rng();
  const fill = s.linear(cx, cy - r, cx, cy + r, [[0, pal[1]], [1, pal[0]]]);
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2;
    s.path(rayPetal(cx, cy, a, r * 0.2, r * 0.85, r * 0.2), { fill, stroke: pal[2], 'stroke-width': 0.5, 'stroke-opacity': 0.6 });
  }
  s.circle(cx, cy, r * 0.32, {
    fill: s.radial(cx - r * 0.08, cy - r * 0.1, r * 0.34, [[0, center[1]], [0.6, center[0]], [1, center[2]]]),
  });
}

// ---------------------------------------------------------------- shapes

const gerbera: ShapeSpec = {
  w: 200, h: 200, ax: 100, ay: 100, orient: 'face',
  draw(s, pal, rng) {
    const cx = 100, cy = 100;
    s.open('g', { filter: s.shadow(3, 3.5, 0.4) });
    const backFill = s.radial(cx, cy, 92, [[0.2, pal[2]], [0.7, pal[2]], [1, pal[0]]]);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + (rng() - 0.5) * 0.06;
      s.path(fanPetal(cx, cy, a, 14, 84 + rng() * 6, 0.12, 2, 0.04, rng), { fill: backFill });
    }
    const fill = s.radial(cx, cy, 90, [[0.15, pal[2]], [0.45, pal[0]], [1, pal[1]]]);
    for (let i = 0; i < 20; i++) {
      const a = ((i + 0.5) / 20) * Math.PI * 2 + (rng() - 0.5) * 0.08;
      s.path(fanPetal(cx, cy, a, 12, 74 + rng() * 8, 0.13, 2, 0.04, rng), { fill, stroke: pal[2], 'stroke-width': 0.6, 'stroke-opacity': 0.5 });
      // Central vein.
      const [x0, y0] = pt(cx, cy, a, 26);
      const [x1, y1] = pt(cx, cy, a, 70);
      s.path(`M${F(x0)} ${F(y0)}L${F(x1)} ${F(y1)}`, { stroke: pal[2], 'stroke-width': 0.7, 'stroke-opacity': 0.35 });
    }
    // Short inner crown.
    const crown = s.radial(cx, cy, 40, [[0, pal[2]], [1, pal[0]]]);
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2;
      s.path(rayPetal(cx, cy, a, 14, 16, 2.6), { fill: crown });
    }
    s.close('g');
    // Disc with pollen ring.
    s.circle(cx, cy, 22, { fill: s.radial(cx - 4, cy - 5, 24, [[0, '#d8dc7c'], [0.6, '#a5b24a'], [1, '#6c7a2a']]) });
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2;
      const [x, y] = pt(cx, cy, a, 20 + rng() * 3);
      s.circle(x, y, 1.6 + rng() * 0.8, { fill: '#f2d870' });
    }
    for (let i = 0; i < 26; i++) {
      const a = rng() * Math.PI * 2;
      const [x, y] = pt(cx, cy, a, rng() * 14);
      s.circle(x, y, 1.1, { fill: '#5e6d23', 'fill-opacity': 0.55 });
    }
  },
};

const rose: ShapeSpec = {
  w: 200, h: 200, ax: 100, ay: 100, orient: 'face',
  draw(s, pal, rng) {
    s.open('g', { filter: s.shadow(3, 4, 0.4) });
    // Sepals peeking out.
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.4;
      s.path(leafPath(100, 100, a, 92, 9), { fill: GREEN[2] });
    }
    rosette(s, 100, 100, 86, pal, rng);
    s.close('g');
  },
};

const peony: ShapeSpec = {
  w: 220, h: 220, ax: 110, ay: 110, orient: 'face',
  draw(s, pal, rng) {
    const cx = 110, cy = 110;
    s.open('g', { filter: s.shadow(3, 4, 0.4) });
    const layers = [
      { n: 8, r0: 20, r1: 100, spread: 0.5 },
      { n: 8, r0: 16, r1: 84, spread: 0.52 },
      { n: 9, r0: 12, r1: 68, spread: 0.5 },
      { n: 9, r0: 8, r1: 54, spread: 0.55 },
    ];
    layers.forEach((L, li) => {
      const fill = petalFill(s, cx, cy, L.r1, pal, 0.1);
      const rot = rng() * Math.PI;
      for (let i = 0; i < L.n; i++) {
        const a = rot + (i / L.n) * Math.PI * 2 + (rng() - 0.5) * 0.3;
        s.path(fanPetal(cx, cy, a, L.r0, L.r1 * (0.9 + rng() * 0.15), L.spread, 6, 0.1, rng), {
          fill,
          stroke: li === 0 ? pal[2] : pal[1],
          'stroke-width': 0.9,
          'stroke-opacity': li === 0 ? 0.4 : 0.6,
        });
      }
    });
    // Ruffled, crumpled centre: many small petals at random angles.
    for (let i = 0; i < 26; i++) {
      const a = rng() * Math.PI * 2;
      const off = rng() * 18;
      const [ox, oy] = pt(cx, cy, a, off);
      const r1 = 18 + rng() * 22;
      s.path(fanPetal(ox, oy, a + (rng() - 0.5) * 1.5, 2, r1, 0.45 + rng() * 0.4, 5, 0.18, rng), {
        fill: petalFill(s, ox, oy, r1, pal, 0),
        stroke: pal[2],
        'stroke-width': 0.6,
        'stroke-opacity': 0.4,
      });
    }
    s.close('g');
  },
};

const lisianthus: ShapeSpec = {
  w: 180, h: 180, ax: 92, ay: 160, orient: 'along',
  draw(s, pal, rng) {
    subStem(s, 92, 160, 140, 48, 2.4, 10);
    subStem(s, 92, 160, 82, 96, 3);
    // Twisted bud.
    s.open('g', { transform: 'translate(140 48) rotate(25)' });
    s.path('M0 6C-10 -2 -9 -22 0 -34C9 -22 10 -2 0 6Z', { fill: s.linear(0, 6, 0, -34, [[0, pal[2]], [1, pal[1]]]) });
    s.path('M-4 2C-2 -10 2 -20 0 -32', { stroke: pal[2], 'stroke-width': 1, fill: 'none', 'stroke-opacity': 0.6 });
    s.path('M0 6C-6 2 -6 -4 -5 -8L0 -2 5 -8C6 -4 6 2 0 6Z', { fill: GREEN[0] });
    s.close('g');
    s.open('g', { filter: s.shadow(3, 3.5, 0.35) });
    const cx = 82, cy = 82;
    for (const L of [
      { r1: 68, spread: 0.72, off: 0 },
      { r1: 52, spread: 0.7, off: 0.6 },
    ]) {
      const fill = petalFill(s, cx, cy, L.r1, pal, 0.12);
      for (let i = 0; i < 5; i++) {
        const a = L.off + (i / 5) * Math.PI * 2 + (rng() - 0.5) * 0.2;
        s.path(fanPetal(cx, cy, a, 6, L.r1, L.spread, 7, 0.12, rng), {
          fill, stroke: pal[1], 'stroke-width': 1, 'stroke-opacity': 0.7,
        });
      }
    }
    s.circle(cx, cy, 14, { fill: s.radial(cx, cy, 14, [[0, '#d9e3a8'], [1, pal[2]]]), 'fill-opacity': 0.9 });
    for (let i = 0; i < 5; i++) {
      const [x, y] = pt(cx, cy, (i / 5) * Math.PI * 2 + 0.3, 9);
      s.path(`M${cx} ${cy}L${F(x)} ${F(y)}`, { stroke: '#e9e2b0', 'stroke-width': 1.2 });
      s.circle(x, y, 2, { fill: '#e8cf6a' });
    }
    s.circle(cx, cy, 3, { fill: '#a9c46a' });
    s.close('g');
  },
};

const tulip: ShapeSpec = {
  w: 130, h: 180, ax: 65, ay: 174, orient: 'along',
  draw(s, pal) {
    s.open('g', { filter: s.shadow(3, 3, 0.35) });
    subStem(s, 65, 174, 65, 150, 5);
    const back = s.linear(0, 160, 0, 20, [[0, pal[2]], [0.6, pal[2]], [1, pal[0]]]);
    s.path('M64 158C30 150 14 104 22 60C26 40 34 30 42 24C48 40 58 54 64 70Z', { fill: back });
    s.path('M66 158C100 150 116 104 108 60C104 40 96 30 88 24C82 40 72 54 66 70Z', { fill: back });
    const front = s.linear(0, 160, 0, 14, [[0, pal[2]], [0.45, pal[0]], [1, pal[1]]]);
    s.path('M65 160C34 156 24 118 28 84C32 50 46 28 65 12C84 28 98 50 102 84C106 118 96 156 65 160Z', {
      fill: front, stroke: pal[2], 'stroke-width': 0.8, 'stroke-opacity': 0.4,
    });
    // Side petal edges overlapping the front one.
    s.path('M28 84C30 60 38 40 46 30C42 60 44 100 54 156C38 150 28 120 28 84Z', {
      fill: s.linear(28, 0, 60, 0, [[0, pal[0]], [1, pal[2]]]), 'fill-opacity': 0.85,
    });
    s.path('M102 84C100 60 92 40 84 30C88 60 86 100 76 156C92 150 102 120 102 84Z', {
      fill: s.linear(102, 0, 70, 0, [[0, pal[1]], [1, pal[0]]]), 'fill-opacity': 0.8,
    });
    s.path('M65 150C63 110 64 60 65 22', { stroke: pal[1], 'stroke-width': 2.2, fill: 'none', 'stroke-opacity': 0.55, 'stroke-linecap': 'round' });
    s.close('g');
  },
};

const calla: ShapeSpec = {
  w: 130, h: 190, ax: 58, ay: 184, orient: 'along',
  draw(s, pal) {
    s.open('g', { filter: s.shadow(3, 3, 0.35) });
    subStem(s, 58, 184, 60, 150, 6);
    // Inner throat.
    s.path('M34 62C40 36 70 22 98 30C116 22 124 14 128 8C120 24 112 40 100 56C88 74 60 80 34 62Z', {
      fill: s.linear(40, 30, 90, 80, [[0, pal[1]], [0.5, pal[2]], [1, '#b9b39a']]),
    });
    // Spadix.
    s.path('M60 96C58 80 60 56 66 44C70 42 73 46 72 52C70 64 68 82 66 98Z', {
      fill: s.linear(60, 44, 70, 96, [[0, '#f7dc6a'], [1, '#d6a830']]),
    });
    // Outer spathe wrapping forward.
    s.path('M60 152C56 130 44 108 34 86C28 74 28 64 34 62C46 74 70 82 98 70C104 68 106 62 102 56C110 66 106 88 92 106C80 122 68 136 64 152Z', {
      fill: s.linear(30, 60, 100, 150, [[0, pal[1]], [0.55, pal[0]], [1, pal[2]]]),
      stroke: pal[2], 'stroke-width': 0.8, 'stroke-opacity': 0.4,
    });
    s.path('M40 78C52 86 74 88 96 78', { fill: 'none', stroke: '#ffffff', 'stroke-width': 1.6, 'stroke-opacity': 0.7, 'stroke-linecap': 'round' });
    // Green base blending into stem.
    s.path('M60 154C62 138 66 128 72 120C68 134 66 146 64 156Z', { fill: GREEN[0], 'fill-opacity': 0.8 });
    s.close('g');
  },
};

const alstroemeria: ShapeSpec = {
  w: 190, h: 190, ax: 95, ay: 182, orient: 'along',
  draw(s, pal, rng) {
    const blooms: [number, number, number][] = [
      [56, 66, 38],
      [134, 58, 36],
      [96, 104, 40],
    ];
    for (const [x, y] of blooms) subStem(s, 95, 182, x, y, 2.6, (x - 95) * 0.2);
    // A bud.
    subStem(s, 95, 182, 150, 120, 2);
    rosebud(s, 150, 120, 20, -0.6, [pal[0], pal[1], pal[2]]);
    for (const [x, y, r] of blooms) {
      s.open('g', { filter: s.shadow(2, 2.5, 0.35) });
      const rot = rng() * Math.PI;
      const outer = petalFill(s, x, y, r, pal, 0.05);
      for (let i = 0; i < 3; i++) {
        const a = rot + (i / 3) * Math.PI * 2;
        s.path(fanPetal(x, y, a, 3, r, 0.62, 3, 0.04, rng), { fill: outer, stroke: pal[2], 'stroke-width': 0.6, 'stroke-opacity': 0.5 });
      }
      const inner = s.radial(x, y, r * 0.85, [[0, '#f3e07a'], [0.45, pal[1]], [1, pal[0]]]);
      for (let i = 0; i < 3; i++) {
        const a = rot + ((i + 0.5) / 3) * Math.PI * 2;
        s.path(fanPetal(x, y, a, 2, r * 0.82, 0.36, 2, 0.03, rng), { fill: inner });
        // Characteristic dark streaks.
        for (let k = -1; k <= 1; k++) {
          const [x0, y0] = pt(x, y, a + k * 0.12, r * 0.2);
          const [x1, y1] = pt(x, y, a + k * 0.16, r * 0.5);
          s.path(`M${F(x0)} ${F(y0)}L${F(x1)} ${F(y1)}`, { stroke: '#5a2232', 'stroke-width': 1, 'stroke-opacity': 0.7, 'stroke-dasharray': '2 2.5' });
        }
      }
      for (let i = 0; i < 6; i++) {
        const a = rot + (i / 6) * Math.PI * 2 + 0.3;
        const [sx, sy] = pt(x, y, a, r * 0.42);
        s.path(`M${x} ${y}Q${F((x + sx) / 2)} ${F((y + sy) / 2 - 3)} ${F(sx)} ${F(sy)}`, { stroke: pal[1], 'stroke-width': 1, fill: 'none' });
        s.circle(sx, sy, 1.8, { fill: '#7a4a2a' });
      }
      s.close('g');
    }
  },
};

const sprayRose: ShapeSpec = {
  w: 180, h: 180, ax: 90, ay: 174, orient: 'along',
  draw(s, pal, rng) {
    const blooms: [number, number, number][] = [
      [54, 70, 30],
      [124, 58, 28],
      [94, 104, 33],
    ];
    for (const [x, y] of blooms) subStem(s, 90, 174, x, y, 2.4, (x - 90) * 0.25);
    subStem(s, 90, 174, 28, 120, 2);
    subStem(s, 90, 174, 156, 108, 2);
    s.path(leafPath(90, 150, -2.4, 36, 11, -4), { fill: s.linear(60, 130, 90, 150, [[0, GREEN[1]], [1, GREEN[2]]]) });
    s.path(leafPath(92, 140, -0.6, 32, 10, 4), { fill: s.linear(92, 140, 120, 120, [[0, GREEN[2]], [1, GREEN[0]]]) });
    rosebud(s, 28, 120, 22, -2.2, pal);
    rosebud(s, 156, 108, 20, -0.9, pal);
    for (const [x, y, r] of blooms) {
      s.open('g', { filter: s.shadow(2, 2.5, 0.35) });
      rosette(s, x, y, r, pal, rng, 0.8);
      s.close('g');
    }
  },
};

const delphinium: ShapeSpec = {
  w: 110, h: 260, ax: 55, ay: 255, orient: 'along',
  draw(s, pal, rng) {
    s.path('M55 255C55 200 54 120 56 20', { stroke: STEM, 'stroke-width': 3.5, fill: 'none', 'stroke-linecap': 'round' });
    // Buds at the top.
    for (let i = 0; i < 6; i++) {
      const y = 22 + i * 9;
      const x = 56 + (i % 2 ? 6 : -6);
      s.ellipse(x, y, 4.5 - i * 0.2, 6, { fill: s.linear(x, y - 6, x, y + 6, [[0, pal[1]], [1, pal[0]]]) });
    }
    const florets: [number, number, number][] = [];
    for (let i = 0; i < 13; i++) {
      const t = i / 12;
      const y = 236 - t * 160;
      const side = i % 2 ? 1 : -1;
      florets.push([55 + side * (20 - t * 10) + (rng() - 0.5) * 4, y, 21 - t * 9]);
    }
    for (const [x, y, r] of florets.reverse()) {
      s.path(`M55 ${F(y + 8)}Q${F((x + 55) / 2)} ${F(y + 6)} ${F(x)} ${F(y)}`, { stroke: STEM, 'stroke-width': 1.4, fill: 'none' });
      s.open('g', { filter: s.shadow(1.5, 1.5, 0.3) });
      const fill = petalFill(s, x, y, r, pal, 0.02);
      const rot = rng();
      for (let k = 0; k < 5; k++) {
        const a = rot + (k / 5) * Math.PI * 2;
        s.path(fanPetal(x, y, a, 1, r, 0.55, 2, 0.04, rng), { fill, stroke: pal[2], 'stroke-width': 0.5, 'stroke-opacity': 0.5 });
      }
      // Pale "bee" centre.
      s.circle(x, y, r * 0.28, { fill: pal[1] });
      s.circle(x, y, r * 0.12, { fill: pal[2], 'fill-opacity': 0.7 });
      s.close('g');
    }
  },
};

const sweetPea: ShapeSpec = {
  w: 160, h: 210, ax: 76, ay: 205, orient: 'along',
  draw(s, pal, rng) {
    s.path('M76 205C74 150 80 90 100 30', { stroke: STEM, 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' });
    // Curly tendril.
    s.path('M78 150C60 140 50 120 58 108C64 100 72 108 66 114', { stroke: GREEN[0], 'stroke-width': 1.3, fill: 'none' });
    const florets: [number, number, number, number][] = [
      [100, 34, 22, -0.3],
      [64, 62, 30, -2.4],
      [116, 88, 32, -0.5],
      [70, 120, 34, -2.6],
    ];
    for (const [x, y, r, dir] of florets) {
      s.path(`M${F(78 + (y - 30) * -0.05)} ${F(y + 18)}Q${F((x + 80) / 2)} ${F(y + 14)} ${F(x)} ${F(y + r * 0.35)}`, { stroke: STEM, 'stroke-width': 1.6, fill: 'none' });
      s.open('g', { filter: s.shadow(2, 2.5, 0.3) });
      // Standard: a large ruffled upright fan.
      const std = petalFill(s, x, y + r * 0.3, r * 1.25, pal, 0.05);
      s.path(fanPetal(x, y + r * 0.3, dir, 2, r * 1.15, 1.25, 9, 0.16, rng), {
        fill: std, stroke: pal[1], 'stroke-width': 1, 'stroke-opacity': 0.8,
      });
      // Veins.
      for (let k = -2; k <= 2; k++) {
        const [vx, vy] = pt(x, y + r * 0.3, dir + k * 0.3, r * 0.8);
        s.path(`M${F(x)} ${F(y + r * 0.3)}L${F(vx)} ${F(vy)}`, { stroke: pal[2], 'stroke-width': 0.6, 'stroke-opacity': 0.4 });
      }
      // Wings and keel.
      const wing = petalFill(s, x, y + r * 0.35, r * 0.7, pal, 0);
      s.path(fanPetal(x, y + r * 0.35, dir + 0.9, 1, r * 0.62, 0.7, 5, 0.12, rng), { fill: wing, stroke: pal[2], 'stroke-width': 0.6, 'stroke-opacity': 0.5 });
      s.path(fanPetal(x, y + r * 0.35, dir - 0.9, 1, r * 0.62, 0.7, 5, 0.12, rng), { fill: wing, stroke: pal[2], 'stroke-width': 0.6, 'stroke-opacity': 0.5 });
      s.ellipse(x, y + r * 0.38, r * 0.14, r * 0.22, { fill: pal[1] });
      s.close('g');
    }
  },
};

const queenAnnesLace: ShapeSpec = {
  w: 180, h: 180, ax: 90, ay: 174, orient: 'along',
  draw(s, pal, rng) {
    const umbels: [number, number][] = [];
    const n = 15;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const a = Math.PI * (1.05 + t * 0.9);
      const rr = 62 + Math.sin(t * Math.PI) * 14 + (rng() - 0.5) * 10;
      umbels.push([90 + Math.cos(a) * rr * 1.15, 96 + Math.sin(a) * rr * 0.75]);
    }
    for (let i = 0; i < 6; i++) umbels.push([62 + i * 11 + (rng() - 0.5) * 6, 60 + (rng() - 0.5) * 16]);
    for (const [x, y] of umbels) {
      s.path(`M90 150Q${F((90 + x) / 2)} ${F((150 + y) / 2 + 6)} ${F(x)} ${F(y)}`, { stroke: GREEN[1], 'stroke-width': 0.9, 'stroke-opacity': 0.55, fill: 'none' });
    }
    s.path('M90 174L90 148', { stroke: STEM, 'stroke-width': 3 });
    s.open('g', { filter: s.shadow(1.5, 2, 0.35) });
    for (const [x, y] of umbels) {
      for (let k = 0; k < 14; k++) {
        const a = rng() * Math.PI * 2;
        const [dx, dy] = pt(x, y, a, rng() * 9);
        s.circle(dx, dy, 2.2 + rng() * 1.2, {
          fill: s.radial(dx - 0.6, dy - 0.8, 3.2, [[0, pal[1]], [0.7, pal[0]], [1, pal[2]]]),
        });
      }
    }
    s.close('g');
  },
};

const chamomile: ShapeSpec = {
  w: 170, h: 170, ax: 85, ay: 165, orient: 'along',
  draw(s, pal, rng) {
    const heads: [number, number, number][] = [
      [40, 60, 17], [82, 34, 18], [128, 56, 16], [62, 98, 15], [112, 104, 17], [146, 26, 12], [22, 106, 12],
    ];
    for (const [x, y] of heads) subStem(s, 85, 165, x, y, 1.6, (x - 85) * 0.3);
    // Feathery leaves.
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.55;
      s.path(leafPath(85, 150, a, 26, 3), { fill: GREEN[0] });
    }
    const center: Pal = ['#f2c43a', '#ffe68a', '#c98f17'];
    for (const [x, y, r] of heads) {
      s.open('g', { filter: s.shadow(1.5, 1.5, 0.3) });
      daisy(s, x, y, r, pal, rng, center);
      // Domed centre highlight.
      s.ellipse(x - r * 0.08, y - r * 0.12, r * 0.14, r * 0.09, { fill: '#fff3b8', 'fill-opacity': 0.8 });
      s.close('g');
    }
  },
};

const nandina: ShapeSpec = {
  w: 180, h: 230, ax: 90, ay: 226, orient: 'along',
  draw(s, pal, rng) {
    const leafFill = s.linear(0, 20, 0, 230, [[0, pal[1]], [0.5, pal[0]], [1, pal[2]]]);
    const branches: { x0: number; y0: number; x1: number; y1: number; bend: number }[] = [
      { x0: 90, y0: 226, x1: 92, y1: 18, bend: 6 },
      { x0: 90, y0: 160, x1: 30, y1: 60, bend: -10 },
      { x0: 90, y0: 150, x1: 156, y1: 54, bend: 12 },
      { x0: 90, y0: 196, x1: 20, y1: 140, bend: -6 },
      { x0: 90, y0: 190, x1: 166, y1: 136, bend: 8 },
    ];
    for (const b of branches) {
      s.path(`M${b.x0} ${b.y0}Q${F((b.x0 + b.x1) / 2 + b.bend)} ${F((b.y0 + b.y1) / 2)} ${b.x1} ${b.y1}`, {
        stroke: STEM_DARK, 'stroke-width': 1.6, fill: 'none',
      });
    }
    s.open('g', { filter: s.shadow(1.5, 2, 0.35) });
    for (const b of branches) {
      const steps = b === branches[0] ? 6 : 4;
      const dirAng = Math.atan2(b.y1 - b.y0, b.x1 - b.x0);
      for (let i = 1; i <= steps; i++) {
        const t = 0.25 + (i / steps) * 0.75;
        const x = b.x0 + (b.x1 - b.x0) * t + b.bend * Math.sin(t * Math.PI) * 0.5;
        const y = b.y0 + (b.y1 - b.y0) * t;
        for (const side of [-1, 1]) {
          const a = dirAng + side * (0.75 + rng() * 0.2);
          const len = 30 + rng() * 10;
          s.path(leafPath(x, y, a, len, 6.5, side * 3), { fill: leafFill });
          const [mx, my] = [x + Math.cos(a) * len * 0.85, y + Math.sin(a) * len * 0.85];
          s.path(`M${F(x)} ${F(y)}L${F(mx)} ${F(my)}`, { stroke: pal[1], 'stroke-width': 0.6, 'stroke-opacity': 0.7 });
        }
      }
      // Terminal leaflet.
      s.path(leafPath(b.x1, b.y1, dirAng, 34, 7), { fill: leafFill });
    }
    s.close('g');
  },
};

const thlaspi: ShapeSpec = {
  w: 140, h: 220, ax: 70, ay: 215, orient: 'along',
  draw(s, pal, rng) {
    const spikes = [
      { x1: 34, y1: 24, bend: -16 },
      { x1: 76, y1: 10, bend: 4 },
      { x1: 116, y1: 34, bend: 16 },
    ];
    for (const sp of spikes) {
      const x0 = 70, y0 = 215;
      s.path(`M${x0} ${y0}Q${F((x0 + sp.x1) / 2 + sp.bend)} ${F((y0 + sp.y1) / 2)} ${sp.x1} ${sp.y1}`, {
        stroke: pal[2], 'stroke-width': 1.6, fill: 'none',
      });
      s.open('g', { filter: s.shadow(1, 1.2, 0.3) });
      for (let i = 0; i < 18; i++) {
        const t = 0.35 + (i / 18) * 0.65;
        const qx = (x0 + sp.x1) / 2 + sp.bend;
        const qy = (y0 + sp.y1) / 2;
        const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * qx + t * t * sp.x1;
        const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * qy + t * t * sp.y1;
        const side = i % 2 ? 1 : -1;
        const px = x + side * (6 + rng() * 2);
        const py = y - 2;
        s.path(`M${F(x)} ${F(y)}L${F(px)} ${F(py)}`, { stroke: pal[2], 'stroke-width': 0.8 });
        const r = 4.6 - t * 1.6;
        s.circle(px, py, r, { fill: s.radial(px - 1, py - 1, r * 1.2, [[0, pal[1]], [0.7, pal[0]], [1, pal[2]]]) });
      }
      s.close('g');
    }
  },
};

const steelGrass: ShapeSpec = {
  w: 130, h: 210, ax: 64, ay: 206, orient: 'along',
  draw(s, pal) {
    const g = s.linear(0, 0, 0, 210, [[0, pal[1]], [1, pal[2]]]);
    s.open('g', { filter: s.shadow(1, 1.5, 0.3) });
    s.path('M64 206C62 150 52 96 34 60C18 28 40 6 62 20C84 34 74 80 66 112', {
      fill: 'none', stroke: g, 'stroke-width': 3.2, 'stroke-linecap': 'round',
    });
    s.path('M66 206C68 160 80 120 98 90C112 66 104 46 92 48C78 50 76 72 82 92', {
      fill: 'none', stroke: g, 'stroke-width': 2.6, 'stroke-linecap': 'round',
    });
    s.close('g');
  },
};

const SHAPES: Record<FlowerShape, ShapeSpec> = {
  gerbera, rose, tulip, peony, calla, alstroemeria, sprayRose, delphinium,
  lisianthus, sweetPea, queenAnnesLace, chamomile, nandina, thlaspi, steelGrass,
};

export function buildFlowerArt(def: FlowerDef, color: FlowerColor, scale = 2): FlowerArt {
  const spec = SHAPES[def.shape];
  const s = new Svg(spec.w, spec.h);
  spec.draw(s, color.palette, mulberry32(hashString(def.id + color.id)));
  return {
    svg: s.toString(scale),
    width: spec.w,
    height: spec.h,
    anchorX: spec.ax,
    anchorY: spec.ay,
    orient: spec.orient,
  };
}

export function artMeta(def: FlowerDef): Omit<FlowerArt, 'svg'> {
  const spec = SHAPES[def.shape];
  return { width: spec.w, height: spec.h, anchorX: spec.ax, anchorY: spec.ay, orient: spec.orient };
}

export function svgDataUrl(svg: string): string {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
