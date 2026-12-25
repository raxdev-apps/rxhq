/* Zvok za skupno okno RX Portal: samo dva kratka tona, brez posnetkov, da okno ostane majhno. */
let ctx: AudioContext | null = null;
const ton = (f: number, t: number, g: number, z = 0) => {
  try {
    if (localStorage.getItem('bothq_audio_muted') === 'true') return;
    ctx ??= new AudioContext(); void ctx.resume();
    const o = ctx.createOscillator(), v = ctx.createGain(), n = ctx.currentTime + z;
    o.type = 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(0.0001, n); v.gain.linearRampToValueAtTime(g, n + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, n + t);
    o.connect(v); v.connect(ctx.destination); o.start(n); o.stop(n + t + 0.02);
  } catch { /* brez zvoka */ }
};
export const soundEngine = { playTap: () => ton(620, 0.06, 0.05), playCrate: () => [523, 659, 784, 1047].forEach((f, i) => ton(f, 0.22, 0.05, i * 0.06)), playCoin: () => ton(1047, 0.14, 0.05), playUnlock: () => [392, 523, 659, 784].forEach((f, i) => ton(f, 0.3, 0.05, i * 0.06)) };
