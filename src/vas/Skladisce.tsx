/* Okno skladišča: zaloga, tovornjak, večje skladišče in zbirka škatel. */
import React from 'react';
import * as G from './pravila';
import { vas as t } from './stanje';
import { IZDELKI, imeIzdelka, izdelek, stranIzdelka } from './izdelki';
import { Ikona } from './Ikone';
import { Gumb, N } from './okna';
import skatle from '../assets/linija/skatle.webp';
import type { Lang } from '../types/bothq';

const slicica = (i: number): React.CSSProperties => ({ backgroundImage: `url(${skatle})`, backgroundPosition: `${((i % 4) / 3) * 100}% ${(Math.floor(i / 4) / 3) * 100}%` });
/** Slovenska množina: 1 škatla, 2 škatli, 3 škatle, 5 škatel. */
export const skatel = (n: number, l: Lang) => (l === 'en' ? `${n} box${n === 1 ? '' : 'es'}` : `${n} ${n % 100 === 1 ? 'škatla' : n % 100 === 2 ? 'škatli' : n % 100 === 3 || n % 100 === 4 ? 'škatle' : 'škatel'}`);

interface Props { del: string; lang: Lang; mrx: number; aktiven: boolean; doma: boolean; poslji: () => void; vecje: () => void }
export const Skladisce: React.FC<Props> = ({ del, lang, mrx, aktiven, doma, poslji, vecje }) => {
  const L = (a: string, b: string) => (lang === 'sl' ? a : b), st = (n: number) => G.st(n, lang);
  const l = t.lin, zal = Math.floor(l.sk), max = G.sklMax(t), poln = zal >= max, ura = G.linUra(t, aktiven), nasl = G.SKL[l.skl + 1], ce = G.SKL_CENA[l.skl];
  if (!G.linOdprta(t)) return <><p>{L('Odpre ga Analitik. Ko se zbudi, gredo škatle po traku na police, tovornjak pa jih odpelje kupcem in prinese mRX.', 'The Analyst opens it. Once he wakes up, boxes ride the belt to the shelves and the truck takes them to customers for mRX.')}</p></>;
  const zbrano = IZDELKI.reduce((a, x) => { const b = l.zb[x.id] || 0; return a + (b & 1) + ((b >> 1) & 1) + ((b >> 2) & 1); }, 0);
  const ure = (n: number) => G.cas(n / G.linUra(t), lang);
  return <>
    {del === 'a' && <>
    <div className="v-mat"><span>{skatel(zal, lang)}</span><span>{L('prostora za', 'room for')} {max}</span><div className="v-crta"><u style={{ transform: `scaleX(${Math.min(1, l.sk / max)})`, background: poln ? '#ffc93c' : '#35d07f' }} /></div></div>
    <p>{poln ? <strong>{L('Skladišče je polno, linija čaka. Pošlji tovornjak!', 'The warehouse is full and the line is waiting. Send the truck!')}</strong>
      : aktiven ? L(`Dokler igraš in napreduješ, linija dela dvakrat hitreje: ${st(ura * G.SKATLA)} mRX na uro.`, `While you play and progress, the line runs twice as fast: ${st(ura * G.SKATLA)} mRX per hour.`)
        : L(`Linija dela ${st(ura * G.SKATLA)} mRX na uro, tudi ko te ni. Ko napreduješ, dela dvakrat hitreje.`, `The line makes ${st(ura * G.SKATLA)} mRX per hour, even while you are away. It doubles when you progress.`)}</p>
    <Gumb on={zal > 0 && doma} f={poslji} ime={!doma ? L('Tovornjak je na poti', 'The truck is on its way') : zal < 1 ? L('Prva škatla je na traku', 'The first box is on the belt') : L('Pošlji tovornjak', 'Send the truck')} cena={zal > 0 && doma ? <>+<Ikona k="mrx" c="#0b5b31" />{st(zal * G.SKATLA)}</> : undefined} />
    <p className="v-m">{L(`Pri ${G.TOVOR} škatlah odpelje sam. Nazaj grede pripelje material delavnicam.`, `With ${G.TOVOR} boxes it leaves on its own. On the way back it brings material to the workshops.`)}</p>
    {nasl ? <div className="v-kart"><div className="v-dve"><div><b>{max}</b><small>{L(`škatel, ${ure(max)} brez tebe`, `boxes, ${ure(max)} without you`)}</small></div><i><N k="des" s={18} w={2.6} /></i><div className="nov"><b>{nasl}</b><small>{L(`škatel, ${ure(nasl)} brez tebe`, `boxes, ${ure(nasl)} without you`)}</small></div></div>
      <Gumb zlat on={mrx >= ce} d={mrx / ce} f={vecje} ime={L('Povečaj skladišče', 'Enlarge the warehouse')} cena={mrx < ce ? L(`še ${st(ce - mrx)} mRX`, `${st(ce - mrx)} mRX to go`) : <><Ikona k="mrx" c="#5a3c00" />{st(ce)}</>} /></div>
      : <p className="v-m">{L('Skladišče je največje: linija dela ves dan brez tebe.', 'The warehouse is at its largest: the line runs a whole day without you.')}</p>}</>}
    {del === 'b' && <div><div className="v-mat"><span><b>{L('Zbirka škatel', 'Box collection')}</b></span><span>{zbrano} {L('od', 'of')} {IZDELKI.length * 3}</span></div>
      <div className="s-zb">{IZDELKI.map((x, i) => { const b = l.zb[x.id] || 0, ime = imeIzdelka(i, lang); return <a key={x.id} href={stranIzdelka(x.id)} target="_blank" rel="noopener" className={b ? '' : 'ni'} aria-label={`${ime}: ${[b & 1 && L('navadna', 'normal'), b & 2 && L('srebrna', 'silver'), b & 4 && L('zlata', 'gold')].filter(Boolean).join(', ') || L('še ni v zbirki', 'not collected yet')}`}><i style={slicica(i)} /><span aria-hidden="true">{[1, 2, 4].map((q) => <u key={q} className={b & q ? `z${q}` : ''} />)}</span><b>{ime}</b></a>; })}</div>
      <p className="v-m">{L(`Zdaj delamo: ${imeIzdelka(izdelek(l.n + 2), lang)}. Vsaka škatla je pravi izdelek RAXDEV, dotakni se je in si ga oglej.`, `Making now: ${imeIzdelka(izdelek(l.n + 2), lang)}. Every box is a real RAXDEV product. Tap one to see it.`)}</p></div>}
  </>;
};
