/* RXHQ vas: pravila proizvodnje. Vsaka barva ima svoj material, ravni so brez konca,
   Kovnica dela od 1.000 do 40.000 mRX na uro (RXplaneconomy). Čiste funkcije: brez shrambe, denarnice in izrisa. */
import type { AgentId, Lang } from '../types/bothq';

type Dvoje = { sl: string; en: string };
export interface Robot { id: AgentId; st: number; ime: Dvoje; c: string; x: number; mat: Dvoje; rod: Dvoje; postaja: Dvoje }
const d = (sl: string, en: string): Dvoje => ({ sl, en });
export const ROB: Robot[] = [
  { id: 'scout', st: 1, ime: d('Mojster', 'Craftsman'), c: '#35d07f', x: -15, mat: d('les', 'wood'), rod: d('lesa', 'wood'), postaja: d('Žaga', 'Sawmill') },
  { id: 'oracle', st: 2, ime: d('Arhitekt', 'Architect'), c: '#22c0ad', x: 15, mat: d('opeka', 'brick'), rod: d('opeke', 'brick'), postaja: d('Peč za opeko', 'Brick kiln') },
  { id: 'manager', st: 3, ime: d('Bankir', 'Banker'), c: '#f1b63a', x: -29, mat: d('zlato', 'gold'), rod: d('zlata', 'gold'), postaja: d('Talilnica', 'Smelter') },
  { id: 'closer', st: 4, ime: d('Kreativc', 'Creative'), c: '#a468f5', x: 29, mat: d('barve', 'paint'), rod: d('barv', 'paint'), postaja: d('Mešalnica barv', 'Paint mixer') },
  { id: 'sparky', st: 5, ime: d('Analitik', 'Analyst'), c: '#39b4ea', x: -43, mat: d('steklo', 'glass'), rod: d('stekla', 'glass'), postaja: d('Steklarska peč', 'Glass furnace') },
  { id: 'creator', st: 6, ime: d('Inženir', 'Engineer'), c: '#ff7f3f', x: 43, mat: d('jeklo', 'steel'), rod: d('jekla', 'steel'), postaja: d('Kovačija', 'Forge') },
];
/** Polno ime: Bankir RXDEV3 */
export const polno = (i: number, l: Lang) => `${ROB[i].ime[l]} RXDEV${ROB[i].st}`;
export const N = 6;
/** Na tem nivoju pisarne dobi robotek prvega malega robotka. */
export const ODPRE = 3;
/** Sef Kovnice drži toliko ur. */
export const SEF = 8;

export interface Narocilo { id: string; b: number[]; kol: number[] }
export interface Mesto { dan: string; post: number }
export interface Stanje {
  v: 1;
  /** Čas zadnjega obračuna (ms). */
  zadnjic: number;
  sef: number;
  mat: number[];
  /** Nivo pisarne: 0 = robotek še spi. */
  pis: number[];
  /** Raven postaje v vasi. */
  post: number[];
  kov: number;
  /** Širitev: stolpnica, tovarna robotkov, kampus. */
  sir: number[];
  nar: { dan: string; opr: number; naslednje: number; l: Narocilo[] };
  /** Trajni dodatek iz trgovine (1 = brez). Nastavi ga igra ob zagonu. */
  dod: number;
  /** Končana mesta (raven 100). */
  mesta: Mesto[];
}

const osn = (n: number) => 1200 * n * Math.pow(2, Math.floor(n / 25));
const cakaj = (n: number) => (4 * Math.pow(n, 1.6)) / 3600;
/** Vsaka raven Kovnice toliko pospeši vse postaje. */
export const KOV_BONUS = 0.25;
const vsota = (a: number[]) => a.reduce((x, y) => x + y, 0);

export const krog = (t: Stanje) => t.mesta.length;
export const KOV_MAX = 100, NOVO_GEMS = 300, TEMELJ = 20_000;
export const mnoz = (t: Stanje) => (1 + KOV_BONUS * t.kov) * (1 + 0.3 * krog(t)) * (1 + 0.05 * vsota(t.sir)) * t.dod;
/** Materiala na uro (brez Turbo). */
export const proizv = (t: Stanje, i: number) => (t.post[i] ? osn(t.post[i]) * mnoz(t) : 0);
export const cenaP = (n: number) => Math.max(2, Math.ceil(osn(n) * cakaj(n)));
export const cenaPis = (l: number) => (l === 1 ? 15 : l === 2 ? 35 : 40 * l * l);
export const ODKLEP = [0, 20_000, 120_000, 400_000, 1_200_000, 3_000_000];
export const maxP = (t: Stanje, i: number) => Math.max(0, t.pis[i] - ODPRE + 1) * 25;
export const barv = (t: Stanje) => t.post.filter((n) => n > 0).length;
export const mrxRaven = (k: number) => (k < 10 ? 1000 + 900 * k : k < 50 ? 10_000 + 375 * (k - 10) : 25_000 + 300 * (Math.min(KOV_MAX, k) - 50));
export const mrxUra = (t: Stanje) => Math.round(Math.max(krog(t) ? TEMELJ : 0, mrxRaven(t.kov)) * (1 + 0.05 * Math.min(5, krog(t))));
/** Napolnjenost skladišča: 1 = dovolj za naslednjo raven Kovnice. */
export const zaloga = (t: Stanje, i: number) => (t.post[i] ? Math.min(1, t.mat[i] / cenaK(t.kov)) : 0);
export const kovBarv = (t: Stanje) => Math.min(N, t.kov + 1);
export const cenaK = (k: number) => { const n = 13 * k + 12; return Math.ceil(osn(n) * cakaj(n) * 6); };
export const lahkoK = (t: Stanje) => t.kov < KOV_MAX && barv(t) >= kovBarv(t) && t.post.every((n, i) => !n || t.mat[i] >= cenaK(t.kov));
export const sefMax = (t: Stanje) => SEF * mrxUra(t);

export const nova = (): Stanje => ({
  v: 1, zadnjic: Date.now(), sef: 0, mat: Array(N).fill(0), pis: [1, 0, 0, 0, 0, 0], post: Array(N).fill(0), kov: 0,
  sir: [0, 0, 0], nar: { dan: '', opr: 0, naslednje: 0, l: [] }, dod: 1, mesta: [],
});

/** Shranjeno stanje, očiščeno napačnih vrednosti. */
export function preberi(raw: unknown): Stanje {
  const o = raw as Partial<Stanje> | null, z = nova();
  if (!o || typeof o !== 'object' || o.v !== 1) return z;
  const st = (a: unknown, i: number, m = 0) => { const x = Array.isArray(a) ? Number(a[i]) : 0; return Number.isFinite(x) ? Math.max(m, x) : m; };
  const c = (x: unknown) => { const n = Number(x); return Number.isFinite(n) && n > 0 ? n : 0; };
  z.mat = z.mat.map((_, i) => st(o.mat, i));
  z.pis = z.pis.map((_, i) => Math.floor(st(o.pis, i, i ? 0 : 1)));
  z.post = z.post.map((_, i) => Math.floor(st(o.post, i)));
  z.sir = z.sir.map((_, i) => Math.floor(st(o.sir, i)));
  z.kov = Math.min(KOV_MAX, Math.floor(c(o.kov)));
  if (Array.isArray(o.mesta)) z.mesta = o.mesta.filter((q) => q && typeof q === 'object').map((q) => ({ dan: String(q.dan || ''), post: c(q.post) })); z.sef = c(o.sef);
  z.zadnjic = c(o.zadnjic) ? Math.min(Date.now(), c(o.zadnjic)) : Date.now();
  if (o.nar && Array.isArray(o.nar.l)) z.nar = { dan: String(o.nar.dan || ''), opr: c(o.nar.opr), naslednje: c(o.nar.naslednje), l: o.nar.l.filter((q) => Array.isArray(q?.b) && Array.isArray(q?.kol)).slice(0, 3) };
  return z;
}

export function teci(t: Stanje, ure: number, turbo = 1) {
  for (let i = 0; i < N; i++) t.mat[i] += proizv(t, i) * ure * turbo;
  t.sef = Math.min(Math.max(t.sef, sefMax(t)), t.sef + mrxUra(t) * ure);
}
/** Obračun do zdaj. Turbo šteje samo do svojega konca, odsotnost največ 30 dni. */
export function obracunaj(t: Stanje, zdaj: number, turboDo: number | null) {
  const od = Math.max(t.zadnjic, zdaj - 30 * 864e5);
  if (zdaj <= od) { t.zadnjic = Math.min(t.zadnjic, zdaj); return; }
  const m = Math.min(zdaj, Math.max(od, turboDo ?? 0));
  if (m > od) teci(t, (m - od) / 36e5, 2);
  if (zdaj > m) teci(t, (zdaj - m) / 36e5);
  t.zadnjic = zdaj;
}
export function poberi(t: Stanje) { const k = Math.floor(t.sef); t.sef -= k; return k; }

/** Zbudi robotka z materialom prejšnjega. */
export const lahkoZbudi = (t: Stanje, i: number) => i > 0 && !t.pis[i] && t.post[i - 1] > 0 && t.mat[i - 1] >= ODKLEP[i];
export function zbudi(t: Stanje, i: number) { if (!lahkoZbudi(t, i)) return false; t.mat[i - 1] -= ODKLEP[i]; t.pis[i] = 1; return true; }
/** Višji nivo pisarne; ceno v mRX poravna igra. */
export function dvigniPis(t: Stanje, i: number) { t.pis[i]++; if (t.pis[i] >= ODPRE && !t.post[i]) { t.post[i] = 1; return true; } return false; }

/** Koliko ravni in za koliko: do `kol`, kolikor zmore material in dovoli pisarna. */
export function nakup(t: Stanje, i: number, kol: number) {
  let n = t.post[i], c = 0, k = 0; const m = maxP(t, i);
  while (k < kol && n < m) { const a = cenaP(n); if (k && c + a > t.mat[i]) break; c += a; n++; k++; }
  return { k, c, ok: k > 0 && c <= t.mat[i] };
}
export function postaja(t: Stanje, i: number, kol: number) { const q = nakup(t, i, kol); if (!q.ok) return 0; t.mat[i] -= q.c; t.post[i] += q.k; return q.k; }
export function kovnica(t: Stanje) { if (!lahkoK(t)) return false; const c = cenaK(t.kov); t.post.forEach((n, i) => { if (n) t.mat[i] -= c; }); t.kov++; return true; }

/** Novo mesto: vas, pisarne, Kovnica in zaloge gredo na začetek; mesto ostane kot maketa. */
export const lahkoMesto = (t: Stanje) => t.kov >= KOV_MAX;
export function novoMesto(t: Stanje, dan: string) {
  if (!lahkoMesto(t)) return false;
  const mesta = [...t.mesta, { dan, post: Math.max(...t.post) }], dod = t.dod, z = nova();
  Object.assign(t, z, { mesta, dod, nar: { ...z.nar, dan: t.nar.dan, opr: t.nar.opr } });
  return true;
}
export const POKRAJINE = [d('Zelena dolina', 'Green valley'), d('Morje', 'Seaside'), d('Sneg', 'Snow'), d('Puščava', 'Desert'), d('Jesen', 'Autumn')];
export const pokrajina = (t: Stanje) => krog(t) % POKRAJINE.length;

/** Darilo v materialu: toliko minut proizvodnje vseh budnih barv. Vrne dobljeno po barvah. */
export function darilo(t: Stanje, min: number, samo?: number) {
  return t.post.map((n, i) => { if (!n || (samo !== undefined && samo !== i)) return 0; const k = Math.max(20, Math.round((proizv(t, i) * min) / 60)); t.mat[i] += k; return k; });
}

/* Naročila: največ 8 na dan, vsako 10.000 mRX. */
export const NAR_DAN = 8, NAR_MRX = 10_000, NAR_RXP = 20;
export function osveziNarocila(t: Stanje, dan: string, zdaj: number, rnd = Math.random) {
  const n = t.nar; if (n.dan !== dan) { n.dan = dan; n.opr = 0; n.naslednje = 0; }
  const budne = t.post.map((p, i) => (p ? i : -1)).filter((i) => i >= 0); if (!budne.length) return;
  while (n.l.length < 3 && n.opr + n.l.length < NAR_DAN && zdaj >= n.naslednje) {
    const b = [...budne].sort(() => rnd() - 0.5).slice(0, Math.min(budne.length, 1 + Math.floor(rnd() * 2)));
    n.l.push({ id: `${zdaj}-${n.l.length}-${Math.floor(rnd() * 1e6)}`, b, kol: b.map((i) => zaokrozi(Math.max(60, proizv(t, i) * (0.25 + rnd() * 0.25)))) });
  }
}
const zaokrozi = (x: number) => { const p = Math.pow(10, Math.max(1, Math.floor(Math.log10(x)) - 1)); return Math.ceil(x / p) * p; };
export const lahkoNar = (t: Stanje, o: Narocilo) => o.b.every((i, k) => t.mat[i] >= o.kol[k]);
export function oddaj(t: Stanje, id: string, zdaj: number) {
  const o = t.nar.l.find((x) => x.id === id); if (!o || !lahkoNar(t, o) || t.nar.opr >= NAR_DAN) return false;
  o.b.forEach((i, k) => { t.mat[i] -= o.kol[k]; }); t.nar.l = t.nar.l.filter((x) => x !== o); t.nar.opr++; t.nar.naslednje = zdaj + 20 * 60_000; return true;
}

/* Širitev, ko dela vseh šest barv: vsaka raven +5 % materiala, brez konca. */
export const SIR = [d('Stolpnica', 'Skyscraper'), d('Tovarna robotkov', 'Robot factory'), d('Podatkovni kampus', 'Data campus')];
export const cenaS = (t: Stanje, s: number) => cenaK(4 + t.sir[s] * 3 + s);
export const lahkoS = (t: Stanje, s: number) => barv(t) === N && t.mat.every((m) => m >= cenaS(t, s));
export function siri(t: Stanje, s: number) { if (!lahkoS(t, s)) return false; const c = cenaS(t, s); t.mat = t.mat.map((m) => m - c); t.sir[s]++; return true; }

export type Kam = 'pis' | 'post' | 'kov' | 'sef' | 'men' | 'mesto';
export interface Cilj { txt: string; d: number; kam: Kam; i: number }
/** Naslednji koristen korak, ki ga igra pokaže igralcu. */
export function cilj(t: Stanje, mrx: number, lang: Lang): Cilj {
  const sl = lang === 'sl';
  const plac = (i: number, txt: string): Cilj => {
    const c = cenaPis(t.pis[i]);
    return mrx < c && mrx + t.sef >= c ? { txt: sl ? 'Poberi mRX iz Kovnice' : 'Collect mRX from the Mint', d: 1, kam: 'sef', i: 6 } : { txt, d: Math.min(1, (mrx + t.sef) / c), kam: 'pis', i };
  };
  const polna = (i: number) => (sl ? `${ROB[i].ime.sl} v pisarni na nivo ${t.pis[i] + 1}, da postaja raste naprej` : `${ROB[i].ime.en}'s office to level ${t.pis[i] + 1} so the station can grow`);
  const naRaven = (i: number, n: number) => (sl ? `${ROB[i].postaja.sl} na raven ${n}` : `${ROB[i].postaja.en} to level ${n}`);
  if (t.post[0] >= 10 && lahkoK(t) && t.pis.every((p, i) => !p || t.post[i])) return { txt: sl ? `Skladišča so polna: nadgradi Kovnico na raven ${t.kov + 1}` : `The warehouses are full: upgrade the Mint to level ${t.kov + 1}`, d: 1, kam: 'kov', i: 6 };
  for (let i = 0; i < N; i++) {
    const r = ROB[i];
    if (t.pis[i] && t.pis[i] < ODPRE) return plac(i, sl ? `${r.ime.sl} v pisarni na nivo ${ODPRE}, da dobi malega robotka` : `${r.ime.en}'s office to level ${ODPRE} to get a mini robot`);
    if (t.post[i] && t.post[i] < 10) return { txt: naRaven(i, 10), d: t.post[i] / 10, kam: 'post', i };
    if (i === 0 && t.kov === 0 && t.post[0] >= 12) return { txt: sl ? `Prva nadgradnja Kovnice: ${st(cenaK(0), lang)} lesa` : `First Mint upgrade: ${st(cenaK(0), lang)} wood`, d: Math.min(1, t.mat[0] / cenaK(0)), kam: 'kov', i: 6 };
    if (!t.pis[i] && i) {
      const p = i - 1, mej = 20 + 5 * i;
      if (t.mat[p] >= ODKLEP[i] * 0.4 || t.post[p] >= mej) return { txt: sl ? `Zberi ${st(ODKLEP[i], lang)} ${ROB[p].rod.sl} in zbudi robotka: ${r.ime.sl}` : `Collect ${st(ODKLEP[i], lang)} ${ROB[p].rod.en} and wake up ${r.ime.en}`, d: Math.min(1, t.mat[p] / ODKLEP[i]), kam: 'pis', i };
      return t.post[p] >= maxP(t, p) ? plac(p, polna(p)) : { txt: naRaven(p, mej), d: t.post[p] / mej, kam: 'post', i: p };
    }
  }
  if (lahkoMesto(t)) return { txt: sl ? 'Mesto je dokončano! Poglej, kaj prinese Novo mesto' : 'The city is complete! See what a New city brings', d: 1, kam: 'mesto', i: 0 };
  const f = t.post.findIndex((n, i) => n >= maxP(t, i)); if (f >= 0) return plac(f, polna(f));
  const c = cenaK(t.kov), dl = Math.min(...t.mat.map((m) => Math.min(1, m / c)));
  if (dl > 0.35) return { txt: sl ? `Napolni skladišča za Kovnico raven ${t.kov + 1}` : `Fill the warehouses for Mint level ${t.kov + 1}`, d: dl, kam: 'kov', i: 6 };
  let s = 0; t.post.forEach((n, i) => { if (n < t.post[s]) s = i; });
  return { txt: naRaven(s, (Math.floor(t.post[s] / 25) + 1) * 25) + (sl ? ': dvojna proizvodnja' : ': double output'), d: (t.post[s] % 25) / 25, kam: 'post', i: s };
}

/* Zapis števil in časa */
const E: Record<Lang, string[]> = { sl: ['', ' tisoč', ' mio', ' mrd', ' bio', ' bil', ' tri', ' trl'], en: ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx'] };
export const lok = (l: Lang) => (l === 'sl' ? 'sl-SI' : 'en-US');
export function st(n: number, l: Lang, kratko = false): string {
  if (n < 1e4) return Math.floor(n).toLocaleString(lok(l), { useGrouping: 'always' as never }); let i = 0;
  while (n >= 1000) { n /= 1000; i++; }
  // za velikimi imeni sledijo oznake aa, ab, ac ...
  const kon = i < 8 ? E[l][i] : ' ' + String.fromCharCode(97 + (Math.floor((i - 8) / 26) % 26), 97 + ((i - 8) % 26));
  const m = n < (kratko ? 10 : 100) ? 10 : 1; return (Math.floor(n * m) / m).toLocaleString(lok(l), { maximumFractionDigits: 1 }) + kon;
}
export function cas(ure: number, l: Lang): string {
  const s = ure * 3600; if (!Number.isFinite(s)) return '…';
  return s < 60 ? Math.max(1, Math.ceil(s)) + ' s' : s < 5400 ? Math.round(s / 60) + ' min' : ure < 48 ? ure.toLocaleString(lok(l), { maximumFractionDigits: 1 }) + ' h' : Math.round(ure / 24) + (l === 'sl' ? ' dni' : ' days');
}
