/* Dnevni ritem robotkov po uri na telefonu: zjutraj in zvečer veliki pomagajo v delavnicah,
   od 9. do 10. ure je sestanek, čez dan delajo v pisarnah. */
export type Del = 'sestanek' | 'pisarne' | 'delavnice';
/** Samo v zasebnem preizkusu: izbrana ura namesto prave (null = prava). */
export const test: { ura: number | null } = { ura: null };
export const ura = () => test.ura ?? new Date().getHours();
/** Zjutraj in zvečer je polovica velikih robotkov v delavnicah, polovica v pisarnah; vsake pol ure se zamenjajo. */
const izmena = () => Math.floor(Date.now() / (test.ura === null ? 18e5 : 6e4));
export const vDelavnici = (i: number) => delDneva() === 'delavnice' && (i + izmena()) % 2 === 0;
export const delDneva = (h = ura()): Del => (h === 9 ? 'sestanek' : h >= 10 && h < 18 ? 'pisarne' : 'delavnice');
