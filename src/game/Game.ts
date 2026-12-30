import { Application, Sprite } from 'pixi.js';
import { svgTexture } from '../art/textures';
import { shopBackdrop } from '../art/shopArt';
import { audio } from '../audio/audio';
import { openHerbarium, openWorksBook } from '../screens/Books';
import { showSettings } from '../screens/Settings';
import { workImage } from './workImage';
import type { OrderDef } from '../data/orders';
import { currentLevel, gainMaturity, saveProfile, unlockedIds, type Profile, type Work } from '../state/profile';
import { Workbench, type WorkbenchOptions } from '../workbench/Workbench';
import { Hub } from '../screens/Hub';
import { showMaturity } from '../screens/MaturityView';
import { showOrderDesk } from '../screens/OrderDesk';
import { showResult } from '../screens/Result';
import { pickOrder } from './orderPicker';
import { scoreBouquet } from './scoring';
import { tutorialStems } from '../data/tutorialBouquet';
import { TUTORIAL_WORK_NAME, TutorialCoach, showTutorialIntro, showTutorialOutro } from './Tutorial';

/** Screen flow: shop hub, order desk, workbench (practice / order / tutorial), results. */
export class Game {
  private wb: Workbench | null = null;
  private hub: Hub | null = null;
  private backdrop: Sprite | null = null;

  constructor(
    private app: Application,
    private gameEl: HTMLElement,
    private profile: Profile,
    /** Dev override for previewing locked content (?level=). */
    private levelOverride?: number,
  ) {}

  get level(): number {
    return this.levelOverride ?? currentLevel(this.profile);
  }

  get workbench(): Workbench | null {
    return this.wb;
  }

  async start(screen?: string | null): Promise<void> {
    if (screen === 'practice') return void (await this.startPractice());
    if (screen === 'order') return void (await this.showHub(), this.openOrders());
    if (screen === 'tutorial' || (!screen && !this.profile.tutorialDone)) return this.startTutorial();
    await this.showHub();
  }

  private clear(): void {
    this.pauseStage(false);
    this.wb?.destroy();
    this.wb = null;
    this.hub?.root.remove();
    this.hub = null;
    if (this.backdrop) {
      this.app.stage.removeChild(this.backdrop);
      this.backdrop.destroy();
      this.backdrop = null;
    }
  }

  async showHub(): Promise<void> {
    this.clear();
    this.backdrop = new Sprite(await svgTexture(shopBackdrop()));
    this.app.stage.addChild(this.backdrop);
    const hub = new Hub(this.profile, {
      order: () => this.openOrders(),
      practice: () => void this.startPractice(),
      works: () => {
        this.pauseStage(true);
        openWorksBook(hub.root, this.profile, this.app.renderer, {
          edit: (w) => void this.startPractice(w),
          onClose: () => {
            this.pauseStage(false);
            if (this.hub === hub) hub.render();
          },
        });
      },
      herbarium: () => {
        this.pauseStage(true);
        openHerbarium(hub.root, this.level, () => this.pauseStage(false));
      },
      maturity: () => showMaturity(hub.root, this.profile),
      settings: () => showSettings(hub.root, { tutorial: () => void this.startTutorial() }),
    });
    this.hub = hub;
    this.gameEl.append(hub.root);
    audio.music('shop');
    audio.ambience(true);
  }

  /**
   * The books cover the whole stage, so the canvas behind them can stop
   * redrawing; on phones this frees the GPU for the book's 3D layers.
   */
  private pauseStage(on: boolean): void {
    if (on) {
      this.app.render();
      this.app.ticker.stop();
    } else this.app.ticker.start();
  }

  private openOrders(): void {
    if (!this.hub) return;
    showOrderDesk(this.hub.root, this.profile, {
      pick: () => pickOrder(unlockedIds(this.level).flowers, this.profile.recentOrders),
      start: (order, from) => void this.startOrder(order, from),
      image: (w) => workImage(this.app.renderer, w),
    });
  }

  private async openWorkbench(opts: Omit<WorkbenchOptions, 'level'>): Promise<Workbench> {
    this.clear();
    audio.music('workbench');
    audio.ambience(false);
    const wb = new Workbench(this.app, this.gameEl, this.profile, { ...opts, level: this.level });
    this.wb = wb;
    await wb.mount();
    return wb;
  }

  async startPractice(from?: Work): Promise<Workbench> {
    return this.openWorkbench({ mode: 'practice', start: from, onExit: () => void this.showHub() });
  }

  async startOrder(order: OrderDef, from?: Work): Promise<void> {
    this.profile.recentOrders = [...this.profile.recentOrders.filter((id) => id !== order.id), order.id].slice(-6);
    saveProfile(this.profile);
    await this.openWorkbench({
      mode: 'order',
      order,
      start: from,
      onExit: () => void this.showHub(),
      onComplete: (wb) => {
        const result = scoreBouquet(wb.stems, wb.wrap, order, { tieX: wb.tieX, unlocked: unlockedIds(this.level).flowers });
        const gain = gainMaturity(this.profile, result.total);
        wb.slideBouquet(-340);
        showResult(wb.overlay, order, result, gain, {
          save: (done) => wb.namingDialog({ defaultName: wb.suggestedName(), allowSkip: true, onDone: () => done() }),
          done: () => void this.showHub(),
        });
      },
    });
  }

  async startTutorial(): Promise<void> {
    const onHub = this.hub !== null;
    const begin = async () => {
      const coach = new TutorialCoach();
      let ready = false;
      const wb = await this.openWorkbench({
        mode: 'tutorial',
        preset: tutorialStems(),
        onExit: () => {
          this.profile.tutorialDone = true;
          saveProfile(this.profile);
          void this.showHub();
        },
        onChange: (w) => ready && coach.update(w),
        onComplete: (w) =>
          w.namingDialog({
            defaultName: TUTORIAL_WORK_NAME,
            allowSkip: false,
            onDone: (name) => {
              this.profile.tutorialDone = true;
              saveProfile(this.profile);
              showTutorialOutro(w.overlay, name ?? TUTORIAL_WORK_NAME, () => void this.showHub());
            },
          }),
      });
      ready = true;
      coach.attach(wb);
    };
    // The owner introduces the task over the shop (or over an empty stage on first launch).
    if (!onHub) await this.showHub();
    showTutorialIntro(this.hub!.root, () => void begin(), () => {
      this.profile.tutorialDone = true;
      saveProfile(this.profile);
    });
  }
}
