import React, { useEffect } from 'react';
import { CircleHelp, X } from 'lucide-react';
import { MRX_PER_RX, RX_PER_DIAMOND } from '../data/economyV2';
import { openEconomyGuide } from '../utils/economyGuide';
import type { ExchangeLedgerEntry, Lang } from '../types/bothq';

interface RxExchangeModalProps {
  lang: Lang;
  mRxCoins: number;
  rxCoins: number;
  gems: number;
  /** Tiho varovalo: pokaže se samo, če je res skoraj doseženo. null = ni meje. */
  rxLeftToday: number | null;
  totalRxMinted: number;
  history: ExchangeLedgerEntry[];
  onConvertMrxToRx: (rxAmount: number) => void;
  onConvertRxToDiamonds: (rxCost: number, diamonds: number) => void;
  onClose: () => void;
}

/** Menjalnica: mRX → RX → 💎, vedno po istem tečaju. */
export const RxExchangeModal: React.FC<RxExchangeModalProps> = ({
  lang, mRxCoins, rxCoins, gems, rxLeftToday, history, onConvertMrxToRx, onConvertRxToDiamonds, onClose,
}) => {
  const sl = lang === 'sl', L = (a: string, b: string) => (sl ? a : b);
  const st = (n: number) => Math.floor(n).toLocaleString(sl ? 'sl-SI' : 'en-US', { useGrouping: 'always' as never });
  const moznihRx = Math.max(0, Math.min(Math.floor(mRxCoins / MRX_PER_RX), rxLeftToday ?? Infinity));
  const moznihD = Math.floor(rxCoins / RX_PER_DIAMOND);
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [onClose]);

  const korak = (st1: { naslov: string; tecaj: string; imas: string; do: number; doTxt: string; moznih: number; enota: string; koliko: number[]; f: (n: number) => void; barva: string; tar?: string }) => (
    <section className="v-menj" style={{ '--c': st1.barva } as React.CSSProperties}>
      <div className="v-menj-g"><h3>{st1.naslov}</h3><span>{st1.tecaj}</span></div>
      <div className="v-mat"><span>{L('Imaš', 'You have')} {st1.imas}</span><span>{st1.doTxt}</span><div className="v-crta"><u style={{ transform: `scaleX(${Math.min(1, st1.do)})` }} /></div></div>
      <button type="button" className="v-gl" disabled={st1.moznih < 1} data-rxtarget={st1.tar} onClick={() => st1.f(st1.moznih)}>
        {st1.moznih < 1 ? L('Še malo in bo dovolj', 'Almost enough') : `${L('Zamenjaj vse v', 'Convert all to')} ${st(st1.moznih)} ${st1.enota}`}
      </button>
      <div className="v-kol">{st1.koliko.map((n) => <button type="button" key={n} disabled={st1.moznih < n} onClick={() => st1.f(n)}>+{n} {st1.enota}</button>)}</div>
    </section>
  );

  return (
    <div className="vas-ui v-menj-ozadje" role="dialog" aria-modal="true" aria-label={L('Menjalnica', 'Exchange')} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div data-rxsection="exchange" className="v-menj-okno">
        <button type="button" className="v-zapri" onClick={onClose} aria-label={L('Zapri', 'Close')}><X className="w-5 h-5" style={{ margin: 'auto' }} /></button>
        <h2>{L('Menjalnica', 'Exchange')}</h2>
        <p>{L('RX in 💎 veljajo v vseh igrah RAXDEV. Tečaj je vedno enak.', 'RX and 💎 work in every RAXDEV game. The rate never changes.')}</p>
        {korak({
          naslov: 'mRX → RX', tecaj: L('1.000 mRX = 1 RX', '1,000 mRX = 1 RX'), imas: `${st(mRxCoins)} mRX`, do: moznihRx ? 1 : (mRxCoins % MRX_PER_RX) / MRX_PER_RX,
          doTxt: moznihRx ? '' : `${L('še', 'need')} ${st(MRX_PER_RX - (Math.floor(mRxCoins) % MRX_PER_RX))} mRX`, moznih: moznihRx, enota: 'RX', koliko: [1, 10, 100], f: onConvertMrxToRx, barva: '#35d07f', tar: 'mint',
        })}
        {rxLeftToday !== null && rxLeftToday < 100 && <p className="v-m">{L(`Danes lahko zamenjaš še ${rxLeftToday} RX.`, `You can convert ${rxLeftToday} more RX today.`)}</p>}
        {korak({
          naslov: 'RX → 💎', tecaj: '100 RX = 1 💎', imas: `${st(rxCoins)} RX`, do: moznihD ? 1 : rxCoins / RX_PER_DIAMOND,
          doTxt: moznihD ? '' : `${L('še', 'need')} ${st(RX_PER_DIAMOND - rxCoins)} RX`, moznih: moznihD, enota: '💎', koliko: [1, 5, 10], f: (n) => onConvertRxToDiamonds(n * RX_PER_DIAMOND, n), barva: '#7fd8ff',
        })}
        <p className="v-m">{L(`Imaš ${st(gems)} 💎. Nazaj v RX se ne zamenjajo.`, `You have ${st(gems)} 💎. They can't be turned back into RX.`)}</p>
        {history.length > 0 && <details className="v-zgod"><summary>{L('Zadnje menjave', 'Recent conversions')}</summary><ul>{history.slice(0, 6).map((e) => (
          <li key={e.id}><span>{e.kind === 'rx_to_diamond' ? `${st(e.rxSpent ?? 0)} RX` : `${st(e.mRxSpent)} mRX`}</span><b>{e.kind === 'rx_to_diamond' ? `+${st(e.diamondsMinted ?? 0)} 💎` : `+${st(e.rxMinted)} RX`}</b></li>))}</ul></details>}
        <button type="button" className="v-dr" onClick={() => openEconomyGuide(lang)}><CircleHelp className="w-4 h-4 inline mr-2" />{L('Kako deluje ekonomija?', 'How does the economy work?')}</button>
      </div>
    </div>
  );
};
