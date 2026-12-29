import { el } from '../ui/dom';
import { LEVELS, levelForMaturity } from '../data/levels';
import type { Profile } from '../state/profile';
import { svgDataUrl } from '../art/flowerArt';
import { COUNTER_TOP, certificateSvg, clipboardSvg, standingBookSvg, vaseSvg, workTableSvg } from '../art/shopArt';

export interface HubActions {
  order(): void;
  practice(): void;
  works(): void;
  herbarium(): void;
  maturity(): void;
  settings(): void;
}

interface SceneObject {
  id: string;
  title: string;
  sub: string;
  svg: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Label placement relative to the object. */
  label?: 'above' | 'below';
}

const img = (src: string, cls = '', style = '') => el('img', { class: cls, src, alt: '', draggable: 'false', style });

/**
 * The shop: each feature is an object in the room (order clipboard, work
 * table, two books, the certificate on the wall). Hover or press makes it
 * glow and shows its name.
 */
export class Hub {
  readonly root: HTMLElement;

  constructor(private profile: Profile, private actions: HubActions) {
    this.root = el('div', { class: 'hub' });
    this.render();
  }

  render(): void {
    const p = this.profile;
    const lv = levelForMaturity(p.maturity);
    const next = LEVELS.find((l) => l.level === lv.level + 1);
    const pct = next ? ((p.maturity - lv.threshold) / (next.threshold - lv.threshold)) * 100 : 100;
    const objects: SceneObject[] = [
      { id: 'maturity', title: '花藝師成熟度', sub: `Lv.${lv.level} ${lv.title}`, svg: certificateSvg(), x: 1446, y: 236, w: 260, h: 210, label: 'below' },
      { id: 'practice', title: '練習', sub: '在工作台自由創作', svg: workTableSvg(), x: 1440, y: 600, w: 460, h: 330 },
      { id: 'order', title: '接單', sub: '翻開訂單夾，替客人做花', svg: clipboardSvg(), x: 470, y: COUNTER_TOP - 238, w: 200, h: 250 },
      { id: 'works', title: '作品圖鑑', sub: `收藏了 ${p.works.length} 件作品`, svg: standingBookSvg('leather'), x: 1090, y: COUNTER_TOP - 226, w: 150, h: 230 },
      { id: 'herbarium', title: '花語圖鑑', sub: '植物圖鑑書', svg: standingBookSvg('botanical'), x: 1212, y: COUNTER_TOP - 226, w: 150, h: 230 },
    ];
    const handlers: Record<string, () => void> = {
      order: this.actions.order,
      practice: this.actions.practice,
      works: this.actions.works,
      herbarium: this.actions.herbarium,
      maturity: this.actions.maturity,
    };
    const objEls = objects.map((o) => {
      const b = el('button', {
        class: `hub-obj ${o.label === 'below' ? 'label-below' : ''}`,
        'data-id': o.id,
        style: `left:${o.x}px;top:${o.y}px;width:${o.w}px;height:${o.h}px`,
        onclick: handlers[o.id],
        onpointerdown: (e: PointerEvent) => (e.currentTarget as HTMLElement).classList.add('pressed'),
        onpointerleave: (e: PointerEvent) => (e.currentTarget as HTMLElement).classList.remove('pressed'),
        onpointerup: (e: PointerEvent) => (e.currentTarget as HTMLElement).classList.remove('pressed'),
      }, [
        img(svgDataUrl(o.svg), 'hub-obj-art'),
        el('span', { class: 'hub-obj-label' }, [el('b', {}, o.title), el('small', {}, o.sub)]),
      ]);
      return b;
    });
    this.root.replaceChildren(
      el('div', { class: 'hub-decor' }, this.decor()),
      ...objEls,
      el('div', { class: 'hub-brand' }, [
        el('div', { class: 'hub-brand-en' }, "Annie's Floral Shop"),
        el('div', { class: 'hub-brand-zh' }, '安妮花店'),
        el('div', { class: 'hub-brand-place' }, 'Paris · 1er arrondissement'),
      ]),
      el('button', { class: 'hub-level', onclick: this.actions.maturity }, [
        el('div', { class: 'hub-level-row' }, [
          el('span', { class: 'lv' }, `Lv.${lv.level}`),
          el('span', { class: 'lv-title' }, lv.title),
        ]),
        el('div', { class: 'bar' }, [el('div', { class: 'bar-fill', style: `width:${pct}%` })]),
        el('div', { class: 'hub-level-num' }, next ? `成熟度 ${p.maturity} / ${next.threshold}` : `成熟度 ${p.maturity}・已達最高等級`),
      ]),
      el('button', { class: 'hub-settings', 'aria-label': '設定', onclick: this.actions.settings }, [gearIcon()]),
    );
  }

  /** The flower vase on the counter. */
  private decor(): HTMLElement[] {
    return [img(svgDataUrl(vaseSvg()), 'decor-vase', `left:${800}px;top:${COUNTER_TOP - 234}px`)];
  }
}

function gearIcon(): HTMLElement {
  const s = el('span', { class: 'gear' });
  s.innerHTML = '<svg viewBox="0 0 48 48"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M24 6l3 5 6-1 1 6 5 3-3 5 3 5-5 3-1 6-6-1-3 5-3-5-6 1-1-6-5-3 3-5-3-5 5-3 1-6 6 1z"/><circle cx="24" cy="24" r="6"/></g></svg>';
  return s;
}
