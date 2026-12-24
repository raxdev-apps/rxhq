/**
 * Mali RXDEV1 za Google okno (RXCloud): isti 3D robotek, samo pomanjšan.
 * Ena sama WebGL površina za celo stran; ob vsakem odprtju okna se platno prestavi v novo mesto.
 * Ob prehodu z miško (ali dotiku) robotek pomaha z roko in se razveseli.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createRxVoxelRobot,
  createVoxelGeometryCache,
  getSavedInnerCoreMode,
  setRobotInnerCoreColor,
  updateRxRobot,
  type RxVoxelRobotRig,
} from '../three/rxVoxelRobot';

const W = 96;
const H = 112;

let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let rig: RxVoxelRobotRig;
let ring: THREE.Mesh;
let ringMat: THREE.MeshStandardMaterial;
let glowMat: THREE.MeshBasicMaterial;
let raf = 0;
let last = 0;
let elapsed = 0;
let host: HTMLElement | null = null;

function build(): boolean {
  if (renderer) return true;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    renderer = null;
    return false;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(W, H);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const cv = renderer.domElement;
  cv.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
    // 3D je odvzet: pokaži rezervno sliko robotka, ob naslednjem odprtju se 3D zgradi znova.
    showFallback(cv.parentElement);
    cv.remove();
  }, false);
  cv.style.cssText = `width:${W}px;height:${H}px;display:block;pointer-events:none`;
  cv.setAttribute('aria-hidden', 'true');

  scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.72;
  scene.add(new THREE.HemisphereLight(0xfff6e8, 0x1e293b, 0.95));
  const key = new THREE.DirectionalLight(0xfff4e0, 1.35);
  key.position.set(3.2, 5.5, 4.5);
  scene.add(key);

  camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 40);
  camera.position.set(0.15, 1.12, 5.1);
  camera.lookAt(0, 0.98, 0);

  // Podloga: zelen sij + svetleč obroč (kot pri velikem robotku)
  const gc = document.createElement('canvas');
  gc.width = gc.height = 64;
  const g = gc.getContext('2d')!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(74,222,128,0.95)');
  grd.addColorStop(0.45, 'rgba(34,197,94,0.45)');
  grd.addColorStop(1, 'rgba(22,163,74,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(gc);
  tex.colorSpace = THREE.SRGBColorSpace;
  glowMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.95, 40), glowMat);
  glow.rotation.x = -Math.PI / 2;
  scene.add(glow);
  ringMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.6, metalness: 0.55, roughness: 0.28 });
  ring = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.035, 10, 64), ringMat);
  ring.rotation.x = Math.PI / 2;
  scene.add(ring);

  rig = createRxVoxelRobot('scout', createVoxelGeometryCache(), 0.7, {
    disableBuiltInDesk: true,
    maxPopScale: 1.4,
    innerCoreMode: getSavedInnerCoreMode(),
  });
  scene.add(rig.root);
  return true;
}

function frame(now: number): void {
  raf = 0;
  if (!renderer || !host || !renderer.domElement.isConnected) return; // okno zaprto → nič ne riše
  const cv = renderer.domElement;
  const scrolling = now - ((window as any).__rxcScrollAt || -1e9) < 160; // med drsenjem okna ne riše
  if (scrolling || cv.offsetParent === null || document.visibilityState === 'hidden') {
    last = now;
    raf = requestAnimationFrame(frame);
    return;
  }
  const dt = Math.min(Math.max((now - last) / 1000, 0.001), 0.05);
  last = now;
  elapsed += dt;
  updateRxRobot(rig, elapsed, dt, 'idle');
  rig.root.position.y = 0.16 + Math.sin(elapsed * 1.7) * 0.035;
  const happy = rig.waveTimer > 0 ? 1 : 0;
  ringMat.emissiveIntensity = 1.35 + Math.sin(elapsed * 2.2) * 0.25 + happy * 0.9;
  glowMat.opacity = 0.75 + Math.sin(elapsed * 2.2) * 0.15 + happy * 0.2;
  renderer.render(scene, camera);
  raf = requestAnimationFrame(frame);
}

/** Pomaha z roko (za ~2 s) in se razveseli. */
export function waveMiniRobot(): void {
  if (!rig) return;
  rig.waveTimer = 2.0;
  rig.happyTimer = 2.0;
}

function showFallback(el: Element | null): void {
  if (!el) return;
  el.querySelectorAll<HTMLElement>(':scope > svg, :scope > img').forEach((n) => { n.style.display = ''; });
}

/** Postavi malega robotka v element. Vrne false, če 3D ni na voljo (ostane rezervna slika). */
export function mountMiniRobot(el: HTMLElement, opts?: { innerCoreMode?: Parameters<typeof setRobotInnerCoreColor>[1] }): boolean {
  if (!el) return false;
  // Če je 3D medtem izgubljen, ga zgradi na novo (prej je ostalo prazno mesto).
  if (renderer) {
    let lost = false;
    try { lost = renderer.getContext().isContextLost(); } catch { lost = true; }
    if (lost) {
      try { renderer.dispose(); } catch { /* ignore */ }
      renderer = null;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }
  }
  if (!build() || !renderer) return false;
  if (opts && opts.innerCoreMode) setRobotInnerCoreColor(rig, opts.innerCoreMode);
  host = el;
  // Rezervna slika ostane pod platnom (skrita), da robotek nikoli ne izgine.
  el.querySelectorAll<HTMLElement>(':scope > svg, :scope > img').forEach((n) => { n.style.display = 'none'; });
  el.appendChild(renderer.domElement);
  const trigger = (el.closest('button,a') as HTMLElement) || el;
  if (!(trigger as any).__rxMiniWave) {
    (trigger as any).__rxMiniWave = true;
    trigger.addEventListener('pointerenter', waveMiniRobot);
    trigger.addEventListener('focus', waveMiniRobot);
  }
  if (!raf) {
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  return true;
}
