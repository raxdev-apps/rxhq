/* Šest različic Kovnice: vsaka stoji iz materiala, ki ga igralec na tej stopnji na novo dobi.
   1 les, 2 opeka, 3 jeklo, 4 barve, 5 steklo, 6 zlato. Sprednja stran gleda proti +z. */
import {Modul,type K} from './modeli';
/** Gibljiv del: gor = stiskalnica, kolo = vrtenje okoli osi x, vrt = vrtenje okoli navpičnice, dvig = potuje navzgor. */
export interface Gib{m:Modul;tip:'gor'|'kolo'|'vrt'|'dvig'|'nihaj';p:[number,number,number];a:number;v:number;streha?:boolean}
interface Dod{gib:(tip:Gib['tip'],p:[number,number,number],a:number,v:number,streha?:boolean)=>Modul;dim:[number,number,number,number][];st:Modul}
const B=['#35d07f','#e23d45','#3d9bf5','#ff7f3f','#a468f5','#f1b63a'];
/** Znak RX iz kock. */
/* RX kot v znaku RAXDEVLAB: bele kocke, vmes nekaj zelenih. Na svetli palači so črke temne. */
const ZEL=new Set([2,14,22,36,16,29,53]);
function rx(m:Modul,x:number,y:number,z:number,s:number,k1:K='barvno',c1='#35d07f',c2='#ffffff',k2:K=k1){['####..#...#','#...#..#.#.','####....#..','#..#...#.#.','#...#.#...#'].forEach((v,j)=>[...v].forEach((q,i)=>{if(q==='#')m.b(i<5?k1:k2,x+(i-5)*s,y+(4-j)*s,z,s*.92,s*.92,s*.8,{c:ZEL.has(i+j*11)?c1:c2,r:.03})}))}
/** Lijaki za materiale: toliko, kolikor barv ta Kovnica že jemlje. */
function lijaki(m:Modul,n:number,z:number,k:K,s=1){for(let i=0;i<n;i++){const x=(i-(n-1)/2)*1.7*s;m.b(k,x,.34,z,1.35*s,.8*s,1.2*s,{r:.06,c:'#8a5a34'}).b('barvno',x,.34+.8*s,z,1.42*s,.14,1.27*s,{r:.04,c:B[i]}).kocka('barvno',x,.34+.86*s,z,.7*s,.25*i,B[i])}}
function streha(m:Modul,k:K,w:number,d:number,y:number,h:number,z:number,o:any={}){const l=Math.hypot(d/2+.5,h),a=Math.atan2(h,d/2+.5),n=o.n||12;for(const s of[-1,1])for(let i=0;i<n;i++)m.b(k,-w/2-.4+(w+.8)*(i+.5)/n,y+h/2-.05+(i%2)*.045,z+s*(d/2+.5)/2,(w+.8)/n-.03,.14,l+.1,{rx:s*a,c:o.c?o.c[i%o.c.length]:undefined});m.b(o.sleme||k,0,y+h+.02,z,w+1,.18,.4,{r:.04,c:o.cs})}
const kovanci=(m:Modul,x:number,y:number,z:number,n=4)=>{for(let i=0;i<n;i++)for(let r=0;r<2+((i*3)%4);r++){const a=x+(i%2)*.44-.2,b=z+(i>>1)*.42-.2;m.v('jeklo',a,y+r*.09,b,.2,.2,.075,{s:18});if(r===1+((i*3)%4))m.v('medenina',a,y+r*.09,b,.135,.135,.082,{s:18})}};
const temelj=(m:Modul,k:K,w:number,d:number,c?:string)=>m.b(k,0,-.3,.6,w,.55,d,{r:.1,c});
const V:((m:Modul,d:Dod)=>void)[]=[
 // 1. Lesena baraka z ročno stiskalnico
 (m,d)=>{temelj(m,'barvno',11,9.4,'#8b6f4e');for(let i=0;i<10;i++)m.b('oreh',0,.25,-3.1+i*.74,10.2,.07,.66);
  const W=6.4,D=4.6,Z=-1.6;for(let r=0;r<8;r++){const y=.34+r*.4;m.v('oreh',0,y+.2-W/2-.3,Z-D/2,.2,.2,W+.6,{rz:Math.PI/2,s:10});for(const s of[-1,1])m.v('oreh',s*W/2,y+.4-D/2-.3,Z,.2,.2,D+.6,{rx:Math.PI/2,s:10})}
  for(const x of[-W/2,-1.3,1.3,W/2])m.v('oreh',x,.3,Z+D/2,.17,.19,3.35,{s:10});m.v('oreh',0,3.55-W/2,Z+D/2,.18,.18,W+.5,{rz:Math.PI/2,s:10});
  streha(m,'barvno',W+.6,D+.4,3.5,1.7,Z,{c:['#a8794a','#96683c','#b58654','#8d6138'],cs:'#7a5230',n:13});
  for(const s of[-1,1])for(let i=0;i<5;i++)m.b('oreh',s*W/2,3.5+i*.32,Z,.14,.33,(D-.2)*(1-i/5.2));
  // stiskalnica z vijakom
  for(const s of[-1,1])m.b('oreh',s*.95,.32,-1.2,.32,2.3,.42);m.b('oreh',0,2.45,-1.2,2.4,.34,.5).b('oreh',0,.32,-1.2,1.7,.75,.9); d.gib('gor',[0,1.42,-1.2],.38,1.5).v('jeklo',0,.1,0,.13,.13,1.5,{s:10}).b('jeklo',0,-.05,0,.8,.18,.6).b('oreh',0,1.55,0,2.1,.12,.14,{ry:.5});d.dim.push([-3.9,1.9,2.2,.5]);kovanci(m,0,1.08,-1.2,2);
  // delovna miza, sodi, kotliček nad ognjem
  m.miza(-2.1,-2.6,1.6,.9,.9,.32);kovanci(m,-2.1,1.22,-2.6);for(const[x,z,h]of[[2.4,-2.8,1],[2.1,-1.9,.8],[4.3,1.6,1.05]])m.v('oreh',x,.32,z,.4,.4,h,{s:14}).t('jeklo',x,.32+h*.25,z,.41,.03,{rx:Math.PI/2}).t('jeklo',x,.32+h*.75,z,.41,.03,{rx:Math.PI/2});
  for(let i=0;i<6;i++)m.v('oreh',-3.9+Math.cos(i)*.2,.35,2.2+Math.sin(i)*.2,.09,.09,.75,{rz:1.1,ry:i*1.05,s:8});m.b('sij',-3.9,.35,2.2,.5,.25,.5,{c:'#ff9a3c',ry:.6});for(const s of[-1,1])m.b('crna',-3.9+s*.75,.3,2.2,.09,1.9,.09);m.b('crna',-3.9,2.15,2.2,1.7,.09,.09).v('grafit',-3.9,.95,2.2,.45,.33,.6,{s:16}).v('sij',-3.9,1.5,2.2,.4,.4,.05,{s:16,c:'#ffc247'});
  // napis na deskah
  for(const s of[-1,1])m.b('oreh',s*1.9,4.2,Z+D/2+.5,.16,2.6,.16);for(let i=0;i<4;i++)m.b('oreh',0,5.2+i*.44,Z+D/2+.55,4.7+(i%2)*.25,.42,.14);rx(m,0,5.38,Z+D/2+.66,.3,'barvno','#35d07f','#f3e6cf');lijaki(m,1,3.4,'oreh')},
 // 2. Opečna kovačnica z dimnikom in vodnim kolesom
 (m,d)=>{temelj(m,'barvno',13,10.4,'#7d7468');m.b('hrast',0,.24,-.4,11.6,.06,8);const W=8.6,D=6,Z=-1.4,H=3.9,c=['#b85a40','#a94f38','#c46a4c','#9c4631'];
  const zid=(ax:'x'|'z',p:number,a:number,b:number)=>{for(let r=0;r<13;r++){const n=Math.round((b-a)/.86);for(let i=0;i<n;i++){const q=a+(b-a)*(i+.5)/n+(r%2?.16:-.16);if(ax==='x')m.b('barvno',q,.3+r*.3,p,(b-a)/n-.05,.26,.34,{c:c[(i*3+r)%4]});else m.b('barvno',p,.3+r*.3,q,.34,.26,(b-a)/n-.05,{c:c[(i+r*3)%4]})}}};
  zid('x',Z-D/2,-W/2,W/2);for(const s of[-1,1]){zid('z',s*W/2,Z-D/2,Z+D/2);zid('x',Z+D/2,s>0?2.3:-W/2,s>0?W/2:-2.3)}m.b('barvno',0,4,Z+D/2,W+.5,.34,.5,{c:'#d9b7a0'}).b('barvno',0,4,Z-D/2,W+.5,.34,.5,{c:'#d9b7a0'});for(const s of[-1,1])m.b('barvno',s*W/2,4,Z,.5,.34,D,{c:'#d9b7a0'});
  streha(m,'barvno',W+.6,D+.5,4.3,2,Z,{c:['#7c3b2c','#8a4433','#733426'],cs:'#5d2a1f',n:18});for(const s of[-1,1])for(let i=0;i<6;i++)m.b('barvno',s*W/2,4.3+i*.32,Z,.3,.33,(D-.2)*(1-i/6.2),{c:c[i%4]});
  // dimnik in peč
  for(let r=0;r<16;r++)m.b('barvno',-2.9,.3+r*.55,Z-1.2,1.5-r*.025,.5,1.5-r*.025,{c:c[r%4]});m.b('barvno',-2.9,9.1,Z-1.2,1.5,.3,1.5,{c:'#d9b7a0'}).b('grafit',-2.7,.3,-1.1,2.1,2.2,1.6,{r:.08}).b('sij',-2.7,.7,-.28,1.2,.95,.06,{c:'#ff8a3c'});
  // kladivo na vzvod
  m.v('oreh',.7,.3,-1.4,.55,.6,.7).b('jeklo',.7,1,-1.4,1,.32,.7);d.gib('nihaj',[2.6,1.9,-1.4],.2,2.6).b('oreh',-1,-.12,0,3.2,.24,.3).b('jeklo',-1.9,-.5,0,.5,.8,.55);m.b('oreh',2.6,.3,-1.4,.3,1.6,.5);m.miza(2.7,-3.3,2,.9,.9,.3);kovanci(m,2.6,1.2,-3.3);
  const X=W/2+1.3;m.b('barvno',X,-.25,Z,2,.5,6.8,{c:'#6e655a'}).b('sij',X,.18,Z,1.4,.05,6.2,{c:'#3aa9d8'});const q=d.gib('kolo',[X,2.6,Z],1,.7);for(const e of[-.5,.5])q.t('oreh',e,0,0,2.1,.13,{ry:Math.PI/2});for(let i=0;i<12;i++){const f=i/12*Math.PI*2;q.b('oreh',0,Math.sin(f)*2.1-.05,Math.cos(f)*2.1,1.15,.1,.6,{rx:-f})}for(let i=0;i<3;i++)q.b('oreh',0,-2.05,0,.12,4.1,.18,{rx:i*Math.PI/3});d.dim.push([-2.9,9.6,Z-1.2,1]);m.v('jeklo',X-.9,2.5,Z,.12,.12,1.9,{rz:Math.PI/2,s:10});
  m.b('oreh',.6,5.1,Z+D/2+.75,5.4,2.35,.2,{r:.05});for(const s of[-1,1])m.b('crna',.6+s*2,4.2,Z+D/2+.7,.14,1.2,.14);rx(m,.6,5.45,Z+D/2+.92,.36,'barvno','#35d07f','#fff3df');for(const s of[-1,1])m.luc(s*4.9,2.9,1.1,.26);lijaki(m,2,3.6,'grafit')},
 // 3. Jeklena tovarna z žagasto streho in cevmi
 (m,d)=>{temelj(m,'grafit',14.4,11);m.b('jeklo',0,.24,-.4,13,.05,8.6);const W=11,D=6.8,Z=-1.2,H=4.4;for(let i=0;i<22;i++)m.b(i%2?'grafit':'jeklo',-W/2+W*(i+.5)/22,.3,Z-D/2,W/22,H,.16+(i%2)*.06);for(const s of[-1,1])for(let i=0;i<13;i++)m.b(i%2?'grafit':'jeklo',s*W/2,.3,Z-D/2+D*(i+.5)/13,.16+(i%2)*.06,H,D/13);
  for(const x of[-W/2,-3.4,3.4,W/2]){m.b('jeklo',x,.3,Z+D/2,.42,H,.1).b('jeklo',x,.3,Z+D/2,.1,H,.42)}m.b('jeklo',0,.3+H,Z+D/2,W+.6,.5,.2).b('jeklo',0,.35+H,Z+D/2,W+.6,.1,.55).b('jeklo',0,.75+H,Z+D/2,W+.6,.1,.55);
  for(let i=0;i<3;i++){const x=-W/2+W*(i+.5)/3,q=W/3;const h=1.45,l=Math.hypot(q,h),a=Math.atan2(h,q);m.b('jeklo',x,5.2+h/2,Z,l+.1,.14,D+.7,{rz:a});for(let k=0;k<7;k++)m.b('grafit',x,5.3+h/2,Z-D/2+k*D/6,l,.09,.08,{rz:a});m.b('steklo',x+q/2-.05,5.2,Z,.06,h,D+.3).b('crna',x+q/2-.05,5.15+h,Z,.18,.16,D+.7);for(let k=0;k<6;k++)m.b('crna',x+q/2-.05,5.2,Z-D/2+k*D/5,.12,h,.1);for(const e of[-1,1])for(let k=0;k<6;k++)m.b(k%2?'grafit':'jeklo',x+q*(k+1)/12,5.15+h*k/6,Z+e*D/2,q*(1-(k+.6)/6),h/6+.01,.16)}
  // hidravlična stiskalnica
  m.b('grafit',0,.3,-1.4,3.4,.9,2.2,{r:.08}).b('grafit',0,3.1,-1.4,3.4,.8,2.2,{r:.08});for(const a of[-1,1])for(const e of[-1,1])m.v('jeklo',a*1.35,1.2,-1.4+e*.8,.13,.13,1.95,{s:12});d.gib('gor',[0,2.15,-1.4],.62,2.1).v('jeklo',0,0,0,.42,.42,1.05).b('jeklo',0,-.2,0,1.7,.24,1.4);d.dim.push([-4.7,9.9,Z-D/2+.9,.9],[-3.5,8.9,Z-D/2+.9,.7]);m.b('sij',0,.6,-.27,2.6,.09,.04,{c:'#3d9bf5'});kovanci(m,0,1.2,-1.4);
  for(const s of[-1,1]){m.v('jeklo',s*4,.3,-2.4,.95,.95,3,{s:24}).t('grafit',s*4,1.1,-2.4,.97,.05,{rx:Math.PI/2}).t('grafit',s*4,2.5,-2.4,.97,.05,{rx:Math.PI/2}).v('jeklo',s*4,3.3,-2.4,.2,.95,.35,{s:24}).v('jeklo',s*2.6,2.3-1.4,-2.4,.16,.16,2.8,{rz:Math.PI/2,s:12})}
  for(const[x,h]of[[-4.7,5.2],[-3.5,4.2]])m.v('jeklo',x,4.6,Z-D/2+.9,.42,.46,h,{s:18}).v('barvno',x,4.6+h-.8,Z-D/2+.9,.44,.44,.4,{s:18,c:'#e23d45'});m.v('jeklo',W/2+.7,.9-0,Z,.24,.24,4.6,{s:14}).v('jeklo',W/2+.7,.6-2.4,Z,.24,.24,5.4,{s:14,rx:Math.PI/2});
  m.b('crna',0,6.5,Z+D/2+.35,6.4,2.7,.25,{r:.05});for(const s of[-1,1])m.b('jeklo',s*2.6,5.3,Z+D/2+.2,.16,1.4,.16);rx(m,0,6.92,Z+D/2+.55,.4,'jeklo','#4fe093','#ffffff');for(let i=0;i<9;i++)m.b('barvno',-4.4+i*1.1,.28,3.1,.5,.03,.3,{c:'#ffc93c',ry:.5});lijaki(m,3,4.2,'jeklo')},
 // 4. Pobarvana tovarna s cisternami barv
 (m,d)=>{temelj(m,'grafit',15,11.4);m.b('hrast',0,.24,-.3,13.8,.05,9.2);const W=11.6,D=7,Z=-1.1,H=4.6,c=['#2fbf86','#e8575e','#4aa3f5','#ff9a5c'];for(let i=0;i<8;i++){const x=-W/2+W*(i+.5)/8;m.b('barvno',x,.3,Z-D/2,W/8-.06,H,.26,{c:c[i%4]})}for(const s of[-1,1])for(let i=0;i<5;i++)m.b('barvno',s*W/2,.3,Z-D/2+D*(i+.5)/5,.26,H,D/5-.06,{c:c[(i+(s>0?2:0))%4]});
  for(const x of[-W/2,-3.6,3.6,W/2])m.b('barvno',x,.3,Z+D/2,.36,H,.36,{c:'#fff6e6'});for(const s of[-1,1])m.b('steklo',s*4.7,.5,Z+D/2,2,H-.5,.06);
  m.b('barvno',0,.3+H,Z,W+.8,.5,D+.8,{r:.08,c:'#fff6e6'});for(let i=0;i<16;i++)m.b('barvno',-W/2-.1+(W+.2)*(i+.5)/16,4.05,Z+D/2+.75,(W+.2)/16,.09,1.5,{rx:.42,c:i%2?'#ffffff':'#ff7f3f'});
  B.slice(0,4).forEach((q,i)=>{const x=-4.2+i*2.8;for(const e of[-.6,.6])m.b('crna',x+e,5.3,Z-.8,.12,.8,1.4);m.v('barvno',x,6.05,Z-.8,1.05,1.05,1.9,{s:26,c:q}).v('barvno',x,7.95,Z-.8,.35,1.08,.45,{s:26,c:'#fff6e6'}).b('barvno',x,6.75,Z+.23,.5,.75,.1,{c:'#ffffff'}).v('jeklo',x,5.2,Z+.3,.1,.1,.9,{s:10})});
  // vrtiljak s kovanci in kadi z barvami
  m.v('grafit',0,.3,-1.3,2,2.1,.5,{s:30});{const q=d.gib('vrt',[0,.8,-1.3],1,.55).v('barvno',0,0,0,1.9,1.9,.12,{s:30,c:'#fff6e6'});for(let i=0;i<8;i++){const f=i/8*6.283;q.v('jeklo',Math.cos(f)*1.4,.12,Math.sin(f)*1.4,.3,.3,.12,{s:18}).v('medenina',Math.cos(f)*1.4,.12,Math.sin(f)*1.4,.2,.2,.14,{s:18})}}d.dim.push([5.2,5.4,Z-2.4,.6]);m.v('jeklo',0,.9,-1.3,.2,.2,2.6).b('jeklo',0,3.2,-1.3,3,.16,.3);for(const s of[-1,1])m.v('barvno',s*1.4,2.2,-1.3,.36,.2,1,{s:16,c:s>0?B[3]:B[0]});for(let i=0;i<4;i++)m.v('jeklo',-4.6+(i%2)*1.2,.3,-3.2+(i>>1)*1.3,.5,.44,.8,{s:18}).v('sij',-4.6+(i%2)*1.2,1.05,-3.2+(i>>1)*1.3,.43,.43,.05,{s:18,c:B[i]});
  m.b('barvno',0,5.25,Z+D/2+.5,6.2,2.7,.28,{r:.08,c:'#1f2a3a'});rx(m,0,5.65,Z+D/2+.72,.4,'barvno','#35d07f','#ffffff');m.rastlina(-6.3,3,1.4,.25).rastlina(6.3,3,1.4,.25);lijaki(m,4,4.3,'grafit')},
 // 5. Stekleni stolp
 (m,d)=>{temelj(m,'grafit',15.6,11.8);m.b('hrast',0,.24,-.3,14.4,.05,9.6);for(const s of[-1,1])m.b('sij',s*7.75,-.02,.6,.05,.1,11.4,{c:'#a468f5'});const nad=(w:number,d:number,y:number,h:number,z:number)=>{for(const s of[-1,1]){m.b('steklo',0,y,z+s*d/2,w,h,.08).b('steklo',s*w/2,y,z,.08,h,d);for(let i=0;i<=Math.round(w/1.9);i++)m.b('crna',-w/2+i*w/Math.round(w/1.9),y,z+s*d/2,.1,h,.12);for(let i=1;i<Math.round(d/1.9);i++)m.b('crna',s*w/2,y,z-d/2+i*d/Math.round(d/1.9),.12,h,.1);m.b('crna',0,y+h*.5,z+s*d/2,w,.06,.1)}m.b('grafit',0,y+h,z,w+.7,.3,d+.7,{r:.07}).b('sij',0,y+h+.08,z+d/2+.37,w+.4,.06,.03,{c:'#c9a4ff'})};
  nad(12.4,7.4,.3,3.9,-1);nad(9.4,5.8,4.5,3.1,-1.2);nad(6.4,4.4,7.9,2.7,-1.4);
  // osvetljeni stroji v nadstropjih
  m.v('jeklo',0,.3,-1.2,1.5,1.7,1.9,{s:28}).t('medenina',0,.9,-1.2,1.68,.09,{rx:Math.PI/2}).v('sij',0,2.18,-1.2,1.2,1.2,.07,{s:28,c:'#ffb347'}).v('steklo',0,2.2,-1.2,.55,.55,8.2,{s:20}).v('sij',0,2.3,-1.2,.13,.13,8,{s:10,c:'#e6d5ff'});{const q=d.gib('dvig',[0,2.6,-1.2],.85,.55);for(let i=0;i<9;i++)q.v('medenina',Math.cos(i*1.3)*.28,i*.85,Math.sin(i*1.3)*.28,.24,.24,.09,{s:16,rz:.4})}
  for(const s of[-1,1]){m.miza(s*4.2,-1,2.4,1.1,.95,.3);kovanci(m,s*4.2,1.28,-1);m.zaslon(s*4.2,1.5,-2,1.6,.9).b('robotsij',s*4.2,1.85,-1.94,1.1,.08,.02).luc(s*5.4,1.6,1,.3);m.miza(s*2.8,-1.4,1.8,1,.9,4.8);kovanci(m,s*2.8,5.72,-1.4);m.rastlina(s*3.9,.9,1,4.8).rastlina(s*5.4,2.1,1.1,4.5).rastlina(s*4,1.4,1,7.95)}
  m.b('crna',0,11,-.2,5.4,2.4,.25,{r:.05});for(const s of[-1,1])m.b('crna',s*2.2,10.6,-.3,.14,.6,.14);rx(m,0,11.35,-.0,.36,'sij','#4dffa6','#ffffff');for(const s of[-1,1])m.rastlina(s*6.6,3.4,1.6,.25);lijaki(m,5,4.4,'grafit')},
 // 6. Zlata palača
 (m,d)=>{temelj(m,'barvno',16.4,12.4,'#ece7dc');for(let i=0;i<3;i++)m.b('barvno',0,.2+i*.2,.2-i*.1,14.8-i*.7,.2,10.6-i*.9,{c:i%2?'#f7f3ea':'#e4ddd0'});m.b('hrast',0,.8,-1,12,.04,7);const Z=-1.4,W=12,D=6.6;m.b('barvno',0,.8,Z-D/2,W,4.6,.4,{c:'#f4efe5'});for(const s of[-1,1]){m.b('barvno',s*W/2,.8,Z,.4,4.6,D,{c:'#f4efe5'});for(let i=0;i<3;i++)m.b('medenina',s*(W/2+.22),1.6,Z-2.2+i*2.2,.06,2.6,1).b('topla',s*(W/2+.24),1.75,Z-2.2+i*2.2,.06,2.3,.74)}
  for(let i=0;i<6;i++){const x=-5.5+i*2.2;m.v('barvno',x,.95,Z+D/2+.9,.36,.42,3.95,{s:20,c:'#fbf8f1'}).v('medenina',x,.8,Z+D/2+.9,.56,.6,.2,{s:20}).v('medenina',x,4.88,Z+D/2+.9,.6,.42,.3,{s:20})}
  const o=m;m=d.st;m.b('barvno',0,5.2,Z+.4,W+1.5,.6,D+2.6,{r:.05,c:'#f7f3ea'}).b('medenina',0,5.78,Z+.4,W+1.8,.16,D+2.9,{r:.04});for(let i=0;i<7;i++)m.b('barvno',0,5.94+i*.26,Z+D/2+1.2,(W+.9)*(1-i/7.4),.27,.5,{c:'#f7f3ea'});for(const s of[-1,1])m.b('medenina',s*(W+1.4)/4,6.85,Z+D/2+1.3,(W+1.6)/2*1.08,.16,.7,{rz:-s*.3});
  // boben in kupola
  m.v('barvno',0,5.9,Z-.4,2.9,2.9,1.7,{s:32,c:'#f4efe5'});for(let i=0;i<12;i++){const f=i/12*6.283;m.v('medenina',Math.cos(f)*2.98,5.95,Z-.4+Math.sin(f)*2.98,.13,.13,1.6,{s:10})}m.v('medenina',0,7.55,Z-.4,3.2,3.2,.2,{s:32});for(let i=0;i<9;i++){const a=i/9*1.45,b=(i+1)/9*1.45;m.v('medenina',0,7.75+Math.sin(a)*2.9,Z-.4,Math.cos(b)*2.95,Math.cos(a)*2.95,(Math.sin(b)-Math.sin(a))*2.9+.01,{s:32})}m.v('medenina',0,10.55,Z-.4,.35,.45,.6,{s:16});d.gib('vrt',[0,11.15,Z-.4],1,.8,true).kocka('sij',0,0,0,.8,0,'#35d07f');
  // trezorska vrata, kovnica in zlate palice
  m=o;  m.v('jeklo',0,2.7-.2,Z-D/2+.4,1.7,1.7,.4,{rx:Math.PI/2,s:36}).t('medenina',0,2.7,Z-D/2+.72,1.35,.1).t('medenina',0,2.7,Z-D/2+.85,.55,.07);for(let i=0;i<3;i++)m.b('medenina',0,2.02,Z-D/2+.85,.09,1.36,.08,{rz:i*Math.PI/3});for(const s of[-1,1]){for(let r=0;r<4;r++)for(let i=0;i<4-r;i++)m.b('medenina',s*3.6+(i-(3-r)/2)*.72,.84+r*.3,Z-.6,.64,.28,1.3,{r:.04});kovanci(m,s*1.9,.84,Z+1);m.luc(s*5.2,Z+2.2,1.2,.82)}
  rx(d.st,0,6.02,Z+D/2+1.62,.27,'medenina','#2ea864','#22302a');for(const s of[-1,1])m.rastlina(s*7.2,3.6,1.7,.25);lijaki(m,6,4.9,'medenina',.92)},
];
export const RAZLICIC=V.length;
export interface Zgradba{m:Modul;streha:Modul;gib:Gib[];dim:[number,number,number,number][]}
export function kovnicaV(n:number):Zgradba{const m=new Modul,st=new Modul,gib:Gib[]=[],dim:[number,number,number,number][]=[];V[Math.max(0,Math.min(V.length-1,n-1))](m,{gib:(tip,p,a,v,streha)=>{const q=new Modul;gib.push({m:q,tip,p,a,v,streha});return q},dim,st});return{m,streha:st,gib,dim}}
/** Nadstropje zlate palače: med stebri in streho raste do ravni 100. */
export function palacaNad(h:number){const m=new Modul,Z=-1.4,W=12,D=6.6,y=5.2;m.b('barvno',0,y,Z+.4,W+1.3,.22,D+2.4,{r:.04,c:'#f7f3ea'}).b('medenina',0,y+.2,Z+.4,W+1.45,.08,D+2.55);const f=y+.26,v=h-.26;m.b('barvno',0,f,Z-D/2,W,v,.3,{c:'#f4efe5'});for(const s of[-1,1])m.b('barvno',s*W/2,f,Z,.3,v,D,{c:'#f4efe5'});m.b('steklo',0,f,Z+D/2,W,v,.05).b('topla',0,f+.25,Z-D/2+.17,W-1,v*.55,.04);
 for(let i=0;i<6;i++)m.v('barvno',-5.5+i*2.2,f,Z+D/2+.9,.27,.31,v,{s:16,c:'#fbf8f1'}).v('medenina',-5.5+i*2.2,f+v-.14,Z+D/2+.9,.42,.3,.14,{s:16});for(const s of[-1,1])for(let i=0;i<3;i++)m.b('topla',s*(W/2+.16),f+.3,Z-2.2+i*2.2,.05,v*.6,.9);for(const s of[-1,1])for(let i=0;i<3;i++)m.v('medenina',s*(1.6+i*1.5),f,Z-.4,.36,.36,.5+.28*((i+(s>0?1:0))%3),{s:18});return m}
const LZ=[3.4,3.6,4.2,4.3,4.4,4.9];
/** Kam pred Kovnico stopnje v padejo kocke robotka i (vrstni red dela). */
export function lijakP(v:number,i:number):[number,number]{const n=Math.min(6,v),k=Math.min(i,n-1),s=v===6?.92:1;return[(k-(n-1)/2)*1.7*s,LZ[v-1]]}

/** Preden igralec zgradi prvo Kovnico: gradbišče s količki, temelji in pripravljenim lesom. */
export const gradbisce=()=>{const m=new Modul;m.b('barvno',0,-.3,.6,11,.36,9.4,{c:'#8b6f4e',r:.08}).b('barvno',0,.06,-.9,7,.05,5.4,{c:'#75593c'});
 for(const[x,z,w,d]of[[0,-3.5,7,.3],[0,1.7,7,.3],[-3.4,-.9,.3,5.2],[3.4,-.9,.3,5.2]]as number[][])m.b('grafit',x,.06,z,w,.2,d);
 const k:[number,number][]=[[-5,-3.6],[0,-3.6],[5,-3.6],[5,.6],[5,4.8],[1.6,4.8],[-1.6,4.8],[-5,4.8],[-5,.6]];k.forEach(([x,z],i)=>{m.b('oreh',x,.05,z,.16,1.05,.16).b('barvno',x,1.02,z,.19,.12,.19,{c:'#ffc93c'});if(i===5)return;const[a,b]=k[(i+1)%k.length],l=Math.hypot(a-x,b-z);m.b('barvno',(x+a)/2,.82,(z+b)/2,Math.abs(a-x)>.1?l:.05,.05,Math.abs(a-x)>.1?.05:l,{c:'#f7f3ea'})});
 for(let r=0;r<3;r++)for(let a=0;a<4-r;a++){const x=-3.6+a*.62+r*.31,y=.3+r*.53;m.v('oreh',x,y-1.3,3.3,.29,.29,3,{rx:Math.PI/2,s:10}).v('barvno',x,y-.02+.02,4.81,.24,.24,.03,{rx:Math.PI/2,s:10,c:'#e8c594'})}
 for(let i=0;i<5;i++)m.b('barvno',3.3,.08+i*.13,3.2,1.7,.1,1.1,{c:i%2?'#c79a66':'#b58654',ry:i%2*.06});
 m.b('oreh',-1.1,.06,1.2,.14,2,.14).b('oreh',1.1,.06,1.2,.14,2,.14).b('barvno',0,1.1,1.28,3,1.2,.12,{c:'#f7f3ea',r:.03});rx(m,.02,1.32,1.37,.2);
 m.v('barvno',4,.08,-2.4,.42,.42,.8,{c:'#a06a3f',s:12}).v('medenina',4,.4,-2.4,.44,.44,.06,{s:12});return m};
