/* Ikone materialov in denarja: ena barva, svetla in temna ploskev, da so ostre tudi pri 18 pikah. */
import React from 'react';

const B = '#fff', C = '#04110c';
const RISBE: Record<string, React.ReactNode> = {
  // trije hlodi z letnicami
  les: <>{[[7, 16.2], [17, 16.2], [12, 7.8]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="4.9" fill="currentColor" /><circle cx={x} cy={y} r="3.3" fill={B} opacity=".55" /><circle cx={x} cy={y} r="1.5" fill="currentColor" /></g>)}</>,
  // zidak s tremi vrstami
  opeka: <><g fill="currentColor"><rect x="2" y="4" width="12" height="4.8" rx="1.2" /><rect x="15.2" y="4" width="6.8" height="4.8" rx="1.2" /><rect x="2" y="10" width="6.8" height="4.8" rx="1.2" /><rect x="10" y="10" width="12" height="4.8" rx="1.2" /><rect x="2" y="16" width="12" height="4.8" rx="1.2" /><rect x="15.2" y="16" width="6.8" height="4.8" rx="1.2" /></g><g fill={B} opacity=".5"><rect x="3" y="4.7" width="10" height="1.3" rx=".6" /><rect x="11" y="10.7" width="10" height="1.3" rx=".6" /><rect x="3" y="16.7" width="10" height="1.3" rx=".6" /></g></>,
  // tri zlate palice
  zlato: <>{['M8.7 4h6.6l2.2 7H6.5z', 'M3.7 12.6h5.6l2.2 7.4H1.5z', 'M14.7 12.6h5.6l2.2 7.4h-10z'].map((d) => <path key={d} d={d} fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" />)}<g fill={B} opacity=".6"><path d="M9.2 5h5.6l.6 2H8.6z" /><path d="M4.2 13.6h4.6l.6 2H3.6z" /><path d="M15.2 13.6h4.6l.6 2h-5.8z" /></g></>,
  // vedro z razlito barvo
  barve: <><path d="M6 8.5C6 1.6 18 1.6 18 8.5" fill="none" stroke={B} strokeOpacity=".75" strokeWidth="1.6" /><path d="M4 8.5h16l-1.5 11.2c-.2 1.3-3 2.3-6.5 2.3s-6.3-1-6.5-2.3z" fill="currentColor" /><ellipse cx="12" cy="8.7" rx="8" ry="2.7" fill={B} opacity=".6" /><path d="M7 9.5h4v5.2a2 2 0 0 1-4 0z" fill={B} opacity=".6" /></>,
  // steklena plošča z odsevom
  steklo: <><rect x="3.5" y="3" width="17" height="18" rx="2.5" fill="currentColor" opacity=".45" /><rect x="3.5" y="3" width="17" height="18" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.9" /><path d="M7 14.5 15 6.5M9.5 17.5l8-8" stroke={B} strokeWidth="2" strokeLinecap="round" opacity=".9" /></>,
  // jekleni nosilec v prostoru
  jeklo: <><path d="M3 4h14v4h-4.5v8H17v4H3v-4h4.5V8H3z" fill="currentColor" stroke="currentColor" strokeWidth=".8" strokeLinejoin="round" /><path d="m17 4 4-1.5v4L17 8zM17 16l4-1.5v4L17 20zM12.5 8H17l2-.7v1.2L14.8 10v5.3L17 16h-4.5z" fill="currentColor" /><path d="m17 4 4-1.5v4L17 8zM17 16l4-1.5v4L17 20zM12.5 8h2.3v8h-2.3z" fill={C} opacity=".4" /><path d="M3.5 4.4h13v1.2h-13zM3.5 16.4h13v1.2h-13z" fill={B} opacity=".55" /></>,
  mrx: <><circle cx="12" cy="12" r="9.5" fill="currentColor" /><circle cx="12" cy="12" r="6.8" fill="none" stroke={C} strokeOpacity=".35" strokeWidth="1.5" /><path d="M8.5 15.2V9.3l3.5 3.6 3.5-3.6v5.9" fill="none" stroke={C} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></>,
  rx: <><path d="m12 1.8 9 5.1v10.2l-9 5.1-9-5.1V6.9z" fill="currentColor" /><path d="m12 1.8 9 5.1-9 5.1-9-5.1z" fill={B} opacity=".45" /><path d="m12 12 9-5.1v10.2l-9 5.1z" fill={C} opacity=".28" /></>,
  dia: <><path d="M6.5 3.5h11l4.5 6-10 11.5-10-11.5z" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" /><path d="M6.5 3.5h11L15.5 9.5h-7z" fill={B} opacity=".6" /><path d="M8.5 9.5h7L12 21z" fill={B} opacity=".3" /><path d="M15.5 9.5H22L12 21z" fill={C} opacity=".22" /></>,
};
const MATERIALI = ['les', 'opeka', 'zlato', 'barve', 'steklo', 'jeklo'];
/** Ikona po imenu ali po številki robotka (0 do 5). */
export const Ikona = ({ k, c }: { k: number | string; c?: string }) => <svg className="v-ik" viewBox="0 0 24 24" aria-hidden="true" focusable="false" style={c ? { color: c } : undefined}>{RISBE[typeof k === 'number' ? MATERIALI[k] : k]}</svg>;
