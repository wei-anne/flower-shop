import { el } from '../ui/dom';
import { LEVELS, levelForMaturity } from '../data/levels';
import { unlocksAt, type Profile } from '../state/profile';
import { button, flowerImg, modal, wrapChip } from './common';

/** Items unlocked at a level, as small labelled tiles. */
export function unlockTiles(level: number, locked: boolean): HTMLElement {
  const u = unlocksAt(level);
  return el('div', { class: `unlocks ${locked ? 'locked' : ''}` }, [
    ...u.flowers.map((f) => el('div', { class: 'unlock' }, [flowerImg(f.id), el('span', {}, f.name)])),
    ...[...u.wraps, ...u.ribbons].map((w) => el('div', { class: 'unlock' }, [wrapChip(w), el('span', {}, w.name)])),
  ]);
}

export function showMaturity(parent: HTMLElement, p: Profile): void {
  const lv = levelForMaturity(p.maturity);
  const next = LEVELS.find((l) => l.level === lv.level + 1);
  const pct = next ? ((p.maturity - lv.threshold) / (next.threshold - lv.threshold)) * 100 : 100;
  const rows = LEVELS.map((l) =>
    el('div', { class: `lv-row ${l.level <= lv.level ? 'got' : ''} ${l.level === lv.level ? 'now' : ''}` }, [
      el('span', { class: 'lv' }, `Lv.${l.level}`),
      el('span', { class: 'lv-title' }, l.title),
      el('span', { class: 'lv-th' }, String(l.threshold)),
      unlockTiles(l.level, l.level > lv.level),
    ]),
  );
  const wrap = modal(parent, 'maturity', [
    el('div', { class: 'dialog-title' }, '花藝師成熟度'),
    el('div', { class: 'cert' }, [
      el('div', { class: 'cert-lv' }, `Lv.${lv.level}`),
      el('div', { class: 'cert-title' }, lv.title),
      el('div', { class: 'bar big' }, [el('div', { class: 'bar-fill', style: `width:${pct}%` })]),
      el('div', { class: 'muted center' }, next ? `成熟度 ${p.maturity}・再 ${next.threshold - p.maturity} 點升到 Lv.${next.level}` : `成熟度 ${p.maturity}・已達最高等級`),
    ]),
    next ? el('div', { class: 'label-row center' }, `Lv.${next.level} 會解鎖`) : '',
    next ? unlockTiles(next.level, true) : '',
    el('div', { class: 'lv-table' }, rows),
    el('p', { class: 'muted small center' }, '只有接單會增加成熟度，每張訂單的得分就是增加的成熟度。'),
    el('div', { class: 'dialog-actions' }, [button('關閉', () => wrap.remove(), 'primary')]),
  ]);
}
