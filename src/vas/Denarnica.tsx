/* Denarnica: mRX → RX → diamanti v enem pogledu. Tečaj je vedno enak. */
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ZnakVelik, type ZnakIme } from '../components/ZnakVelik';
import { MRX_PER_RX, RX_PER_DIAMOND, RX_ZA_DIAMANT } from '../data/economyV2';
import { openEconomyGuide } from '../utils/economyGuide';
import type { ExchangeLedgerEntry, Lang } from '../types/bothq';
import * as G from './pravila';
import { Bes, Ikona } from './Ikone';
import { Gumb, Vrsta } from './okna';

export interface DenarnicaProps {
  lang: Lang; mrx: number; rx: number; gems: number;
  /** Tiho varovalo: pokaže se samo, če je res skoraj doseženo. null = ni meje. */
  rxDanes: number | null; zgodovina: ExchangeLedgerEntry[];
  vRx: (rx: number) => void; vDia: (rx: number, dia: number) => void; vNazaj: ((dia: number) => Promise<boolean>) | null; trgovina: () => void; dodaj?: () => void;
}
export const Denarnica: React.FC<DenarnicaProps> = ({ lang, mrx, rx, gems, rxDanes, zgodovina, vRx, vDia, vNazaj, trgovina, dodaj }) => {
  const L = (a: string, b: string) => (lang === 'sl' ? a : b), st = (n: number) => G.st(n, lang);
  const [vel, setVel] = useState<ZnakIme | null>(null);
  const [a, setA] = useState(0), [b, setB] = useState(0), [c, setC] = useState(1), [naz, setNaz] = useState(false), [dela, setDela] = useState(false);
  const kN = Math.min(c || gems, gems);
  const mR = Math.max(0, Math.min(Math.floor(mrx / MRX_PER_RX), rxDanes ?? Infinity)), mD = Math.floor(rx / RX_PER_DIAMOND);
  const kR = a && a <= mR ? a : mR, kD = b && b <= mD ? b : mD;
  const izbira = (l: number[], m: number, k: number, f: (n: number) => void, enota: React.ReactNode) => <div className="v-kol">{l.map((n) => <button type="button" key={n} disabled={m < n} aria-pressed={k === n && m !== n} onClick={() => f(n)}>{n} {enota}</button>)}<button type="button" aria-pressed={k === m} onClick={() => f(0)}>{L('Vse', 'All')}, {st(m)} {enota}</button></div>;
  const vrsta = (k: string, v: string, op: string, ime: string) => <div className="d-vr"><button type="button" className="d-vel" aria-label={L('Poglej na veliko', 'View large')} onClick={() => setVel(k as ZnakIme)}><Ikona k={k} /></button><span><b>{v}</b><small>{op}</small></span><em>{ime}</em></div>;
  return <>
    {vel && createPortal(<ZnakVelik k={vel} sl={lang === 'sl'} zapri={() => setVel(null)} />, document.body)}
    {vrsta('mrx', st(mrx), L('kuje jih Kovnica', 'made by the Mint'), 'mRX')}
    <div className="d-kor" data-rxsection="exchange">{mR > 0 ? <>{izbira([1, 5], mR, kR, setA, 'RX')}<button type="button" className="v-gl s-ceno" data-rxtarget="mint" onClick={() => { vRx(kR); setA(0); }}><span>{L('Zamenjaj', 'Convert')} {st(kR * MRX_PER_RX)} mRX</span><b><Ikona k="rx" c="#0b5b31" />{st(kR)} RX</b></button></>
      : <Vrsta ime={rxDanes === 0 ? L('Danes je menjava že polna', 'Today’s conversion is full') : L('Do naslednjega RX', 'To the next RX')} vr={`${L('še', '')} ${st(MRX_PER_RX - (Math.floor(mrx) % MRX_PER_RX))} mRX`} d={(mrx % MRX_PER_RX) / MRX_PER_RX} c="#35d07f" />}
      {rxDanes !== null && rxDanes > 0 && rxDanes < 100 && <p className="v-m">{L(`Danes lahko zamenjaš še ${rxDanes} RX.`, `You can convert ${rxDanes} more RX today.`)}</p>}</div>
    {vrsta('rx', st(rx), L('1.000 mRX je 1 RX', '1,000 mRX is 1 RX'), 'RX')}
    <div className="d-kor">{mD > 0 ? <>{mD > 1 && izbira([1, 5], mD, kD, setB, <Ikona k="dia" />)}<button type="button" className="v-gl s-ceno d-dia" onClick={() => { vDia(kD * RX_PER_DIAMOND, kD); setB(0); }}><span>{L('Zamenjaj', 'Convert')} {st(kD * RX_PER_DIAMOND)} RX</span><b><Ikona k="dia" c="#0b4b66" />{st(kD)}</b></button></>
      : <Vrsta ime={L('Do naslednjega diamanta', 'To the next diamond')} vr={`${L('še', '')} ${st(RX_PER_DIAMOND - rx)} RX`} d={rx / RX_PER_DIAMOND} c="#7fd8ff" />}</div>
    {vrsta('dia', st(gems), L('100 RX je 1 diamant', '100 RX is 1 diamond'), L('diamanti', 'diamonds'))}
    {dodaj && <div className="d-kor"><button type="button" className="v-gl s-ceno d-dia" onClick={dodaj}><span>{L('Dodaj diamante', 'Add diamonds')}</span><b><Ikona k="dia" />+</b></button></div>}
    {vNazaj && gems >= 1 && <div className="d-kor">{!naz ? <button type="button" className="v-dr" onClick={() => setNaz(true)}>{L('Diamante zamenjaj v RX', 'Turn diamonds into RX')}</button> : <>{gems > 1 && izbira([1, 5], gems, kN, setC, <Ikona k="dia" />)}<button type="button" className="v-gl s-ceno v-zlat" disabled={dela} onClick={() => { setDela(true); void vNazaj(kN).then((ok) => { setDela(false); if (ok) { setNaz(false); setC(1); } }); }}><span>{dela ? L('Menjam …', 'Converting …') : L('Zamenjaj', 'Convert')}<small>{st(kN)} {L(kN === 1 ? 'diamant' : kN === 2 ? 'diamanta' : kN < 5 ? 'diamante' : 'diamantov', kN === 1 ? 'diamond' : 'diamonds')}</small></span><b><Ikona k="rx" />{st(kN * RX_ZA_DIAMANT)} RX</b></button></>}</div>}
    <Gumb zlat ime={L('Porabi v Trgovini', 'Spend in the Shop')} f={trgovina} />
    <p className="v-m sr">{L('RX in diamanti veljajo v vseh igrah RAXDEV.', 'RX and diamonds work in every RAXDEV game.')}</p>
    {zgodovina.length > 0 && <details className="v-zgod"><summary>{L('Zadnje menjave', 'Recent conversions')}</summary><ul>{zgodovina.slice(0, 6).map((e) => <li key={e.id}><span>{e.kind === 'rx_to_diamond' ? `${st(e.rxSpent ?? 0)} RX` : `${st(e.mRxSpent)} mRX`}</span><b>{e.kind === 'rx_to_diamond' ? <Bes t={`+${st(e.diamondsMinted ?? 0)} 💎`} /> : `+${st(e.rxMinted)} RX`}</b></li>)}</ul></details>}
    <button type="button" className="v-pov" onClick={() => openEconomyGuide(lang)}>{L('Kako deluje ekonomija?', 'How does the economy work?')}</button>
  </>;
};
