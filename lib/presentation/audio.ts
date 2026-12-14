"use client";

import { readSettings, type GameSettings } from "@/lib/presentation/settings";

/**
 * Original, procedurally synthesized score and effects. Nothing here is sampled from another work.
 * Playback starts only after a user gesture (`unlock`), as browsers require.
 */
export type ThemeKey = "menu" | "explore" | "garden" | "library" | "crystal" | "royal" | "combat" | "elite" | "boss" | "boss-final" | "victory" | "defeat" | "story" | "silence";
export type AmbienceKey = "hall" | "library" | "garden" | "crystal" | "spirit" | "royal" | "fading" | "observatory" | "throne" | "none";
export type SfxKey =
  | "hover" | "select" | "cancel" | "error" | "draw" | "discard" | "play" | "hit" | "heavy-hit" | "ward" | "ward-break" | "heal"
  | "growth" | "radiance" | "resonance" | "echo" | "fate" | "momentum" | "petal" | "familiar" | "harmony" | "purchase" | "evolve"
  | "restore" | "discover" | "intention" | "enemy-act" | "enemy-down" | "boss-phase" | "boss-intro" | "turn" | "page" | "fading-up" | "fading-down" | "victory" | "defeat" | "move" | "confirm" | "treasure" | "treasure-rare" | "travel";

interface Theme {
  bpm: number;
  root: number;
  mode: number[];
  progression: number[];
  layers: { pad?: number; harp?: number; bells?: number; melody?: number; bass?: number; drums?: number; horns?: number; strings?: number; choir?: number };
  melodyChance: number;
  oneShot?: boolean;
}

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const LYDIAN = [0, 2, 4, 6, 7, 9, 11];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const HARMONIC = [0, 2, 3, 5, 7, 8, 11];

const THEMES: Record<Exclude<ThemeKey, "silence">, Theme> = {
  menu: { bpm: 72, root: 62, mode: LYDIAN, progression: [0, 5, 3, 4], layers: { pad: 0.5, harp: 0.55, bells: 0.25, melody: 0.45, bass: 0.35 }, melodyChance: 0.55 },
  explore: { bpm: 80, root: 65, mode: MAJOR, progression: [0, 3, 5, 4], layers: { pad: 0.45, harp: 0.5, bells: 0.2, melody: 0.3, bass: 0.3 }, melodyChance: 0.35 },
  garden: { bpm: 84, root: 67, mode: MAJOR, progression: [0, 4, 5, 3], layers: { pad: 0.4, harp: 0.6, bells: 0.15, melody: 0.4, bass: 0.28 }, melodyChance: 0.45 },
  library: { bpm: 66, root: 70, mode: MAJOR, progression: [0, 5, 1, 4], layers: { pad: 0.35, bells: 0.55, harp: 0.25, melody: 0.2, bass: 0.25 }, melodyChance: 0.3 },
  crystal: { bpm: 76, root: 64, mode: LYDIAN, progression: [0, 1, 5, 4], layers: { pad: 0.4, bells: 0.6, harp: 0.3, bass: 0.28 }, melodyChance: 0.25 },
  royal: { bpm: 78, root: 60, mode: MAJOR, progression: [0, 4, 5, 3], layers: { pad: 0.45, horns: 0.35, harp: 0.35, bass: 0.35, melody: 0.3 }, melodyChance: 0.3 },
  combat: { bpm: 118, root: 62, mode: DORIAN, progression: [0, 6, 5, 6], layers: { strings: 0.55, pad: 0.3, bass: 0.5, drums: 0.55, horns: 0.25, melody: 0.25 }, melodyChance: 0.3 },
  elite: { bpm: 124, root: 57, mode: MINOR, progression: [0, 5, 6, 4], layers: { strings: 0.6, pad: 0.3, bass: 0.55, drums: 0.65, horns: 0.4, melody: 0.25 }, melodyChance: 0.3 },
  boss: { bpm: 132, root: 60, mode: HARMONIC, progression: [0, 5, 3, 4], layers: { strings: 0.6, pad: 0.35, bass: 0.6, drums: 0.75, horns: 0.55, choir: 0.35, melody: 0.3 }, melodyChance: 0.35 },
  "boss-final": { bpm: 140, root: 59, mode: HARMONIC, progression: [0, 6, 5, 4], layers: { strings: 0.7, pad: 0.4, bass: 0.65, drums: 0.85, horns: 0.65, choir: 0.5, melody: 0.35 }, melodyChance: 0.4 },
  victory: { bpm: 92, root: 62, mode: MAJOR, progression: [0, 3, 4, 0], layers: { pad: 0.5, harp: 0.6, bells: 0.4, horns: 0.45, melody: 0.5, bass: 0.35 }, melodyChance: 0.7 },
  defeat: { bpm: 56, root: 57, mode: MINOR, progression: [0, 5, 3, 4], layers: { pad: 0.5, harp: 0.25, melody: 0.25, bass: 0.25 }, melodyChance: 0.25 },
  story: { bpm: 60, root: 65, mode: MAJOR, progression: [0, 5, 3, 4], layers: { pad: 0.5, harp: 0.35, melody: 0.4, bells: 0.15 }, melodyChance: 0.45 },
};

function midi(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12);
}

class AudioDirector {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private buses!: Record<"music" | "sfx" | "ambience" | "voice", GainNode>;
  private reverb!: ConvolverNode;
  private reverbSend!: GainNode;
  private noise!: AudioBuffer;
  private themeKey: ThemeKey = "silence";
  private themeGain: GainNode | null = null;
  private themeFilter: BiquadFilterNode | null = null;
  private beat = 0;
  private nextTime = 0;
  private timer: number | null = null;
  private fading = 0;
  private ambienceKey: AmbienceKey = "none";
  private ambienceNodes: { gain: GainNode; stop: () => void } | null = null;
  private ambienceTimer: number | null = null;
  private lastSfx = new Map<string, number>();
  private activeVoices = 0;
  private seed = 1;

  get unlocked(): boolean {
    return Boolean(this.ctx && this.ctx.state === "running");
  }

  unlock(): void {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.build();
      const theme = this.themeKey;
      const ambience = this.ambienceKey;
      this.themeKey = "silence";
      this.ambienceKey = "none";
      this.setTheme(theme);
      this.setAmbience(ambience);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    this.applySettings(readSettings());
    if (this.timer === null) this.timer = window.setInterval(() => this.schedule(), 40);
  }

  private build(): void {
    const ctx = this.ctx!;
    this.master = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 3;
    this.master.connect(comp).connect(ctx.destination);
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.impulse(2.8);
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.32;
    this.reverbSend.connect(this.reverb).connect(this.master);
    this.buses = {
      music: ctx.createGain(),
      sfx: ctx.createGain(),
      ambience: ctx.createGain(),
      voice: ctx.createGain(),
    };
    for (const bus of Object.values(this.buses)) {
      bus.connect(this.master);
      bus.connect(this.reverbSend);
    }
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1;
  }

  private impulse(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel += 1) {
      const data = buffer.getChannelData(channel);
      for (let index = 0; index < length; index += 1) data[index] = (Math.random() * 2 - 1) * Math.pow(1 - index / length, 3.2);
    }
    return buffer;
  }

  applySettings(settings: GameSettings): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const m = settings.muted ? 0 : settings.master;
    this.master.gain.setTargetAtTime(m, t, 0.08);
    this.buses.music.gain.setTargetAtTime(settings.music * 0.55, t, 0.1);
    this.buses.sfx.gain.setTargetAtTime(settings.sfx * 0.7, t, 0.05);
    this.buses.ambience.gain.setTargetAtTime(settings.ambience * 0.6 * (1 - this.fading * 0.04), t, 0.3);
    this.buses.voice.gain.setTargetAtTime(settings.voice, t, 0.1);
  }

  setFading(value: number): void {
    this.fading = Math.max(0, Math.min(10, value));
    if (this.ctx && this.themeFilter) this.themeFilter.frequency.setTargetAtTime(this.cutoff(), this.ctx.currentTime, 1.5);
    this.applySettings(readSettings());
  }

  private cutoff(): number {
    return 5200 - this.fading * 380;
  }

  setTheme(key: ThemeKey): void {
    if (key === this.themeKey) return;
    this.themeKey = key;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (this.themeGain) {
      const old = this.themeGain;
      old.gain.cancelScheduledValues(t);
      old.gain.setValueAtTime(old.gain.value, t);
      old.gain.linearRampToValueAtTime(0, t + 1.6);
      window.setTimeout(() => old.disconnect(), 2000);
    }
    if (key === "silence") {
      this.themeGain = null;
      return;
    }
    this.themeGain = this.ctx.createGain();
    this.themeGain.gain.setValueAtTime(0, t);
    this.themeGain.gain.linearRampToValueAtTime(1, t + 1.8);
    this.themeFilter = this.ctx.createBiquadFilter();
    this.themeFilter.type = "lowpass";
    this.themeFilter.frequency.value = this.cutoff();
    this.themeGain.connect(this.themeFilter).connect(this.buses.music);
    this.beat = 0;
    this.nextTime = t + 0.15;
  }

  private rand(): number {
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  private schedule(): void {
    if (!this.ctx || !this.themeGain || this.themeKey === "silence" || this.ctx.state !== "running") return;
    const theme = THEMES[this.themeKey];
    const eighth = 60 / theme.bpm / 2 * (this.themeKey === "explore" || this.themeKey === "garden" ? 1 + this.fading * 0.012 : 1);
    while (this.nextTime < this.ctx.currentTime + 0.2) {
      this.step(theme, this.beat, this.nextTime, eighth);
      this.nextTime += eighth;
      this.beat += 1;
      if (theme.oneShot && this.beat > 64) {
        this.setTheme("silence");
        return;
      }
    }
  }

  private scaleNote(theme: Theme, degree: number, octave = 0): number {
    const minor = this.fading >= 5 && theme.mode !== MINOR && theme.mode !== HARMONIC && theme.mode !== DORIAN;
    const mode = minor ? [0, 2, 3, 5, 7, 8, 10] : theme.mode;
    const len = mode.length;
    const wrapped = ((degree % len) + len) % len;
    const shift = Math.floor(degree / len);
    return theme.root + mode[wrapped]! + 12 * (shift + octave);
  }

  private step(theme: Theme, beat: number, time: number, eighth: number): void {
    const out = this.themeGain!;
    const bar = Math.floor(beat / 8);
    const inBar = beat % 8;
    const chord = theme.progression[bar % theme.progression.length]!;
    const L = theme.layers;
    const thin = 1 - this.fading * 0.05;
    if (inBar === 0) {
      if (L.pad) for (const d of [0, 2, 4]) this.pad(time, midi(this.scaleNote(theme, chord + d, -1)), eighth * 8, L.pad * 0.09, out);
      if (L.choir) for (const d of [0, 4]) this.choir(time, midi(this.scaleNote(theme, chord + d, 0)), eighth * 8, L.choir * 0.07, out);
      if (L.bass) this.bass(time, midi(this.scaleNote(theme, chord, -2)), eighth * 4, L.bass * 0.22, out);
      if (this.fading >= 7) this.bass(time, midi(theme.root - 24), eighth * 8, 0.08 + (this.fading - 7) * 0.03, out);
    }
    if (L.bass && inBar === 4) this.bass(time, midi(this.scaleNote(theme, chord + (L.drums ? 0 : 4), -2)), eighth * 4, L.bass * 0.18, out);
    if (L.harp) {
      const pattern = [0, 2, 4, 7, 4, 2, 4, 2];
      if (thin > 0.55 || inBar % 2 === 0) this.harp(time, midi(this.scaleNote(theme, chord + pattern[inBar]!, 0)), L.harp * 0.11 * (inBar === 0 ? 1.2 : 0.85), out);
    }
    if (L.strings) {
      const pattern = [0, 0, 4, 0, 2, 0, 4, 2];
      this.stringsHit(time, midi(this.scaleNote(theme, chord + pattern[inBar]!, -1)), eighth * 0.9, L.strings * 0.08, out);
    }
    if (L.bells && (inBar === 3 || inBar === 7) && this.rand() < 0.55 * thin) {
      this.bell(time, midi(this.scaleNote(theme, chord + [4, 7, 9][Math.floor(this.rand() * 3)]!, 1)), L.bells * 0.07, out);
    }
    if (L.melody && inBar % 2 === 0 && this.rand() < theme.melodyChance * thin) {
      const degree = chord + [0, 2, 4, 5, 7][Math.floor(this.rand() * 5)]!;
      this.flute(time, midi(this.scaleNote(theme, degree, 1)), eighth * (this.rand() < 0.5 ? 2 : 3), L.melody * 0.07, out);
    }
    if (L.horns && inBar === 0 && bar % 2 === 0) for (const d of [0, 4]) this.horn(time, midi(this.scaleNote(theme, chord + d, -1)), eighth * 3, L.horns * 0.07, out);
    if (L.drums) {
      if (inBar === 0 || inBar === 4 || (theme.bpm > 128 && inBar % 2 === 0)) this.timpani(time, midi(theme.root - 24), L.drums * 0.3, out);
      if (inBar === 2 || inBar === 6) this.snare(time, L.drums * 0.12, out);
      if (inBar % 2 === 1) this.shaker(time, L.drums * 0.03, out);
    }
  }

  private env(gain: GainNode, time: number, attack: number, peak: number, decay: number, sustain = 0.0001): void {
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), time + attack);
    gain.gain.exponentialRampToValueAtTime(Math.max(sustain, 0.0001), time + attack + decay);
  }

  private osc(type: OscillatorType, freq: number, time: number, dur: number, dest: AudioNode, detune = 0): OscillatorNode {
    const o = this.ctx!.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, time);
    o.detune.value = detune + (this.fading >= 6 ? (this.rand() - 0.5) * this.fading * 2 : 0);
    o.connect(dest);
    o.start(time);
    o.stop(time + dur + 0.05);
    return o;
  }

  private pad(time: number, freq: number, dur: number, vol: number, dest: AudioNode): void {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 1400;
    g.connect(f).connect(dest);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + dur * 0.35);
    g.gain.linearRampToValueAtTime(0.0001, time + dur * 1.1);
    for (const d of [-9, 0, 8]) this.osc("sawtooth", freq, time, dur * 1.15, g, d);
  }

  private choir(time: number, freq: number, dur: number, vol: number, dest: AudioNode): void {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 900;
    f.Q.value = 1.4;
    g.connect(f).connect(dest);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + dur * 0.4);
    g.gain.linearRampToValueAtTime(0.0001, time + dur);
    for (const d of [-6, 5]) this.osc("sawtooth", freq, time, dur, g, d);
  }

  private harp(time: number, freq: number, vol: number, dest: AudioNode): void {
    const g = this.ctx!.createGain();
    g.connect(dest);
    this.env(g, time, 0.004, vol, 1.4);
    this.osc("triangle", freq, time, 1.5, g);
    const g2 = this.ctx!.createGain();
    g2.connect(dest);
    this.env(g2, time, 0.002, vol * 0.3, 0.5);
    this.osc("sine", freq * 2, time, 0.6, g2);
  }

  private stringsHit(time: number, freq: number, dur: number, vol: number, dest: AudioNode): void {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 2200;
    g.connect(f).connect(dest);
    this.env(g, time, 0.012, vol, dur);
    for (const d of [-7, 7]) this.osc("sawtooth", freq, time, dur + 0.1, g, d);
  }

  private bell(time: number, freq: number, vol: number, dest: AudioNode): void {
    for (const [ratio, amp, decay] of [[1, 1, 1.8], [2.76, 0.4, 0.9], [5.4, 0.2, 0.5]] as const) {
      const g = this.ctx!.createGain();
      g.connect(dest);
      this.env(g, time, 0.003, vol * amp, decay);
      this.osc("sine", freq * ratio, time, decay + 0.1, g);
    }
  }

  private flute(time: number, freq: number, dur: number, vol: number, dest: AudioNode): void {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.connect(dest);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.08);
    g.gain.setValueAtTime(vol, time + dur * 0.7);
    g.gain.linearRampToValueAtTime(0.0001, time + dur);
    const o = this.osc("sine", freq, time, dur, g);
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = 5.2;
    depth.gain.value = freq * 0.006;
    lfo.connect(depth).connect(o.frequency);
    lfo.start(time);
    lfo.stop(time + dur + 0.05);
  }

  private horn(time: number, freq: number, dur: number, vol: number, dest: AudioNode): void {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(500, time);
    f.frequency.linearRampToValueAtTime(1500, time + 0.25);
    g.connect(f).connect(dest);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.12);
    g.gain.linearRampToValueAtTime(0.0001, time + dur);
    this.osc("sawtooth", freq, time, dur, g);
  }

  private bass(time: number, freq: number, dur: number, vol: number, dest: AudioNode): void {
    const g = this.ctx!.createGain();
    g.connect(dest);
    this.env(g, time, 0.02, vol, dur);
    this.osc("sine", freq, time, dur, g);
    this.osc("triangle", freq, time, dur, g);
  }

  private timpani(time: number, freq: number, vol: number, dest: AudioNode): void {
    const g = this.ctx!.createGain();
    g.connect(dest);
    this.env(g, time, 0.005, vol, 0.6);
    const o = this.osc("sine", freq * 1.6, time, 0.7, g);
    o.frequency.exponentialRampToValueAtTime(freq, time + 0.12);
  }

  private noiseBurst(time: number, dur: number, vol: number, dest: AudioNode, type: BiquadFilterType, freq: number, q = 1): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    src.connect(f).connect(g).connect(dest);
    this.env(g, time, 0.003, vol, dur);
    src.start(time, Math.random());
    src.stop(time + dur + 0.05);
  }

  private snare(time: number, vol: number, dest: AudioNode): void {
    this.noiseBurst(time, 0.16, vol, dest, "bandpass", 1800, 0.8);
  }

  private shaker(time: number, vol: number, dest: AudioNode): void {
    this.noiseBurst(time, 0.05, vol, dest, "highpass", 6000);
  }

  setAmbience(key: AmbienceKey): void {
    if (key === this.ambienceKey) return;
    this.ambienceKey = key;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (this.ambienceNodes) {
      const old = this.ambienceNodes;
      old.gain.gain.setTargetAtTime(0, t, 0.6);
      window.setTimeout(() => old.stop(), 2500);
      this.ambienceNodes = null;
    }
    if (this.ambienceTimer !== null) window.clearInterval(this.ambienceTimer);
    this.ambienceTimer = null;
    if (key === "none") return;
    const ctx = this.ctx;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(1, t, 0.8);
    gain.connect(this.buses.ambience);
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = key === "crystal" || key === "observatory" ? "bandpass" : "lowpass";
    f.frequency.value = { hall: 500, library: 380, garden: 900, crystal: 2400, spirit: 650, royal: 420, fading: 220, observatory: 3000, throne: 180 }[key];
    f.Q.value = 0.6;
    const level = ctx.createGain();
    level.gain.value = key === "fading" || key === "throne" ? 0.09 : 0.05;
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = 0.07;
    depth.gain.value = f.frequency.value * 0.4;
    lfo.connect(depth).connect(f.frequency);
    src.connect(f).connect(level).connect(gain);
    src.start();
    lfo.start();
    this.ambienceNodes = { gain, stop: () => { try { src.stop(); lfo.stop(); } catch { /* already stopped */ } gain.disconnect(); } };
    this.ambienceTimer = window.setInterval(() => this.ambientEvent(key, gain), 1700);
  }

  private ambientEvent(key: AmbienceKey, dest: GainNode): void {
    if (!this.ctx || this.ctx.state !== "running" || this.rand() > 0.42) return;
    const t = this.ctx.currentTime + 0.05;
    if (key === "garden") {
      const base = 2400 + this.rand() * 1600;
      for (let index = 0; index < 3; index += 1) {
        const g = this.ctx.createGain();
        g.connect(dest);
        this.env(g, t + index * 0.09, 0.005, 0.03, 0.07);
        const o = this.osc("sine", base, t + index * 0.09, 0.09, g);
        o.frequency.exponentialRampToValueAtTime(base * 1.4, t + index * 0.09 + 0.06);
      }
    } else if (key === "crystal" || key === "observatory") {
      this.bell(t, 1800 + this.rand() * 1800, 0.025, dest);
    } else if (key === "library") {
      this.noiseBurst(t, 0.25, 0.03, dest, "bandpass", 3000, 1.2);
    } else if (key === "spirit") {
      const g = this.ctx.createGain();
      g.connect(dest);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.025, t + 1);
      g.gain.linearRampToValueAtTime(0.0001, t + 2.2);
      this.osc("sine", 300 + this.rand() * 200, t, 2.3, g);
    } else if (key === "fading" || key === "throne") {
      this.bass(t, 40 + this.rand() * 15, 2.5, 0.05, dest);
    } else if (key === "hall" || key === "royal") {
      if (this.rand() < 0.3) this.bell(t, 600 + this.rand() * 300, 0.015, dest);
    }
  }

  sfx(key: SfxKey, intensity = 1): void {
    if (!this.ctx || this.ctx.state !== "running") return;
    const now = performance.now();
    const minGap = key === "hover" ? 60 : key === "hit" || key === "draw" ? 45 : 90;
    if (now - (this.lastSfx.get(key) ?? 0) < minGap) return;
    if (this.activeVoices > 14 && key !== "victory" && key !== "defeat" && key !== "boss-intro") return;
    this.lastSfx.set(key, now);
    this.activeVoices += 1;
    window.setTimeout(() => { this.activeVoices -= 1; }, 600);
    const t = this.ctx.currentTime + 0.01;
    const d = this.buses.sfx;
    const v = Math.min(1.5, Math.max(0.3, intensity));
    const arp = (notes: number[], gap: number, vol: number, kind: "harp" | "bell" = "harp") => notes.forEach((note, index) => (kind === "bell" ? this.bell(t + index * gap, midi(note), vol, d) : this.harp(t + index * gap, midi(note), vol, d)));
    switch (key) {
      case "hover": this.harp(t, midi(91), 0.025, d); break;
      case "select": arp([79, 86], 0.04, 0.09); break;
      case "confirm": arp([74, 81, 86], 0.05, 0.1); break;
      case "cancel": arp([81, 74], 0.05, 0.07); break;
      case "error": this.bass(t, midi(45), 0.25, 0.12, d); this.harp(t, midi(58), 0.06, d); break;
      case "draw": this.noiseBurst(t, 0.14, 0.12, d, "bandpass", 2600, 0.9); this.harp(t + 0.04, midi(88), 0.03, d); break;
      case "discard": this.noiseBurst(t, 0.18, 0.1, d, "bandpass", 1400, 0.7); break;
      case "page": this.noiseBurst(t, 0.22, 0.08, d, "bandpass", 3200, 1.1); break;
      case "play": this.noiseBurst(t, 0.3, 0.12 * v, d, "bandpass", 1200, 0.5); arp([76, 83], 0.05, 0.08); break;
      case "hit": this.timpani(t, midi(38), 0.3 * v, d); this.noiseBurst(t, 0.12, 0.2 * v, d, "lowpass", 2400); break;
      case "heavy-hit": this.timpani(t, midi(33), 0.45 * v, d); this.noiseBurst(t, 0.3, 0.3 * v, d, "lowpass", 1600); this.bass(t, midi(28), 0.5, 0.2, d); break;
      case "ward": this.bell(t, midi(84), 0.06, d); this.bell(t + 0.05, midi(91), 0.05, d); this.noiseBurst(t, 0.4, 0.04, d, "highpass", 5000); break;
      case "ward-break": this.noiseBurst(t, 0.35, 0.18, d, "highpass", 3000); this.bell(t, midi(80), 0.05, d); break;
      case "heal": arp([72, 76, 79, 84], 0.07, 0.07, "bell"); break;
      case "growth": arp([67, 71, 74], 0.06, 0.09); this.noiseBurst(t, 0.3, 0.04, d, "bandpass", 700); break;
      case "radiance": arp([84, 88, 91, 96, 100], 0.035, 0.06, "bell"); break;
      case "resonance": this.bell(t, midi(76), 0.09, d); this.bell(t, midi(83), 0.07, d); this.bell(t + 0.15, midi(88), 0.05, d); break;
      case "echo": [0, 0.16, 0.32].forEach((gap, index) => this.bell(t + gap, midi(79), 0.07 / (index + 1), d)); break;
      case "fate": this.bell(t, midi(57), 0.1, d); arp([81, 84, 88], 0.09, 0.04, "bell"); break;
      case "momentum": this.horn(t, midi(62), 0.35, 0.08, d); this.horn(t + 0.1, midi(69), 0.4, 0.08, d); break;
      case "petal": arp([86, 90], 0.05, 0.06); break;
      case "familiar": arp([91, 95, 98, 95], 0.05, 0.06); break;
      case "harmony": arp([74, 78, 81, 86], 0.06, 0.06, "bell"); break;
      case "purchase": arp([79, 83, 86, 91], 0.06, 0.08, "bell"); this.harp(t + 0.3, midi(98), 0.05, d); break;
      case "evolve": arp([67, 74, 79, 86, 91], 0.07, 0.09); this.choir(t, midi(67), 1.4, 0.05, d); break;
      case "restore": for (const n of [60, 64, 67, 72]) this.pad(t, midi(n), 2.4, 0.05, d); arp([72, 76, 79, 84, 88], 0.08, 0.07, "bell"); break;
      case "discover": arp([69, 72, 76, 79, 81, 84, 88], 0.045, 0.06); break;
      case "intention": this.bass(t, midi(41), 0.6, 0.12, d); this.bell(t, midi(65), 0.04, d); break;
      case "enemy-act": this.noiseBurst(t, 0.25, 0.1, d, "lowpass", 900); this.bass(t, midi(40), 0.3, 0.12, d); break;
      case "enemy-down": this.noiseBurst(t, 0.5, 0.15, d, "highpass", 2500); arp([84, 79, 76], 0.06, 0.05, "bell"); break;
      case "boss-phase": this.timpani(t, midi(31), 0.5, d); this.choir(t, midi(55), 2, 0.09, d); this.choir(t, midi(62), 2, 0.07, d); break;
      case "boss-intro": this.timpani(t, midi(29), 0.6, d); this.timpani(t + 0.45, midi(29), 0.6, d); for (const n of [48, 55, 63]) this.horn(t + 0.9, midi(n), 1.6, 0.09, d); break;
      case "turn": arp([74, 79], 0.08, 0.07, "bell"); break;
      case "move": this.noiseBurst(t, 0.5, 0.06, d, "lowpass", 600); arp([74, 81], 0.1, 0.05); break;
      case "travel": arp([72, 79, 84, 91], 0.07, 0.08, "bell"); this.pad(t, midi(67), 1.2, 0.05, d); break;
      case "treasure": arp([76, 81, 84, 88], 0.05, 0.08, "bell"); this.harp(t + 0.22, midi(93), 0.06, d); break;
      case "treasure-rare": this.choir(t, midi(62), 1.6, 0.06, d); this.choir(t, midi(69), 1.6, 0.05, d); arp([74, 81, 86, 93, 98], 0.08, 0.08, "bell"); break;
      case "fading-up": this.choir(t, midi(50), 2.2, 0.06, d); this.bass(t, midi(38), 1.5, 0.12, d); break;
      case "fading-down": arp([72, 79, 84], 0.12, 0.06, "bell"); break;
      case "victory": for (const [i, n] of [62, 66, 69, 74, 78, 81, 86].entries()) this.horn(t + i * 0.12, midi(n), 0.6, 0.07, d); arp([86, 90, 93, 98], 0.1, 0.07, "bell"); break;
      case "defeat": for (const [i, n] of [69, 65, 62, 57].entries()) this.pad(t + i * 0.5, midi(n), 1.4, 0.06, d); break;
    }
  }
}

let director: AudioDirector | null = null;

export function audio(): AudioDirector {
  if (!director) director = new AudioDirector();
  return director;
}
