/* Pohitritev pisarn: mirujoče dele z istim materialom združi v eno mrežo (veliko manj klicev za risanje).
   Vsak del še naprej spremljamo; če se premakne, skrije ali zamenja material, se vrne v samostojen izris. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
interface Vir { o: THREE.Mesh; m: Float32Array; v: boolean; mat: THREE.Material; geo: THREE.BufferGeometry; sk: Skupina }
interface Skupina { viri: Vir[]; q: THREE.Mesh | null; kljuc: string }
export class Zlepek {
  private viri: Vir[] = []; private kje = 0; private t = 0; private zacetek: Map<THREE.Mesh, string> | null = null; private umazane = new Set<Skupina>(); private narejeno = false;
  constructor(private koren: THREE.Object3D, private izpusti: Set<THREE.Object3D>) {}
  private viden(o: THREE.Object3D) { let p: THREE.Object3D | null = o; while (p && p !== this.koren) { if (!p.visible) return false; p = p.parent; } return true; }
  private kandidati() {
    const l: THREE.Mesh[] = [];
    this.koren.traverse((x) => {
      const o = x as THREE.Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean };
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || this.izpusti.has(o) || Array.isArray(o.material) || o.material.transparent || !this.viden(o) || !o.geometry.attributes.normal || !o.geometry.attributes.uv || o.geometry.morphAttributes.position) return;
      if (o.matrixWorld.determinant() > 1e-9) l.push(o);
    });
    return l;
  }
  private kopija(v: Vir) { const g0 = v.geo.index ? v.geo.toNonIndexed() : v.geo.clone(), g = new THREE.BufferGeometry(); for (const a of ['position', 'normal', 'uv', 'color']) if (g0.attributes[a]) g.setAttribute(a, g0.attributes[a]); g.applyMatrix4(v.o.matrixWorld); g0.dispose(); return g; }
  private zlozi(s: Skupina) {
    if (s.q) { s.q.geometry.dispose(); this.koren.remove(s.q); s.q = null; }
    if (s.viri.length < 2) { s.viri.forEach((v) => v.o.layers.enable(0)); this.viri = this.viri.filter((v) => v.sk !== s); s.viri = []; return; }
    const del = s.viri.map((v) => this.kopija(v)), g = mergeGeometries(del); del.forEach((d) => d.dispose());
    if (!g) { s.viri.forEach((v) => v.o.layers.enable(0)); this.viri = this.viri.filter((v) => v.sk !== s); s.viri = []; return; }
    const o = s.viri[0].o, q = new THREE.Mesh(g, s.viri[0].mat); q.castShadow = o.castShadow; q.receiveShadow = o.receiveShadow; q.renderOrder = o.renderOrder; q.raycast = () => {}; q.matrixAutoUpdate = false; q.userData.zlepek = true;
    s.viri.forEach((v) => v.o.layers.disable(0)); s.q = q; this.koren.add(q); q.updateMatrixWorld(true);
  }
  /** Kliči vsako sličico, ko so pisarne na zaslonu. */
  korak(dt: number) {
    this.t += dt;
    if (!this.narejeno) {
      if (!this.zacetek) { if (this.t > 0.4) { this.zacetek = new Map(this.kandidati().map((o) => [o, o.matrixWorld.elements.join()])); this.t = 0; } return; }
      if (this.t < 1.2) return;
      const sk = new Map<string, Skupina>();
      for (const [o, m] of this.zacetek) {
        const mat = o.material as THREE.Material;
        if (o.matrixWorld.elements.join() !== m || !this.viden(o) || mat.transparent) continue;
        const k = [mat.uuid, o.castShadow, o.receiveShadow, o.renderOrder, !!o.geometry.attributes.color].join('|'); let s = sk.get(k); if (!s) sk.set(k, (s = { viri: [], q: null, kljuc: k }));
        const v: Vir = { o, m: new Float32Array(o.matrixWorld.elements), v: true, mat, geo: o.geometry, sk: s }; s.viri.push(v); this.viri.push(v);
      }
      this.zacetek = null; this.narejeno = true; this.umazane = new Set(sk.values()); return;
    }
    // združujemo po malem (največ 6 skupin na sličico), da ni zatika
    let n = 0; for (const s of this.umazane) { this.umazane.delete(s); this.zlozi(s); if (++n >= 6) return; }
    const kos = Math.min(this.viri.length, 90);
    for (let i = 0; i < kos; i++) {
      this.kje = (this.kje + 1) % this.viri.length; const v = this.viri[this.kje]; if (!v) break;
      const e = v.o.matrixWorld.elements; let ista = v.o.material === v.mat && v.o.geometry === v.geo && !v.mat.transparent && this.viden(v.o);
      for (let j = 0; ista && j < 16; j++) if (Math.abs(e[j] - v.m[j]) > 1e-4) ista = false;
      if (!ista) { v.o.layers.enable(0); v.sk.viri = v.sk.viri.filter((x) => x !== v); this.viri.splice(this.kje, 1); this.umazane.add(v.sk); break; }
    }
  }
  dispose() { this.koren.children.filter((c) => c.userData.zlepek).forEach((c) => (c as THREE.Mesh).geometry.dispose()); this.viri = []; }
}
