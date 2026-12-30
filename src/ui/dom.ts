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

/**
 * True while a phone held upright shows the game turned 90° clockwise
 * (landscape content on a portrait screen, so the browser bars stay small).
 */
export let rotated = false;
export function setRotated(on: boolean): void {
  rotated = on;
  document.documentElement.classList.toggle('rotated', on);
}

/** Convert a pointer event to stage coordinates (1920×1080 design space). */
export function toStage(gameEl: HTMLElement, e: { clientX: number; clientY: number }): { x: number; y: number } {
  const r = gameEl.getBoundingClientRect();
  if (rotated) {
    // rotate(90deg): stage +x points down the screen, stage +y points left.
    const s = r.height / STAGE_W;
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    return { x: STAGE_W / 2 + dy / s, y: STAGE_H / 2 - dx / s };
  }
  return {
    x: ((e.clientX - r.left) / r.width) * STAGE_W,
    y: ((e.clientY - r.top) / r.height) * STAGE_H,
  };
}

/** Pointer position along the game's horizontal axis, in screen pixels. */
export function stageAxisX(e: { clientX: number; clientY: number }): number {
  return rotated ? e.clientY : e.clientX;
}

/** Phones and tablets: lighter effects so mobile browsers stay within memory. */
export const LITE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

type FsDoc = Document & { webkitFullscreenEnabled?: boolean; webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => void };

/** True where the page itself may go fullscreen (Android, iPad, desktop; not iPhone Safari). */
export function canFullscreen(): boolean {
  const d = document as FsDoc;
  return !!(d.fullscreenEnabled || d.webkitFullscreenEnabled);
}

export function isFullscreen(): boolean {
  const d = document as FsDoc;
  return !!(d.fullscreenElement || d.webkitFullscreenElement);
}

/** Enter or leave fullscreen; must run inside a user gesture. */
export function setFullscreen(on: boolean): void {
  const d = document as FsDoc;
  const root = document.documentElement as FsEl;
  try {
    if (on && !isFullscreen()) {
      if (root.requestFullscreen) {
        void root.requestFullscreen({ navigationUI: 'hide' }).then(() => {
          const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
          void o?.lock?.('landscape').catch(() => undefined);
        }).catch(() => undefined);
      } else root.webkitRequestFullscreen?.();
    } else if (!on && isFullscreen()) {
      if (d.exitFullscreen) void d.exitFullscreen().catch(() => undefined);
      else d.webkitExitFullscreen?.();
    }
  } catch {
    /* not allowed here */
  }
}
