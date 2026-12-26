/* RXHQ vas: pravila proizvodnje. Vsaka barva ima svoj material, ravni so brez konca,
   Kovnica dela od 1.000 do 40.000 mRX na uro (RXplaneconomy). Čiste funkcije: brez shrambe, denarnice in izrisa. */
import type { AgentId, Lang } from '../types/bothq';

type Dvoje = { sl: string; en: string };
export interface Robot { id: AgentId; st: number; ime: Dvoje; c: string; x: number; mat: Dvoje; rod: Dvoje; postaja: Dvoje }
const d = (sl: string, en: string): Dvoje => ({ sl, en });
export const ROB: Robot[] = [
  { id: 'scout', st: 1, ime: d('Mojster', 'Craftsman'), c: '#35d07f', x: -15, mat: d('les', 'wood'), rod: d('lesa', 'wood'), postaja: d('Žaga', 'Sawmill') },
  { id: 'oracle', st: 2, ime: d('Arhitekt', 'Architect'), c: '#e23d45', x: -29, mat: d('opeka', 'brick'), rod: d('opeke', 'brick'), postaja: d('Peč za opeko', 'Brick kiln') },
  { id: 'creator', st: 3, ime: d('Inženir', 'Engineer'), c: '#3d9bf5', x: -43, mat: d('jeklo', 'steel'), rod: d('jekla', 'steel'), postaja: d('Kovačija', 'Forge') },
  { id: 'closer', st: 4, ime: d('Kreativc', 'Creative'), c: '#ff7f3f', x: 15, mat: d('barve', 'paint'), rod: d('barv', 'paint'), postaja: d('Mešalnica barv', 'Paint mixer') },
  { id: 'sparky', st: 5, ime: d('Analitik', 'Analyst'), c: '#a468f5', x: 29, mat: d('steklo', 'glass'), rod: d('stekla', 'glass'), postaja: d('Steklarska peč', 'Glass furnace') },
  { id: 'manager', st: 6, ime: d('Bankir', 'Banker'), c: '#f1b63a', x: 43, mat: d('zlato', 'gold'), rod: d('zlata', 'gold'), postaja: d('Talilnica', 'Smelter') },
];
/** Polno ime: Bankir RXDEV6 */
export const polno = (i: number, l: Lang) => `${ROB[i].ime[l]} RXDEV${ROB[i].st}`;
export const N = 6;
/** Do te ravni dela delavnica brez male pisarne. */
export const BREZ_HISE = 5;
/** Sef Kovnice drži toliko ur. */
export const SEF = 8;

export interface Narocilo { id: string; b: number[]; kol: number[] }
/** Proizvodna linija v pisarnah. */
export interface Linija {
  /** Škatle v skladišču (celi del) in delež naslednje (decimalke). */
  sk: number;
  /** Vse izdelane škatle do zdaj: iz tega sledita izdelek in izdaja. */
  n: number;
  /** Raven skladišča. */
  skl: number;
  /** Zbirka po izdelkih: 1 navadna, 2 srebrna, 4 zlata. */
  zb: Record<string, number>;
}
export interface Mesto { dan: string; post: number }
export interface Stanje {
  v: 1;
  /** Čas zadnjega obračuna (ms). */
  zadnjic: number;
  sef: number;
  mat: number[];
  /** Nivo pisarne: 0 = robotek še spi. */
  pis: number[];
  /** Mala pisarna (hiška) v vasi: od tam robotek vodi delavnico. */
  his: boolean[];
  /** Nadstropja skladišča za hiško, 1 do 6. */
  nad: number[];
  /** Raven postaje v vasi. */
  post: number[];
  kov: number;
  /** Širitev: stolpnica, tovarna robotkov, kampus. */
  sir: number[];
  nar: { dan: string; opr: number; naslednje: number; l: Narocilo[] };
  lin: Linija;
  /** Igralec je odprl Kovnico in iz nje že kaj pobral. */
  odp: boolean; pob: boolean;
  /** Trajni dodatek iz trgovine (1 = brez). Nastavi ga igra ob zagonu. */
  dod: number;
  /** Kupljeni okraski za vas; prihajajo iz Google računa, zato se tu ne shranjujejo. */
  okr?: string[];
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
/** Veliki robotek, ki pomaga v svoji delavnici, jo pospeši za toliko. */
export const POMOC = 0.1;
export const mnoz = (t: Stanje) => (1 + KOV_BONUS * t.kov) * (1 + 0.3 * krog(t)) * (1 + 0.05 * vsota(t.sir)) * t.dod;
/** Vsak nivo glavnega robotka takoj doda 2 % materiala njegovi delavnici, največ 20 % (pri nivoju 11). */
export const NIVO_BONUS = 0.02, NIVO_NAJ = 10;
export const nivoBonus = (l: number) => NIVO_BONUS * Math.max(0, Math.min(NIVO_NAJ, l - 1));
/** Materiala na uro (brez Turbo). */
export const proizv = (t: Stanje, i: number) => (t.post[i] ? osn(t.post[i]) * mnoz(t) * (1 + nivoBonus(t.pis[i])) : 0);
export const cenaP = (n: number) => Math.max(2, Math.ceil(osn(n) * cakaj(n)));
export const cenaPis = (l: number) => 40 * (l + 2) * (l + 2);
/** Cena delavnice v mRX (prva je darilo) in male pisarne v lastnem materialu, po robotkih. */
export const DEL_CENA = [0, 100, 500, 2_000, 5_000, 10_000], HIS_CENA = [30, 600, 2_500, 8_000, 20_000, 50_000];
/** Skladišče za hiško raste v višino: koliko materiala drži nadstropje in koliko materiala stane naslednje. Šesto nima več meje. */
export const SKM = [400, 6_500, 30_000, 140_000, 480_000, Infinity], SKM_CENA = [150, 2_000, 10_000, 50_000, 200_000], NADSTROPIJ = SKM.length;
export const drzi = (t: Stanje, i: number) => (t.his[i] ? SKM[t.nad[i] - 1] : Infinity);
/** Koliko polic v šestih nadstropjih je polnih (0 do 1): za prikaz v vasi. */
export const polnost = (t: Stanje, i: number) => (t.his[i] && t.post[i] ? ((t.nad[i] < NADSTROPIJ ? Math.min(1, t.mat[i] / drzi(t, i)) : zaloga(t, i)) * t.nad[i]) / NADSTROPIJ : 0);
export const polnoSkl = (t: Stanje, i: number) => t.post[i] > 0 && t.mat[i] >= drzi(t, i);
export const lahkoNad = (t: Stanje, i: number) => t.his[i] && t.nad[i] < NADSTROPIJ && t.mat[i] >= SKM_CENA[t.nad[i] - 1];
export function nadstropje(t: Stanje, i: number) { if (!lahkoNad(t, i)) return false; t.mat[i] -= SKM_CENA[t.nad[i] - 1]; t.nad[i]++; return true; }
/** Odprtje Kovnice: toliko lesa. */
export const KOV_CENA = 60;
export const ODKLEP = [0, 20_000, 120_000, 400_000, 1_200_000, 3_000_000];
export const maxP = (t: Stanje, i: number) => (t.his[i] ? t.pis[i] * 25 : t.pis[i] ? BREZ_HISE : 0);
export const barv = (t: Stanje) => t.post.filter((n) => n > 0).length;
export const mrxRaven = (k: number) => (k < 10 ? 1000 + 900 * k : k < 50 ? 10_000 + 375 * (k - 10) : 25_000 + 300 * (Math.min(KOV_MAX, k) - 50));
export const mrxUra = (t: Stanje) => Math.round(Math.max(krog(t) ? TEMELJ : 0, mrxRaven(t.kov)) * (1 + 0.05 * Math.min(5, krog(t))));
/** Napolnjenost skladišča: 1 = dovolj za naslednjo raven Kovnice. */
export const zaloga = (t: Stanje, i: number) => (t.post[i] ? Math.min(1, t.mat[i] / cenaK(t.kov)) : 0);
/** Vsaka od prvih petih nadgradenj Kovnice potrebuje eno barvo več: iz nje stoji nova Kovnica. */
export const kovBarv = (t: Stanje) => Math.min(N, t.kov + 2);
export const KOV_IME: Dvoje[] = [d('Lesena baraka', 'Wooden shack'), d('Opečna kovačnica', 'Brick smithy'), d('Jeklena tovarna', 'Steel factory'), d('Pisana tovarna', 'Painted factory'), d('Stekleni stolp', 'Glass tower'), d('Zlata palača', 'Golden palace')];
export const kovStopnja = (k: number) => Math.min(KOV_IME.length, k + 1);
export const cenaK = (k: number) => { const n = 13 * k + 12; return Math.ceil(osn(n) * cakaj(n) * 6); };
export const lahkoK = (t: Stanje) => t.kov < KOV_MAX && barv(t) >= kovBarv(t) && t.post.every((n, i) => !n || t.mat[i] >= cenaK(t.kov));
export const sefMax = (t: Stanje) => SEF * mrxUra(t);

export const nova = (): Stanje => ({
  v: 1, zadnjic: Date.now(), sef: 0, mat: Array(N).fill(0), pis: [1, 0, 0, 0, 0, 0], his: Array(N).fill(false), nad: Array(N).fill(1), odp: false, pob: false, post: Array(N).fill(0), kov: 0,
  sir: [0, 0, 0], nar: { dan: '', opr: 0, naslednje: 0, l: [] }, lin: { sk: 0, n: 0, skl: 0, zb: {} }, dod: 1, mesta: [],
});

/** Shranjeno stanje, očiščeno napačnih vrednosti. */
/** Končana mesta v surovem zapisu. */
const krogov = (o: Partial<Stanje>) => (Array.isArray(o.mesta) ? o.mesta.length : 0);
export function preberi(raw: unknown): Stanje {

  const o = raw as Partial<Stanje> | null, z = nova();
  if (!o || typeof o !== 'object' || o.v !== 1) return z;
  const st = (a: unknown, i: number, m = 0) => { const x = Array.isArray(a) ? Number(a[i]) : 0; return Number.isFinite(x) ? Math.max(m, x) : m; };
  const c = (x: unknown) => { const n = Number(x); return Number.isFinite(n) && n > 0 ? n : 0; };
  z.mat = z.mat.map((_, i) => st(o.mat, i));
  // starejša shramba tega podatka nima: tam sta prva pisarna in Kovnica že odprti
  const star = o.odp === undefined && (c(o.kov) > 0 || krogov(o) > 0 || (Array.isArray(o.post) && o.post.some((x) => Number(x) > 0))); // Kovnica brez ene same delavnice v novi igri ni mogoča: tak zapis je od nekoga, ki je staro igro samo odprl
  const brez = !krogov(o) && !c(o.kov) && !(Array.isArray(o.post) && o.post.some((x) => Number(x) > 0));
  z.odp = !brez && (star || Boolean(o.odp)); z.pob = !brez && (star || Boolean(o.pob));
  z.pis = z.pis.map((_, i) => { const p = Math.floor(st(o.pis, i, i ? 0 : 1)); return star && p ? Math.max(1, p - 2) : p; });
  z.post = z.post.map((_, i) => Math.floor(st(o.post, i)));
  z.his = z.his.map((_, i) => (star ? z.post[i] > 0 : Boolean(Array.isArray(o.his) && o.his[i])));
  z.nad = z.nad.map((_, i) => Math.min(NADSTROPIJ, Math.floor(star || !Array.isArray(o.nad) ? NADSTROPIJ : st(o.nad, i, 1))));
  z.sir = z.sir.map((_, i) => Math.floor(st(o.sir, i)));
  z.kov = Math.min(KOV_MAX, Math.floor(c(o.kov)));
  if (Array.isArray(o.mesta)) z.mesta = o.mesta.filter((q) => q && typeof q === 'object').map((q) => ({ dan: String(q.dan || ''), post: c(q.post) })); z.sef = z.odp ? c(o.sef) : 0;
  if (o.lin && typeof o.lin === 'object') {
    const zb: Record<string, number> = {}; if (o.lin.zb && typeof o.lin.zb === 'object') for (const [k, v] of Object.entries(o.lin.zb).slice(0, 200)) zb[k] = Math.floor(c(v)) & 7;
    z.lin = { sk: c(o.lin.sk), n: Math.floor(c(o.lin.n)), skl: Math.min(SKL.length - 1, Math.floor(c(o.lin.skl))), zb }; z.lin.sk = Math.min(z.lin.sk, sklMax(z));
  }
  z.zadnjic = c(o.zadnjic) ? Math.min(Date.now(), c(o.zadnjic)) : Date.now();
  if (o.nar && Array.isArray(o.nar.l)) z.nar = { dan: String(o.nar.dan || ''), opr: c(o.nar.opr), naslednje: c(o.nar.naslednje), l: o.nar.l.filter((q) => Array.isArray(q?.b) && Array.isArray(q?.kol)).slice(0, 3) };
  return z;
}

/** igra = igralec je tu in napreduje: linija dela dvakrat hitreje. */
export function teci(t: Stanje, ure: number, turbo = 1, igra = false) {
  for (let i = 0; i < N; i++) t.mat[i] = Math.max(t.mat[i], Math.min(drzi(t, i), t.mat[i] + proizv(t, i) * ure * turbo));
  if (t.odp) t.sef = Math.min(Math.max(t.sef, sefMax(t)), t.sef + mrxUra(t) * ure);
  izdeluj(t, ure, igra);
}
/** Obračun do zdaj. Turbo šteje samo do svojega konca, odsotnost največ 30 dni. */
export function obracunaj(t: Stanje, zdaj: number, turboDo: number | null, igra = false) {
  const od = Math.max(t.zadnjic, zdaj - 30 * 864e5);
  if (zdaj <= od) { t.zadnjic = Math.min(t.zadnjic, zdaj); return; }
  const m = Math.min(zdaj, Math.max(od, turboDo ?? 0));
  if (m > od) teci(t, (m - od) / 36e5, 2, igra);
  if (zdaj > m) teci(t, (zdaj - m) / 36e5, 1, igra);
  t.zadnjic = zdaj;
}
export function poberi(t: Stanje) { const k = Math.floor(t.sef); t.sef -= k; if (k) t.pob = true; return k; }

/** Kovnica: plača se z lesom, v sefu pa že čaka prvi zaslužek. */
export const DOBRODOSLICA = 50;
export const lahkoKovnica = (t: Stanje) => !t.odp && t.his[0] && t.mat[0] >= KOV_CENA;
export function odpriKovnico(t: Stanje) { if (!lahkoKovnica(t)) return false; t.mat[0] -= KOV_CENA; t.odp = true; t.sef = Math.max(t.sef, DOBRODOSLICA); return true; }
/** Prostori, ki se odprejo med igro. */
export const sejnaOdprta = (t: Stanje) => krog(t) > 0 || t.post[0] >= 10;
export const studioOdprt = (t: Stanje) => krog(t) > 0 || t.pis[1] > 0;
/** Zbudi robotka z materialom prejšnjega. */
export const lahkoZbudi = (t: Stanje, i: number) => i > 0 && !t.pis[i] && t.post[i - 1] > 0 && t.mat[i - 1] >= ODKLEP[i];
export function zbudi(t: Stanje, i: number) { if (!lahkoZbudi(t, i)) return false; t.mat[i - 1] -= ODKLEP[i]; t.pis[i] = 1; return true; }
/** Višji nivo pisarne; ceno v mRX poravna igra. */
export function dvigniPis(t: Stanje, i: number) { t.pis[i]++; }
/** Delavnica: v njej začne delati prvi mali robotek. Ceno v mRX poravna igra. */
export const lahkoDelavnica = (t: Stanje, i: number) => t.pis[i] > 0 && !t.post[i];
export function odpriDelavnico(t: Stanje, i: number) { if (!lahkoDelavnica(t, i)) return false; t.post[i] = 1; if (!i && !t.odp) t.mat[0] += 10; return true; }
/** Mala pisarna s skladiščem: plača se z materialom iste barve, odpre se na ravni 5. */
export const cakaHisa = (t: Stanje, i: number) => t.post[i] >= BREZ_HISE && !t.his[i];
export const lahkoHisa = (t: Stanje, i: number) => cakaHisa(t, i) && t.mat[i] >= HIS_CENA[i];
export function odpriHiso(t: Stanje, i: number) { if (!lahkoHisa(t, i)) return false; t.mat[i] -= HIS_CENA[i]; t.his[i] = true; return true; }
/** Koliko prostorov je že odprtih: glavne in male pisarne, delavnice, Kovnica, sejna soba, 3D studio in skladišče. */
export const PROSTOROV = 3 * N + 4;
export const odprtih = (t: Stanje) => t.pis.filter((p) => p > 0).length + barv(t) + t.his.filter(Boolean).length + [t.odp, sejnaOdprta(t), studioOdprt(t), linOdprta(t)].filter(Boolean).length;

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
  z.odp = z.pob = true;
  Object.assign(t, z, { mesta, dod, lin: { ...t.lin, sk: 0 }, nar: { ...z.nar, dan: t.nar.dan, opr: t.nar.opr } });
  return true;
}
export const POKRAJINE = [d('Zelena dolina', 'Green valley'), d('Morje', 'Seaside'), d('Sneg', 'Snow'), d('Puščava', 'Desert'), d('Jesen', 'Autumn')];
export const pokrajina = (t: Stanje) => krog(t) % POKRAJINE.length;

/** Darilo v materialu: toliko minut proizvodnje vseh budnih barv. Vrne dobljeno po barvah. */
export function darilo(t: Stanje, min: number, samo?: number) {
  return t.post.map((n, i) => { if (!n || (samo !== undefined && samo !== i)) return 0; const k = Math.max(20, Math.round((proizv(t, i) * min) / 60)); t.mat[i] += k; return k; });
}

/* Proizvodna linija: pravi izdelki RAXDEV v škatlah, ki jih tovornjak odpelje kupcem. Brez dnevne meje. */
/** Ena škatla prinese toliko mRX; sto škatel je polna pošiljka za 10.000 mRX. */
export const SKATLA = 100;
/** Škatel na uro, ko dela vseh šest robotkov: polna pošiljka na tri ure. Dokler igralec napreduje, dvakrat toliko. */
export const LIN_URA = 100 / 3;
/** Tovornjak sam odpelje, ko je toliko škatel; večje zaloge po odsotnosti pošlje igralec. */
export const TOVOR = 12, VELIKA = 36;
/** Prostor v skladišču po ravneh (škatle) in cena naslednje ravni v mRX. Prva raven je 3 ure dela, zadnja 24 ur. */
export const SKL = [100, 150, 200, 270, 340, 420, 540, 670, 800], SKL_CENA = [10_000, 20_000, 35_000, 55_000, 80_000, 115_000, 160_000, 220_000];
/** Vrne se s toliko minutami materiala za vsako delavnico na dvanajst škatel. */
export const DOSTAVA_MIN = 2;
/** Linija ima skladišče in tovornjak, ko dela Analitik; Bankir jo dokonča. */
export const linOdprta = (t: Stanje) => t.pis.slice(0, 5).every((p) => p > 0);
export const linUra = (t: Stanje, igra = false) => (linOdprta(t) ? LIN_URA * (t.pis[5] ? 1 : 0.75) * (igra ? 2 : 1) : 0);
export const sklMax = (t: Stanje) => SKL[Math.min(SKL.length - 1, t.lin.skl)];
export function izdeluj(t: Stanje, ure: number, igra: boolean) {
  const l = t.lin, pred = Math.floor(l.sk), max = sklMax(t);
  if (l.sk < max) { l.sk = Math.min(max, l.sk + linUra(t, igra) * ure); l.n += Math.floor(l.sk) - pred; }
}
/** Na 12 škatel en izdelek; srebrna je v vsaki tretji, zlata v vsaki petintrideseti skupini. */
export const skupina = (n: number) => Math.floor(n / TOVOR);
export const izdaja = (n: number) => (skupina(n) % 35 === 3 && n % TOVOR === 9 ? 2 : skupina(n) % 3 === 1 && n % TOVOR === 7 ? 1 : 0);
/** Odpelje vse iz skladišča. Vrne število škatel in nove kose v zbirki. */
export function odpelji(t: Stanje, izdelek: (n: number) => string) {
  const l = t.lin, k = Math.floor(l.sk), novo: { id: string; iz: number }[] = []; if (k < 1) return { k: 0, novo };
  for (let n = l.n - k; n < l.n; n++) { const id = izdelek(n), iz = izdaja(n), bit = 1 << iz; if (!((l.zb[id] || 0) & bit)) { l.zb[id] = (l.zb[id] || 0) | bit; novo.push({ id, iz }); } }
  l.sk -= k; return { k, novo };
}
export function vecjeSkladisce(t: Stanje) { if (t.lin.skl >= SKL.length - 1) return false; t.lin.skl++; return true; }

/* Naročila: dokler linija še nima tovornjaka. Največ 8 na dan, vsako 10.000 mRX. */
export const NAR_DAN = 8, NAR_MRX = 10_000, NAR_RXP = 20;
export function osveziNarocila(t: Stanje, dan: string, zdaj: number, rnd = Math.random) {
  const n = t.nar; if (n.dan !== dan) { n.dan = dan; n.opr = 0; n.naslednje = 0; }
  const budne = t.post.map((p, i) => (p ? i : -1)).filter((i) => i >= 0); if (!budne.length) return;
  if (linOdprta(t)) { n.l = []; return; }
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
export const SIR = [d('Boljše orodje', 'Better tools'), d('Močnejši stroji', 'Stronger machines'), d('Hitrejši trakovi', 'Faster belts')];
export const cenaS = (t: Stanje, s: number) => cenaK(4 + t.sir[s] * 3 + s);
export const lahkoS = (t: Stanje, s: number) => barv(t) === N && t.mat.every((m) => m >= cenaS(t, s));
export function siri(t: Stanje, s: number) { if (!lahkoS(t, s)) return false; const c = cenaS(t, s); t.mat = t.mat.map((m) => m - c); t.sir[s]++; return true; }

export type Kam = 'skl' | 'pis' | 'post' | 'kov' | 'sef' | 'men' | 'mesto';
export interface Cilj { txt: string; d: number; kam: Kam; i: number; /** Odpri zavihek Skladišče. */ skl?: boolean }
/** Naslednji koristen korak, ki ga igra pokaže igralcu. */
export function cilj(t: Stanje, mrx: number, lang: Lang): Cilj {
  const sl = lang === 'sl';
  const plac = (i: number, txt: string): Cilj => {
    const c = cenaPis(t.pis[i]);
    return mrx < c && mrx + t.sef >= c ? { txt: sl ? 'Poberi mRX iz Kovnice' : 'Collect mRX from the Mint', d: 1, kam: 'sef', i: 6 } : { txt, d: Math.min(1, (mrx + t.sef) / c), kam: 'pis', i };
  };
  const polna = (i: number) => (sl ? `${ROB[i].ime.sl} v pisarni na nivo ${t.pis[i] + 1}, da postaja raste naprej` : `${ROB[i].ime.en}'s office to level ${t.pis[i] + 1} so the station can grow`);
  const naRaven = (i: number, n: number) => (sl ? `${ROB[i].postaja.sl} na raven ${n}` : `${ROB[i].postaja.en} to level ${n}`);
  if (!t.odp && t.his[0]) return { txt: sl ? `Zgradi Kovnico RX za ${KOV_CENA} lesa` : `Build the RX Mint for ${KOV_CENA} wood`, d: Math.min(1, t.mat[0] / KOV_CENA), kam: 'kov', i: 6 };
  if (t.odp && !t.pob) return { txt: sl ? 'Poberi prve mRX iz Kovnice' : 'Collect your first mRX from the Mint', d: 1, kam: 'sef', i: 6 };
  if (linOdprta(t) && t.lin.sk >= VELIKA) return { txt: sl ? `Pošlji tovornjak: +${st(Math.floor(t.lin.sk) * SKATLA, lang)} mRX` : `Send the truck: +${st(Math.floor(t.lin.sk) * SKATLA, lang)} mRX`, d: 1, kam: 'skl', i: 0 };
  if (t.post[0] >= 10 && lahkoK(t) && t.pis.every((p, i) => !p || t.post[i])) return { txt: sl ? `Skladišča so polna: nadgradi Kovnico na raven ${t.kov + 1}` : `The warehouses are full: upgrade the Mint to level ${t.kov + 1}`, d: 1, kam: 'kov', i: 6 };
  for (let i = 0; i < N; i++) {
    const r = ROB[i];
    if (lahkoDelavnica(t, i)) { const c = DEL_CENA[i]; return mrx < c && mrx + t.sef >= c ? { txt: sl ? 'Poberi mRX iz Kovnice' : 'Collect mRX from the Mint', d: 1, kam: 'sef', i: 6 } : { txt: sl ? `${c ? 'Kupi' : 'Odpri'} delavnico: ${r.postaja.sl}` : `${c ? 'Buy' : 'Open'} the workshop: ${r.postaja.en}`, d: c ? Math.min(1, (mrx + t.sef) / c) : 1, kam: 'post', i }; }
    if (t.post[i] && t.post[i] < BREZ_HISE) return { txt: naRaven(i, BREZ_HISE), d: t.post[i] / BREZ_HISE, kam: 'post', i };
    if (cakaHisa(t, i)) return { txt: sl ? `Kupi malo pisarno: ${st(HIS_CENA[i], lang)} ${r.rod.sl}` : `Buy the small office: ${st(HIS_CENA[i], lang)} ${r.rod.en}`, d: Math.min(1, t.mat[i] / HIS_CENA[i]), kam: 'post', i };
    if (t.post[i] && t.post[i] < 10) return { txt: naRaven(i, 10), d: t.post[i] / 10, kam: 'post', i };
if (lahkoNad(t, i) && t.mat[i] >= drzi(t, i) * 0.9) return { txt: sl ? `${r.mat.sl[0].toUpperCase()}${r.mat.sl.slice(1)}: dodaj nadstropje` : `Add a warehouse floor: ${r.mat.en}`, d: 1, kam: 'post', i, skl: true };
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

/** Prvi koraki novega igralca: eno dejanje naenkrat in en stavek, zakaj. */
const KORAKI: { k: (t: Stanje) => boolean; o: Dvoje }[] = [
  { k: (t) => t.post[0] > 0, o: d('Mojster je v pisarni. Kupi mu delavnico, da začne delati les.', 'The Craftsman is in his office. Get him a workshop to start making wood.') },
  { k: (t) => t.post[0] >= BREZ_HISE, o: d('Nadgradi Žago. Vsaka raven naredi več lesa.', 'Upgrade the Sawmill. Every level makes more wood.') },
  { k: (t) => t.his[0], o: d('Z lesom kupi malo pisarno. Tam se hrani les in delavnica lahko raste.', 'Buy the small office with wood. It stores wood and lets the workshop grow.') },
  { k: (t) => t.odp, o: d('Zgradi Kovnico. Ta kuje mRX ves čas, tudi ko te ni.', 'Build the Mint. It makes mRX all the time, even while you are away.') },
  { k: (t) => t.pob, o: d('Tvoj prvi zaslužek čaka v sefu. Poberi ga!', 'Your first earnings are in the vault. Collect them!') },
  { k: (t) => t.post[0] >= 7, o: d('Nadgrajuj Žago naprej. Na ravni 10 se odpre sejna soba.', 'Keep upgrading the Sawmill. The meeting room opens at level 10.') },
];
export const KORAKOV = KORAKI.length;
/** Številka koraka (od 1) in razlaga; null, ko je uvod končan. */
export function korak(t: Stanje): { n: number; o: Dvoje } | null { if (krog(t)) return null; const n = KORAKI.findIndex((x) => !x.k(t)); return n < 0 ? null : { n: n + 1, o: KORAKI[n].o }; }

/* Zapis števil in časa */
const E: Record<Lang, string[]> = { sl: ['', ' tisoč', ' mio', ' mrd', ' bio', ' bil', ' tri', ' trl'], en: ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx'] };
export const lok = (l: Lang) => (l === 'sl' ? 'sl-SI' : 'en-US');
export function st(n: number, l: Lang, kratko = false): string {
  if (!Number.isFinite(n)) return '∞';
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
