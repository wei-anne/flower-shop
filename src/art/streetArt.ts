import { Svg, fmt as F, mulberry32 } from './svg';

/**
 * Opening scene: a Haussmann building in central Paris at golden hour, with
 * the flower shop on the ground floor. The door, sign text, window displays
 * and buckets are DOM layers on top (so they can animate).
 */
export const DOOR = { x: 860, y: 676, w: 200, h: 254 };
export const WINDOWS = [
  { x: 404, y: 742, w: 404, h: 160 },
  { x: 1112, y: 742, w: 404, h: 160 },
];
const SHOP = { x0: 360, x1: 1560, top: 530, base: 930 };

export function streetBackdrop(): string {
  const W = 1920, H = 1080;
  const s = new Svg(W, H);
  const rng = mulberry32(7);

  // Evening sky behind the rooftops.
  s.path(`M0 0H${W}V${H}H0Z`, { fill: s.linear(0, 0, 0, 400, [[0, '#6f8fa0'], [0.55, '#e7c49a'], [1, '#f2d7ae']]) });

  // Neighbouring buildings, in shadow.
  const side = s.linear(0, 0, 0, H, [[0, '#a8977d'], [1, '#6f604c']]);
  s.path(`M0 40H230V${H}H0Z`, { fill: side });
  s.path(`M1690 20H${W}V${H}H1690Z`, { fill: side });
  for (const [x, w] of [[30, 120], [1740, 130]] as const) {
    for (const y of [120, 360, 600]) {
      s.path(`M${x} ${y}h${w}v170h-${w}Z`, { fill: '#3b4146', opacity: 0.85 });
      s.path(`M${x} ${y + 150}h${w}`, { stroke: '#1b1d1f', 'stroke-width': 3 });
    }
  }

  // Mansard roof with a dormer.
  s.path('M190 70L260 0H1660L1730 70Z', { fill: s.linear(0, 0, 0, 70, [[0, '#5d6b73'], [1, '#7f8c92']]) });
  for (let x = 280; x < 1660; x += 26) s.path(`M${x} 6V70`, { stroke: '#4c585f', 'stroke-width': 1.2, opacity: 0.6 });

  // Cream stone facade.
  const stone = s.linear(0, 70, 0, SHOP.top, [[0, '#efe2c6'], [1, '#e2d1ae']]);
  s.path(`M210 70H1710V${SHOP.top}H210Z`, { fill: stone });
  for (let y = 110; y < SHOP.top; y += 38) s.path(`M210 ${y}H1710`, { stroke: '#c9b68f', 'stroke-width': 1.2, opacity: 0.55 });
  for (let y = 110, row = 0; y < SHOP.top; y += 38, row++) {
    for (let x = 210 + (row % 2) * 60; x < 1710; x += 120) s.path(`M${x} ${y}v38`, { stroke: '#c9b68f', 'stroke-width': 1, opacity: 0.35 });
  }
  // Cornices.
  for (const y of [70, 300]) {
    s.path(`M196 ${y}H1724V${y + 16}H196Z`, { fill: '#f6ecd5' });
    s.path(`M196 ${y + 16}H1724V${y + 24}H196Z`, { fill: '#b9a47c', opacity: 0.8 });
  }

  // Tall windows with stone surrounds, two floors.
  const winGlass = s.linear(0, 0, 0, 1, [[0, '#55697a'], [1, '#2c3a46']]);
  for (const [y, h] of [[110, 170], [340, 150]] as const) {
    for (let i = 0; i < 7; i++) {
      const x = 290 + i * 200;
      s.path(`M${x - 14} ${y - 12}h108v${h + 18}h-108Z`, { fill: '#f4e9d1' });
      s.path(`M${x} ${y}h80v${h}h-80Z`, { fill: winGlass, transform: `translate(0 0)` });
      s.path(`M${x} ${y}h80v${h}h-80Z`, { fill: s.linear(x, y, x + 80, y + h, [[0, '#f6d9a8', 0.45], [0.4, '#f6d9a8', 0], [1, '#000', 0.2]]) });
      s.path(`M${x + 40} ${y}v${h}M${x} ${y + h * 0.42}h80`, { stroke: '#e9dcc0', 'stroke-width': 4 });
      // A few lit rooms.
      if (rng() < 0.35) s.path(`M${x + 3} ${y + h * 0.45}h74v${h * 0.52}h-74Z`, { fill: '#f3c277', opacity: 0.45 });
    }
  }
  // Wrought-iron balcony along the first floor, with geraniums.
  const by = 470;
  s.path(`M240 ${by + 46}H1680V${by + 56}H240Z`, { fill: '#d9c8a4' });
  s.path(`M246 ${by}H1674`, { stroke: '#151617', 'stroke-width': 5 });
  s.path(`M246 ${by + 44}H1674`, { stroke: '#151617', 'stroke-width': 4 });
  for (let x = 252; x < 1674; x += 14) s.path(`M${x} ${by}V${by + 44}`, { stroke: '#151617', 'stroke-width': 1.8 });
  for (let x = 266; x < 1660; x += 56) {
    s.path(`M${x} ${by + 22}c10-16 26-16 28 0s18 16 28 0`, { stroke: '#151617', 'stroke-width': 2, fill: 'none' });
  }
  for (let i = 0; i < 7; i++) {
    const cx = 330 + i * 200;
    s.path(`M${cx - 46} ${by - 18}h92v20h-92Z`, { fill: '#6d4a2e' });
    for (let k = 0; k < 9; k++) {
      const x = cx - 40 + k * 10 + (rng() - 0.5) * 4, y = by - 22 - rng() * 14;
      s.circle(x, y + 6, 9, { fill: '#3f6b3a' });
      s.circle(x, y, 5.5, { fill: k % 3 ? '#d9465a' : '#ef7f8d' });
    }
  }

  // Stone pilasters framing the shop.
  const pil = s.linear(0, 0, 150, 0, [[0, '#d9c7a2'], [0.5, '#efe2c6'], [1, '#cdb994']]);
  for (const x of [210, 1560]) {
    s.path(`M${x} ${SHOP.top}h150V${SHOP.base}h-150Z`, { fill: pil });
    for (let y = SHOP.top + 40; y < SHOP.base; y += 50) s.path(`M${x} ${y}h150`, { stroke: '#b9a47c', 'stroke-width': 2, opacity: 0.6 });
  }

  // Shopfront: dark green painted wood.
  const green = s.linear(0, SHOP.top, 0, SHOP.base, [[0, '#24493b'], [1, '#183328']]);
  s.path(`M${SHOP.x0} ${SHOP.top}H${SHOP.x1}V${SHOP.base}H${SHOP.x0}Z`, { fill: green });
  // Sign board.
  s.path(`M380 548H1540V640H380Z`, { fill: s.linear(0, 548, 0, 640, [[0, '#1f4234'], [1, '#14291f']]) });
  s.path(`M388 556H1532V632H388Z`, { fill: 'none', stroke: '#d9b878', 'stroke-width': 2.5 });
  s.path(`M396 564H1524V624H396Z`, { fill: 'none', stroke: '#d9b878', 'stroke-width': 1, opacity: 0.6 });

  // Window interiors: warm light and shelves of flowers seen through the glass.
  for (const w of WINDOWS) {
    s.path(`M${w.x} ${w.y}h${w.w}v${w.h}h-${w.w}Z`, {
      fill: s.radial(w.x + w.w / 2, w.y + w.h * 0.8, w.w * 0.75, [[0, '#ffe2a8'], [0.6, '#e7aa62'], [1, '#8a5a32']]),
    });
    s.path(`M${w.x} ${w.y + w.h - 30}h${w.w}v30h-${w.w}Z`, { fill: '#6b4426', opacity: 0.85 });
  }
  // Door opening: the warm shop interior behind the door.
  s.path(`M${DOOR.x} ${DOOR.y}h${DOOR.w}v${DOOR.h}h-${DOOR.w}Z`, {
    fill: s.radial(DOOR.x + DOOR.w / 2, DOOR.y + DOOR.h * 0.6, DOOR.h, [[0, '#fff1cf'], [0.5, '#f0c27e'], [1, '#a8703c']]),
  });
  // Door and window frames.
  const frame = '#10241b';
  for (const w of WINDOWS) {
    s.path(`M${w.x - 12} ${w.y - 12}h${w.w + 24}v${w.h + 24}h-${w.w + 24}Z`, { fill: 'none', stroke: frame, 'stroke-width': 14 });
    s.path(`M${w.x - 20} ${w.y + w.h + 12}h${w.w + 40}v14h-${w.w + 40}Z`, { fill: '#d9b878', opacity: 0.85 });
  }
  s.path(`M${DOOR.x - 14} ${DOOR.y - 14}h${DOOR.w + 28}v${DOOR.h + 14}`, { fill: 'none', stroke: frame, 'stroke-width': 14 });
  s.path(`M${DOOR.x - 14} ${DOOR.y + DOOR.h}V${DOOR.y - 14}`, { stroke: frame, 'stroke-width': 14 });
  // Base panels under the windows.
  for (const w of WINDOWS) {
    for (let i = 0; i < 4; i++) {
      const px = w.x + i * (w.w / 4) + 8;
      s.path(`M${px} 904h${w.w / 4 - 16}v20h-${w.w / 4 - 16}Z`, { fill: 'none', stroke: '#d9b878', 'stroke-width': 1.2, opacity: 0.5 });
    }
  }

  // Awning over the windows: dark green with a scalloped cream edge.
  for (const w of [{ x: 380, w: 452 }, { x: 1088, w: 452 }]) {
    const top = 650, bot = 712;
    s.path(`M${w.x} ${top}H${w.x + w.w}L${w.x + w.w + 18} ${bot}H${w.x - 18}Z`, { fill: s.linear(0, top, 0, bot, [[0, '#1b3b2e'], [1, '#2c5a46']]) });
    for (let x = w.x; x < w.x + w.w; x += 38) s.path(`M${x} ${top}L${x - 4 + ((x - w.x) / w.w) * 0} ${bot}`, { stroke: '#123024', 'stroke-width': 10, opacity: 0.35 });
    let d = `M${w.x - 18} ${bot}`;
    const n = 12, step = (w.w + 36) / n;
    for (let i = 0; i < n; i++) d += `q${F(step / 2)} 22 ${F(step)} 0`;
    s.path(`${d}V${bot - 6}H${w.x - 18}Z`, { fill: '#efe3c6' });
    s.path(d, { fill: 'none', stroke: '#c9b48a', 'stroke-width': 1.5 });
    s.path(`M${w.x - 18} ${bot + 6}h${w.w + 36}`, { stroke: '#000', 'stroke-width': 18, opacity: 0.12, transform: 'translate(0 10)' });
  }

  // Pavement and cobbles.
  s.path(`M0 ${SHOP.base}H${W}V1000H0Z`, { fill: s.linear(0, SHOP.base, 0, 1000, [[0, '#b7ab96'], [1, '#9d907a']]) });
  for (let x = 40; x < W; x += 180) s.path(`M${x} ${SHOP.base}l-20 70`, { stroke: '#857a66', 'stroke-width': 1.5, opacity: 0.6 });
  s.path(`M0 1000H${W}V1012H0Z`, { fill: '#d6cbb5' });
  s.path(`M0 1012H${W}V${H}H0Z`, { fill: '#5d5548' });
  for (let row = 0; row < 4; row++) {
    const y = 1024 + row * 18;
    for (let x = (row % 2) * 22; x < W; x += 44) {
      s.ellipse(x, y, 20, 7 + row, { fill: row % 2 ? '#6e6556' : '#756b5b', opacity: 0.9 });
    }
  }

  // Street lamp.
  const lx = 140;
  s.path(`M${lx - 22} 1000h44l-8-24h-28Z`, { fill: '#151617' });
  s.path(`M${lx - 7} 980V420h14V980Z`, { fill: '#1d1f21' });
  s.path(`M${lx} 430c40-10 70-4 92 18`, { stroke: '#1d1f21', 'stroke-width': 7, fill: 'none' });
  s.circle(lx + 92, 520, 160, { fill: s.radial(lx + 92, 520, 160, [[0, '#ffd99a', 0.55], [1, '#ffd99a', 0]]) });
  s.path(`M${lx + 70} 452h44l10 40v40h-64v-40Z`, { fill: '#1d1f21' });
  s.path(`M${lx + 76} 494h32v32h-32Z`, { fill: '#ffe2a6' });
  s.path(`M${lx + 66} 448h52l-26-22Z`, { fill: '#151617' });

  // Golden-hour wash and vignette.
  s.path(`M0 0H${W}V${H}H0Z`, { fill: s.linear(0, 0, W, H, [[0, '#ffcf8a', 0.16], [0.6, '#ffcf8a', 0.02], [1, '#3a2a40', 0.18]]) });
  s.path(`M0 0H${W}V${H}H0Z`, { fill: s.radial(960, 640, 1150, [[0.5, '#000', 0], [1, '#000', 0.5]]) });
  return s.toString();
}

/** The shop door: green frame, big glass pane, brass handle and an "Ouvert" sign. */
export function doorSvg(): string {
  const { w, h } = DOOR;
  const s = new Svg(w, h);
  s.path(`M0 0h${w}v${h}h-${w}Z`, { fill: s.linear(0, 0, w, 0, [[0, '#1e4234'], [0.5, '#27523f'], [1, '#1a3a2d']]) });
  // Glass.
  s.path(`M22 22h${w - 44}v${h * 0.58}h-${w - 44}Z`, {
    fill: s.linear(0, 22, 0, h * 0.6, [[0, '#f8deaa', 0.82], [1, '#e2a35c', 0.86]]),
  });
  s.path(`M30 30l60 0-80 120z`, { fill: '#fff', opacity: 0.18 });
  s.path(`M${w / 2} 22v${h * 0.58}`, { stroke: '#163327', 'stroke-width': 6 });
  s.path(`M22 22h${w - 44}v${h * 0.58}h-${w - 44}Z`, { fill: 'none', stroke: '#d9b878', 'stroke-width': 2 });
  // Lower panel.
  s.path(`M30 ${h * 0.7}h${w - 60}v${h * 0.22}h-${w - 60}Z`, { fill: 'none', stroke: '#d9b878', 'stroke-width': 1.5, opacity: 0.7 });
  // Handle.
  s.path(`M${w - 30} ${h * 0.55}v34`, { stroke: '#e6c27a', 'stroke-width': 7, 'stroke-linecap': 'round' });
  s.circle(w - 30, h * 0.55 - 6, 7, { fill: '#e6c27a' });
  // Hanging sign.
  s.path(`M${w / 2 - 22} 40l22-14 22 14`, { stroke: '#7a5a2e', 'stroke-width': 1.5, fill: 'none' });
  s.path(`M${w / 2 - 44} 40h88v30h-88Z`, { fill: '#f3e6c8', stroke: '#7a5a2e', 'stroke-width': 1.5 });
  s.raw(`<text x="${w / 2}" y="61" text-anchor="middle" font-family="Cormorant Garamond, Times New Roman, serif" font-style="italic" font-size="19" fill="#2a4a3a">Ouvert</text>`);
  return s.toString();
}

/** Glass reflections laid over the window displays. */
export function glassSvg(w: number, h: number): string {
  const s = new Svg(w, h);
  s.path(`M0 0h${w}v${h}h-${w}Z`, { fill: s.linear(0, 0, w, h, [[0, '#fff', 0.2], [0.35, '#fff', 0.03], [0.5, '#fff', 0.12], [0.62, '#fff', 0], [1, '#fff', 0.08]]) });
  s.path(`M${w / 2} 0v${h}`, { stroke: '#10241b', 'stroke-width': 8 });
  s.path(`M0 ${h * 0.3}h${w}`, { stroke: '#10241b', 'stroke-width': 5 });
  return s.toString();
}

/** A zinc florist's bucket. */
export function bucketSvg(): string {
  const s = new Svg(120, 110);
  s.path('M10 14h100l-12 92H22Z', { fill: s.linear(10, 0, 110, 0, [[0, '#7d8790'], [0.35, '#c9d0d6'], [0.6, '#9aa4ac'], [1, '#68717a']]) });
  s.ellipse(60, 14, 50, 9, { fill: '#5d666e' });
  s.path('M14 30h92M18 80h84', { stroke: '#5d666e', 'stroke-width': 2, opacity: 0.6 });
  return s.toString();
}
