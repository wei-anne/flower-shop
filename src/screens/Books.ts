import type { Renderer } from 'pixi.js';
import { el, uprightInput } from '../ui/dom';
import { FLOWERS, FLOWER_BY_ID, type FlowerDef } from '../data/flowers';
import { FLOWER_LORE } from '../data/flowerLore';
import { RIBBON_BY_ID, WRAP_BY_ID } from '../data/wrapping';
import { saveProfile, type Profile, type Work } from '../state/profile';
import { forgetWorkImage, workImage } from '../game/workImage';
import { flowerTexture } from '../art/textures';
import { Book, type PageMaker } from './Book';
import { button } from './common';

const ROLE_LABEL = { main: '主花', filler: '配花', leaf: '葉材' } as const;

const ornament = () => {
  const o = el('div', { class: 'pg-ornament' });
  o.innerHTML = '<svg viewBox="0 0 240 20"><g fill="none" stroke="currentColor" stroke-width="1.2"><path d="M4 10H96M144 10H236"/><path d="M100 10c6-8 14-8 20 0-6 8-14 8-20 0zM120 10c6-8 14-8 20 0-6 8-14 8-20 0z"/></g><circle cx="120" cy="10" r="2.4" fill="currentColor"/></svg>';
  return o;
};

const dateText = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;
};

// ------------------------------------------------------------------ 作品圖鑑

export interface WorksBookHandlers {
  /** Take a work into the workbench (saved as a new work when finished). */
  edit(work: Work): void;
  onClose?(): void;
}

export function openWorksBook(parent: HTMLElement, profile: Profile, renderer: Renderer, h: WorksBookHandlers): Book {
  let book: Book;
  const works = () => profile.works;

  const titlePage: PageMaker = () => {
    const list = works().slice(0, 14).map((w, i) =>
      el('button', { class: 'toc-item', onclick: () => book.goTo(Math.floor((i + 1) / 2)) }, [
        el('span', { class: 'toc-name' }, w.name),
        el('span', { class: 'toc-dots' }),
        el('span', { class: 'toc-num' }, String(i + 2)),
      ]),
    );
    return el('div', { class: 'pg pg-title' }, [
      el('div', { class: 'pg-kicker' }, "Annie's Floral Shop"),
      el('div', { class: 'pg-big' }, '作品圖鑑'),
      el('div', { class: 'pg-latin' }, 'Œuvres florales'),
      ornament(),
      el('div', { class: 'pg-count' }, works().length ? `收藏了 ${works().length} 束花` : '還沒有收藏的作品'),
      list.length ? el('div', { class: 'toc' }, list) : '',
      works().length > 14 ? el('div', { class: 'pg-muted' }, `……還有 ${works().length - 14} 件`) : '',
    ]);
  };

  const emptyPage: PageMaker = () =>
    el('div', { class: 'pg pg-empty' }, [
      ornament(),
      el('p', {}, '這本書還是空白的。'),
      el('p', { class: 'pg-muted' }, '完成一束花後，選「收進作品圖鑑」，它就會被收在這裡。'),
    ]);

  const workPage = (w: Work, index: number): PageMaker => () => {
    const img = el('img', { class: 'work-photo', alt: w.name, draggable: 'false' }) as HTMLImageElement;
    const frame = el('div', { class: 'work-frame loading' }, [img, el('span', { class: 'mount tl' }), el('span', { class: 'mount tr' }), el('span', { class: 'mount bl' }), el('span', { class: 'mount br' })]);
    void workImage(renderer, w).then((url) => {
      img.src = url;
      frame.classList.remove('loading');
    });
    const mats = new Map<string, number>();
    for (const s of w.stems) mats.set(`${s.flowerId}:${s.colorId}`, (mats.get(`${s.flowerId}:${s.colorId}`) ?? 0) + 1);
    const matList = [...mats].sort((a, b) => b[1] - a[1]).map(([k, n]) => {
      const [fid, cid] = k.split(':');
      const f = FLOWER_BY_ID[fid];
      const c = f.colors.find((x) => x.id === cid) ?? f.colors[0];
      return el('li', {}, [
        el('img', { src: flowerTexture(fid, c.id).url, alt: '' }),
        el('span', { class: 'm-name' }, `${c.name}色${f.name}`),
        el('span', { class: 'm-n' }, `× ${n}`),
      ]);
    });
    const name = el('div', { class: 'work-title' }, w.name);
    return el('div', { class: 'pg pg-work' }, [
      el('div', { class: 'pg-head' }, [el('span', {}, `No. ${String(index + 1).padStart(2, '0')}`), el('span', {}, dateText(w.createdAt))]),
      frame,
      name,
      el('ul', { class: 'work-mats' }, matList),
      el('div', { class: 'work-wrap' }, `包裝　${WRAP_BY_ID[w.wrapId]?.name ?? ''}・${RIBBON_BY_ID[w.ribbonId]?.name ?? ''}`),
      el('div', { class: 'work-actions' }, [
        button('重新命名', () => rename(w)),
        button('帶進工作台修改', () => { book.close(); h.edit(w); }),
        button('刪除', () => remove(w), 'danger'),
      ]),
    ]);
  };

  const pages = (): PageMaker[] => {
    const list = works();
    const p: PageMaker[] = [titlePage];
    if (!list.length) p.push(emptyPage);
    list.forEach((w, i) => p.push(workPage(w, i)));
    return p;
  };

  const dialog = (children: (Node | string)[]) => {
    const wrap = el('div', { class: 'book-dialog' }, [el('div', { class: 'dialog small' }, children)]);
    book.root.append(wrap);
    return wrap;
  };

  const rename = (w: Work) => {
    const input = uprightInput(el('input', { class: 'name-input', maxlength: '20', value: w.name }) as HTMLInputElement, '重新命名');
    const save = () => {
      const v = input.value.trim();
      if (v) {
        w.name = v;
        saveProfile(profile);
      }
      d.remove();
      book.refresh();
    };
    input.addEventListener('keydown', (e) => e.key === 'Enter' && save());
    const d = dialog([
      el('div', { class: 'dialog-title' }, '重新命名'),
      input,
      el('div', { class: 'dialog-actions' }, [button('取消', () => d.remove()), button('儲存', save, 'primary')]),
    ]);
    setTimeout(() => input.select(), 50);
  };

  const remove = (w: Work) => {
    const d = dialog([
      el('div', { class: 'dialog-title' }, `要刪除「${w.name}」嗎？`),
      el('p', { class: 'muted center' }, '刪除後就不能復原了。'),
      el('div', { class: 'dialog-actions' }, [
        button('保留', () => d.remove()),
        button('刪除', () => {
          profile.works = profile.works.filter((x) => x.id !== w.id);
          saveProfile(profile);
          forgetWorkImage(w.id);
          d.remove();
          book.refresh();
        }, 'primary'),
      ]),
    ]);
  };

  book = new Book(parent, {
    kind: 'leather',
    coverTitle: '作品圖鑑',
    coverSub: 'Œuvres florales',
    pages,
    onClose: h.onClose,
  });
  return book;
}

// ------------------------------------------------------------------ 花語圖鑑

export function openHerbarium(parent: HTMLElement, level: number, onClose?: () => void): Book {
  let book: Book;
  const unlocked = (f: FlowerDef) => f.unlockLevel <= level;
  // Pages follow the unlock order: lower levels first (stable within a level).
  const flowers = [...FLOWERS].sort((a, b) => a.unlockLevel - b.unlockLevel);

  const titlePage: PageMaker = () =>
    el('div', { class: 'pg pg-title' }, [
      el('div', { class: 'pg-kicker' }, "Annie's Floral Shop"),
      el('div', { class: 'pg-big' }, '花語圖鑑'),
      el('div', { class: 'pg-latin' }, 'Herbarium'),
      ornament(),
      el('div', { class: 'pg-count' }, `已認識 ${flowers.filter(unlocked).length} / ${flowers.length} 種花材`),
      el('div', { class: 'toc' }, flowers.map((f, i) =>
        el('button', { class: `toc-item ${unlocked(f) ? '' : 'locked'}`, onclick: () => book.goTo(Math.floor((i + 1) / 2)) }, [
          el('span', { class: 'toc-name' }, unlocked(f) ? f.name : '？？？'),
          el('span', { class: 'toc-dots' }),
          el('span', { class: 'toc-num' }, String(i + 2)),
        ]),
      )),
    ]);

  const flowerPage = (f: FlowerDef, i: number): PageMaker => () => {
    const no = `No. ${String(i + 1).padStart(2, '0')}`;
    const specimen = el('div', { class: 'specimen' }, [
      el('img', { class: 'specimen-img', src: flowerTexture(f.id, f.colors[0].id).url, alt: '', draggable: 'false' }),
      el('span', { class: 'tape a' }),
      el('span', { class: 'tape b' }),
    ]);
    if (!unlocked(f)) {
      return el('div', { class: 'pg pg-flower locked' }, [
        el('div', { class: 'pg-head' }, [el('span', {}, no), el('span', {}, '')]),
        specimen,
        el('div', { class: 'lock-note' }, [el('div', { class: 'pg-lock' }), `花藝師 Lv.${f.unlockLevel} 解鎖`]),
      ]);
    }
    const lore = FLOWER_LORE[f.id];
    const colourMeanings = f.colors.filter((c) => c.meaning);
    return el('div', { class: 'pg pg-flower' }, [
      el('div', { class: 'pg-head' }, [el('span', {}, no), el('span', { class: 'role' }, ROLE_LABEL[f.role])]),
      specimen,
      el('div', { class: 'variants' }, f.colors.map((c) =>
        el('div', { class: 'variant' }, [el('img', { src: flowerTexture(f.id, c.id).url, alt: '' }), el('span', {}, c.name)]),
      )),
      el('div', { class: 'fl-name' }, f.name),
      el('div', { class: 'fl-latin' }, [f.nameEn, lore ? el('i', {}, `　${lore.latin}`) : '']),
      ornament(),
      f.meaning ? el('div', { class: 'fl-row' }, [el('span', { class: 'fl-label' }, '花語'), el('span', {}, f.meaning)]) : '',
      colourMeanings.length
        ? el('div', { class: 'fl-row' }, [
          el('span', { class: 'fl-label' }, '花色'),
          el('span', {}, colourMeanings.map((c) => el('span', { class: 'fl-colour' }, [el('b', {}, `${c.name}　`), c.meaning!]))),
        ])
        : '',
      lore ? el('div', { class: 'fl-row note' }, [el('span', { class: 'fl-label' }, '小知識'), el('span', {}, lore.note)]) : '',
    ]);
  };

  const pages = (): PageMaker[] => [titlePage, ...flowers.map((f, i) => flowerPage(f, i))];
  book = new Book(parent, { kind: 'botanical', coverTitle: '花語圖鑑', coverSub: 'Herbarium', pages, onClose });
  return book;
}
