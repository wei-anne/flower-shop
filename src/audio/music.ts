import { mulberry32 } from '../art/svg';

/**
 * Procedural placeholder background music, rendered once with an
 * OfflineAudioContext. Note tails past the end are folded back to the start,
 * so the result loops without a seam.
 */
export type Track = 'shop' | 'workbench';

const RATE = 32000;
const midiHz = (m: number) => 440 * 2 ** ((m - 69) / 12);

type Timbre = 'piano' | 'box' | 'pad';

interface Voice {
  ctx: OfflineAudioContext;
  out: AudioNode;
  waves: Record<'piano' | 'box', PeriodicWave>;
}

function wave(ctx: BaseAudioContext, harmonics: number[]): PeriodicWave {
  const real = new Float32Array(harmonics.length + 1);
  const imag = new Float32Array(harmonics.length + 1);
  harmonics.forEach((a, i) => (imag[i + 1] = a));
  return ctx.createPeriodicWave(real, imag);
}

function note(v: Voice, t: number, m: number, dur: number, vel: number, timbre: Timbre, pan = 0): void {
  const { ctx } = v;
  t = Math.max(0, t);
  const f = midiHz(m);
  const g = ctx.createGain();
  const p = ctx.createStereoPanner();
  p.pan.value = pan;
  g.connect(p).connect(v.out);
  g.gain.setValueAtTime(0, t);
  if (timbre === 'pad') {
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    o.connect(lp).connect(g);
    g.gain.linearRampToValueAtTime(vel, t + 0.8);
    g.gain.setTargetAtTime(0, t + dur, 0.6);
    o.start(t);
    o.stop(t + dur + 4);
    return;
  }
  // Bright part decays fast, the body rings longer: a soft felt-piano feel.
  const bright = ctx.createOscillator();
  bright.setPeriodicWave(v.waves[timbre]);
  bright.frequency.value = f;
  const body = ctx.createOscillator();
  body.frequency.value = f;
  const gb = ctx.createGain();
  const gs = ctx.createGain();
  bright.connect(gb).connect(g);
  body.connect(gs).connect(g);
  const quick = timbre === 'box' ? 0.18 : 0.28;
  const ring = timbre === 'box' ? 0.9 : 1.6;
  gb.gain.setValueAtTime(0.6, t);
  gb.gain.setTargetAtTime(0, t, quick);
  gs.gain.setValueAtTime(0.5, t);
  gs.gain.setTargetAtTime(0, t, ring);
  g.gain.linearRampToValueAtTime(vel, t + 0.006);
  g.gain.setValueAtTime(vel, t + dur);
  g.gain.setTargetAtTime(0, t + dur, 0.35);
  const end = t + dur + 2.5;
  bright.start(t);
  body.start(t);
  bright.stop(end);
  body.stop(end);
}

// Chords as MIDI: [bass, ...chord tones].
const CH: Record<string, number[]> = {
  F: [41, 53, 57, 60], Am: [45, 57, 60, 64], Bb: [46, 58, 62, 65], C: [48, 55, 60, 64],
  Dm: [38, 57, 62, 65], Gm: [43, 55, 58, 62], C7: [48, 55, 58, 64],
  D: [38, 62, 66, 69], Bm: [47, 59, 62, 66], G: [43, 59, 62, 67], A: [45, 61, 64, 69],
  'F#m': [42, 61, 66, 69], Em: [40, 59, 64, 67], A7: [45, 61, 67, 69],
};

/** A gentle French-café waltz in F (3/4). [midi, beats] per melody note. */
const WALTZ_CHORDS = ['F', 'Am', 'Bb', 'C', 'Dm', 'Gm', 'C7', 'F', 'Bb', 'C', 'Am', 'Dm', 'Gm', 'C', 'C7', 'F'];
const WALTZ_MELODY: [number, number][][] = [
  [[69, 2], [72, 1]], [[76, 2], [72, 1]], [[74, 1], [72, 1], [70, 1]], [[67, 3]],
  [[77, 2], [76, 1]], [[74, 2], [70, 1]], [[72, 1], [70, 1], [67, 1]], [[69, 3]],
  [[74, 2], [77, 1]], [[76, 2], [72, 1]], [[72, 1], [76, 1], [81, 1]], [[77, 3]],
  [[79, 1], [77, 1], [74, 1]], [[76, 1], [74, 1], [72, 1]], [[72, 2], [70, 1]], [[69, 3]],
];

/** Workbench: 6/8 in D major, dotted quarter = 52. [midi, eighths] per melody note. */
const WORK_EIGHTH = 60 / 52 / 3;
const WORK_CHORDS = ['D', 'Bm', 'G', 'A', 'F#m', 'G', 'Em', 'A', 'G', 'A', 'F#m', 'Bm', 'Em', 'A7', 'D', 'D'];
const WORK_MELODY: [number, number][][] = [
  [[78, 3], [76, 1], [74, 2]], [[74, 3], [71, 3]], [[71, 2], [74, 1], [79, 3]], [[76, 6]],
  [[78, 3], [81, 3]], [[83, 2], [81, 1], [79, 3]], [[79, 2], [78, 1], [76, 3]], [[73, 3], [76, 3]],
  [[79, 3], [83, 3]], [[81, 3], [76, 3]], [[78, 2], [81, 1], [86, 3]], [[83, 6]],
  [[79, 2], [78, 1], [76, 2], [79, 1]], [[81, 3], [73, 3]], [[74, 2], [78, 1], [81, 3]], [[74, 6]],
];

function compose(v: Voice, track: Track): number {
  const rng = mulberry32(track === 'shop' ? 7 : 9);
  const hum = () => (rng() - 0.5) * 0.012;
  if (track === 'shop') {
    const beat = 60 / 84;
    const bar = beat * 3;
    for (let pass = 0; pass < 2; pass++) {
      WALTZ_CHORDS.forEach((name, i) => {
        const t0 = (pass * 16 + i) * bar;
        const [bass, ...tones] = CH[name];
        note(v, t0 + hum(), bass, beat * 2.6, 0.2, 'piano', -0.25);
        for (const b of [1, 2]) for (const m of tones) note(v, t0 + b * beat + hum(), m, beat * 0.8, 0.055, 'piano', -0.1);
        let at = 0;
        for (const [m, beats] of WALTZ_MELODY[i]) {
          note(v, t0 + at * beat + hum(), m, beat * beats * 0.95, 0.17, 'piano', 0.15);
          // Second time round, a music box doubles the tune an octave up.
          if (pass === 1) note(v, t0 + at * beat + hum(), m + 12, beat * beats * 0.9, 0.045, 'box', 0.3);
          at += beats;
        }
      });
    }
    return 32 * bar;
  }
  // Workbench: a slow lilting 6/8 in D, rolling piano with a music-box tune.
  const e8 = WORK_EIGHTH;
  const bar = e8 * 6;
  for (let pass = 0; pass < 2; pass++) {
    WORK_CHORDS.forEach((name, i) => {
      const t0 = (pass * 16 + i) * bar;
      const [bass, ...tones] = CH[name];
      note(v, t0, bass + 12, bar * 0.98, 0.03, 'pad', 0);
      const roll = [bass, tones[0], tones[1], tones[2], tones[1], tones[0]];
      roll.forEach((m, j) => note(v, t0 + j * e8 + hum(), m, e8 * (j === 0 ? 5.5 : 1.6), j === 0 ? 0.12 : 0.05, 'piano', -0.2 + j * 0.05));
      let at = 0;
      for (const [m, len] of WORK_MELODY[i]) {
        const t = t0 + at * e8 + hum();
        if (pass === 0) note(v, t, m, e8 * len * 0.95, 0.12, 'piano', 0.15);
        else {
          note(v, t, m + 12, e8 * len * 0.9, 0.065, 'box', 0.25);
          note(v, t, m, e8 * len * 0.95, 0.07, 'piano', 0.1);
        }
        at += len;
      }
    });
  }
  return 32 * bar;
}

const TAIL = 4;

export async function renderTrack(track: Track): Promise<{ channels: Float32Array[]; rate: number }> {
  const loopSec = track === 'shop' ? 32 * 3 * (60 / 84) : 32 * 6 * WORK_EIGHTH;
  const ctx = new OfflineAudioContext(2, Math.ceil((loopSec + TAIL) * RATE), RATE);
  const master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(ctx.destination);
  compose({ ctx, out: master, waves: makeWaves(ctx) }, track);
  const rendered = await ctx.startRendering();
  const n = Math.round(loopSec * RATE);
  const channels: Float32Array[] = [];
  for (let ch = 0; ch < 2; ch++) {
    const src = rendered.getChannelData(ch);
    const out = new Float32Array(n);
    out.set(src.subarray(0, n));
    for (let i = n; i < src.length; i++) out[i - n] += src[i];
    channels.push(out);
  }
  return { channels, rate: RATE };
}

function makeWaves(ctx: BaseAudioContext) {
  return {
    piano: wave(ctx, [1, 0.42, 0.22, 0.12, 0.07, 0.04, 0.02]),
    box: wave(ctx, [1, 0, 0.18, 0.3, 0, 0.08]),
  };
}
