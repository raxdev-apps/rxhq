/* Dnevni ritem robotkov po uri na telefonu: zjutraj in zvečer veliki pomagajo v delavnicah,
   od 9. do 10. ure je sestanek, čez dan delajo v pisarnah. */
export type Del = 'sestanek' | 'pisarne' | 'delavnice';
/** Samo v zasebnem preizkusu: izbrana ura namesto prave (null = prava). */
export const test: { ura: number | null } = { ura: null };
export const ura = () => test.ura ?? new Date().getHours();
/** Ura z minutami, da se svetloba spreminja zvezno. */
export const uraTocna = () => { if (test.ura !== null) return test.ura; const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
/** Sončni vzhod in zahod za današnji dan (naša zemljepisna širina, poletni čas upoštevan). */
export function sonce(d = new Date()) {
  const n = (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5, r = Math.PI / 180, f = 46 * r, s = -23.44 * r * Math.cos((2 * Math.PI * (n + 10)) / 365);
  const h = Math.acos(Math.max(-1, Math.min(1, (Math.sin(-0.833 * r) - Math.sin(f) * Math.sin(s)) / (Math.cos(f) * Math.cos(s))))) / r / 15, z = (m: number) => new Date(d.getFullYear(), m, 1).getTimezoneOffset(), poldne = 12.05 + (d.getTimezoneOffset() < Math.max(z(0), z(6)) ? 1 : 0);
  return { vzhod: poldne - h, zahod: poldne + h };
}
/** Zjutraj in zvečer je polovica velikih robotkov v delavnicah, polovica v pisarnah; vsake pol ure se zamenjajo. */
const izmena = () => Math.floor(Date.now() / (test.ura === null ? 18e5 : 6e4));
export const vDelavnici = (i: number) => delDneva() === 'delavnice' && (i + izmena()) % 2 === 0;
export const delDneva = (h = ura()): Del => (h === 9 ? 'sestanek' : h >= 10 && h < 18 ? 'pisarne' : 'delavnice');
