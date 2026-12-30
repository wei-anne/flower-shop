import { Application } from 'pixi.js';
import './styles.css';
import { preloadFlowers } from './art/textures';
import { loadProfile, saveProfile } from './state/profile';
import { audio } from './audio/audio';
import { showOpening } from './screens/Opening';
import { Game } from './game/Game';
import { LITE, STAGE_H, STAGE_W, el, setRotated } from './ui/dom';

const gameEl = document.getElementById('game')!;
document.documentElement.classList.toggle('lite', LITE);

/** Fit the 1920×1080 design stage into the window, letterboxed and centred. */
let lastScale = 1;
function fitBox(): number {
  // The upright text editor is open: the keyboard resizes the view, keep the game as it is.
  if (document.documentElement.classList.contains('editing')) return lastScale;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  // Phone held upright: turn the landscape game sideways instead of asking the
  // player to rotate, so the browser bars stay thin (portrait) and the game fills the screen.
  const turn = LITE && vh > vw;
  setRotated(turn);
  const scale = turn ? Math.min(vh / STAGE_W, vw / STAGE_H) : Math.min(vw / STAGE_W, vh / STAGE_H);
  gameEl.style.transform = `translate(-50%, -50%)${turn ? ' rotate(90deg)' : ''} scale(${scale})`;
  lastScale = scale;
  return scale;
}
// Scale right away: until then the 1920×1080 box sits with its corner at the
// screen centre, which flashed the loading panel in the bottom-right corner.
fitBox();
function fitStage(app: Application): void {
  const scale = fitBox();
  const res = Math.min(LITE ? 1.25 : 2, Math.max(0.5, scale * (window.devicePixelRatio || 1)));
  if (Math.abs(app.renderer.resolution - res) > 0.01) {
    app.renderer.resolution = res;
    app.renderer.resize(STAGE_W, STAGE_H);
    app.canvas.style.width = `${STAGE_W}px`;
    app.canvas.style.height = `${STAGE_H}px`;
  }
}

async function boot(): Promise<void> {
  const loading = el('div', { class: 'loading' }, [
    el('div', { class: 'loading-title' }, "Annie's Floral Shop"),
    el('div', { class: 'loading-sub' }, '安妮花店'),
    el('div', { class: 'loading-bar' }, [el('div', { class: 'loading-fill' })]),
  ]);
  gameEl.append(loading);
  const earlyFit = () => fitBox();
  window.addEventListener('resize', earlyFit);
  const fill = loading.querySelector('.loading-fill') as HTMLElement;

  const app = new Application();
  await app.init({
    width: STAGE_W,
    height: STAGE_H,
    background: '#0f2420',
    antialias: true,
    resolution: 1,
    autoDensity: false,
  });
  app.canvas.style.width = `${STAGE_W}px`;
  app.canvas.style.height = `${STAGE_H}px`;
  gameEl.prepend(app.canvas);
  fitStage(app);
  window.removeEventListener('resize', earlyFit);
  window.addEventListener('resize', () => fitStage(app));
  window.visualViewport?.addEventListener('resize', () => fitStage(app));

  await preloadFlowers((d, t) => (fill.style.width = `${(d / t) * 100}%`));

  const profile = loadProfile();
  audio.configure(profile.audio, (s) => {
    profile.audio = s;
    saveProfile(profile);
  });
  // Soft tick on buttons; audio itself starts on the first tap.
  gameEl.addEventListener('pointerdown', () => audio.unlock(), { capture: true });
  gameEl.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('.btn, .tab, .toc-item, .hub-level, .hub-settings')) audio.play('click');
  });
  const params = new URLSearchParams(location.search);
  // Dev override: ?level=11 to preview locked content.
  const q = Number(params.get('level'));
  const game = new Game(app, gameEl, profile, q >= 1 ? Math.min(11, q) : undefined);
  const demo = import.meta.env.DEV ? params.get('demo') : null;
  const screen = import.meta.env.DEV ? params.get('screen') : null;
  if (demo || screen) await game.start(demo ? 'practice' : screen);
  else showOpening(gameEl, () => game.start());
  loading.classList.add('out');
  setTimeout(() => loading.remove(), 700);
  if (import.meta.env.DEV) {
    (window as unknown as Record<string, unknown>).__game = game;
    if (demo && game.workbench) {
      const { demoStems } = await import('./dev/demo');
      await game.workbench.demo(demoStems(), demo, params.get('wrap') ?? undefined, params.get('ribbon') ?? undefined);
    }
  }
}
void boot();
