/* Okno pisarne: kdo dela tukaj, kaj dela ta hip in kaj prinese nadgradnja. */
import React from 'react';
import * as G from './pravila';
import { vas as t } from './stanje';
import { delDneva, vDelavnici } from './dan';
import { Ikona } from './Ikone';
import { Gumb, N } from './okna';
import { ROBOT_STILLS } from '../three/robotStills';
import skatle from '../assets/linija/skatle.webp';
import IZDELKI from '../assets/linija/izdelki.json';
import type { Igra3D } from './Vas3D';
import type { Lang } from '../types/bothq';

type D = { sl: string; en: string };
/** Naloga robotka, kaj dela ta hip in kaj linija dobi, ko se zbudi. Vrstni red je vrstni red dela. */
const DELO: { opis: D; zdaj: D; nov: D }[] = [
  { opis: { sl: 'Napiše navodila, po katerih nastane izdelek.', en: 'Writes the instructions every product starts from.' }, zdaj: { sl: 'Piše navodila za', en: 'Writing instructions for' }, nov: { sl: 'Prva navodila', en: 'The first instructions' } },
  { opis: { sl: 'Iz navodil nariše načrt izdelka.', en: 'Turns the instructions into a blueprint.' }, zdaj: { sl: 'Riše načrt za', en: 'Drawing a blueprint for' }, nov: { sl: 'Prva cev s kapsulami in načrti', en: 'The first capsule tube and blueprints' } },
  { opis: { sl: 'Po načrtu sestavi delujoč izdelek.', en: 'Builds a working product from the blueprint.' }, zdaj: { sl: 'Sestavlja', en: 'Building' }, nov: { sl: 'Pravi izdelki RAXDEV', en: 'Real RAXDEV products' } },
  { opis: { sl: 'Izdelek zapakira v škatlo RAXDEV.', en: 'Packs the product into a RAXDEV box.' }, zdaj: { sl: 'Pakira', en: 'Packing' }, nov: { sl: 'Prave škatle in zgornji trak', en: 'Real boxes and the upper belt' } },
  { opis: { sl: 'Pregleda škatlo in jo pošlje v skladišče.', en: 'Checks the box and sends it to the warehouse.' }, zdaj: { sl: 'Pregleduje', en: 'Checking' }, nov: { sl: 'Skladišče in tovornjak', en: 'The warehouse and the truck' } },
  { opis: { sl: 'Prevzame plačilo in vrne prazne kapsule Mojstru.', en: 'Takes the payment and returns empty capsules to the Craftsman.' }, zdaj: { sl: 'Šteje izkupiček za', en: 'Counting the payment for' }, nov: { sl: 'Sklenjen krog linije', en: 'The line becomes a full circle' } },
];
interface Props { i: number; lang: Lang; mrx: number; igra: Igra3D | null; pojdi: (i: number) => void; zbudi: () => void; nadgradi: () => void; poberi: () => void; delavnica: () => void }

export const Pisarna: React.FC<Props> = ({ i, lang, mrx, igra, pojdi, zbudi, nadgradi, poberi, delavnica }) => {
  const L = (a: string, b: string) => (lang === 'sl' ? a : b), st = (n: number) => G.st(n, lang);
  const r = G.ROB[i], d = DELO[i], l = t.pis[i], mat = r.mat[lang], spi = !l;
  const del = delDneva(), vVasi = !spi && t.post[i] > 0 && vDelavnici(i), sest = del === 'sestanek';
  const kje = spi ? L('Še spi', 'Still asleep') : vVasi ? L(`Pomaga v delavnici, +${G.POMOC * 100} %`, `Helping in the workshop, +${G.POMOC * 100}%`) : sest ? L('Na sestanku', 'In a meeting') : L('V pisarni', 'In the office');
  const z = igra?.linija?.zdaj(i), p = z ? IZDELKI[z.p] : null;
  const crta = (f: number, c: string) => <div className="v-crta"><u style={{ transform: `scaleX(${Math.max(0.02, Math.min(1, f))})`, background: c }} /></div>;
  // ves krog dela: dotik pelje do naslednjega robotka
  const krog = <nav className="p-krog" aria-label={L('Vrstni red dela', 'Order of work')}>{G.ROB.map((x, k) => <button type="button" key={x.id} aria-current={k === i} aria-label={`${G.polno(k, lang)}${t.pis[k] ? '' : L(', še spi', ', asleep')}`} className={t.pis[k] ? '' : 'spi'} style={{ '--c': x.c } as React.CSSProperties} onClick={() => pojdi(k)}><img src={ROBOT_STILLS[x.id]} alt="" /></button>)}</nav>;
  const glava = <p className="p-opis" style={{ '--c': r.c } as React.CSSProperties}>{!spi && <b>{kje}. </b>}{d.opis[lang]}</p>;

  if (spi) {
    const q = G.ROB[i - 1], ce = G.ODKLEP[i], cakam = !t.pis[i - 1] || !t.post[i - 1];
    return <>{glava}
      <ul className="p-dobis"><li><b>{d.nov[lang]}</b><span>{L('v pisarnah', 'in the offices')}</span></li><li><b><Ikona k={i} c={r.c} />{L('Nov material', 'New material')}: {mat}</b><span>{L('v vasi', 'in the village')}</span></li></ul>
      <div className="v-mat"><span><Ikona k={i - 1} c={q.c} />{q.mat[lang]}</span><b>{st(Math.min(ce, t.mat[i - 1]))} {L('od', 'of')} {st(ce)}</b>{crta(t.mat[i - 1] / ce, q.c)}</div>
      <Gumb zlat on={G.lahkoZbudi(t, i)} d={cakam ? undefined : t.mat[i - 1] / ce} f={zbudi} ime={cakam ? L(`Najprej mora delati ${q.ime.sl}`, `${q.ime.en} has to work first`) : L('Zbudi robotka', 'Wake him up')} cena={cakam ? undefined : <><Ikona k={i - 1} c={G.lahkoZbudi(t, i) ? '#5a3c00' : q.c} />{st(ce)}</>} />{krog}</>;
  }
  const ce = G.cenaPis(l), vrh = (n: number) => G.proizv({ ...t, post: t.post.map((v, k) => (k === i ? n * 25 : v)) }, i), meja = l * 25;
  return <>{glava}
    {p && z && <div className="p-zdaj"><i style={{ backgroundImage: `url(${skatle})`, backgroundPosition: `${((z.p % 4) / 3) * 100}% ${(Math.floor(z.p / 4) / 3) * 100}%` }} /><div><small>{sest ? L('Na vrsti danes', 'Up next today') : d.zdaj[lang]}</small><b>{p.ime}</b>{!sest && crta(z.f, r.c)}</div></div>}
    {!t.post[i] ? <Gumb zlat f={delavnica} ime={L('Odpri delavnico', 'Open the workshop')} cena={r.postaja[lang]} /> : <>
    <div className="p-vrh"><span>{L(`${r.postaja.sl} lahko naredi največ`, `${r.postaja.en} can make at most`)}</span><div className="v-rast"><Ikona k={i} /><span><b>{st(vrh(l))}</b><small>{L(`na uro, raven ${meja}`, `per hour, level ${meja}`)}</small></span><N k="des" s={20} w={3} /><span className="nov"><b>{st(vrh(l + 1))}</b><small>{L(`na uro, raven ${meja + 25}`, `per hour, level ${meja + 25}`)}</small></span></div><p className="v-m">{t.post[i] >= G.maxP(t, i) && t.his[i] ? L('Delavnica je na vrhu. Višji nivo ji odpre še 25 ravni.', 'The workshop is at its top. A higher level opens 25 more levels.') : L(`Višji nivo odpre delavnici še 25 ravni. Zdaj je na ravni ${t.post[i]} od ${meja}, zato se še ne mudi.`, `A higher level opens 25 more workshop levels. It is at level ${t.post[i]} of ${meja} now, so there is no rush yet.`)}</p></div>
    <Gumb on={mrx >= ce} d={mrx / ce} f={nadgradi} ime={L('Nadgradi', 'Upgrade')} pod={L(`na nivo ${l + 1}`, `to level ${l + 1}`)} cena={<><Ikona k="mrx" c={mrx >= ce ? '#0b5b31' : 'currentColor'} />{st(ce)}</>} />
    {mrx < ce && t.sef >= 1 && <button type="button" className="v-dr" onClick={poberi}>{L(`Poberi ${st(t.sef)} mRX iz Kovnice`, `Collect ${st(t.sef)} mRX from the Mint`)}</button>}
    {!!t.post[i] && <button type="button" className="v-dr" onClick={delavnica}>{L('Njegova delavnica', 'His workshop')}: {r.postaja[lang]}</button>}</>}{krog}</>;
};
