const MUTE_KEY = 'bothq_audio_muted';
const MUSIC_KEY = 'bothq_music_enabled';

// Cozy warm jazzy/lo-fi Rhodes chord progression (Hz) — calm, relaxing studio atmosphere
const COZY_CHORDS: number[][] = [
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [164.81, 196.0, 246.94, 293.66], // Em7
  [146.83, 174.61, 220.0, 329.63], // Dm9
  [130.81, 196.0, 246.94, 293.66], // Cmaj9
  [110.0, 196.0, 246.94, 261.63],  // Am9
  [174.61, 220.0, 261.63, 392.0],  // Fmaj9
  [196.0, 246.94, 293.66, 329.63], // G6
  [130.81, 164.81, 196.0, 246.94], // Cmaj7
];

// Soft upper pentatonic bell notes (C5, D5, E5, G5, A5, B5)
const PENTATONIC_BELLS = [523.25, 587.33, 659.25, 783.99, 880.0, 987.77];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicBus: GainNode | null = null;
  private ambientBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted: boolean;
  private musicEnabled: boolean;
  private started = false;
  private autoStartBound = false;

  private musicTimer: number | null = null;
  private ambientTimer: number | null = null;
  private chordIndex = 0;
  private activeWorkerCount = 2;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === 'true';
      const savedMusic = localStorage.getItem(MUSIC_KEY);
      this.musicEnabled = savedMusic === null ? true : savedMusic === 'true';
    } catch {
      this.muted = false;
      this.musicEnabled = true;
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.visibilityState === 'hidden') {
          this.rampBusVolumes(0, 0, 0.25);
        } else if (!this.muted) {
          this.rampBusVolumes(this.musicEnabled ? 0.55 : 0, 0.72, 0.8);
        }
      });
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public setActiveWorkerCount(count: number): void {
    this.activeWorkerCount = Math.max(0, count);
  }

  public setMuted(next: boolean): void {
    this.muted = next;
    try {
      localStorage.setItem(MUTE_KEY, String(next));
    } catch {
      // ignore storage errors
    }

    if (this.muted) {
      this.rampBusVolumes(0, 0, 0.2);
    } else {
      this.startSoundscape();
      this.rampBusVolumes(this.musicEnabled ? 0.55 : 0, 0.72, 0.5);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.playTap();
    }
    return this.muted;
  }

  public toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    try {
      localStorage.setItem(MUSIC_KEY, String(this.musicEnabled));
    } catch {
      // ignore storage errors
    }

    if (this.musicEnabled) {
      if (this.muted) {
        this.setMuted(false);
      } else {
        this.startSoundscape();
        this.rampBusVolumes(0.55, 0.72, 0.8);
      }
      this.playTap();
    } else {
      this.rampBusVolumes(0, this.muted ? 0 : 0.72, 0.4);
    }
    return this.musicEnabled;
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
    // Music bus with warm studio low-pass filter so chords always sound silky & relaxing
    const musicFilter = ctx.createBiquadFilter();
    musicFilter.type = 'lowpass';
    musicFilter.frequency.value = 1150;
    musicFilter.Q.value = 0.6;

    const musicGain = ctx.createGain();
    musicGain.gain.value = 0.0001;
    musicGain.connect(musicFilter);
    musicFilter.connect(ctx.destination);
    this.musicBus = musicGain;

    // Ambient workshop bus (soft robot typing, friendly chirps, espresso steam)
    const ambientGain = ctx.createGain();
    ambientGain.gain.value = 0.0001;
    ambientGain.connect(ctx.destination);
    this.ambientBus = ambientGain;

    // Shared 1.5s pink-ish soft noise buffer for keyboard clicks & espresso steam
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

  private rampBusVolumes(musicVol: number, ambientVol: number, fadeSec: number): void {
    if (!this.ctx || !this.musicBus || !this.ambientBus) return;
    const now = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setTargetAtTime(Math.max(0.0001, musicVol), now, Math.max(0.05, fadeSec * 0.35));

    this.ambientBus.gain.cancelScheduledValues(now);
    this.ambientBus.gain.setTargetAtTime(Math.max(0.0001, ambientVol), now, Math.max(0.05, fadeSec * 0.35));
  }

  public startSoundscape(): void {
    if (this.muted || typeof window === 'undefined') return;
    const ctx = this.getContext();
    if (!ctx) return;

    this.rampBusVolumes(this.musicEnabled ? 0.55 : 0, 0.72, 1.4);

    if (this.started) return;
    this.started = true;

    // Schedule first relaxing Rhodes chord immediately, then every 3.55s
    this.scheduleNextChord();
    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.musicEnabled) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      this.scheduleNextChord();
    }, 3550);

    // Schedule occasional cozy robot working sounds (typing, gentle chirps, steam)
    this.scheduleNextAmbientWork();
  }

  private scheduleNextChord(): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus || this.muted || !this.musicEnabled || ctx.state !== 'running') return;

    const chord = COZY_CHORDS[this.chordIndex % COZY_CHORDS.length];
    this.chordIndex = (this.chordIndex + 1) % COZY_CHORDS.length;
    const now = ctx.currentTime + 0.04;

    // 1. Soft warm sub-bass root note
    const bassOsc = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bassOsc.type = 'sine';
    bassOsc.frequency.setValueAtTime(chord[0] * 0.5, now);
    bassGain.gain.setValueAtTime(0.0001, now);
    bassGain.gain.linearRampToValueAtTime(0.075, now + 0.32);
    bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.6);
    bassOsc.connect(bassGain);
    bassGain.connect(bus);
    bassOsc.start(now);
    bassOsc.stop(now + 3.68);

    // 2. Warm staggered electric felt-Rhodes chord voicing
    chord.forEach((freq, idx) => {
      const start = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const noteGain = ctx.createGain();
      const harmGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      // Slight gentle warm detune for lush acoustic studio feel
      osc.detune.setValueAtTime((idx - 1.5) * 3.5, start);

      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(freq * 2, start);
      harmGain.gain.setValueAtTime(0.008, start);
      harmGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.65);

      noteGain.gain.setValueAtTime(0.0001, start);
      noteGain.gain.linearRampToValueAtTime(0.042, start + 0.09);
      noteGain.gain.exponentialRampToValueAtTime(0.012, start + 1.65);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, start + 3.45);

      osc.connect(noteGain);
      harmonic.connect(harmGain);
      harmGain.connect(noteGain);
      noteGain.connect(bus);

      osc.start(start);
      harmonic.start(start);
      osc.stop(start + 3.52);
      harmonic.stop(start + 0.72);
    });

    // 3. Occasional delicate upper kalimba/bell sparkle on the off-beat
    if (this.chordIndex % 2 === 1) {
      const bellFreq = PENTATONIC_BELLS[(this.chordIndex * 3 + Math.floor(Math.random() * 2)) % PENTATONIC_BELLS.length];
      const bellStart = now + 1.65;
      const bellOsc = ctx.createOscillator();
      const bellGain = ctx.createGain();
      bellOsc.type = 'sine';
      bellOsc.frequency.setValueAtTime(bellFreq, bellStart);
      bellGain.gain.setValueAtTime(0.0001, bellStart);
      bellGain.gain.linearRampToValueAtTime(0.022, bellStart + 0.025);
      bellGain.gain.exponentialRampToValueAtTime(0.0001, bellStart + 1.45);
      bellOsc.connect(bellGain);
      bellGain.connect(bus);
      bellOsc.start(bellStart);
      bellOsc.stop(bellStart + 1.52);
    }
  }

  private scheduleNextAmbientWork(): void {
    if (typeof window === 'undefined') return;
    if (this.ambientTimer !== null) {
      window.clearTimeout(this.ambientTimer);
    }

    // Calm organic cadence: every 4.2 to 8.4 seconds depending on active workers
    const workerFactor = Math.max(0.65, 1.15 - this.activeWorkerCount * 0.07);
    const delayMs = (4200 + Math.random() * 4200) * workerFactor;

    this.ambientTimer = window.setTimeout(() => {
      if (
        !this.muted &&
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

  /** Cozy ASMR-like gentle mechanical keyboard burst from working RX Astro bots */
  public playRobotTypingBurst(): void {
    const ctx = this.ctx;
    const bus = this.ambientBus;
    if (!ctx || !bus || !this.noiseBuffer || this.muted || ctx.state !== 'running') return;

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
    if (!ctx || !bus || this.muted || ctx.state !== 'running') return;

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
    if (!ctx || !bus || !this.noiseBuffer || this.muted || ctx.state !== 'running') return;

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
    if (!ctx || !bus || this.muted || ctx.state !== 'running') return;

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
    const now = ctx.currentTime + delay;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Soft tactile micro-voxel pop on robot click */
  public playTap(): void {
    this.playTone(520, 740, 0.07, 'triangle', 0.065);
  }

  /** Crisp coin chime on vault claim or approval */
  public playCoin(): void {
    this.playTone(880, 1174.66, 0.09, 'sine', 0.07, 0);
    this.playTone(1174.66, 1567.98, 0.14, 'sine', 0.065, 0.065);
  }

  /** Warm ascending triad on workstation upgrade */
  public playUpgrade(): void {
    this.playTone(440, 440, 0.12, 'triangle', 0.06, 0);
    this.playTone(554.37, 554.37, 0.14, 'triangle', 0.06, 0.06);
    this.playTone(659.25, 659.25, 0.2, 'sine', 0.075, 0.12);
  }

  /** Rich celebratory chord on unlocking a new robot */
  public playUnlock(): void {
    this.playTone(392, 392, 0.14, 'triangle', 0.065, 0);
    this.playTone(493.88, 493.88, 0.16, 'triangle', 0.065, 0.07);
    this.playTone(587.33, 587.33, 0.18, 'sine', 0.07, 0.14);
    this.playTone(783.99, 880, 0.28, 'sine', 0.08, 0.21);
  }

  /** Energetic coffee overdrive sweep */
  public playOverdrive(): void {
    this.playTone(320, 960, 0.22, 'sawtooth', 0.035, 0);
    this.playTone(640, 1280, 0.26, 'triangle', 0.06, 0.09);
  }

  /** Sparkling arpeggio when opening a Golden Voxel Crate */
  public playCrate(): void {
    const notes = [659.25, 880, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.02, 0.15, 'sine', 0.065, idx * 0.055);
    });
  }

  /** Soft low thud when rejecting a proposal */
  public playReject(): void {
    this.playTone(260, 165, 0.12, 'sine', 0.05);
  }

  /** Gentle radar ping for Scout scan */
  public playRadar(): void {
    this.playTone(740, 920, 0.11, 'sine', 0.045);
  }
}

export const soundEngine = new SoundEngine();
