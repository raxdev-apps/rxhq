/* Skupni gradniki oken RXHQ: ikone, gumb s ceno, preklop, vrstica in črta napredka. */
import React from 'react';

const P: Record<string, React.ReactNode> = {
  vas: <><path d="M3 11 12 4l9 7" /><path d="M5.5 9.500V20h13V9.500" /><path d="M10 20v-5.500h4V20" /></>,
  pis: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 7.500h3M13 7.500h3M8 12h3M13 12h3M10 21v-4h4v4" /></>,
  dar: <><rect x="3.500" y="9" width="17" height="11.500" rx="1.500" /><path d="M2.500 9h19M12 9v11.500M12 9C9 9 6.800 7.600 7.300 5.600 7.900 3.400 11 4 12 9c1-5 4.100-5.600 4.700-3.400C17.200 7.600 15 9 12 9" /></>,
  men: <path d="M4 7h16M4 12h16M4 17h16" />, x: <path d="M6 6l12 12M18 6 6 18" />, des: <path d="m9 5 7 7-7 7" />, naz: <path d="M19 12H5.500M11.500 5.500 5 12l6.500 6.500" />, gor: <path d="M12 19V6M6 11.500 12 5.500l6 6" />,
  klj: <><rect x="5" y="10.500" width="14" height="10" rx="2" /><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500" /></>, luna: <path d="M19.500 14.500A8 8 0 1 1 9.500 4.500a6.500 6.500 0 0 0 10 10z" />,
  vre: <><path d="M5 8h14l-1 12.500H6z" /><path d="M9 8V6.500a3 3 0 0 1 6 0V8" /></>, rob: <><rect x="5" y="8" width="14" height="11" rx="3" /><path d="M12 8V4.500M9.500 13h.01M14.500 13h.01M9.500 16.200h5" /></>,
  ska: <><path d="M3.500 8 12 3.500 20.500 8v8.500L12 21l-8.500-4.500z" /><path d="M3.500 8 12 12.500 20.500 8M12 12.500V21" /></>, sir: <path d="M4 20V9l5-3v14M9 20V4l6 3v13M15 20v-9l5 2v7M2.500 20h19" />,
  zob: <><circle cx="12" cy="12" r="3.200" /><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M5.600 18.400l1.800-1.800M16.600 7.400l1.800-1.800" /></>,
  vpr: <><circle cx="12" cy="12" r="9" /><path d="M9.500 9.500a2.600 2.600 0 1 1 3.600 2.400c-.8.400-1.100.900-1.100 1.800M12 17h.01" /></>, dne: <><path d="M6 3.500h9l3.500 3.500v13.500H6z" /><path d="M9 10h6M9 13.500h6M9 17h4" /></>,
  pok: <path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1.200 4.500 3.500 5M17 6h3c0 3-1.200 4.500-3.500 5M12 14v4M8.500 20.500h7M9.500 18h5" />, str: <path d="M13 2.500 5 13.500h6l-1 8 8-11h-6z" />, kl: <path d="m5 12.500 4.500 4.500L19 7.500" />,
  me: <path d="M4 8h13l-3-3M20 16H7l3 3" />, mes: <path d="M3 21h18M5 21V10l6-3v14M11 21V4l8 4v13" />, ura: <><circle cx="12" cy="12" r="8.500" /><path d="M12 7v5l3.500 2" /></>,
  roka: <path d="M8 12V5.500a1.500 1.500 0 0 1 3 0V11m0-1.500V4.500a1.500 1.500 0 0 1 3 0V11m0-4.500a1.500 1.500 0 0 1 3 0V15a6 6 0 0 1-6 6c-3 0-4.500-1.500-6.500-5l-1.200-2.200c-.6-1.200 1-2.300 2-1.300L8 14" />,
  mize: <><circle cx="8" cy="7.500" r="2.500" /><circle cx="16" cy="7.500" r="2.500" /><path d="M3.500 15.500c.4-3 2-4 4.500-4s4 1 4.300 3M12 14.500c.3-2 1.700-3 4-3 2.500 0 4.100 1 4.500 4M3 18.500h18" /></>,
  zarn: <><path d="M9 17.500h6M10 20.500h4" /><path d="M8.500 14.500C6.500 13 5.500 11.200 5.500 9a6.500 6.500 0 0 1 13 0c0 2.200-1 4-3 5.500z" /></>, znac: <><circle cx="12" cy="9" r="5.500" /><path d="m8.500 13.500-1.500 7 5-2.500 5 2.500-1.500-7" /></>,
  cop: <><path d="M4 20c3 0 5-1 5-3.500S6.500 14 6.500 14 4 15 4 20z" /><path d="M8.500 13.500 18 4l2.500 2.500-9.500 9" /></>, hran: <><path d="M4 4h13l3 3v13H4z" /><path d="M8 4v5h8V4M8 20v-6h8v6" /></>, dron: <><path d="M9 11h6v4H9zM4 8h6M14 8h6M7 8v3h10V8" /></>,
};
/* prijatelji: hiša z dvema oknoma */
P.svet = <><path d="M9.500 21 11 9.500h2L14.500 21M7 21h10" /><path d="M9.500 9.500V6L12 3.500 14.500 6v3.500zM6.500 6.500l-3-1M6.500 8.500l-3 1M17.500 6.500l3-1M17.500 8.500l3 1" /></>;
P.dom = <><path d="M5 21V6.500L12 3l7 3.500V21M3 21h18" /><path d="M9 10h.01M15 10h.01M9 14h.01M15 14h.01M10.500 21v-3.500h3V21" /></>;
export const N: React.FC<{ k: string; s?: number; w?: number; c?: string }> = ({ k, s = 22, w = 2, c }) => <svg className="n-ik" viewBox="0 0 24 24" width={s} height={s} aria-hidden="true" focusable="false" fill="none" stroke={c ?? 'currentColor'} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">{P[k]}</svg>;

export const Crta: React.FC<{ d: number; c?: string }> = ({ d, c }) => <div className="v-crta" style={c ? ({ '--c': c } as React.CSSProperties) : undefined}><u style={{ transform: `scaleX(${Math.max(0, Math.min(1, d || 0)).toFixed(4)})` }} /></div>;
/** Ime levo, vrednost desno, pod njima črta. */
export const Vrsta: React.FC<{ ime: React.ReactNode; vr?: React.ReactNode; d?: number; c?: string }> = ({ ime, vr, d, c }) => <div className="v-mat"><span>{ime}</span><span>{vr}</span>{d !== undefined && <Crta d={d} c={c} />}</div>;
/** Velik gumb: dejanje levo, cena desno. `m` ga obarva z barvo materiala, `d` pa na čakajočem gumbu pokaže, koliko je že zbrano. */
export const Gumb: React.FC<{ ime: React.ReactNode; pod?: React.ReactNode; cena?: React.ReactNode; zlat?: boolean; on?: boolean; m?: number; d?: number; f?: () => void }> = ({ ime, pod, cena, zlat, on = true, m, d, f }) => <button type="button" className={`v-gl${zlat ? ' v-zlat' : ''}${cena ? ' s-ceno' : ''}${m !== undefined ? ` g-m${m}` : ''}`} disabled={!on} onClick={f}>{!on && d !== undefined && <u className="g-pol" style={{ transform: `scaleX(${Math.max(0, Math.min(1, d)).toFixed(3)})` }} />}<span>{ime}{pod && <small>{pod}</small>}</span>{cena && <b>{cena}</b>}</button>;
/** Preklop med pogledi enega okna ali vrednostmi nastavitve. */
export const Zav: React.FC<{ l: [string, string, number?][]; k: string; f: (k: string) => void; ime?: string }> = ({ l, k, f, ime }) => <div className="v-preklop" role="group" aria-label={ime} style={{ gridTemplateColumns: `repeat(${l.length},minmax(0,1fr))` }}>{l.map(([id, n, st]) => <button type="button" key={id} aria-pressed={k === id} onClick={() => f(id)}>{n}{st ? <i>{st}</i> : null}</button>)}</div>;
/** Okno na sredini zaslona z leseno ploščo: vrnitev, poročilo robotkov in podobno. */
export const Sredina: React.FC<{ n: string; p?: string; img?: string; ik?: React.ReactNode; zapri: () => void; zapriIme: string; children: React.ReactNode }> = ({ n, p, img, ik, zapri, zapriIme, children }) => <div className="vas-ui v-ozadje" data-rx-keep onClick={(e) => { if (e.target === e.currentTarget) zapri(); }}><section className="v-okno v-sred" role="dialog" aria-modal="true" aria-label={n}><div className={`v-deska${img ? ' z-img' : ''}`}>{img ? <img src={img} alt="" /> : <i>{ik}</i>}<div><h2>{n}</h2>{p && <p>{p}</p>}</div><button type="button" className="v-zapri" aria-label={zapriIme} onClick={zapri}><N k="x" s={24} w={2.6} /></button></div><div className="v-telo">{children}</div></section></div>;
