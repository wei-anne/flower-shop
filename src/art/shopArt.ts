import { Svg, fmt as F, leafPath, mulberry32 } from './svg';

/**
 * Inside Annie's Floral Shop: teal panelled walls, an arched window onto the
 * Paris street, wooden shelves, brass lamps and the shop counter. Interactive
 * objects (clipboard, books, certificate, work table) are separate SVGs placed
 * as DOM elements so they can glow on hover.
 */
export const COUNTER_TOP = 790;

export function shopBackdrop(): string {
  const W = 1920, H = 1080;
  const s = new Svg(W, H);
  const rng = mulberry32(11);

  // Wall.
  s.path(`M0 0H${W}V${H}H0Z`, { fill: s.linear(0, 0, 0, 800, [[0, '#122e28'], [0.6, '#1a3d35'], [1, '#132d27']]) });
  // Boiserie panels.
  const panel = (x: number, y: number, w: number, h: number) => {
    s.path(`M${x} ${y}h${w}v${h}h-${w}Z`, { fill: 'none', stroke: '#0a1c18', 'stroke-width': 4 });
    s.path(`M${x + 3} ${y + 3}h${w - 6}v${h - 6}h-${w - 6}Z`, { fill: 'none', stroke: '#2f5a4e', 'stroke-width': 1.5, opacity: 0.8 });
  };
  for (const x of [620, 1290, 1520, 1720]) panel(x, 130, x === 620 ? 50 : 170, 440);
  // Crown moulding.
  s.path(`M0 0H${W}V48H0Z`, { fill: s.linear(0, 0, 0, 48, [[0, '#2a1a0e'], [1, '#4a2f1b']]) });
  s.path(`M0 48H${W}`, { stroke: '#c79c5c', 'stroke-width': 2, opacity: 0.7 });
  s.path(`M0 56H${W}`, { stroke: '#0a1814', 'stroke-width': 6, opacity: 0.6 });

  // Arched window onto the street.
  const wx = 700, ww = 520, wt = 110, wb = 640, r = ww / 2;
  const arch = `M${wx} ${wb}V${wt + r}A${r} ${r} 0 0 1 ${wx + ww} ${wt + r}V${wb}Z`;
  s.path(`M${wx - 30} ${wb + 20}V${wt + r}A${r + 30} ${r + 30} 0 0 1 ${wx + ww + 30} ${wt + r}V${wb + 20}Z`, { fill: '#0c201b' });
  s.path(arch, { fill: s.linear(0, wt, 0, wb, [[0, '#93a9b0'], [0.45, '#e9c99a'], [1, '#f1d6a8']]) });
  // Street outside: the building opposite, softly out of focus.
  const out = s.blur(3);
  s.open('g', { filter: out, 'clip-path': 'url(#archclip)' });
  s.addDef(`<clipPath id="archclip"><path d="${arch}"/></clipPath>`);
  s.path(`M${wx - 20} 300H${wx + ww + 20}V${wb}H${wx - 20}Z`, { fill: '#e8d6b2' });
  s.path(`M${wx - 20} 290H${wx + ww + 20}V306H${wx - 20}Z`, { fill: '#cbb48b' });
  for (let i = 0; i < 4; i++) {
    for (const y of [330, 470]) {
      const x = wx + 30 + i * 130;
      s.path(`M${x} ${y}h70v110h-70Z`, { fill: '#56677a' });
      if (rng() < 0.5) s.path(`M${x + 4} ${y + 50}h62v56h-62Z`, { fill: '#f2c77d', opacity: 0.55 });
      s.path(`M${x - 6} ${y + 96}h82`, { stroke: '#1c1d1f', 'stroke-width': 5 });
    }
  }
  s.path(`M${wx - 20} 600H${wx + ww + 20}V${wb}H${wx - 20}Z`, { fill: '#9a8e7a' });
  s.close('g');
  // Warm light from outside and glass sheen.
  s.path(arch, { fill: s.linear(wx, wt, wx + ww, wb, [[0, '#fff', 0.16], [0.5, '#fff', 0.02], [1, '#ffd79a', 0.12]]) });
  // Iron mullions and fan.
  const iron = '#0a1612';
  for (let i = 1; i < 4; i++) {
    const x = wx + (ww / 4) * i;
    const yTop = wt + r - Math.sqrt(Math.max(0, r * r - (x - wx - r) ** 2));
    s.path(`M${F(x)} ${wb}V${F(yTop)}`, { stroke: iron, 'stroke-width': 8 });
  }
  for (const y of [400, 520]) s.path(`M${wx} ${y}H${wx + ww}`, { stroke: iron, 'stroke-width': 8 });
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI + (i / 6) * Math.PI;
    s.path(`M${wx + r} ${wt + r}L${F(wx + r + Math.cos(a) * r)} ${F(wt + r + Math.sin(a) * r)}`, { stroke: iron, 'stroke-width': 6 });
  }
  s.circle(wx + r, wt + r, 46, { fill: 'none', stroke: iron, 'stroke-width': 6 });
  s.path(arch, { fill: 'none', stroke: iron, 'stroke-width': 16 });
  s.path(arch, { fill: 'none', stroke: '#3c6153', 'stroke-width': 2, transform: 'translate(0 -4)' });
  s.path(`M${wx - 40} ${wb}h${ww + 80}v22h-${ww + 80}Z`, { fill: s.linear(0, wb, 0, wb + 22, [[0, '#8a5a34'], [1, '#4f311b']]) });

  // Wainscot.
  s.path(`M0 600H${W}V${H}H0Z`, { fill: s.linear(0, 600, 0, 820, [[0, '#4e311c'], [1, '#2f1c0f']]) });
  s.path(`M0 600H${W}V612H0Z`, { fill: '#6e4728' });
  s.path(`M0 612H${W}`, { stroke: '#c79c5c', 'stroke-width': 1.5, opacity: 0.6 });
  for (let x = 20; x < W; x += 190) {
    s.path(`M${x} 636h160v140h-160Z`, { fill: 'none', stroke: '#24150a', 'stroke-width': 3 });
    s.path(`M${x + 3} 639h154v134h-154Z`, { fill: 'none', stroke: '#6a4529', 'stroke-width': 1.2, opacity: 0.7 });
  }
  // Floor.
  s.path(`M0 800H${W}V${H}H0Z`, { fill: s.linear(0, 800, 0, H, [[0, '#4a2f1a'], [1, '#2b190c']]) });
  for (let i = -12; i <= 12; i++) s.path(`M${960 + i * 70} 800L${960 + i * 190} ${H}`, { stroke: '#1f1208', 'stroke-width': 2, opacity: 0.45 });
  // Light shafts from the window.
  s.path(`M${wx + 40} ${wt + 120}L${wx + ww - 60} ${wt + 60}L${wx + ww + 260} ${H}L${wx - 140} ${H}Z`, {
    fill: s.linear(0, wt, 0, H, [[0, '#ffe3ad', 0.1], [1, '#ffe3ad', 0]]),
  });

  // Shelving unit on the left.
  const sx = 60, sw = 520, st = 230, sb = 800;
  s.path(`M${sx} ${st}h${sw}v${sb - st}h-${sw}Z`, { fill: s.linear(0, st, 0, sb, [[0, '#3a2414'], [1, '#26170b']]) });
  for (const x of [sx, sx + sw - 22]) s.path(`M${x} ${st - 10}h22v${sb - st + 10}h-22Z`, { fill: s.linear(x, 0, x + 22, 0, [[0, '#5a3a22'], [1, '#3a2414']]) });
  s.path(`M${sx - 16} ${st - 26}h${sw + 32}v20h-${sw + 32}Z`, { fill: '#6a4428' });
  for (const y of SHELVES) {
    s.path(`M${sx} ${y}h${sw}v18h-${sw}Z`, { fill: s.linear(0, y, 0, y + 18, [[0, '#8a5c36'], [1, '#4f311b']]) });
    s.path(`M${sx} ${y + 18}h${sw}v14h-${sw}Z`, { fill: '#000', opacity: 0.25 });
  }
  // Pots, bottles and a watering can on the shelves.
  const pot = (x: number, y: number, w: number, h: number, c1: string, c2: string) => {
    s.path(`M${x - w / 2} ${y - h}h${w}l-${w * 0.12} ${h}h-${w * 0.76}Z`, { fill: s.linear(x - w / 2, 0, x + w / 2, 0, [[0, c2], [0.4, c1], [1, c2]]) });
    s.path(`M${x - w / 2 - 4} ${y - h}h${w + 8}v10h-${w + 8}Z`, { fill: c1 });
  };
  const bottle = (x: number, y: number, h: number, tint: string) => {
    s.path(`M${x - 16} ${y}v-${h * 0.6}q0-14 10-18v-${h * 0.3}h12v${h * 0.3}q10 4 10 18v${h * 0.6}Z`, { fill: tint, opacity: 0.55 });
    s.path(`M${x - 10} ${y - 6}v-${h * 0.5}`, { stroke: '#fff', 'stroke-width': 3, opacity: 0.25 });
  };
  pot(150, SHELVES[0], 70, 56, '#b86e45', '#7d4527');
  bottle(420, SHELVES[0], 70, '#7fa89a');
  bottle(470, SHELVES[0], 54, '#a7b98a');
  pot(500, SHELVES[1], 64, 50, '#c9b9a0', '#8d7f6a');
  bottle(120, SHELVES[1], 64, '#9ab3c4');
  pot(130, SHELVES[2], 80, 60, '#8b939a', '#5d666e');
  pot(470, SHELVES[2], 76, 58, '#b86e45', '#7d4527');
  // Ribbon spools.
  for (const [x, c] of [[300, '#e9dcc4'], [338, '#d79aa6'], [376, '#2f3f6b']] as const) {
    s.ellipse(x, SHELVES[2] - 22, 16, 22, { fill: c });
    s.ellipse(x, SHELVES[2] - 22, 6, 8, { fill: '#3a2414' });
  }

  // Hanging ivy from the beam.
  const vine = s.linear(0, 0, 0, 300, [[0, '#3b6b45'], [1, '#22432f']]);
  for (const x0 of [640, 1260, 1600, 1840]) {
    const len = 150 + rng() * 170;
    s.path(`M${x0} 50Q${F(x0 + (rng() - 0.5) * 50)} ${F(50 + len / 2)} ${F(x0 + (rng() - 0.5) * 30)} ${F(50 + len)}`, { stroke: '#1d3a2b', 'stroke-width': 2, fill: 'none' });
    for (let k = 0; k < 10; k++) {
      const y = 60 + (k / 10) * len;
      s.path(leafPath(x0 + (rng() - 0.5) * 10, y, Math.PI / 2 + (k % 2 ? 1 : -1) * 0.9, 24 + rng() * 12, 8), { fill: vine });
    }
  }

  // Brass pendant lamps.
  for (const lx of [600, 1340]) {
    s.circle(lx, 260, 420, { fill: s.radial(lx, 260, 420, [[0, '#ffd99a', 0.3], [0.5, '#f0b866', 0.08], [1, '#f0b866', 0]]) });
    s.path(`M${lx} 48V150`, { stroke: '#0c0c0c', 'stroke-width': 2.5 });
    s.path(`M${lx - 56} 196Q${lx - 50} 148 ${lx} 146Q${lx + 50} 148 ${lx + 56} 196Z`, { fill: s.linear(lx - 56, 0, lx + 56, 0, [[0, '#7a5a26'], [0.45, '#e2bf74'], [1, '#6a4a1c']]) });
    s.ellipse(lx, 196, 56, 9, { fill: '#ffe9bf' });
    s.ellipse(lx, 200, 22, 10, { fill: '#fff6dd' });
  }

  // Shop counter.
  const cx0 = 360, cx1 = 1400, top = COUNTER_TOP;
  s.path(`M${cx0 - 20} ${top + 40}H${cx1 + 20}V${H}H${cx0 - 20}Z`, { fill: '#000', opacity: 0.3, filter: s.blur(18) });
  s.path(`M${cx0} ${top + 26}H${cx1}V${H}H${cx0}Z`, { fill: s.linear(0, top, 0, H, [[0, '#5b3920'], [1, '#2e1b0d']]) });
  for (let i = 0; i < 4; i++) {
    const px = cx0 + 30 + i * ((cx1 - cx0 - 60) / 4);
    const pw = (cx1 - cx0 - 60) / 4 - 30;
    s.path(`M${F(px)} ${top + 60}h${F(pw)}v180h-${F(pw)}Z`, { fill: s.linear(0, top + 60, 0, top + 240, [[0, '#4a2e19'], [1, '#3a2313']]), stroke: '#22140a', 'stroke-width': 3 });
    s.path(`M${F(px + 10)} ${top + 70}h${F(pw - 20)}v160h-${F(pw - 20)}Z`, { fill: 'none', stroke: '#c79c5c', 'stroke-width': 1.2, opacity: 0.55 });
  }
  s.path(`M${cx0 - 24} ${top}H${cx1 + 24}V${top + 28}H${cx0 - 24}Z`, { fill: s.linear(0, top, 0, top + 28, [[0, '#a47448'], [0.3, '#8a5c36'], [1, '#5a3920']]) });
  s.path(`M${cx0 - 24} ${top + 1}H${cx1 + 24}`, { stroke: '#e0b880', 'stroke-width': 2, opacity: 0.7 });

  // Vignette.
  s.path(`M0 0H${W}V${H}H0Z`, { fill: s.radial(960, 520, 1150, [[0.5, '#000', 0], [1, '#000', 0.55]]) });
  return s.toString();
}

export const SHELVES = [390, 550, 710];

const goldLine = { stroke: '#e2c27f', fill: 'none', 'stroke-width': 2 };

/** 訂單夾: a clipboard with an order slip, propped on the counter. */
export function clipboardSvg(): string {
  const s = new Svg(200, 250);
  s.path('M14 22h172v220H14Z', { fill: s.linear(0, 0, 200, 0, [[0, '#7a4e2c'], [0.5, '#9a6a3e'], [1, '#6a4224']]), rx: 8 });
  s.path('M28 40h144v190H28Z', { fill: s.linear(0, 40, 0, 230, [[0, '#fbf3e1'], [1, '#eadcbd']]) });
  for (let y = 96; y < 220; y += 20) s.path(`M44 ${y}h${y > 180 ? 70 : 112}`, { stroke: '#a89878', 'stroke-width': 2 });
  s.raw('<text x="100" y="80" text-anchor="middle" font-family="Cormorant Garamond, serif" font-style="italic" font-size="22" fill="#6b4a22">Commande</text>');
  s.circle(150, 200, 16, { fill: '#e7a7b0', opacity: 0.85 });
  s.circle(150, 200, 6, { fill: '#f6d18a' });
  // Metal clip.
  s.path('M66 6h68v34H66Z', { fill: s.linear(66, 0, 134, 0, [[0, '#8f979e'], [0.5, '#e2e6ea'], [1, '#7b848b']]), rx: 6 });
  s.path('M84 16h32', { stroke: '#5d666e', 'stroke-width': 4, 'stroke-linecap': 'round' });
  return s.toString();
}

/** A standing hardback: the leather works book or the green botanical one. */
export function standingBookSvg(kind: 'leather' | 'botanical'): string {
  const s = new Svg(150, 230);
  const [a, b] = kind === 'leather' ? ['#6e3022', '#3d1812'] : ['#305640', '#18301f'];
  s.path('M10 8h126v216H10Z', { fill: s.linear(10, 0, 136, 0, [[0, b], [0.25, a], [0.8, a], [1, b]]), rx: 6 });
  s.path('M10 8h16v216H10Z', { fill: '#000', opacity: 0.28 });
  for (const y of [30, 200]) s.path(`M26 ${y}h104`, { ...goldLine, 'stroke-width': 1.6 });
  s.path('M34 40h90v150H34Z', { ...goldLine, 'stroke-width': 1.4 });
  if (kind === 'leather') {
    s.circle(79, 104, 24, goldLine);
    s.circle(79, 104, 7, { fill: '#e2c27f' });
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      s.ellipse(79 + Math.cos(ang) * 15, 104 + Math.sin(ang) * 15, 6, 3.5, { ...goldLine, 'stroke-width': 1.2, transform: `rotate(${F((ang * 180) / Math.PI)} ${F(79 + Math.cos(ang) * 15)} ${F(104 + Math.sin(ang) * 15)})` });
    }
    s.raw('<text x="79" y="166" text-anchor="middle" font-family="Cormorant Garamond, serif" font-style="italic" font-size="16" fill="#e2c27f">Œuvres</text>');
  } else {
    s.path('M79 170V58', goldLine);
    for (let i = 0; i < 7; i++) {
      const y = 66 + i * 14, l = 10 + Math.sin((i / 6) * Math.PI) * 20;
      s.path(`M79 ${y}c-${F(l * 0.5)}-1-${F(l)}-6-${F(l)}-14M79 ${y}c${F(l * 0.5)}-1 ${F(l)}-6 ${F(l)}-14`, { ...goldLine, 'stroke-width': 1.4 });
    }
    s.raw('<text x="79" y="186" text-anchor="middle" font-family="Cormorant Garamond, serif" font-style="italic" font-size="15" fill="#e2c27f">Herbarium</text>');
  }
  // Page block visible at the top edge.
  s.path('M26 6h106v4H26Z', { fill: '#efe3c6' });
  return s.toString();
}

/** 牆上證書: a framed florist certificate. */
export function certificateSvg(): string {
  const s = new Svg(260, 210);
  s.path('M0 0h260v210H0Z', { fill: s.linear(0, 0, 260, 210, [[0, '#8a6a2c'], [0.3, '#e6c779'], [0.6, '#a9833a'], [1, '#e0bf70']]) });
  s.path('M12 12h236v186H12Z', { fill: '#3a2a12' });
  s.path('M18 18h224v174H18Z', { fill: s.linear(0, 18, 0, 192, [[0, '#f7ecd2'], [1, '#e8d6ae']]) });
  s.path('M28 28h204v154H28Z', { fill: 'none', stroke: '#b8955a', 'stroke-width': 1.5 });
  s.raw('<text x="130" y="62" text-anchor="middle" font-family="Cormorant Garamond, serif" font-style="italic" font-size="22" fill="#5a3f1c">Certificat de Fleuriste</text>');
  for (const [y, w] of [[96, 140], [114, 110], [132, 124]] as const) s.path(`M${130 - w / 2} ${y}h${w}`, { stroke: '#b8a07a', 'stroke-width': 2 });
  s.circle(196, 158, 16, { fill: '#a8343a' });
  s.path('M188 172l-6 18 10-6 4 8 2-18M204 172l6 18-10-6-4 8', { fill: '#a8343a' });
  s.circle(196, 158, 9, { fill: 'none', stroke: '#e6b25c', 'stroke-width': 1.5 });
  return s.toString();
}

/** 工作台: the florist's side table with paper rolls, ribbon, scissors and greens. */
export function workTableSvg(): string {
  const s = new Svg(460, 330);
  // Paper rolls standing in a crate.
  const rolls = [['#efe7d6', '#cfc3aa'], ['#e9c7cc', '#c99aa2'], ['#f6f3ee', '#d6d0c6'], ['#2b2b2e', '#141416']];
  rolls.forEach(([c1, c2], i) => {
    const x = 40 + i * 34;
    s.path(`M${x} ${60 - (i % 2) * 18}h30v130h-30Z`, { fill: s.linear(x, 0, x + 30, 0, [[0, c2], [0.5, c1], [1, c2]]) });
    s.ellipse(x + 15, 60 - (i % 2) * 18, 15, 5, { fill: c1 });
  });
  s.path('M28 130h160v70H28Z', { fill: s.linear(0, 130, 0, 200, [[0, '#8a5c36'], [1, '#5a3920']]) });
  s.path('M28 150h160M28 174h160', { stroke: '#3a2414', 'stroke-width': 2, opacity: 0.6 });
  // Glass vase with greens.
  for (let i = 0; i < 9; i++) {
    const a = -1.1 + (i / 8) * 2.2;
    s.path(leafPath(330, 140, -Math.PI / 2 + a * 0.6, 70 + (i % 3) * 16, 12), { fill: i % 2 ? '#4f8746' : '#3b6b38' });
  }
  s.path('M300 120h60l-6 80h-48Z', { fill: '#cfe3df', opacity: 0.45 });
  s.path('M306 126v66', { stroke: '#fff', 'stroke-width': 3, opacity: 0.4 });
  // Table.
  s.path('M0 200h460v22H0Z', { fill: s.linear(0, 200, 0, 222, [[0, '#a47448'], [1, '#5a3920']]) });
  s.path('M0 201h460', { stroke: '#e0b880', 'stroke-width': 2, opacity: 0.6 });
  s.path('M24 222h22v108H24ZM414 222h22v108h-22Z', { fill: '#4a2e19' });
  s.path('M46 280h368v12H46Z', { fill: '#3a2313' });
  // Scissors and a loose ribbon on the table top.
  s.path('M232 196l60-14M232 186l60 10', { stroke: '#c9d0d6', 'stroke-width': 4, 'stroke-linecap': 'round' });
  s.circle(226, 198, 7, { fill: 'none', stroke: '#c79c5c', 'stroke-width': 3 });
  s.circle(226, 184, 7, { fill: 'none', stroke: '#c79c5c', 'stroke-width': 3 });
  s.path('M380 198c20-20 40 10 60-8', { stroke: '#e7b1ba', 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round' });
  return s.toString();
}

/** A small glass vase for the counter. */
export function vaseSvg(): string {
  const s = new Svg(90, 110);
  s.path('M20 10h50q-4 30 8 60q8 24-10 36H22Q4 94 12 70q12-30 8-60Z', { fill: '#d6ebe6', opacity: 0.42 });
  s.path('M26 20q-2 30-8 54', { stroke: '#fff', 'stroke-width': 4, opacity: 0.35, fill: 'none' });
  s.path('M16 70q30 8 58 0v4q-30 30-58 0Z', { fill: '#9cc2b8', opacity: 0.4 });
  return s.toString();
}

/** A pot or vase on the shelf to hold DOM flowers. */
export function shelfPotSvg(c1: string, c2: string): string {
  const s = new Svg(90, 70);
  s.path('M8 8h74l-10 60H18Z', { fill: s.linear(8, 0, 82, 0, [[0, c2], [0.4, c1], [1, c2]]) });
  s.path('M4 4h82v10H4Z', { fill: c1 });
  return s.toString();
}
