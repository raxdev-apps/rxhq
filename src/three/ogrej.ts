import * as THREE from 'three';

/**
 * Prizor pripravi za grafiko, še preden ga igralec vidi: najprej prevajalniki (brskalnik jih prevaja vzporedno),
 * nato teksture in na koncu mreže po nekaj naenkrat v dve piki velik kotiček. Ob prvem pravem izrisu ni več česa čakati.
 */
export function* ogrej(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  luci: THREE.DirectionalLight[],
  pokazi: THREE.Object3D[]
): Generator<'cakaj' | void, void, void> {
  type Risba = THREE.Object3D & { material?: THREE.Material | THREE.Material[]; geometry?: THREE.BufferGeometry; isInstancedMesh?: boolean; instanceColor?: unknown };
  const skrito = pokazi.filter((o) => !o.visible);
  skrito.forEach((o) => { o.visible = true; });
  scene.updateMatrixWorld();
  const vse: Risba[] = [];
  const zberi = (o: THREE.Object3D) => {
    if (!o.visible) return;
    const q = o as Risba;
    if (q.material && q.geometry) vse.push(q);
    o.children.forEach(zberi);
  };
  zberi(scene);
  yield;

  const videno = new Set<string>();
  const teksture = new Set<THREE.Texture>();
  for (const o of vse) {
    const mm = Array.isArray(o.material) ? o.material : [o.material!];
    for (const m of mm) for (const v of Object.values(m)) if (v && (v as THREE.Texture).isTexture && !(v as THREE.Texture).isRenderTargetTexture) teksture.add(v as THREE.Texture);
    const a = o.geometry!.attributes;
    const kljuc = [mm.map((m) => m.uuid).join(), o.isInstancedMesh ? 1 : 0, o.instanceColor ? 1 : 0, o.receiveShadow ? 1 : 0, a.color ? 1 : 0, a.uv ? 1 : 0, a.normal ? 1 : 0, a.tangent ? 1 : 0].join('|');
    if (videno.has(kljuc)) continue;
    videno.add(kljuc);
    const otroci = o.children;
    o.children = [];
    try { renderer.compile(o, camera, scene); } finally { o.children = otroci; }
    yield;
  }
  const rok = performance.now() + 8000;
  const programi = () => (renderer.info.programs ?? []) as unknown as Array<{ isReady?: () => boolean }>;
  while (performance.now() < rok && programi().some((p) => p.isReady && !p.isReady())) yield 'cakaj';
  for (const t of teksture) {
    const slika = t.image as { complete?: boolean; width?: number } | null;
    if (slika && slika.complete !== false && slika.width) renderer.initTexture(t);
    yield;
  }

  const sence = luci.map((l) => [l.shadow.autoUpdate, l.shadow.needsUpdate] as const);
  const plasti = vse.map((o) => o.layers.mask);
  const izrez = vse.map((o) => o.frustumCulled);
  const vrni = () => vse.forEach((o, i) => { o.layers.mask = plasti[i]; o.frustumCulled = izrez[i]; });
  const velikost = renderer.getSize(new THREE.Vector2());
  luci.forEach((l) => { l.shadow.autoUpdate = false; });
  const KOS = 10;
  for (let i = 0; i < vse.length; i += KOS) {
    // med postanki mora biti prizor vedno v pravem stanju, zato plasti po vsakem kosu vrnemo
    vse.forEach((o, k) => { if (k < i || k >= i + KOS) o.layers.mask = 0; else o.frustumCulled = false; });
    luci.forEach((l) => { l.shadow.needsUpdate = true; });
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, 2, 2);
    renderer.render(scene, camera);
    renderer.setScissorTest(false);
    renderer.setScissor(0, 0, velikost.x, velikost.y);
    vrni();
    yield;
  }
  for (const l of luci) {
    l.shadow.needsUpdate = true;
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, 2, 2);
    renderer.render(scene, camera);
    renderer.setScissorTest(false);
    renderer.setScissor(0, 0, velikost.x, velikost.y);
    yield;
  }
  luci.forEach((l, i) => { l.shadow.autoUpdate = sence[i][0]; l.shadow.needsUpdate = true; });
  skrito.forEach((o) => { o.visible = false; });
  renderer.render(scene, camera);
  yield;
}
