/** Pure bouquet model: stem placement, layering and undo. No rendering here. */

export interface Stem {
  uid: number;
  flowerId: string;
  colorId: string;
  /** Head anchor position in stage coordinates. */
  x: number;
  y: number;
  /** Per-stem natural variation. */
  scale: number;
  twist: number;
}

export interface BouquetSnapshot {
  stems: Stem[];
}

export interface TieGeometry {
  /** Binding point where every stem converges. */
  x: number;
  y: number;
  minRadius: number;
  maxRadius: number;
  /** Max lean from vertical, radians. */
  maxLean: number;
}

export const MAX_STEMS = 25;
export const MIN_SCALE = 0.6;
export const MAX_SCALE = 1.5;

export const DEFAULT_TIE: TieGeometry = {
  x: 960,
  y: 800,
  minRadius: 130,
  maxRadius: 560,
  maxLean: (72 * Math.PI) / 180,
};

/** Lean of a head position from vertical, in radians (negative = left). */
export function leanOf(tie: TieGeometry, x: number, y: number): number {
  return Math.atan2(x - tie.x, tie.y - y);
}

/** Clamp a head position into the reachable fan above the tie point. */
export function constrainHead(tie: TieGeometry, x: number, y: number): { x: number; y: number } {
  let dx = x - tie.x;
  let dy = y - tie.y;
  let lean = Math.atan2(dx, -dy);
  let dist = Math.hypot(dx, dy);
  if (lean > tie.maxLean) lean = tie.maxLean;
  if (lean < -tie.maxLean) lean = -tie.maxLean;
  dist = Math.min(tie.maxRadius, Math.max(tie.minRadius, dist));
  return { x: tie.x + Math.sin(lean) * dist, y: tie.y - Math.cos(lean) * dist };
}

export class Bouquet {
  stems: Stem[] = [];
  private undoStack: string[] = [];
  private nextUid = 1;
  private listeners = new Set<() => void>();

  constructor(
    readonly tie: TieGeometry = DEFAULT_TIE,
    private rng: () => number = Math.random,
  ) {}

  onChange(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(): void {
    for (const fn of this.listeners) fn();
  }

  /** Save the current state so the next change can be undone. */
  checkpoint(): void {
    this.undoStack.push(JSON.stringify(this.stems));
    if (this.undoStack.length > 100) this.undoStack.shift();
  }

  /** Drop the most recent checkpoint (e.g. a drag that never moved). */
  discardCheckpoint(): void {
    this.undoStack.pop();
  }

  setColor(uid: number, colorId: string): void {
    const s = this.find(uid);
    if (!s || s.colorId === colorId) return;
    this.checkpoint();
    s.colorId = colorId;
    this.emit();
  }

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  get isFull(): boolean {
    return this.stems.length >= MAX_STEMS;
  }

  undo(): boolean {
    const prev = this.undoStack.pop();
    if (prev === undefined) return false;
    this.stems = JSON.parse(prev) as Stem[];
    this.emit();
    return true;
  }

  add(flowerId: string, colorId: string, x: number, y: number): Stem | null {
    if (this.isFull) return null;
    this.checkpoint();
    const p = constrainHead(this.tie, x, y);
    const stem: Stem = {
      uid: this.nextUid++,
      flowerId,
      colorId,
      x: p.x,
      y: p.y,
      scale: 0.93 + this.rng() * 0.12,
      twist: (this.rng() - 0.5) * 0.5,
    };
    this.stems.push(stem);
    this.emit();
    return stem;
  }

  /** Move without a checkpoint (call checkpoint() once when a drag starts). */
  move(uid: number, x: number, y: number): void {
    const s = this.find(uid);
    if (!s) return;
    const p = constrainHead(this.tie, x, y);
    s.x = p.x;
    s.y = p.y;
    this.emit();
  }

  /** Resize without a checkpoint (call checkpoint() once per gesture). Returns the clamped scale. */
  setScale(uid: number, scale: number): number {
    const s = this.find(uid);
    if (!s) return scale;
    s.scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
    this.emit();
    return s.scale;
  }

  remove(uid: number, withCheckpoint = true): void {
    const i = this.stems.findIndex((s) => s.uid === uid);
    if (i < 0) return;
    if (withCheckpoint) this.checkpoint();
    this.stems.splice(i, 1);
    this.emit();
  }

  /** dir = +1 brings the stem one layer toward the viewer, -1 sends it back. */
  shiftLayer(uid: number, dir: 1 | -1): boolean {
    const i = this.stems.findIndex((s) => s.uid === uid);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= this.stems.length) return false;
    this.checkpoint();
    [this.stems[i], this.stems[j]] = [this.stems[j], this.stems[i]];
    this.emit();
    return true;
  }

  clear(): void {
    if (!this.stems.length) return;
    this.checkpoint();
    this.stems = [];
    this.emit();
  }

  /** Replace all stems as one undoable change (e.g. restoring a demonstration). */
  restore(stems: Stem[]): void {
    this.checkpoint();
    this.stems = stems.map((s) => ({ ...s }));
    this.nextUid = Math.max(this.nextUid, ...stems.map((s) => s.uid + 1));
    this.emit();
  }

  load(stems: Stem[]): void {
    this.stems = stems.map((s) => ({ ...s }));
    this.nextUid = Math.max(0, ...stems.map((s) => s.uid)) + 1;
    this.undoStack = [];
    this.emit();
  }

  find(uid: number): Stem | undefined {
    return this.stems.find((s) => s.uid === uid);
  }

  /** 0 for the back-most stem, 1 for the front-most. */
  depthOf(uid: number): number {
    const n = this.stems.length;
    if (n <= 1) return 1;
    return this.stems.findIndex((s) => s.uid === uid) / (n - 1);
  }

  /** Flower usage grouped by flower and colour, for the collection listing. */
  materials(): { flowerId: string; colorId: string; count: number }[] {
    const map = new Map<string, { flowerId: string; colorId: string; count: number }>();
    for (const s of this.stems) {
      const k = `${s.flowerId}:${s.colorId}`;
      const m = map.get(k);
      if (m) m.count++;
      else map.set(k, { flowerId: s.flowerId, colorId: s.colorId, count: 1 });
    }
    return [...map.values()];
  }
}
