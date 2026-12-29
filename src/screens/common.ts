import { el } from '../ui/dom';
import { flowerTexture } from '../art/textures';
import { FLOWER_BY_ID } from '../data/flowers';
import type { RibbonDef, WrapDef } from '../data/wrapping';
import type { OrderDef } from '../data/orders';
import { FAMILY_LABEL } from '../data/orders';

export function button(label: string, onclick: () => unknown, kind = ''): HTMLButtonElement {
  return el('button', { class: `btn ${kind}`, onclick: () => void onclick() }, label) as HTMLButtonElement;
}

/** A centred modal over the whole stage. Returns the wrapper; call .remove() to close. */
export function modal(parent: HTMLElement, cls: string, children: (Node | string)[]): HTMLElement {
  const wrap = el('div', { class: 'modal-wrap' }, [el('div', { class: `dialog ${cls}` }, children)]);
  parent.append(wrap);
  return wrap;
}

export function avatar(name: string, tint: string, cls = ''): HTMLElement {
  return el('span', { class: `avatar ${cls}`, style: `--t:${tint}` }, name.slice(0, 1));
}

/** The shop owner's portrait badge. */
export function ownerAvatar(cls = ''): HTMLElement {
  return el('span', { class: `avatar owner ${cls}`, style: '--t:#b68a4a' }, '店');
}

export function orderDetails(o: OrderDef): HTMLElement {
  return el('div', { class: 'order-card big' }, [
    el('div', { class: 'order-head' }, [
      avatar(o.customer, o.tint, 'lg'),
      el('div', {}, [el('div', { class: 'order-name' }, o.customer), el('div', { class: 'order-who' }, o.who)]),
    ]),
    el('p', { class: 'order-text' }, `「${o.text}」`),
    el('div', { class: 'order-req' }, [
      el('div', {}, [el('span', { class: 'label' }, '心意'), ...o.intents.map((t) => el('span', { class: 'tag intent' }, t))]),
      el('div', {}, [el('span', { class: 'label' }, '色系'), el('span', { class: 'tag color' }, FAMILY_LABEL[o.palette])]),
      o.occasion ? el('div', {}, [el('span', { class: 'label' }, '場合'), el('span', { class: 'tag' }, o.occasion)]) : '',
    ]),
  ]);
}

export function flowerImg(flowerId: string, colorId?: string, cls = ''): HTMLElement {
  const f = FLOWER_BY_ID[flowerId];
  return el('img', { class: cls, src: flowerTexture(flowerId, colorId ?? f.colors[0].id).url, alt: f.name, draggable: 'false' });
}

export function wrapChip(w: WrapDef | RibbonDef): HTMLElement {
  return el('span', { class: 'chip', style: `--a:${w.palette[1]};--b:${w.palette[0]};--c:${w.palette[2]}` });
}

/** Animate a number from `from` to `to` in an element's text. */
export function countUp(node: HTMLElement, from: number, to: number, ms: number, delay = 0): void {
  const start = performance.now() + delay;
  const step = () => {
    const k = Math.max(0, Math.min(1, (performance.now() - start) / ms));
    node.textContent = String(Math.round(from + (to - from) * (1 - (1 - k) ** 3)));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
