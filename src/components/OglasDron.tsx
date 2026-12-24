/* Reklama VIP drona. Zaenkrat simulirana: pokaže eno od naših iger. Pravo reklamo pozneje vstavimo na mesto slike, pravila ostanejo:
   po 15 s lahko preskočiš in vzameš manjšo nagrado, po 30 s dobiš vse. Čas teče samo, ko je stran vidna. */
import React, { useEffect, useRef, useState } from 'react';
import type { Lang } from '../types/bothq';
import './oglas.css';

export const OGLAS_MALA_S = 15, OGLAS_VELIKA_S = 30;
/** Nagrada: minute proizvodnje vseh budnih postaj in energija. */
export const OGLAS_NAGRADA = { mala: { min: 30, energija: 10 }, velika: { min: 60, energija: 25 } } as const;
export type OglasNagrada = keyof typeof OGLAS_NAGRADA;

const IGRE: { id: string; pot: string; ime: string; sl: string; en: string }[] = [
  { id: 'avtoplac', pot: 'avtoplac', ime: 'Avtoplac', sl: 'Kupi, popravi, prodaj.', en: 'Buy, fix, sell.' },
  { id: 'sproxi', pot: 'sproxi', ime: 'Sproxi', sl: 'Tvoj 3D ljubljenček.', en: 'Your 3D pet.' },
  { id: 'rakagame', pot: 'rakagame', ime: 'RAKAGAME', sl: 'Pikado, šah, biljard in golf.', en: 'Darts, chess, pool and golf.' },
  { id: 'ratescape', pot: 'ratescape', ime: 'RATESCAPE', sl: 'Pobegni iz podganje dirke.', en: 'Escape the rat race.' },
  { id: 'life-path', pot: 'lifepath', ime: 'Life Path', sl: 'Od 15. leta do finančne svobode.', en: 'From age 15 to financial freedom.' },
  { id: 'chefdice', pot: 'chefdice', ime: 'ChefDice', sl: 'Vrzi kocke, skuhaj kosilo.', en: 'Roll the dice, cook lunch.' },
  { id: 'looloot', pot: 'looloot', ime: 'LooLoot', sl: 'Koliko zaslužiš na WC-ju?', en: 'How much do you earn on the toilet?' },
  { id: 'kolaps', pot: 'kolapssi', ime: 'Kolaps SI', sl: 'Reši slovenski promet.', en: 'Untangle the motorway traffic.' },
];
const ZADNJI = 'rxhq_oglas_zadnji';
function izberi() {
  let z = -1; try { z = Number(localStorage.getItem(ZADNJI) ?? -1); } catch { /* brez shrambe */ }
  const n = z >= 0 && z < IGRE.length ? (z + 1) % IGRE.length : Math.floor(Math.random() * IGRE.length);
  try { localStorage.setItem(ZADNJI, String(n)); } catch { /* brez shrambe */ }
  return IGRE[n];
}

export const OglasDron: React.FC<{ lang: Lang; onKonec: (n: OglasNagrada | null) => void }> = ({ lang, onKonec }) => {
  const sl = lang === 'sl', L = (a: string, b: string) => (sl ? a : b);
  const [igra] = useState(izberi), [s, setS] = useState(0), konec = useRef(false), okno = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let prej = performance.now(), teklo = 0;
    const id = window.setInterval(() => {
      const zdaj = performance.now(), d = Math.min(1000, zdaj - prej); prej = zdaj;
      if (document.visibilityState !== 'visible') return;
      teklo += d; setS(Math.min(OGLAS_VELIKA_S, teklo / 1000));
      if (teklo >= OGLAS_VELIKA_S * 1000) window.clearInterval(id);
    }, 200);
    okno.current?.focus();
    return () => window.clearInterval(id);
  }, []);
  const koncaj = (n: OglasNagrada | null) => { if (konec.current) return; konec.current = true; onKonec(n); };
  const mala = s >= OGLAS_MALA_S, vse = s >= OGLAS_VELIKA_S, m = OGLAS_NAGRADA.mala, v = OGLAS_NAGRADA.velika;
  const kaj = (n: { min: number; energija: number }) => L(`${n.min} min materiala in ${n.energija} energije`, `${n.min} min of materials and ${n.energija} energy`);
  return (
    <div className="ogl" role="dialog" aria-modal="true" aria-label={L('Reklama VIP drona', 'VIP drone ad')} data-rx-keep>
      <div className="ogl-okno" ref={okno} tabIndex={-1}>
        <header><span>{L('Reklama, preizkus', 'Ad, test')}</span>
          <button type="button" onClick={() => koncaj(null)} aria-label={L('Zapri brez nagrade', 'Close without a reward')}>×</button></header>
        <a href={`https://raxdev-apps.github.io/${igra.pot}/`} target="_blank" rel="noopener noreferrer">
          <img src={`https://raxdev-apps.github.io/assets/products/${igra.id}/keyart-${sl ? 'sl' : 'en'}.webp`} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
          <span><b>{igra.ime}</b>{sl ? igra.sl : igra.en}</span>
        </a>
        <div className="ogl-cas" aria-hidden="true"><u style={{ transform: `scaleX(${(s / OGLAS_VELIKA_S).toFixed(4)})` }} /><i /></div>
        <p aria-live="polite">{vse ? L('Dron je razložen. Vzemi vse.', 'The drone is unloaded. Take it all.')
          : mala ? L(`Še ${Math.ceil(OGLAS_VELIKA_S - s)} s do vse nagrade: ${kaj(v)}.`, `${Math.ceil(OGLAS_VELIKA_S - s)} s to the full reward: ${kaj(v)}.`)
            : L(`Preskočiš lahko čez ${Math.ceil(OGLAS_MALA_S - s)} s.`, `You can skip in ${Math.ceil(OGLAS_MALA_S - s)} s.`)}</p>
        {vse ? <button type="button" className="ogl-vse" onClick={() => koncaj('velika')}>{L('Vzemi', 'Take')} {kaj(v)}</button>
          : <button type="button" disabled={!mala} onClick={() => koncaj('mala')}>{L('Preskoči in vzemi', 'Skip and take')} {kaj(m)}</button>}
      </div>
    </div>
  );
};
