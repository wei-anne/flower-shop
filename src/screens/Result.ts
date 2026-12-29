import { el } from '../ui/dom';
import { LEVELS } from '../data/levels';
import type { OrderDef } from '../data/orders';
import { CATEGORY_LABEL, CATEGORY_MAX, REACTION_LABEL, type Category, type Reaction, type ScoreResult } from '../game/scoring';
import type { MaturityGain } from '../state/profile';
import { avatar, button, countUp, modal, ownerAvatar } from './common';
import { unlockTiles } from './MaturityView';
import { audio } from '../audio/audio';

const COMMENTS: Record<Reaction, string[]> = {
  masterpiece: ['這……太美了！比我想像的還要好，我一定要拍下來！', '天啊，這束花好像會發光。謝謝你，真的謝謝你！'],
  delighted: ['好漂亮！完全是我想要的感覺，謝謝你！', '一看就很用心，對方一定會很喜歡的。'],
  satisfied: ['很不錯呢，謝謝你。', '嗯，很好看，我很喜歡。'],
  okay: ['謝謝你……我想對方也會收下的。', '嗯，還可以，謝謝你幫忙。'],
};

/** Fraction of the way through a level for a maturity value. */
function levelProgress(m: number): { level: number; pct: number } {
  let cur = LEVELS[0];
  for (const l of LEVELS) if (m >= l.threshold) cur = l;
  const next = LEVELS.find((l) => l.level === cur.level + 1);
  return { level: cur.level, pct: next ? ((m - cur.threshold) / (next.threshold - cur.threshold)) * 100 : 100 };
}

export interface ResultHandlers {
  /** Ask for a name and save; resolves when the player has chosen. */
  save(done: () => void): void;
  done(): void;
}

/** Customer rating panel shown beside the finished bouquet. */
export function showResult(parent: HTMLElement, order: OrderDef, r: ScoreResult, gain: MaturityGain, h: ResultHandlers): void {
  const comment = COMMENTS[r.reaction][Math.floor(Math.random() * 2)];
  const rows = (Object.keys(CATEGORY_LABEL) as Category[]).map((c, i) => {
    const val = el('span', { class: 'sv' }, '0');
    const row = el('div', { class: 'score-row', style: `animation-delay:${0.5 + i * 0.25}s` }, [
      el('span', { class: 'sl' }, CATEGORY_LABEL[c]),
      el('div', { class: 'bar' }, [el('div', { class: 'bar-fill', style: `--w:${(r.parts[c] / CATEGORY_MAX[c]) * 100}%;animation-delay:${0.6 + i * 0.25}s` })]),
      el('span', { class: 'sn' }, [val, el('span', { class: 'smax' }, ` / ${CATEGORY_MAX[c]}`)]),
    ]);
    countUp(val, 0, r.parts[c], 700, 600 + i * 250);
    return row;
  });
  const total = el('span', { class: 'total-num' }, '0');
  countUp(total, 0, r.total, 900, 1600);
  audio.play(`score_${r.reaction}`, { delay: 2.5 });

  const p0 = levelProgress(gain.before);
  const p1 = levelProgress(gain.after);
  const leveled = gain.levelAfter > gain.levelBefore;
  const fill = el('div', { class: 'bar-fill', style: `width:${p0.pct}%` });
  const lvLabel = el('span', { class: 'lv' }, `Lv.${gain.levelBefore}`);
  setTimeout(() => {
    fill.style.transition = 'width 0.9s ease-out';
    fill.style.width = leveled ? '100%' : `${p1.pct}%`;
    if (leveled) {
      setTimeout(() => {
        fill.style.transition = 'none';
        fill.style.width = '0%';
        lvLabel.textContent = `Lv.${gain.levelAfter}`;
        lvLabel.classList.add('up');
        requestAnimationFrame(() => {
          fill.style.transition = 'width 0.6s ease-out';
          fill.style.width = `${p1.pct}%`;
        });
      }, 1000);
    }
  }, 2600);

  const actions = el('div', { class: 'dialog-actions late' }, [
    button('不收藏', () => finish()),
    button('收進作品圖鑑', () => { wrap.remove(); h.save(() => finish(true)); }, 'primary'),
  ]);
  const panel = el('div', { class: `dialog result r-${r.reaction}` }, [
    el('div', { class: 'reaction' }, REACTION_LABEL[r.reaction]),
    el('div', { class: 'customer-say' }, [avatar(order.customer, order.tint), el('p', {}, comment)]),
    el('div', { class: 'scores' }, rows),
    el('div', { class: 'total' }, [el('span', { class: 'sl' }, '總分'), total]),
    r.badges.length ? el('div', { class: 'badges' }, r.badges.map((b) => el('span', { class: 'badge' }, b.name))) : '',
    el('div', { class: 'owner-say' }, [ownerAvatar(), el('p', {}, r.advice)]),
    el('div', { class: 'mat-gain' }, [
      lvLabel,
      el('div', { class: 'bar' }, [fill]),
      el('span', { class: 'gain' }, `成熟度 +${gain.after - gain.before}`),
    ]),
    actions,
  ]);
  const wrap = el('div', { class: 'result-wrap' }, [panel]);
  parent.append(wrap);

  let finished = false;
  const finish = (saved = false) => {
    if (finished) return;
    finished = true;
    if (!saved) wrap.remove();
    if (leveled) showLevelUp(parent, gain, h.done);
    else h.done();
  };
}

/** Celebration modal listing everything unlocked by the level(s) gained. */
export function showLevelUp(parent: HTMLElement, gain: MaturityGain, done: () => void): void {
  const levels = LEVELS.filter((l) => l.level > gain.levelBefore && l.level <= gain.levelAfter);
  const top = levels[levels.length - 1];
  audio.play('levelup', { delay: 0.15 });
  const wrap = modal(parent, 'levelup', [
    el('div', { class: 'levelup-burst' }),
    el('div', { class: 'levelup-label' }, '花藝師升級'),
    el('div', { class: 'levelup-lv' }, `Lv.${top.level}`),
    el('div', { class: 'levelup-title' }, top.title),
    el('div', { class: 'label-row center' }, '新解鎖'),
    ...levels.map((l) => unlockTiles(l.level, false)),
    el('div', { class: 'dialog-actions' }, [button('太好了', () => { wrap.remove(); done(); }, 'primary')]),
  ]);
}
