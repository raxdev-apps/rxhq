/* Dom prijateljev: vsak povabljeni prijatelj je eno okno, vsakih deset eno nadstropje. Okno sveti, če prijatelj danes igra.
   Stavba nastane šele, ko strežnik sporoči ekipo (services/povabi.ts); do takrat na njenem mestu raste drevje. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Modul, napis, type K } from './modeli';
import { zapisi, type Videz } from './videz';
const B = ['#35d07f', '#e23d45', '#3d9bf5', '#ff7f3f', '#a468f5', '#f1b63a'];
/** Jugozahodni vogal zunaj krožne ceste: od tu stavba ne zakrije pisarn, skladišča, delavnic ali Kovnice. */
export const DOM: [number, number, number] = [-31, -0.1, 27];
const HD = 2.35, STOJE: [number, number, number][] = [[-3.4, 5.35, .2], [2.5, 5.5, -.15], [-.4, 5.75, .05]];
/** Višina stavbe do strehe, za kamero in napis. */
export const visinaDoma = (n: number) => 3.24 + Math.max(1, Math.min(10, Math.ceil(n / 10))) * HD + (n >= 100 ? 6.4 : n >= 50 ? 2.2 : .8);
function hisa(n: number, okna: number[]) {
  const m = new Modul, o = new Modul, zl = n >= 50, st = n >= 100, W = 11.6, D = 7, F = Math.max(1, Math.min(10, Math.ceil(n / 10)));
  const ok = zl ? 'medenina' : 'crna' as const, ro = zl ? 'medenina' : 'grafit' as const, sv = zl ? '#ffd45e' : '#35d07f';
  m.b('grafit', 0, -.1, .6, W + 2.2, .42, D + 3.6, { r: .1 }).b('sij', 0, .2, .6 + D / 2 + 1.82, W + 2, .08, .05, { c: sv }); for (const s of [-1, 1]) m.b('sij', s * (W / 2 + 1.12), .2, .6, .05, .08, D + 3.3, { c: sv });
  m.b('hrast', 0, .3, .6, W + 1.6, .06, D + 3);
  // pritličje: vhod, tabla, klopi
  m.b('stena', 0, .34, 0, W, 2.7, D); m.b('oreh', 0, .36, D / 2 + .06, 2.5, 2.3, .16, { r: .03 }).b('topla', -.56, .5, D / 2 + .16, .95, 1.95, .04).b('topla', .56, .5, D / 2 + .16, .95, 1.95, .04).b('medenina', 0, 1.25, D / 2 + .22, .08, .5, .06);
  for (const s of [-1, 1]) { m.b('crna', s * 3.7, .72, D / 2 + .03, 3.3, 1.75, .12).b('topla', s * 3.7, .82, D / 2 + .08, 3.05, 1.55, .04); for (let k = 0; k < 3; k++) m.b('crna', s * 3.7 - 1 + k, .82, D / 2 + .12, .06, 1.55, .03); m.rastlina(s * (W / 2 + .3), D / 2 + 1.5, 1.2, .34); m.b('oreh', s * 3.7, .66, D / 2 + 1.1, 2, .1, .55, { r: .03 }); for (const e of [-.8, .8]) m.b('crna', s * 3.7 + e, .34, D / 2 + 1.1, .08, .34, .45); }
  m.b(ro, 0, 2.98, .25, W + .7, .26, D + 1.1, { r: .05 }).b('sij', 0, 2.96, D / 2 + .82, W + .5, .06, .04, { c: sv });
  // nadstropja z okni
  for (let f = 0; f < F; f++) {
    const y = 3.24 + f * HD; m.b('stena', 0, y, 0, W - .3, HD - .2, D - .3);
    for (let k = 0; k < 10; k++) {
      const x = -W / 2 + .87 + k * (W - 1.74) / 9, i = f * 10 + k, je = i < n, bd = !!okna[i];
      m.b(ok, x, y + .3, D / 2 - .12, .96, 1.55, .12, { r: .02 });
      if (je) { (bd ? o.b('topla', x, y + .38, D / 2 - .04, .8, 1.38, .04) : m.b('barvno', x, y + .38, D / 2 - .04, .8, 1.38, .04, { c: '#5f7fa8' })).b('barvno', x, y + .38, D / 2 + .02, .46, .46, .12, { c: B[(i * 5 + f) % 6], r: .06 }).b('barvno', x, y + .86, D / 2 + .02, .34, .3, .1, { c: '#f7f3ea', r: .05 }).b('oreh', x, y + .22, D / 2 + .06, 1, .09, .24); }
      else m.b('barvno', x, y + .38, D / 2 - .04, .8, 1.38, .04, { c: '#1a2128' });
    }
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const lu = !!okna[f * 10 + k * 2 + (s > 0 ? 1 : 0)]; m.b(ok, s * (W / 2 - .13), y + .3, -2.3 + k * 1.5, .1, 1.5, .9); (lu ? o : m).b(lu ? 'topla' : 'crna', s * (W / 2 - .07), y + .4, -2.3 + k * 1.5, .05, 1.3, .72); }
    m.b(ro, 0, y + HD - .2, 0, W + .1, .2, D + .1, { r: .04 }).b('sij', 0, y + HD - .16, D / 2 + .06, W, .05, .04, { c: sv });
  }
  // streha
  const y = 3.24 + F * HD;
  if (!zl) {
    for (const s of [-1, 1]) m.b('steklo', s * W / 2, y, 0, .05, .8, D); m.b('steklo', 0, y, D / 2, W, .8, .05); for (let k = 0; k < 7; k++) m.b('crna', -W / 2 + k * W / 6, y, D / 2, .09, .9, .09);
    m.rastlina(-4.6, 1.6, 1.3, y).rastlina(4.6, 1.6, 1.3, y).miza(3, -.4, 1.8, .9, .8, y); m.v('crna', 3, y + .8, -.4, .04, .04, 1.5, { s: 6 }).v('barvno', 3, y + 2.1, -.4, .05, 1.3, .5, { c: '#ff7f3f', s: 8 });
  } else {
    for (let q = 0; q < 4; q++) m.b('barvno', 0, y + q * .55, 0, W - .4 - q * 2, .56, D - .4 - q * 1.3, { c: q % 2 ? '#c8922c' : '#e6b243', r: .06 }); m.b('sij', 0, y + .02, D / 2 - .1, W - .6, .07, .05, { c: '#ffd45e' });
  }
  if (st) { const Y = y + 2.2; m.v('medenina', 0, Y, 0, 1.25, 1.6, 1.1, { s: 20 }).v('steklo', 0, Y + 1.1, 0, 1.15, 1.15, 1.9, { s: 20 }).v('topla', 0, Y + 1.2, 0, .6, .6, 1.6, { s: 16 }).v('barvno', 0, Y + 3, 0, .1, 1.7, 1.2, { c: '#e6b243', s: 20 }); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; m.b('medenina', Math.sin(a) * 1.15, Y + 1.1, Math.cos(a) * 1.15, .1, 1.9, .1); } m.b('sij', 0, Y + 4.4, 0, .9, .9, .9, { c: '#35d07f', ry: .78, r: .1 }); }
  // tlakovana pot do dovoza in poštni nabiralnik
  for (let k = 0; k < 4; k++) m.b('barvno', 0, -.06, 6.6 + k * .82, 1.7, .06, .66, { c: '#b5afa3' });
  m.v('crna', 2.1, -.1, 7.2, .06, .06, 1.2).b('barvno', 2.1, 1.05, 7.2, .8, .5, .55, { c: '#e23d45', r: .08 });
  return { m, o, vrh: y, F };
}
/** Minibus, ki pripelje novega prijatelja. */
function minibus() { const m = new Modul; m.b('barvno', 0, .35, 0, 4.6, 1.75, 2, { c: '#35d07f', r: .22 }).b('barvno', 0, 2.05, 0, 4.4, .14, 1.86, { c: '#f7f3ea', r: .05 }).b('topla', -.35, 1.15, 1.0, 3.3, .7, .05).b('crna', 2.24, 1.1, 0, .1, .78, 1.7, { r: .03 }).b('crna', 0, .3, 0, 4.5, .16, 1.9).b('topla', 2.31, .6, .65, .05, .2, .35).b('topla', 2.31, .6, -.65, .05, .2, .35).b('medenina', 0, .85, 1.02, 4.3, .07, .04); for (let k = 0; k < 4; k++) m.b('crna', -1.95 + k * 1.05, 1.12, 1.03, .09, .76, .05); for (const x of [-1.4, 1.4]) for (const z of [-.95, .95]) m.v('crna', x, .06, z, .42, .42, .28, { rx: Math.PI / 2, s: 16 }).v('jeklo', x, .28, z * 1.02, .2, .2, .3, { rx: Math.PI / 2, s: 12 }); return m; }

/** Mesh za robotka: ista mreža kot v vasi, zato brez novih geometrij. */
type Robotek = { a: THREE.InstancedMesh; c: THREE.InstancedMesh };
interface Vir { sc: THREE.Scene; vz: Videz; robotki: () => Robotek[]; iskre: (x: number, y: number, z: number, c: string, n: number) => void; en: () => boolean }
export class Dom3D {
  readonly g = new THREE.Group(); n = 0; private stavba = new THREE.Group(); private bus: THREE.Group | null = null; private kljuc = ''; private stoji: { q: Robotek; i: number }[] = []; private okna: number[] = [];
  private pt = -1; private pq: { q: Robotek; i: number } | null = null; private o = new THREE.Object3D(); private znak: THREE.Mesh | null = null; private zK = '';
  readonly skatla = new THREE.Box3();
  constructor(private v: Vir) { this.g.position.set(...DOM); this.g.add(this.stavba); v.sc.add(this.g); }
  private modul(m: Modul, kam: THREE.Object3D, luci = true) {
    m.p.forEach((a, k) => { const q = new THREE.InstancedMesh(mergeGeometries(a)!, this.v.vz.za((k as K) === 'stena' ? 'stena0' : k), 1); q.setMatrixAt(0, new THREE.Matrix4()); q.frustumCulled = false; if (luci) zapisi(q, m, k); if (k.startsWith('robot')) q.setColorAt(0, new THREE.Color('#fff')); if (['steklo', 'sij', 'topla'].includes(k)) q.renderOrder = 2; kam.add(q); });
  }
  private pocisti(g: THREE.Object3D) { for (const q of [...g.children]) { (q as THREE.Mesh).geometry?.dispose(); g.remove(q); } }
  /** Nova ekipa: stavbo zgradi znova samo, če se kaj vidnega spremeni. */
  nastavi(n: number, okna: number[]) {
    const k = [n > 100 ? 100 : n, okna.join(''), this.v.en()].join('|'); if (k === this.kljuc) return false; this.kljuc = k; this.n = n; this.okna = okna;
    this.pocisti(this.stavba); const { m, o, vrh } = hisa(n, okna); this.modul(m, this.stavba); this.modul(o, this.stavba, false);
    const zK = String(this.v.en()) + (n >= 50); if (zK !== this.zK) { this.zK = zK; if (this.znak) { (this.znak.material as THREE.MeshBasicMaterial).map?.dispose(); (this.znak.material as THREE.Material).dispose(); this.znak.geometry.dispose(); this.g.remove(this.znak); }
      const mat = napis(768, 128, (x) => { x.fillStyle = n >= 50 ? '#ffd45e' : '#fbf5ec'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 74px Outfit, Inter, system-ui, sans-serif'; x.fillText(this.v.en() ? "FRIENDS' HOUSE" : 'DOM PRIJATELJEV', 384, 70); });
      this.znak = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.1), mat); this.znak.position.set(0, 3.36, 4.42); this.g.add(this.znak); }
    this.skatla.min.set(DOM[0] - 8, -1, DOM[2] - 5); this.skatla.max.set(DOM[0] + 8, vrh + 7, DOM[2] + 13);
    // pred vrati stojijo zadnji trije, ki danes igrajo
    const budni = okna.map((d, i) => (d ? i : -1)).filter((i) => i >= 0).slice(-3); for (const s of this.stoji) this.odstrani(s.q); this.stoji = budni.map((i) => ({ q: this.robotek(i), i })); this.stoji.forEach((s, j) => this.postavi(s.q, STOJE[j][0], .36, STOJE[j][1], STOJE[j][2])); return true;
  }
  private robotek(i: number): Robotek { const r = this.v.robotki()[i % 6], q = { a: new THREE.InstancedMesh(r.a.geometry, r.a.material, 1), c: new THREE.InstancedMesh(r.c.geometry, r.c.material, 1) }; for (const x of [q.a, q.c]) { x.frustumCulled = false; this.g.add(x); } return q; }
  private odstrani(q: Robotek) { for (const x of [q.a, q.c]) { this.g.remove(x); x.dispose(); } }
  private postavi(q: Robotek, x: number, y: number, z: number, ry: number, rz = 0, s = 1.18) { const o = this.o; o.position.set(x, y, z); o.rotation.set(0, ry, rz); o.scale.setScalar(s); o.updateMatrix(); for (const e of [q.a, q.c]) { e.setMatrixAt(0, o.matrix); e.instanceMatrix.needsUpdate = true; } }
  /** Prihod novega prijatelja: minibus pripelje, robotek izstopi, steče do vrat in pomaha. */
  prihod() {
    if (!this.bus) { this.bus = new THREE.Group(); this.modul(minibus(), this.bus, false); this.g.add(this.bus); } if (this.pq) this.odstrani(this.pq.q);
    this.pq = { q: this.robotek(Math.max(0, this.n - 1)), i: this.n - 1 }; this.pt = 0; this.bus.visible = true;
  }
  /** Stavba bi pri tem pogledu stala pred mestom: takrat se umakne v tla. */
  umik = false; private vis = 1; get skrit() { return this.vis < .04; }
  tik(dt: number, T: number) {
    this.vis = THREE.MathUtils.damp(this.vis, this.umik ? 0 : 1, 9, dt); this.g.scale.y = this.vis > .995 ? 1 : Math.max(.001, this.vis);
    this.stoji.forEach((s, j) => { if (this.pq && s.i === this.pq.i) { this.postavi(s.q, 0, -9, 0, 0, 0, .0001); return; } this.postavi(s.q, STOJE[j][0], .36 + Math.abs(Math.sin(T * 1.9 + j * 1.3)) * .07, STOJE[j][1], STOJE[j][2] + Math.sin(T * .6 + j) * .25); });
    if (this.pt < 0 || !this.pq || !this.bus) return; const t0 = this.pt, t = (this.pt += dt), e = (a: number, b: number) => { const f = Math.min(1, Math.max(0, (t - a) / (b - a))); return f * f * (3 - 2 * f); };
    this.bus.position.set(-30 * (1 - e(0, 1.8)) + 32 * e(4.4, 7) - .6, 0, 11.7); this.bus.visible = t < 6.9;
    const pot = e(2, 3.6), x = -.2 + pot * .2, z = 10.2 - pot * 2.5, stoji = pot >= 1; this.postavi(this.pq.q, x, .02 + Math.abs(Math.sin(t * (stoji ? 6 : 8))) * (stoji ? (t < 8 ? .34 : .06) : .16), z, stoji ? -.25 : Math.PI, stoji && t < 8 ? Math.sin(t * 9) * .1 : 0, t < 1.85 ? .0001 : 1.18 * Math.min(1, (t - 1.85) * 4));
    for (const q of [2.1, 3.9, 4.7]) if (t0 < q && t >= q) for (const c of ['#ffd36b', '#35d07f', '#3d9bf5', '#ff5d7d']) this.v.iskre(DOM[0] + x, 2.6, DOM[2] + z - 1.2, c, 5);
    if (t > 12) { this.pt = -1; this.odstrani(this.pq.q); this.pq = null; this.bus.visible = false; }
  }
  get miruje() { return this.pt < 0; }
  dispose() { this.g.traverse((q) => (q as THREE.Mesh).geometry?.dispose()); this.g.parent?.remove(this.g); }
}
