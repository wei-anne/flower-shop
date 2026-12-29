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

/** The example bouquet picture; click to enlarge. */
export function exampleImage(src: string, cls = ''): HTMLElement {
  const img = el('img', { class: `example ${cls}`, src, alt: '鏈鋸人花束範例', draggable: 'false' });
  img.addEventListener('click', () => img.classList.toggle('zoom'));
  return img;
}

export function showTutorialIntro(parent: HTMLElement, example: string, start: () => void): void {
  const pages: (Node | string)[][] = [
    [
      el('div', { class: 'owner-split' }, [
        el('div', {}, [
          el('p', {}, '歡迎來到安妮花店！我是這裡的店長。'),
          el('p', {}, '最近很多人指定一部動漫主角買給喜歡的女孩子的花，你知道的，就是會變成鏈鋸的那個男生！雖然聽起來很恐怖，但那束花真的很不錯呢。'),
        ]),
        exampleImage(example),
      ]),
    ],
    [
      el('p', {}, '今天就由你來做做看吧！花材和包裝我都幫你準備好了：'),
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
    next.textContent = i < pages.length - 1 ? '繼續' : '開始製作';
  };
  const wrap = modal(parent, 'owner-dialog', [
    el('div', { class: 'owner-head' }, [ownerAvatar('lg'), el('div', { class: 'owner-name' }, '店長')]),
    body,
    el('div', { class: 'dialog-actions' }, [next]),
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

const count = (wb: Workbench, flowerId: string, colorId?: string) =>
  wb.stems.filter((s) => s.flowerId === flowerId && (!colorId || s.colorId === colorId)).length;

const STEPS: CoachStep[] = [
  {
    role: 'main',
    text: () => '主花是花束的主角。把「白色非洲菊」拖到花束上，放 3 朵以上的奇數枝，看起來比較自然。',
    done: (wb) => { const n = count(wb, 'gerbera', 'white'); return n >= 3 && n % 2 === 1; },
  },
  {
    role: 'filler',
    text: () => '接著加配花：粉色六出花、粉色多頭玫瑰和淺藍飛燕草，每種至少 1 枝，填在主花之間。',
    done: (wb) => count(wb, 'alstroemeria', 'pink') > 0 && count(wb, 'sprayRose', 'pink') > 0 && count(wb, 'delphinium', 'lightblue') > 0,
  },
  {
    role: 'leaf',
    text: () => '最後是葉材。把「南天竹」放在花束外圍，至少 2 枝，讓花束更有層次。',
    done: (wb) => count(wb, 'nandina') >= 2,
  },
  {
    text: () => '很好！你可以拖動花朵調整位置，點選花朵後也能放大縮小。滿意了就按右上角的「下一步：包裝」。',
    done: (wb) => wb.currentStep !== 'arrange',
  },
  {
    text: () => '選「白色霧面紙」和「白色緞帶」，然後按「完成花束」。',
    done: (wb) => wb.currentStep === 'done',
  },
];

/** A coach bubble that follows the player's progress through the tutorial bouquet. */
export class TutorialCoach {
  private i = 0;
  private shown = -1;
  private box = el('div', { class: 'coach' });
  private text = el('p', {});

  constructor(example: string) {
    this.box.append(ownerAvatar(), this.text, exampleImage(example, 'coach-example'));
  }

  attach(wb: Workbench): void {
    wb.overlay.append(this.box);
    this.update(wb);
  }

  update(wb: Workbench): void {
    // Steps can be completed out of order; advance past every satisfied one,
    // but fall back if the player undoes earlier work while still arranging.
    while (this.i < STEPS.length && STEPS[this.i].done(wb)) this.i++;
    while (this.i > 0 && wb.currentStep === 'arrange' && this.i <= 3 && !STEPS[this.i - 1].done(wb)) this.i--;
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
