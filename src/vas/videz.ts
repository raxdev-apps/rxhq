/* Videz sveta RXHQ: dan, večer in noč. Vse je v senčilnikih snovi in v eni svetlobni karti,
   zato novi videz doda samo nekaj klicev za risanje (nebo, sij svetilk, šivi, kovanec). */
import * as THREE from 'three';
import usnjeUrl from '../assets/svet/usnje.webp';
import travaUrl from '../assets/svet/trava.webp';
import kovanecUrl from '../assets/svet/kovanec.webp';
import mrxUrl from '../assets/svet/kovanec-mrx.webp';
import { ROB, type Modul } from './modeli';
import { sonce, uraTocna } from './dan';
export type Cas = 'jutro' | 'dan' | 'vecer' | 'noc';
/** 'auto' = kot zunaj: svetloba sledi pravi uri in letnemu času. */
export type Nacin = Cas | 'auto';
export type Luci = { sonce: THREE.DirectionalLight; nebo: THREE.HemisphereLight; polnilo: THREE.DirectionalLight };
/** Območje svetlobne karte v svetu: levi rob x, zadnji rob z in stranica. */
const X0 = -62, Z0 = -86, ST = 124;
const C = (h: string) => new THREE.Color(h), V = (a: number, b: number, c: number) => new THREE.Vector3(a, b, c);
type Set_ = { fog: THREE.Color; fogB: number; fogD: number; env: number; hs: THREE.Color; hg: THREE.Color; hi: number; sc: THREE.Color; si: number; pc: THREE.Color; pi: number; lc: THREE.Color; li: number; lp: THREE.Vector3; e: number; n: number; nb: THREE.Vector3[]; ex: number };
const NABOR: Record<Cas, Set_> = {
  jutro: { fog: C('#a8a08e'), fogB: 85, fogD: 320, env: .48, hs: C('#cfe0dc'), hg: C('#2a4034'), hi: 1.15, sc: C('#ffcfa0'), si: .65, pc: C('#93b8ff'), pi: .4, lc: C('#ffbf86'), li: 2.3, lp: V(62, 27, -24), e: .55, n: 0, nb: [V(.98, .7, .46), V(.8, .62, .55), V(.3, .5, .56), V(.07, .22, .32)], ex: 1.13 },
  dan: { fog: C('#9cc9bd'), fogB: 110, fogD: 360, env: .6, hs: C('#e9f6ee'), hg: C('#31513f'), hi: 1.3, sc: C('#fff0d6'), si: .95, pc: C('#93c5fd'), pi: .4, lc: C('#ffe2b0'), li: 2.4, lp: V(46, 46, -20), e: 0, n: 0, nb: [V(.86, .93, .84), V(.62, .82, .79), V(.33, .66, .68), V(.1, .4, .48)], ex: 1.12 },
  vecer: { fog: C('#5b5a4c'), fogB: 95, fogD: 330, env: .42, hs: C('#86c7bd'), hg: C('#22362c'), hi: 1.18, sc: C('#ffb27a'), si: .55, pc: C('#5b9dff'), pi: .5, lc: C('#ff9d55'), li: 2.5, lp: V(-62, 32, -26), e: 1, n: 0, nb: [V(.98, .55, .25), V(.6, .42, .34), V(.08, .27, .28), V(.015, .07, .09)], ex: 1.14 },
  noc: { fog: C('#16262c'), fogB: 90, fogD: 320, env: .3, hs: C('#6f9fc4'), hg: C('#16241f'), hi: .95, sc: C('#8fb4ff'), si: .4, pc: C('#5b9dff'), pi: .45, lc: C('#9dbcff'), li: 1.15, lp: V(40, 48, -14), e: 1, n: 1, nb: [V(.05, .11, .15), V(.03, .085, .13), V(.014, .045, .085), V(.004, .012, .03)], ex: 1.2 },
};
const VEK = ['lp'] as const, STEV = ['fogB', 'fogD', 'env', 'hi', 'si', 'pi', 'li', 'e', 'n', 'ex'] as const, BAR = ['fog', 'hs', 'hg', 'sc', 'pc', 'lc'] as const;
const kopija = (s: Set_): Set_ => ({ ...s, fog: s.fog.clone(), hs: s.hs.clone(), hg: s.hg.clone(), sc: s.sc.clone(), pc: s.pc.clone(), lc: s.lc.clone(), lp: s.lp.clone(), nb: s.nb.map((v) => v.clone()) });
const proti = (a: Set_, s: Set_, k: number) => { for (const q of STEV) a[q] += (s[q] - a[q]) * k; for (const q of BAR) a[q].lerp(s[q], k); for (const q of VEK) a[q].lerp(s[q], k); a.nb.forEach((v, i) => v.lerp(s.nb[i], k)); return a; };
/** Svetloba ob uri h: noč, jutro, dan, večer in vmes mehki prehodi; sonce gre od vzhoda (desno) proti zahodu (levo). */
export function poUri(h: number, d = new Date()): Set_ {
  const { vzhod: v, zahod: z } = sonce(d), K: [number, Cas][] = [[-1, 'noc'], [v - 1.2, 'noc'], [v, 'jutro'], [v + .8, 'jutro'], [v + 2, 'dan'], [z - 1.9, 'dan'], [z - .3, 'vecer'], [z + 2.2, 'vecer'], [z + 4.2, 'noc'], [40, 'noc']];
  if (h < v - 1.2 && h + 24 < z + 4.2) h += 24;
  let i = 0; while (i < K.length - 2 && h >= K[i + 1][0]) i++;
  const f = Math.min(1, Math.max(0, (h - K[i][0]) / (K[i + 1][0] - K[i][0]))), a = kopija(NABOR[K[i][1]]), b = kopija(NABOR[K[i + 1][1]]);
  const lok = (t: number) => { const u = Math.PI * Math.min(1, Math.max(0, (t - v) / (z - v))); return V(62 * Math.cos(u), 27 + 27 * Math.sin(u), -24); };
  if (K[i][1] === 'dan') a.lp.copy(lok(K[i][0])); if (K[i + 1][1] === 'dan') b.lp.copy(lok(K[i + 1][0]));
  proti(a, b, f * f * (3 - 2 * f)); if (K[i][1] === 'dan' && K[i + 1][1] === 'dan') a.lp.copy(lok(h)); return a;
}
const tekstura = (u: string) => { const t = new THREE.TextureLoader().load(u); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
interface Osv { d?: number; h?: number; w?: number; wh?: number }
export class Videz {
  readonly usnje = tekstura(usnjeUrl); private trava = tekstura(travaUrl); private kov = tekstura(kovanecUrl); private kovM = tekstura(mrxUrl);
  readonly snov: Record<string, THREE.Material> = {};
  private u = { uE: { value: 1 }, uL: { value: null as THREE.Texture | null }, uM: { value: 1 }, uT: { value: 0 } };
  private rt = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, generateMipmaps: false }); private kS = new THREE.Scene(); private kK = new THREE.OrthographicCamera(-ST / 2, ST / 2, ST / 2, -ST / 2, 1, 200);
  private kA: THREE.InstancedBufferAttribute[] = []; private kG!: THREE.InstancedBufferGeometry; private hG!: THREE.InstancedBufferGeometry; private hA!: THREE.InstancedBufferAttribute;
  private nebo!: THREE.Mesh; private nU = { a: { value: V(0, 0, 0) }, b: { value: V(0, 0, 0) }, c: { value: V(0, 0, 0) }, d: { value: V(0, 0, 0) }, z: { value: 0 } };
  private zdaj: Set_ | null = null; private kljuc = ''; private cilj: Set_ | null = null; private sLp = V(0, 0, 0); private zarnice: THREE.Mesh[] = []; private dodano: THREE.Object3D[] = [];
  /** Svetlobna karta je zastarela (nekaj se je zgradilo, zraslo ali prebudilo). */
  umazano = true;
  constructor(private scene: THREE.Scene, private renderer: THREE.WebGLRenderer, private M: Record<string, THREE.Material>, private luc: () => THREE.DirectionalLight) { this.u.uL.value = this.rt.texture; this.karta0(); }
  /** Snovi doda temnejši rob pri tleh, svetlobo iz karte in po želji toplo pročelje. Brez dodatnega izrisa. */
  osvetli<T extends THREE.Material>(m: T, o: Osv = {}): T {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHp;varying float vHn;').replace('#include <project_vertex>', `#include <project_vertex>
{vec4 q=vec4(transformed,1.);vec3 nn=objectNormal;
#ifdef USE_INSTANCING
q=instanceMatrix*q;nn=mat3(instanceMatrix)*nn;
#endif
vHp=(modelMatrix*q).xyz;vHn=normalize(mat3(modelMatrix)*nn).y;}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHp;varying float vHn;uniform sampler2D uL;uniform float uE;uniform float uM;')
        .replace('#include <color_fragment>', `#include <color_fragment>
{float aH=mix(${(o.d ?? .42).toFixed(2)},1.,smoothstep(.1,${(o.h ?? 2.6).toFixed(1)},vHp.y));diffuseColor.rgb*=mix(aH,1.,smoothstep(.5,.9,vHn));}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{vec3 kL=texture2D(uL,vec2(vHp.x+${(-X0).toFixed(1)},${(Z0 + ST).toFixed(1)}-vHp.z)/${ST.toFixed(1)}).rgb*(1.-smoothstep(1.6,5.,vHp.y))*uM;
totalEmissiveRadiance+=kL*(diffuseColor.rgb*1.5+mix(.05,.4,smoothstep(.4,.9,vHn)));
${o.w ? `totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.62,.26)*${o.w.toFixed(2)}*mix(.22,1.,uE)*(1.-smoothstep(.0,${(o.wh ?? 10).toFixed(1)},vHp.y));` : ''}}`);
    };
    const k = 'sv' + JSON.stringify(o); m.customProgramCacheKey = () => k; m.needsUpdate = true; return m;
  }
  /** Snovi vasi: temen les, usnje in brušen grafit; ista imena kot prej. */
  snovi(M: Record<string, any>) {
    M.hrast.color.set('#6d4a33'); M.hrast.roughness = .42; M.oreh.color.set('#8a5636'); M.grafit.color.set('#26302f'); M.grafit.roughness = .42; M.crna.color.set('#12181a'); M.robot.map = this.usnje; M.robot.color.set('#a2a2a2'); M.robot.roughness = .55; M.barvno.color.set('#b0b0b0');
    M.usnje = new THREE.MeshStandardMaterial({ vertexColors: true, map: this.usnje, color: '#222d28', roughness: .5, metalness: .05 });
    for (const k of ['hrast', 'oreh', 'grafit', 'crna', 'jeklo', 'medenina', 'barvno', 'robot', 'stena0', 'stena1', 'usnje']) this.osvetli(M[k]);
  }
  /** Snov za hišice (H) in Kovnico (K): topla okna in osvetljeno pročelje. */
  za(id: string, kje?: 'H' | 'K') {
    const b = this.M[id]; if (!kje) return b;
    if (id === 'steklo') return (this.snov.okno ??= new THREE.MeshStandardMaterial({ color: '#ffcf8a', emissive: '#ff9f3c', emissiveIntensity: .55, transparent: true, opacity: .34, depthWrite: false, roughness: .2 }));
    if (!['barvno', 'jeklo', 'medenina', 'stena1', 'stena3', 'hrast'].includes(id)) return b;
    return (this.snov[kje + id] ??= this.osvetli(Object.assign(b.clone(), id === 'stena1' ? { color: C('#e8b79a') } : {}), kje === 'H' ? { w: .62, wh: 5.5 } : { w: .7, wh: 30, d: .7 }));
  }
  /** Trata: lažja snov brez odsevov z nežno teksturo. */
  tla(barva: string, w: number, d: number) { const t = this.trava.clone(); t.repeat.set(w / 26, d / 26); return this.osvetli(new THREE.MeshLambertMaterial({ color: C(barva).lerp(C('#5a5a3c'),.14).multiplyScalar(1.4), map: t }), { d: 1 }); }
  private karta0() {
    const N = 1300, p = new THREE.PlaneGeometry(2, 2); p.rotateX(-Math.PI / 2); const g = (this.kG = new THREE.InstancedBufferGeometry()); g.index = p.index; g.attributes.position = p.attributes.position;
    for (const [n, k] of [['p', 2], ['s', 3], ['k', 3]] as [string, number][]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * k), k); g.setAttribute(n, a); this.kA.push(a); }
    const q = new THREE.Mesh(g, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide,
      vertexShader: 'attribute vec2 p;attribute vec3 s;attribute vec3 k;varying vec2 u;varying vec3 S;varying vec3 K;void main(){u=position.xz*s.xy;S=s;K=k;gl_Position=projectionMatrix*viewMatrix*vec4(p.x+u.x,0.,p.y+u.y,1.);}',
      fragmentShader: 'varying vec2 u;varying vec3 S;varying vec3 K;void main(){vec2 q=max(abs(u)-(S.xy-S.z),0.);float d=1.-clamp(length(q)/S.z,0.,1.);gl_FragColor=vec4(K*d*d,1.);}' })); q.frustumCulled = false; this.kS.add(q);
    this.kK.position.set(X0 + ST / 2, 100, Z0 + ST / 2); this.kK.up.set(0, 0, -1); this.kK.lookAt(X0 + ST / 2, 0, Z0 + ST / 2); this.kK.updateMatrixWorld();
    const h = (this.hG = new THREE.InstancedBufferGeometry()), r = new THREE.PlaneGeometry(2, 2); h.index = r.index; h.attributes.position = r.attributes.position; h.setAttribute('p', (this.hA = new THREE.InstancedBufferAttribute(new Float32Array(260 * 4), 4))); h.instanceCount = 0;
    const z = new THREE.Mesh(h, new THREE.ShaderMaterial({ uniforms: this.u as any, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor, vertexShader: 'attribute vec4 p;varying vec2 u;void main(){u=position.xy;vec4 c=viewMatrix*vec4(p.xyz,1.);c.xy+=u*1.15*p.w;c.z+=.4;gl_Position=projectionMatrix*c;}', fragmentShader: 'uniform float uM;varying vec2 u;void main(){float d=max(0.,1.-length(u));gl_FragColor=vec4(vec3(1.,.72,.38)*d*d*.5*uM,1.);\n#include <colorspace_fragment>\n}' })); z.frustumCulled = false; z.renderOrder = 4; this.dodaj(z);
    // nebo rišemo za vsem drugim, zato grafika obarva samo tisto, kar se res vidi
    this.nebo = new THREE.Mesh(new THREE.SphereGeometry(230, 20, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.nU, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 a;uniform vec3 b;uniform vec3 c;uniform vec3 d;uniform float z;varying vec3 v;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
void main(){vec3 n=normalize(v);float y=n.y;vec3 k=mix(a,b,smoothstep(-.03,.09,y));k=mix(k,c,smoothstep(.05,.24,y));k=mix(k,d,smoothstep(.2,.75,y));if(z>.01){vec2 q=vec2(atan(n.x,n.z)*70.,y*95.),i=floor(q),f=fract(q)-.5;k+=step(.985,h(i))*smoothstep(.16,.03,length(f))*smoothstep(.12,.4,y)*z;}gl_FragColor=vec4(k,1.);
#include <colorspace_fragment>
}` })); this.nebo.position.set(0, -6, -40); this.nebo.renderOrder = .9; this.nebo.frustumCulled = false; this.dodaj(this.nebo);
  }
  private dodaj(o: THREE.Object3D) { this.scene.add(o); this.dodano.push(o); }
  /** Zbere vse, kar sveti, in enkrat nariše v karto. */
  private zapeci(koreni: THREE.Object3D[]) {
    const [P, S, K] = this.kA, W = new THREE.Matrix4(), A = new THREE.Matrix4(), v = new THREE.Vector3(), c = new THREE.Color(), e = new THREE.Color(); let n = 0, h = 0;
    const dodaj = (x: number, y: number, z: number, w: number, d: number, luc: boolean) => {
      const jug = z > -9 && z < 8.6; if (luc && h < 260 && w < 1.2 && d < 1.2) this.hA.setXYZW(h++, x, y, z, jug ? .5 : 1);
      if (n >= 1300 || y > 6 || (z > -22 && !luc && y > .6)) return; const big = Math.max(w, d) > 6, r = luc ? 3.2 : big ? .8 : 1.1, m = luc ? (jug ? .16 : .44) : big ? .26 : .3; if (luc) c.setRGB(1, .62, .27);
      P.setXY(n, x, z); S.setXYZ(n, w / 2 + r, d / 2 + r, r); K.setXYZ(n++, c.r * m, c.g * m, c.b * m);
    };
    const hodi = (o: THREE.Object3D) => { if (!o.visible) return; const l = o.userData.luci as number[][] | undefined, q = o as THREE.InstancedMesh; if (l && q.isInstancedMesh) for (let i = 0; i < q.count; i++) { q.getMatrixAt(i, A); W.multiplyMatrices(q.matrixWorld, A); const s = W.getMaxScaleOnAxis(); if (s < .4) continue; const b = W.elements; if (q.instanceColor) q.getColorAt(i, e); else e.set('#fff'); for (const a of l) { v.set(a[0], a[1], a[2]).applyMatrix4(W); c.setRGB(a[6], a[7], a[8]).multiply(e); dodaj(v.x, v.y, v.z, Math.abs(b[0]) * a[3] + Math.abs(b[8]) * a[5], Math.abs(b[2]) * a[3] + Math.abs(b[10]) * a[5], a[9] === 1); } } o.children.forEach(hodi); };
    koreni.forEach((k) => { k.updateWorldMatrix(true, true); hodi(k); });
    for (const o of this.zarnice) { const m = o.material as THREE.MeshBasicMaterial; if (m.color.r + m.color.g < 1) continue; let p: THREE.Object3D | null = o, z = true; while (p && p.type !== 'Scene') { if (!p.visible && p.parent?.type !== 'Scene') z = false; p = p.parent; } if (!z) continue; o.getWorldPosition(v); dodaj(v.x, v.y, v.z, .3, .3, true); }
    for (const a of [P, S, K, this.hA]) a.needsUpdate = true; this.kG.instanceCount = n; this.hG.instanceCount = h;
    const r = this.renderer, t = r.getRenderTarget(), b = new THREE.Color(), al = r.getClearAlpha(), ac = r.autoClear; r.getClearColor(b); r.setRenderTarget(this.rt); r.setClearColor(0x000000, 1); r.autoClear = true; r.render(this.kS, this.kK); r.setRenderTarget(t); r.setClearColor(b, al); r.autoClear = ac;
  }
  /** Pisarne: temen pod, usnjene preproge s šivom. Robotki in njihove barve ostanejo. */
  pisarne(hq: THREE.Object3D, robotki: THREE.Object3D[]) {
    const jih = new Set<THREE.Material>(), h = { h: 0, s: 0, l: 0 }, B = new THREE.Box3(), z = new THREE.Vector3(), q = new THREE.Vector3(), siv: number[][] = [], sb: string[] = [], izp = new Set(robotki); hq.updateMatrixWorld(true);
    const hodi = (x: THREE.Object3D) => { if (izp.has(x)) return; const o = x as THREE.Mesh, m = o.material as THREE.MeshStandardMaterial; if (o.isMesh && m && !Array.isArray(m) && !(o as any).isInstancedMesh) {
      if ((m as any).isMeshBasicMaterial && !m.map && ['ffe4b0', 'fff2cf', 'ffe4b5'].includes(m.color.getHexString())) this.zarnice.push(o);
      if (m.isMeshStandardMaterial && !m.transparent) { B.setFromObject(o); B.getSize(z); B.getCenter(q); m.color.getHSL(h);
        if (z.y < .12 && z.x > 3 && z.z > 2 && z.x < 9 && z.z < 8 && Math.abs(q.x) < 26 && Math.abs(q.z) < 9 && B.max.y < .6 && !m.map) { const uv = o.geometry.attributes.uv; if (uv && !o.geometry.userData.sv) { o.geometry.userData.sv = 1; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * z.x / 2.6, uv.getY(i) * z.z / 2.6); } m.map = this.usnje; m.roughness = .5; siv.push([B.min.x + .24, B.max.x - .24, B.min.z + .24, B.max.z - .24, B.max.y + .015]); sb.push('#' + m.color.clone().lerp(C('#ffffff'), .3).getHexString()); }
        if (!jih.has(m)) { jih.add(m); if (m.map && m.color.getHexString() === 'ffffff' && m.map !== this.usnje) { m.color.set('#6d4a33'); m.roughness = .42; } this.osvetli(m, { d: .55, h: 1.4 }); } } }
      x.children.forEach(hodi); }; hodi(hq);
    const g = this.sivi(siv.flatMap(([a, b, c, d, y], i) => [[a, c, b, c, y, sb[i]], [a, d, b, d, y, sb[i]], [a, c, a, d, y, sb[i]], [b, c, b, d, y, sb[i]]] as Crta[]), .5); if (g) hq.add(g);
  }
  /** Šivi so ena sama mreža. tok = po njih potuje svetloba proti Kovnici. */
  sivi(l: Crta[], m = 1, tok = false) {
    const p: number[][] = [], b: string[] = []; for (const [x0, z0, x1, z1, y, c] of l) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(d / (1.05 * m))); for (let i = 0; i < n; i++) { const f = (i + .5) / n; p.push([x0 + (x1 - x0) * f, y, z0 + (z1 - z0) * f, Math.atan2(-(z1 - z0), x1 - x0), f * d]); b.push(c); } } if (!p.length) return null;
    const g = new THREE.CapsuleGeometry(.075, .5, 2, 6); g.rotateZ(Math.PI / 2); g.scale(1, .55, 1); g.deleteAttribute('uv'); const mt = new THREE.MeshBasicMaterial({ toneMapped: false }), q = new THREE.InstancedMesh(g, mt, p.length), o = new THREE.Object3D(), c = new THREE.Color();
    if (tok) { g.setAttribute('f', new THREE.InstancedBufferAttribute(new Float32Array(p.map((a) => a[4])), 1)); mt.onBeforeCompile = (s) => { s.uniforms.uT = this.u.uT; s.vertexShader = 'attribute float f;varying float vF;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=f;'); s.fragmentShader = 'uniform float uT;varying float vF;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat k=fract((vF-uT*5.)/11.);diffuseColor.rgb*=.55+.75*smoothstep(.72,1.,k);'); }; }
    p.forEach((a, i) => { o.position.set(a[0], a[1], a[2]); o.rotation.set(0, a[3], 0); o.scale.setScalar(m); o.updateMatrix(); q.setMatrixAt(i, o.matrix); q.setColorAt(i, c.set(b[i])); }); q.frustumCulled = false; return q;
  }
  poti() { const l: Crta[] = []; for (const e of [-1, 1]) l.push([e * 3.55, -31.8, e * 3.55, -55.4, .2, '#5fe39a']); ROB.forEach((r, i) => l.push([r.x, -57.2 + ((i < 3 ? i : 5 - i) - 1) * .72, Math.sign(r.x) * 4.6, -57.2 + ((i < 3 ? i : 5 - i) - 1) * .72, .16, r.c])); return this.sivi(l, 1, true)!; }
  /** Kovanec na Kovnici, polmer 1: RX za zlato palačo, mRX za vse prej. */
  kovanec(mrx = false) {
    const g = new THREE.Group(), t = mrx ? this.kovM : this.kov, d = new THREE.Mesh(new THREE.CylinderGeometry(.965, .965, .16, 48), new THREE.MeshStandardMaterial({ color: mrx ? '#b9bec4' : '#e0a63c', metalness: .85, roughness: .28, emissive: mrx ? '#3c4248' : '#7a4a08', emissiveIntensity: .5 })); d.rotation.x = Math.PI / 2; g.add(d);
    const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: mrx ? .2 : .42, alphaTest: .4, roughness: .4 }); for (const s of [0, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); p.position.z = s ? -.085 : .085; p.rotation.y = s ? Math.PI : 0; g.add(p); } return g;
  }
  /** Vsako sličico: mehak prehod med dnevom, večerom in nočjo. */
  svetloba(nacin: Nacin, dt: number, L: Luci, kraj: THREE.Color, koreni: THREE.Object3D[], miruje: boolean) {
    const h = uraTocna(), kl = nacin === 'auto' ? 'a' + h.toFixed(2) : nacin; if (kl !== this.kljuc) { this.kljuc = kl; this.cilj = nacin === 'auto' ? poUri(h) : NABOR[nacin]; }
    const s = this.cilj!, luc = this.luc(), a = (this.zdaj ??= kopija(s)); proti(a, s, 1 - Math.exp(-2.6 * dt));
    // sonce premaknemo in senco narišemo na novo samo, ko se res opazi; ob preklopu naravnost na novo mesto
    if (this.sLp.distanceTo(s.lp) > .5) { this.sLp.copy(s.lp); luc.position.copy(s.lp); luc.shadow.needsUpdate = true; }
    const sc = this.scene, f = sc.fog as THREE.Fog; f.color.copy(a.fog); f.near = a.fogB; f.far = a.fogD; (sc.background as THREE.Color).copy(a.fog); sc.environmentIntensity = a.env;
    L.nebo.color.copy(a.hs); L.nebo.groundColor.copy(a.hg); L.nebo.intensity = a.hi; L.sonce.color.copy(a.sc); L.sonce.intensity = a.si; L.polnilo.color.copy(a.pc); L.polnilo.intensity = a.pi; luc.color.copy(a.lc); luc.intensity = a.li; this.renderer.toneMappingExposure = a.ex;
    const t = 1 - a.e, dn = (v: THREE.Vector3, i: number) => v.copy(a.nb[i]).multiply(this.tmp.set(1 + (kraj.r / .397 - 1) * t * .7, 1 + (kraj.g / .624 - 1) * t * .7, 1 + (kraj.b / .552 - 1) * t * .7)); dn(this.nU.a.value, 0); dn(this.nU.b.value, 1); dn(this.nU.c.value, 2); dn(this.nU.d.value, 3); this.nU.z.value = a.n * .8 + a.e * .12;
    this.u.uE.value = a.e; this.u.uM.value = .3 + .7 * a.e; this.u.uT.value = (this.u.uT.value + dt) % 1100;
    if (this.umazano && miruje) { this.umazano = false; this.zapeci(koreni); }
  }
  private tmp = new THREE.Vector3();
  dispose() { for (const o of this.dodano) { this.scene.remove(o); (o as THREE.Mesh).geometry?.dispose(); ((o as THREE.Mesh).material as THREE.Material)?.dispose(); } this.kG.dispose(); this.rt.dispose(); [this.usnje, this.trava, this.kov, this.kovM].forEach((t) => t.dispose()); Object.values(this.snov).forEach((m) => m.dispose()); }
}
type Crta = [number, number, number, number, number, string];
/** Modul si zapomni, kje sveti; mreža to nosi s seboj. */
export const zapisi = (q: THREE.Object3D, m: Modul, k: string) => { const l = m.luci.get(k as never); if (l) q.userData.luci = l; };
