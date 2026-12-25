/* Skupni znaki denarja RAXDEV: srebrn kovanec M (mRX), zlat kovanec RX, oba z zelenim emajlom, in brušen diamant.
   Iste slike so v raxdev-apps.github.io/assets/rx-cloud/znaki/ (160 in 512 točk) za vse druge igre. */
import mrx from '../assets/znaki/mrx.webp';
import rx from '../assets/znaki/rx.webp';
import dia from '../assets/znaki/dia.webp';
import m0 from '../assets/znaki/m0.webp';
import m1 from '../assets/znaki/m1.webp';
import m2 from '../assets/znaki/m2.webp';
import m3 from '../assets/znaki/m3.webp';
import m4 from '../assets/znaki/m4.webp';
import m5 from '../assets/znaki/m5.webp';
/** Plačilni kovanci materialov po vrsti robotkov: les, opeka, jeklo, barve, steklo, zlato. */
export const MATERIAL = [m0, m1, m2, m3, m4, m5];
export const ZNAKI: Record<string, string> = { mrx, rx, dia };
