import { BlurFilter, Container, Graphics, Point, Sprite, Texture, type Renderer } from 'pixi.js';
import { FLOWER_BY_ID, type FlowerShape } from '../data/flowers';
import { RIBBON_BY_ID, WRAP_BY_ID } from '../data/wrapping';
import { ART_SCALE, flowerTexture, svgTexture } from '../art/textures';
import { wrapBackSvg, wrapFrontSvg, type BouquetBounds } from '../art/wrapArt';
import { leanOf, type Bouquet, type Stem, type TieGeometry } from './bouquet';

const STEM_COLOR = 0x4d7d3e;
const STEM_LIGHT = 0x9cc27e;
const STEM_DARK = 0x2c4f25;
const LEAF_COLOR = 0x4f8746;
const LEAF_LIGHT = 0x8fbf72;
const STEM_WIDTH = { main: 7, filler: 5, leaf: 4 } as const;
/** How far stems continue below the binding point. */
const STEM_TAIL = 150;
/** Widest the wrapping paper may get, in stage px. */
const MAX_WRAP_WIDTH = 720;

/** Leaves that grow along the stem itself, per flower shape. */
const STEM_LEAVES: Partial<Record<FlowerShape, { at: number[]; len: number; w: number }>> = {
  rose: { at: [0.32, 0.55], len: 40, w: 13 },
  sprayRose: { at: [0.4], len: 32, w: 11 },
  lisianthus: { at: [0.35, 0.6], len: 36, w: 9 },
  tulip: { at: [0.62], len: 110, w: 14 },
  alstroemeria: { at: [0.3, 0.5], len: 30, w: 7 },
  sweetPea: { at: [0.45], len: 26, w: 8 },
  peony: { at: [0.3], len: 44, w: 14 },
};

interface StemNode {
  root: Container;
  stem: Graphics;
  head: Sprite;
  key: string;
}

/** Renders a Bouquet model (plus optional wrapping) into a Pixi container. */
export class BouquetView {
  readonly root = new Container();
  private wrapBack = new Sprite(Texture.EMPTY);
  private shadow = new Sprite(Texture.EMPTY);
  private flowers = new Container();
  private wrapFront = new Sprite(Texture.EMPTY);
  private nodes = new Map<number, StemNode>();
  private wrapToken = 0;
  wrapped = false;
  private tailsVisible = true;

  constructor(
    private bouquet: Bouquet,
    private tie: TieGeometry,
    private renderer: Renderer,
  ) {
    this.shadow.filters = [new BlurFilter({ strength: 8, quality: 3 })];
    this.root.addChild(this.wrapBack, this.shadow, this.flowers, this.wrapFront);
    bouquet.onChange(() => this.sync());
  }

  sync(): void {
    const seen = new Set<number>();
    const n = this.bouquet.stems.length;
    this.bouquet.stems.forEach((s, i) => {
      seen.add(s.uid);
      let node = this.nodes.get(s.uid);
      const key = `${s.flowerId}:${s.colorId}`;
      if (!node || node.key !== key) {
        if (node) node.root.destroy({ children: true });
        node = createStemNode(s);
        this.nodes.set(s.uid, node);
      }
      const depth = n <= 1 ? 1 : i / (n - 1);
      layoutStemNode(node, s, this.tie, depth, this.tailsVisible);
    });
    for (const [uid, node] of this.nodes) {
      if (!seen.has(uid)) {
        node.root.destroy({ children: true });
        this.nodes.delete(uid);
      }
    }
    this.flowers.removeChildren();
    for (const s of this.bouquet.stems) this.flowers.addChild(this.nodes.get(s.uid)!.root);
  }

  /** Frees the wrapping textures (flower textures are shared and kept). */
  destroy(): void {
    for (const s of [this.wrapBack, this.wrapFront, this.shadow]) this.swap(s, Texture.EMPTY);
    this.root.destroy({ children: true });
    this.nodes.clear();
  }

  headOf(uid: number): Sprite | undefined {
    return this.nodes.get(uid)?.head;
  }

  /** Pixel-accurate pick of the front-most stem head under a stage point. */
  pick(x: number, y: number): Stem | undefined {
    const stems = this.bouquet.stems;
    for (let i = stems.length - 1; i >= 0; i--) {
      const s = stems[i];
      const node = this.nodes.get(s.uid);
      if (!node) continue;
      const ft = flowerTexture(s.flowerId, s.colorId);
      const local = node.head.toLocal(new Point(x, y));
      const ax = Math.floor(local.x / ART_SCALE + ft.art.anchorX);
      const ay = Math.floor(local.y / ART_SCALE + ft.art.anchorY);
      if (ax < 0 || ay < 0 || ax >= ft.art.width || ay >= ft.art.height) continue;
      if (ft.alpha[ay * ft.art.width + ax] > 40) return s;
    }
    return undefined;
  }

  /** Extent of all flower heads (used for presentation framing). */
  bounds(): BouquetBounds {
    return this.measure(() => true);
  }

  /**
   * Extent the wrapping paper should cover: blooms only, so greenery can
   * poke out past the paper like a real bouquet, and capped in width.
   */
  wrapBounds(): BouquetBounds {
    const hasBlooms = this.bouquet.stems.some((s) => FLOWER_BY_ID[s.flowerId].role !== 'leaf');
    const b = this.measure((s) => !hasBlooms || FLOWER_BY_ID[s.flowerId].role !== 'leaf');
    const width = b.maxX - b.minX;
    if (width > MAX_WRAP_WIDTH) {
      const c = (b.minX + b.maxX) / 2;
      b.minX = c - MAX_WRAP_WIDTH / 2;
      b.maxX = c + MAX_WRAP_WIDTH / 2;
    }
    return b;
  }

  private measure(include: (s: Stem) => boolean): BouquetBounds {
    let minX = this.tie.x - 120;
    let maxX = this.tie.x + 120;
    let minY = this.tie.y - 260;
    for (const s of this.bouquet.stems) {
      if (!include(s)) continue;
      const node = this.nodes.get(s.uid);
      if (!node) continue;
      const b = node.head.getBounds();
      minX = Math.min(minX, b.minX);
      maxX = Math.max(maxX, b.maxX);
      minY = Math.min(minY, b.minY);
    }
    return { minX, maxX, minY, tieX: this.tie.x, tieY: this.tie.y };
  }

  async setWrapping(wrapId: string | null, ribbonId: string | null): Promise<void> {
    const token = ++this.wrapToken;
    if (!wrapId || !ribbonId) {
      this.swap(this.wrapBack, Texture.EMPTY);
      this.swap(this.wrapFront, Texture.EMPTY);
      this.swap(this.shadow, Texture.EMPTY);
      this.wrapped = false;
      this.setStemTails(true);
      return;
    }
    const b = this.wrapBounds();
    const w = WRAP_BY_ID[wrapId];
    const r = RIBBON_BY_ID[ribbonId];
    const [back, front] = await Promise.all([svgTexture(wrapBackSvg(b, w)), svgTexture(wrapFrontSvg(b, w, r))]);
    if (token !== this.wrapToken) {
      back.destroy(true);
      front.destroy(true);
      return;
    }
    this.swap(this.wrapBack, back);
    this.swap(this.wrapFront, front);
    this.wrapped = true;
    // Translucent papers show stems through the sleeve; opaque ones hide them anyway.
    this.setStemTails(w.opacity < 0.9);
    this.updateShadow(w.opacity, w.palette[0]);
  }

  /** Flowers cast a soft shadow onto the paper behind them. */
  private updateShadow(paperOpacity: number, paperColor: string): void {
    const lb = this.flowers.getLocalBounds();
    const tex = this.renderer.generateTexture({ target: this.flowers, resolution: 0.5 });
    this.swap(this.shadow, tex);
    this.shadow.position.set(lb.x + 10, lb.y + 16);
    const n = parseInt(paperColor.slice(1), 16);
    const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    // Warm grey-brown on light paper (black there reads as dirt); black on dark paper.
    this.shadow.tint = lum < 0.35 ? 0x000000 : 0x6b5a44;
    this.shadow.alpha = (lum < 0.35 ? 0.4 : 0.2) * Math.max(0.35, paperOpacity);
  }

  private swap(sprite: Sprite, tex: Texture): void {
    const old = sprite.texture;
    sprite.texture = tex;
    if (old !== Texture.EMPTY && old !== tex) old.destroy(true);
  }

  private setStemTails(visible: boolean): void {
    this.tailsVisible = visible;
    for (const s of this.bouquet.stems) {
      const node = this.nodes.get(s.uid);
      if (node) drawStem(node, s, this.tie, visible);
    }
  }
}

export function createStemNode(s: Stem): StemNode {
  const ft = flowerTexture(s.flowerId, s.colorId);
  const root = new Container();
  const stem = new Graphics();
  const head = new Sprite(ft.texture);
  head.anchor.set(ft.art.anchorX / ft.art.width, ft.art.anchorY / ft.art.height);
  root.addChild(stem, head);
  return { root, stem, head, key: `${s.flowerId}:${s.colorId}` };
}

/**
 * Positions a stem node. Layer order alone gives depth: back layers are no
 * longer shrunk or darkened (darkened blooms looked muddy against white paper).
 */
export function layoutStemNode(node: StemNode, s: Stem, tie: TieGeometry, _depth: number, withTail = true): void {
  const def = FLOWER_BY_ID[s.flowerId];
  const ft = flowerTexture(s.flowerId, s.colorId);
  const lean = leanOf(tie, s.x, s.y);
  node.head.position.set(s.x, s.y);
  node.head.scale.set((def.size / (ft.art.width * ART_SCALE)) * s.scale);
  node.head.rotation = ft.art.orient === 'face' ? lean * 0.35 + s.twist * 0.6 : lean * 0.85 + s.twist * 0.25;
  drawStem(node, s, tie, withTail);
}

// ---------------------------------------------------------------- stem geometry

type P = { x: number; y: number };

function bezier(p0: P, p1: P, p2: P, p3: P, t: number): P {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return { x: a * p0.x + b * p1.x + c * p2.x + d * p3.x, y: a * p0.y + b * p1.y + c * p2.y + d * p3.y };
}

/**
 * Stem curve from the head (t=0) to the binding point (t=1). Stems rise fairly
 * upright out of the tie and arc outward toward the head, like a fountain.
 */
function stemCurve(s: Stem, tie: TieGeometry): [P, P, P, P] {
  const H = { x: s.x, y: s.y };
  const T = { x: tie.x, y: tie.y };
  const dx = H.x - T.x, dy = H.y - T.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const nx = -uy, ny = ux;
  // Near the tie: blend the chord with straight up.
  const upMix = 0.55;
  let vx = ux * (1 - upMix), vy = uy * (1 - upMix) - upMix;
  const vl = Math.hypot(vx, vy);
  vx /= vl;
  vy /= vl;
  const P2 = { x: T.x + vx * len * 0.42, y: T.y + vy * len * 0.42 };
  // Near the head: a small sideways sway set by the stem's twist.
  const sway = s.twist * 70;
  const P1 = { x: H.x - ux * len * 0.32 + nx * sway, y: H.y - uy * len * 0.32 + ny * sway };
  return [H, P1, P2, T];
}

function drawStem(node: StemNode, s: Stem, tie: TieGeometry, withTail: boolean): void {
  const def = FLOWER_BY_ID[s.flowerId];
  const g = node.stem;
  const [H, P1, P2, T] = stemCurve(s, tie);
  const w = STEM_WIDTH[def.role] * Math.min(1.25, Math.max(0.85, s.scale));

  // Sample the centre line: head → tie → tail.
  const pts: P[] = [];
  const widths: number[] = [];
  const N = 26;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    pts.push(bezier(H, P1, P2, T, t));
    widths.push(w * (0.55 + 0.45 * t));
  }
  if (withTail) {
    // Continue past the tie along the curve's tangent, bending slightly.
    const tx = T.x - P2.x, ty = T.y - P2.y;
    const tl = Math.hypot(tx, ty) || 1;
    const dirx = tx / tl, diry = ty / tl;
    const M = 8;
    for (let i = 1; i <= M; i++) {
      const k = i / M;
      const d = STEM_TAIL * k;
      pts.push({ x: T.x + dirx * d + s.twist * 18 * k * k, y: T.y + diry * d });
      widths.push(w * (1 + 0.08 * k));
    }
  }

  // Tapered outline from offset normals.
  const left: P[] = [];
  const right: P[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    let nx = -(b.y - a.y), ny = b.x - a.x;
    const nl = Math.hypot(nx, ny) || 1;
    nx /= nl;
    ny /= nl;
    const hw = widths[i] / 2;
    left.push({ x: pts[i].x + nx * hw, y: pts[i].y + ny * hw });
    right.push({ x: pts[i].x - nx * hw, y: pts[i].y - ny * hw });
  }

  g.clear();
  const outline: number[] = [];
  for (const p of left) outline.push(p.x, p.y);
  for (let i = right.length - 1; i >= 0; i--) outline.push(right[i].x, right[i].y);
  g.poly(outline).fill({ color: STEM_COLOR });
  // Shaded side and lit side give the stem a rounded look.
  strokeAlong(g, right, STEM_DARK, Math.max(1, w * 0.28), 0.55);
  const lit = pts.map((p, i) => ({ x: (p.x * 2 + left[i].x) / 3, y: (p.y * 2 + left[i].y) / 3 }));
  strokeAlong(g, lit, STEM_LIGHT, Math.max(0.8, w * 0.22), 0.55);
  if (withTail) {
    // Freshly cut end.
    const e = pts[pts.length - 1];
    g.ellipse(e.x, e.y, widths[widths.length - 1] / 2, 2.2).fill({ color: 0xc4dba0 });
  }

  // Leaves growing on the stem.
  const leaves = STEM_LEAVES[def.shape];
  if (leaves) {
    leaves.at.forEach((t, i) => {
      const p = bezier(H, P1, P2, T, t);
      const q = bezier(H, P1, P2, T, t - 0.02);
      const tangent = Math.atan2(q.y - p.y, q.x - p.x); // pointing toward the head
      const side = (i + (s.uid % 2)) % 2 ? 1 : -1;
      const ang = tangent + side * (def.shape === 'tulip' ? 0.18 : 0.62);
      drawLeaf(g, p.x, p.y, ang, leaves.len * s.scale, leaves.w * s.scale, side);
    });
  }
}

function strokeAlong(g: Graphics, pts: P[], color: number, width: number, alpha: number): void {
  g.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
  g.stroke({ width, color, alpha, cap: 'round', join: 'round' });
}

function drawLeaf(g: Graphics, x: number, y: number, ang: number, len: number, w: number, side: number): void {
  const cos = Math.cos(ang), sin = Math.sin(ang);
  const px = -sin, py = cos;
  const bend = side * len * 0.12;
  const tip = { x: x + cos * len + px * bend, y: y + sin * len + py * bend };
  const at = (f: number, off: number) => ({
    x: x + cos * len * f + px * (off + bend * f * f),
    y: y + sin * len * f + py * (off + bend * f * f),
  });
  const a1 = at(0.3, w), a2 = at(0.75, w * 0.7);
  const b1 = at(0.3, -w), b2 = at(0.75, -w * 0.7);
  g.moveTo(x, y)
    .bezierCurveTo(a1.x, a1.y, a2.x, a2.y, tip.x, tip.y)
    .bezierCurveTo(b2.x, b2.y, b1.x, b1.y, x, y)
    .fill({ color: LEAF_COLOR });
  // Lit half and midrib.
  g.moveTo(x, y)
    .bezierCurveTo(a1.x, a1.y, a2.x, a2.y, tip.x, tip.y)
    .quadraticCurveTo(at(0.5, 0).x, at(0.5, 0).y, x, y)
    .fill({ color: LEAF_LIGHT, alpha: 0.35 });
  const m = at(0.5, 0);
  g.moveTo(x, y).quadraticCurveTo(m.x, m.y, tip.x, tip.y).stroke({ width: 1, color: STEM_DARK, alpha: 0.6 });
}
