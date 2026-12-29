import { Application, Container, Graphics, type Ticker } from 'pixi.js';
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

/** Completion presentation: dimmed backdrop, rotating light rays and sparkles. */
export class Showcase {
  readonly behind = new Container();
  readonly front = new Container();
  private dim = new Graphics();
  private glow = new Graphics();
  private rays = new Graphics();
  private sparkles: Sparkle[] = [];
  private tick: ((t: Ticker) => void) | null = null;

  constructor(private app: Application) {
    this.dim.rect(0, 0, 1920, 1080).fill({ color: 0x050b09, alpha: 0.62 });
    this.rays.blendMode = 'add';
    this.glow.blendMode = 'add';
    this.behind.addChild(this.dim, this.glow, this.rays);
    this.behind.visible = false;
  }

  play(group: Container, b: BouquetBounds): Promise<void> {
    const cx = (b.minX + b.maxX) / 2;
    const cy = (b.minY + b.tieY + 260) / 2;
    const radius = Math.max(b.maxX - b.minX, b.tieY + 260 - b.minY) * 0.75;
    this.drawRays(radius);
    this.rays.position.set(cx, cy);
    this.glow.clear();
    for (let i = 8; i > 0; i--) {
      this.glow.circle(cx, cy, (radius * 0.9 * i) / 8).fill({ color: 0xffe2a6, alpha: 0.035 });
    }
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
        this.rays.rotation += 0.0025 * t.deltaTime;
        this.rays.alpha = 0.75 + Math.sin(el * 2) * 0.15;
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

  stop(group: Container): void {
    if (this.tick) this.app.ticker.remove(this.tick);
    this.tick = null;
    this.behind.visible = false;
    for (const s of this.sparkles) s.g.destroy();
    this.sparkles = [];
    group.pivot.set(0, 0);
    group.position.set(0, 0);
    group.scale.set(1);
  }

  private drawRays(r: number): void {
    const g = this.rays;
    g.clear();
    const n = 18;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const w = 0.07 + (i % 3) * 0.025;
      g.moveTo(0, 0)
        .lineTo(Math.cos(a - w) * r * 1.6, Math.sin(a - w) * r * 1.6)
        .lineTo(Math.cos(a + w) * r * 1.6, Math.sin(a + w) * r * 1.6)
        .closePath()
        .fill({ color: 0xffe9b8, alpha: 0.07 });
    }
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
      .fill({ color: Math.random() < 0.7 ? 0xfff4d0 : 0xffd27a });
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
