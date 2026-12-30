/* Uvod za novega igralca. Mojster v štirih sličicah razloži igro, nato prst pri vsakem od prvih korakov pokaže, kam klikniti. */
import React, { useEffect, useRef, useState } from 'react';
import { ROBOT_STILLS } from '../three/robotStills';
import { soundEngine } from '../services/sound';
import type { Lang } from '../types/bothq';
import vasSl from '../assets/pred/rast2m.webp';
import delSl from '../assets/pred/post0.webp';
import kovSl from '../assets/pred/kov5.webp';
import orahSl from '../assets/orah/eden.webp';
import { Ikona } from './Ikone';
import * as G from './pravila';
import { N } from './okna';

const KLJUC = 'rxhq_vodic_v1';
export const videl = () => { try { return localStorage.getItem(KLJUC) === '1'; } catch { return true; } };
export const ponoviVodic = () => window.dispatchEvent(new Event('rxhq:vodic'));

export const Vodic: React.FC<{ lang: Lang; t: G.Stanje; prosto: boolean; naZacetek: () => void }> = ({ lang, t, prosto, naZacetek }) => {
  const L = (a: string, b: string) => (lang === 'sl' ? a : b), nov = !t.post[0] && !G.krog(t);
  const [odprt, setOdprt] = useState(() => nov && !videl()), [n, setN] = useState(0), gumb = useRef<HTMLButtonElement>(null), poteg = useRef(0);
  useEffect(() => { const f = () => { setN(0); setOdprt(true); }; window.addEventListener('rxhq:vodic', f); return () => window.removeEventListener('rxhq:vodic', f); }, []);
  const kaze = odprt && prosto;
  useEffect(() => { if (kaze) gumb.current?.focus({ preventScroll: true }); }, [kaze, n]);
  const konec = () => { try { localStorage.setItem(KLJUC, '1'); } catch { /* zasebno okno */ } setOdprt(false); if (!t.post[0]) naZacetek(); };
  useEffect(() => { if (!kaze) return undefined; const f = (e: KeyboardEvent) => { if (e.key === 'Escape') konec(); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); });
  if (!kaze) return <Prst t={t} vklop={prosto} />;
  const S: [React.ReactNode, string, string][] = [
    [<img key="a" src={vasSl} alt="" style={{ objectPosition: '50% 74%' }} />, L('Živjo, jaz sem Mojster!', 'Hi, I’m Craftsman!'), L('Skupaj bova zgradila mesto robotkov, ki dela tudi, ko igro zapreš.', 'Together we’ll build a robot city that works even when the game is closed.')],
    [<img key="b" src={delSl} alt="" />, L('Delavnice delajo material', 'Workshops make material'), L('Začneva z lesom. Z materialom kupuješ, nadgrajuješ in zbudiš še pet robotkov.', 'We start with wood. Use material to buy, upgrade and wake five more robots.')],
    [<React.Fragment key="c"><img src={kovSl} alt="" style={{ objectPosition: '50% 60%' }} /><img className="vd-orah" src={orahSl} alt="" /></React.Fragment>, L('Kovnica kuje mRX', 'The Mint makes mRX'), L('Zaslužek se nabira v sefu. Dotakni se oreha spodaj na sredini in ga pobereš.', 'Earnings gather in the vault. Tap the walnut at the bottom to collect them.')],
    [<div key="d" className="vd-tec"><div><span><Ikona k="mrx" />1.000 mRX</span><i><N k="des" s={20} w={3.2} /></i><span><Ikona k="rx" />1 RX</span></div><div><span><Ikona k="rx" />100 RX</span><i><N k="des" s={20} w={3.2} /></i><span><Ikona k="dia" />1 {L('diamant', 'diamond')}</span></div></div>, L('RX velja v vseh igrah', 'RX works in every game'), L('RX in diamanti so skupni za vse igre RAXDEV. Prijavi se z Googlom, da ostanejo shranjeni.', 'RX and diamonds are shared across all RAXDEV games. Sign in with Google to keep them safe.')],
  ];
  const zadnja = n === S.length - 1, premik = (k: number) => { soundEngine.playTap(); setN(Math.max(0, Math.min(S.length - 1, k))); };
  return (
    <div className="vas-ui v-ozadje vd" data-rx-keep>
      <section role="dialog" aria-modal="true" aria-label={L('Uvod v igro', 'Game introduction')} onPointerDown={(e) => { poteg.current = e.clientX; }} onPointerUp={(e) => { const d = e.clientX - poteg.current; if (Math.abs(d) > 50) premik(n + (d < 0 ? 1 : -1)); }}>
        <div className="vd-sl" key={n}>{S[n][0]}{!zadnja && <img className="vd-rob" src={ROBOT_STILLS.scout} alt="" />}</div>
        <div className="vd-b" aria-live="polite"><h2>{S[n][1]}</h2><p>{S[n][2]}</p></div>
        <div className="vd-p" aria-label={`${n + 1} / ${S.length}`} role="img">{S.map((_, k) => <s key={k} className={k <= n ? 'je' : ''} />)}</div>
        <div className="vd-g">{!zadnja && <button type="button" className="vd-pre" onClick={() => { soundEngine.playTap(); konec(); }}>{L('Preskoči', 'Skip')}</button>}
          <button type="button" ref={gumb} className="v-gl v-zlat" onClick={() => { if (zadnja) { soundEngine.playUnlock(); konec(); } else premik(n + 1); }}><span>{zadnja ? (t.post[0] ? L('Nazaj v igro', 'Back to the game') : L('Začniva!', 'Let’s start!')) : L('Naprej', 'Next')}</span></button></div>
      </section>
    </div>
  );
};

/** Prst, ki v prvih korakih kaže na pravi gumb. Skrije se, ko igralec čaka na material ali je korakov konec. */
const Prst: React.FC<{ t: G.Stanje; vklop: boolean }> = ({ t, vklop }) => {
  const e = useRef<HTMLDivElement>(null), korak = vklop && !!G.korak(t);
  useEffect(() => {
    if (!korak) return undefined;
    let prej = '', od = 0;
    const f = () => {
      const h = e.current; if (!h) return;
      const okno = document.querySelector<HTMLElement>('.vas-ui .v-okno:is(.o-post,.o-kov)'), drugo = !okno && document.querySelector('.vas-ui .v-okno');
      const c = okno ? okno.querySelector<HTMLElement>('.v-gl:not(:disabled)') : drugo ? null : t.odp && !t.pob ? document.querySelector<HTMLElement>('.vas-ui .v-pober:not(:disabled)') : document.querySelector<HTMLElement>('.vas-ui .v-cilj.korak.poln>strong');
      const r = c?.getBoundingClientRect(), k = r && r.width && r.top < innerHeight - 8 ? `${Math.round(r.left + r.width * (c!.matches('.v-pober') ? 0.5 : 0.78))},${Math.round(r.top + r.height * 0.55)}` : '';
      if (k !== prej) { prej = k; od = performance.now(); h.classList.remove('da'); return; }
      if (!k || performance.now() - od < 900) return;   // najprej naj igralec prebere
      const [x, y] = k.split(','); h.style.transform = `translate(${x}px,${y}px)`; h.classList.add('da');
    };
    const u = window.setInterval(f, 250); return () => window.clearInterval(u);
  }, [korak, t]);
  if (!korak) return null;
  return <div ref={e} className="vd-prst" aria-hidden="true"><i /><svg viewBox="0 0 48 56" width="48" height="56"><path d="M16 30V9a5 5 0 0 1 10 0v15.500l12 2.700a7 7 0 0 1 5.400 7.900l-1.600 10.400A9 9 0 0 1 32.900 53H24a9 9 0 0 1-7.300-3.700L6.900 35.800a4.700 4.700 0 0 1 7.200-6z" fill="#fff6e6" stroke="#241a02" strokeWidth="3" strokeLinejoin="round" /></svg></div>;
};
