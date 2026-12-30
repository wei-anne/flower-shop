import { LITE, canFullscreen, el, setFullscreen } from '../ui/dom';
import { svgDataUrl } from '../art/flowerArt';
import { DOOR, WINDOWS, doorSvg, glassSvg, streetBackdrop } from '../art/streetArt';
import { streetPlanterSvg, windowDisplaySvg } from '../art/decorArt';
import { audio } from '../audio/audio';
import { wait } from './common';

const img = (src: string, cls: string, style = '') => el('img', { class: cls, src, alt: '', draggable: 'false', style });

/**
 * The street in front of Annie's Floral Shop. Tapping pushes the door open
 * (door bell, swing, zoom into the warm light). The tap also unlocks audio,
 * which mobile browsers require.
 */
export function showOpening(parent: HTMLElement, enter: () => Promise<void>): void {
  const windows = WINDOWS.map((w, wi) =>
    el('div', { class: 'op-window', style: `left:${w.x}px;top:${w.y}px;width:${w.w}px;height:${w.h}px` }, [
      img(svgDataUrl(windowDisplaySvg(w.w, w.h, wi)), 'op-display'),
      img(svgDataUrl(glassSvg(w.w, w.h)), 'op-glass'),
    ]),
  );
  const bucketEls = [520, 690, 1230, 1400].map((x, i) =>
    img(svgDataUrl(streetPlanterSvg(i)), 'op-planter', `left:${x}px`),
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
    // Phones/tablets: take the whole screen where the browser allows it.
    if (LITE && canFullscreen()) setFullscreen(true);
    audio.unlock();
    audio.play('doorbell', { delay: 0.12, gain: 0.7 });
    root.classList.add('enter');
    await wait(1900);
    await enter();
    root.classList.add('done');
    await wait(900);
    root.remove();
  });
}
