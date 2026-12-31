/* Izdelki, ki jih dela linija: samo pravi izdelki s portala RAXDEV (assets/linija, iz catalog.json). */
import SEZNAM from '../assets/linija/izdelki.json';
import { skupina } from './pravila';
import type { Lang } from '../types/bothq';
export const IZDELKI = SEZNAM as { id: string; ime: string | { sl: string; en: string } }[];
/** Kateri izdelek je v škatli številka n: po dvanajst enakih, nato naslednji; v 16 skupinah pridejo na vrsto vsi. */
export const izdelek = (n: number) => (skupina(Math.max(0, n)) * 5) % IZDELKI.length;
export const izdelekId = (n: number) => IZDELKI[izdelek(n)].id;
export const imeIzdelka = (i: number, l: Lang) => { const x = IZDELKI[i].ime; return typeof x === 'string' ? x : x[l] || x.sl; };
/** Animata se je prej imenovala RAKAGAME; ID ostane, ker so pod njim shranjene zbrane škatle. */
export const stranIzdelka = (id: string) => `https://raxdevlab.com/izdelki/${id === 'rakagame' ? 'animata' : id}/`;
