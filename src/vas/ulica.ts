/* Soseska: krožna cesta s pločniki, prehodi, drevoredom, parkirišče robotkov, park z ribnikom in kažipoti.
   Vse stalne dele združi Modul, zato je cela okolica samo nekaj klicev za risanje. */
import * as THREE from 'three';
import { Modul, napis } from './modeli';
type T = [number, number];
/** Cesta: srednjica zanke (x, sever, jug), polovična širina, krivina, širina pločnika. */
const X = 36.5, S = -27, J = 15.2, W = 2.2, R = 2.6, P = 1.5;
const ASF = '#3d4450', CRTA = '#f3efe4', TLAK = '#b5afa3', ROB_ = '#dcd6c8', FUGA = '#968f83';
/** Točke zaobljenega pravokotnika; začne in konča pri odprtini na severni strani (n) ali južni. */
const obod = (d: number, sever: boolean, a = 0, b = 0): T[] => {
  const h = X + d, z0 = sever ? S - d : J + d, z1 = sever ? J + d : S - d, r = Math.max(0.15, R + d), sm = Math.sign(z1 - z0), l: T[] = [[a, z0]];
  const kot = (cx: number, cz: number, i: T, o: T) => { for (let k = 0; k <= 7; k++) { const t = (k / 7) * Math.PI / 2, c = 1 - Math.cos(t), s = 1 - Math.sin(t); l.push([cx - i[0] * r * s + o[0] * r * c, cz - i[1] * r * s + o[1] * r * c]); } };
  kot(h, z0, [1, 0], [0, sm]); kot(h, z1, [0, sm], [-1, 0]); kot(-h, z1, [-1, 0], [0, -sm]); kot(-h, z0, [0, -sm], [1, 0]); l.push([b, z0]); return l;
};
const lik = (t: T[]) => t.map(([x, z]) => new THREE.Vector2(x, -z));
const plosca = (s: THREE.Shape, h: number) => { const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-Math.PI / 2); return g; };
/** Obroč med dvema odmikoma od srednjice, z odprtino od b do a. */
const obroc = (d1: number, d2: number, h: number, sever: boolean, a: number, b: number) => plosca(new THREE.Shape(lik([...obod(d1, sever, a, b), ...obod(d2, sever, a, b).reverse()])), h);

const krosnja = (m: Modul, x: number, z: number, s: number, c: string[], y = -0.12) => {
  m.v('barvno', x, y, z, 0.11 * s, 0.17 * s, 1.35 * s, { c: '#6b4a34', s: 7 }).l(x, y + 1.95 * s, z, 0.86 * s, c[0]).l(x + 0.46 * s, y + 1.72 * s, z + 0.24 * s, 0.58 * s, c[1]).l(x - 0.44 * s, y + 1.78 * s, z - 0.2 * s, 0.6 * s, c[1]).l(x + 0.05 * s, y + 2.55 * s, z - 0.05 * s, 0.58 * s, c[1]);
};
const smreka = (m: Modul, x: number, z: number, s: number, c: string[]) => m.v('barvno', x, -0.2, z, 0.2 * s, 0.32 * s, 1.9 * s, { c: '#5b4030', s: 7 }).v('barvno', x, 1.2 * s, z, 0, 1.75 * s, 3 * s, { c: c[0], s: 8, ry: x }).v('barvno', x, 2.9 * s, z, 0, 1.25 * s, 2.7 * s, { c: c[1], s: 8, ry: z });
const klop = (m: Modul, x: number, z: number, sirina = 1.9, y = -0.08) => { m.b('oreh', x, y + 0.42, z, sirina, 0.09, 0.55, { r: 0.03 }).b('oreh', x, y + 0.62, z - 0.27, sirina, 0.34, 0.07, { r: 0.02 }); for (const s of [-1, 1]) m.b('crna', x + s * (sirina / 2 - 0.2), y, z, 0.09, 0.42, 0.5); };
const greda = (m: Modul, x: number, z: number, w: number, d: number, y = -0.2) => { m.b('barvno', x, y, z, w, 0.2, d, { c: '#6b4a34', r: 0.04 }); const c = ['#ff5d7d', '#ffc93c', '#f7f3ea', '#a468f5', '#ff8a3c'], n = Math.round(w * 2.2); for (let i = 0; i < n; i++) { const a = x - w / 2 + 0.25 + (i * (w - 0.5)) / Math.max(1, n - 1), e = z + (((i * 7) % 5) / 4 - 0.5) * (d - 0.45); m.l(a, y + 0.26, e, 0.17, '#3f9a63').l(a + 0.05, y + 0.42, e, 0.11, c[i % 5]); } };
const svetilka = (m: Modul, x: number, z: number, dx: number, dz: number) => { m.v('medenina', x, -0.1, z, 0.13, 0.17, 0.12).v('crna', x, 0, z, 0.05, 0.07, 3.1, { s: 8 }).b('crna', x + dx * 0.4, 3.05, z + dz * 0.4, 0.09 + Math.abs(dx) * 0.9, 0.07, 0.09 + Math.abs(dz) * 0.9).b('topla', x + dx * 0.68, 2.98, z + dz * 0.68, 0.2 + Math.abs(dx) * 0.28, 0.07, 0.2 + Math.abs(dz) * 0.28); };

/** Avto robotka: karoserija dobi njegovo barvo. Gleda proti +z. */
export const avto = () => { const m = new Modul; m.b('robot', 0, 0.26, 0, 1.12, 0.42, 2.3, { r: 0.12 }).b('crna', 0, 0.2, 0, 1.06, 0.14, 2.2).b('crna', 0, 0.66, -0.12, 0.94, 0.34, 1.2, { r: 0.1 }).b('robot', 0, 0.98, -0.14, 0.86, 0.06, 0.95, { r: 0.02 }).b('topla', 0, 0.44, 1.14, 0.9, 0.09, 0.05).b('barvno', 0, 0.46, -1.14, 0.92, 0.09, 0.05, { c: '#ff4a4a' }); for (const s of [-1, 1]) for (const e of [-0.72, 0.72]) m.v('crna', s * 0.52, 0.1, e, 0.22, 0.22, 0.16, { rz: Math.PI / 2, s: 14 }).v('jeklo', s * 0.55, 0.1, e, 0.11, 0.11, 0.16, { rz: Math.PI / 2, s: 10 }); return m; };
/** Šest parkirnih mest, vsako za enega robotka (vrstni red kot v vasi). */
export const MESTA_AVTO = [0, 1, 2, 3, 4, 5].map((i) => [-30.65 + i * 2.1, -0.11, -20.1] as [number, number, number]);

/** Drevje na zelenici, kjer pozneje zraste Dom prijateljev: svoj modul, da ga stavba lahko nadomesti. */
export let gajDoma = new Modul;
export function soseska(trata: string, dreva: string[]) {
  gajDoma = new Modul;
  const m = new Modul, svetla = '#' + new THREE.Color(trata).lerp(new THREE.Color('#8fe08a'), 0.2).getHexString();
  const kr = [dreva[1], '#' + new THREE.Color(dreva[1]).lerp(new THREE.Color('#a9d67c'), 0.28).getHexString()];
  // vozišče
  const c = new THREE.Shape(lik(obod(W, true))); c.holes.push(new THREE.Path(lik(obod(-W, true)))); m.g('barvno', plosca(c, 0.06), 0, -0.2, 0, ASF);
  m.b('barvno', 0, -0.2, 27, W * 2, 0.058, 20.4, { c: ASF }).b('barvno', -12.1, -0.2, -22.9, 7, 0.062, 4.2, { c: ASF });
  for (const z of [39.1, 43.9]) m.b('barvno', 0, -0.2, z, 212, 0.05, 4.6, { c: ASF }); m.b('barvno', 0, -0.2, 41.5, 12, 0.052, 9.4, { c: ASF });
  // pločnika z robnikom: notranji ima odprtino za tovornjak, zunanji za dovoz z juga
  const no: [boolean, number, number] = [true, -8.6, -15.6], zu: [boolean, number, number] = [false, W, -W];
  m.g('barvno', obroc(-W, -W - P, 0.12, ...no), 0, -0.2, 0, TLAK).g('barvno', obroc(-W, -W - 0.2, 0.15, ...no), 0, -0.2, 0, ROB_).g('barvno', obroc(W + P, W, 0.12, ...zu), 0, -0.2, 0, TLAK).g('barvno', obroc(W + 0.2, W, 0.15, ...zu), 0, -0.2, 0, ROB_);
  const fuga = (x: number, z: number, w: number, d: number) => m.b('barvno', x, -0.09, z, w, 0.016, d, { c: FUGA });
  for (let x = -33; x <= 33; x += 1.65) { if (x < -15.7 || x > -8.5) fuga(x, S + W + P / 2 + 0.1, 0.05, P - 0.2); fuga(x, J - W - P / 2 - 0.1, 0.05, P - 0.2); fuga(x, S - W - P / 2 - 0.1, 0.05, P - 0.2); if (Math.abs(x) > W + 0.1) fuga(x, J + W + P / 2 + 0.1, 0.05, P - 0.2); }
  for (let z = -22; z <= 11; z += 1.65) for (const s of [-1, 1]) { fuga(s * (X - W - P / 2 - 0.1), z, P - 0.2, 0.05); fuga(s * (X + W + P / 2 + 0.1), z, P - 0.2, 0.05); }
  // črte na vozišču
  const crta = (x: number, z: number, w: number, d: number) => m.b('barvno', x, -0.142, z, w, 0.016, d, { c: CRTA });
  for (let x = -32; x <= 32; x += 2.6) { if (Math.abs(x) > 2.6) crta(x, S, 1.3, 0.12); if (Math.abs(x) > 6.6) crta(x, J, 1.3, 0.12); }
  for (let z = -22.6; z <= 11; z += 2.6) for (const s of [-1, 1]) crta(s * X, z, 0.12, 1.3);
  for (let z = 22.4; z < 36; z += 2.6) crta(0, z, 0.12, 1.3);
  for (let x = -102; x <= 102; x += 4) if (Math.abs(x) > 7) for (const z of [39.1, 43.9]) crta(x, z, 1.9, 0.13);
  // prehodi za pešce: sever (vas), jug na obeh straneh dovoza in čez dovoz
  for (let k = 0; k < 5; k++) { crta(0, S + (k - 2) * 0.86, 3.4, 0.46); for (const s of [-1, 1]) crta(s * 4.9, J + (k - 2) * 0.86, 2, 0.46); crta((k - 2) * 0.86, 19.9, 0.46, 2); }
  for (const s of [-1, 1]) crta(s * 2.6, S + s * 1.1, 0.24, 1.9);
  // os pisarne, vas, Kovnica: leseni pas od dvorišča do sprehajališča
  m.b('grafit', 0, -0.3, -22.1, 8, 0.24, 2.6, { r: 0.05 }).b('hrast', 0, -0.07, -22.1, 6.6, 0.03, 2.3).b('grafit', 0, -0.3, -31.1, 8.6, 0.24, 1.1).b('sij', 4.02, -0.09, -22.1, 0.05, 0.05, 2.4, { c: '#22c55e' }).b('sij', -4.02, -0.09, -22.1, 0.05, 0.05, 2.4, { c: '#22c55e' });
  m.rastlina(3.5, -23, 1.1, -0.06).rastlina(-3.5, -23, 1.1, -0.06);
  // drevored: krošnje v odprtinah pločnika, pred delavnicami in pisarnami ostane pogled prost
  const drevo = (x: number, z: number, s: number) => { m.b('barvno', x, -0.09, z, 0.95, 0.03, 0.95, { c: '#6b4a34' }); krosnja(m, x, z, s, kr, -0.08); };
  for (const x of [-50, 50]) krosnja(m, x, -32, 1.1, kr, -0.2);
  for (const x of [-31, 31]) drevo(x, -24, 0.95);
  for (const s of [-1, 1]) { for (const z of [-5, 7]) drevo(s * 33.6, z, 1); for (const z of [-22, -11, 0, 11]) drevo(s * 39.4, z, 1.15); for (const x of [32]) drevo(s * x, 12.2, 0.9); for (const x of [26, 33]) drevo(s * x, 18.2, 0.95); }
  // cestne svetilke
  for (const x of [-28.2, -18, 18, 28.2]) { svetilka(m, x, -24.5, 0, -1); svetilka(m, x, 12.7, 0, 1); }
  for (const s of [-1, 1]) { for (const z of [-19.5, -8, 4]) if (s > 0 || z > -15) svetilka(m, s * 34, z, s, 0); svetilka(m, s * 3.1, 24, -s, 0); svetilka(m, s * 3.1, 32, -s, 0); svetilka(m, s * 6.6, -29.5, 0, 1); }
  // parkirišče robotkov
  m.b('barvno', -25.4, -0.2, -17.2, 14.6, 0.075, 9.4, { c: ASF }).b('barvno', -33.6, -0.2, -17, 2.4, 0.135, 4, { c: ASF });
  for (const [x, z, w, d] of [[-25.4, -21.95, 14.8, 0.2], [-25.4, -12.45, 14.8, 0.2], [-18.05, -17.2, 0.2, 9.5], [-32.75, -20.5, 0.2, 2.9], [-32.75, -13.7, 0.2, 2.5]] as number[][]) m.b('barvno', x, -0.2, z, w, 0.15, d, { c: ROB_ });
  const cp = (x: number, z: number, w: number, d: number) => m.b('barvno', x, -0.128, z, w, 0.016, d, { c: CRTA });
  for (let i = 0; i <= 6; i++) cp(-31.7 + i * 2.1, -20.2, 0.1, 3); for (let i = 0; i <= 3; i++) cp(-31.7 + i * 4.2, -14.1, 0.1, 3); cp(-25.4, -18.7, 12.7, 0.1);
  // polnilnice za elektriko na strani tovornjakov in smetnjaki
  for (let i = 0; i < 3; i++) m.b('grafit', -29.6 + i * 4.2, -0.1, -12.85, 0.5, 1.25, 0.34, { r: 0.05 }).b('sij', -29.6 + i * 4.2, 0.72, -12.85, 0.32, 0.2, 0.38, { c: '#35d07f' });
  m.b('barvno', -25.4, -0.2, -11.6, 14.4, 0.62, 0.8, { c: kr[0], r: 0.12 }).b('barvno', -17.2, -0.2, -17.2, 0.8, 0.62, 9.2, { c: kr[0], r: 0.12 });
  // park z ribnikom na vzhodu
  m.b('barvno', 25.2, -0.22, -16.6, 15.4, 0.07, 11.6, { c: svetla });
  m.v('barvno', 26.2, -0.2, -17.2, 4.15, 4.3, 0.1, { c: '#d9c9a3', s: 26 }).v('barvno', 26.2, -0.2, -17.2, 3.7, 3.7, 0.125, { c: '#3f9fc0', s: 26 }).v('barvno', 26.2, -0.2, -17.2, 2.5, 2.5, 0.135, { c: '#56b8d4', s: 24 });
  for (let i = 0; i < 19; i++) { const a = (i / 19) * Math.PI * 2 + (i % 3) * 0.05; if (Math.abs(a - 2.33) < 0.2) continue; m.l(26.2 + Math.cos(a) * 3.95, -0.1, -17.2 + Math.sin(a) * 3.95, 0.2 + (i % 4) * 0.05, ['#a9a59c', '#8f8b84', '#c4bfb4'][i % 3]); }
  for (const [x, z] of [[24.1, -18.7], [24.8, -19.4], [28.2, -15.2]]) m.v('barvno', x, -0.07, z, 0.34, 0.34, 0.03, { c: '#4fae6c', s: 10 }).l(x + 0.1, 0.02, z, 0.1, '#ff9ec2');
  for (let i = 0; i < 9; i++) m.v('barvno', 28.9 + (i % 3) * 0.17, -0.1, -18.7 - ((i / 3) | 0) * 0.2, 0.025, 0.035, 0.8 + (i % 4) * 0.14, { c: '#5d9a4c', s: 5 }).v('barvno', 28.9 + (i % 3) * 0.17, 0.62 + (i % 4) * 0.14, -18.7 - ((i / 3) | 0) * 0.2, 0.05, 0.05, 0.22, { c: '#7a4f2c', s: 6 });
  // pomol, poti, paviljon
  m.b('hrast', 24.2, 0, -15.1, 1.2, 0.07, 3, { ry: -0.72 }); for (const a of [-0.55, 0.55]) for (const e of [-1.35, 0]) m.v('crna', 24.2 + a * Math.cos(0.72) + -e * Math.sin(0.72), -0.15, -15.1 + a * Math.sin(0.72) + e * Math.cos(0.72), 0.06, 0.06, 0.6, { s: 6 });
  for (let i = 0; i < 9; i++) m.b('barvno', 18.1 + i * 0.62, -0.16, -12.6 + Math.sin(i * 0.7) * 0.35, 0.5, 0.05, 1.1, { c: TLAK }); for (let i = 0; i < 9; i++) m.b('barvno', 23.7 + i * 0.95, -0.16, -12.3, 0.78, 0.05, 1.1, { c: TLAK });
  m.v('grafit', 20.1, -0.2, -17.6, 1.75, 1.85, 0.2, { s: 8 }).v('hrast', 20.1, 0, -17.6, 1.6, 1.6, 0.05, { s: 8 }).v('barvno', 20.1, 2.35, -17.6, 0.05, 2.05, 1.05, { c: '#2f8a5c', s: 8 }).v('medenina', 20.1, 3.35, -17.6, 0.1, 0.14, 0.3); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; m.v('crna', 20.1 + Math.sin(a) * 1.5, 0, -17.6 + Math.cos(a) * 1.5, 0.05, 0.05, 2.4, { s: 6 }); if (i !== 0 && i !== 7) m.b('oreh', 20.1 + Math.sin(a) * 1.38, 0.35, -17.6 + Math.cos(a) * 1.38, 0.95, 0.07, 0.3, { ry: a }); }
  klop(m, 27, -11.6, 1.9, -0.18); klop(m, 30.4, -11.6, 1.9, -0.18); greda(m, 22.2, -11.6, 3.4, 0.9); greda(m, 31.4, -21, 2.6, 0.9);
  for (const [x, z, s] of [[32, -14.2, 1], [32, -19, 1.15]]) krosnja(m, x, z, s, kr, -0.2);
  // trati ob pisarnah: sadovnjak na zahodu, trim in piknik na vzhodu
  for (const s of [-1, 1]) { m.b('barvno', s * 27.6, -0.22, 0.4, 9.4, 0.07, 19, { c: svetla }); m.b('barvno', s * 22.6, -0.2, 1, 0.8, 0.62, 15.6, { c: kr[0], r: 0.12 }); for (let i = 0; i < 9; i++) m.b('barvno', s * 27.9, -0.16, -7.6 + i * 1.95, 1.3, 0.05, 1.55, { c: TLAK }); }
  for (let a = 1; a < 2; a++) for (let b = 0; b < 4; b++) { const x = -25.2 - a * 5.2, z = -6.6 + b * 4.7; krosnja(m, x, z, 0.95, kr, -0.2); for (let k = 0; k < 6; k++) m.l(x + Math.sin(k * 1.7) * 0.78, 1.35 + (k % 3) * 0.42, z + Math.cos(k * 1.7) * 0.78, 0.13, b % 2 ? '#e8413c' : '#ffb13c'); m.b('barvno', x + 1.1, -0.18, z + 1, 0.55, 0.32, 0.42, { c: '#a06a3f', r: 0.03 }); }
  for (const z of [-5, 1.2, 7.4]) { m.miza(25.4, z, 1.9, 0.95, 0.8, -0.18); for (const e of [-0.85, 0.85]) m.b('oreh', 25.4, 0.24, z + e, 1.9, 0.08, 0.38, { r: 0.02 }).b('crna', 24.7, -0.18, z + e, 0.08, 0.42, 0.3).b('crna', 26.1, -0.18, z + e, 0.08, 0.42, 0.3); m.v('crna', 25.4, 0.6, z, 0.03, 0.03, 1.5, { s: 6 }).v('barvno', 25.4, 1.85, z, 0.04, 1.25, 0.42, { c: ['#ff7f3f', '#3d9bf5', '#e23d45'][Math.round((z + 5) / 6.2)], s: 8 }); }
  greda(m, -27.6, 10.4, 6, 0.8); greda(m, 27.6, 10.4, 6, 0.8);
  // avtobusna postaja in vhodni znak RXDEV
  m.b('grafit', 19, -0.09, 18.35, 4.2, 0.08, 1.3).b('steklo', 19, 0, 18.9, 3.9, 2, 0.06).b('steklo', 17.1, 0, 18.5, 0.06, 2, 0.85).b('grafit', 19, 2.06, 18.45, 4.3, 0.12, 1.45, { r: 0.04 }).b('robotsij', 19, 2.08, 17.71, 4, 0.07, 0.03); for (const s of [-1, 1]) m.b('crna', 19 + s * 1.95, 0, 18.92, 0.09, 2.1, 0.09); klop(m, 18.6, 18.55, 2.2);
  m.b('grafit', 8.4, -0.2, 21.2, 7.4, 0.5, 1.5, { r: 0.08 }).b('oreh', 8.4, 0.3, 21.2, 6.8, 0.12, 1.1, { r: 0.03 }); const crke = ['###.#.#.##..###.#.#', '#.#.#.#.#.#.#...#.#', '##...#..#.#.##..#.#', '#.#.#.#.#.#.#...#.#', '#.#.#.#.##..###..#.']; crke.forEach((v, j) => [...v].forEach((q, i) => { if (q === '#') m.b('barvno', 5.4 + i * 0.333, 0.42 + (4 - j) * 0.333, 21.2, 0.31, 0.31, 0.42, { c: i < 7 ? '#35d07f' : '#f7f3ea' }); }));
  greda(m, 8.4, 22.5, 7, 0.8);
  // vrtovi ob sprehajališču h Kovnici in ob robovih vasi
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) { const z = -34.6 - i * 4.6; if (i % 2) greda(m, s * 6.6, z, 2.6, 1.5); else m.l(s * 6.6, 0.05, z, 0.4, kr[0]).l(s * 7.1, 0, z + 0.4, 0.3, kr[1]); } for (let i = 0; i < 6; i++) krosnja(m, s * (51.8 + (i % 2) * 1.6), -36 - i * 7.2, 1.15, kr, -0.2); for (const x of [22, 36]) for (let i = 0; i < 4; i++) m.l(s * x, 0, -36 - i * 5, 0.36, kr[i % 2]); }
  // južni gaj in drevje za robom ceste
  let q = 11; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) smreka(m, s * (45 + r() * 17), 30 - i * 6.6 + r() * 3, 1 + r() * 0.6, dreva); for (let i = 0; i < 8; i++) { const x = s * (14 + i * 5.2 + r() * 3), z = 25 + r() * 8.5; krosnja(x < -22.5 && x > -40 ? gajDoma : m, x, z, 1.1 + r() * 0.5, kr, -0.2); } for (let i = 0; i < 13; i++) smreka(m, s * (6 + i * 7 + r() * 3), 50 + r() * 11, 1.3 + r() * 0.8, dreva); }
  for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1; m.l(s * (41.5 + r() * 14), 0, -27 + r() * 48, 0.3 + r() * 0.35, kr[i % 2]); }
  return m;
}

/** Kažipoti: ena slika z vsemi napisi, vsaka tabla pokaže svoj del. */
export function kazipoti(en: boolean) {
  const g = new THREE.Group(), m = new Modul, N = 6;
  const mat = napis(768, N * 128, (x) => {
    const t = (i: number, c: string, b: string, l: string, r = '') => { x.fillStyle = b; x.fillRect(0, i * 128, 768, 128); x.strokeStyle = c; x.lineWidth = 6; x.strokeRect(9, i * 128 + 9, 750, 110); x.fillStyle = c; x.textBaseline = 'middle'; x.font = '700 62px Inter, system-ui, sans-serif'; x.fillText(l, 38, i * 128 + 68); x.textAlign = 'right'; x.fillText(r, 734, i * 128 + 66); x.textAlign = 'left'; };
    t(0, '#ffffff', '#1f7a4d', en ? 'RX Mint' : 'Kovnica RX', '↑'); t(1, '#ffffff', '#1f7a4d', en ? 'Workshops' : 'Delavnice', '↔'); t(2, '#ffffff', '#2b3342', en ? 'RXDEV Street' : 'Ulica RXDEV'); t(3, '#ffffff', '#2464c4', 'P', en ? 'robots' : 'robotki'); t(4, '#ffffff', '#2464c4', 'BUS', 'RXHQ'); t(5, '#ffffff', '#2b3342', en ? 'Mint Road' : 'Pot h Kovnici');
  });
  const tabla = (i: number, x: number, y: number, z: number, w: number, ry = 0) => { const h = w / 6, p = new THREE.PlaneGeometry(w, h), u = p.attributes.uv; for (let k = 0; k < 4; k++) u.setY(k, 1 - (i + 1 - u.getY(k)) / N); const q = new THREE.Mesh(p, mat); q.position.set(x + Math.sin(ry) * 0.05, y, z + Math.cos(ry) * 0.05); q.rotation.y = ry; g.add(q); m.b('crna', x, y - h / 2 - 0.03, z, w + 0.08, h + 0.06, 0.08, { ry }); };
  const drog = (x: number, z: number, h: number) => m.v('medenina', x, -0.1, z, 0.12, 0.15, 0.1).v('crna', x, 0, z, 0.045, 0.055, h, { s: 8 });
  drog(5.2, -24.2, 3); tabla(0, 5.2, 2.7, -24.14, 2.5); tabla(1, 5.2, 2.2, -24.14, 2.5);
  drog(-6, -30, 2.4); tabla(5, -6, 2.15, -29.94, 1.9); drog(7.4, 12.5, 2.2); tabla(2, 7.4, 1.95, 12.56, 1.9);
  drog(-17.4, -23.4, 2.3); tabla(3, -17.4, 2.1, -23.34, 1.9); drog(21.6, 18.4, 2.6); tabla(4, 21.6, 2.35, 18.46, 1.7);
  return { g, m };
}
/** Raca v ribniku. */
export const raca = () => { const m = new Modul; m.b('barvno', 0, -0.06, 0, 0.3, 0.2, 0.46, { c: '#f7f3ea', r: 0.08 }).b('barvno', 0, 0.12, 0.2, 0.2, 0.24, 0.2, { c: '#f7f3ea', r: 0.07 }).b('barvno', 0, 0.2, 0.34, 0.12, 0.05, 0.12, { c: '#ff9a2e' }).b('crna', 0.09, 0.27, 0.28, 0.04, 0.04, 0.04).b('crna', -0.09, 0.27, 0.28, 0.04, 0.04, 0.04).b('barvno', 0, 0.06, -0.25, 0.16, 0.1, 0.1, { c: '#e6e0d2' }); return m; };
