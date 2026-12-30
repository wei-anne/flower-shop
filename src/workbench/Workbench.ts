import { Application, Container, Graphics, Sprite } from 'pixi.js';
import { FLOWERS, FLOWER_BY_ID, ROLE_LABEL, type FlowerDef, type FlowerRole } from '../data/flowers';
import { RIBBONS, WRAPS, RIBBON_BY_ID, WRAP_BY_ID } from '../data/wrapping';
import { flowerTexture, svgTexture } from '../art/textures';
import { workbenchBackdrop } from '../art/sceneArt';
import { Bouquet, DEFAULT_TIE, MAX_SCALE, MAX_STEMS, MIN_SCALE, constrainHead, type Stem } from './bouquet';
import { BouquetView, createStemNode, layoutStemNode } from './BouquetView';
import { Showcase } from './Showcase';
import { audio } from '../audio/audio';
import { saveProfile, type Profile, type Work } from '../state/profile';
import { LITE, el, toStage, uprightInput } from '../ui/dom';
import { FAMILY_LABEL, type OrderDef } from '../data/orders';

export type Step = 'arrange' | 'wrap' | 'done';
export type WorkbenchMode = 'practice' | 'order' | 'tutorial';

export interface WorkbenchOptions {
  mode: WorkbenchMode;
  level: number;
  order?: OrderDef;
  /** A past work to start from (its stems and wrapping are copied). */
  start?: Work;
  /** A demonstration arrangement loaded at start, with a button to restore it. */
  preset?: Stem[];
  /** Leave the workbench (back to the shop). */
  onExit?: () => void;
  /** Called after the completion showcase; when absent, the naming dialog runs. */
  onComplete?: (wb: Workbench) => void;
  /** Called after every refresh (stems, selection or step changed). */
  onChange?: (wb: Workbench) => void;
}

const MODE_LABEL: Record<WorkbenchMode, string> = { practice: '練習', order: '接單', tutorial: '教學' };

/** Stage-space x range where dropping a flower adds it to the bouquet. */
const DROP_MIN_X = 440;
const DROP_MAX_X = 1480;

export class Workbench {
  private bouquet = new Bouquet(DEFAULT_TIE);
  private view: BouquetView;
  private scene = new Container();
  private group = new Container();
  private guide = new Graphics();
  private selection = new Graphics();
  private showcase: Showcase;
  private step: Step = 'arrange';
  private selected: number | null = null;
  private role: FlowerRole = 'main';
  private chosenColor = new Map<string, string>();
  private wrapId = WRAPS[0].id;
  private ribbonId = RIBBONS[0].id;
  private drag: { uid: number; dx: number; dy: number; moved: boolean; sx: number; sy: number } | null = null;
  private resize: { uid: number; cx: number; cy: number; startDist: number; startScale: number } | null = null;
  private handle: { x: number; y: number } | null = null;
  private lastWheel = 0;
  private ghost: { flowerId: string; colorId: string; node: ReturnType<typeof createStemNode>; stem: Stem } | null = null;

  private ui: HTMLElement;
  private palette!: HTMLElement;
  private info!: HTMLElement;
  private tools!: HTMLElement;
  private topActions!: HTMLElement;
  private steps!: HTMLElement;
  private level: number;
  private tick = () => this.drawSelection();

  constructor(
    private app: Application,
    private gameEl: HTMLElement,
    private profile: Profile,
    private opts: WorkbenchOptions,
  ) {
    this.level = opts.level;
    this.ui = el('div', { class: `wb mode-${opts.mode}` });
    this.view = new BouquetView(this.bouquet, DEFAULT_TIE, app.renderer);
    this.showcase = new Showcase(app);
  }

  async mount(): Promise<void> {
    const bg = new Sprite(await svgTexture(workbenchBackdrop()));
    this.group.addChild(this.view.root);
    this.scene.addChild(bg, this.guide, this.showcase.behind, this.group, this.selection, this.showcase.front);
    this.app.stage.addChild(this.scene);
    this.drawGuide();
    this.buildUi();
    this.gameEl.append(this.ui);
    this.bouquet.onChange(() => this.refresh());
    this.app.canvas.addEventListener('pointerdown', this.onCanvasDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    window.addEventListener('keydown', this.onKey);
    this.app.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    this.app.ticker.add(this.tick);
    if (import.meta.env.DEV) {
      // Test hooks for tools/e2e.mjs.
      const w = window as unknown as Record<string, unknown>;
      w.__handle = () => this.handle;
      w.__selectionSize = () => {
        const h = this.selected !== null ? this.view.headOf(this.selected) : undefined;
        return h ? h.getBounds().width : 0;
      };
    }
    if (this.opts.preset) this.bouquet.load(this.opts.preset);
    if (this.opts.start) {
      this.bouquet.load(this.opts.start.stems.map((x) => ({ ...x })));
      this.wrapId = this.opts.start.wrapId;
      this.ribbonId = this.opts.start.ribbonId;
      this.bouquet.discardCheckpoint();
    }
    this.refresh();
  }

  /** Removes the workbench from the stage and DOM and drops all listeners. */
  destroy(): void {
    this.app.canvas.removeEventListener('pointerdown', this.onCanvasDown);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
    window.removeEventListener('keydown', this.onKey);
    this.app.canvas.removeEventListener('wheel', this.onWheel);
    this.app.ticker.remove(this.tick);
    this.showcase.stop(this.group);
    this.app.stage.removeChild(this.scene);
    this.scene.destroy({ children: true });
    this.ui.remove();
    this.app.canvas.style.cursor = 'default';
  }

  // ------------------------------------------------------------- public state

  get stems(): readonly Stem[] {
    return this.bouquet.stems;
  }
  get currentStep(): Step {
    return this.step;
  }
  get wrap(): string {
    return this.wrapId;
  }
  get ribbonChoice(): string {
    return this.ribbonId;
  }
  get tieX(): number {
    return DEFAULT_TIE.x;
  }
  /** DOM layer for overlays (results, coach marks). */
  get overlay(): HTMLElement {
    return this.ui;
  }
  materials() {
    return this.bouquet.materials();
  }
  /** Slides the finished bouquet sideways (to make room for the result panel). */
  slideBouquet(dx: number, ms = 700): void {
    const g = this.group;
    const baseX = g.pivot.x;
    const from = g.position.x - baseX;
    const start = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - start) / ms);
      const e = 1 - (1 - k) ** 3;
      const off = from + (dx - from) * e;
      g.position.x = baseX + off;
      this.showcase.setOffset(off);
      if (k < 1 && !g.destroyed) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /** Switch the flower palette tab. */
  showRole(role: FlowerRole): void {
    if (this.role === role || this.step !== 'arrange') return;
    this.role = role;
    this.renderPalette();
  }

  /** Dev only: preload a bouquet and jump to a step for previews. */
  async demo(stems: Stem[], step: string, wrapId?: string, ribbonId?: string): Promise<void> {
    this.bouquet.load(stems);
    if (wrapId) this.wrapId = wrapId;
    if (ribbonId) this.ribbonId = ribbonId;
    if (step === 'wrap' || step === 'done') this.goWrap();
    if (step === 'done') await this.finish();
    if (step === 'arrange') this.selected = stems[stems.length - 4]?.uid ?? null;
    this.refresh();
  }

  // ------------------------------------------------------------- UI building

  private buildUi(): void {
    this.steps = el('div', { class: 'steps' });
    this.topActions = el('div', { class: 'top-actions' });
    const top = el('div', { class: 'topbar' }, [
      el('div', { class: 'title' }, [
        el('span', { class: 'title-main' }, '工作台'),
        el('span', { class: 'title-sub' }, this.opts.order ? `接單・${this.opts.order.customer}` : MODE_LABEL[this.opts.mode]),
      ]),
      this.steps,
      this.topActions,
    ]);
    this.palette = el('div', { class: 'panel palette' });
    this.info = el('div', { class: 'panel info' });
    this.tools = el('div', { class: 'tools' });
    this.ui.append(top, this.palette, this.info, this.tools);
  }

  private refresh(): void {
    if (this.selected !== null && !this.bouquet.find(this.selected)) this.selected = null;
    this.renderSteps();
    this.renderTopActions();
    if (this.step === 'arrange') {
      this.renderPalette();
      this.renderInfo();
      this.renderTools();
    }
    this.guide.visible = this.step === 'arrange';
    this.opts.onChange?.(this);
  }

  private renderSteps(): void {
    const items: [Step, string][] = [['arrange', '插花'], ['wrap', '包裝'], ['done', '完成']];
    const order = items.map((i) => i[0]);
    this.steps.replaceChildren(
      ...items.flatMap(([id, label], i) => {
        const state = id === this.step ? 'active' : order.indexOf(id) < order.indexOf(this.step) ? 'past' : '';
        const node = el('div', { class: `step ${state}` }, [el('span', { class: 'dot' }, String(i + 1)), label]);
        return i ? [el('div', { class: 'step-line' }), node] : [node];
      }),
    );
  }

  private renderTopActions(): void {
    const n = this.bouquet.stems.length;
    if (this.step === 'arrange') {
      const next = button('下一步：包裝', () => this.goWrap(), 'primary');
      next.disabled = n < 3;
      next.title = n < 3 ? '至少插 3 枝花材' : '';
      const leave = this.opts.onExit ? [button('回到店裡', () => this.confirmExit())] : [];
      this.topActions.replaceChildren(...leave, next);
    } else if (this.step === 'wrap') {
      this.topActions.replaceChildren(button('返回插花', () => this.goArrange()), button('完成花束', () => this.finish(), 'primary'));
    } else {
      this.topActions.replaceChildren();
    }
  }

  private renderPalette(): void {
    const tabs = el(
      'div',
      { class: 'tabs' },
      (['main', 'filler', 'leaf'] as FlowerRole[]).map((r) =>
        el('button', { class: `tab ${r === this.role ? 'on' : ''}`, onclick: () => { this.role = r; this.renderPalette(); } }, ROLE_LABEL[r]),
      ),
    );
    const grid = el('div', { class: 'cards' });
    // Lowest unlock level first, so locked cards read top to bottom in the order they open up.
    const list = FLOWERS.filter((x) => x.role === this.role).sort((a, b) => a.unlockLevel - b.unlockLevel);
    for (const f of list) grid.append(this.flowerCard(f));
    this.palette.replaceChildren(tabs, grid, el('div', { class: 'hint' }, '按住花材拖到花束上・拖回這裡可移除'));
  }

  private flowerCard(f: FlowerDef): HTMLElement {
    const locked = f.unlockLevel > this.level;
    const colorId = this.chosenColor.get(f.id) ?? f.colors[0].id;
    const img = el('img', { src: flowerTexture(f.id, colorId).url, draggable: 'false', alt: f.name });
    const card = el('div', { class: `card ${locked ? 'locked' : ''}` }, [
      el('div', { class: 'card-img' }, [img]),
      el('div', { class: 'card-name' }, f.name),
    ]);
    if (locked) {
      card.append(el('div', { class: 'lock' }, [el('span', { class: 'lock-icon' }, '🔒'), `Lv.${f.unlockLevel} 解鎖`]));
      card.addEventListener('click', () => this.toast(`花藝師 Lv.${f.unlockLevel} 解鎖「${f.name}」`));
      return card;
    }
    if (f.colors.length > 1) {
      const sw = el('div', { class: 'swatches' });
      for (const c of f.colors) {
        const b = el('button', {
          class: `swatch ${c.id === colorId ? 'on' : ''}`,
          style: `--c:${c.palette[0]}`,
          title: c.name,
          onpointerdown: (e: PointerEvent) => e.stopPropagation(),
          onclick: () => { this.chosenColor.set(f.id, c.id); this.renderPalette(); },
        });
        sw.append(b);
      }
      card.append(sw);
      card.classList.add('has-sw');
    }
    card.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.beginGhost(f.id, this.chosenColor.get(f.id) ?? f.colors[0].id, e);
    });
    card.addEventListener('click', () => {
      this.selected = null;
      this.renderInfo(f.id, this.chosenColor.get(f.id) ?? f.colors[0].id);
    });
    return card;
  }

  /** Right panel: details (and flower language) of the selected stem or hovered card. */
  private renderInfo(previewId?: string, previewColor?: string): void {
    const s = this.selected !== null ? this.bouquet.find(this.selected) : undefined;
    const fid = s?.flowerId ?? previewId;
    if (!fid && this.opts.order) {
      this.info.replaceChildren(
        el('div', { class: 'panel-title' }, '訂單'),
        this.orderCard(),
        el('p', { class: 'muted small' }, '點選花束上的花，或點一下左側的花材，可以查看它的花語。'),
      );
      return;
    }
    if (!fid) {
      this.info.replaceChildren(
        el('div', { class: 'info-title' }, '花材資訊'),
        el('p', { class: 'muted' }, '點選花束上的花，或點一下左側的花材，這裡會顯示它的花語。'),
        el('div', { class: 'tips' }, [
          el('div', { class: 'tip-title' }, '小提示'),
          el('p', {}, '主花放在中央、稍微前面；配花填補空隙；葉材放在外圍，讓花束更有層次。'),
          el('p', {}, '點選花後，拖曳右下角的圓鈕可以放大縮小。'),
        ]),
      );
      return;
    }
    const f = FLOWER_BY_ID[fid];
    const cid = s?.colorId ?? previewColor ?? f.colors[0].id;
    const color = f.colors.find((c) => c.id === cid)!;
    const nodes: (Node | string)[] = [
      el('div', { class: 'info-img' }, [el('img', { src: flowerTexture(f.id, cid).url, draggable: 'false' })]),
      el('div', { class: 'info-title' }, f.name),
      el('div', { class: 'info-sub' }, `${f.nameEn}・${ROLE_LABEL[f.role]}`),
    ];
    if (f.meaning) {
      nodes.push(el('div', { class: 'meaning' }, [el('span', { class: 'label' }, '花語'), f.meaning]));
    }
    if (color.meaning) {
      nodes.push(el('div', { class: 'meaning' }, [el('span', { class: 'label' }, `${color.name}色`), color.meaning]));
    }
    if (s && f.colors.length > 1) {
      const sw = el('div', { class: 'swatches big' });
      for (const c of f.colors) {
        sw.append(el('button', {
          class: `swatch ${c.id === s.colorId ? 'on' : ''}`,
          style: `--c:${c.palette[0]}`,
          title: c.name,
          onclick: () => this.bouquet.setColor(s.uid, c.id),
        }));
      }
      nodes.push(el('div', { class: 'label-row' }, '換顏色'), sw);
    } else if (!s && LITE && f.colors.length > 1 && f.unlockLevel <= this.level) {
      // Touch: the card dots are small, so a tapped card also gets big colour buttons here.
      const sw = el('div', { class: 'swatches big' });
      for (const c of f.colors) {
        sw.append(el('button', {
          class: `swatch ${c.id === cid ? 'on' : ''}`,
          style: `--c:${c.palette[0]}`,
          title: c.name,
          onclick: () => { this.chosenColor.set(f.id, c.id); this.renderPalette(); this.renderInfo(f.id, c.id); },
        }));
      }
      nodes.push(el('div', { class: 'label-row' }, '選顏色'), sw);
    }
    this.info.replaceChildren(...nodes);
  }

  private renderTools(): void {
    const sel = this.selected;
    const idx = sel === null ? -1 : this.bouquet.stems.findIndex((s) => s.uid === sel);
    const n = this.bouquet.stems.length;
    const back = button('後移一層', () => sel !== null && this.bouquet.shiftLayer(sel, -1));
    const front = button('前移一層', () => sel !== null && this.bouquet.shiftLayer(sel, 1));
    const cur = sel !== null ? this.bouquet.find(sel)?.scale ?? 1 : 1;
    const smaller = button('縮小', () => this.nudgeScale(-0.1));
    const bigger = button('放大', () => this.nudgeScale(0.1));
    smaller.disabled = idx < 0 || cur <= MIN_SCALE + 0.001;
    bigger.disabled = idx < 0 || cur >= MAX_SCALE - 0.001;
    const del = button('移除', () => { if (sel !== null) this.bouquet.remove(sel); });
    const undo = button('復原', () => this.bouquet.undo());
    const clear = button('清空', () => this.bouquet.clear());
    back.disabled = idx <= 0;
    front.disabled = idx < 0 || idx >= n - 1;
    del.disabled = idx < 0;
    undo.disabled = !this.bouquet.canUndo;
    clear.disabled = n === 0;
    const preset = this.opts.preset;
    const restore = preset ? [button('恢復示範', () => { this.selected = null; this.bouquet.restore(preset); })] : [];
    this.tools.replaceChildren(back, front, smaller, bigger, del, el('div', { class: 'sep' }), undo, ...restore, clear, el('div', { class: 'count' }, `${n} / ${MAX_STEMS} 枝`));
  }

  private renderWrapPanels(): void {
    const list = <T extends { id: string; name: string; unlockLevel: number; palette: string[] }>(
      items: T[], current: string, pick: (id: string) => void,
    ) =>
      el('div', { class: 'wrap-list' }, items.map((w) => {
        const locked = w.unlockLevel > this.level;
        const item = el('button', { class: `wrap-item ${w.id === current ? 'on' : ''} ${locked ? 'locked' : ''}` }, [
          el('span', { class: 'chip', style: `--a:${w.palette[1]};--b:${w.palette[0]};--c:${w.palette[2]}` }),
          el('span', { class: 'wrap-name' }, w.name),
          locked ? el('span', { class: 'wrap-lock' }, `🔒 Lv.${w.unlockLevel}`) : '',
        ]);
        item.addEventListener('click', () => locked ? this.toast(`花藝師 Lv.${w.unlockLevel} 解鎖「${w.name}」`) : pick(w.id));
        return item;
      }));
    this.palette.replaceChildren(
      el('div', { class: 'panel-title' }, '包裝紙'),
      list(WRAPS, this.wrapId, (id) => { audio.play('paper'); this.wrapId = id; this.applyWrap(); this.renderWrapPanels(); }),
    );
    this.info.replaceChildren(
      el('div', { class: 'panel-title' }, '緞帶'),
      list(RIBBONS, this.ribbonId, (id) => { audio.play('ribbon'); this.ribbonId = id; this.applyWrap(); this.renderWrapPanels(); }),
      this.opts.order
        ? el('div', { class: 'order-mini' }, [this.orderCard(true)])
        : el('div', { class: 'tips' }, [
          el('div', { class: 'tip-title' }, '小提示'),
          el('p', {}, '包裝的顏色可以呼應花材：白色和米色百搭，透明紙能讓花色更透亮。'),
        ]),
    );
    this.tools.replaceChildren();
  }

  /** The order summary: customer, request and what they want. */
  private orderCard(compact = false): HTMLElement {
    const o = this.opts.order!;
    return el('div', { class: `order-card ${compact ? 'compact' : ''}` }, [
      el('div', { class: 'order-head' }, [
        el('span', { class: 'avatar', style: `--t:${o.tint}` }, o.customer.slice(0, 1)),
        el('div', {}, [el('div', { class: 'order-name' }, o.customer), el('div', { class: 'order-who' }, o.who)]),
      ]),
      compact ? '' : el('p', { class: 'order-text' }, o.text),
      el('div', { class: 'order-tags' }, [
        ...o.intents.map((t) => el('span', { class: 'tag intent' }, t)),
        el('span', { class: 'tag color' }, FAMILY_LABEL[o.palette]),
      ]),
    ]);
  }

  private confirmExit(): void {
    if (!this.bouquet.stems.length && this.opts.mode !== 'tutorial') {
      this.opts.onExit?.();
      return;
    }
    const wrap = el('div', { class: 'dialog-wrap center' });
    wrap.append(el('div', { class: 'dialog small' }, [
      el('div', { class: 'dialog-title' }, '要離開工作台嗎？'),
      el('p', { class: 'muted center' }, this.opts.mode === 'tutorial' ? '教學還沒完成。之後可以在店裡右上角的設定重看新手教學。' : this.opts.order ? '這張訂單會先放回訂單夾，花束不會保留。' : '這束花還沒完成，離開後不會保留。'),
      el('div', { class: 'dialog-actions' }, [
        button('繼續製作', () => wrap.remove()),
        button('離開', () => this.opts.onExit?.(), 'primary'),
      ]),
    ]));
    this.ui.append(wrap);
  }

  // ------------------------------------------------------------- steps

  private goWrap(): void {
    this.step = 'wrap';
    this.selected = null;
    audio.play('paper');
    this.applyWrap();
    this.refresh();
    this.renderWrapPanels();
    this.ui.classList.add('wrap-mode');
  }

  private goArrange(): void {
    this.step = 'arrange';
    void this.view.setWrapping(null, null);
    this.ui.classList.remove('wrap-mode');
    this.refresh();
  }

  private applyWrap(): void {
    void this.view.setWrapping(this.wrapId, this.ribbonId);
  }

  private async finish(): Promise<void> {
    this.step = 'done';
    this.refresh();
    this.ui.classList.add('done-mode');
    audio.play('ribbon', { gain: 0.7 });
    audio.play('sparkle', { delay: 0.35 });
    await this.showcase.play(this.group, this.view.bounds());
    if (this.opts.onComplete) this.opts.onComplete(this);
    else this.askName();
  }

  suggestedName(): string {
    const mats = this.bouquet.materials();
    const main = mats
      .filter((m) => FLOWER_BY_ID[m.flowerId].role === 'main')
      .sort((a, b) => b.count - a.count)[0] ?? mats[0];
    const f = FLOWER_BY_ID[main.flowerId];
    const c = f.colors.find((x) => x.id === main.colorId)!;
    return `${c.name}色${f.name}花束`;
  }

  /** Naming dialog for practice mode: save to the collection or skip, then start over. */
  private askName(): void {
    this.namingDialog({
      defaultName: this.suggestedName(),
      allowSkip: true,
      onDone: (name) => {
        if (name) this.toast(`「${name}」已收進作品圖鑑`);
        this.reset();
      },
    });
  }

  /** Shows the naming dialog; onDone gets the saved name, or null when skipped. */
  namingDialog(o: { defaultName: string; allowSkip: boolean; title?: string; onDone: (name: string | null) => void }): void {
    const input = uprightInput(el('input', { class: 'name-input', maxlength: '20', value: o.defaultName }) as HTMLInputElement, o.title ?? '為這束花命名');
    const mats = el('ul', { class: 'mats' }, this.bouquet.materials().map((m) => {
      const f = FLOWER_BY_ID[m.flowerId];
      const c = f.colors.find((x) => x.id === m.colorId)!;
      return el('li', {}, [
        el('img', { src: flowerTexture(m.flowerId, m.colorId).url }),
        `${c.name}色${f.name}`,
        el('span', { class: 'n' }, `× ${m.count}`),
      ]);
    }));
    const wrapLine = el('div', { class: 'muted small' }, `包裝：${WRAP_BY_ID[this.wrapId].name}・${RIBBON_BY_ID[this.ribbonId].name}`);
    const dialog = el('div', { class: 'dialog' }, [
      el('div', { class: 'dialog-title' }, o.title ?? '為這束花命名'),
      input,
      el('div', { class: 'label-row' }, '使用的花材'),
      mats,
      wrapLine,
      el('div', { class: 'dialog-actions' }, [
        o.allowSkip ? button('不收藏', () => { overlay.remove(); o.onDone(null); }) : '',
        button('收進作品圖鑑', () => {
          const name = input.value.trim() || o.defaultName;
          this.saveWork(name);
          overlay.remove();
          o.onDone(name);
        }, 'primary'),
      ]),
    ]);
    const overlay = el('div', { class: 'dialog-wrap' }, [dialog]);
    this.ui.append(overlay);
    setTimeout(() => input.select(), 50);
  }

  private saveWork(name: string): void {
    const work: Work = {
      id: crypto.randomUUID(),
      name,
      createdAt: Date.now(),
      stems: this.bouquet.stems.map((s) => ({ ...s })),
      wrapId: this.wrapId,
      ribbonId: this.ribbonId,
    };
    this.profile.works.push(work);
    saveProfile(this.profile);
  }

  private reset(): void {
    this.ui.querySelector('.dialog-wrap')?.remove();
    this.ui.classList.remove('done-mode', 'wrap-mode');
    this.showcase.stop(this.group);
    this.bouquet.load([]);
    void this.view.setWrapping(null, null);
    this.step = 'arrange';
    this.refresh();
  }

  // ------------------------------------------------------------- interaction

  private beginGhost(flowerId: string, colorId: string, e: PointerEvent): void {
    if (this.step !== 'arrange') return;
    if (this.bouquet.isFull) {
      this.toast(`一束花最多 ${MAX_STEMS} 枝`);
      return;
    }
    audio.play('pickup');
    const p = toStage(this.gameEl, e);
    const stem: Stem = { uid: -1, flowerId, colorId, x: p.x, y: p.y, scale: 1, twist: 0 };
    const node = createStemNode(stem);
    node.root.alpha = 0.85;
    this.scene.addChild(node.root);
    this.ghost = { flowerId, colorId, node, stem };
    this.updateGhost(p.x, p.y);
  }

  private updateGhost(x: number, y: number): void {
    const g = this.ghost!;
    const inZone = x > DROP_MIN_X && x < DROP_MAX_X;
    const p = inZone ? constrainHead(DEFAULT_TIE, x, y) : { x, y };
    g.stem.x = p.x;
    g.stem.y = p.y;
    layoutStemNode(g.node, g.stem, DEFAULT_TIE, 1);
    g.node.stem.visible = inZone;
    g.node.root.alpha = inZone ? 0.92 : 0.6;
  }

  private onCanvasDown = (e: PointerEvent): void => {
    if (this.step !== 'arrange') return;
    const p = toStage(this.gameEl, e);
    if (this.selected !== null && this.handle && Math.hypot(p.x - this.handle.x, p.y - this.handle.y) < 30) {
      const head = this.view.headOf(this.selected)!;
      const b = head.getBounds();
      const cx = b.minX + b.width / 2;
      const cy = b.minY + b.height / 2;
      this.bouquet.checkpoint();
      this.resize = {
        uid: this.selected, cx, cy,
        startDist: Math.max(20, Math.hypot(p.x - cx, p.y - cy)),
        startScale: this.bouquet.find(this.selected)!.scale,
      };
      return;
    }
    const hit = this.view.pick(p.x, p.y);
    if (!hit) {
      this.selected = null;
      this.refresh();
      return;
    }
    this.selected = hit.uid;
    this.bouquet.checkpoint();
    this.drag = { uid: hit.uid, dx: hit.x - p.x, dy: hit.y - p.y, moved: false, sx: p.x, sy: p.y };
    this.refresh();
  };

  private onMove = (e: PointerEvent): void => {
    if (this.resize) {
      const p = toStage(this.gameEl, e);
      const r = this.resize;
      this.bouquet.setScale(r.uid, r.startScale * (Math.hypot(p.x - r.cx, p.y - r.cy) / r.startDist));
      return;
    }
    if (!this.ghost && !this.drag) {
      this.updateCursor(e);
      return;
    }
    const p = toStage(this.gameEl, e);
    if (this.ghost) {
      this.updateGhost(p.x, p.y);
      return;
    }
    const d = this.drag!;
    if (!d.moved && Math.hypot(p.x - d.sx, p.y - d.sy) < 6) return;
    if (!d.moved) audio.play('pickup', { gain: 0.8 });
    d.moved = true;
    this.bouquet.move(d.uid, p.x + d.dx, p.y + d.dy);
    this.palette.classList.toggle('drop-remove', p.x < DROP_MIN_X - 20);
  };

  private onUp = (e: PointerEvent): void => {
    const p = toStage(this.gameEl, e);
    if (this.resize) {
      this.resize = null;
      this.refresh();
      return;
    }
    if (this.ghost) {
      const g = this.ghost;
      this.ghost = null;
      g.node.root.destroy({ children: true });
      if (p.x > DROP_MIN_X && p.x < DROP_MAX_X) {
        const s = this.bouquet.add(g.flowerId, g.colorId, p.x, p.y);
        if (s) {
          audio.play('drop');
          this.selected = s.uid;
          this.refresh();
        }
      }
      return;
    }
    if (this.drag) {
      const d = this.drag;
      this.drag = null;
      this.palette.classList.remove('drop-remove');
      if (d.moved) audio.play('drop', { gain: 0.8 });
      if (!d.moved) {
        this.bouquet.discardCheckpoint();
      } else if (p.x < DROP_MIN_X - 20) {
        this.bouquet.remove(d.uid, false);
      }
      this.refresh();
    }
  };

  private updateCursor(e: PointerEvent): void {
    if (this.step !== 'arrange' || e.pointerType !== 'mouse') return;
    const p = toStage(this.gameEl, e);
    const c = this.app.canvas.style;
    if (this.handle && Math.hypot(p.x - this.handle.x, p.y - this.handle.y) < 30) c.cursor = 'nwse-resize';
    else c.cursor = this.view.pick(p.x, p.y) ? 'grab' : 'default';
  }

  private nudgeScale(delta: number): void {
    if (this.selected === null) return;
    const s = this.bouquet.find(this.selected);
    if (!s) return;
    this.bouquet.checkpoint();
    this.bouquet.setScale(s.uid, Math.round((s.scale + delta) * 10) / 10);
    this.refresh();
  }

  private onWheel = (e: WheelEvent): void => {
    if (this.step !== 'arrange' || this.selected === null) return;
    e.preventDefault();
    const s = this.bouquet.find(this.selected);
    if (!s) return;
    const now = performance.now();
    if (now - this.lastWheel > 600) this.bouquet.checkpoint();
    this.lastWheel = now;
    this.bouquet.setScale(s.uid, s.scale * Math.exp(-e.deltaY * 0.0015));
    this.renderTools();
  };

  private onKey = (e: KeyboardEvent): void => {
    if (this.step !== 'arrange' || (e.target as HTMLElement).tagName === 'INPUT') return;
    if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
      e.preventDefault();
      this.bouquet.undo();
    } else if ((e.key === '+' || e.key === '=') && this.selected !== null) {
      this.nudgeScale(0.1);
    } else if (e.key === '-' && this.selected !== null) {
      this.nudgeScale(-0.1);
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && this.selected !== null) {
      this.bouquet.remove(this.selected);
    }
  };

  // ------------------------------------------------------------- drawing

  private drawGuide(): void {
    const t = DEFAULT_TIE;
    const g = this.guide;
    g.clear();
    // Faint fan showing where flowers can be placed.
    const a0 = -Math.PI / 2 - t.maxLean;
    const a1 = -Math.PI / 2 + t.maxLean;
    g.moveTo(t.x + Math.cos(a0) * t.minRadius, t.y + Math.sin(a0) * t.minRadius);
    g.arc(t.x, t.y, t.maxRadius, a0, a1);
    g.arc(t.x, t.y, t.minRadius, a1, a0, true);
    g.closePath();
    g.fill({ color: 0xf3dfb0, alpha: 0.035 });
    g.stroke({ width: 2, color: 0xe8cf94, alpha: 0.16 });
    // Twine knot at the binding point.
    g.circle(t.x, t.y, 9).fill({ color: 0xb8925a, alpha: 0.9 });
    g.circle(t.x, t.y, 9).stroke({ width: 2, color: 0x6e522c });
  }

  private drawSelection(): void {
    const g = this.selection;
    g.clear();
    this.handle = null;
    if (this.selected === null || this.step !== 'arrange' || this.ghost) return;
    const head = this.view.headOf(this.selected);
    if (!head) return;
    const b = head.getBounds();
    const pulse = 0.55 + Math.sin(performance.now() / 260) * 0.25;
    g.roundRect(b.minX - 8, b.minY - 8, b.width + 16, b.height + 16, 18)
      .stroke({ width: 3, color: 0xf0d38a, alpha: this.resize ? 0.9 : pulse });
    // Resize handle at the bottom-right corner.
    const hx = b.maxX + 8;
    const hy = b.maxY + 8;
    this.handle = { x: hx, y: hy };
    g.circle(hx, hy + 2, 19).fill({ color: 0x000000, alpha: 0.35 });
    g.circle(hx, hy, 18).fill({ color: 0xe9cd8a }).stroke({ width: 2, color: 0xfff3d2 });
    // Diagonal double arrow.
    const a = 7;
    g.moveTo(hx - a, hy - a).lineTo(hx + a, hy + a).stroke({ width: 2.5, color: 0x3a2a10, cap: 'round' });
    g.poly([hx - a, hy - a, hx - a + 7, hy - a, hx - a, hy - a + 7]).fill({ color: 0x3a2a10 });
    g.poly([hx + a, hy + a, hx + a - 7, hy + a, hx + a, hy + a - 7]).fill({ color: 0x3a2a10 });
  }

  // ------------------------------------------------------------- misc

  toast(msg: string): void {
    const t = el('div', { class: 'toast' }, msg);
    this.ui.append(t);
    setTimeout(() => t.classList.add('out'), 1800);
    setTimeout(() => t.remove(), 2300);
  }
}

function button(label: string, onclick: () => unknown, kind = ''): HTMLButtonElement {
  return el('button', { class: `btn ${kind}`, onclick: () => void onclick() }, label) as HTMLButtonElement;
}
