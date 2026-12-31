/* Okno Doma prijateljev: 0 = kratko ob stavbi, 1 = prihod novega prijatelja, 2 = povezava, stopnje in seznam. */
import React, { useEffect, useState } from 'react';
import type { Lang } from '../types/bothq';
import { ROBOT_STILLS } from '../three/robotStills';
import { Crta, Gumb, N } from './okna';
import { Ikona } from './Ikone';
import { ROB } from './pravila';
import { kopirajPovezavo, osveziEkipo, posljiPovabilo, povezava, skrijIme, useEkipa } from '../services/povabi';
import './dom.css';

export const prijateljev = (n: number, sl: boolean) => (sl ? `${n} ${n % 100 === 1 ? 'prijatelj' : n % 100 === 2 ? 'prijatelja' : n % 100 === 3 || n % 100 === 4 ? 'prijatelji' : 'prijateljev'}` : `${n} ${n === 1 ? 'friend' : 'friends'}`);
export const oken = (n: number, sl: boolean) => (sl ? `danes ${n % 100 === 2 ? 'svetita' : n % 100 === 3 || n % 100 === 4 ? 'svetijo' : 'sveti'} ${n} ${n % 100 === 1 ? 'okno' : n % 100 === 2 ? 'okni' : n % 100 === 3 || n % 100 === 4 ? 'okna' : 'oken'}` : `${n} ${n === 1 ? 'window' : 'windows'} lit today`);
const kdaj = (s: string, sl: boolean) => { const d = new Date(s), u = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; return d.toDateString() === new Date().toDateString() ? (sl ? `danes ob ${u}` : `today at ${u}`) : `${d.getDate()}. ${d.getMonth() + 1}. ${sl ? 'ob' : 'at'} ${u}`; };
const slika = (n: number) => ROBOT_STILLS[ROB[(n - 1) % 6].id];

export const DomPrijateljev: React.FC<{ lang: Lang; del: number; vse: () => void; konec: () => void }> = ({ lang, del, vse, konec }) => {
  const e = useEkipa(), sl = lang === 'sl', L = (a: string, b: string) => (sl ? a : b), [kop, setKop] = useState(false);
  useEffect(() => { void osveziEkipo(); }, [del]);
  useEffect(() => { if (!kop) return; const t = window.setTimeout(() => setKop(false), 2200); return () => window.clearTimeout(t); }, [kop]);
  if (!e) return null;
  const m1 = e.m1 ?? 5, m2 = e.m2 ?? 15, n = e.stevilo, povabi = <Gumb ime={L('Povabi prijatelja', 'Invite a friend')} cena={n < 50 ? <><Ikona k="dia" />+20</> : undefined} f={() => void posljiPovabilo(sl).then((k) => k && setKop(true))} />;
  if (del === 1) {
    const p = e.prijatelji[0]; if (!p) return null;
    const x = p.min < m1 ? { g: 5, m: m1 } : { g: 15, m: m2 }, vse = p.min >= m2 || p.dobil >= 20;   // naslednja nagrada
    return <><div className="v-vr dp-ok"><N k="dom" s={30} w={1.8} c="#35d07f" /><span><b>{L('Dom raste', 'The house is growing')}</b><small>{L('novo okno sveti', 'a new window is lit')}</small></span><em><N k="kl" s={20} w={3} /></em></div>
      {n <= 50 && <div className="v-vr"><Ikona k="dia" /><span><b>{vse ? L('+20 diamantov', '+20 diamonds') : L(`Še ${x.g} diamantov`, `${x.g} diamonds next`)}</b><small>{vse ? L('že v tvoji denarnici', 'already in your wallet') : L(`ko odigra ${x.m} minut`, `after ${x.m} minutes of play`)}</small>{!vse && <Crta d={p.min / x.m} c="#7fd8ff" />}</span>{!vse && <em>{p.min} {L('od', 'of')} {x.m}</em>}</div>}
      <Gumb ime={L('Super!', 'Great!')} f={konec} /></>;
  }
  if (del === 0) return <>{povabi}{kop && <p className="v-m sr" role="status">{L('Povezava je kopirana. Pošlji jo prijatelju.', 'Link copied. Send it to a friend.')}</p>}<button type="button" className="v-dr" onClick={vse}>{L('Povezava, stopnje in prijatelji', 'Link, stages and friends')}</button></>;
  const st: [number, string, string][] = [[10, 'znac', L('značka Povezovalec', 'Connector badge')], [50, 'mes', L('zlata streha', 'golden roof')], [100, 'svet', L('stolp s svetilnikom', 'lighthouse tower')]], k = n >= 100 ? 1 : n >= 50 ? .5 + (n - 50) / 100 : n >= 10 ? (n - 10) / 80 : 0;
  return <>
    <div className="dp-pov"><span><small>{L('Tvoja povezava, ista za vse igre', 'Your link, the same for every game')}</small><b>{povezava().replace('https://', '')}</b></span><button type="button" onClick={() => void kopirajPovezavo().then(setKop)}>{kop ? L('Kopirano', 'Copied') : L('Kopiraj', 'Copy')}</button></div>
    {povabi}
    <p>{L(`5 diamantov, ko prijatelj odigra ${m1} minut v katerikoli igri. Še 15, ko odigra še ${m2 - m1} minut.`, `5 diamonds when a friend has played ${m1} minutes in any game. 15 more after another ${m2 - m1} minutes.`)}</p>
    <div className="v-mat"><span>{L('Tvoj dom raste', 'Your house grows')}</span><span>{n >= 100 ? n : `${n} ${L('od', 'of')} ${n >= 50 ? 100 : n >= 10 ? 50 : 10}`}</span></div>
    <div className="dp-st"><i><u style={{ transform: `scaleX(${k.toFixed(3)})` }} /></i>{st.map(([q, ik, ime]) => <span key={q} className={n >= q ? 'je' : ''}><em><N k={ik} s={24} /></em><b>{q}</b><small>{ime}</small></span>)}</div>
    <div className="v-mat"><span>{L('Prijatelji', 'Friends')}</span><span>{L('skupaj', 'total')} {e.diamanti} <Ikona k="dia" /></span></div>
    {n ? <div className="v-dos">{e.prijatelji.map((p) => <div className={`v-vr${p.danes ? '' : ' dp-spi'}`} key={p.n}><i className="v-zn"><img src={slika(p.n)} alt="" /></i><span><b>{p.ime ?? `${L('Prijatelj', 'Friend')} ${p.n}`}</b><small>{p.dobil < 20 && p.min < m2 ? `${p.min} ${L('od', 'of')} ${p.min < m1 ? m1 : m2} ${L('minut', 'minutes')}` : p.danes ? L('danes igra', 'playing today') : L('danes še ni v igri', 'not in a game yet today')}</small></span>{p.dobil > 0 && <em>+{p.dobil} <Ikona k="dia" /></em>}</div>)}</div>
      : <p>{L('Dom je še prazen. Pošlji povezavo in prvo okno zasveti, ko se prijatelj prijavi.', 'The house is still empty. Send your link and the first window lights up when a friend signs in.')}</p>}
    {!!e.dnevnik?.length && <><div className="v-mat"><span>{L('Prejete nagrade', 'Rewards received')}</span></div>
      <div className="v-dos">{e.dnevnik.map((d) => <div className="v-vr" key={d.id}><i className="v-zn"><N k={d.kaj === 'minute' ? 'ura' : 'kl'} s={19} /></i><span><b>{L(`${d.kaj === 'minute' ? m2 : m1} minut igranja`, `${d.kaj === 'minute' ? m2 : m1} minutes played`)}</b><small>{d.ime ?? L('Prijatelj', 'Friend')}, {kdaj(d.at, sl)}</small></span><em>+{d.gems} <Ikona k="dia" /></em></div>)}</div></>}
    <p className="v-m">{L('Šteje nov Google račun, enkrat na telefon ali računalnik. Lahko ste na istem internetu, tudi cela šola. Prvih 50 prijateljev prinese diamante, naprej raste dom.', 'A new Google account counts, once per phone or computer. You can all be on the same internet, even a whole school. The first 50 friends bring diamonds, after that the house keeps growing.')}</p>
    <button type="button" className="v-dr" role="switch" aria-checked={!e.skrit} onClick={() => void skrijIme(!e.skrit)}>{L('Prijatelji vidijo moje ime', 'Friends can see my name')}: {e.skrit ? L('ne', 'no') : L('da', 'yes')}</button>
  </>;
};
