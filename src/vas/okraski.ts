/* Okraski za vas iz Trgovine: stojijo ob sprehajalni poti pred Kovnico, vsak se kupi enkrat in ostane.
   Šifre so stare (strežnik jih že pozna), vsebina je nova. */
import * as THREE from 'three';
import { Modul, ROB } from './modeli';
export const OKRASI = ['prompts_dev_pack', 'save_slot_2', 'prompts_growth_pack', 'save_slot_3', 'prompts_auto_pack'] as const;
export type Okras = (typeof OKRASI)[number];
/** g: gibljivi deli; tik dobi čas v sekundah. */
export interface OkrasDel { m: Modul; gib: { m: Modul; p: [number, number, number]; tik: (g: THREE.Object3D, t: number) => void }[] }
const Z4 = [-34.5, -41.1, -47.7, -54.3], PEST = ['#35d07f', '#e23d45', '#3d9bf5', '#ff7f3f', '#a468f5', '#f1b63a'];

/** Venci lučk med svetilkami čez pot in ob njej. */
function lucke(): OkrasDel {
  const m = new Modul; let n = 0;
  const niz = (a: THREE.Vector3, b: THREE.Vector3, k: number, poves: number) => {
    const t = (f: number) => a.clone().lerp(b, f).setY(a.y - Math.sin(f * Math.PI) * poves);
    for (let i = 0; i < k; i++) {
      const p = t(i / k), q = t((i + 1) / k), s = p.clone().add(q).multiplyScalar(0.5), d = q.clone().sub(p), l = d.length();
      m.b('crna', s.x, s.y - 0.015, s.z, 0.035, 0.035, l, { ry: Math.atan2(d.x, d.z), rx: -Math.asin(d.y / l) });
      if (i) { m.v('crna', p.x, p.y - 0.1, p.z, 0.05, 0.05, 0.09, { s: 6 }); m.g('sij', new THREE.SphereGeometry(0.17, 8, 6), p.x, p.y - 0.25, p.z, n++ % 2 ? '#ffe4a8' : PEST[(n >> 1) % 6]); }
    }
  };
  for (const z of Z4) { for (const s of [-1, 1]) m.v('crna', s * 3.8, 3.5, z, 0.045, 0.045, 1.5, { s: 6 }); niz(new THREE.Vector3(-3.8, 4.95, z), new THREE.Vector3(3.8, 4.95, z), 9, 0.75); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) niz(new THREE.Vector3(s * 3.8, 4.95, Z4[i]), new THREE.Vector3(s * 3.8, 4.95, Z4[i + 1]), 8, 0.7);
  return { m, gib: [] };
}
/** Šest zastav v barvah robotkov, vsaka plapola po svoje. */
function zastave(): OkrasDel {
  const m = new Modul, gib: OkrasDel['gib'] = [];
  ROB.forEach((r, i) => {
    const s = i < 3 ? -1 : 1, x = s * 5.05, z = [-37.8, -44.4, -51][i % 3];
    m.v('grafit', x, -0.2, z, 0.34, 0.42, 0.4).v('medenina', x, 0.2, z, 0.2, 0.24, 0.1).v('jeklo', x, 0.2, z, 0.07, 0.09, 7.2, { s: 8 }).g('medenina', new THREE.SphereGeometry(0.2, 10, 8), x, 7.5, z);
    // zastava iz petih trakov, vsak se obesi na prejšnjega
    for (let k = 0; k < 5; k++) {
      const q = new Modul; q.b('barvno', 0, -0.75, 0, 0.53, 1.5, 0.05, { c: r.c }).b('barvno', 0, -0.12, 0, 0.53, 0.24, 0.07, { c: '#fff6e6' });
      gib.push({ m: q, p: [x + s * (0.33 + k * 0.5), 6.5, z], tik: (g, t) => { const f = t * 3.1 + i * 1.3 - k * 0.85, a = 0.05 + k * 0.05; g.position.z = z + Math.sin(f) * a * 1.5; g.rotation.y = -s * Math.cos(f) * a * 1.5; } });
    }
  });
  return { m, gib };
}
/** Dva cvetlična oboka: na začetku poti in pred Kovnico. */
function oboki(): OkrasDel {
  const m = new Modul, cv = ['#ff5d7d', '#ffc93c', '#fff3e2', '#ff8a3c', '#d78bff'];
  for (const z of [-31.6, -55.5]) {
    for (const s of [-1, 1]) for (const e of [-0.4, 0.4]) m.b('oreh', s * 4.5, 0, z + e, 0.2, 3.4, 0.2, { r: 0.04 });
    for (const s of [-1, 1]) { m.b('oreh', s * 4.5, -0.2, z, 1.15, 0.62, 1.7, { r: 0.05 }); for (let k = 0; k < 5; k++) m.b('oreh', s * 4.5, 0.75 + k * 0.6, z, 0.1, 0.08, 0.9); }
    const n = 13;
    for (let k = 0; k <= n; k++) {
      const f = Math.PI * (k / n), x = -Math.cos(f) * 4.5, y = 3.3 + Math.sin(f) * 1.75;
      if (k < n) { const g = Math.PI * ((k + 1) / n), X = -Math.cos(g) * 4.5, Y = 3.3 + Math.sin(g) * 1.75; for (const e of [-0.4, 0.4]) m.b('oreh', (x + X) / 2, (y + Y) / 2 - 0.08, z + e, Math.hypot(X - x, Y - y) + 0.1, 0.16, 0.16, { rz: Math.atan2(Y - y, X - x) }); }
      m.l(x, y + 0.05, z, 0.46, k % 2 ? '#3f9a63' : '#2d7a53').l(x, y + 0.2, z + 0.38, 0.17, cv[k % 5]).l(x + 0.2, y + 0.32, z - 0.2, 0.17, cv[(k + 2) % 5]);
    }
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const y = 0.6 + k * 0.5, e = k % 2 ? 0.3 : -0.3; m.l(s * 4.5, y, z + e, 0.36, k % 2 ? '#3f9a63' : '#37905f').l(s * 4.5 - s * 0.26, y + 0.1, z + e + 0.25, 0.15, cv[(k + 1) % 5]).l(s * 4.5 + s * 0.2, y, z + 0.5, 0.14, cv[(k + 3) % 5]); }
  }
  return { m, gib: [] };
}
/** Vodnjak na sredini poti; curki in kapljice se premikajo. */
function vodnjak(): OkrasDel {
  const m = new Modul, z = -48.2, gib: OkrasDel['gib'] = [], obroc = (r: number, y: number, h: number, w: number, k: 'grafit' | 'medenina' | 'barvno', c?: string) => { const n = 12; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; m.b(k, Math.sin(a) * r, y, z + Math.cos(a) * r, 2 * r * Math.tan(Math.PI / n) + w * 0.55, h, w, { ry: a, c }); } };
  m.v('grafit', 0, 0.12, z, 2.75, 2.9, 0.16, { s: 12 }); obroc(2.3, 0.25, 0.75, 0.36, 'barvno', '#efe6d6'); obroc(2.3, 0.98, 0.09, 0.44, 'medenina'); m.v('sij', 0, 0.3, z, 2.2, 2.2, 0.5, { s: 12, c: '#3fb2de' });
  m.v('barvno', 0, 0.3, z, 0.34, 0.55, 1.7, { c: '#efe6d6', s: 12 }).v('barvno', 0, 1.95, z, 1.3, 0.4, 0.36, { c: '#efe6d6', s: 16 }).v('medenina', 0, 2.28, z, 1.34, 1.34, 0.06, { s: 16 }).v('sij', 0, 2.3, z, 1.2, 1.2, 0.05, { s: 16, c: '#63cdf2' }).v('barvno', 0, 2.3, z, 0.16, 0.22, 0.75, { c: '#efe6d6', s: 10 }).kocka('sij', 0, 3.05, z, 0.42, 0.78, '#35d07f');
  const kap = new Modul; kap.b('sij', 0, -0.09, 0, 0.15, 0.2, 0.15, { c: '#d8f4ff' });
  for (let i = 0; i < 24; i++) { const a = (i % 8) / 8 * Math.PI * 2, d = Math.floor(i / 8) / 3; gib.push({ m: kap, p: [0, 3, z], tik: (g, t) => { const f = (t * 0.75 + d + (i % 2) * 0.16) % 1, r = 0.15 + f * 1.75; g.position.set(Math.sin(a) * r, 3.35 + f * 2 - f * f * 4.6, z + Math.cos(a) * r); g.scale.setScalar(0.75 + 0.4 * Math.sin(f * Math.PI)); } }); }
  const val = new Modul; val.t('sij', 0, 0, 0, 1, 0.022, { rx: Math.PI / 2, c: '#c9efff' });
  for (let i = 0; i < 2; i++) gib.push({ m: val, p: [0, 0.82, z], tik: (g, t) => { const f = (t * 0.45 + i * 0.5) % 1, s = 1.1 + f * 0.95; g.scale.set(s, 1, s); } });
  return { m, gib };
}
/** Podstavek zlatega Mojstra; robotka postavi Vas3D. */
function kip(): OkrasDel {
  const m = new Modul, z = -37.6;
  m.b('grafit', 0, 0.12, z, 3.6, 0.3, 3.6, { r: 0.06 }).b('sij', 0, 0.44, z, 3.25, 0.05, 3.25, { c: '#22c55e' }).b('barvno', 0, 0.42, z, 3.05, 0.26, 3.05, { c: '#efe6d6', r: 0.05 }).b('barvno', 0, 0.66, z, 2.2, 1.2, 2.2, { c: '#f7f0e2', r: 0.06 }).b('medenina', 0, 1.84, z, 2.5, 0.16, 2.5, { r: 0.04 }).b('crna', 0, 0.96, z + 1.11, 1.55, 0.6, 0.06, { r: 0.03 });
  for (let r = 0; r < 5; r++) ['####..#...#', '#...#..#.#.', '####....#..', '#..#...#.#.', '#...#.#...#'][r].split('').forEach((q, i) => { if (q === '#') m.b('sij', -0.53 + i * 0.106, 1.42 - r * 0.09, z + 1.15, 0.088, 0.075, 0.03, { c: [2, 14, 22, 36, 16, 29, 53].includes(i + r * 11) ? '#35d07f' : '#ffffff' }); });
  for (const a of [-1, 1]) for (const b of [-1, 1]) m.v('medenina', a * 1.45, 0.7, z + b * 1.45, 0.11, 0.14, 0.5, { s: 10 }).g('topla', new THREE.SphereGeometry(0.17, 10, 8), a * 1.45, 1.3, z + b * 1.45);
  return { m, gib: [] };
}
export const KIP: [number, number, number] = [0, 2, -37.6];
export const okrasek = (k: Okras): OkrasDel => ({ prompts_dev_pack: lucke, save_slot_2: zastave, prompts_growth_pack: oboki, save_slot_3: vodnjak, prompts_auto_pack: kip })[k]();
