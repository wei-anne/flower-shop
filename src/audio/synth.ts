import { mulberry32 } from '../art/svg';

/**
 * Procedural placeholder sound effects, synthesised into mono sample arrays.
 * Each cue can later be replaced by a recorded file (see audio.ts) without
 * touching game code.
 */
export const SR = 44100;
type Mono = Float32Array;

const samples = (sec: number) => new Float32Array(Math.max(1, Math.ceil(sec * SR)));

/** RBJ biquad filter applied in place. The cutoff may follow time (seconds). */
function biquad(x: Mono, type: 'lp' | 'hp' | 'bp', freq: number | ((t: number) => number), q = 0.707): Mono {
  let b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const set = (fr: number) => {
    const w = (2 * Math.PI * Math.min(Math.max(fr, 20), SR * 0.45)) / SR;
    const cs = Math.cos(w), al = Math.sin(w) / (2 * q);
    let n0: number, n1: number, n2: number;
    if (type === 'lp') { n0 = (1 - cs) / 2; n1 = 1 - cs; n2 = (1 - cs) / 2; }
    else if (type === 'hp') { n0 = (1 + cs) / 2; n1 = -(1 + cs); n2 = (1 + cs) / 2; }
    else { n0 = al; n1 = 0; n2 = -al; }
    const a0 = 1 + al;
    b0 = n0 / a0; b1 = n1 / a0; b2 = n2 / a0; a1 = (-2 * cs) / a0; a2 = (1 - al) / a0;
  };
  const dyn = typeof freq === 'function';
  if (!dyn) set(freq);
  for (let i = 0; i < x.length; i++) {
    if (dyn && i % 32 === 0) set(freq(i / SR));
    const y = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = y; x[i] = y;
  }
  return x;
}

function noise(sec: number, seed: number): Mono {
  const rng = mulberry32(seed);
  const x = samples(sec);
  for (let i = 0; i < x.length; i++) x[i] = rng() * 2 - 1;
  return x;
}

function shape(x: Mono, env: (t: number) => number): Mono {
  for (let i = 0; i < x.length; i++) x[i] *= env(i / SR);
  return x;
}

/** Attack/decay envelope: linear rise over `a` seconds, exponential fall with time constant `d`. */
const ad = (a: number, d: number, t0 = 0) => (t: number) => {
  const u = t - t0;
  if (u < 0) return 0;
  return u < a ? u / a : Math.exp(-(u - a) / d);
};

function mixInto(dst: Mono, src: Mono, at: number, gain = 1): void {
  const o = Math.round(at * SR);
  for (let i = 0; i < src.length && o + i < dst.length; i++) if (o + i >= 0) dst[o + i] += src[i] * gain;
}

function normalize(x: Mono, peak: number): Mono {
  let m = 0;
  for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i]));
  if (m > 0) for (let i = 0; i < x.length; i++) x[i] *= peak / m;
  // Short fade at both ends to avoid clicks.
  const f = Math.min(64, x.length >> 2);
  for (let i = 0; i < f; i++) {
    x[i] *= i / f;
    x[x.length - 1 - i] *= i / f;
  }
  return x;
}

/** A struck bell: slightly inharmonic partials, each decaying at its own rate. */
function bell(dst: Mono, at: number, freq: number, amp: number, decay = 1): void {
  const ratios = [1, 2.0, 2.76, 4.07, 5.4];
  const amps = [1, 0.5, 0.32, 0.16, 0.08];
  const decays = [1, 0.7, 0.45, 0.3, 0.2];
  const o = Math.round(at * SR);
  const n = Math.min(dst.length - o, Math.ceil(decay * 4 * SR));
  for (let p = 0; p < ratios.length; p++) {
    const f = freq * ratios[p];
    if (f > SR * 0.45) continue;
    const w = (2 * Math.PI * f) / SR;
    const k = Math.exp(-1 / (decay * decays[p] * SR));
    let e = amp * amps[p];
    for (let i = 0; i < n; i++) {
      const att = i < 90 ? i / 90 : 1;
      // A faint detuned twin gives the gentle beating of real bells.
      dst[o + i] += e * att * (Math.sin(w * i) + 0.35 * Math.sin(w * 1.0021 * i));
      e *= k;
    }
  }
}

/** Fine high shimmer (airy sparkle under chimes). */
function shimmer(dst: Mono, at: number, dur: number, amp: number, seed: number): void {
  const x = biquad(noise(dur, seed), 'hp', 7000);
  const rng = mulberry32(seed + 1);
  let g = 0;
  shape(x, (t) => {
    if (Math.floor(t * 400) !== g) g = Math.floor(t * 400);
    const twinkle = rng() < 0.08 ? 1 : 0.25;
    return twinkle * Math.sin((Math.PI * t) / dur) ** 2;
  });
  mixInto(dst, x, at, amp);
}

/**
 * A slow turn of an old, soft sheet of paper (or a newspaper): a gentle
 * rustle that swells and settles, with sparse papery crackle and no swish.
 */
function paperTurn(dst: Mono, at: number, amp: number, seed: number, dur = 0.7): void {
  const body = biquad(biquad(noise(dur, seed), 'bp', (t) => 900 + 900 * Math.sin((Math.PI * t) / dur), 0.6), 'lp', 2600);
  const rng = mulberry32(seed + 3);
  let g = 1, gi = -1;
  shape(body, (t) => {
    const k = Math.floor(t * 90);
    if (k !== gi) { gi = k; g = 0.55 + rng() * 0.45; }
    const u = t / dur;
    return g * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 1.6;
  });
  mixInto(dst, body, at, amp);
  // Fibres crackling as the sheet bends.
  for (let k = 0; k < 14; k++) {
    const d = 0.006 + rng() * 0.018;
    const c = shape(biquad(noise(d, seed + 20 + k), 'bp', 1800 + rng() * 2400, 1.8), ad(0.001, d / 3));
    mixInto(dst, c, at + dur * (0.15 + rng() * 0.7), amp * (0.25 + rng() * 0.35));
  }
  // The sheet settling onto the others.
  const land = shape(biquad(noise(0.12, seed + 9), 'lp', 600), ad(0.01, 0.04));
  mixInto(dst, land, at + dur * 0.86, amp * 0.7);
}

const midi = (m: number) => 440 * 2 ** ((m - 69) / 12);

export type Cue =
  | 'click' | 'pickup' | 'drop' | 'paper' | 'ribbon' | 'sparkle' | 'levelup'
  | 'doorbell' | 'bookOpen' | 'bookClose' | 'page'
  | 'score_okay' | 'score_satisfied' | 'score_delighted' | 'score_masterpiece';

export const CUES: Cue[] = [
  'click', 'pickup', 'drop', 'paper', 'ribbon', 'sparkle', 'levelup', 'doorbell', 'bookOpen', 'bookClose', 'page',
  'score_okay', 'score_satisfied', 'score_delighted', 'score_masterpiece',
];

/** How much of each cue goes to the shared reverb. */
export const CUE_WET: Record<Cue, number> = {
  click: 0.12, pickup: 0.08, drop: 0.08, paper: 0.12, ribbon: 0.12, sparkle: 0.45, levelup: 0.5,
  doorbell: 0.4, bookOpen: 0.22, bookClose: 0.25, page: 0.15,
  score_okay: 0.4, score_satisfied: 0.4, score_delighted: 0.45, score_masterpiece: 0.5,
};

function chimes(notes: number[], step: number, len: number, amp: number, shimmerAmp: number, seed: number): Mono {
  const x = samples(len);
  notes.forEach((m, i) => bell(x, 0.02 + i * step, midi(m), amp * (1 - i * 0.04), 0.55));
  if (shimmerAmp) shimmer(x, 0.05, len * 0.7, shimmerAmp, seed);
  return x;
}

export function synthCue(cue: Cue): Mono {
  switch (cue) {
    case 'click': {
      // A soft wooden "tok", like a felt mallet on a marimba bar.
      const x = samples(0.22);
      const f = 523; // C5
      for (let i = 0; i < x.length; i++) {
        const t = i / SR;
        const att = Math.min(1, t / 0.004);
        x[i] = att * (Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.07)
          + 0.18 * Math.sin(2 * Math.PI * f * 3.9 * t) * Math.exp(-t / 0.018)
          + 0.35 * Math.sin(2 * Math.PI * f * 0.5 * t) * Math.exp(-t / 0.04));
      }
      const n = shape(biquad(noise(0.03, 3), 'lp', 1400), ad(0.002, 0.006));
      mixInto(x, n, 0, 0.25);
      return normalize(biquad(x, 'lp', 3000), 0.24);
    }
    case 'pickup': {
      const x = biquad(noise(0.24, 11), 'bp', (t) => 2400 + 6000 * t, 1.1);
      const rng = mulberry32(12);
      let grain = 1, gi = -1;
      shape(x, (t) => {
        const k = Math.floor(t * 160);
        if (k !== gi) { gi = k; grain = 0.45 + rng() * 0.55; }
        return grain * ad(0.02, 0.06)(t);
      });
      return normalize(x, 0.26);
    }
    case 'drop': {
      const x = shape(biquad(noise(0.22, 21), 'bp', (t) => 2000 - 3000 * t, 1), ad(0.008, 0.05));
      const th = samples(0.12);
      for (let i = 0; i < th.length; i++) th[i] = Math.sin((2 * Math.PI * 150 * i) / SR) * Math.exp(-i / SR / 0.025);
      mixInto(x, th, 0, 0.5);
      return normalize(x, 0.26);
    }
    case 'paper': {
      // A sheet of wrapping paper being unfolded and spread out: crinkles as
      // the folds open, a soft rustling swell, then the sheet settling flat.
      const len = 0.8;
      const x = samples(len);
      const rng = mulberry32(32);
      const body = biquad(biquad(noise(0.62, 31), 'bp', (t) => 1300 + 700 * Math.sin((Math.PI * t) / 0.62), 0.55), 'lp', 4200);
      let g = 1, gi = -1;
      shape(body, (t) => {
        const k = Math.floor(t * 110);
        if (k !== gi) { gi = k; g = 0.5 + rng() * 0.5; }
        return g * Math.sin(Math.PI * Math.min(1, t / 0.62)) ** 1.3;
      });
      mixInto(x, body, 0.02, 0.55);
      // Crinkles, densest while the folds open.
      for (let k = 0; k < 34; k++) {
        const at = 0.02 + Math.pow(rng(), 1.6) * 0.5;
        const d = 0.004 + rng() * 0.016;
        const c = shape(biquad(noise(d, 40 + k), 'bp', 1800 + rng() * 3800, 2), ad(0.0008, d / 3));
        mixInto(x, c, at, 0.35 + rng() * 0.55);
      }
      // The sheet opening out and coming to rest on the table.
      const flap = shape(biquad(noise(0.14, 37), 'lp', 700), ad(0.012, 0.035));
      mixInto(x, flap, 0.5, 0.6);
      const rest = shape(biquad(noise(0.16, 38), 'bp', 1100, 0.7), ad(0.01, 0.05));
      mixInto(x, rest, 0.56, 0.18);
      return normalize(x, 0.32);
    }
    case 'ribbon': {
      const len = 0.55;
      const x = biquad(noise(len, 51), 'bp', (t) => 700 + 3200 * (t / len) ** 1.3, 2.2);
      shape(x, (t) => Math.sin((Math.PI * t) / len) ** 2);
      return normalize(x, 0.26);
    }
    case 'page': {
      // The same old-paper sound as opening the book, one sheet at a time.
      const x = samples(0.68);
      paperTurn(x, 0, 1, 61, 0.6);
      return normalize(x, 0.36);
    }
    case 'bookOpen': {
      // A soft leather cover lifting, then old pages leafing slowly open.
      // Timed to the animation: done by the time the book lies open (~1.3 s).
      const len = 1.5;
      const x = samples(len);
      const lift = shape(biquad(noise(0.5, 71), 'lp', 420), (t) => Math.sin((Math.PI * t) / 0.5) ** 2);
      mixInto(x, lift, 0, 0.7);
      const creak = biquad(noise(0.4, 72), 'bp', (t) => 260 + 120 * t, 5);
      shape(creak, (t) => 0.5 * Math.sin((Math.PI * t) / 0.4));
      mixInto(x, creak, 0.05, 0.6);
      paperTurn(x, 0.3, 1, 80, 0.62);
      paperTurn(x, 0.66, 0.6, 81, 0.55);
      [2093, 2637, 3136].forEach((f, i) => bell(x, 0.62 + i * 0.1, f, 0.03, 0.35));
      return normalize(x, 0.42);
    }
    case 'bookClose': {
      // A heavy hardback shutting: a puff of air, then a deep, soft thud.
      const len = 0.9;
      const x = samples(len);
      const air = biquad(noise(0.2, 141), 'lp', (t) => 300 + 1200 * (t / 0.2));
      shape(air, (t) => (t / 0.2) ** 2);
      mixInto(x, air, 0, 0.35);
      const th = samples(0.5);
      let ph = 0;
      for (let i = 0; i < th.length; i++) {
        const t = i / SR;
        ph += (2 * Math.PI * (52 + 46 * Math.exp(-t / 0.03))) / SR;
        th[i] = Math.sin(ph) * Math.exp(-t / 0.09) * Math.min(1, t / 0.002);
      }
      mixInto(x, th, 0.19, 1);
      const slap = shape(biquad(noise(0.2, 142), 'lp', 900), ad(0.002, 0.03));
      mixInto(x, slap, 0.19, 0.6);
      const knock = samples(0.15);
      for (let i = 0; i < knock.length; i++) knock[i] = Math.sin((2 * Math.PI * 190 * i) / SR) * Math.exp(-i / SR / 0.035);
      mixInto(x, knock, 0.19, 0.25);
      const settle = shape(biquad(noise(0.25, 143), 'bp', 1200, 0.8), ad(0.02, 0.06));
      mixInto(x, settle, 0.24, 0.12);
      return normalize(x, 0.55);
    }
    case 'doorbell': {
      // A small brass shop bell on a spring: several quick strikes, two bells.
      const x = samples(2.4);
      const hits: [number, number, number][] = [
        [0, 1760, 1], [0.07, 2217, 0.8], [0.15, 1760, 0.75], [0.24, 2217, 0.6],
        [0.34, 1760, 0.5], [0.46, 2217, 0.35], [0.6, 1760, 0.22], [0.78, 2217, 0.12],
      ];
      for (const [t, f, a] of hits) bell(x, t, f, a, 0.7);
      return normalize(x, 0.45);
    }
    case 'sparkle':
      return normalize(chimes([84, 88, 91, 96, 100], 0.075, 1.7, 0.6, 0.12, 101), 0.42);
    case 'levelup': {
      const x = chimes([77, 81, 84, 89], 0.11, 2.8, 0.55, 0.14, 111);
      for (const m of [89, 93, 96]) bell(x, 0.55, midi(m), 0.35, 0.9);
      return normalize(x, 0.5);
    }
    case 'score_okay':
      return normalize(chimes([79, 84], 0.16, 1.2, 0.5, 0, 0), 0.32);
    case 'score_satisfied':
      return normalize(chimes([79, 84, 88], 0.12, 1.4, 0.5, 0, 0), 0.36);
    case 'score_delighted':
      return normalize(chimes([76, 79, 84, 88, 91], 0.09, 1.8, 0.55, 0.08, 121), 0.42);
    case 'score_masterpiece': {
      const x = chimes([72, 76, 79, 84, 88, 91, 96, 100], 0.07, 3.2, 0.55, 0.16, 131);
      for (const m of [84, 88, 91, 96]) bell(x, 0.62, midi(m), 0.3, 1.2);
      return normalize(x, 0.5);
    }
  }
}

/** Very quiet street ambience for the shop: distant murmur and the odd bird. Loops seamlessly. */
export function synthAmbience(): Mono {
  const len = 18, fade = 1.5;
  const raw = biquad(biquad(noise(len + fade, 201), 'lp', 420), 'lp', 600);
  shape(raw, (t) => 0.55 + 0.25 * Math.sin(t * 0.7) + 0.2 * Math.sin(t * 1.9 + 1));
  // Birds: short rising trills.
  const rng = mulberry32(202);
  for (const at of [3.1, 9.6, 14.2]) {
    const notes = 3 + Math.floor(rng() * 4);
    for (let k = 0; k < notes; k++) {
      const d = 0.05 + rng() * 0.03;
      const c = samples(d);
      const f0 = 3400 + rng() * 900, f1 = f0 + 900 + rng() * 900;
      let ph = 0;
      for (let i = 0; i < c.length; i++) {
        const u = i / c.length;
        ph += (2 * Math.PI * (f0 + (f1 - f0) * u)) / SR;
        c[i] = Math.sin(ph) * Math.sin(Math.PI * u);
      }
      mixInto(raw, c, at + k * (d + 0.035), 0.05);
    }
  }
  // Fold the overlap so the loop has no seam.
  const n = Math.round(len * SR), f = Math.round(fade * SR);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = raw[i];
  for (let i = 0; i < f; i++) {
    const k = i / f;
    out[i] = out[i] * k + raw[n + i] * (1 - k);
  }
  let m = 0;
  for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(out[i]));
  for (let i = 0; i < n; i++) out[i] *= 0.5 / m;
  return out;
}

/** Impulse response for the shared room reverb: a warm, softly decaying tail. */
export function reverbImpulse(ctx: BaseAudioContext, sec = 2.2): AudioBuffer {
  const buf = ctx.createBuffer(2, Math.ceil(sec * ctx.sampleRate), ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const rng = mulberry32(300 + ch);
    const d = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / ctx.sampleRate;
      lp += 0.35 * (rng() * 2 - 1 - lp);
      d[i] = lp * Math.exp(-t / (sec * 0.28)) * (t < 0.01 ? t / 0.01 : 1);
    }
  }
  return buf;
}
