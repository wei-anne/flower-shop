import { Container, Graphics, Point, Sprite, Texture } from 'pixi.js';
import { FLOWER_BY_ID } from '../data/flowers';
import { RIBBON_BY_ID, WRAP_BY_ID } from '../data/wrapping';
import { ART_SCALE, flowerTexture, svgTexture } from '../art/textures';
import { wrapBackSvg, wrapFrontSvg, type BouquetBounds } from '../art/wrapArt';
import { leanOf, type Bouquet, type Stem, type TieGeometry } from './bouquet';

const STEM_COLOR = 0x4a7a3c;
const STEM_LIGHT = 0x86b06a;
const STEM_WIDTH = { main: 7, filler: 5, leaf: 4 } as const;
/** How far stems continue below the binding point. */
const STEM_TAIL = 150;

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
  private flowers = new Container();
  private wrapFront = new Sprite(Texture.EMPTY);
  private nodes = new Map<number, StemNode>();
  private wrapToken = 0;
  wrapped = false;
  private tailsVisible = true;

  constructor(
    private bouquet: Bouquet,
    private tie: TieGeometry,
  ) {
    this.root.addChild(this.wrapBack, this.flowers, this.wrapFront);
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
      layoutStemNode(node, s, this.tie, depth);
      if (this.wrapped) drawStem(node, s, this.tie, this.tailsVisible);
    });
    this.flowers.removeChildren();
    for (const s of this.bouquet.stems) this.flowers.addChild(this.nodes.get(s.uid)!.root);
    for (const [uid, node] of this.nodes) {
      if (!seen.has(uid)) {
        node.root.destroy({ children: true });
        this.nodes.delete(uid);
      }
    }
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
      const ax = Math.floor((local.x / ART_SCALE) + ft.art.anchorX);
      const ay = Math.floor((local.y / ART_SCALE) + ft.art.anchorY);
      if (ax < 0 || ay < 0 || ax >= ft.art.width || ay >= ft.art.height) continue;
      if (ft.alpha[ay * ft.art.width + ax] > 40) return s;
    }
    return undefined;
  }

  bounds(): BouquetBounds {
    let minX = this.tie.x - 120;
    let maxX = this.tie.x + 120;
    let minY = this.tie.y - 260;
    for (const node of this.nodes.values()) {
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
      this.wrapBack.texture = Texture.EMPTY;
      this.wrapFront.texture = Texture.EMPTY;
      this.wrapped = false;
      this.setStemTails(true);
      return;
    }
    const b = this.bounds();
    const w = WRAP_BY_ID[wrapId];
    const r = RIBBON_BY_ID[ribbonId];
    const [back, front] = await Promise.all([svgTexture(wrapBackSvg(b, w)), svgTexture(wrapFrontSvg(b, w, r))]);
    if (token !== this.wrapToken) {
      back.destroy(true);
      front.destroy(true);
      return;
    }
    const oldBack = this.wrapBack.texture;
    const oldFront = this.wrapFront.texture;
    this.wrapBack.texture = back;
    this.wrapFront.texture = front;
    if (oldBack !== Texture.EMPTY) oldBack.destroy(true);
    if (oldFront !== Texture.EMPTY) oldFront.destroy(true);
    this.wrapped = true;
    // Translucent papers show stems through the sleeve; opaque ones hide them anyway.
    this.setStemTails(w.opacity < 0.9);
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

export function layoutStemNode(node: StemNode, s: Stem, tie: TieGeometry, depth: number): void {
  const def = FLOWER_BY_ID[s.flowerId];
  const ft = flowerTexture(s.flowerId, s.colorId);
  const lean = leanOf(tie, s.x, s.y);
  const depthScale = 0.88 + 0.12 * depth;
  node.head.position.set(s.x, s.y);
  node.head.scale.set((def.size / (ft.art.width * ART_SCALE)) * s.scale * depthScale);
  node.head.rotation = ft.art.orient === 'face' ? lean * 0.35 + s.twist * 0.6 : lean + s.twist * 0.25;
  // Back layers sit slightly in shadow.
  const shade = Math.round(0xff * (0.74 + 0.26 * depth));
  node.root.tint = (shade << 16) | (shade << 8) | shade;
  drawStem(node, s, tie, true);
}

function drawStem(node: StemNode, s: Stem, tie: TieGeometry, withTail: boolean): void {
  const def = FLOWER_BY_ID[s.flowerId];
  const g = node.stem;
  const dx = s.x - tie.x;
  const dy = s.y - tie.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  // Gentle natural curve, direction set by the stem's twist.
  const bow = s.twist * 40;
  const cx = (s.x + tie.x) / 2 - uy * bow;
  const cy = (s.y + tie.y) / 2 + ux * bow;
  const w = STEM_WIDTH[def.role];
  const ex = tie.x - ux * STEM_TAIL * 0.5 + (s.twist * 30);
  const ey = tie.y + STEM_TAIL;
  g.clear();
  g.moveTo(s.x, s.y).quadraticCurveTo(cx, cy, tie.x, tie.y);
  if (withTail) g.lineTo(ex, ey);
  g.stroke({ width: w, color: STEM_COLOR, cap: 'round', join: 'round' });
  g.moveTo(s.x - 1, s.y).quadraticCurveTo(cx - 1, cy, tie.x - 1, tie.y);
  g.stroke({ width: Math.max(1, w * 0.3), color: STEM_LIGHT, alpha: 0.6, cap: 'round' });
}
