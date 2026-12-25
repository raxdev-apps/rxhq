/* Zaklenjen prostor: isti predmeti z ugasnjenimi lučmi. Ob odprtju dobijo nazaj svoje barve. */
import * as THREE from 'three';
const temni = new WeakMap<THREE.Material, THREE.Material>();
function temna(m: THREE.Material): THREE.Material {
  let t = temni.get(m);
  if (!t) {
    t = m.clone(); const q = t as THREE.MeshStandardMaterial;
    if (q.color) q.color.multiplyScalar(0.13);
    if (q.emissive) q.emissive.multiplyScalar(0.05);
    if ('envMapIntensity' in q) q.envMapIntensity *= 0.2;
    temni.set(m, t);
  }
  return t;
}
export function zatemni(g: THREE.Object3D, da: boolean) {
  g.traverse((o) => {
    const m = o as THREE.Mesh & { userData: { svetel?: THREE.Material } };
    if (!m.isMesh || Array.isArray(m.material) || m.material.visible === false) return;
    if (da && !m.userData.svetel) { m.userData.svetel = m.material; m.material = temna(m.material); }
    else if (!da && m.userData.svetel) { m.material = m.userData.svetel; delete m.userData.svetel; }
  });
}
