/* RXHQ vas v slogu pisarn: hrast, oreh, grafit, steklo, medenina in barvna črta vsakega robotka.
   Hiša in linija sta modula: vsak material je en klic za risanje za vseh šest robotkov skupaj. */
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as R from '../three/rxVoxelRobot';
/** Vrstni red lijakov pri Kovnici je enak kot postavitev delavnic od leve proti desni. */
export const ROB=[{id:'creator',ime:'INŽENIR',c:'#3d9bf5',x:-43,n:152},{id:'oracle',ime:'ARHITEKT',c:'#e23d45',x:-29,n:96},{id:'scout',ime:'MOJSTER',c:'#35d07f',x:-15,n:128},{id:'closer',ime:'KREATIVC',c:'#ff7f3f',x:15,n:110},{id:'sparky',ime:'ANALITIK',c:'#a468f5',x:29,n:104},{id:'manager',ime:'BANKIR',c:'#f1b63a',x:43,n:84}];
export type K='hrast'|'oreh'|'stena'|'grafit'|'crna'|'jeklo'|'medenina'|'steklo'|'barvno'|'sij'|'robot'|'robotsij'|'robottemna'|'topla'|'usnje';
const HZ=-65,LZ=-43.6;
export class Modul{p=new Map<K,THREE.BufferGeometry[]>();/** Kje sveti: sredina, velikost, barva, 1 = svetilka. */luci=new Map<K,number[][]>();
 private add(k:K,g:THREE.BufferGeometry,m:THREE.Matrix4,c?:string){g=g.index?g.toNonIndexed():g;if(k==='hrast'||k==='oreh'||k==='stena'||k==='usnje'||k==='robot'){const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,s=k==='hrast'?.12:k==='oreh'?.34:.3;const box=new THREE.Box3().setFromBufferAttribute(p as any),d=box.getSize(new THREE.Vector3()),dol=d.x>=d.y&&d.x>=d.z?0:d.y>=d.z?1:2,off=(this.p.get(k)?.length||0)*.37;for(let i=0;i<p.count;i++){const P=[p.getX(i),p.getY(i),p.getZ(i)],N=[Math.abs(n.getX(i)),Math.abs(n.getY(i)),Math.abs(n.getZ(i))],a=N[0]>N[1]&&N[0]>N[2]?0:N[1]>N[2]?1:2;let q=[0,1,2].filter(z=>z!==a);if(q[1]===dol)q=[q[1],q[0]];u.setXY(i,P[q[0]]*s+off,P[q[1]]*s+off*.7)}}
  g.applyMatrix4(m);const col=new THREE.Color(c||'#ffffff');if(k==='sij'||k==='robotsij'||k==='topla'){g.computeBoundingBox();const b=g.boundingBox!,s=b.getSize(new THREE.Vector3()),q=b.getCenter(new THREE.Vector3());let l=this.luci.get(k);if(!l)this.luci.set(k,l=[]);l.push([q.x,q.y,q.z,s.x,s.y,s.z,col.r,col.g,col.b,k==='topla'?1:0])}const a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3){a[i]=col.r;a[i+1]=col.g;a[i+2]=col.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));for(const q of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(q))g.deleteAttribute(q);let l=this.p.get(k);if(!l)this.p.set(k,l=[]);l.push(g)}
 private m=(x:number,y:number,z:number,rx=0,ry=0,rz=0)=>new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z);
 /** Kvader: y je spodnji rob. o: rx, ry, rz, r = zaobljenost, c = barva */
 b(k:K,x:number,y:number,z:number,w:number,h:number,d:number,o:any={}){const r=o.r&&Math.min(w,h,d)>.13?o.r:0;this.add(k,r?new RoundedBoxGeometry(w,h,d,1,Math.min(r,w/2.01,h/2.01,d/2.01)):new THREE.BoxGeometry(w,h,d),this.m(x,y+h/2,z,o.rx,o.ry,o.rz),o.c);return this}
 g(k:K,q:THREE.BufferGeometry,x=0,y=0,z=0,c?:string){this.add(k,q,this.m(x,y,z),c);return this}
 v(k:K,x:number,y:number,z:number,r1:number,r2:number,h:number,o:any={}){this.add(k,new THREE.CylinderGeometry(r1,r2,h,o.s||14),this.m(x,y+h/2,z,o.rx,o.ry,o.rz),o.c);return this}
 t(k:K,x:number,y:number,z:number,r:number,q:number,o:any={}){this.add(k,new THREE.TorusGeometry(r,q,8,28),this.m(x,y,z,o.rx,o.ry,o.rz),o.c);return this}
 l(x:number,y:number,z:number,s:number,c='#2d7a53'){this.add('barvno',new THREE.DodecahedronGeometry(s,0),this.m(x,y,z,.3,x*3+z,0).scale(new THREE.Vector3(1,1.15,1)),c);return this}
 rastlina(x:number,z:number,s=1,y=.26){this.v('barvno',x,y,z,.3*s,.21*s,.48*s,{c:'#b86646'});this.l(x,y+.78*s,z,.38*s).l(x+.2*s,y+.98*s,z+.13*s,.27*s,'#37905f').l(x-.18*s,y+.94*s,z-.1*s,.25*s,'#2a704c');return this}
 luc(x:number,z:number,s=1,y=.26){this.v('medenina',x,y,z,.3*s,.32*s,.07*s).v('crna',x,y,z,.035*s,.035*s,2*s,{s:8}).v('topla',x,y+1.9*s,z,.22*s,.36*s,.42*s);return this}
 miza(x:number,z:number,w:number,d:number,h=.95,y=.26){this.b('oreh',x,y+h-.11,z,w,.13,d,{r:.03}).b('medenina',x,y+h-.13,z+d/2-.01,w-.1,.03,.03);for(const a of[-1,1]){for(const e of[-1,1])this.b('crna',x+a*(w/2-.12),y,z+e*(d/2-.1),.08,h-.1,.08);this.b('crna',x+a*(w/2-.12),y+.22,z,.05,.05,d-.2)}this.b('crna',x,y+.22,z-d/2+.1,w-.24,.05,.05);return this}
 zaslon(x:number,y:number,z:number,w:number,h:number,ry=0){this.b('crna',x,y,z,w,h,.09,{r:.03,ry});return this}
 kocka(k:K,x:number,y:number,z:number,s:number,ry=0,c?:string){this.b(k,x,y,z,s,s,s,{r:s*.12,ry,c});return this}
}
function stresica(m:Modul,k:K,x:number,y:number,z:number,w:number,l:number,a:number,d=.16,o:any={}){m.b(k,x,y,z,w,d,l,{rx:a,...o})}
export function hisa(st:number){const m=new Modul,W=9.6,D=7.2,H=3.7;
 m.b('grafit',0,-.36,.4,W+1.5,.62,D+3.4,{r:.1}).b('robotsij',0,.05,.4+D/2+1.72,W+1.2,.09,.05);for(const s of[-1,1])m.b('robotsij',s*(W/2+.77),.05,.4,.05,.09,D+3);
 m.b('hrast',0,.26,0,W,.06,D).b('hrast',0,.24,D/2+.95,W,.06,1.75).b('robot',-.9,.32,.3,5.6,.02,3.9,{r:.01});
 // stene: zadaj in levo polne, spredaj in desno steklo
 const zid=(x:number,z:number,w:number,d:number,h=H)=>m.b('stena',x,.3,z,w,h,d);zid(0,-D/2,W,.3);zid(-W/2,-.0,.3,D);if(st===0){for(let i=0;i<Math.floor(W/.44);i++)m.b('oreh',-W/2+.4+i*.44,.34,-D/2-.2,.2,H-.1,.1);for(let i=0;i<15;i++)m.b('oreh',-W/2-.2,.34,-D/2+.45+i*.44,.1,H-.1,.2);for(let i=0;i<9;i++)m.b('oreh',-W/2+.75+i*.3,.4,-D/2+.2,.13,2.6,.08)}
 for(const x of[-W/2,-1.75,1.35,W/2]){m.b('crna',x,.3,D/2,.2,H,.2)}for(const z of[-D/2,0])m.b('crna',W/2,.3,z,.2,H,.2);m.b('grafit',0,.3+H-.02,D/2,W+.3,.24,.28,{r:.04}).b('grafit',0,.3+H-.02,-D/2,W+.3,.24,.34,{r:.04});for(const s of[-1,1])m.b('grafit',s*W/2,.3+H-.02,0,.28,.24,D+.2,{r:.04});m.b('robotsij',0,.3+H-.07,D/2+.13,W,.05,.03);
 m.b('steklo',-3.27,.5,D/2,2.85,H-.4,.05).b('steklo',-.2,.5,D/2,2.9,H-.4,.05).b('steklo',W/2,.5,-1.8,.05,H-.4,3.4).b('steklo',W/2,.5,1.8,.05,H-.4,3.4);for(const x of[-3.27,-.2])m.b('grafit',x,.3,D/2,2.9,.22,.14).b('crna',x,2.3,D/2,2.85,.06,.09);m.b('grafit',W/2,.3,0,.14,.22,D-.2);
 // vrata
 m.b('oreh',3.05,.3,D/2+.02,3.1,.1,.3).b('oreh',2.45,.34,D/2+.34,1.55,2.9,.12,{ry:-.42,r:.02}).b('medenina',2.98,1.5,D/2+.62,.08,.6,.08).b('steklo',4,.34,D/2,1.2,2.9,.05).b('grafit',3.05,3.24,D/2,3.2,.14,.2);
 // streha: dvokapna, na sredini strešno okno, da se vidi v hiško
 const hy=2.1,l=Math.hypot(D/2+.6,hy),a=Math.atan2(hy,D/2+.6),cy=.3+H+.16+hy/2,cz=(D/2+.6)/2;
 for(const s of[-1,1]){for(const[x,w]of s>0?[[-3.75,3.1],[3.75,3.1]]:[[0,W+1]])stresica(m,'robot',x,cy,s*cz,w,l,s*a);for(let i=0;i<(s>0?8:14);i++){const x=s>0?(i<4?-5.1+i*.88:2.45+(i-4)*.88):-5.1+i*.785;stresica(m,'robottemna',x,cy+.13,s*cz,.09,l,s*a,.09)}}
 stresica(m,'steklo',0,cy+.02,cz,4.3,l,a,.06);for(const x of[-2.2,-.73,.73,2.2])stresica(m,'crna',x,cy+.02,cz,.12,l,a,.17);stresica(m,'crna',0,cy+.05,cz,4.4,.1,a,.12);
 m.b('grafit',0,.3+H+hy+.16,0,W+1.1,.2,.42,{r:.06}).b('robotsij',0,.3+H+hy+.35,0,W+.9,.05,.08);
 for(const s of[-1,1])for(let i=0;i<6;i++){const f=(i+.5)/6;m.b('stena',s*W/2,.3+H+.18+f*hy-hy/12,0,.26,hy/6+.01,(D-.3)*(1-f))}
 for(const s of[-1,1])m.b('grafit',s*(W/2+.45),.3+H+.06,D/2+.62,.12,.16,.12);m.b('grafit',0,.3+H+.02,D/2+.68,W+1,.16,.16,{r:.05});m.v('jeklo',W/2+.42,.3,D/2+.68,.06,.06,H,{s:8});
 m.v('grafit',-2.9,5.2,-1.7,.42,.42,1.9).v('medenina',-2.9,7.05,-1.7,.5,.5,.12).v('grafit',-2.9,7.3,-1.7,.3,.55,.18);
 // notranjost: miza z zaslonom, polica s kockami, kavč, luč, slika
 m.miza(-1.5,-.7,3.1,1.35).zaslon(-1.5,1.42,-.95,1.7,.95).b('robotsij',-1.75,1.95,-.89,.8,.07,.02).b('robotsij',-1.55,1.72,-.89,1.2,.05,.02).b('crna',-1.5,1.2,-.95,.5,.24,.08).b('crna',-1.5,1.21,-.45,.95,.04,.3).v('barvno',-.45,1.21,-.45,.09,.08,.18,{c:'#f7f1e6'}).v('grafit',-1.5,.32,-2.1,.35,.4,.55).b('grafit',-1.5,.85,-2.1,.85,.16,.8,{r:.07}).b('grafit',-1.5,.95,-2.5,.85,1.05,.16,{r:.07});
 m.b('crna',2.4,.32,-D/2+.5,2.4,2.75,.6,{r:.03});for(let r=0;r<3;r++)for(let i=0;i<4;i++)if((r*4+i)%5!==3)m.kocka((i+r)%3===0?'robot':'hrast',1.58+i*.55,.55+r*.86,-D/2+.85,.42);for(let r=0;r<3;r++)m.b('robotsij',2.4,.45+r*.86,-D/2+.82,2.1,.03,.03);
 m.b('oreh',3.35,.32,1.1,1.25,.16,2.7,{r:.03}).b('grafit',3.35,.46,1.1,1.3,.42,2.7,{r:.12}).b('grafit',3.92,.75,1.1,.3,.75,2.7,{r:.12});for(const s of[-1,1])m.b('grafit',3.35,.6,1.1+s*1.3,1.3,.52,.26,{r:.1});m.b('robot',3.65,.9,.4,.2,.5,.5,{r:.1,rz:-.2}).b('barvno',3.65,.9,1.8,.2,.5,.5,{r:.1,rz:-.2,c:'#e6ded3'});
 m.luc(-4,-2.6,1.2,.3).rastlina(-3.9,2.7,1.15,.3).v('oreh',1.4,.32,1.4,.55,.55,.08).v('crna',1.4,.36,1.4,.05,.05,.5,{s:8}).v('oreh',1.4,.85,1.4,.6,.6,.09).v('barvno',1.5,.94,1.3,.08,.07,.16,{c:'#f7f1e6'});
 // terasa
 m.rastlina(-4.5,D/2+1.5,1.25,.28).rastlina(4.6,D/2+1.5,1.25,.28).b('oreh',-2.4,.62,D/2+1.05,2.4,.1,.6,{r:.03}).b('crna',-3.4,.28,D/2+1.05,.08,.36,.5).b('crna',-1.4,.28,D/2+1.05,.08,.36,.5).b('robot',-2.9,.72,D/2+1.05,.6,.16,.5,{r:.06});for(const x of[-4.8,1.35]){m.b('crna',x,2.55,D/2+.22,.16,.5,.24,{r:.03}).b('topla',x,2.62,D/2+.33,.1,.34,.06)}
 for(let i=0;i<2;i++)m.b('oreh',3,.02-i*.1,D/2+2.35+i*.42,2.6,.16,.5,{r:.02});
 // temelj za poznejšo gradnjo zadaj
 m.b('grafit',0,-.36,-9.6,W+1.5,.5,8.2,{r:.1});for(const s of[-1,1]){m.b('robotsij',0,.15,-9.6+s*3.7,W+.4,.03,.07).b('robotsij',s*(W/2+.2),.15,-9.6,.07,.03,7.4);for(const e of[-1,1])m.b('crna',s*(W/2+.2),.14,-9.6+e*3.7,.2,1.1,.2).b('medenina',s*(W/2+.2),1.24,-9.6+e*3.7,.26,.08,.26)}m.b('robotsij',0,.15,-9.6,1.7,.03,.26).b('robotsij',0,.15,-9.6,.26,.03,1.7);return m}
export function kovnica(st:number){const m=new Modul,W=13,D=9.4,H=4.7;
 m.b('grafit',0,-.36,.8,W+3,.7,D+4.6,{r:.12});m.b('sij',0,.1,.8+D/2+2.32,W+2.6,.09,.05,{c:'#22c55e'});for(const s of[-1,1])m.b('sij',s*(W/2+1.52),.1,.8,.05,.09,D+4.2,{c:'#22c55e'});m.b('hrast',0,.33,0,W,.06,D).b('hrast',0,.31,D/2+1.35,W+1.6,.06,2.6);
 m.b('stena',0,.36,-D/2,W,H,.35);for(const s of[-1,1])m.b('stena',s*W/2,.36,-1.6,.35,H,D-3.2);if(st===0){for(const s of[-1,1])for(let i=0;i<14;i++)m.b('oreh',s*(W/2+.24),.4,-D/2+.4+i*.44,.1,H-.1,.22);for(let i=0;i<28;i++)m.b('oreh',-W/2+.6+i*.44,.4,-D/2+.24,.16,H-.2,.09)}
 for(const x of[-W/2,-3.4,3.4,W/2])m.b('crna',x,.36,D/2,.26,H,.26);for(const s of[-1,1])m.b('steklo',s*4.95,.6,D/2,2.8,H-.4,.05).b('crna',s*4.95,2.6,D/2,2.8,.07,.1).b('grafit',s*4.95,.36,D/2,2.9,.26,.16).b('steklo',s*W/2,.6,D/2-1.6,.05,H-.4,2.9);
 m.b('grafit',0,.36+H,0,W+.7,.42,D+.7,{r:.07}).b('medenina',0,.36+H+.05,D/2+.37,W+.5,.1,.04).b('sij',0,.36+H-.05,D/2+.2,W,.05,.04,{c:'#22c55e'});
 // peč in preša v notranjosti
 m.v('grafit',0,.39,-.4,2.1,2.3,.8,{s:28}).v('jeklo',0,1.19,-.4,1.65,1.85,1.7,{s:28}).t('medenina',0,1.5,-.4,1.82,.11,{rx:Math.PI/2}).t('medenina',0,2.55,-.4,1.7,.11,{rx:Math.PI/2}).v('sij',0,2.86,-.4,1.35,1.35,.08,{s:28,c:'#ffb347'}).v('grafit',0,3.5,-.4,1.5,.7,1.1,{s:24}).v('jeklo',0,4.5,-.4,.45,.45,.7).b('crna',0,1.45,1.42,1.5,.9,.12,{r:.04}).b('sij',0,1.55,1.49,1.25,.68,.03,{c:'#ff9a3c'});
 for(const s of[-1,1]){m.miza(s*4.7,1.7,2.6,1.3,1,.38);for(let i=0;i<4;i++)for(let r=0;r<3+(i*2+(s>0?1:0))%4;r++)m.v('medenina',s*4.7-.9+i*.6,1.4+r*.1,1.7,.22,.22,.085,{s:18});m.b('crna',s*4.9,.39,-3.6,2.6,2.9,.8,{r:.04});for(let r=0;r<3;r++)for(let i=0;i<4;i++)m.v('medenina',s*4.9-.85+i*.57,.6+r*.92,-3.25,.2,.2,.45,{s:14});m.luc(s*2.9,-3.6,1.35,.38)}
 // šest lijakov: v vsakega padejo kocke ene barve
 ROB.forEach((r,i)=>{const x=-4.1+i*1.64;m.b('grafit',x,.36,D/2+1.55,1.35,.85,1.25,{r:.07}).b('barvno',x,1.21,D/2+1.55,1.4,.16,1.3,{r:.05,c:r.c}).b('crna',x,1.33,D/2+1.55,1.05,.06,.95).b('sij',x,.72,D/2+2.19,.9,.08,.03,{c:r.c}).kocka('barvno',x,1.3,D/2+1.5,.68,.2*i,r.c)});
 // vodno kolo
 const X=W/2+2;m.b('grafit',X,-.3,-1.4,2.6,.7,8.4,{r:.08}).b('sij',X,.36,-1.4,1.9,.05,7.6,{c:'#3aa9d8'});for(const e of[-.62,.62]){m.t('oreh',X+e,3.3,-1.4,2.7,.16,{ry:Math.PI/2}).t('oreh',X+e,3.3,-1.4,1.5,.1,{ry:Math.PI/2});for(let i=0;i<4;i++)m.b('oreh',X+e,3.3-2.65,-1.4,.14,5.3,.22,{rx:i*Math.PI/4})}for(let i=0;i<16;i++){const f=i/16*Math.PI*2;m.b('oreh',X,3.3+Math.sin(f)*2.72-.06,-1.4+Math.cos(f)*2.72,1.5,.12,.72,{rx:-f})}m.v('medenina',X-.2,3.3-1.2,-1.4,.34,.34,2.4,{rz:Math.PI/2}).b('grafit',X+1.15,.3,-1.4,.3,3.3,.7,{r:.05});
 m.rastlina(-6.9,D/2+2.3,1.5,.34).rastlina(6.9,D/2+2.3,1.5,.34);return m}
/** Višina enega nadstropja Kovnice in skladišča. */
export const HN=2.3,HS=2.5,REG=6,VRSTA=15;
export function kovVrh(st:number){const m=new Modul,W=13;
 // galerija in streha
 const y=5.5,w=9.4,d=6.4,h=2.7;m.b('stena',0,y,-1.1-d/2,w,h,.3);for(const s of[-1,1])m.b('stena',s*w/2,y,-1.1,.3,h,d);for(const x of[-w/2,-1.6,1.6,w/2])m.b('crna',x,y,-1.1+d/2,.2,h,.2);m.b('steklo',0,y+.1,-1.1+d/2,w,h-.2,.05).b('crna',0,y+1.3,-1.1+d/2,w,.06,.08);if(st===0)for(const s of[-1,1])for(let i=0;i<13;i++)m.b('oreh',s*(w/2+.2),y,-1.1-d/2+.4+i*.46,.09,h,.2);
 for(const s of[-1,1])m.b('grafit',0,y+.95,3.95,W+.2,.07,.07).b('steklo',0,y,3.95,W,.95,.04);for(let i=0;i<7;i++)m.b('crna',-W/2+.1+i*(W-.2)/6,y-.05,3.95,.1,1.05,.1);
 const hy=2.3,l=Math.hypot(d/2+.6,hy),a=Math.atan2(hy,d/2+.6),cy=y+h+.1+hy/2,cz=(d/2+.6)/2;for(const s of[-1,1]){m.b('barvno',0,cy,-1.1+s*cz,w+1,.18,l,{rx:s*a,c:'#dca53a'});for(let i=0;i<13;i++)m.b('barvno',-w/2-.3+i*.835,cy+.14,-1.1+s*cz,.1,.1,l,{rx:s*a,c:'#b67f22'})}m.b('grafit',0,y+h+hy+.1,-1.1,w+1.1,.22,.46,{r:.06});for(const s of[-1,1])for(let i=0;i<6;i++){const f=(i+.5)/6;m.b('stena',s*w/2,y+h+f*hy-hy/12,-1.1,.26,hy/6+.01,(d-.2)*(1-f))}
 // napis in dimnik
 m.b('crna',0,10.95,1.4,9.4,3.1,.35,{r:.06});for(const s of[-1,1])m.b('crna',s*3.4,8.4,1.3,.2,2.8,.2);m.v('grafit',-3,9,-2.6,.6,.6,2.9).v('medenina',-3,11.8,-2.6,.7,.7,.15);
 return m}
/** Vmesno nadstropje: Kovnica z njim raste v višino. */
export function kovNad(st:number){const m=new Modul,w=11.4,d=8.2,h=HN-.24;m.b('stena',0,5.48,-d/2-.3,w,h,.3);for(const s of[-1,1])m.b('stena',s*w/2,5.48,-.3,.3,h,d);for(const x of[-w/2,-1.9,1.9,w/2])m.b('crna',x,5.48,d/2-.3,.22,h,.22);m.b('steklo',0,5.52,d/2-.3,w,h-.1,.05).b('topla',0,5.6,-d/2,w-1,.5,.06);for(const x of[-3.8,0,3.8]){m.b('crna',x,5.48,d/2-1.4,2.2,.7,.8,{r:.04});for(let i=0;i<3;i++)m.v('medenina',x-.65+i*.65,6.18,d/2-1.3,.2,.2,.3,{s:12})}m.b('grafit',0,5.48+h,-.3,w+.7,.24,d+.6,{r:.05}).b('medenina',0,5.48+h+.04,d/2+.02,w+.5,.09,.04).b('sij',0,5.48+h-.05,d/2-.1,w,.05,.04,{c:'#22c55e'});return m}
/** Obroč silosa ob Kovnici in zadnjega stolpa. */
export const silos=(r:number)=>{const m=new Modul;m.v('jeklo',0,0,0,r,r,HN-.16,{s:20}).v('medenina',0,HN-.16,0,r+.09,r+.09,.16,{s:20}).b('sij',0,.5,r+.02,.16,1.1,.04,{c:'#35d07f'});return m};
export const silosPodstavek=(r:number)=>{const m=new Modul;m.v('grafit',0,-.3,0,r+.5,r+.6,.7,{s:20});return m};
export const silosKapa=(r:number)=>{const m=new Modul;m.v('grafit',0,0,0,.35,r+.12,.8,{s:20}).v('medenina',0,.8,0,.16,.16,.5,{s:10});return m};
/** Eno nadstropje skladišča za hiško: odprte police, v katerih se vidijo kocke materiala. */
export const regal=()=>{const m=new Modul;m.b('grafit',0,0,0,8.4,.2,6.2,{r:.05}).b('hrast',0,.2,0,8,.04,5.8);for(const a of[-1,0,1])for(const e of[-1,1])m.b('crna',a*4,.2,e*2.9,.2,HS-.2,.2);m.b('robotsij',0,.05,3.13,8.2,.07,.03);for(const s of[-1,1])m.b('robotsij',s*4.23,.05,0,.03,.07,6);for(let i=0;i<9;i++)m.b('oreh',-3.6+i*.9,.24,-2.95,.62,HS-.5,.08);return m};
export function okolica(brez=false,dreva=['#22684d','#2c7d5b']){const m=new Modul,g='#22c55e';
 // sprehajalna pot v slogu hodnika v pisarnah
 m.b('grafit',0,-.3,-43.6,8.6,.46,24.4,{r:.08});for(const s of[-1,1])m.b('sij',s*4.2,.16,-43.6,.06,.04,24,{c:g});for(let i=0;i<6;i++)m.b('usnje',0,.15,-33.9-i*3.9,7.6,.04,3.86);m.b('grafit',0,-.32,-57.2,101,.44,3,{r:.08});for(const s of[-1,1])m.b('sij',0,.12,-57.2+s*1.42,100.4,.04,.05,{c:g});
 for(const s of[-1,1])for(let i=0;i<4;i++){const z=-34.5-i*6.6;m.v('medenina',s*3.8,.15,z,.24,.28,.1).v('crna',s*3.8,.2,z,.06,.08,3,{s:8}).v('topla',s*3.8,3.2,z,.2,.3,.45)}
 // zbirni trak do Kovnice
 if(!brez){for(const s of[-1,1]){m.b('grafit',s*27.6,.6,-56.6,41.5,.2,1.05,{r:.05}).b('crna',s*27.6,.79,-56.6,41.3,.05,.8);for(let i=0;i<14;i++)m.b('crna',s*(8.2+i*3),.12,-56.6,.1,.5,.7);for(let i=0;i<21;i++){const x=s*(8+i*1.95),v=ROB.filter(r=>Math.sign(r.x)===s&&Math.abs(r.x)+4>Math.abs(x));if(v.length)m.kocka('barvno',x,.84,-56.6,.72,i*.7,v[(i*5+1)%v.length].c)}}
 ROB.forEach(r=>{for(let i=0;i<6;i++)m.kocka('barvno',r.x+4.75,.98,LZ+1.4-i*2.35-.4*(i%2),.72,i*.4,r.c)});}
 m.miza(-2.4,-38,2.6,1.2,.9,.18).rastlina(2.6,-38.4,1.3,.18).rastlina(-2.7,-46,1.3,.18).rastlina(2.7,-52,1.3,.18);m.b('oreh',2.4,.55,-44.6,.8,.12,3,{r:.03}).b('crna',2.4,.18,-45.7,.6,.4,.1).b('crna',2.4,.18,-43.5,.6,.4,.1);
 let q=5;const r=()=>(q=q*16807%2147483647)/2147483647,dr=(x:number,z:number,s:number)=>{m.v('barvno',x,-.2,z,.2*s,.32*s,1.9*s,{c:'#5b4030',s:7}).v('barvno',x,1.2*s,z,0,1.75*s,3*s,{c:dreva[0],s:8,ry:x}).v('barvno',x,2.9*s,z,0,1.25*s,2.7*s,{c:dreva[1],s:8,ry:z})};for(let i=0;i<34;i++)dr(-66+i*4+r()*2,-85-r()*12,1.15+r()*.7);for(const s of[-1,1])for(let i=0;i<11;i++)dr(s*(56+r()*12),-31-i*5+r()*2,1.05+r()*.6);return m}
/** Pravi robotek iz pisarn, spremenjen v eno mrežo, da jih je lahko veliko. */
export function speci(rig:any):THREE.BufferGeometry[]{rig.root.updateMatrixWorld(true);const inv=rig.root.matrixWorld.clone().invert(),m=new THREE.Matrix4(),c=new THREE.Color();return[rig.bodyInstanced,rig.glowInstanced].map((q:THREE.InstancedMesh)=>{q.geometry.computeBoundingBox();const s=q.geometry.boundingBox!.getSize(new THREE.Vector3()),l:THREE.BufferGeometry[]=[],rel=inv.clone().multiply(q.matrixWorld),bc=(q.material as any).color;for(let i=0;i<q.count;i++){q.getMatrixAt(i,m);if(Math.abs(m.determinant())<1e-9)continue;const g=new THREE.BoxGeometry(s.x,s.y,s.z).toNonIndexed();g.applyMatrix4(m.clone().premultiply(rel));if(q.instanceColor)q.getColorAt(i,c);else c.set('#fff');if(bc)c.multiply(bc);const a=new Float32Array(108);for(let k=0;k<108;k+=3){a[k]=c.r;a[k+1]=c.g;a[k+2]=c.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));l.push(g)}return mergeGeometries(l)!})}
export const opeka=()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d')!;x.fillStyle='#d9c3ae';x.fillRect(0,0,256,256);for(let r=0;r<8;r++)for(let i=-1;i<4;i++){x.fillStyle=['#a94f38','#b85a40','#9c4631','#bd6449'][(r*3+i+4)%4];x.fillRect(i*64+(r%2)*32+3,r*32+3,58,26)}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t};
export const napis=(w:number,h:number,f:(x:CanvasRenderingContext2D)=>void)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d')!;x.fillStyle='#070b10';x.fillRect(0,0,w,h);f(x);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return new THREE.MeshBasicMaterial({map:t,toneMapped:false})};
