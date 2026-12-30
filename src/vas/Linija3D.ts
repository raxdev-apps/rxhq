/* Proizvodna linija v pisarnah: navodila v kapsulah po ceveh, načrt, aplikacija, prava škatla, trak, skladišče in tovornjak.
   Linija raste s prebujenimi robotki. Izdelki so samo pravi izdelki RAXDEV (assets/linija). */
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {Modul,napis,type K} from './modeli';
import {ROB,izdaja,linOdprta,sklMax,TOVOR as NA_VOZNJO,type Stanje} from './pravila';
import {IZDELKI,izdelek as plan,imeIzdelka} from './izdelki';
import {delDneva} from './dan';
import {zatemni} from './tema';import {zapisi} from './videz';
import type {Lang} from '../types/bothq';
import skatleUrl from '../assets/linija/skatle.webp';
import nacrtiUrl from '../assets/linija/nacrti.webp';
const V=THREE.Vector3;type P3=[number,number,number];
/** Delovna mesta v vrstnem redu dela: krog okoli hodnika. */
const MESTA:P3[]=[[-8.25,0,3.25],[-.9,0,3.25],[6.45,0,3.25],[6.75,0,-3.25],[-.6,0,-3.25],[-7.95,0,-3.25]];
const MIZA=.86,CEV=2.62,TRAK=2.12;
/** Koliko sekund potuje izdelek do naslednjega mesta. */
const POT=[2.4,2.4,2.6,3.2,5.4];const VRSTE=2,REGALI=4,KAP=VRSTE*REGALI*NA_VOZNJO;
/** Pot z zaobljenimi ovinki in enakomerno hitrostjo. */
function pot(t:P3[],r=.35){const c=new THREE.CurvePath<THREE.Vector3>(),p=t.map(a=>new V(...a));let od=p[0].clone();for(let i=1;i<p.length-1;i++){const a=p[i-1].clone().sub(p[i]),b=p[i+1].clone().sub(p[i]),q=Math.min(r,a.length()/2.01,b.length()/2.01),s=p[i].clone().addScaledVector(a.normalize(),q),e=p[i].clone().addScaledVector(b.normalize(),q);if(od.distanceTo(s)>.01)c.add(new THREE.LineCurve3(od,s));c.add(new THREE.QuadraticBezierCurve3(s,p[i].clone(),e));od=e}c.add(new THREE.LineCurve3(od,p[p.length-1]));c.arcLengthDivisions=60;return c}
const[M0,M1,M2,M3,M4,M5]=MESTA;
const cev=(a:P3,b:P3)=>pot([[a[0]+.3,1.5,a[2]],[a[0]+.3,CEV,a[2]],[b[0]-.3,CEV,b[2]],[b[0]-.3,1.5,b[2]]]);
const CEVI=[cev(M0,M1),cev(M1,M2),pot([[M2[0]+.3,1.5,M2[2]],[M2[0]+.3,CEV,M2[2]],[M3[0],CEV,M3[2]],[M3[0],1.5,M3[2]]]),pot([[M5[0],1.5,M5[2]],[M5[0],CEV,M5[2]],[M0[0]-.3,CEV,M0[2]],[M0[0]-.3,1.5,M0[2]]])];
const T34=pot([[M3[0]-.55,1.25,M3[2]],[M3[0]-.55,TRAK+.2,M3[2]],[M4[0]+.5,TRAK+.2,M4[2]],[M4[0]+.5,1.25,M4[2]]],.3);
const T4S=pot([[M4[0],1.25,M4[2]],[M4[0],1.72,M4[2]-.3],[.25,1.72,-4.3],[.25,1.72,-9.2],[.25,.95,-10.4],[.25,.95,-11.6]],.4);
/** Zanka tovornjaka: rampa, severna cesta, okoli kvarta in nazaj na dvorišče. */
const VOZ=pot([[-10.2,0,-13.5],[-10.2,0,-26.2],[35.7,0,-26.2],[35.7,0,14.4],[-35.7,0,14.4],[-35.7,0,-26.2],[-14,0,-26.2],[-14,0,-10.4],[-10.2,0,-10.4],[-10.2,0,-13.5]],1.7);
/** Kje na poti nazaj se ustavi pri vasi (severna cesta, x = 0). */
const NAZAJ=(()=>{for(let i=900;i>500;i--){const p=VOZ.getPointAt(i/1000);if(p.x>=0&&p.z<-20)return i/1000}return .9})();
const reza=(n:number):P3=>{const g=n%NA_VOZNJO,r=Math.floor(n/NA_VOZNJO),x=-4.95+(r%REGALI)*3.3,v=Math.floor(g/3),z=-12.9-Math.floor(r/REGALI)*3.75-v*.66;return[x+(g%3-1)*1.04,.5+v*.56,z]};
const ROBOVI=['#141a24','#cfd8e3','#ffc63a'];
export class Linija3D{
 readonly g=new THREE.Group();private zunaj=new THREE.Group();private o=new THREE.Object3D();private o2=new THREE.Object3D();private col=new THREE.Color();private cas=0;
 /** Prikazani napredek linije v škatlah in njegova hitrost (škatel na sekundo), izmerjena iz pravega stanja. */
 private P=-1;private v=0;private m0=0;private mT=0;private lastna=0;
 private rob:THREE.InstancedMesh;private slika:THREE.InstancedMesh;private nacrt:THREE.InstancedMesh;private kaps:THREE.InstancedMesh;private zar:THREE.Mesh;private aS:THREE.InstancedBufferAttribute;private aN:THREE.InstancedBufferAttribute;
 private voz=0;private stanje:'caka'|'naklada'|'vozi'|'vrnitev'='caka';private nal:number[]=[];private nT=0;private tov=new THREE.Group();private kolesa!:THREE.InstancedMesh;private leti:{n:number;t:number;a:P3}[]=[];private polica:number[]=[];
 private deli:{od:number;g:THREE.Group;s:number}[]=[];private sklG=new THREE.Group();private sklZ=false;private tabla:{c:CanvasRenderingContext2D;t:THREE.CanvasTexture;k:string};private bl=0;private pl=0;private cn=0;private pop:{t:number;x:number;y:number;z:number;vx:number;vy:number;vz:number}[]=[];
 private novci:THREE.InstancedMesh;private zab:THREE.InstancedMesh;private postanek=0;/** Kam v vasi pristane zaboj posamezne barve. */private cilji:P3[]=ROB.map(r=>[r.x,1.2,-34]as P3);tekst:string[]=[];private stekloCev:THREE.Material;
 constructor(private mat:Record<string,THREE.Material>,private st:()=>Stanje,private jezik:()=>Lang){
  const L=new THREE.TextureLoader(),tx=(u:string)=>{const t=L.load(u);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.generateMipmaps=true;return t};
  const mm=(t:THREE.Texture)=>{const m=new THREE.MeshBasicMaterial({map:t,toneMapped:false});m.onBeforeCompile=s=>{s.vertexShader='attribute vec2 aC;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=(uv*.985+.0075+aC)*.25;')};return m};
  const im=(g:THREE.BufferGeometry,m:THREE.Material,n:number,s=false)=>{const q=new THREE.InstancedMesh(g,m,n);q.frustumCulled=false;q.castShadow=q.receiveShadow=s;q.count=0;this.g.add(q);return q};
  const pl=(w:number,h:number,n:number)=>{const g=new THREE.PlaneGeometry(w,h),a=new THREE.InstancedBufferAttribute(new Float32Array(n*2),2);g.setAttribute('aC',a);return[g,a]as const};
  const N=KAP+60,[g1,a1]=pl(.86,.54,N),[g2,a2]=pl(1.3,.81,16);this.aS=a1;this.aN=a2;
  this.rob=im(new RoundedBoxGeometry(.94,.62,.24,1,.03),new THREE.MeshStandardMaterial({roughness:.42,metalness:.25}),N,true);this.rob.setColorAt(0,this.col);
  this.slika=im(g1,mm(tx(skatleUrl)),N);this.nacrt=im(g2,mm(tx(nacrtiUrl)),16);
  const kg=new THREE.CapsuleGeometry(.17,.3,3,12);kg.rotateX(Math.PI/2);this.kaps=im(kg,new THREE.MeshBasicMaterial({toneMapped:false}),80);this.kaps.setColorAt(0,this.col);
  const cg=new THREE.CylinderGeometry(.2,.2,.06,14);cg.rotateX(Math.PI/2);this.novci=im(cg,new THREE.MeshStandardMaterial({color:'#ffc93c',roughness:.3,metalness:.6}),60);
  this.zab=im(new RoundedBoxGeometry(.72,.62,.72,1,.07),new THREE.MeshStandardMaterial({color:'#c4c4c4',roughness:.6}),12,true);this.zab.setColorAt(0,this.col);
  this.stekloCev=new THREE.MeshStandardMaterial({color:'#bfeaff',transparent:true,opacity:.24,roughness:.08,metalness:.1,depthWrite:false});
  // delovna mesta
  const barva=(i:number)=>ROB[i].c;
  MESTA.forEach(([x,,z],i)=>{const m=new Modul,c=barva(i);m.v('grafit',x,0,z,.5,.58,.1,{s:20}).v('crna',x,.1,z,.12,.16,MIZA-.2,{s:12}).v('oreh',x,MIZA-.12,z,.62,.58,.1,{s:24}).v('sij',x,MIZA-.02,z,.6,.6,.03,{s:24,c}).v('grafit',x,MIZA,z,.55,.55,.02,{s:24});
   if(i===3)for(const s of[-1,1])m.b('robot',x+s*.8,MIZA-.02,z,.1,1.15,.5,{r:.03});if(i===4){for(const s of[-1,1])m.b('crna',x,MIZA,z+s*.55,.12,1.3,.08);m.b('crna',x,MIZA+1.25,z,.16,.09,1.2)}
   if(i===5){m.v('medenina',x,MIZA,z,.36,.4,.16,{s:20});for(let k=0;k<5;k++)m.v('medenina',x-.2+(k%3)*.2,MIZA+.16,z-.1+(k>>1)*.12,.09,.09,.08+.06*k,{s:12})}
   if(i===2){m.b('crna',x,MIZA,z-.45,.95,.06,.08)}this.kos(m,i,c)});
  // cevi z obročki
  CEVI.forEach((c,i)=>{const g=new THREE.TubeGeometry(c as any,56,.25,12),q=new THREE.Mesh(g,this.stekloCev);q.renderOrder=3;const m=new Modul,l=c.getLength(),k=i<3?i+1:5,b=barva(i<3?i:5);const gr=this.kos(m,k,b);gr.add(q);const n=Math.round(l/1.25),ob=new THREE.InstancedMesh(new THREE.TorusGeometry(.26,.035,6,18),new THREE.MeshBasicMaterial({color:b,toneMapped:false}),n+1);for(let j=0;j<=n;j++){const p=c.getPointAt(j/n),t=c.getTangentAt(j/n);this.o.position.copy(p);this.o.lookAt(p.clone().add(t));this.o.scale.setScalar(1);this.o.updateMatrix();ob.setMatrixAt(j,this.o.matrix)}gr.add(ob)});
  // zgornji trak od Kreativca do Analitika in trak v skladišče
  {const m=new Modul,x0=M4[0]+.35,x1=M3[0]-.4,z=M3[2];m.b('grafit',(x0+x1)/2,TRAK-.06,z,x1-x0,.1,.78,{r:.03}).b('crna',(x0+x1)/2,TRAK+.04,z,x1-x0-.1,.03,.62);for(const s of[-1,1])m.b('robotsij',(x0+x1)/2,TRAK-.03,z+s*.4,x1-x0,.05,.03);for(const x of[x0+.1,x1-.1])m.b('crna',x,0,z-.3,.08,TRAK,.08);this.kos(m,4,barva(3));
   const q=new Modul;q.b('grafit',.25,1.36,-6.75,.8,.1,4.9,{r:.03}).b('crna',.25,1.46,-6.75,.64,.03,4.8).b('grafit',.25,.98,-10,.8,.1,1.9,{rx:-.44}).b('grafit',.25,.6,-11.3,.8,.1,1.2,{r:.03}).b('crna',.25,.7,-11.3,.64,.03,1.1);for(const s of[-1,1])q.b('robotsij',.25+s*.42,1.39,-6.75,.03,.05,4.9).b('robotsij',.25+s*.42,.63,-11.3,.03,.05,1.2);for(const z of[-4.6,-7,-9])for(const s of[-1,1])q.b('crna',.25+s*.3,0,z,.07,1.36,.07);for(const s of[-1,1])q.b('crna',.25+s*.3,-.2,-11.7,.07,.8,.07);this.kos(q,4,barva(4))}
  this.dvorisce();this.g.add(this.zunaj);
  const tb=napis(1024,190,()=>{}),tt=tb.map as THREE.CanvasTexture,tp=new THREE.Mesh(new THREE.PlaneGeometry(12.6,2.34),tb);tp.position.set(0,5.12,-19.62);tp.rotation.x=-.2;this.zunaj.add(tp);this.tabla={c:(tt.image as HTMLCanvasElement).getContext('2d')!,t:tt,k:''};
  this.zar=new THREE.Mesh(new THREE.BoxGeometry(1.7,.03,1.1),new THREE.MeshBasicMaterial({color:barva(4),transparent:true,opacity:.75,toneMapped:false}));this.g.add(this.zar);
  if((import.meta as any).env?.VITE_RX_THEME_TEST)(window as any).__linija=this;
  this.zlozi(true)}
 /** Police pokažejo pravo zalogo; nova škatla prileti s traku. */
 private zlozi(takoj=false){const l=this.st().lin,k=Math.min(KAP,Math.floor(l.sk));if(this.stanje==='naklada')return;let ima=0;while(this.polica[ima]!==undefined)ima++;if(k<ima||l.n-Math.floor(l.sk)!==this.prvaN&&ima){this.polica=[];ima=0;takoj=true}this.prvaN=l.n-Math.floor(l.sk);const skok=!takoj&&k-ima===1;for(;ima<k;ima++){this.polica[ima]=this.prvaN+ima;if(skok)this.leti.push({n:ima,t:0,a:[.25,1.1,-11.6]})}}
 private prvaN=0;
 private budnih(){const p=this.st().pis;let k=0;while(k<6&&p[k])k++;return k}
 private mreze(m:Modul,g:THREE.Group,barva:string){m.p.forEach((a,k:K)=>{const q=new THREE.InstancedMesh(mergeGeometries(a)!,this.mat[k==='stena'?'stena0':k],1);zapisi(q,m,k);q.setMatrixAt(0,new THREE.Matrix4());if(k.startsWith('robot'))q.setColorAt(0,new THREE.Color(barva));q.frustumCulled=false;const s=!['steklo','sij','robotsij','topla'].includes(k);q.castShadow=q.receiveShadow=s;g.add(q)})}
 /** Del linije, ki se pokaže, ko je buden robotek z zaporedno številko od. */
 private kos(m:Modul,od:number,barva:string){const g=new THREE.Group();this.mreze(m,g,barva);this.g.add(g);this.deli.push({od,g,s:-1});return g}
 private dvorisce(){const m=new Modul,q=new Modul,g='#22c55e';
  m.b('grafit',-1.6,-.36,-15.7,28.6,.34,10.6,{r:.08});q.b('hrast',0,-.02,-16.1,14.6,.05,8.6);for(const s of[-1,1])m.b('sij',-1.6,-.04,-15.7+s*5.25,28.2,.06,.05,{c:g});m.b('sij',12.68,-.04,-15.7,.05,.06,10.4,{c:g});
  // rampa ob tovornjaku in oznake na tleh
  m.b('grafit',-7.9,-.02,-14.6,1.1,.5,6,{r:.05}).b('medenina',-8.46,.3,-14.6,.06,.12,6);for(let i=0;i<5;i++)m.b('barvno',-8.5,.02,-12+-i*1.3,.1,.26,.5,{c:i%2?'#1b1f27':'#f1b63a'});for(const s of[-1,1])m.b('barvno',-10.2+s*1.35,-.01,-14.6,.09,.02,5.6,{c:'#f1d27a'});
  // okvir table, luči in zelenje
  for(const s of[-1,1])m.b('crna',s*5.6,-.02,-20,.22,4.6,.22);m.b('crna',0,3.8,-19.75,13,2.6,.14,{rx:-.2,r:.04});m.rastlina(8.4,-11.6,1.5,.02).rastlina(11.8,-19.6,1.5,.02).rastlina(-15.2,-19.9,1.4,-.02).luc(8.5,-19.4,1.5,.02).luc(-7.6,-19.4,1.4,.02);
  // počitek malih: miza, klopi in palete z dodatnimi kockami
  m.miza(10.4,-15.4,2.4,1.2,.9,.02).b('oreh',10.4,.4,-14.1,2.4,.12,.5,{r:.03}).b('oreh',10.4,.4,-16.7,2.4,.12,.5,{r:.03});for(const z of[-14.1,-16.7])for(const s of[-1,1])m.b('crna',10.4+s*.9,.02,z,.1,.4,.4);for(let i=0;i<3;i++)m.v('barvno',9.9+i*.5,.93,-15.4,.08,.07,.16,{c:ROB[i].c});
  // regali: štiri police, vsak regal je en tovornjak
  for(let r=0;r<VRSTE;r++)for(let i=0;i<REGALI;i++){const x=-4.95+i*3.3,z=-12.9-r*3.75;for(let k=0;k<4;k++){q.b('oreh',x,.12+k*.56,z-k*.66,3.14,.07,.7).b('medenina',x,.11+k*.56,z-k*.66+.36,3.14,.09,.03);for(const a of[-1.56,1.56])q.b('crna',x+a,.02,z-k*.66,.07,.34+k*.56,.62)}q.b('robotsij',x,.24,z+.39,2.9,.04,.02)}
  // park pred stavbo, kjer je bil prej bazen
  m.b('hrast',0,-.18,9.95,3,.08,3.1);for(const s of[-1,1]){m.b('barvno',s*8.6,-.24,11.1,12.4,.12,3.4,{c:'#3b7d54',r:.03});for(let i=0;i<4;i++)m.rastlina(s*(3.4+i*3.4),10.1+(i%2)*1.6,1.25+(i%2)*.3,-.12);m.b('oreh',s*2.6,.3,10,.6,.1,1.9,{r:.03}).b('crna',s*2.6,-.14,9.3,.5,.44,.1).b('crna',s*2.6,-.14,10.7,.5,.44,.1).luc(s*2.2,12.2,1.2,-.1)}
  this.mreze(m,this.zunaj,'#22c55e');this.mreze(q,this.sklG,'#22c55e');this.zunaj.add(this.sklG);
  // tovornjak z odprtim zabojem, da se vidi tovor
  const t=new Modul;t.b('crna',0,.38,.1,1.5,.2,5.2).b('robot',0,.5,-1.95,1.75,1.35,1.35,{r:.12}).b('steklo',0,1.12,-2.64,1.5,.55,.04).b('crna',0,1.1,-2.6,1.55,.6,.06).b('robotsij',0,.72,-2.66,1.5,.07,.04).b('oreh',0,.56,.95,1.8,.1,3.5).b('grafit',0,.56,-.85,1.8,.9,.1);for(const s of[-1,1])t.b('grafit',s*.88,.62,.95,.06,.42,3.5).b('robotsij',s*.92,.8,.95,.03,.05,3.4).b('topla',s*.6,.68,-2.65,.26,.16,.04).b('barvno',s*.6,.66,2.72,.3,.14,.04,{c:'#ff5a4a'});t.b('grafit',0,.62,2.68,1.8,.42,.06);
  this.mreze(t,this.tov,'#35d07f');const w=new THREE.CylinderGeometry(.36,.36,.26,16);w.rotateZ(Math.PI/2);this.kolesa=new THREE.InstancedMesh(w,this.mat.crna.clone(),6);(this.kolesa.material as any).vertexColors=false;let i=0;for(const z of[-1.8,.7,1.9])for(const s of[-1,1]){this.o.position.set(s*.78,.36,z);this.o.updateMatrix();this.kolesa.setMatrixAt(i++,this.o.matrix)}this.tov.add(this.kolesa);this.g.add(this.tov);this.tov.position.y=-.12}
 private napisi(){const en=this.jezik()==='en',b=this.budnih(),t=this.st(),zal=Math.floor(t.lin.sk),max=sklMax(t),poln=zal>=max&&b>4,ime=imeIzdelka(plan(Math.floor(this.P)+2),en?'en':'sl'),k=[zal,max,ime,en,b].join();if(k===this.tabla.k)return;this.tabla.k=k;const x=this.tabla.c;x.fillStyle='#070b10';x.fillRect(0,0,1024,190);x.strokeStyle=poln?'#ffc93c':'#22c55e';x.lineWidth=5;x.strokeRect(8,8,1008,174);
  x.textBaseline='alphabetic';x.fillStyle=poln?'#ffc93c':'#35d07f';x.font='700 42px monospace';x.fillText(b<5?(en?'LOCKED':'ZAKLENJENO'):poln?(en?'FULL':'POLNO'):en?'WAREHOUSE':'SKLADIŠČE',40,72);x.fillStyle='#fff';x.font='700 58px monospace';x.fillText(b>4?`${zal}/${max}`:'🔒',40,144);x.fillStyle='#8fa3b3';x.font='600 34px sans-serif';x.fillText(b>4?(en?'Making now':'Zdaj delamo'):(en?'The Analyst opens it':'Odpre ga Analitik'),400,b>4?72:142);x.fillStyle='#ffd36b';x.font='700 56px sans-serif';x.fillText(b>4?ime:'',400,144,590);this.tabla.t.needsUpdate=true}
 private skatla(n:number,s:number,x:number,y:number,z:number,rx:number,ry=0,rz=0){if(s<.01||this.bl>=KAP+60)return;const o=this.o,i=this.bl++,p=plan(n);o.position.set(x,y,z);o.rotation.set(rx,ry,rz,'YXZ');o.scale.setScalar(s);o.updateMatrix();this.rob.setMatrixAt(i,o.matrix);this.rob.setColorAt(i,this.col.set(ROBOVI[izdaja(n)]));o.translateZ(.128*s);o.updateMatrix();this.slika.setMatrixAt(i,o.matrix);this.aS.setXY(i,p%4,3-(p>>2))}
 private list(n:number,s:number,x:number,y:number,z:number,rx:number){if(s<.01||this.pl>=16)return;const o=this.o,p=plan(n);o.position.set(x,y,z);o.rotation.set(rx,0,0);o.scale.setScalar(s);o.updateMatrix();this.nacrt.setMatrixAt(this.pl,o.matrix);this.aN.setXY(this.pl++,p%4,3-(p>>2))}
 private kapsula(c:THREE.CurvePath<THREE.Vector3>,f:number,b:string,s=1){if(f<0||f>1||this.cn>=80)return;const p=c.getPointAt(f),t=c.getTangentAt(Math.min(.999,Math.max(.001,f)));this.o.position.copy(p);this.o.up.set(0,1,.01);this.o.lookAt(p.x+t.x,p.y+t.y,p.z+t.z);this.o.up.set(0,1,0);this.o.scale.setScalar(s);this.o.updateMatrix();this.kaps.setMatrixAt(this.cn,this.o.matrix);this.kaps.setColorAt(this.cn++,this.col.set(b))}
 /** vidno: ali so pisarne v kadru. Tovornjak in linija tečeta naprej tudi, ko jih ne vidimo. */
 korak(dt:number,vidno:boolean){dt=Math.min(dt,.1);this.cas+=dt;const b=this.budnih(),T=this.cas,sest=delDneva()==='sestanek';
  // napredek beremo iz pravega stanja; dokler linija nima skladišča, teče sama za videz
  const l=this.st().lin,dela=linOdprta(this.st());if(this.sklZ===dela){this.sklZ=!dela;zatemni(this.sklG,this.sklZ)}this.tov.visible=dela;if(!dela)this.lastna+=dt/16;const cilj=dela?l.n+l.sk%1:this.lastna;
  if(this.P<0||Math.abs(cilj-this.P)>3){this.P=cilj;this.m0=cilj;this.mT=0}
  this.mT+=dt;if(this.mT>=1.5){this.v=Math.max(0,(cilj-this.m0)/this.mT);this.m0=cilj;this.mT=0}else if(!this.v)this.v=1/60;
  this.P=Math.max(this.P,Math.min(cilj+.02,this.P+this.v*dt+(cilj-this.P)*Math.min(1,dt*.9)));this.zlozi();this.bl=this.pl=this.cn=0;
  for(const d of this.deli){const c=b>d.od?1:0;if(d.s<0)d.s=c;d.s=THREE.MathUtils.damp(d.s,c,5,dt);d.g.visible=d.s>.02;d.g.scale.set(1,Math.max(.001,d.s),1)}
  this.zar.visible=false;
  // izdelki na liniji: na vsakem mestu je eden, vsi so del iste poti
  const konec=Math.min(5,b),CS=[0,1,2,3,4].map(i=>this.casi(i));
  for(let k=Math.floor(this.P);k<=Math.floor(this.P)+5;k++){const n=k,a=this.P-k+4;let s=0;while(s<4&&a>=CS[s].do_+CS[s].pot)s++;if(s>=konec||a<CS[0].od||a>=5)continue;const c=CS[s],[x,,z]=MESTA[s],naPoti=a>=c.do_,f=Math.min(1,(a-c.od)/(c.do_-c.od)),e=Math.min(1,f*6),bob=Math.sin(T*2+k)*.03;
   if(!naPoti){ // delo na mestu
    if(s===0)for(let q=0;q<6;q++){if(f*6>q){const o=this.o;o.position.set(x-.24+(q%3)*.24,MIZA+.16+(q>2?.22:0),z+(q>2?-.04:.02));o.rotation.set(0,0,0);o.scale.setScalar(Math.min(1,(f*6-q)*2)*.85);o.updateMatrix();this.kaps.setMatrixAt(this.cn,o.matrix);this.kaps.setColorAt(this.cn++,this.col.set(ROB[0].c))}}
    else if(s===1)this.list(n,.3+1*f,x,MIZA+.85+bob,z,-.62);
    else if(s===2){this.list(n,1.3*(1-Math.min(1,f*1.4)),x,MIZA+.85,z,-.62);this.skatla(n,1.5*Math.max(0,Math.min(1,f*1.4-.2)),x,MIZA+.8+bob,z+.05,-.62)}
    else if(s===3){const g=1.5+.1*Math.sin(T*3)*(1-f);this.skatla(n,g*e,x,MIZA+.6,z,-.62)}
    else{this.skatla(n,1.5,x,MIZA+.6,z,-.62);if(vidno){this.zar.visible=true;this.zar.position.set(x,MIZA+.15+.9*(.5-.5*Math.cos(T*2.6)),z)}}}
   else if(konec>s+1||s===4){const g=(a-c.do_)/c.pot;if(s<3)for(let q=0;q<(s===2?1:3);q++)this.kapsula(CEVI[s],s===2?g:g*1.3-q*.13,ROB[s].c,1.3);else{const p=(s===3?T34:T4S).getPointAt(Math.min(1,g));this.skatla(n,1.2,p.x,p.y,p.z,-1.3)}}}
  // po ceveh ves čas potujejo navodila in deli, da pisarna živi tudi med škatlami
  for(let i=0;i<3;i++)if(b>i+1)for(let q=0;q<3-i;q++)this.kapsula(CEVI[i],(T*(.11-.015*i)+q/(3-i)+i*.21)%1,ROB[i].c);
  // prazne kapsule od Bankirja nazaj k Mojstru
  if(b>5)for(let q=0;q<4;q++)this.kapsula(CEVI[3],(T*.16+q*.25)%1,q?'#e9eef4':'#ffc93c');
  // sejna soba: trije izdelki na vrsti, na sestanku večji
  if(vidno&&b>4){const k0=Math.floor(this.P)+2,s=sest?1.75:1.35;for(let q=0;q<3;q++)this.skatla(k0+q*NA_VOZNJO,q?s*.72:s,-15.48,1.62+Math.sin(T*1.6+q)*.06,[0,-1,1][q]*1.55,-.75,sest?Math.sin(T*.8+q)*.18:0)}
  // na dvorišču
  this.zunaj.visible=vidno;const nov=new Map(this.leti.map(l=>[l.n,l]));for(const l of this.leti)l.t+=dt*1.5;this.leti=this.leti.filter(l=>l.t<1);
  const zam=Math.min(.22,2.6/Math.max(1,this.nal.length));for(const key in this.polica){const r=+key,n=this.polica[r];if(n===undefined||this.stanje==='naklada'&&this.nT>.3+this.nal.indexOf(r)*zam)continue;const[x,y,z]=reza(r),l=nov.get(r);if(l&&l.t<1){const f=l.t;this.skatla(n,1,l.a[0]+(x-l.a[0])*f,l.a[1]+(y-l.a[1])*f+Math.sin(f*Math.PI)*2,l.a[2]+(z-l.a[2])*f,-.7,f*Math.PI*2)}else this.skatla(n,1.04,x,y,z,-.7)}
  this.vozi(dt,T);
  
  this.pop=this.pop.filter(p=>p.t<1.6);let c=0;for(const p of this.pop){p.t+=dt;p.x+=p.vx*dt;p.y=Math.max(.2,p.y+p.vy*dt);p.z+=p.vz*dt;p.vy-=12*dt;if(c<60){this.o.position.set(p.x,p.y,p.z);this.o.rotation.set(p.t*3,p.t*7,0);this.o.scale.setScalar(1.3*Math.min(1,(1.6-p.t)*2));this.o.updateMatrix();this.novci.setMatrixAt(c++,this.o.matrix)}}this.novci.count=c;
  this.rob.count=this.slika.count=this.bl;this.nacrt.count=this.pl;this.kaps.count=this.cn;for(const q of[this.rob,this.slika,this.nacrt,this.kaps,this.novci,this.zab]){q.visible=q.count>0;q.instanceMatrix.needsUpdate=true;if(q.instanceColor)q.instanceColor.needsUpdate=true}this.aS.needsUpdate=this.aN.needsUpdate=true;this.napisi()}
 /** Časi na liniji v taktih: kdaj izdelek pride na mesto s, kdaj odide in kako dolgo potuje. */
 private casi(s:number){const T=this.v>0?1/this.v:60,p=(i:number)=>Math.min(POT[i]/T,.3),od=(i:number)=>i===4?5-p(4):i+1-(4-i)*.15;return{od:s?od(s-1)+p(s-1):od(0)-1,do_:od(s),pot:p(s)}}
 /** Kaj je ta hip na delovnem mestu robotka in kako daleč je delo (0 do 1). */
 zdaj(m:number):{p:number;f:number}{if(m>4)return{p:plan(this.st().lin.n-1),f:(this.cas*.16)%1};const c=this.casi(m),k=Math.floor(this.P+4-c.od),a=this.P-k+4;return{p:plan(k),f:Math.min(1,(a-c.od)/(c.do_-c.od))}}
 /** Ob plačilu: kje pokazati izplačilo. */
 placilo:((x:number,y:number,z:number)=>void)|null=null;dostava:((barv:number)=>void)|null=null;
 /** Ali tovornjak čaka na rampi. */
 get doma(){return this.stanje==='caka'}
 /** Igra je prodala zalogo: naloži vse s polic in odpelji. */
 odpelji(k:number){if(!this.doma)return;const n0=this.st().lin.n-k;for(let i=0;i<Math.min(KAP,k);i++)this.polica[i]??=n0+i;this.nal=Object.keys(this.polica).map(Number).filter(r=>this.polica[r]!==undefined);this.leti=[];this.stanje='naklada';this.nT=0}
 private vozi(dt:number,T:number){this.zab.count=0;const L=VOZ.getLength(),t=this.tov;
  const p=VOZ.getPointAt(this.voz),d=VOZ.getTangentAt(this.voz);t.position.set(p.x,-.12+(this.stanje==='caka'?0:Math.sin(T*22)*.008),p.z);t.rotation.y=Math.atan2(-d.x,-d.z);t.updateMatrixWorld();
  const naTov=(k:number)=>new V(-.0+((k%2)-.5)*.86,.92+Math.floor(k/6)*.34,-.35+(Math.floor(k/2)%3)*1.12);
  const w=new V;const polozi=(k:number,n:number)=>{w.copy(naTov(k)).applyMatrix4(t.matrixWorld);this.skatla(n,.9,w.x,w.y,w.z,-1.45,t.rotation.y+Math.PI/2)};
  if(this.stanje==='naklada'){this.nT+=dt;const zam=Math.min(.22,2.6/Math.max(1,this.nal.length));this.nal.forEach((r,k)=>{const f=(this.nT-.3-k*zam)/.7,q=k%NA_VOZNJO,n=this.polica[r];if(f<0||n===undefined)return;if(f<1){const a=reza(r);w.copy(naTov(q)).applyMatrix4(t.matrixWorld);this.skatla(n,1-.1*f,a[0]+(w.x-a[0])*f,a[1]+(w.y-a[1])*f+Math.sin(f*Math.PI)*2.2,a[2]+(w.z-a[2])*f,-.7-.75*f,f*(t.rotation.y+Math.PI/2))}else{delete this.polica[r];if(k<NA_VOZNJO)this.tovor[k]=n}});this.tovor.forEach((n,k)=>polozi(k,n));
   if(this.nT>1.3+zam*this.nal.length){this.stanje='vozi';this.polica=[];this.placilo?.(p.x,2.6,p.z);for(let i=0;i<34;i++)this.pop.push({t:-Math.random()*.25,x:p.x,y:1.6,z:p.z,vx:(Math.random()-.5)*6,vy:5+Math.random()*4,vz:(Math.random()-.5)*6})}}
  else if(this.stanje==='vozi'){const b=this.budnih(),s0=NAZAJ;if(this.voz>.5&&this.voz<=s0+.0001){const na=this.voz>=s0-1e-6;if(na)this.postanek+=dt;for(let k=0;k<12;k++){const r=k%b,f=na?(this.postanek-.3-k*.1)/1.5:0;if(f>=1)continue;w.set(((k%2)-.5)*.84,.95+Math.floor(k/6)*.62,-.3+(Math.floor(k/2)%3)*1.1).applyMatrix4(t.matrixWorld);const e=Math.max(0,f),c=this.cilji[r];this.o.position.set(w.x+(c[0]-w.x)*e,w.y+(c[1]-w.y)*e+Math.sin(e*Math.PI)*7,w.z+(c[2]-w.z)*e);this.o.rotation.set(0,t.rotation.y+e*6,0);this.o.scale.setScalar(1+e*.35);this.o.updateMatrix();const i=this.zab.count++;this.zab.setMatrixAt(i,this.o.matrix);this.zab.setColorAt(i,this.col.set(ROB[r].c))}if(na){if(this.postanek<3.2)return;this.dostava?.(b);this.postanek=0;this.voz=s0+.0005}}
   const mej=this.voz<=s0?s0:.999;this.voz=Math.min(mej,.999,this.voz+dt*Math.min(11,2+this.voz*L*.8)/L);if(this.voz<.5)this.tovor.forEach((n,k)=>polozi(k,n));else if(this.tovor.length)this.tovor=[];if(this.voz>=.999){this.voz=0;this.stanje='caka'}}}
 private tovor:number[]=[];
 dispose(){this.g.traverse((q:any)=>{q.geometry?.dispose?.();if(q.isInstancedMesh)q.dispose()});for(const q of[this.slika,this.nacrt])((q.material as any).map as THREE.Texture).dispose();this.stekloCev.dispose();this.tabla.t.dispose()}
}
