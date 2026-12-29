import { el } from '../ui/dom';
import { LEVELS, levelForMaturity } from '../data/levels';
import type { Profile } from '../state/profile';

export interface HubActions {
  order(): void;
  practice(): void;
  maturity(): void;
  tutorial(): void;
}

/** Small line icons in the gold UI style. */
const ICONS: Record<string, string> = {
  order:
    '<svg viewBox="0 0 64 64"><rect x="14" y="10" width="36" height="46" rx="4"/><path d="M24 8h16v8H24z"/><path d="M22 28h20M22 36h20M22 44h12"/></svg>',
  practice:
    '<svg viewBox="0 0 64 64"><path d="M32 54V30"/><path d="M32 30c-8-2-12-9-10-16 7 1 11 7 10 16z"/><path d="M32 34c7-3 13-1 16 5-7 3-13 1-16-5z"/><circle cx="32" cy="18" r="6"/><path d="M18 54h28"/></svg>',
  works:
    '<svg viewBox="0 0 64 64"><path d="M12 12h18c2 0 2 2 2 2v40s0-2-2-2H12z"/><path d="M52 12H34c-2 0-2 2-2 2v40s0-2 2-2h18z"/><path d="M18 22h8M38 22h8"/></svg>',
  herbarium:
    '<svg viewBox="0 0 64 64"><rect x="14" y="8" width="36" height="48" rx="3"/><path d="M32 46V22"/><path d="M32 30c-6 0-9-4-9-9 6 0 9 4 9 9zM32 38c6 0 9-4 9-9-6 0-9 4-9 9z"/></svg>',
  maturity:
    '<svg viewBox="0 0 64 64"><rect x="10" y="12" width="44" height="32" rx="2"/><path d="M18 22h28M18 30h18"/><circle cx="42" cy="44" r="7"/><path d="M38 50l-2 8 6-3 6 3-2-8"/></svg>',
};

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
    const card = (id: string, title: string, sub: string, onclick?: () => void, extra = '') =>
      el('button', { class: `hub-card ${onclick ? '' : 'soon'} ${extra}`, 'data-id': id, ...(onclick ? { onclick } : {}) }, [
        el('span', { class: 'hub-icon' }, ''),
        el('span', { class: 'hub-card-title' }, title),
        el('span', { class: 'hub-card-sub' }, sub),
      ]);
    const cards = [
      card('order', '接單', '翻開訂單夾，替客人做花', this.actions.order, 'main'),
      card('practice', '練習', '在工作台自由創作', this.actions.practice),
      card('works', '作品圖鑑', `已收藏 ${p.works.length} 件・即將開放`),
      card('herbarium', '花語圖鑑', '植物圖鑑書即將開放'),
      card('maturity', '花藝師成熟度', `Lv.${lv.level} ${lv.title}`, this.actions.maturity),
    ];
    for (const c of cards) (c.querySelector('.hub-icon') as HTMLElement).innerHTML = ICONS[c.dataset.id!];
    this.root.replaceChildren(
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
      el('div', { class: 'hub-menu' }, cards),
      el('button', { class: 'hub-link', onclick: this.actions.tutorial }, '重看新手教學'),
    );
  }
}
