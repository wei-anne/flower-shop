import { Application, Container, Graphics, Sprite, Texture, type Ticker } from 'pixi.js';
import type { BouquetBounds } from '../art/wrapArt';

interface Sparkle {
  g: Graphics;
  vx: number;
  vy: number;
  life: number;
  max: number;
  spin: number;
}

const easeOutBack = (t: number) => {
  const c1 = 1.4, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

/** A smooth radial glow texture (canvas gradients avoid banding). */
function glowTexture(): Texture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255, 228, 165, 0.9)');
  g.addColorStop(0.3, 'rgba(244, 202, 125, 0.55)');
  g.addColorStop(0.62, 'rgba(220, 170, 95, 0.2)');
  g.addColorStop(1, 'rgba(200, 150, 80, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return Texture.from(c);
}

/** Completion presentation: dimmed backdrop, a soft golden glow and twinkling sparkles. */
export class Showcase {
  readonly behind = new Container();
  readonly front = new Container();
  private dim = new Graphics();
  private glow = new Sprite(glowTexture());
  private sparkles: Sparkle[] = [];
  private tick: ((t: Ticker) => void) | null = null;
  private glowX = 0;

  constructor(private app: Application) {
    this.dim.rect(0, 0, 1920, 1080).fill({ color: 0x050b09, alpha: 0.62 });
    this.glow.anchor.set(0.5);
    this.glow.blendMode = 'add';
    this.behind.addChild(this.dim, this.glow);
    this.behind.visible = false;
  }

  play(group: Container, b: BouquetBounds): Promise<void> {
    const cx = (b.minX + b.maxX) / 2;
    const cy = (b.minY + b.tieY + 260) / 2;
    const radius = Math.max(b.maxX - b.minX, b.tieY + 260 - b.minY) * 0.75;
    this.glow.position.set(cx, (b.minY + b.tieY) / 2);
    this.glowX = cx;
    this.glow.width = (b.maxX - b.minX) * 2.0;
    this.glow.height = (b.tieY - b.minY) * 1.9;
    group.pivot.set(cx, cy);
    group.position.set(cx, cy);
    this.behind.visible = true;
    this.behind.alpha = 0;
    const start = performance.now();
    let spawnAcc = 0;
    return new Promise((resolve) => {
      let resolved = false;
      this.tick = (t) => {
        const el = (performance.now() - start) / 1000;
        this.behind.alpha = Math.min(1, el / 0.6);
        const k = Math.min(1, el / 0.9);
        group.scale.set(1 + 0.07 * easeOutBack(k));
        group.position.y = cy - 30 * easeOutBack(k);
        this.glow.alpha = Math.min(1, el / 1.2);
        // Sparkles: a burst at the start, then a gentle drift.
        spawnAcc += t.deltaTime * (el < 0.8 ? 3 : 0.5);
        while (spawnAcc >= 1) {
          spawnAcc -= 1;
          this.spawn(cx, cy, radius, el < 0.8);
        }
        this.updateSparkles(t.deltaTime);
        if (!resolved && el > 1.6) {
          resolved = true;
          resolve();
        }
      };
      this.app.ticker.add(this.tick);
    });
  }

  /** Horizontal offset of the glow and sparkles (the bouquet group is moved by the caller). */
  setOffset(dx: number): void {
    this.glow.x = this.glowX + dx;
    this.front.x = dx;
  }

  stop(group: Container): void {
    this.front.x = 0;
    if (this.tick) this.app.ticker.remove(this.tick);
    this.tick = null;
    this.behind.visible = false;
    for (const s of this.sparkles) s.g.destroy();
    this.sparkles = [];
    group.pivot.set(0, 0);
    group.position.set(0, 0);
    group.scale.set(1);
  }

  private spawn(cx: number, cy: number, r: number, burst: boolean): void {
    const g = new Graphics();
    const size = 3 + Math.random() * 6;
    // Four-point star.
    g.moveTo(0, -size)
      .quadraticCurveTo(0, 0, size, 0)
      .quadraticCurveTo(0, 0, 0, size)
      .quadraticCurveTo(0, 0, -size, 0)
      .quadraticCurveTo(0, 0, 0, -size)
      .fill({ color: Math.random() < 0.85 ? 0xffffff : 0xfff1c8 });
    g.blendMode = 'add';
    const a = Math.random() * Math.PI * 2;
    const d = burst ? r * 0.2 : r * (0.3 + Math.random() * 0.7);
    g.position.set(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
    const speed = burst ? 2 + Math.random() * 3 : 0.3 + Math.random() * 0.4;
    const max = 50 + Math.random() * 70;
    this.front.addChild(g);
    this.sparkles.push({
      g,
      vx: burst ? Math.cos(a) * speed : (Math.random() - 0.5) * 0.4,
      vy: burst ? Math.sin(a) * speed : -speed,
      life: 0,
      max,
      spin: (Math.random() - 0.5) * 0.1,
    });
  }

  private updateSparkles(dt: number): void {
    this.sparkles = this.sparkles.filter((s) => {
      s.life += dt;
      if (s.life >= s.max) {
        s.g.destroy();
        return false;
      }
      s.g.x += s.vx * dt;
      s.g.y += s.vy * dt;
      s.vx *= 0.97;
      s.vy *= 0.97;
      s.g.rotation += s.spin * dt;
      const t = s.life / s.max;
      s.g.alpha = Math.sin(t * Math.PI);
      s.g.scale.set(0.6 + Math.sin(t * Math.PI) * 0.6);
      return true;
    });
  }
}
