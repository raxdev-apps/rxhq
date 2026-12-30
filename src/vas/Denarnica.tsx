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
/** Eno okence = ena menjava: levo kaj daš, desno kaj dobiš, vmes drsnik. */
const Menjava: React.FC<{ iz: string; v: string; ime: string; tecaj: string; max: number; n: number; nastavi: (n: number) => void; vse: string; opis: (n: number) => string; gumb: React.ReactNode; manjka?: React.ReactNode; opomba?: string; odsek?: string }> = ({ iz, v, ime, tecaj, max, n, nastavi, vse, opis, gumb, manjka, opomba, odsek }) => <section className="d-okno" aria-label={ime} data-rxsection={odsek}>
  <header><i><Ikona k={iz} /><svg viewBox="0 0 16 10" width="15" height="10" aria-hidden="true"><path d="M1 5h12M9.500 1.500 13.500 5l-4 3.500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg><Ikona k={v} /></i><span><b>{ime}</b><small>{tecaj}</small></span></header>
  {max > 0 ? <>
    {max > 1 && <div className="d-drs">
      <button type="button" aria-label="−1" disabled={n <= 1} onClick={() => nastavi(n - 1)}>−</button>
      <input type="range" min={1} max={max} step={1} value={n} aria-label={ime} aria-valuetext={opis(n)} style={{ '--v': `${((n - 1) / (max - 1)) * 100}%` } as React.CSSProperties} onChange={(e) => nastavi(Number(e.target.value))} />
      <button type="button" aria-label="+1" disabled={n >= max} onClick={() => nastavi(n + 1)}>+</button>
      <button type="button" className="d-vse" aria-pressed={n === max} onClick={() => nastavi(max)}>{vse}</button>
    </div>}
    {gumb}
  </> : manjka}
  {opomba && <p className="v-m">{opomba}</p>}
</section>;

export const Denarnica: React.FC<DenarnicaProps> = ({ lang, mrx, rx, gems, rxDanes, zgodovina, vRx, vDia, vNazaj, trgovina, dodaj }) => {
  const L = (a: string, b: string) => (lang === 'sl' ? a : b), st = (n: number) => G.st(n, lang);
  const [vel, setVel] = useState<ZnakIme | null>(null);
  // null = še ni izbral: mRX ponudimo vse, pri diamantih začnemo z enim
  const [a, setA] = useState<number | null>(null), [b, setB] = useState(1), [c, setC] = useState(1), [dela, setDela] = useState(false);
  const mR = Math.max(0, Math.min(Math.floor(mrx / MRX_PER_RX), rxDanes ?? Infinity)), mD = Math.floor(rx / RX_PER_DIAMOND), mN = Math.floor(gems);
  const kR = Math.min(a ?? mR, mR), kD = Math.max(1, Math.min(b, mD)), kN = Math.max(1, Math.min(c, mN));
  const dm = (n: number) => `${st(n)} ${L(n === 1 ? 'diamant' : n === 2 ? 'diamanta' : n === 3 || n === 4 ? 'diamante' : 'diamantov', n === 1 ? 'diamond' : 'diamonds')}`;
  const vse = L('Vse', 'All');
  const stanje = (k: string, v: string, ime: string) => <button type="button" onClick={() => setVel(k as ZnakIme)} aria-label={`${v} ${ime}. ${L('Poglej na veliko', 'View large')}`}><Ikona k={k} /><b>{v}</b><small>{ime}</small></button>;
  return <>
    {vel && createPortal(<ZnakVelik k={vel} sl={lang === 'sl'} zapri={() => setVel(null)} />, document.body)}
    <div className="d-stanje">{stanje('mrx', st(mrx), 'mRX')}{stanje('rx', st(rx), 'RX')}{stanje('dia', st(gems), L('diamanti', 'diamonds'))}</div>
    <Menjava odsek="exchange" iz="mrx" v="rx" ime={L('mRX v RX', 'mRX to RX')} tecaj={L('1.000 mRX je 1 RX', '1,000 mRX is 1 RX')} max={mR} n={kR} nastavi={setA} vse={vse} opis={(n) => `${n} RX`}
      opomba={rxDanes !== null && rxDanes > 0 && rxDanes < 100 ? L(`Danes lahko zamenjaš še ${rxDanes} RX.`, `You can convert ${rxDanes} more RX today.`) : undefined}
      gumb={<button type="button" className="v-gl s-ceno" data-rxtarget="mint" onClick={() => { vRx(kR); setA(null); }}><span>{L('Zamenjaj', 'Convert')}<small>{st(kR * MRX_PER_RX)} mRX</small></span><b><Ikona k="rx" c="#0b5b31" />{st(kR)} RX</b></button>}
      manjka={<Vrsta ime={rxDanes === 0 ? L('Danes je menjava že polna', 'Today’s conversion is full') : L('Do naslednjega RX', 'To the next RX')} vr={`${L('še', '')} ${st(MRX_PER_RX - (Math.floor(mrx) % MRX_PER_RX))} mRX`} d={(mrx % MRX_PER_RX) / MRX_PER_RX} c="#35d07f" />} />
    <Menjava iz="rx" v="dia" ime={L('RX v diamante', 'RX to diamonds')} tecaj={L('100 RX je 1 diamant', '100 RX is 1 diamond')} max={mD} n={kD} nastavi={setB} vse={vse} opis={dm}
      gumb={<button type="button" className="v-gl s-ceno d-dia" onClick={() => { vDia(kD * RX_PER_DIAMOND, kD); setB(1); }}><span>{L('Zamenjaj', 'Convert')}<small>{st(kD * RX_PER_DIAMOND)} RX</small></span><b><Ikona k="dia" c="#0b4b66" />{st(kD)}</b></button>}
      manjka={<Vrsta ime={L('Do naslednjega diamanta', 'To the next diamond')} vr={`${L('še', '')} ${st(RX_PER_DIAMOND - rx)} RX`} d={rx / RX_PER_DIAMOND} c="#7fd8ff" />} />
    {vNazaj && <Menjava iz="dia" v="rx" ime={L('Diamanti v RX', 'Diamonds to RX')} tecaj={L(`1 diamant je ${RX_ZA_DIAMANT} RX`, `1 diamond is ${RX_ZA_DIAMANT} RX`)} max={mN} n={kN} nastavi={setC} vse={vse} opis={dm}
      gumb={<button type="button" className="v-gl s-ceno" disabled={dela} onClick={() => { setDela(true); void vNazaj(kN).then((ok) => { setDela(false); if (ok) setC(1); }); }}><span>{dela ? L('Menjam …', 'Converting …') : L('Zamenjaj', 'Convert')}<small>{dm(kN)}</small></span><b><Ikona k="rx" />{st(kN * RX_ZA_DIAMANT)} RX</b></button>}
      manjka={<p className="v-m">{L('Nimaš še diamantov.', 'You have no diamonds yet.')}</p>} />}
    <div className="d-kup">
      {dodaj && <button type="button" className="v-gl s-ceno d-dia" onClick={dodaj}><span>{L('Dodaj diamante', 'Add diamonds')}</span><b><Ikona k="dia" />+</b></button>}
      <Gumb zlat ime={L('Porabi v Trgovini', 'Spend in the Shop')} f={trgovina} />
    </div>
    <p className="v-m sr">{L('RX in diamanti veljajo v vseh igrah RAXDEV.', 'RX and diamonds work in every RAXDEV game.')}</p>
    {zgodovina.length > 0 && <details className="v-zgod"><summary>{L('Zadnje menjave', 'Recent conversions')}</summary><ul>{zgodovina.slice(0, 6).map((e) => <li key={e.id}><span>{e.kind === 'rx_to_diamond' ? `${st(e.rxSpent ?? 0)} RX` : `${st(e.mRxSpent)} mRX`}</span><b>{e.kind === 'rx_to_diamond' ? <Bes t={`+${st(e.diamondsMinted ?? 0)} 💎`} /> : `+${st(e.rxMinted)} RX`}</b></li>)}</ul></details>}
    <button type="button" className="v-pov" onClick={() => openEconomyGuide(lang)}>{L('Kako deluje ekonomija?', 'How does the economy work?')}</button>
  </>;
};
