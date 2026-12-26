/* Dodaj diamante: izbira paketa, nato naročilo po e-pošti (pripravljeno sporočilo). Spletno plačilo pride pozneje. */
import React, { useState } from 'react';
import { EVRO_PAKETI, NAROCILA, evro, narocilo } from '../data/evri';
import type { Lang } from '../types/bothq';
import { Bes, Ikona } from './Ikone';
import e17 from '../assets/evri/e17.webp';
import e45 from '../assets/evri/e45.webp';
import e100 from '../assets/evri/e100.webp';
import e220 from '../assets/evri/e220.webp';

const SLIKA: Record<number, string> = { 17: e17, 45: e45, 100: e100, 220: e220 };
export const Diamanti: React.FC<{ lang: Lang; gems: number; racun: string | null }> = ({ lang, gems, racun }) => {
  const L = (a: string, b: string) => (lang === 'sl' ? a : b);
  const [iz, setIz] = useState(17), [odprto, setOdprto] = useState(false), [kop, setKop] = useState(false);
  const p = EVRO_PAKETI.find((x) => x.dia === iz) ?? EVRO_PAKETI[0], n = narocilo(p, racun, lang as 'sl' | 'en');
  return <>
    <div className="e-kot"><b>{L('V razvoju', 'In development')}</b></div>
    <div className="e-mr" role="group" aria-label={L('Izberi paket', 'Choose a pack')}>{EVRO_PAKETI.map((x) => <button type="button" key={x.dia} aria-pressed={x.dia === iz} onClick={() => { setIz(x.dia); setOdprto(false); }}>
      <img src={SLIKA[x.dia]} alt="" /><b>{x.dia}</b><small>{L('diamantov', 'diamonds')}</small><em>{evro(x.centi, lang as 'sl' | 'en')}</em></button>)}</div>
    <div className="e-po"><span>{L('Imaš', 'You have')} <b>{gems}</b></span><span>{L('po nakupu', 'after purchase')} <Ikona k="dia" /><b>{gems + p.dia}</b></span></div>
    <a className="v-gl s-ceno v-zlat e-na" href={n.url} onClick={() => { setOdprto(true); setKop(false); }}><span>{L('Naroči', 'Order')}<small><Bes t={`${p.dia} 💎`} /></small></span><b>{evro(p.centi, lang as 'sl' | 'en')}</b></a>
    {odprto ? <div className="e-so" role="status"><span>{L('Pošlji pripravljeno sporočilo. Če se e-pošta ni odprla, nam piši na ', 'Send the prepared message. If your email didn’t open, write to ')}<b>{NAROCILA}</b>.</span><button type="button" className="v-dr" onClick={() => { void navigator.clipboard?.writeText(`${NAROCILA}\n${n.zadeva}\n\n${n.besedilo}`).then(() => setKop(true)).catch(() => { /* naslov je izpisan zgoraj */ }); }}>{kop ? L('Kopirano', 'Copied') : L('Kopiraj naročilo', 'Copy order')}</button></div>
      : <p className="v-m sr">{L('Nakup je v testni fazi. Odpre se e-pošta z naročilom. Odgovorimo v 24 urah z navodili za plačilo, po plačilu dobiš diamante.', 'Purchases are in testing. Your email opens with the order. We reply within 24 hours with payment instructions, and you get your diamonds after payment.')}</p>}
    <p className="v-m sr">{L('Če še nimaš 18 let, za nakup vprašaj starše.', 'If you’re under 18, ask a parent before buying.')}</p>
  </>;
};
