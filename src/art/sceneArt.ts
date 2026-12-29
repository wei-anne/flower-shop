import { Svg, fmt as F, leafPath, mulberry32 } from './svg';

/**
 * Workbench backdrop: dusky teal greenhouse wall with arched iron windows,
 * hanging greenery, warm lamp glow and a wooden workbench.
 */
export function workbenchBackdrop(): string {
  const W = 1920, H = 1080;
  const s = new Svg(W, H);
  const rng = mulberry32(42);

  // Wall.
  s.path(`M0 0H${W}V${H}H0Z`, {
    fill: s.linear(0, 0, 0, H, [[0, '#0f2420'], [0.55, '#183731'], [1, '#0d1d1a']]),
  });

  // Arched greenhouse windows with soft daylight behind.
  const glass = s.linear(0, 80, 0, 760, [[0, '#4d7f76'], [0.6, '#2c544d'], [1, '#1b3832']]);
  const frame = '#0b1916';
  const arches = [
    { x: 150, w: 380 },
    { x: 770, w: 380 },
    { x: 1390, w: 380 },
  ];
  for (const a of arches) {
    const top = 90, bottom = 760, r = a.w / 2;
    const d = `M${a.x} ${bottom}V${top + r}A${r} ${r} 0 0 1 ${a.x + a.w} ${top + r}V${bottom}Z`;
    s.path(d, { fill: glass });
    // Diagonal light shafts.
    s.path(`M${a.x + 40} ${top + 40}L${a.x + 150} ${top + 20}L${a.x + 330} ${bottom}L${a.x + 170} ${bottom}Z`, {
      fill: '#cfe8d8', 'fill-opacity': 0.06,
    });
    // Mullions.
    for (let i = 1; i < 4; i++) {
      const x = a.x + (a.w / 4) * i;
      s.path(`M${x} ${bottom}V${top + r - Math.sqrt(Math.max(0, r * r - (x - a.x - r) ** 2)) + r * 0.02}`, {
        stroke: frame, 'stroke-width': 9,
      });
    }
    for (const y of [360, 560]) s.path(`M${a.x} ${y}H${a.x + a.w}`, { stroke: frame, 'stroke-width': 9 });
    // Ornamental fan in the arch.
    for (let i = 0; i <= 6; i++) {
      const ang = Math.PI + (i / 6) * Math.PI;
      s.path(`M${a.x + r} ${top + r}L${F(a.x + r + Math.cos(ang) * r)} ${F(top + r + Math.sin(ang) * r)}`, {
        stroke: frame, 'stroke-width': 6,
      });
    }
    s.path(d, { fill: 'none', stroke: frame, 'stroke-width': 22 });
    s.path(d, { fill: 'none', stroke: '#2f4a3f', 'stroke-width': 3, transform: 'translate(0 -3)' });
  }

  // Hanging greenery along the top.
  const vineFill = s.linear(0, 0, 0, 300, [[0, '#2e5a3a'], [1, '#18352a']]);
  for (let v = 0; v < 14; v++) {
    const x0 = 40 + v * 140 + rng() * 40;
    const len = 120 + rng() * 200;
    s.path(`M${F(x0)} 0Q${F(x0 + (rng() - 0.5) * 60)} ${F(len / 2)} ${F(x0 + (rng() - 0.5) * 40)} ${F(len)}`, {
      stroke: '#1d3a2b', 'stroke-width': 2, fill: 'none',
    });
    for (let k = 0; k < 9; k++) {
      const y = (k / 9) * len + 10;
      const side = k % 2 ? 1 : -1;
      s.path(leafPath(x0, y, Math.PI / 2 + side * 0.9, 28 + rng() * 14, 9), { fill: vineFill, 'fill-opacity': 0.95 });
    }
  }

  // Warm lamp glow behind the bouquet area.
  s.ellipse(960, 520, 620, 460, {
    fill: s.radial(960, 520, 620, [[0, '#f6d9a0', 0.32], [0.45, '#e0b36c', 0.12], [1, '#e0b36c', 0]]),
  });

  // Workbench.
  const top = 880;
  s.path(`M0 ${top - 18}H${W}V${top + 6}H0Z`, { fill: s.linear(0, top - 18, 0, top + 6, [[0, '#8a5a34'], [1, '#5a361d']]) });
  s.path(`M0 ${top}H${W}V${H}H0Z`, { fill: s.linear(0, top, 0, H, [[0, '#6b4324'], [1, '#2e1a0d']]) });
  for (let i = 0; i < 9; i++) {
    const y = top + 18 + i * 22;
    s.path(`M0 ${y}C480 ${y + (rng() - 0.5) * 8} 1440 ${y + (rng() - 0.5) * 8} ${W} ${y}`, {
      stroke: '#2a170a', 'stroke-opacity': 0.35, 'stroke-width': 1.5, fill: 'none',
    });
  }
  s.path(`M0 ${top - 18}H${W}`, { stroke: '#c89562', 'stroke-opacity': 0.5, 'stroke-width': 2 });

  // Vignette.
  s.path(`M0 0H${W}V${H}H0Z`, {
    fill: s.radial(960, 540, 1150, [[0.45, '#000', 0], [1, '#000', 0.6]]),
  });
  return s.toString();
}
