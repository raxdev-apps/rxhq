/* Reklama z nagrado. Zaenkrat pokaže eno od naših iger; pravo reklamo pozneje vstavimo na mesto slike, pravila ostanejo:
   VIP dron po 15 s da manjšo nagrado, po 30 s vse; zlati zaboj da vse po 5 s. Čas teče samo, ko je stran vidna. */
import React, { useEffect, useRef, useState } from 'react';
import type { Lang } from '../types/bothq';
import { N } from '../vas/okna';
import './oglas.css';

/** Nagrada: minute proizvodnje vseh budnih postaj in energija. */
export const OGLAS_NAGRADA = { mala: { min: 30, energija: 10 }, velika: { min: 60, energija: 25 } } as const;
export const ZABOJ_MIN = 10;
export type OglasNagrada = keyof typeof OGLAS_NAGRADA;
export type OglasVir = 'dron' | 'zaboj';
interface Nagrada { min: number; energija: number }
/** mala: kdaj se lahko preskoči z manjšo nagrado (null = tega ni), vse: kdaj je na voljo cela nagrada, v sekundah. */
const PRAVILA: Record<OglasVir, { mala: number | null; vse: number; nMala: Nagrada; nVse: Nagrada }> = {
  dron: { mala: 15, vse: 30, nMala: OGLAS_NAGRADA.mala, nVse: OGLAS_NAGRADA.velika },
  zaboj: { mala: null, vse: 5, nMala: { min: 0, energija: 0 }, nVse: { min: ZABOJ_MIN, energija: 0 } },
};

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

export const OglasDron: React.FC<{ lang: Lang; vir: OglasVir; onKonec: (n: OglasNagrada | null) => void }> = ({ lang, vir, onKonec }) => {
  const P = PRAVILA[vir], OGLAS_VELIKA_S = P.vse;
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
  }, [OGLAS_VELIKA_S]);
  const koncaj = (n: OglasNagrada | null) => { if (konec.current) return; konec.current = true; onKonec(n); };
  const mala = P.mala !== null && s >= P.mala, vse = s >= P.vse, m = P.nMala, v = P.nVse;
  const kaj = (n: Nagrada) => L(`${n.min} min materiala`, `${n.min} min of materials`) + (n.energija ? L(` in ${n.energija} energije`, ` and ${n.energija} energy`) : '');
  return (
    <div className="ogl" role="dialog" aria-modal="true" aria-label={L('Reklama z nagrado', 'Ad with a reward')} data-rx-keep>
      <div className="ogl-okno" ref={okno} tabIndex={-1}>
        <header><span>{L('Reklama', 'Ad')}</span>
          <button type="button" onClick={() => koncaj(null)} aria-label={L('Zapri brez nagrade', 'Close without a reward')}><N k="x" s={22} w={2.6} /></button></header>
        <a href={`https://raxdevlab.com/${igra.pot}/`} target="_blank" rel="noopener noreferrer">
          <img src={`https://raxdevlab.com/assets/products/${igra.id}/keyart-${sl ? 'sl' : 'en'}.webp`} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
          <span><b>{igra.ime}</b>{sl ? igra.sl : igra.en}</span>
        </a>
        <div className="ogl-cas" aria-hidden="true"><u style={{ transform: `scaleX(${(s / OGLAS_VELIKA_S).toFixed(4)})` }} />{P.mala !== null && <i />}</div>
        <p aria-live="polite">{vse ? vir === 'dron' ? L('Dron je razložen. Vzemi vse.', 'The drone is unloaded. Take it all.') : L('Zaboj je odprt.', 'The crate is open.')
          : mala ? L(`Še ${Math.ceil(OGLAS_VELIKA_S - s)} s do vse nagrade: ${kaj(v)}.`, `${Math.ceil(OGLAS_VELIKA_S - s)} s to the full reward: ${kaj(v)}.`)
            : P.mala !== null ? L(`Preskočiš lahko čez ${Math.ceil(P.mala - s)} s.`, `You can skip in ${Math.ceil(P.mala - s)} s.`)
              : L(`Zaboj se odpre čez ${Math.ceil(P.vse - s)} s.`, `The crate opens in ${Math.ceil(P.vse - s)} s.`)}</p>
        {vse ? <button type="button" className="ogl-vse" onClick={() => koncaj('velika')}>{L('Vzemi', 'Take')} {kaj(v)}</button>
          : <button type="button" disabled={!mala} onClick={() => koncaj('mala')}>{P.mala !== null ? `${L('Preskoči in vzemi', 'Skip and take')} ${kaj(m)}` : `${L('Vzemi', 'Take')} ${kaj(v)}`}</button>}
      </div>
    </div>
  );
};
