/* Skupni znaki denarja RAXDEV: srebrno-zlat mRX, zlat RX z brušenimi kamni in moder diamant. Vrtijo se sami (WebP), brez ozadja.
   Izvirniki so v raxdev-apps.github.io/assets/rx-cloud/znaki/ za vse igre. Kdor ima izklopljene animacije, vidi mirne. */
import mrx from '../assets/znaki/mrx.webp';
import rx from '../assets/znaki/rx.webp';
import dia from '../assets/znaki/dia.webp';
import mrxM from '../assets/znaki/mrx-mir.webp';
import rxM from '../assets/znaki/rx-mir.webp';
import diaM from '../assets/znaki/dia-mir.webp';
import m0 from '../assets/znaki/m0.webp';
import m1 from '../assets/znaki/m1.webp';
import m2 from '../assets/znaki/m2.webp';
import m3 from '../assets/znaki/m3.webp';
import m4 from '../assets/znaki/m4.webp';
import m5 from '../assets/znaki/m5.webp';
/** Plačilni kovanci materialov po vrsti robotkov: les, opeka, jeklo, barve, steklo, zlato. */
export const MATERIAL = [m0, m1, m2, m3, m4, m5];
const mir = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export const ZNAKI: Record<string, string> = mir ? { mrx: mrxM, rx: rxM, dia: diaM } : { mrx, rx, dia };
