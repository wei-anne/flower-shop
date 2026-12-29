import { el } from '../ui/dom';
import type { OrderDef } from '../data/orders';
import { FLOWER_BY_ID } from '../data/flowers';
import type { Profile, Work } from '../state/profile';
import { button, modal, orderDetails } from './common';

export interface OrderDeskHandlers {
  pick(): OrderDef;
  start(order: OrderDef, from?: Work): void;
  /** Rendered picture of a saved bouquet. */
  image(work: Work): Promise<string>;
}

/** The order clipboard: read a request, then start from scratch or from a past work. */
export function showOrderDesk(parent: HTMLElement, profile: Profile, h: OrderDeskHandlers): void {
  let order = h.pick();
  const body = el('div', { class: 'desk-body' });
  const wrap = modal(parent, 'desk', [el('div', { class: 'dialog-title' }, '今日訂單'), body]);
  const close = () => wrap.remove();

  const showOrder = () => {
    const fromWork = button('從作品開始', showWorks);
    fromWork.disabled = profile.works.length === 0;
    fromWork.title = profile.works.length ? '' : '作品圖鑑裡還沒有作品';
    body.replaceChildren(
      orderDetails(order),
      el('div', { class: 'dialog-actions' }, [
        button('回到店裡', close),
        button('換一張', () => { order = h.pick(); showOrder(); }),
        fromWork,
        button('從空白開始', () => { close(); h.start(order); }, 'primary'),
      ]),
    );
  };

  const showWorks = () => {
    const list = el('div', { class: 'work-list' }, [...profile.works].reverse().map((w) => {
      const pic = el('img', { class: 'work-pic', alt: w.name, draggable: 'false' }) as HTMLImageElement;
      void h.image(w).then((url) => (pic.src = url));
      return el('button', { class: 'work-item', onclick: () => { close(); h.start(order, w); } }, [
        el('div', { class: 'work-pic-box' }, [pic]),
        el('div', { class: 'work-name' }, w.name),
        el('div', { class: 'work-meta' }, `${new Date(w.createdAt).toLocaleDateString('zh-TW')}・${w.stems.length} 枝・${[...new Set(w.stems.map((s) => FLOWER_BY_ID[s.flowerId].name))].join('、')}`),
      ]);
    }));
    body.replaceChildren(
      el('p', { class: 'muted center' }, '選一件作品帶進工作台修改，完成後會另存為新作品。'),
      list,
      el('div', { class: 'dialog-actions' }, [button('返回訂單', showOrder)]),
    );
  };

  showOrder();
}
