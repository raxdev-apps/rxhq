const MUTE_KEY = 'bothq_audio_muted';
const MUSIC_KEY = 'bothq_music_enabled';
const MOOD_KEY = 'bothq_music_mood';
const AMBIENT_KEY = 'bothq_ambient_enabled';
const MUSIC_VOL_KEY = 'bothq_music_volume';
const SFX_VOL_KEY = 'bothq_sfx_volume';

export type MusicMoodId = 'lounge' | 'zen' | 'groove';

export interface MusicMoodMeta {
  id: MusicMoodId;
  nameSl: string;
  nameEn: string;
  descSl: string;
  descEn: string;
  tagSl: string;
  tagEn: string;
  bpm: number;
}

export const MUSIC_MOODS: MusicMoodMeta[] = [
  {
    id: 'lounge',
    nameSl: 'Studio Lo-Fi',
    nameEn: 'Studio Lo-Fi',
    descSl: 'Topli Rhodes akordi, nežen ritem in kalimba za dolgotrajen fokus.',
    descEn: 'Warm felt-Rhodes chords, soft brush pulse & kalimba for deep flow.',
    tagSl: 'Serotonin & Flow',
    tagEn: 'Serotonin & Flow',
    bpm: 76,
  },
  {
    id: 'zen',
    nameSl: 'Solar Zen',
    nameEn: 'Solar Zen',
    descSl: 'Mehki ambienski valovi in kristalne pentatonske kapljice brez napetosti.',
    descEn: 'Lush breathing ambient pads & crystalline pentatonic harp droplets.',
    tagSl: 'Alfa Sprostitev',
    tagEn: 'Alpha Calm',
    bpm: 60,
  },
  {
    id: 'groove',
    nameSl: 'Tycoon Groove',
    nameEn: 'Tycoon Groove',
    descSl: 'Pozitivna marimba, topel bas in optimističen ritem gradnje imperija.',
    descEn: 'Playful marimba bassline, bright comping & upbeat empire momentum.',
    tagSl: 'Dopamin & Zagon',
    tagEn: 'Dopamine Boost',
    bpm: 102,
  },
];

// Warm jazzy/lo-fi Rhodes chord progression (Hz) — cozy serotonin studio flow
const LOUNGE_CHORDS: number[][] = [
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [164.81, 196.0, 246.94, 293.66], // Em7
  [146.83, 174.61, 220.0, 329.63], // Dm9
  [130.81, 196.0, 246.94, 293.66], // Cmaj9
  [110.0, 196.0, 246.94, 261.63],  // Am9
  [174.61, 220.0, 261.63, 392.0],  // Fmaj9
  [196.0, 246.94, 293.66, 329.63], // G6
  [130.81, 164.81, 196.0, 246.94], // Cmaj7
];

// Lush floating alpha-wave Zen chords (open fifths & major-9th voicings)
const ZEN_CHORDS: number[][] = [
  [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj9
  [174.61, 261.63, 329.63, 392.0, 440.0],  // Fmaj13
  [110.0, 164.81, 196.0, 246.94, 329.63],  // Am9
  [196.0, 246.94, 293.66, 329.63, 392.0],  // G6/9
];

// Optimistic upbeat Tycoon Groove progression (C major / A minor sunlit bounce)
const GROOVE_CHORDS: number[][] = [
  [130.81, 164.81, 196.0, 246.94], // Cmaj7
  [110.0, 164.81, 196.0, 261.63],  // Am7
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [196.0, 246.94, 293.66, 329.63], // G6
  [146.83, 174.61, 220.0, 261.63], // Dm7
  [196.0, 246.94, 293.66, 392.0],  // G9sus
  [164.81, 196.0, 246.94, 329.63], // Em7
  [130.81, 196.0, 246.94, 293.66], // Cmaj9
];

// Soft upper C-major pentatonic sparkle notes (C5, D5, E5, G5, A5, C6, D6, E6)
const PENTATONIC_BELLS = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

// Harmonic dopamine combo pitch multipliers (climbing C-major pentatonic scale)
const COMBO_RATIOS = [1.0, 1.122, 1.26, 1.498, 1.682, 2.0, 2.245, 2.52];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterComp: DynamicsCompressorNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private ambientBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted: boolean;
  private musicEnabled: boolean;
  private ambientEnabled: boolean;
  private mood: MusicMoodId;
  private musicVolume: number;
  private sfxVolume: number;

  private started = false;
  private autoStartBound = false;

  private musicTimer: number | null = null;
  private ambientTimer: number | null = null;
  private chordIndex = 0;
  private activeWorkerCount = 2;

  // Dopamine combo pitch-escalation tracker
  private comboStep = 0;
  private lastComboAt = 0;

  // Subscribers so UI stays in sync if audio changes from anywhere
  private listeners = new Set<() => void>();

  constructor() {
    let muted = false;
    let musicEnabled = true;
    let ambientEnabled = true;
    let mood: MusicMoodId = 'lounge';
    let musicVolume = 0.62;
    let sfxVolume = 0.78;

    try {
      muted = localStorage.getItem(MUTE_KEY) === 'true';
      const savedMusic = localStorage.getItem(MUSIC_KEY);
      musicEnabled = savedMusic === null ? true : savedMusic === 'true';
      const savedAmbient = localStorage.getItem(AMBIENT_KEY);
      ambientEnabled = savedAmbient === null ? true : savedAmbient === 'true';
      const savedMood = localStorage.getItem(MOOD_KEY);
      if (savedMood === 'lounge' || savedMood === 'zen' || savedMood === 'groove') {
        mood = savedMood;
      }
      const savedMVol = Number(localStorage.getItem(MUSIC_VOL_KEY));
      if (Number.isFinite(savedMVol) && localStorage.getItem(MUSIC_VOL_KEY) !== null) {
        musicVolume = clamp01(savedMVol);
      }
      const savedSVol = Number(localStorage.getItem(SFX_VOL_KEY));
      if (Number.isFinite(savedSVol) && localStorage.getItem(SFX_VOL_KEY) !== null) {
        sfxVolume = clamp01(savedSVol);
      }
    } catch {
      // ignore storage errors
    }

    this.muted = muted;
    this.musicEnabled = musicEnabled;
    this.ambientEnabled = ambientEnabled;
    this.mood = mood;
    this.musicVolume = musicVolume;
    this.sfxVolume = sfxVolume;

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.visibilityState === 'hidden') {
          this.rampBusVolumes(0, 0, 0, 0.25);
        } else if (!this.muted) {
          this.applyActiveBusVolumes(0.7);
        }
      });
    }
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit(): void {
    this.listeners.forEach((fn) => fn());
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public isAmbientEnabled(): boolean {
    return this.ambientEnabled;
  }

  public getMood(): MusicMoodId {
    return this.mood;
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setActiveWorkerCount(count: number): void {
    this.activeWorkerCount = Math.max(0, count);
  }

  public setMuted(next: boolean): void {
    this.muted = next;
    try {
      localStorage.setItem(MUTE_KEY, String(next));
    } catch {
      // ignore
    }

    if (this.muted) {
      this.rampBusVolumes(0, 0, 0, 0.2);
    } else {
      this.startSoundscape();
      this.applyActiveBusVolumes(0.45);
    }
    this.emit();
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.playTap();
    }
    return this.muted;
  }

  public setMusicEnabled(next: boolean): void {
    this.musicEnabled = next;
    try {
      localStorage.setItem(MUSIC_KEY, String(next));
    } catch {
      // ignore
    }

    if (this.musicEnabled) {
      if (this.muted) {
        this.muted = false;
        try {
          localStorage.setItem(MUTE_KEY, 'false');
        } catch {
          // ignore
        }
      }
      this.startSoundscape();
      this.applyActiveBusVolumes(0.6);
      this.restartMusicLoop(true);
    } else {
      this.applyActiveBusVolumes(0.35);
    }
    this.emit();
  }

  public toggleMusic(): boolean {
    this.setMusicEnabled(!this.musicEnabled);
    if (this.musicEnabled) {
      this.playTap();
    }
    return this.musicEnabled;
  }

  public setAmbientEnabled(next: boolean): void {
    this.ambientEnabled = next;
    try {
      localStorage.setItem(AMBIENT_KEY, String(next));
    } catch {
      // ignore
    }
    if (!this.muted) {
      this.applyActiveBusVolumes(0.4);
    }
    this.emit();
  }

  public setMusicVolume(vol: number): void {
    this.musicVolume = clamp01(vol);
    try {
      localStorage.setItem(MUSIC_VOL_KEY, String(this.musicVolume));
    } catch {
      // ignore
    }
    if (!this.muted) {
      this.applyActiveBusVolumes(0.12);
    }
    this.emit();
  }

  public setSfxVolume(vol: number): void {
    this.sfxVolume = clamp01(vol);
    try {
      localStorage.setItem(SFX_VOL_KEY, String(this.sfxVolume));
    } catch {
      // ignore
    }
    if (!this.muted) {
      this.applyActiveBusVolumes(0.12);
    }
    this.emit();
  }

  public setMood(nextMood: MusicMoodId): void {
    this.mood = nextMood;
    this.chordIndex = 0;
    try {
      localStorage.setItem(MOOD_KEY, nextMood);
    } catch {
      // ignore
    }

    if (this.muted) {
      this.muted = false;
      try {
        localStorage.setItem(MUTE_KEY, 'false');
      } catch {
        // ignore
      }
    }
    if (!this.musicEnabled) {
      this.musicEnabled = true;
      try {
        localStorage.setItem(MUSIC_KEY, 'true');
      } catch {
        // ignore
      }
    }

    this.startSoundscape();
    this.applyActiveBusVolumes(0.45);
    this.restartMusicLoop(true);
    this.playCoin();
    this.emit();
  }

  /** Automatically fade in cozy background music & ambient workshop sounds on first user gesture */
  public bindAutoStart(): void {
    if (this.autoStartBound || typeof window === 'undefined') return;
    this.autoStartBound = true;

    const onGesture = () => {
      if (!this.muted) {
        this.startSoundscape();
      }
    };

    window.addEventListener('pointerdown', onGesture, { once: true, passive: true });
    window.addEventListener('keydown', onGesture, { once: true, passive: true });
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.initBuses(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private initBuses(ctx: AudioContext): void {
    // Master gentle studio soft-compressor so rapid combos & chords stay lush and never clip
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.knee.value = 18;
    comp.ratio.value = 3.2;
    comp.attack.value = 0.012;
    comp.release.value = 0.16;
    comp.connect(ctx.destination);
    this.masterComp = comp;

    // Lush warm stereo echo/air send (gives every chime & Rhodes note studio depth!)
    const reverbSend = ctx.createGain();
    reverbSend.gain.value = 0.24;

    const delayL = ctx.createDelay(1.0);
    delayL.delayTime.value = 0.26;
    const delayR = ctx.createDelay(1.0);
    delayR.delayTime.value = 0.39;

    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = 'lowpass';
    echoFilter.frequency.value = 1650;
    echoFilter.Q.value = 0.5;

    const fbL = ctx.createGain();
    fbL.gain.value = 0.24;
    const fbR = ctx.createGain();
    fbR.gain.value = 0.22;

    const wetOut = ctx.createGain();
    wetOut.gain.value = 0.55;

    reverbSend.connect(echoFilter);
    echoFilter.connect(delayL);
    echoFilter.connect(delayR);
    delayL.connect(fbL);
    fbL.connect(delayR);
    delayR.connect(fbR);
    fbR.connect(delayL);
    delayL.connect(wetOut);
    delayR.connect(wetOut);
    wetOut.connect(comp);
    this.reverbSend = reverbSend;

    // Music bus with silky warm low-pass studio filter
    const musicFilter = ctx.createBiquadFilter();
    musicFilter.type = 'lowpass';
    musicFilter.frequency.value = 1650;
    musicFilter.Q.value = 0.55;

    const musicGain = ctx.createGain();
    musicGain.gain.value = 0.0001;
    musicGain.connect(musicFilter);
    musicFilter.connect(comp);
    musicFilter.connect(reverbSend);
    this.musicBus = musicGain;

    // SFX bus (crisp, tactile, warm stereo shimmer)
    const sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.0001;
    sfxGain.connect(comp);
    sfxGain.connect(reverbSend);
    this.sfxBus = sfxGain;

    // Ambient workshop bus (soft robot typing, friendly chirps, espresso steam)
    const ambientGain = ctx.createGain();
    ambientGain.gain.value = 0.0001;
    ambientGain.connect(comp);
    this.ambientBus = ambientGain;

    // Shared 1.5s warm pink-ish noise buffer for brush hi-hats, shakers, keyboard clicks & steam
    const sampleRate = ctx.sampleRate;
    const len = Math.floor(sampleRate * 1.5);
    const buffer = ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.12) * 0.65;
    }
    this.noiseBuffer = buffer;
  }

  private applyActiveBusVolumes(fadeSec: number): void {
    const mVol = this.muted || !this.musicEnabled ? 0 : 0.72 * this.musicVolume;
    const sVol = this.muted ? 0 : 0.95 * this.sfxVolume;
    const aVol = this.muted || !this.ambientEnabled ? 0 : 0.58 * this.sfxVolume;
    this.rampBusVolumes(mVol, sVol, aVol, fadeSec);
  }

  private rampBusVolumes(
    musicVol: number,
    sfxVol: number,
    ambientVol: number,
    fadeSec: number
  ): void {
    if (!this.ctx || !this.musicBus || !this.sfxBus || !this.ambientBus) return;
    const now = this.ctx.currentTime;
    const tau = Math.max(0.03, fadeSec * 0.35);

    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setTargetAtTime(Math.max(0.0001, musicVol), now, tau);

    this.sfxBus.gain.cancelScheduledValues(now);
    this.sfxBus.gain.setTargetAtTime(Math.max(0.0001, sfxVol), now, tau);

    this.ambientBus.gain.cancelScheduledValues(now);
    this.ambientBus.gain.setTargetAtTime(Math.max(0.0001, ambientVol), now, tau);
  }

  public startSoundscape(): void {
    if (this.muted || typeof window === 'undefined') return;
    const ctx = this.getContext();
    if (!ctx) return;

    this.applyActiveBusVolumes(1.1);

    if (this.started) return;
    this.started = true;

    this.restartMusicLoop(true);
    this.scheduleNextAmbientWork();
  }

  private getMoodIntervalMs(): number {
    if (this.mood === 'zen') return 4600;
    if (this.mood === 'groove') return 2350;
    return 3150; // lounge ~76 BPM (1 bar = 3.15s)
  }

  private restartMusicLoop(playImmediately: boolean): void {
    if (typeof window === 'undefined') return;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }

    if (playImmediately) {
      this.scheduleNextBar();
    }

    const intervalMs = this.getMoodIntervalMs();
    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.musicEnabled) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      this.scheduleNextBar();
    }, intervalMs);
  }

  private scheduleNextBar(): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus || this.muted || !this.musicEnabled || ctx.state !== 'running') return;

    if (this.mood === 'zen') {
      this.scheduleZenBar(ctx, bus);
    } else if (this.mood === 'groove') {
      this.scheduleGrooveBar(ctx, bus);
    } else {
      this.scheduleLoungeBar(ctx, bus);
    }
  }

  /** MOOD 1: Studio Lo-Fi (Serotonin & Flow · ~76 BPM) */
  private scheduleLoungeBar(ctx: AudioContext, bus: GainNode): void {
    const chord = LOUNGE_CHORDS[this.chordIndex % LOUNGE_CHORDS.length];
    const barIdx = this.chordIndex;
    this.chordIndex = (this.chordIndex + 1) % LOUNGE_CHORDS.length;
    const now = ctx.currentTime + 0.04;
    const beat = 3.15 / 4; // 0.7875s per beat

    // 1. Silky warm sub-bass root with gentle bloom
    const bassOsc = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bassOsc.type = 'sine';
    bassOsc.frequency.setValueAtTime(chord[0] * 0.5, now);
    bassGain.gain.setValueAtTime(0.0001, now);
    bassGain.gain.linearRampToValueAtTime(0.088, now + 0.22);
    bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.15);
    bassOsc.connect(bassGain);
    bassGain.connect(bus);
    bassOsc.start(now);
    bassOsc.stop(now + 3.22);

    // 2. Warm staggered electric felt-Rhodes chord voicing
    chord.forEach((freq, idx) => {
      const start = now + idx * 0.052;
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const noteGain = ctx.createGain();
      const harmGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.detune.setValueAtTime((idx - 1.5) * 4.0, start);

      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(freq * 2, start);
      harmGain.gain.setValueAtTime(0.009, start);
      harmGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.58);

      noteGain.gain.setValueAtTime(0.0001, start);
      noteGain.gain.linearRampToValueAtTime(0.044, start + 0.07);
      noteGain.gain.exponentialRampToValueAtTime(0.014, start + 1.45);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, start + 3.05);

      osc.connect(noteGain);
      harmonic.connect(harmGain);
      harmGain.connect(noteGain);
      noteGain.connect(bus);

      osc.start(start);
      harmonic.start(start);
      osc.stop(start + 3.12);
      harmonic.stop(start + 0.65);
    });

    // 3. Soft cozy lo-fi brush pulse (whisper-quiet kick on 1 & 3, brushed shaker on off-beats)
    this.scheduleSoftKick(ctx, bus, now, 0.055);
    this.scheduleSoftKick(ctx, bus, now + beat * 2.5, 0.038);
    for (let b = 0; b < 4; b++) {
      this.scheduleBrushHat(ctx, bus, now + b * beat + beat * 0.5, b % 2 === 1 ? 0.016 : 0.011);
    }

    // 4. Delicate pentatonic kalimba sparkle motif on alternating beats
    const motifOffsets = barIdx % 2 === 0 ? [1.5, 2.75] : [1.0, 2.25, 3.25];
    motifOffsets.forEach((off, mIdx) => {
      const bellFreq =
        PENTATONIC_BELLS[(barIdx * 3 + mIdx * 2 + Math.floor(Math.random() * 2)) % 6];
      const start = now + off * beat;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(bellFreq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.022, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.15);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(start);
      osc.stop(start + 1.22);
    });
  }

  /** MOOD 2: Solar Zen Ambient (Alpha-Wave Calm · ~60 BPM) */
  private scheduleZenBar(ctx: AudioContext, bus: GainNode): void {
    const chord = ZEN_CHORDS[this.chordIndex % ZEN_CHORDS.length];
    const barIdx = this.chordIndex;
    this.chordIndex = (this.chordIndex + 1) % ZEN_CHORDS.length;
    const now = ctx.currentTime + 0.05;

    // 1. Breathing twin-detuned warm pad swell (4.8s gentle overlap)
    chord.forEach((freq, idx) => {
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.14;

      oscA.type = 'sine';
      oscB.type = 'triangle';
      oscA.frequency.setValueAtTime(freq, start);
      oscB.frequency.setValueAtTime(freq, start);
      oscA.detune.setValueAtTime(-5.5, start);
      oscB.detune.setValueAtTime(5.5, start);

      const peak = idx === 0 ? 0.052 : 0.024;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peak, start + 1.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 4.9);

      const mixB = ctx.createGain();
      mixB.gain.value = 0.25;

      oscA.connect(gain);
      oscB.connect(mixB);
      mixB.connect(gain);
      gain.connect(bus);

      oscA.start(start);
      oscB.start(start);
      oscA.stop(start + 5.0);
      oscB.stop(start + 5.0);
    });

    // 2. Crystalline pentatonic harp / celesta water-droplet arpeggio
    const dropletTimes = [0.6, 1.55, 2.75, 3.65];
    dropletTimes.forEach((tOff, i) => {
      const freq = PENTATONIC_BELLS[(barIdx * 2 + i * 2) % PENTATONIC_BELLS.length];
      const start = now + tOff;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.021, start + 0.022);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.65);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(start);
      osc.stop(start + 1.72);
    });
  }

  /** MOOD 3: Upbeat Tycoon Groove (Dopamine Momentum · ~102 BPM) */
  private scheduleGrooveBar(ctx: AudioContext, bus: GainNode): void {
    const chord = GROOVE_CHORDS[this.chordIndex % GROOVE_CHORDS.length];
    const barIdx = this.chordIndex;
    this.chordIndex = (this.chordIndex + 1) % GROOVE_CHORDS.length;
    const now = ctx.currentTime + 0.04;
    const beat = 2.35 / 4; // ~0.5875s per beat (~102 BPM)

    // 1. Bouncy warm marimba bassline (root - fifth - octave bounce)
    const bassNotes = [
      { t: 0, freq: chord[0] * 0.5 },
      { t: beat * 1.5, freq: chord[0] * 0.75 },
      { t: beat * 2.0, freq: chord[0] * 0.5 },
      { t: beat * 3.0, freq: chord[1] * 0.5 },
    ];
    bassNotes.forEach(({ t, freq }) => {
      const start = now + t;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.072, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(start);
      osc.stop(start + 0.38);
    });

    // 2. Cheerful syncopated electric-piano chord stabs (beats 1 & 2.5)
    [0, beat * 2.5].forEach((offset, stabIdx) => {
      chord.forEach((freq, idx) => {
        const start = now + offset + idx * 0.018;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * 1.0, start);
        const peak = stabIdx === 0 ? 0.036 : 0.028;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(peak, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.72);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(start);
        osc.stop(start + 0.76);
      });
    });

    // 3. Light joyful marimba melody plucks
    const pluckSteps = [0.5, 1.5, 2.0, 3.25];
    pluckSteps.forEach((st, idx) => {
      const freq = PENTATONIC_BELLS[(barIdx * 2 + idx + (barIdx % 3)) % 6];
      const start = now + st * beat;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.028, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.26);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(start);
      osc.stop(start + 0.3);
    });

    // 4. Crisp upbeat soft kick + subtle rhythmic shaker
    this.scheduleSoftKick(ctx, bus, now, 0.068);
    this.scheduleSoftKick(ctx, bus, now + beat * 2, 0.062);
    for (let s = 0; s < 8; s++) {
      this.scheduleBrushHat(ctx, bus, now + s * (beat * 0.5), s % 2 === 1 ? 0.022 : 0.01);
    }
  }

  private scheduleSoftKick(ctx: AudioContext, bus: GainNode, start: number, peak: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, start);
    osc.frequency.exponentialRampToValueAtTime(44, start + 0.09);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(start);
    osc.stop(start + 0.18);
  }

  private scheduleBrushHat(ctx: AudioContext, bus: GainNode, start: number, peak: number): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(4200, start);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.055);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(bus);
    src.start(start, Math.random() * 0.9, 0.065);
  }

  private scheduleNextAmbientWork(): void {
    if (typeof window === 'undefined') return;
    if (this.ambientTimer !== null) {
      window.clearTimeout(this.ambientTimer);
    }

    const workerFactor = Math.max(0.65, 1.15 - this.activeWorkerCount * 0.07);
    const delayMs = (4600 + Math.random() * 4400) * workerFactor;

    this.ambientTimer = window.setTimeout(() => {
      if (
        !this.muted &&
        this.ambientEnabled &&
        this.activeWorkerCount > 0 &&
        this.ctx &&
        this.ctx.state === 'running' &&
        (typeof document === 'undefined' || document.visibilityState === 'visible')
      ) {
        const roll = Math.random();
        if (roll < 0.45) {
          this.playRobotTypingBurst();
        } else if (roll < 0.78) {
          this.playRobotFriendlyChirp();
        } else if (roll < 0.92) {
          this.playRobotEspressoSteam();
        } else {
          this.playRobotTaskChime();
        }
      }
      this.scheduleNextAmbientWork();
    }, delayMs);
  }

  /** Cozy ASMR-like gentle mechanical keyboard burst from working RX bots */
  public playRobotTypingBurst(): void {
    const ctx = this.ctx;
    const bus = this.ambientBus;
    if (!ctx || !bus || !this.noiseBuffer || this.muted || !this.ambientEnabled || ctx.state !== 'running')
      return;

    const taps = 4 + Math.floor(Math.random() * 5);
    let offset = 0.02;
    for (let i = 0; i < taps; i++) {
      const start = ctx.currentTime + offset;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1450 + Math.random() * 750, start);
      filter.Q.value = 2.6;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.032 + Math.random() * 0.015, start + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.032);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(bus);

      src.start(start, Math.random() * 0.8, 0.045);
      offset += 0.075 + Math.random() * 0.085;
    }
  }

  /** Warm, quiet, friendly robotic bleep-chirp as bots communicate & work */
  public playRobotFriendlyChirp(): void {
    const ctx = this.ctx;
    const bus = this.ambientBus;
    if (!ctx || !bus || this.muted || !this.ambientEnabled || ctx.state !== 'running') return;

    const patterns = [
      [620, 840],
      [740, 660, 920],
      [520, 700, 780],
      [880, 1046],
    ];
    const pat = patterns[Math.floor(Math.random() * patterns.length)];
    const baseNow = ctx.currentTime + 0.02;

    pat.forEach((freq, idx) => {
      const start = baseNow + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * (1.03 + Math.random() * 0.04), start + 0.07);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.019, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.085);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(start);
      osc.stop(start + 0.095);
    });
  }

  /** Soft coffee bar espresso steam whoosh when a robot visits the Coffee Lounge */
  public playRobotEspressoSteam(): void {
    const ctx = this.ctx;
    const bus = this.ambientBus;
    if (!ctx || !bus || !this.noiseBuffer || this.muted || !this.ambientEnabled || ctx.state !== 'running')
      return;

    const now = ctx.currentTime + 0.02;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1900, now);
    filter.frequency.exponentialRampToValueAtTime(2600, now + 0.55);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.022, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);

    src.start(now, 0.1, 0.78);
  }

  /** Gentle crystalline ping when a background robot finishes a micro-task */
  private playRobotTaskChime(): void {
    const ctx = this.ctx;
    const bus = this.ambientBus;
    if (!ctx || !bus || this.muted || !this.ambientEnabled || ctx.state !== 'running') return;

    const now = ctx.currentTime + 0.02;
    [783.99, 1046.5].forEach((freq, idx) => {
      const start = now + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.016, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  private nextComboRatio(): number {
    const now = performance.now();
    if (now - this.lastComboAt < 1650) {
      this.comboStep = Math.min(COMBO_RATIOS.length - 1, this.comboStep + 1);
    } else {
      this.comboStep = 0;
    }
    this.lastComboAt = now;
    return COMBO_RATIOS[this.comboStep];
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
    delay = 0
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    if (!this.started) {
      this.startSoundscape();
    }
    const targetBus = this.sfxBus ?? this.masterComp ?? ctx.destination;
    const now = ctx.currentTime + delay;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(targetBus);

    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  /** Warm tactile wooden marimba-bubble pop on UI/robot click with subtle combo lift */
  public playTap(): void {
    const ratio = Math.min(1.42, 1 + this.comboStep * 0.045);
    this.playTone(460 * ratio, 680 * ratio, 0.068, 'triangle', 0.068, 0);
    this.playTone(920 * ratio, 1080 * ratio, 0.045, 'sine', 0.025, 0.01);
  }

  /** Dopamine-escalating metallic brass-bell coin shimmer (climbs pentatonic scale on streaks!) */
  public playCoin(): void {
    const ratio = this.nextComboRatio();
    const base = 659.25 * Math.min(1.68, ratio); // E5 upward
    this.playTone(base, base * 1.01, 0.11, 'sine', 0.075, 0);
    this.playTone(base * 1.5, base * 1.52, 0.18, 'sine', 0.07, 0.055);
    this.playTone(base * 3.0, base * 3.0, 0.12, 'triangle', 0.022, 0.065);
  }

  /** Rich architectural progress bloom: soft warm bass thump + velvety Major-9th harp ascent */
  public playUpgrade(): void {
    this.playTone(130.81, 110, 0.16, 'sine', 0.085, 0);
    const notes = [392.0, 493.88, 587.33, 739.99, 880.0];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.005, 0.22, idx < 2 ? 'triangle' : 'sine', 0.058, idx * 0.045);
    });
  }

  /** Triumphant golden chord fanfare + sparkling celesta cascade on unlocking new robots/wings */
  public playUnlock(): void {
    this.playTone(130.81, 130.81, 0.32, 'sine', 0.09, 0);
    const chord = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66];
    chord.forEach((n, idx) => {
      this.playTone(n, n * 1.01, 0.34, idx < 3 ? 'triangle' : 'sine', 0.062, idx * 0.055);
    });
  }

  /** Euphoric 1.5× Turbo Overdrive lift: warm futuristic sweep + radiant major shimmer */
  public playOverdrive(): void {
    this.playTone(261.63, 783.99, 0.24, 'triangle', 0.055, 0);
    this.playTone(523.25, 1046.5, 0.28, 'sine', 0.065, 0.06);
    this.playTone(659.25, 1318.51, 0.32, 'sine', 0.052, 0.11);
    this.playTone(783.99, 1567.98, 0.36, 'sine', 0.042, 0.16);
  }

  /** Sparkling pentatonic treasure-chest waterfall for Golden Voxel Crates & rewards */
  public playCrate(): void {
    this.playTone(174.61, 130.81, 0.2, 'sine', 0.08, 0);
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.015, 0.22, 'sine', 0.062, idx * 0.048);
    });
  }

  /** Heavy crystalline RX Coin minting resonance (1,000 mRX -> 1 scarce RX!) */
  public playExchange(): void {
    this.playTone(196.0, 261.63, 0.22, 'triangle', 0.075, 0);
    this.playTone(523.25, 523.25, 0.26, 'sine', 0.068, 0.06);
    this.playTone(783.99, 783.99, 0.32, 'sine', 0.072, 0.12);
    this.playTone(1046.5, 1567.98, 0.38, 'sine', 0.068, 0.18);
  }

  /** Cheerful B2B delivery van dispatch & ramp loading chime */
  public playDelivery(): void {
    this.playTone(587.33, 587.33, 0.12, 'triangle', 0.065, 0);
    this.playTone(783.99, 783.99, 0.14, 'sine', 0.07, 0.075);
    this.playTone(1174.66, 1174.66, 0.22, 'sine', 0.062, 0.15);
  }

  /** Satisfying architectural construction start clack + rising lock */
  public playBuildStart(): void {
    this.playTone(220, 165, 0.08, 'triangle', 0.075, 0);
    this.playTone(440, 587.33, 0.14, 'triangle', 0.065, 0.06);
  }

  /** Soft rounded muted wooden knock (never harsh or punishing) */
  public playReject(): void {
    this.playTone(240, 155, 0.11, 'sine', 0.052, 0);
  }

  /** Silky radar ping echoing softly through the stereo studio delay */
  public playRadar(): void {
    this.playTone(740, 920, 0.13, 'sine', 0.05, 0);
    this.playTone(1108.73, 1108.73, 0.18, 'sine', 0.032, 0.08);
  }

  /** Interactive preview burst so the player immediately feels the feel-good reward chimes */
  public playFeelGoodPreview(): void {
    this.playCrate();
  }
}

export const soundEngine = new SoundEngine();
