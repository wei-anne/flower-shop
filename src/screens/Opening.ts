import { el } from '../ui/dom';
import { svgDataUrl } from '../art/flowerArt';
import { DOOR, WINDOWS, bucketSvg, doorSvg, glassSvg, streetBackdrop } from '../art/streetArt';
import { flowerTexture } from '../art/textures';
import { audio } from '../audio/audio';
import { wait } from './common';

const img = (src: string, cls: string, style = '') => el('img', { class: cls, src, alt: '', draggable: 'false', style });

/** A bunch of flower heads, as seen in a bucket or a window display. */
function bunch(items: [string, string][], spread: number, size: number, seed: number): HTMLElement {
  const b = el('div', { class: 'bunch' });
  items.forEach(([f, c], i) => {
    const k = items.length <= 1 ? 0.5 : i / (items.length - 1);
    const x = (k - 0.5) * spread + Math.sin(i * 2.3 + seed) * 8;
    const y = -Math.abs(Math.sin(i * 1.7 + seed)) * size * 0.45 - (1 - Math.abs(k - 0.5) * 2) * size * 0.25;
    const rot = (k - 0.5) * 30 + Math.sin(i + seed) * 6;
    b.append(img(flowerTexture(f, c).url, 'bunch-head', `left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${size}px;transform:translate(-50%,-50%) rotate(${rot.toFixed(0)}deg)`));
  });
  return b;
}

/**
 * The street in front of Annie's Floral Shop. Tapping pushes the door open
 * (door bell, swing, zoom into the warm light). The tap also unlocks audio,
 * which mobile browsers require.
 */
export function showOpening(parent: HTMLElement, enter: () => Promise<void>): void {
  const windows = WINDOWS.map((w, wi) =>
    el('div', { class: 'op-window', style: `left:${w.x}px;top:${w.y}px;width:${w.w}px;height:${w.h}px` }, [
      el('div', { class: 'op-display', style: `left:${w.w * 0.25}px` }, [bunch(wi ? [['peony', 'pink'], ['rose', 'white'], ['peony', 'white'], ['lisianthus', 'purple']] : [['tulip', 'pink'], ['gerbera', 'white'], ['tulip', 'yellow'], ['rose', 'pink']], 120, 64, wi)]),
      el('div', { class: 'op-display', style: `left:${w.w * 0.72}px` }, [bunch(wi ? [['delphinium', 'lightblue'], ['sweetPea', 'pink'], ['calla', 'white']] : [['alstroemeria', 'pink'], ['sprayRose', 'pink'], ['chamomile', 'white']], 100, 60, wi + 3)]),
      img(svgDataUrl(glassSvg(w.w, w.h)), 'op-glass'),
    ]),
  );
  const buckets: [number, [string, string][]][] = [
    [520, [['gerbera', 'white'], ['gerbera', 'pink'], ['gerbera', 'white'], ['gerbera', 'orange'], ['gerbera', 'white']]],
    [690, [['tulip', 'pink'], ['tulip', 'white'], ['tulip', 'pink'], ['tulip', 'purple']]],
    [1230, [['rose', 'red'], ['rose', 'pink'], ['rose', 'red'], ['rose', 'white']]],
    [1400, [['nandina', 'green'], ['delphinium', 'lightblue'], ['thlaspi', 'green'], ['delphinium', 'purple'], ['nandina', 'green']]],
  ];
  const bucketEls = buckets.map(([x, items], i) =>
    el('div', { class: 'op-bucket', style: `left:${x}px` }, [
      bunch(items, 96, 70, i * 5),
      img(svgDataUrl(bucketSvg()), 'bucket'),
    ]),
  );
  const door = img(svgDataUrl(doorSvg()), 'op-door');
  const petals = el('div', { class: 'op-petals' }, Array.from({ length: 14 }, (_, i) =>
    el('span', { class: 'petal', style: `--x:${(Math.random() * 1920).toFixed(0)}px;--d:${(9 + Math.random() * 8).toFixed(1)}s;--w:${(-Math.random() * 16).toFixed(1)}s;--r:${(Math.random() * 360).toFixed(0)}deg;--k:${i % 3}` }),
  ));
  const scene = el('div', { class: 'op-scene' }, [
    img(svgDataUrl(streetBackdrop()), 'op-bg'),
    ...windows,
    el('div', { class: 'op-sign' }, [el('div', { class: 'op-sign-en' }, "Annie's Floral Shop")]),
    el('div', { class: 'op-door-light', style: `left:${DOOR.x}px;top:${DOOR.y}px;width:${DOOR.w}px;height:${DOOR.h}px` }),
    el('div', { class: 'op-door-wrap', style: `left:${DOOR.x}px;top:${DOOR.y}px;width:${DOOR.w}px;height:${DOOR.h}px` }, [door]),
    ...bucketEls,
    petals,
  ]);
  const prompt = el('div', { class: 'op-prompt' }, '點擊推門進入');
  const flash = el('div', { class: 'op-flash' });
  const root = el('div', { class: 'opening' }, [scene, el('div', { class: 'op-title' }, [el('div', { class: 'op-title-place' }, 'Paris · 1er arrondissement')]), prompt, flash]);
  parent.append(root);
  requestAnimationFrame(() => root.classList.add('in'));

  let started = false;
  root.addEventListener('pointerup', async () => {
    if (started) return;
    started = true;
    audio.unlock();
    audio.play('doorbell', { delay: 0.12 });
    root.classList.add('enter');
    await wait(1900);
    await enter();
    root.classList.add('done');
    await wait(900);
    root.remove();
  });
}
