import { CUES, CUE_WET, SR, reverbImpulse, synthAmbience, synthCue, type Cue } from './synth';
import { renderTrack, type Track } from './music';
import { LITE } from '../ui/dom';

export type { Cue } from './synth';
export type { Track } from './music';

export interface AudioSettings {
  /** 0..1 */
  music: number;
  /** 0..1 */
  sfx: number;
  muted: boolean;
}
export const DEFAULT_AUDIO: AudioSettings = { music: 0.6, sfx: 0.8, muted: false };

/**
 * Optional recorded replacements live in public/audio/ and are listed in
 * public/audio/manifest.json, e.g. { "doorbell": "doorbell.mp3", "bgm_shop": "shop.mp3" }.
 * Anything not listed uses the procedural placeholder.
 */
const BASE = `${import.meta.env.BASE_URL}audio/`;

const MUSIC_LEVEL = 0.55;
const AMBIENCE_LEVEL = 0.112;
/** Overall level of sound effects relative to the settings slider (music unaffected). */
const SFX_LEVEL = 0.7;
const FADE = 1.6;

class AudioManager {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private sfxWet!: GainNode;
  private reverb!: ConvolverNode;
  private cues = new Map<Cue, AudioBuffer>();
  private fileCues = new Map<Cue, Promise<AudioBuffer | null>>();
  private tracks = new Map<Track, Promise<AudioBuffer>>();
  private files: Record<string, string> = {};
  private manifest: Promise<void> | null = null;
  private current: { track: Track; src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private wanted: Track | null = null;
  private amb: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private wantAmb = false;
  private persist: ((s: AudioSettings) => void) | null = null;
  settings: AudioSettings = { ...DEFAULT_AUDIO };

  configure(settings: AudioSettings | undefined, persist: (s: AudioSettings) => void): void {
    this.settings = { ...DEFAULT_AUDIO, ...settings };
    this.persist = persist;
    this.apply();
  }

  get unlocked(): boolean {
    return this.ctx !== null && this.ctx.state === 'running';
  }

  /** Must be called from a user gesture (browsers block audio until then). */
  unlock(): void {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const ctx = new Ctx();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.connect(ctx.destination);
    this.musicBus = ctx.createGain();
    this.sfxBus = ctx.createGain();
    this.sfxWet = ctx.createGain();
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = reverbImpulse(ctx);
    const wetOut = ctx.createGain();
    wetOut.gain.value = 0.7;
    this.reverb.connect(wetOut).connect(this.master);
    this.musicBus.connect(this.master);
    const musicSend = ctx.createGain();
    musicSend.gain.value = 0.32;
    this.musicBus.connect(musicSend).connect(this.reverb);
    this.sfxBus.connect(this.master);
    this.sfxWet.connect(this.reverb);
    this.apply();
    if (ctx.state === 'suspended') void ctx.resume();
    this.manifest = fetch(`${BASE}manifest.json`)
      .then((r) => (r.ok ? r.json() : {}))
      .then((m: Record<string, string>) => void (this.files = m ?? {}))
      .catch(() => undefined);
    // Warm the cue cache in small idle steps so the first play doesn't hitch.
    const queue = [...CUES];
    const warm = () => {
      const c = queue.shift();
      if (!c) return;
      this.buffer(c);
      setTimeout(warm, 30);
    };
    setTimeout(warm, 300);
    if (this.wanted) this.music(this.wanted);
    if (this.wantAmb) this.ambience(true);
  }

  setSettings(patch: Partial<AudioSettings>): void {
    this.settings = { ...this.settings, ...patch };
    this.apply();
    this.persist?.(this.settings);
  }

  private apply(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const s = this.settings;
    this.master.gain.setTargetAtTime(s.muted ? 0 : 1, t, 0.05);
    this.musicBus.gain.setTargetAtTime(s.music * MUSIC_LEVEL, t, 0.05);
    this.sfxBus.gain.setTargetAtTime(s.sfx * SFX_LEVEL, t, 0.05);
    this.sfxWet.gain.setTargetAtTime(s.sfx * SFX_LEVEL, t, 0.05);
  }

  private buffer(cue: Cue): AudioBuffer {
    let b = this.cues.get(cue);
    if (!b) {
      const data = synthCue(cue);
      b = this.ctx!.createBuffer(1, data.length, SR);
      b.getChannelData(0).set(data);
      this.cues.set(cue, b);
    }
    return b;
  }

  private async fileBuffer(name: string): Promise<AudioBuffer | null> {
    await this.manifest;
    const file = this.files[name];
    if (!file || !this.ctx) return null;
    try {
      const data = await (await fetch(BASE + file)).arrayBuffer();
      return await this.ctx.decodeAudioData(data);
    } catch {
      return null;
    }
  }

  play(cue: Cue, opts: { gain?: number; rate?: number; delay?: number } = {}): void {
    const ctx = this.ctx;
    if (!ctx || this.settings.muted || this.settings.sfx <= 0) return;
    if (!this.fileCues.has(cue)) this.fileCues.set(cue, this.fileBuffer(cue));
    void this.fileCues.get(cue)!.then((file) => {
      const src = ctx.createBufferSource();
      src.buffer = file ?? this.buffer(cue);
      src.playbackRate.value = opts.rate ?? 1;
      const g = ctx.createGain();
      g.gain.value = opts.gain ?? 1;
      src.connect(g).connect(this.sfxBus);
      const wet = ctx.createGain();
      wet.gain.value = CUE_WET[cue];
      g.connect(wet).connect(this.sfxWet);
      src.start(ctx.currentTime + (opts.delay ?? 0));
      src.onended = () => g.disconnect();
    });
  }

  /** Crossfade to a background track (null for silence). Safe to call before unlock. */
  music(track: Track | null): void {
    this.wanted = track;
    const ctx = this.ctx;
    if (!ctx) return;
    if (this.current?.track === track) return;
    if (this.current) {
      const old = this.current;
      old.gain.gain.setTargetAtTime(0, ctx.currentTime, FADE / 3);
      old.src.stop(ctx.currentTime + FADE * 2);
      this.current = null;
      // Phones: keep only the playing track in memory (~18 MB each); re-render on return.
      if (LITE) old.src.onended = () => this.current?.track !== old.track && this.wanted !== old.track && this.tracks.delete(old.track);
    }
    if (!track) return;
    if (!this.tracks.has(track)) this.tracks.set(track, this.loadTrack(track));
    void this.tracks.get(track)!.then((buf) => {
      if (this.wanted !== track || this.current?.track === track) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(1, ctx.currentTime, FADE / 3);
      src.connect(gain).connect(this.musicBus);
      src.start();
      this.current = { track, src, gain };
    });
  }

  private async loadTrack(track: Track): Promise<AudioBuffer> {
    const file = await this.fileBuffer(`bgm_${track}`);
    if (file) return file;
    const { channels, rate } = await renderTrack(track);
    const buf = this.ctx!.createBuffer(2, channels[0].length, rate);
    channels.forEach((c, i) => buf.getChannelData(i).set(c));
    return buf;
  }

  /** Quiet street ambience under the shop music. */
  ambience(on: boolean): void {
    this.wantAmb = on;
    const ctx = this.ctx;
    if (!ctx) return;
    if (!on) {
      if (this.amb) {
        this.amb.gain.gain.setTargetAtTime(0, ctx.currentTime, FADE / 3);
        this.amb.src.stop(ctx.currentTime + FADE * 2);
        this.amb = null;
      }
      return;
    }
    if (this.amb) return;
    void this.fileBuffer('ambience').then((file) => {
      if (!this.wantAmb || this.amb) return;
      let buf = file;
      if (!buf) {
        const data = synthAmbience();
        buf = ctx.createBuffer(1, data.length, SR);
        buf.getChannelData(0).set(data);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(AMBIENCE_LEVEL, ctx.currentTime, FADE / 2);
      src.connect(gain).connect(this.musicBus);
      src.start();
      this.amb = { src, gain };
    });
  }
}

export const audio = new AudioManager();
