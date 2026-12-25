/* Pot po oknih: vsako okno, odprto iz drugega okna, ima korak nazaj. Živi zunaj Reacta, da preživi tudi obisk RX Portala ali 3D studia. */
import type { Okno } from './VasUI';
import type { Pogled } from './Vas3D';

export interface Korak { p: Pogled; o: NonNullable<Okno>; zav: string; y: number }
export const pot: { l: Korak[]; /** okno, v katero se vrnemo, ko se zapre veliko okno */ drzi: { p: Pogled; o: NonNullable<Okno> } | null } = { l: [], drzi: null };
const isto = (a: { o: NonNullable<Okno> }, o: NonNullable<Okno>) => a.o.v === o.v && a.o.i === o.i;

/** Prehod iz okna v okno. Med robotki iste vrste se pot ne daljša; če gre igralec sam v prejšnje okno, se pot skrajša. */
export function korakNaprej(prej: Korak, o: NonNullable<Okno>) {
  if (prej.o.v === o.v) return;
  const vrh = pot.l[pot.l.length - 1];
  if (vrh && isto(vrh, o)) { pot.l.pop(); return; }
  pot.l = [...pot.l.filter((k) => !isto(k, o)), prej].slice(-8);
}
