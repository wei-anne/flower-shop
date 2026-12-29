type Child = Node | string;
type Attrs = Record<string, string | ((e: any) => void)>;

/** Tiny DOM builder: el('div', { class: 'x', onclick: fn }, [children]). */
export function el(tag: string, attrs: Attrs = {}, children: Child | Child[] = []): HTMLElement {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (k === 'value' && node instanceof HTMLInputElement) node.value = v;
    else node.setAttribute(k, v);
  }
  for (const c of Array.isArray(children) ? children : [children]) {
    if (c === '') continue;
    node.append(c);
  }
  return node;
}

export const STAGE_W = 1920;
export const STAGE_H = 1080;

/** Convert a pointer event to stage coordinates (1920×1080 design space). */
export function toStage(gameEl: HTMLElement, e: { clientX: number; clientY: number }): { x: number; y: number } {
  const r = gameEl.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / r.width) * STAGE_W,
    y: ((e.clientY - r.top) / r.height) * STAGE_H,
  };
}
