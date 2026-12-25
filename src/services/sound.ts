// Glasba in zvoki RXHQ: posneti pravi inštrumenti (klavir, kontrabas, harfa, godala, flavta, marimba, zvončki, les).
// Vzorci: VSCO 2 Community Edition (Versilian Studios), javna last CC0 1.0. Skladbe in učinki: RAXDEV.
import toplaUrl from '../assets/zvok/topla.mp3?url';
import mirnaUrl from '../assets/zvok/mirna.mp3?url';
import zivahnaUrl from '../assets/zvok/zivahna.mp3?url';
import okoljeUrl from '../assets/zvok/okolje.mp3?url';
import ucinkiUrl from '../assets/zvok/ucinki.mp3?url';

export type MusicMoodId = 'lounge' | 'zen' | 'groove';
export interface MusicMoodMeta { id: MusicMoodId; nameSl: string; nameEn: string; descSl: string; descEn: string; tagSl: string; tagEn: string; bpm: number }
export const MUSIC_MOODS: MusicMoodMeta[] = [
  { id: 'lounge', nameSl: 'Topla', nameEn: 'Warm', descSl: 'Mehak klavir, kontrabas in nežen ritem.', descEn: 'Soft piano, double bass and a gentle rhythm.', tagSl: 'klavir', tagEn: 'piano', bpm: 84 },
  { id: 'zen', nameSl: 'Mirna', nameEn: 'Calm', descSl: 'Harfa, godala in flavta za počitek.', descEn: 'Harp, strings and flute for a slow moment.', tagSl: 'harfa', tagEn: 'harp', bpm: 66 },
  { id: 'groove', nameSl: 'Živahna', nameEn: 'Lively', descSl: 'Marimba, brenkanje godal in vesel korak.', descEn: 'Marimba, plucked strings and a happy step.', tagSl: 'marimba', tagEn: 'marimba', bpm: 108 },
];
// zanka = natančna glasbena dolžina v sekundah; datoteka ima 0,4 s presežka spredaj in zadaj, zato šiva ni
const SKLADBE: Record<MusicMoodId, [string, number]> = { lounge: [toplaUrl, 24 * 4 * 60 / 84], zen: [mirnaUrl, 18 * 4 * 60 / 66], groove: [zivahnaUrl, 32 * 4 * 60 / 108] };
const OKOLJE = 48;
const UCINKI = {tap: [0.06, 0.16], kovanec: [0.3, 0.9], nadgradi: [1.28, 1.3], odkleni: [2.66, 2.9], orah: [5.64, 1.7], orahZlati: [7.42, 3.0], ne: [10.5, 0.42], gradi: [11.0, 1.35], dostava: [12.43, 1.15], menjava: [13.66, 1.1], turbo: [14.84, 1.4], okno: [16.32, 0.3]} as const;
type Ucinek = keyof typeof UCINKI;

const K = { muted: 'bothq_audio_muted', music: 'bothq_music_enabled', mood: 'bothq_music_mood', amb: 'bothq_ambient_enabled', mv: 'bothq_music_volume', sv: 'bothq_sfx_volume' };
const beri = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const pisi = (k: string, v: unknown) => { try { localStorage.setItem(k, String(v)); } catch { /* zasebno okno */ } };
const c01 = (v: number) => Math.max(0, Math.min(1, v));
const glasnost = (k: string, privzeto: number) => { const s = beri(k), n = Number(s); return s !== null && Number.isFinite(n) ? c01(n) : privzeto; };
const LESTVICA = [1, 1.122, 1.26, 1.335, 1.498, 1.682, 1.888, 2]; // zaporedna nagrada zveni vsakič malo višje

async function podatki(url: string): Promise<ArrayBuffer> {
  if (!url.startsWith('data:')) return (await fetch(url)).arrayBuffer();
  const b = atob(url.slice(url.indexOf(',') + 1)), a = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
  return a.buffer;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private vodila: { glasba: GainNode; zvok: GainNode; okolje: GainNode; umik: GainNode; prostor: GainNode } | null = null;
  private sprite: AudioBuffer | null = null;
  private skladba: { id: MusicMoodId; src: AudioBufferSourceNode; g: GainNode } | null = null;
  private nalaga: MusicMoodId | null = null;
  private okoljeTece = false;
  private muted = beri(K.muted) === 'true';
  private musicEnabled = beri(K.music) !== 'false';
  private ambientEnabled = beri(K.amb) !== 'false';
  private mood: MusicMoodId = (['lounge', 'zen', 'groove'] as const).find((m) => m === beri(K.mood)) ?? 'lounge';
  private musicVolume = glasnost(K.mv, 0.62);
  private sfxVolume = glasnost(K.sv, 0.78);
  private vPisarnah = false;
  private vezano = false;
  private korak = 0;
  private zadnjaNagrada = 0;
  private zadnji: Partial<Record<Ucinek, number>> = {};
  private listeners = new Set<() => void>();

  constructor() {
    if (typeof document === 'undefined') return;
    // v ozadju popolna tišina in nič porabe baterije
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.visibilityState === 'hidden') void this.ctx.suspend(); else if (!this.muted) { void this.ctx.resume(); this.glasnosti(0.7); }
    });
  }
  public subscribe(fn: () => void): () => void { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }
  private emit(): void { this.listeners.forEach((fn) => fn()); }
  public isMuted(): boolean { return this.muted; }
  public isMusicEnabled(): boolean { return this.musicEnabled; }
  public isAmbientEnabled(): boolean { return this.ambientEnabled; }
  public getMood(): MusicMoodId { return this.mood; }
  public getMusicVolume(): number { return this.musicVolume; }
  public getSfxVolume(): number { return this.sfxVolume; }
  public setActiveWorkerCount(_: number): void { /* zvok ni več odvisen od števila robotkov */ }
  /** V pisarnah so ptice in veter tišji kot v vasi. */
  public setPisarne(da: boolean): void { this.vPisarnah = da; if (this.ctx && this.vodila) this.vodila.prostor.gain.setTargetAtTime(da ? 0.22 : 1, this.ctx.currentTime, 0.5); }

  public setMuted(next: boolean): void {
    this.muted = next; pisi(K.muted, next);
    if (next) { this.glasnosti(0.2); window.setTimeout(() => { if (this.muted) void this.ctx?.suspend(); }, 400); } else { this.startSoundscape(); }
    this.emit();
  }
  public toggleMute(): boolean { this.setMuted(!this.muted); this.playTap(); return this.muted; }
  public setMusicEnabled(next: boolean): void {
    this.musicEnabled = next; pisi(K.music, next);
    if (next) { if (this.muted) { this.muted = false; pisi(K.muted, false); } this.startSoundscape(); } else { this.glasnosti(0.35); this.ustavi(1.2); }
    this.emit();
  }
  public toggleMusic(): boolean { this.setMusicEnabled(!this.musicEnabled); return this.musicEnabled; }
  public setAmbientEnabled(next: boolean): void { this.ambientEnabled = next; pisi(K.amb, next); this.glasnosti(0.4); this.emit(); }
  public setMusicVolume(v: number): void { this.musicVolume = c01(v); pisi(K.mv, this.musicVolume); this.glasnosti(0.12); this.emit(); }
  public setSfxVolume(v: number): void { this.sfxVolume = c01(v); pisi(K.sv, this.sfxVolume); this.glasnosti(0.12); this.emit(); }
  public setMood(m: MusicMoodId): void { this.mood = m; pisi(K.mood, m); this.setMusicEnabled(true); }

  /** Brskalnik dovoli zvok šele po prvem dotiku. */
  public bindAutoStart(): void {
    if (this.vezano || typeof window === 'undefined') return;
    this.vezano = true;
    const d = () => { if (!this.muted) this.startSoundscape(); if (this.ctx?.state === 'running' || this.muted) V.forEach((v) => window.removeEventListener(v, d)); };
    const V = ['pointerup', 'touchend', 'click', 'keydown'];
    V.forEach((v) => window.addEventListener(v, d, { passive: true }));
  }
  private kontekst(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const A = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!A) return null;
      const x = this.ctx = new A(), stisk = x.createDynamicsCompressor();
      stisk.threshold.value = -9; stisk.knee.value = 12; stisk.ratio.value = 3; stisk.attack.value = 0.006; stisk.release.value = 0.18; stisk.connect(x.destination);
      const g = (v: number, kam: AudioNode) => { const n = x.createGain(); n.gain.value = v; n.connect(kam); return n; };
      const umik = g(1, stisk);
      const okolje = g(0.0001, stisk);
      this.vodila = { umik, glasba: g(0.0001, umik), zvok: g(0.0001, stisk), okolje, prostor: g(this.vPisarnah ? 0.22 : 1, okolje) };
      void podatki(ucinkiUrl).then((b) => x.decodeAudioData(b)).then((b) => { this.sprite = b; }).catch(() => { /* igra dela tudi brez zvoka */ });
    }
    if (this.ctx.state !== 'running' && document.visibilityState === 'visible') void this.ctx.resume();
    return this.ctx;
  }
  private glasnosti(cas: number): void {
    if (!this.ctx || !this.vodila) return;
    const t = this.ctx.currentTime, tau = Math.max(0.03, cas * 0.35), m = this.muted ? 0 : 1;
    const v: [GainNode, number][] = [[this.vodila.glasba, m * (this.musicEnabled ? 0.8 * this.musicVolume : 0)], [this.vodila.zvok, m * 0.95 * this.sfxVolume], [this.vodila.okolje, m * (this.ambientEnabled ? 0.34 * this.sfxVolume : 0)]];
    v.forEach(([g, c]) => { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(Math.max(0.0001, c), t, tau); });
  }
  public startSoundscape(): void {
    const x = this.kontekst();
    if (!x) return;
    this.glasnosti(1.1);
    if (this.musicEnabled) void this.predvajaj();
    if (!this.okoljeTece) {
      this.okoljeTece = true;
      void podatki(okoljeUrl).then((b) => x.decodeAudioData(b)).then((b) => { if (this.vodila) this.zanka(b, OKOLJE, this.vodila.prostor); }).catch(() => { this.okoljeTece = false; });
    }
  }
  private zanka(b: AudioBuffer, dolzina: number, kam: AudioNode): AudioBufferSourceNode {
    const s = this.ctx!.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 0.2; s.loopEnd = 0.2 + dolzina; s.connect(kam); s.start(0, 0.4); return s;
  }
  private ustavi(cas: number): void {
    const s = this.skladba, x = this.ctx; if (!s || !x) return;
    this.skladba = null; s.g.gain.setTargetAtTime(0.0001, x.currentTime, cas / 3); s.src.stop(x.currentTime + cas * 1.6);
  }
  private async predvajaj(): Promise<void> {
    const id = this.mood, x = this.ctx!;
    if (this.skladba?.id === id || this.nalaga === id) return;
    this.nalaga = id; this.ustavi(1.6);
    try {
      const b = await x.decodeAudioData(await podatki(SKLADBE[id][0]));
      if (this.mood !== id || !this.musicEnabled || !this.vodila) return; // med nalaganjem je igralec izbral drugo
      const g = x.createGain(); g.gain.setValueAtTime(0.0001, x.currentTime); g.gain.setTargetAtTime(1, x.currentTime, 0.7); g.connect(this.vodila.glasba);
      this.skladba = { id, g, src: this.zanka(b, SKLADBE[id][1], g) };
    } catch { /* brez glasbe */ } finally { if (this.nalaga === id) this.nalaga = null; }
  }

  private zaigraj(ime: Ucinek, moc = 1, hitrost = 1, zamik = 0): void {
    const x = this.kontekst();
    if (!x || !this.sprite || !this.vodila) return;
    const t = x.currentTime + zamik;
    if (!zamik && t - (this.zadnji[ime] ?? -1) < 0.045) return; // isti zvok dvakrat naenkrat samo hrešči
    this.zadnji[ime] = t;
    const s = x.createBufferSource(), g = x.createGain(), [od, dolg] = UCINKI[ime];
    s.buffer = this.sprite; s.playbackRate.value = hitrost; g.gain.value = moc; s.connect(g); g.connect(this.vodila.zvok); s.start(t, od, dolg);
  }
  /** Glasba se ob velikem trenutku za hip umakne. */
  private umik(cas: number): void { if (!this.ctx || !this.vodila) return; const g = this.vodila.umik.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0.38, t, 0.06); g.setTargetAtTime(1, t + cas, 0.5); }
  private visje(): number { const n = performance.now(); this.korak = n - this.zadnjaNagrada < 1650 ? Math.min(LESTVICA.length - 1, this.korak + 1) : 0; this.zadnjaNagrada = n; return LESTVICA[this.korak]; }

  public playTap(): void { this.zaigraj('tap', 0.8 + Math.random() * 0.2, 0.96 + Math.random() * 0.08); }
  public playOkno(): void { this.zaigraj('okno'); }
  public playCoin(): void { this.zaigraj('kovanec', 0.9, this.visje()); }
  public playUpgrade(): void { this.zaigraj('nadgradi', 1, [1, 1.122, 1.26][Math.min(2, Math.floor(this.visje() * 1.4 - 1.4))]); }
  public playUnlock(): void { this.umik(1.6); this.zaigraj('odkleni'); }
  public playOverdrive(): void { this.umik(0.8); this.zaigraj('turbo'); }
  public playCrate(): void { this.umik(0.9); this.zaigraj('orah'); }
  /** Orah prileti in se začne tresti: vse hitrejše trkanje lupine. */
  public playOrahPrilet(): void { this.zaigraj('okno', 1.2, 0.8); [0.5, 0.62, 0.72, 0.8, 0.87, 0.93].forEach((t, i) => this.zaigraj('tap', 0.7 + i * 0.09, 0.62 + i * 0.05, t)); }
  public playOrah(zlati: boolean): void { this.umik(zlati ? 2 : 1); this.zaigraj(zlati ? 'orahZlati' : 'orah'); }
  /** Kovanec pade v števec; vsak naslednji je malo višji. */
  public playKovanec(n: number): void { this.zaigraj('kovanec', 0.3, LESTVICA[Math.min(LESTVICA.length - 1, n)]); }
  public playExchange(): void { this.zaigraj('menjava'); }
  public playDelivery(): void { this.zaigraj('dostava'); }
  public playBuildStart(): void { this.zaigraj('gradi'); }
  public playReject(): void { this.zaigraj('ne', 0.85); }
  public playRadar(): void { this.zaigraj('kovanec', 0.55, 0.75); }
  public playRobotEspressoSteam(): void { this.zaigraj('okno', 0.7, 0.7); }
  public playFeelGoodPreview(): void { this.playCrate(); }
}

export const soundEngine = new SoundEngine();
