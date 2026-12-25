/* Kovanec ali diamant na veliko: vrti se sam, s prstom ga obrneš. Slike so v assets/rx-cloud/znaki/ (enake za vse igre). */
import React, { useEffect, useRef } from 'react';
import { ZNAKI } from '../vas/znaki';

export type ZnakIme = 'mrx' | 'rx' | 'dia';
const B = 'https://raxdev-apps.github.io/assets/rx-cloud/znaki/';
/** List: 6 stolpcev po 512 točk. Kovanec ima obe strani enaki, zato 24 sličic pokaže pol obrata; diamant se ponovi na osmino. */
const LIST: Record<ZnakIme, [string, number, number]> = { mrx: ['mrx', 24, 9], rx: ['rx', 24, 9], dia: ['diamant', 12, 6] };
const OPIS: Record<ZnakIme, [string, string, string, string]> = {
  mrx: ['mRX', 'mRX', 'Zaslužiš ga z igranjem. 1.000 mRX je 1 RX.', 'You earn it by playing. 1,000 mRX is 1 RX.'],
  rx: ['RX', 'RX', 'Velja v vseh igrah RAXDEV. 100 RX je 1 diamant.', 'Works in every RAXDEV game. 100 RX is 1 diamond.'],
  dia: ['Diamant', 'Diamond', 'Najvrednejši v RAXDEV. Velja v vseh igrah.', 'The most valuable in RAXDEV. Works in every game.'],
};

export const ZnakVelik: React.FC<{ k: ZnakIme; sl: boolean; zapri: () => void }> = ({ k, sl, zapri }) => {
  const ref = useRef<HTMLCanvasElement>(null), gumb = useRef<HTMLButtonElement>(null), konec = useRef(zapri);
  konec.current = zapri;
  useEffect(() => {
    gumb.current?.focus({ preventScroll: true });
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); konec.current(); } };
    window.addEventListener('keydown', esc, true);
    const c = ref.current, x = c?.getContext('2d');
    if (!c || !x) return () => window.removeEventListener('keydown', esc, true);
    const [ime, n, hitrost] = LIST[k], mirno = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let list: HTMLImageElement | null = null, f = 0, v = mirno ? 0 : hitrost, drzi = false, px = 0, z = -1, p = 0, r = 0, ziv = true;
    const mala = new Image(); mala.onload = () => { if (ziv && !list) x.drawImage(mala, 0, 0, 512, 512); }; mala.src = ZNAKI[k];
    const vir = new Image(); vir.decoding = 'async'; vir.onload = () => { list = vir; }; vir.src = `${B}${ime}-vrt.webp?v=1`;
    c.onpointerdown = (e) => { drzi = true; px = e.clientX; v = 0; c.setPointerCapture(e.pointerId); };
    c.onpointermove = (e) => { if (!drzi) return; const d = ((e.clientX - px) / c.clientWidth) * n; px = e.clientX; f += d; v = Math.max(-60, Math.min(60, d * 40)); };
    c.onpointerup = c.onpointercancel = () => { drzi = false; };
    const zanka = (t: number) => {
      const dt = Math.min(0.1, (t - p) / 1000); p = t;
      if (!drzi) { const cilj = mirno ? 0 : (v < 0 ? -hitrost : hitrost); v += (cilj - v) * Math.min(1, dt * 1.6); f += v * dt; }
      const q = ((Math.round(f) % n) + n) % n;
      if (list && q !== z) { z = q; x.clearRect(0, 0, 512, 512); x.drawImage(list, (q % 6) * 512, Math.floor(q / 6) * 512, 512, 512, 0, 0, 512, 512); }
      r = requestAnimationFrame(zanka);
    };
    r = requestAnimationFrame(zanka);
    return () => { ziv = false; cancelAnimationFrame(r); window.removeEventListener('keydown', esc, true); };
  }, [k]);
  const o = OPIS[k];
  return (
    <div role="dialog" aria-modal="true" aria-label={o[sl ? 0 : 1]} data-znak-velik={k} onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) zapri(); }}
      style={{ position: 'fixed', inset: 0, zIndex: 95, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, padding: 20, textAlign: 'center', color: '#fff', background: 'radial-gradient(circle at 50% 42%, #35322c 0, #12110f 62%)' }}>
      <canvas ref={ref} width={512} height={512} aria-hidden="true" style={{ width: 'min(84vw, 56vh, 460px)', aspectRatio: '1', cursor: 'grab', touchAction: 'none' }} />
      <b style={{ fontSize: 28, lineHeight: 1.1 }}>{o[sl ? 0 : 1]}</b>
      <p style={{ margin: 0, fontSize: 15, lineHeight: 1.45, maxWidth: 320 }}>{o[sl ? 2 : 3]}</p>
      <p style={{ margin: 0, fontSize: 13, color: '#d6d1c6' }}>{sl ? 'Obrni s prstom.' : 'Turn it with your finger.'}</p>
      <button ref={gumb} type="button" onClick={zapri} style={{ minHeight: 48, padding: '0 28px', borderRadius: 14, border: 0, background: '#ffc93c', color: '#241a08', fontWeight: 800, fontSize: 16, cursor: 'pointer' }}>{sl ? 'Zapri' : 'Close'}</button>
    </div>
  );
};
