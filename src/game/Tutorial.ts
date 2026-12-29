import { el } from '../ui/dom';
import type { FlowerRole } from '../data/flowers';
import type { Workbench } from '../workbench/Workbench';
import { button, flowerImg, modal, ownerAvatar, wrapChip } from '../screens/common';
import { RIBBON_BY_ID, WRAP_BY_ID } from '../data/wrapping';

export const TUTORIAL_WORK_NAME = '鏈鋸人花束';

/** The tutorial recipe (SPEC §5.3). */
const RECIPE: { role: string; flowerId: string; colorId: string; label: string }[] = [
  { role: '主花', flowerId: 'gerbera', colorId: 'white', label: '白色非洲菊' },
  { role: '配花', flowerId: 'alstroemeria', colorId: 'pink', label: '粉色六出花' },
  { role: '配花', flowerId: 'sprayRose', colorId: 'pink', label: '粉色多頭玫瑰' },
  { role: '配花', flowerId: 'delphinium', colorId: 'lightblue', label: '淺藍飛燕草' },
  { role: '葉材', flowerId: 'nandina', colorId: 'green', label: '南天竹' },
];

function recipeCard(): HTMLElement {
  return el('div', { class: 'recipe' }, [
    ...RECIPE.map((r) => el('div', { class: 'recipe-item' }, [flowerImg(r.flowerId, r.colorId), el('span', { class: 'recipe-role' }, r.role), el('span', {}, r.label)])),
    el('div', { class: 'recipe-item' }, [wrapChip(WRAP_BY_ID.matte_white), el('span', { class: 'recipe-role' }, '包裝'), el('span', {}, '白色霧面紙')]),
    el('div', { class: 'recipe-item' }, [wrapChip(RIBBON_BY_ID.ribbon_white), el('span', { class: 'recipe-role' }, '緞帶'), el('span', {}, '白色緞帶')]),
  ]);
}

export function showTutorialIntro(parent: HTMLElement, start: () => void, leave: () => void): void {
  const pages: (Node | string)[][] = [
    [
      el('p', {}, '歡迎來到安妮花店！我是這裡的店長。'),
      el('p', {}, '最近很多人指定某部人氣動漫的花束，是主角要跟喜歡的女孩子見面而買的，你知道的，就是主角會變成鏈鋸的那部動漫！雖然聽起來有點恐怖，但那束花真的很不錯呢。'),
    ],
    [
      el('p', {}, '我先在工作台上示範一束給你看，用到的花材和包裝是這些：'),
      recipeCard(),
    ],
  ];
  let i = 0;
  const body = el('div', { class: 'owner-body' });
  const next = button('', () => {
    i++;
    if (i < pages.length) render();
    else { wrap.remove(); start(); }
  }, 'primary');
  const render = () => {
    body.replaceChildren(...pages[i]);
    next.textContent = i < pages.length - 1 ? '繼續' : '看看示範';
  };
  const wrap = modal(parent, 'owner-dialog', [
    el('div', { class: 'owner-head' }, [ownerAvatar('lg'), el('div', { class: 'owner-name' }, '店長')]),
    body,
    el('div', { class: 'dialog-actions' }, [button('回到店裡', () => { wrap.remove(); leave(); }), next]),
  ]);
  render();
}

export function showTutorialOutro(parent: HTMLElement, name: string, done: () => void): void {
  const wrap = modal(parent, 'owner-dialog', [
    el('div', { class: 'owner-head' }, [ownerAvatar('lg'), el('div', { class: 'owner-name' }, '店長')]),
    el('div', { class: 'owner-body' }, [
      el('p', {}, `做得真好！「${name}」已經收進作品圖鑑了。`),
      el('p', {}, '接下來就靠你接單囉。客人會替花束評分，分數會累積成花藝師成熟度。等級提升時，會解鎖新的花材和包裝。'),
      el('p', {}, '想放鬆的時候，也可以到工作台自由練習。'),
    ]),
    el('div', { class: 'dialog-actions' }, [button('開始營業', () => { wrap.remove(); done(); }, 'primary')]),
  ]);
}

interface CoachStep {
  role?: FlowerRole;
  text: (wb: Workbench) => string;
  done: (wb: Workbench) => boolean;
}

const STEPS: CoachStep[] = [
  {
    text: () => '這是我示範的鏈鋸人花束。你可以拖動花朵換位置、點選花朵後縮小或放大，也能用「前移一層」「後移一層」調整前後。改亂了就按「恢復示範」。滿意了就按右上角的「下一步：包裝」。',
    done: (wb) => wb.currentStep !== 'arrange',
  },
  {
    text: () => '示範用的是「白色霧面紙」和「白色緞帶」，你也可以換換看。選好後按「完成花束」。',
    done: (wb) => wb.currentStep === 'done',
  },
];

/** A coach bubble that follows the player's progress through the tutorial bouquet. */
export class TutorialCoach {
  private i = 0;
  private shown = -1;
  private box = el('div', { class: 'coach' });
  private text = el('p', {});

  constructor() {
    this.box.append(ownerAvatar(), this.text);
  }

  attach(wb: Workbench): void {
    wb.overlay.append(this.box);
    this.update(wb);
  }

  update(wb: Workbench): void {
    // Advance past every satisfied step; going back to arranging restarts the hints.
    while (this.i < STEPS.length && STEPS[this.i].done(wb)) this.i++;
    if (wb.currentStep === 'arrange') this.i = 0;
    const step = STEPS[this.i];
    if (!step) {
      this.box.remove();
      return;
    }
    // Switch the palette tab only when the step changes, so the player can still browse.
    if (this.shown !== this.i && step.role) wb.showRole(step.role);
    this.shown = this.i;
    this.text.textContent = step.text(wb);
    this.box.dataset.step = String(this.i);
  }
}
