import { LITE, el, rotated, stageAxisX } from '../ui/dom';
import { audio } from '../audio/audio';

export type BookKind = 'leather' | 'botanical';
export type PageMaker = () => HTMLElement;

export interface BookOptions {
  kind: BookKind;
  coverTitle: string;
  coverSub: string;
  /** Builds the page list (two per spread); called again on refresh(). */
  pages: () => PageMaker[];
  onClose?: () => void;
}

export const PAGE_W = 760;
const FLIP_MS = 680;

interface Flip {
  dir: 1 | -1;
  target: number;
  leaf: HTMLElement;
  front: HTMLElement;
  back: HTMLElement;
  shadeF: HTMLElement;
  shadeB: HTMLElement;
  faceF: HTMLElement;
  faceB: HTMLElement;
}

/** Ask the browser to decode a page's images now, so they are ready when revealed. */
function predecode(page: HTMLElement): void {
  page.querySelectorAll('img').forEach((img) => {
    if (img.getAttribute('src')) void img.decode().catch(() => undefined);
  });
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * A two-page book overlay: lavish opening (cover swings open, pages flutter,
 * gold sparks), then page turns by tap, drag/swipe, arrow buttons or keys.
 */
export class Book {
  readonly root: HTMLElement;
  private book: HTMLElement;
  private leftSlot = el('div', { class: 'slot left' });
  private rightSlot = el('div', { class: 'slot right' });
  private prevBtn: HTMLButtonElement;
  private nextBtn: HTMLButtonElement;
  private indicator = el('div', { class: 'book-indicator' });
  private pages: PageMaker[] = [];
  private spread = 0;
  private busy = true;
  private closed = false;
  private press: { x: number; side: 'left' | 'right'; t: number; flip: Flip | null; p: number; scale: number } | null = null;

  constructor(parent: HTMLElement, private opts: BookOptions) {
    this.pages = opts.pages();
    const cover = el('div', { class: 'cover' }, [
      el('div', { class: 'cover-front' }, coverArt(opts)),
      el('div', { class: 'cover-back' }),
    ]);
    this.book = el('div', { class: `book ${opts.kind} closed` }, [
      el('div', { class: 'board left' }),
      el('div', { class: 'board right' }),
      this.leftSlot,
      this.rightSlot,
      el('div', { class: 'gutter' }),
      cover,
    ]);
    this.prevBtn = el('button', { class: 'book-arrow prev', 'aria-label': '上一頁', onclick: () => this.flip(-1) }) as HTMLButtonElement;
    this.nextBtn = el('button', { class: 'book-arrow next', 'aria-label': '下一頁', onclick: () => this.flip(1) }) as HTMLButtonElement;
    this.root = el('div', { class: `book-wrap ${opts.kind}` }, [
      el('div', { class: 'book-dim', onclick: () => this.close() }),
      el('div', { class: 'book-glow' }),
      el('div', { class: 'book-stage' }, [this.book]),
      el('div', { class: 'book-ui' }, [
        this.prevBtn,
        this.nextBtn,
        this.indicator,
        el('button', { class: 'btn book-close', onclick: () => this.close() }, '闔上'),
      ]),
    ]);
    this.render();
    this.book.addEventListener('pointerdown', this.onDown);
    window.addEventListener('keydown', this.onKey);
    parent.append(this.root);
    this.open();
  }

  get page(): number {
    return this.spread;
  }

  get spreadCount(): number {
    return Math.max(1, Math.ceil(this.pages.length / 2));
  }

  /** Rebuilds the pages (after edits), keeping the current spread when possible. */
  refresh(): void {
    this.pages = this.opts.pages();
    this.spread = Math.min(this.spread, this.spreadCount - 1);
    this.render();
  }

  private makePage(i: number): HTMLElement {
    const page = el('div', { class: `page ${i % 2 ? 'right' : 'left'}` });
    const make = this.pages[i];
    if (make) page.append(make());
    else page.classList.add('blank');
    return page;
  }

  private render(): void {
    this.leftSlot.replaceChildren(this.makePage(this.spread * 2));
    this.rightSlot.replaceChildren(this.makePage(this.spread * 2 + 1));
    this.updateUi();
  }

  private updateUi(): void {
    this.prevBtn.disabled = this.spread <= 0;
    this.nextBtn.disabled = this.spread >= this.spreadCount - 1;
    const a = this.spread * 2 + 1;
    this.indicator.textContent = `${a}–${a + 1} / ${this.spreadCount * 2}`;
  }

  // ------------------------------------------------------------- opening / closing

  private open(): void {
    const at = (ms: number, fn: () => void) => setTimeout(() => !this.closed && fn(), ms);
    audio.play('bookOpen', { delay: 0.3 });
    at(30, () => this.root.classList.add('in'));
    at(480, () => this.swingCover());
    (LITE ? [820] : [760, 880, 1000]).forEach((ms, i) => at(ms, () => this.flutter(i)));
    at(900, () => this.sparks());
    at(1600, () => {
      this.book.classList.remove('closed');
      this.book.style.transform = '';
      this.book.classList.add('open');
      this.root.classList.add('ready');
      this.busy = false;
    });
  }

  /** The cover swings open while the book glides to the centre. */
  private swingCover(): void {
    const cover = this.book.querySelector('.cover') as HTMLElement;
    const start = performance.now();
    const dur = 1150;
    const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
    const step = () => {
      if (this.closed) return;
      const k = Math.min(1, (performance.now() - start) / dur);
      const e = ease(k);
      this.book.style.transform = `translateX(${(-387 * (1 - e)).toFixed(1)}px) translateY(${(10 * (1 - e)).toFixed(1)}px) scale(${(0.92 + 0.08 * e).toFixed(4)})`;
      cover.style.transform = `rotateY(${(-180 * e).toFixed(2)}deg)`;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /** A blank leaf fluttering over as the book falls open. */
  private flutter(i: number): void {
    const leaf = el('div', { class: 'leaf flutter', style: `animation-delay:${i * 0.02}s` }, [
      el('div', { class: 'face front' }, [el('div', { class: 'page right blank' })]),
      el('div', { class: 'face back' }, [el('div', { class: 'page left blank' })]),
    ]);
    this.book.append(leaf);
    setTimeout(() => leaf.remove(), 700);
  }

  private sparks(): void {
    const layer = el('div', { class: 'book-sparks' });
    for (let i = 0; i < (LITE ? 16 : 54); i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 180 + Math.random() * 520;
      const dx = Math.cos(ang) * dist * 1.25;
      const dy = Math.sin(ang) * dist * 0.75 - 120;
      const size = 3 + Math.random() * 7;
      layer.append(el('span', {
        class: `spark ${Math.random() < 0.3 ? 'star' : ''}`,
        style: `--dx:${dx.toFixed(0)}px;--dy:${dy.toFixed(0)}px;--s:${size.toFixed(1)}px;--d:${(1.1 + Math.random() * 1.1).toFixed(2)}s;--w:${(Math.random() * 0.25).toFixed(2)}s`,
      }));
    }
    this.root.append(layer);
    setTimeout(() => layer.remove(), 2600);
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    audio.play('bookClose');
    this.root.classList.add('closing');
    this.book.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('keydown', this.onKey);
    this.endPress();
    setTimeout(() => {
      this.root.remove();
      this.opts.onClose?.();
    }, 420);
  }

  // ------------------------------------------------------------- page turning

  flip(dir: 1 | -1): void {
    this.goTo(this.spread + dir);
  }

  /** Turns to a spread with a single page-turn animation. */
  goTo(target: number): void {
    if (this.busy || this.press?.flip) return;
    const f = this.beginFlip(target);
    if (!f) return;
    audio.play('page');
    this.animate(f, 0, 1, FLIP_MS);
  }

  private beginFlip(target: number): Flip | null {
    if (target < 0 || target >= this.spreadCount || target === this.spread) return null;
    const dir: 1 | -1 = target > this.spread ? 1 : -1;
    const shadeF = el('div', { class: 'shade' });
    const shadeB = el('div', { class: 'shade' });
    let front: HTMLElement, back: HTMLElement;
    if (dir === 1) {
      front = this.rightSlot.firstElementChild as HTMLElement;
      back = this.makePage(target * 2);
      this.rightSlot.replaceChildren(this.makePage(target * 2 + 1));
    } else {
      front = this.leftSlot.firstElementChild as HTMLElement;
      back = this.makePage(target * 2 + 1);
      this.leftSlot.replaceChildren(this.makePage(target * 2));
    }
    const faceF = el('div', { class: 'face front' }, [front, shadeF]);
    const faceB = el('div', { class: 'face back' }, [back, shadeB]);
    const leaf = el('div', { class: `leaf ${dir === 1 ? 'on-right' : 'on-left'}` }, [faceF, faceB]);
    this.book.append(leaf);
    predecode(back);
    predecode((dir === 1 ? this.rightSlot : this.leftSlot).firstElementChild as HTMLElement);
    const f: Flip = { dir, target, leaf, front, back, shadeF, shadeB, faceF, faceB };
    this.setProgress(f, 0);
    return f;
  }

  private setProgress(f: Flip, p: number): void {
    const ang = f.dir === 1 ? -180 * p : 180 * p;
    f.leaf.style.transform = `rotateY(${ang.toFixed(2)}deg)`;
    // Hide the face turned away explicitly. Mobile Safari's backface-visibility
    // can leave the old page's image showing over the new one.
    const past = p > 0.5;
    f.faceF.style.visibility = past ? 'hidden' : 'visible';
    f.faceB.style.visibility = past ? 'visible' : 'hidden';
    // Light falls off as the page lifts, and the far side brightens as it lands.
    f.shadeF.style.opacity = (Math.sin(Math.PI * Math.min(1, p * 1.4)) * 0.38 + p * 0.25).toFixed(3);
    f.shadeB.style.opacity = ((1 - p) * 0.5).toFixed(3);
    f.leaf.style.setProperty('--lift', Math.sin(Math.PI * p).toFixed(3));
  }

  private animate(f: Flip, from: number, to: number, ms: number): void {
    this.busy = true;
    const start = performance.now();
    const dur = Math.max(160, ms * Math.abs(to - from));
    const step = () => {
      const k = Math.min(1, (performance.now() - start) / dur);
      this.setProgress(f, from + (to - from) * easeInOut(k));
      if (k < 1) requestAnimationFrame(step);
      else this.endFlip(f, to === 1);
    };
    requestAnimationFrame(step);
  }

  private endFlip(f: Flip, commit: boolean): void {
    f.leaf.style.visibility = 'hidden';
    f.leaf.remove();
    f.front.remove();
    if (commit) {
      if (f.dir === 1) this.leftSlot.replaceChildren(f.back);
      else this.rightSlot.replaceChildren(f.back);
      this.spread = f.target;
    } else if (f.dir === 1) {
      this.rightSlot.replaceChildren(f.front);
    } else {
      this.leftSlot.replaceChildren(f.front);
    }
    this.busy = false;
    this.updateUi();
  }

  private onKey = (e: KeyboardEvent): void => {
    if (e.target instanceof HTMLInputElement) return;
    if (e.key === 'ArrowRight') this.flip(1);
    else if (e.key === 'ArrowLeft') this.flip(-1);
    else if (e.key === 'Escape') this.close();
  };

  private onDown = (e: PointerEvent): void => {
    if (this.busy || this.press) return;
    const t = e.target as HTMLElement;
    if (t.closest('button, input, .no-flip')) return;
    const slot = t.closest('.slot');
    if (!slot) return;
    const r = this.book.getBoundingClientRect();
    this.press = {
      x: stageAxisX(e),
      side: slot.classList.contains('left') ? 'left' : 'right',
      t: performance.now(),
      flip: null,
      p: 0,
      scale: (rotated ? r.height : r.width) / this.book.offsetWidth || 1,
    };
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
  };

  private onMove = (e: PointerEvent): void => {
    const pr = this.press;
    if (!pr) return;
    const dx = (stageAxisX(e) - pr.x) / pr.scale;
    if (!pr.flip) {
      const forward = pr.side === 'right' && dx < -10;
      const backward = pr.side === 'left' && dx > 10;
      if (!forward && !backward) return;
      pr.flip = this.beginFlip(this.spread + (forward ? 1 : -1));
      if (!pr.flip) return;
      audio.play('page', { gain: 0.9 });
    }
    pr.p = Math.max(0, Math.min(1, Math.abs(dx) / (PAGE_W * 1.15)));
    this.setProgress(pr.flip, pr.p);
  };

  private onUp = (e: PointerEvent): void => {
    const pr = this.press;
    this.endPress();
    if (!pr) return;
    if (pr.flip) {
      const dt = performance.now() - pr.t;
      const fling = dt < 300 && pr.p > 0.08;
      this.animate(pr.flip, pr.p, pr.p > 0.3 || fling ? 1 : 0, FLIP_MS);
      return;
    }
    const moved = Math.abs((stageAxisX(e) - pr.x) / pr.scale) > 10;
    if (!moved && e.type === 'pointerup') this.flip(pr.side === 'right' ? 1 : -1);
  };

  private endPress(): void {
    this.press = null;
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
  }
}

/** Front cover: gold-tooled leather (works) or embroidered botanical cloth (herbarium). */
function coverArt(o: BookOptions): HTMLElement {
  const emblem = el('div', { class: 'cover-emblem' });
  emblem.innerHTML = o.kind === 'leather' ? WREATH_SVG : FERN_SVG;
  const corners = ['tl', 'tr', 'bl', 'br'].map((c) => {
    const n = el('div', { class: `cover-corner ${c}` });
    n.innerHTML = CORNER_SVG;
    return n;
  });
  return el('div', { class: 'cover-art' }, [
    el('div', { class: 'cover-frame' }),
    ...corners,
    emblem,
    el('div', { class: 'cover-title' }, o.coverTitle),
    el('div', { class: 'cover-sub' }, o.coverSub),
    el('div', { class: 'cover-shop' }, "Annie's Floral Shop · Paris"),
  ]);
}

const GOLD = 'stroke="#e2c27f" fill="none" stroke-linecap="round" stroke-linejoin="round"';

const CORNER_SVG = `<svg viewBox="0 0 90 90"><g ${GOLD} stroke-width="2">
<path d="M6 84V22C6 12 12 6 22 6H84"/><path d="M14 84V28c0-8 6-14 14-14h56"/>
<path d="M22 22c10 0 18 6 20 16M22 22c0 10 6 18 16 20"/><circle cx="22" cy="22" r="4" fill="#e2c27f"/>
<path d="M44 14c6 4 10 4 16 0M14 44c4 6 4 10 0 16"/></g></svg>`;

const WREATH_SVG = (() => {
  // Two laurel branches rising from a bow and curving around a rosette.
  const cx = 130, cy = 104;
  let out = '';
  for (const side of [-1, 1]) {
    const p0 = [cx + side * 12, 200], p1 = [cx + side * 118, 168], p2 = [cx + side * 70, 22];
    const at = (t: number) => [
      (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
      (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1],
    ];
    out += `<path d="M${p0[0]} ${p0[1]}Q${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}"/>`;
    for (let i = 1; i <= 8; i++) {
      const t = i / 8.6;
      const [x, y] = at(t);
      const [x2, y2] = at(t + 0.01);
      const ang = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI;
      const sz = 1 - t * 0.35;
      for (const off of [-38, 38]) {
        out += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(12 * sz).toFixed(1)}" ry="${(4.6 * sz).toFixed(1)}" transform="rotate(${(ang + off).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)}) translate(${(10 * sz).toFixed(1)} 0)"/>`;
      }
    }
  }
  const petals = Array.from({ length: 10 }, (_, i) => `<ellipse cx="${cx}" cy="${cy - 15}" rx="5.5" ry="12" transform="rotate(${i * 36} ${cx} ${cy})"/>`).join('');
  return `<svg viewBox="0 0 260 220"><g ${GOLD} stroke-width="2">${out}${petals}
<circle cx="${cx}" cy="${cy}" r="6.5" fill="#e2c27f"/><circle cx="${cx}" cy="${cy}" r="33" stroke-width="1.2"/>
<path d="M${cx - 16} 198c8 8 24 8 32 0M${cx - 8} 204l-12 14M${cx + 8} 204l12 14"/></g></svg>`;
})();

const FERN_SVG = `<svg viewBox="0 0 260 260"><g ${GOLD} stroke-width="2.2">
<path d="M130 240C128 170 132 100 130 20"/>
${Array.from({ length: 11 }, (_, i) => {
  const y = 40 + i * 18, len = 18 + Math.sin((i / 10) * Math.PI) * 56;
  return `<path d="M130 ${y}c-${(len * 0.5).toFixed(0)}-2-${(len * 0.9).toFixed(0)}-12-${len.toFixed(0)}-26"/><path d="M130 ${y}c${(len * 0.5).toFixed(0)}-2 ${(len * 0.9).toFixed(0)}-12 ${len.toFixed(0)}-26"/>`;
}).join('')}
<ellipse cx="130" cy="130" rx="118" ry="118" stroke-width="1.4"/><ellipse cx="130" cy="130" rx="110" ry="110" stroke-width="0.8"/></g></svg>`;
