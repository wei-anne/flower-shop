import { canFullscreen, el, isFullscreen, setFullscreen } from '../ui/dom';
import { audio } from '../audio/audio';
import { button, modal } from './common';

/** Volume sliders (music, effects), mute, and replaying the tutorial. */
export function showSettings(parent: HTMLElement, h: { tutorial(): void }): void {
  const slider = (label: string, key: 'music' | 'sfx') => {
    const val = el('span', { class: 'vol-val' }, `${Math.round(audio.settings[key] * 100)}`);
    const input = el('input', { type: 'range', min: '0', max: '100', value: String(Math.round(audio.settings[key] * 100)), class: 'vol' }) as HTMLInputElement;
    input.addEventListener('input', () => {
      audio.setSettings({ [key]: Number(input.value) / 100 });
      val.textContent = input.value;
    });
    if (key === 'sfx') input.addEventListener('change', () => audio.play('click'));
    return el('label', { class: 'vol-row' }, [el('span', { class: 'vol-label' }, label), input, val]);
  };
  const mute = el('button', { class: `btn toggle ${audio.settings.muted ? 'on' : ''}` }, audio.settings.muted ? '已靜音' : '靜音') as HTMLButtonElement;
  mute.addEventListener('click', () => {
    audio.setSettings({ muted: !audio.settings.muted });
    mute.classList.toggle('on', audio.settings.muted);
    mute.textContent = audio.settings.muted ? '已靜音' : '靜音';
  });
  const fs = el('button', { class: `btn toggle ${isFullscreen() ? 'on' : ''}` }, isFullscreen() ? '全螢幕中' : '全螢幕') as HTMLButtonElement;
  fs.addEventListener('click', () => {
    setFullscreen(!isFullscreen());
    setTimeout(() => {
      fs.classList.toggle('on', isFullscreen());
      fs.textContent = isFullscreen() ? '全螢幕中' : '全螢幕';
    }, 400);
  });
  const wrap = modal(parent, 'settings', [
    el('div', { class: 'dialog-title' }, '設定'),
    slider('背景音樂', 'music'),
    slider('音效', 'sfx'),
    el('div', { class: 'vol-row' }, [el('span', { class: 'vol-label' }, '聲音'), mute]),
    canFullscreen() ? el('div', { class: 'vol-row' }, [el('span', { class: 'vol-label' }, '畫面'), fs]) : '',
    el('div', { class: 'settings-sep' }),
    el('div', { class: 'vol-row' }, [el('span', { class: 'vol-label' }, '新手教學'), button('重看新手教學', () => { wrap.remove(); h.tutorial(); })]),
    el('div', { class: 'dialog-actions' }, [button('關閉', () => wrap.remove(), 'primary')]),
  ]);
}
