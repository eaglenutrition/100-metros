// Corredores: carga de modelos, materiales y animación por ángulos biomecánicos
import * as THREE from 'three';
import {mergeGeometries} from '../lib/utils/BufferGeometryUtils.js';
const R=Math.PI/180,tl=new THREE.TextureLoader();
export const tex=(f,srgb=true,rep)=>{const t=tl.load(f);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
export async function loadB64(url){const s=atob((await(await fetch(url)).json()).b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer}
export async function loadModel(url){
  const b=await loadB64(url),n=new Uint32Array(b,0,1)[0],h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n;
  const C={float32:Float32Array,int8:Int8Array,uint8:Uint8Array,uint16:Uint16Array,uint32:Uint32Array};
  const arr=([p,l,t])=>new C[t](b.slice(o+p,o+p+l*C[t].BYTES_PER_ELEMENT));
  h.geo={};
  for(const[k,m]of Object.entries(h.mesh)){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(arr(m.pos),3));
    g.setAttribute('normal',new THREE.BufferAttribute(arr(m.nor),4,true));
    g.setAttribute('uv',new THREE.BufferAttribute(arr(m.uv),2,true));
    g.setAttribute('skinIndex',new THREE.BufferAttribute(arr(m.si),4));
    g.setAttribute('skinWeight',new THREE.BufferAttribute(arr(m.sw),4,true));
    if(m.ex)g.setAttribute('ex',new THREE.BufferAttribute(arr(m.ex),4,true)); // relieve, barba, cuero cabelludo, manos
    g.setIndex(new THREE.BufferAttribute(arr(m.idx),1));
    g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),2.5);h.geo[k]=g;
  }
  return h;
}
// ---------- Uniforme: se recorta y pinta en el espacio de reposo ----------
// Una lámina por corredor: dorsal, adhesivo de la cadera y nombre del equipo (inventado, sale del color de la polera)
const EQUIPO=['CÓNDOR','ANDES','PACÍFICO','PAMPA','VOLCÁN','PATAGONIA','ATLÁNTICO','DESIERTO','SELVA','AURORA','GLACIAR','TORMENTA'];
const hashC=c=>{const h=new THREE.Color(c).getHex();return Math.imul(h,781)>>>7};
const claro=c=>{const k=new THREE.Color(c);return k.r*.3+k.g*.6+k.b*.1>.32};
// el papel arrugado es lo más lento de pintar: se hacen cuatro y se reparten
const papeles=[];let turno=0;
function papel(){const n=turno++%4;if(papeles[n])return papeles[n];const c=papeles[n]=document.createElement('canvas');c.width=640;c.height=448;const g=c.getContext('2d');
  g.fillStyle='#f4f3ee';g.fillRect(0,0,640,448);
  // papel: pliegues largos y suaves, que nacen de los broches
  g.filter='blur(7px)';for(let i=0;i<14;i++){const e=i%4,x=e%2?620:20,y=e>1?322:20,a=Math.atan2(200-y,320-x)+(Math.random()-.5)*1.5,l=120+Math.random()*260;for(const[c,o]of[['#5a5a6a30',0],['#ffffffb0',9]]){g.strokeStyle=c;g.lineWidth=10;g.beginPath();g.moveTo(x,y+o);g.quadraticCurveTo(x+Math.cos(a)*l*.5+20*Math.random(),y+o+Math.sin(a)*l*.5,x+Math.cos(a+.25)*l,y+o+Math.sin(a+.25)*l);g.stroke()}}g.filter='none';
  return c}
function lamina(d){
  const c=document.createElement('canvas');c.width=1024;c.height=768;const g=c.getContext('2d'),F=(w,t,x,y,mx,al='center')=>{g.font=w+' "Barlow Condensed","Arial Narrow",Arial';g.textAlign=al;g.fillText(t,x,y,mx)};
  // dorsal: papel con arrugas, auspicio arriba, nombre grande y banda oscura abajo
  g.drawImage(papel(),0,0);
  g.fillStyle='#1d55a8';F('700 128px','SPRINT',370,122,420);g.lineWidth=11;g.strokeStyle='#1d55a8';for(let i=0;i<6;i++){const a=i*Math.PI/3;g.beginPath();g.ellipse(92+Math.cos(a)*22,76+Math.sin(a)*22,20,9,a+Math.PI/2,0,7);g.stroke()}
  g.fillStyle='#101114';F('700 186px',d.name.toUpperCase(),320,290,580);
  g.fillStyle='#14161f';g.fillRect(0,340,640,108);g.fillStyle='#fff';F('600 70px','ATLETISMO 26',344,418,470);g.fillStyle='#e07b39';g.beginPath();g.arc(74,394,30,0,7);g.fill();
  g.strokeStyle='#0003';g.lineWidth=5;g.strokeRect(2,2,636,444);g.fillStyle='#8d9096';for(const[x,y]of[[20,20],[620,20],[20,322],[620,322]]){g.beginPath();g.arc(x,y,8,0,7);g.fill()}
  g.clearRect(640,0,384,768);g.clearRect(0,448,1024,320);
  // adhesivo con el número de pista
  g.fillStyle='#fbfbf8';g.fillRect(664,0,300,384);g.fillStyle='#0c0d10';F('700 390px',d.num,814,330,280);
  // pecho
  const t=claro(d.kit.top)?'#14161f':'#fff';g.fillStyle=t;const e=EQUIPO[hashC(d.kit.top)%EQUIPO.length];F('700 236px',e,512,752,660);
  for(const k of[0,46]){g.beginPath();g.moveTo(200+k,524);g.lineTo(236+k,462);g.lineTo(266+k,462);g.lineTo(230+k,524);g.closePath();g.fill()}
  // emblema propio (rombo con una franja), que no parece la bandera de ningún país
  g.beginPath();g.moveTo(724,456);g.lineTo(800,456);g.lineTo(800,496);g.quadraticCurveTo(796,522,762,534);g.quadraticCurveTo(728,522,724,496);g.closePath();g.fill();g.fillStyle=d.kit.short;g.beginPath();g.moveTo(732,500);g.lineTo(792,464);g.lineTo(792,488);g.lineTo(738,520);g.fill();
  const x=new THREE.CanvasTexture(c);x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=8;return x;
}
const pinta=m=>{const u=m.userData,d=u.datos,k=d.num+d.name+d.kit.top+d.kit.short+d.kit.trim;if(d.num==null||d.espera||u.bib.clave===k)return;u.bib.clave=k;u.bib.value.dispose();u.bib.value=lamina(d)};
// cambia el nombre del dorsal sin tocar el uniforme
// kit: si también cambia el uniforme, se pinta una sola vez
export function setBib(person,num,name,kit){
  for(const m of person.meshes){const d=m.material.userData?.datos;if(d&&d.num!=null&&num!=null){d.num=num;d.name=String(name);d.espera=false;if(!kit)pinta(m.material)}}
  if(kit)setKit(person,kit);
}
// cambia los colores del uniforme (cada equipo de relevos lleva el suyo)
export function setKit(person,kit){
  for(const m of person.meshes){const k=m.material.userData?.kit;if(k){['top','short','trim'].forEach(n=>tela(k[n].value.set(kit[n]),m.material.userData.ad));m.material.userData.dis.value=hashC(kit.top)%4;m.material.userData.datos.kit={...kit};pinta(m.material)}}
}
const RUIDO=`float hx(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vx(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hx(i),hx(i+vec2(1,0)),f.x),mix(hx(i+vec2(0,1)),hx(i+vec2(1,1)),f.x),f.y);}
vec3 abulta(vec3 n,vec3 vp,float h){vec3 a=dFdx(vp),b=dFdy(vp),r1=cross(b,n),r2=cross(n,a);float d=dot(a,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*n-g);}`;
// (solo con la lente puesta: dibujado directo a la pantalla, alfa 0 se vería negro)
export const alfa={value:1};
const nitido=sh=>{sh.uniforms.uAlfa=alfa;sh.fragmentShader='uniform float uAlfa;\n'+sh.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.a=uAlfa;')};
const reposo=(sh,mas='')=>{nitido(sh);sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 ex;varying vec3 vR;varying vec3 vNR;varying vec4 vX;').replace('#include <begin_vertex>','#include <begin_vertex>\nvR=position;vNR=normal;vX=ex;'+mas)};
// la tela real nunca es un color puro: baja un poco la saturación y el brillo
const tela=(c,ad)=>{if(ad){const l=c.r*.3+c.g*.59+c.b*.11;c.lerp(new THREE.Color(l,l,l),.16).multiplyScalar(.9).addScalar(.006)}return c};
function suitMat(s,kit,num,name,espera){
  const m=new THREE.MeshStandardMaterial({color:'#fff',roughness:.72,side:THREE.DoubleSide});
  const adulto=s.mus?1:0,col=c=>({value:tela(new THREE.Color(c),adulto)});
  const ck=m.userData.kit={top:col(kit.top),short:col(kit.short),trim:col(kit.trim)};
  m.userData.ad=adulto;m.userData.dis={value:hashC(kit.top)%4};m.userData.datos={espera,num,name:String(name??''),kit:{...kit}};
  const bib=m.userData.bib={value:new THREE.Texture()};pinta(m);
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{uS:{value:new THREE.Vector4(...s.sh,...s.d)},uH:{value:new THREE.Vector4(s.hem,s.waist,s.neck[0],s.nr)},uA:{value:new THREE.Vector2(s.arm,s.pit)},uK:{value:new THREE.Vector4(s.k??1,s.px??9,num==null?0:1,adulto)}, // escala, ancho del torso (mangas), si lleva dorsal y si es adulto
      uT:ck.top,uB:ck.short,uC:ck.trim,uBib:bib,uDis:m.userData.dis,uCh:{value:s.chest[1]}});
    reposo(sh);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vR;varying vec3 vNR;varying vec4 vX;uniform vec4 uS,uH,uK;uniform vec2 uA;uniform float uCh,uDis;uniform vec3 uT,uB,uC;uniform sampler2D uBib;float brillo;\n'+RUIDO+`
      float hexa(vec2 p){p*=vec2(1.,1.1547);vec2 a=vec2(p.x+p.y*.5,p.y);vec2 q=vec2(1.,1.7320508),h=q*.5,u=mod(p,q)-h,v=mod(p-h,q)-h;vec2 g=dot(u,u)<dot(v,v)?u:v;g=abs(g);return .5-max(dot(g,normalize(vec2(1.,1.7320508))),g.x);}
      vec4 sello(vec2 b,vec4 r){return texture2D(uBib,vec2(mix(r.x,r.z,b.x),mix(r.y,r.w,b.y)));}`)
    .replace('#include <color_fragment>',`#include <color_fragment>
      float ax=abs(vR.x),pol=step(uH.y,vR.y),cerca=clamp(.0022/max(fwidth(vR.y),1e-6),0.,1.);brillo=0.;
      float eA=max(uA.x-((ax-uS.x)*uS.z+(vR.y-uS.y)*uS.w),min(uA.y-vR.y,uK.y-ax)), eN=length(vec2(ax*1.05,vR.y-uH.z))-uH.w, eH=vR.y-uH.x;
      float e=min(eH,min(eA,eN)); if(e<0.) discard;
      vec3 k=mix(uB,uT,pol);
      if(uK.w>.5){
        // estampado de la polera: cuatro diseños
        vec3 osc=uT*.55,otro=mix(uT,uC,.35);
        if(uDis<.5){float x=hexa(vec2(vR.x,vR.y)*17.);float t=hx(floor(vec2(vR.x,vR.y)*vec2(17.,19.6)));k=mix(k,mix(osc,uT*1.12,t)*step(.03,x)+uC*.6*(1.-step(.03,x)),pol*.85);}
        else if(uDis<1.5){float f=(vR.y-uH.y)/.4;k=mix(k,mix(osc,uT*1.1,smoothstep(0.,1.,f+.18*(vx(vR.xy*26.)-.5))),pol);}
        else if(uDis<2.5){float f=vR.y-uCh-.02+vR.x*.62;k=mix(k,mix(osc,uT,step(0.,f)),pol*.75);k=mix(k,uC,pol*step(abs(f),.005)*step(ax,.135));}
        else{float f=smoothstep(.1,.17,ax);k=mix(k,osc,pol*f);k=mix(k,k*1.12,pol*step(.5,fract((vR.y+vR.x*.3)*28.))*(1.-f));}
        // costuras y bordes del mismo género, no un ribete blanco
        float bo=min(eA,eN);if(pol>.5){if(bo<.0055)k=mix(uT*.6,uC,.3);if(abs(bo-.0062)<.0007)k*=.65;}
        if(abs(vR.y-uH.y)<.0016)k*=.35;
        if(pol<.5){float f=uH.y-vR.y;k*=f<.03?.86:1.;if(abs(f-.03)<.001)k*=.6;float cs=abs(vR.z-.012);if(ax>.08&&cs<.0012)k*=.55;k*=.9+.1*smoothstep(0.,.25,f);if(eH<.013)k*=.82;if(abs(eH-.013)<.001)k*=.6;}
        // tejido: canalé en el short y malla en la polera
        float tj=pol>.5?sin(vR.y*1500.)*sin((vR.x+vR.z)*1500.):sin(atan(vR.z-.01,ax-.11)*90.);k*=1.+tj*(pol>.5?.07:.09)*cerca;
        k*=1.-.4*clamp(vX.x*2.-1.,0.,1.);k*=1.+.16*clamp(1.-vX.x*2.,0.,1.);
        // sudor: parches más oscuros en el pecho y la espalda
        float su=smoothstep(.52,.75,vx(vR.xy*13.+3.))*pol*smoothstep(.16,.02,ax)*smoothstep(uH.y+.06,uH.y+.3,vR.y);k*=1.-.2*su*(1.-.75*smoothstep(.4,.8,dot(uT,vec3(.33))));
        if(pol<.5&&uDis<.5){float x=hexa(vec2(atan(vR.z-.01,ax-.09)*.09,vR.y)*13.);k*=.82+.18*smoothstep(.0,.05,x);}
        // cierre corto en el cuello, cordón del short y marca en el muslo
        if(uDis>.5&&uDis<1.5&&vNR.z>0.&&vR.y>uCh+.2&&ax<.0035)k*=ax<.0012?.3:.72;
        if(pol<.5&&vNR.z>0.){float f=uH.y-vR.y;float co=min(abs(ax-.006-f*.22),abs(ax-.002-f*.09));if(f>.004&&f<.05&&co<.0017)k=mix(uC,vec3(.8),.3)*.8;}
        {vec2 h=vec2(ax-.1,eH-.045);float u=h.x-h.y*.55;if(vNR.z>.2&&vR.x>0.&&abs(h.y)<.0085&&(abs(u+.007)<.004||abs(u-.007)<.004))k=dot(uB,vec3(.33))>.4?vec3(.05):vec3(.86);}
        if(!gl_FrontFacing)k*=.4;
        // adhesivos de la cadera con el número de pista
        vec2 h=vec2((vR.z*sign(vR.x)*-1.+.02)/.075+.5,(vR.y-(uH.x+uH.y)*.5+.03)/.096+.5);
        if(uK.z>.5&&abs(vNR.x)>.6&&pol<.5&&h.x>0.&&h.x<1.&&h.y>0.&&h.y<1.){k=sello(h,vec4(.6484,.5,.9414,1.)).rgb*.9;brillo=.25;}
        // equipo en el pecho y dorsal
        vec2 t=vec2((vNR.z>0.?vR.x:-vR.x)/.27+.5,(vR.y-(uCh+.158))/.098+.5);
        if(uK.z>.5&&abs(vNR.z)>.2&&t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.){vec4 c=sello(t,vec4(0.,0.,1.,.375));k=mix(k,c.rgb/max(c.a,.01),c.a*.95);}
        vec2 b=vec2((vNR.z>0.?vR.x:-vR.x)/.215+.5,(vR.y-(uCh+.03))/.15+.5);
        if(uK.z>.5&&abs(vNR.z)>.15&&b.x>0.&&b.x<1.&&b.y>0.&&b.y<1.){k=sello(b,vec4(0.,.4167,.625,1.)).rgb*.94;brillo=.12;}
        else if(uK.z>.5&&abs(vNR.z)>.15&&b.x>-.03&&b.x<1.03&&b.y>-.05&&b.y<1.02)k*=.72;
      }else{
        if(vR.y>uH.y&&vR.y<uH.y+.012) k=uC;
        if(min(eA,eN)<.011&&vR.y>uH.y) k=uC;
        float side=1.-smoothstep(.018,.022,abs(vR.z-.012));
        if(ax>.1&&vR.y<uS.y-.1) k=mix(k,uC,side);
        if(eH<.012) k*=.7;
        k*=.94+.06*sin(vR.y*2600.)*sin(vR.x*2600.);
        vec2 b=vec2((vNR.z>0.?vR.x:-vR.x)/(.24*uK.x)+.5,(vR.y-(uCh+.045*uK.x))/(.18*uK.x)+.5);
        if(uK.z>.5&&ax<.12*uK.x&&b.y>0.&&b.y<1.&&abs(vNR.z)>.25) k=sello(b,vec4(0.,.4167,.625,1.)).rgb*.93;
      }
      diffuseColor.rgb=k;`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor-=brillo;')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      if(uK.w>.5&&brillo<.2){ // arrugas: tirantes desde la axila, pliegues en la cintura y la ingle
        float cc=clamp(.004/max(fwidth(vR.y),1e-6),0.,1.),ci=smoothstep(.13,.0,abs(vR.y-uH.y-.05)),in_=smoothstep(.14,.0,abs(vR.y-uH.y+.13))*smoothstep(.2,.05,abs(vR.x));
        float ho=vx(vec2(vR.x*9.+vR.z*7.,vR.y*62.+vR.x*22.))*ci+vx(vec2(vR.x*52.-abs(vR.x)*30.,vR.y*24.+abs(vR.x)*60.))*in_*.8+vx(vec2(vR.x*30.+vR.y*24.,vR.y*30.-vR.x*20.))*.35;
        normal=abulta(normal,-vViewPosition,ho*.0042*cc*(brillo>.05?.35:1.));}`);
  };
  m.customProgramCacheKey=()=>'suit2';return m;
}
// ---------- Piel: poros, sudor, luz que atraviesa, barba y tatuajes ----------
// tatuaje: 1 mangas, 2 mangas, cuello y pecho, 3 pantorrilla
function skinMat(t,o,mo){
  const m=new THREE.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:1.6,color:o.tint||'#fff',roughness:.5}),b=new THREE.Color(o.barbaColor||'#0d0907');
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{uBar:{value:new THREE.Vector4(b.r,b.g,b.b,o.barba??0)},uTat:{value:o.tatuaje??0},uLuz:{value:o.luz??1},uCal:{value:new THREE.Color(o.pelo||'#0c0908')},uRap:{value:o.rapado??0},uHL:{value:new THREE.Vector2(...(mo.extra.linea||[9,9]))},uSat:{value:o.sat??1},uVin:{value:o.vincha??-9},uJ:{value:mo.jun},uMed:{value:o.media}});reposo(sh);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vR;varying vec3 vNR;varying vec4 vX;uniform vec4 uBar;uniform vec2 uHL;uniform float uTat,uLuz,uRap,uSat,uVin;uniform vec3 uCal;uniform vec4 uJ;uniform vec4 uMed;\n'+RUIDO)
    .replace('#include <map_fragment>',`#include <map_fragment>
      float cv=vX.x>0.?vX.x*2.-1.:0.,lej=clamp(.0016/max(fwidth(vR.y),1e-6),0.,1.);
      vec3 pl=diffuseColor.rgb*uLuz;pl=mix(vec3(dot(pl,vec3(.3,.59,.11))),pl,uSat);pl*=1.+.16*(vx(vMapUv*46.)-.5)+.12*(vx(vMapUv*190.)-.5);
      pl*=mix(vec3(1.),vec3(.4,.3,.27),clamp(cv,0.,1.));pl*=1.+.24*clamp(-cv,0.,1.);
      { // rodillas y codos más oscuros y ásperos; el tono cambia de una zona a otra
        float ro=exp(-pow((vR.y-uJ.x)/.045,2.))*step(0.,vNR.z)*step(vR.y,uJ.x+.2),co=exp(-pow((abs(vR.x)-uJ.y)/.03,2.))*step(vNR.z,.1)*step(uJ.x+.3,vR.y);
        pl*=1.-.3*clamp(ro+co,0.,1.)*(.7+.6*vx(vMapUv*90.));pl*=mix(vec3(1.),vec3(1.05,.97,.93),vx(vR.xy*7.+vR.z*5.));}
      if(uTat>.5){ // tinta: trazos finos, sombras y letras, algo desteñida
        float br=smoothstep(.17,.2,abs(vR.x))*step(vX.w,.4)*step(uJ.x+.3,vR.y),pe_=uTat>1.5&&uTat<2.5?step(uJ.z+.03,vR.y)*step(vR.y,uJ.w)*step(abs(vR.x),.18)*smoothstep(.3,.6,vx(vR.xy*24.)):0.,pa=uTat>2.5?step(uMed.w+.03,vR.y)*step(vR.y,uJ.x-.06)*step(vR.x,0.):0.;if(uTat>2.5)br=0.;
        float z=max(br,max(pe_,pa));vec2 q=(pa>.5?vec2(atan(vR.z,vR.x+.1)*.06,vR.y):pe_>br?vR.xy:vec2(atan(vR.z-.03,vR.y-.45)*.12,abs(vR.x)))*46.;q+=vec2(vx(q*1.3),vx(q.yx*1.3+9.))*1.3;
        float a=vx(q),l=smoothstep(.055,.015,abs(a-.5))+smoothstep(.045,.012,abs(vx(q*1.7+7.)-.46))*.8+smoothstep(.55,.85,vx(q*.7+3.))*.42*(.6+.4*sin(q.x*9.+q.y*6.));pl=mix(pl,pl*vec3(.3,.34,.36)+vec3(.004,.007,.009),clamp(l,0.,1.)*z*.74);}
      float ce_=vX.z;if(vR.z>uHL.y){float x=abs(vR.x),li=uHL.x+.004+.013*smoothstep(.012,.042,x)-.03*smoothstep(.05,.066,x)+.009*(vx(vMapUv*150.)-.5);ce_*=smoothstep(-.007,.012,vR.y-li);}
      // pelo rapado y raíz: sombra en el cuero cabelludo que se funde con la piel
      {float n=mix(.75,.55+.45*step(.35,hx(floor(vMapUv*1100.))),lej);pl=mix(pl,mix(uCal,pl*.35,.35),smoothstep(.05,.95,ce_)*n*uRap);}
      {float a=(vR.y-uVin-(vR.z>uJ.z*0.?0.:0.))/.017;if(abs(a)<1.){pl=vec3(.82)*(.8+.2*sin(vR.y*2600.)*lej)*(abs(a)>.86?.7:1.);}}
      {float a=vR.y-uMed.w;if(a<0.)pl=uMed.rgb*(.82+.18*sin(vR.y*1500.)*lej)*(a>-.007?.75:1.);}
      float pe=mix(.66,.42+.5*step(.4,hx(floor(vMapUv*1700.))),lej)*smoothstep(.0,.35,vx(vMapUv*60.)+vX.y-.5);pl=mix(pl,mix(uBar.rgb,pl*.3,.3),vX.y*uBar.w*pe);
      diffuseColor.rgb=pl;`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      float gr=vx(vMapUv*70.);roughnessFactor=mix(.62,.42,smoothstep(.35,.75,gr))+.14*clamp(vX.x*2.-1.,0.,1.);roughnessFactor-=.2*lej*step(.93,hx(floor(vMapUv*420.)))*step(.5,gr);if(vR.y<uMed.w)roughnessFactor=.9;`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      { // venas en antebrazos, bíceps y pantorrillas, y piel fina en los nudillos
        float zo=max(smoothstep(.24,.3,abs(vR.x))*step(vX.w,.6),step(uMed.w,vR.y)*step(vR.y,uJ.x-.05)*.6),cc=clamp(.0022/max(fwidth(vR.y),1e-6),0.,1.);vec2 q=vec2(abs(vR.x)*17.+vR.y*5.,(vR.z+vR.y)*42.);q+=vx(q*.8)*1.4;
        float v=smoothstep(.13,.0,abs(vx(q)-.5));normal=abulta(normal,-vViewPosition,v*.00042*zo*cc);}`)
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS>0
        {float d=dot(normal,directionalLights[0].direction),w=max(0.,(d+.35)/1.35)-max(0.,d);reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*vec3(.28,.12,.08)*w*.5;
        float fr=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);reflectedLight.indirectSpecular+=vec3(.05,.052,.058)*fr*(.6+.4*max(0.,dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz)));}
      #endif`)};
  m.customProgramCacheKey=()=>'piel3';return m;
}
// ---------- Pelo corto: capas finas sobre el cuero cabelludo ----------
const CAPAS=9;
function capas(g){
  if(g.userData.capas)return g.userData.capas;const n=g.attributes.position.count,o=new THREE.BufferGeometry();
  for(const k of['position','normal','uv','skinIndex','skinWeight','ex']){const a=g.attributes[k],b=new a.array.constructor(a.array.length*CAPAS);for(let i=0;i<CAPAS;i++)b.set(a.array,i*a.array.length);o.setAttribute(k,new THREE.BufferAttribute(b,a.itemSize,a.normalized))}
  const c=new Float32Array(n*CAPAS),ix=g.index.array,I=new Uint32Array(ix.length*CAPAS);for(let i=0;i<CAPAS;i++){c.fill((i+.35)/CAPAS,i*n,(i+1)*n);for(let j=0;j<ix.length;j++)I[i*ix.length+j]=ix[j]+i*n}
  o.setAttribute('capa',new THREE.BufferAttribute(c,1));o.setIndex(new THREE.BufferAttribute(I,1));o.boundingSphere=g.boundingSphere;return g.userData.capas=o;
}
// estilo: 0 al ras, 1 rizado con los lados cortos, 2 trenzas pegadas, 3 corto peinado
function furMat(color,estilo,cabeza,linea){
  const m=new THREE.MeshStandardMaterial({color,roughness:.86});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uE:{value:new THREE.Vector4(estilo,[.006,.025,.013,.024][estilo],cabeza[0],cabeza[1])},uHL:{value:new THREE.Vector2(...linea)}});
    reposo(sh,`float su=smoothstep(uE.w-.075,uE.w-.02,position.y);float lg=uE.y*mix(uE.x<.5?.8:.26,1.,su);
      if(uE.x>1.5&&uE.x<2.5)lg*=.35+.65*abs(sin((position.x+.002)*170.));
      lg*=.12+.88*smoothstep(.1,.95,ex.z);if(abs(position.y-uE.z)<.018)lg=0.;vCapa=capa;transformed+=normal*(lg*capa+.0006);if(uE.x>2.5)transformed.z-=capa*capa*lg*.5;`);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float capa;uniform vec4 uE;varying float vCapa;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vR;varying vec4 vX;varying float vCapa;uniform vec4 uE;uniform vec2 uHL;\n'+RUIDO)
    .replace('#include <color_fragment>',`#include <color_fragment>
      float esc=uE.x>.5&&uE.x<1.5?620.:1000.;vec2 q=vMapUvH*esc;float f=fwidth(q.x)+fwidth(q.y),r=mix(hx(floor(q)),.62,clamp(f*.5-.4,0.,1.));
      float gr=uE.x>.5&&uE.x<1.5?vx(vMapUvH*120.)*.85+.2:uE.x>2.5?.35+.65*vx(vec2(vR.x*260.+vR.z*40.,vR.z*30.)):uE.x<.5?.62+.38*vx(vMapUvH*60.):1.;
      float ce_=vX.z;if(vR.z>uHL.y){float x=abs(vR.x),li=uHL.x+.004+.013*smoothstep(.012,.042,x)-.03*smoothstep(.05,.066,x)+.009*(vx(vMapUvH*150.)-.5);ce_*=smoothstep(-.007,.012,vR.y-li);}
      float al=r*gr*smoothstep(.05,.8,ce_+(r-.5)*.5*smoothstep(.02,.4,ce_));if(al<vCapa*.92+.02||abs(vR.y-uE.z)<.0172)discard;
      if(uE.x>1.5&&uE.x<2.5)diffuseColor.rgb*=.4+.6*smoothstep(.1,.6,abs(sin((vR.x+.002)*170.)));
      diffuseColor.rgb*=.3+1.1*vCapa*gr+.5*(r-.5);`)
    .replace('void main() {','varying vec2 vMapUvH;\nvoid main() {');
    sh.vertexShader=sh.vertexShader.replace('void main() {','varying vec2 vMapUvH;\nvoid main() {\nvMapUvH=uv;')};
  m.customProgramCacheKey=()=>'pelo4';return m;
}
const cache={};
const shared=(k,f)=>cache[k]??=f();
export function dress(model,o){
  const real=!!model.geo.scalp,v=o.num??0;if(real&&!model.jun){const J=n=>model.bones.find(b=>b[0]===n)[2];model.jun=new THREE.Vector4(J('shinL')[1],J('foreL')[0],J('chest')[1]+.1,J('head')[1]-.01)}
  const vin=real&&(o.vincha??v===1)&&model.extra.linea?model.extra.linea[0]-.012:-9;
  const t=shared('t'+o.skin,()=>tex(`img/piel_${o.skin}.jpg`)),skin=real?skinMat(t,{tint:o.tint,luz:{a:1.75,b:1,c:1.02}[o.skin],sat:{a:.95,b:.76,c:.84}[o.skin],vincha:vin,pelo:o.hair,rapado:o.hair?.92:.6,media:new THREE.Vector4(...(v%3?[.011,.012,.014]:[.55,.55,.56]),model.low+[.15,.185,.165][v%3]),barba:o.barba??[.85,.35,.95,.5,0,.8,.9,.6][v%8],barbaColor:o.hair&&o.hair!=='#fff'?o.hair:null,tatuaje:o.tatuaje??[0,3,0,1,0,0,2,0][v%8]},model):shared('s'+o.skin+o.tint,()=>new THREE.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:1.2,color:o.tint||'#fff',roughness:.5}));
  const alpha=(f,c)=>new THREE.MeshStandardMaterial({map:shared('t'+f,()=>tex(f)),color:c,roughness:.6,alphaTest:.35,side:THREE.DoubleSide,alphaToCoverage:true});
  const M={body:skin,eyes:shared('eyes',()=>new THREE.MeshStandardMaterial({map:tex('img/ojos.png'),color:'#f4f0ec',roughness:.05})),teeth:shared('teeth',()=>new THREE.MeshStandardMaterial({color:'#a89f90',roughness:.3})),
    brows:shared('brows',()=>alpha('img/cejas.png','#221510')),lashes:shared('lashes',()=>alpha('img/pestanas.png','#111')),
    hair:!real&&o.hairTex&&alpha(o.hairTex,o.hair||'#fff'),scalp:real&&o.hair&&furMat(o.hair,o.peinado??[3,1,0,2,1,3,0,2][v%8],[vin,model.extra.headTop[1]],model.extra.linea),
    shoes:new THREE.MeshStandardMaterial({map:shared('t'+(o.shoeTex||'z'),()=>tex(o.shoeTex||'img/zapatillas.jpg')),color:o.shoe||'#fff',roughness:.45}),
    outfit:o.outfit&&new THREE.MeshStandardMaterial({map:shared('t'+o.outfit,()=>tex(o.outfit)),color:o.outfitTint||'#fff',roughness:.85,side:THREE.DoubleSide}),
    suit:o.kit&&suitMat(model.suit,o.kit,o.num,o.name,o.espera)};
  // pelo teñido: la textura solo da las sombras y el color elegido se ve tal cual
  if(M.hair&&o.hairLum){const l=o.hairLum.toFixed(4);M.hair.customProgramCacheKey=()=>'pelo'+l;M.hair.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`vec4 h=texture2D(map,vMapUv);diffuseColor.rgb*=.55+.45*min(dot(h.rgb,vec3(.33))/${l},2.);diffuseColor.a*=h.a;`)}}
  const zc=real?new THREE.Color(['#e9e9ee','#15161a','#d8ff3a','#15161a','#f4f4f4','#24252b','#ff5a3c','#15161a'][v%8]):null,media=real?new THREE.Color(...(v%3?[.011,.012,.014]:[.55,.55,.56])):null;
  if(real)M.shoes.customProgramCacheKey=()=>'zap3';
  M.shoes.onBeforeCompile=sh=>{nitido(sh);
    if(real){Object.assign(sh.uniforms,{uZ:{value:zc},uM:{value:media},uL:{value:model.low},uF:{value:new THREE.Vector2(...['x','z'].map((_,i)=>model.bones.find(b=>b[0]==='footL')[2][i*2]))}});sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vR;varying vec3 vNR;').replace('#include <begin_vertex>','#include <begin_vertex>\nvR=position;vNR=normal;')}
    sh.fragmentShader=(real?'varying vec3 vR;varying vec3 vNR;uniform vec3 uZ,uM;uniform float uL;uniform vec2 uF;\n':'')+sh.fragmentShader.replace('#include <map_fragment>',`vec3 tint=diffuseColor.rgb;diffuseColor.rgb=vec3(1.);
#include <map_fragment>
  ${real?`float al=vR.y-uL,lx=abs(vR.x)-uF.x,lz=vR.z-uF.y;if(vMapUv.x>.76&&vMapUv.y<.16){if(al>.2)discard;diffuseColor.rgb=uM*(.82+.18*sin(vR.y*1500.));}
  else{ // malla del empeine, cordones, franjas laterales, talonera y placa de clavos
    float lu=dot(diffuseColor.rgb,vec3(.33)),ce=clamp(.0016/max(fwidth(vR.z),1e-6),0.,1.);vec3 c=mix(tint,tint*tint+.04*uZ,smoothstep(.0,.13,lz+al*.8)*.45);
    c*=1.+.16*ce*sin(vR.z*1300.+vR.x*500.)*sin(vR.x*1300.);
    float la=vNR.y,cor=smoothstep(.35,.6,la)*step(.045,lz)*step(lz,.125)*step(abs(lx),.021);if(cor>.0){float s=abs(fract((lz+abs(lx)*.5)*80.)-.5);c=mix(c*.45,vec3(.85),smoothstep(.3,.2,s));}
    float fr=step(abs(la),.55)*step(.02,al)*step(al,.066)*step(.0,lz)*step(lz,.1);c=mix(c,uZ,fr*step(.55,fract((lz+al*.9)*26.)));
    if(lz<-.052&&al>.018)c=mix(c,uZ,.8);
    float so=smoothstep(.0205,.0185,al+max(0.,lz-.06)*-.03);c=mix(c,vec3(.78),so);if(al<.008||la<-.6)c=uZ*.35+.03;if(abs(al-.0197)<.0009)c*=.4;
    diffuseColor.rgb=c*(.62+.5*min(lu*1.5,1.));}`:
  'if(vMapUv.x>.76&&vMapUv.y<.16)diffuseColor.rgb=vec3(.85);else diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*tint*1.5,smoothstep(.12,.4,diffuseColor.g));'}`)};
  for(const k of['hair','shoes','suit','scalp'])if(M[k])M[k].userData.solo=true;if(real)skin.userData.solo=true;
  const p=new Person(model,M,o);if(real)adornos(p,model,v);return p;
}
// cadena al cuello y muñequeras: van pegadas a los huesos
function adornos(p,model,v){
  const J=p.J,id=p.id,met=c=>shared('met'+c,()=>new THREE.MeshStandardMaterial({color:c,metalness:c[1]==='2'?.0:1,roughness:c[1]==='2'?.8:.28}));
  const pon=(g,m,h,pos,q)=>{const o=new THREE.Mesh(g,m);o.position.copy(pos);if(q)o.quaternion.copy(q);p.bones[id[h]].add(o);o.castShadow=false;(p.fine2??=[]).push(o);return o};
  const pul=(s,m,t,r)=>{const a=J[id['fore'+s]],b=J[id['hand'+s]],d=V().subVectors(b,a),q=new THREE.Quaternion().setFromUnitVectors(Z,d.clone().normalize());pon(shared('pul'+t+r,()=>{const g=new THREE.TorusGeometry(r,t,8,26);if(t>.005)g.scale(1,1,3.2);return g}),m,'fore'+s,d.multiplyScalar(t>.005?.86:.93),q)};
  if(v%2===0||v===3){const n=J[id.neck],c=J[id.chest],g=shared('cad'+v%2,()=>{const l=[],P=[],N=64;for(let i=0;i<N;i++){const a=i/N*Math.PI*2;P.push(V(Math.sin(a)*.073,Math.cos(a)*-.02*1.0-.004,Math.cos(a)*.068))}const c=new THREE.CatmullRomCurve3(P,true),n=v%2?76:58,r=v%2?.0032:.0044,G=[];for(let i=0;i<n;i++){const e=new THREE.TorusGeometry(r,r*.3,4,8);e.scale(1.5,.9,1);e.rotateX(i%2?Math.PI/2:.35);const t=c.getTangentAt(i/n);e.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(X,t));e.translate(...c.getPointAt(i/n).toArray());G.push(e)}return mergeGeometries(G)});
    pon(g,met(v%4?'#e6c878':'#dfe3ea'),'neck',V(0,-.012,.026))}
  if(v%3!==1&&model.extra.earL)for(const s of'LR'){const e=V(...model.extra['ear'+s]).sub(J[id.head]);e.y-=.027;e.z+=.006;e.x*=.93;pon(shared('aro',()=>new THREE.SphereGeometry(.0034,10,8)),met('#dfe3ea'),'head',e)}
  if(v%3===0)pul('L',met('#2a2d36'),.0052,.0275);if(v%4===1)pul('R',met('#dfe3ea'),.0017,.029);if(v%4===2){pul('L',met('#e6c878'),.0019,.029);pul('R',met('#22252c'),.0052,.0275)}
}
// libera lo que no se comparte entre corredores
export function undress(p){p.root.removeFromParent();for(const m of p.meshes)if(m.material.userData.solo){m.material.userData.bib?.value.dispose();m.material.dispose()}}
const V=(...a)=>new THREE.Vector3(...a),DOWN=V(0,-1,0),X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);
const q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),v1=V();
export class Person{
  constructor(model,mats,o){
    this.root=new THREE.Group();this.root.rotation.order='YXZ';this.root.rotation.y=Math.PI/2;
    this.J=model.bones.map(b=>V(...b[2]));this.par=model.bones.map(b=>b[1]);this.id={};this.low=model.low;
    this.bones=model.bones.map((b,i)=>{this.id[b[0]]=i;const x=new THREE.Bone();x.name=b[0];return x});
    this.bones.forEach((b,i)=>{const p=this.par[i];b.position.copy(this.J[i]);if(p>=0){b.position.sub(this.J[p]);this.bones[p].add(b)}});
    this.off=this.bones.map(b=>b.position.clone());
    this.root.add(this.bones[0]);this.root.updateMatrixWorld(true);
    const inv=this.J.map(p=>new THREE.Matrix4().makeTranslation(-p.x,-p.y,-p.z)),sk=new THREE.Skeleton(this.bones,inv);
    this.meshes=[];
    for(const[k,g]of Object.entries(model.geo)){
      if(!mats[k])continue;
      const m=new THREE.SkinnedMesh(k==='scalp'?capas(g):g,mats[k]);m.bind(sk,new THREE.Matrix4());m.frustumCulled=false;m.castShadow=!['eyes','brows','lashes','teeth','scalp'].includes(k);m.receiveShadow=true;this.root.add(m);this.meshes.push(m);if(['lashes'].includes(k))(this.fine??=[]).push(m);
    }
    const J=n=>this.J[this.id[n]],E=model.extra;this.W=this.bones.map(()=>new THREE.Quaternion());this.P=this.bones.map(()=>V());
    this.al={};
    const align=(n,a,b,to)=>this.al[n]=new THREE.Quaternion().setFromUnitVectors(V().subVectors(b,a).normalize(),to);
    for(const s of'LR'){
      const k=s==='L'?1:-1;
      align('thigh'+s,J('thigh'+s),J('shin'+s),DOWN);align('shin'+s,J('shin'+s),J('foot'+s),DOWN);
      align('arm'+s,J('arm'+s),J('fore'+s),DOWN);align('fore'+s,J('fore'+s),J('hand'+s),DOWN);align('hand'+s,J('hand'+s),V(...E['fingers'+s]),DOWN);
    }
    const g=y=>-(y-this.low);
    this.contact=[];
    for(const s of'LR'){const f=J('foot'+s),t=J('toe'+s);
      this.contact.push(['foot'+s,V(0,g(f.y),-.055)],['toe'+s,V(0,g(t.y),.0)],['toe'+s,V(0,g(t.y)+.012,E['toeTip'+s][2]-t.z)],['shin'+s,V(0,0,.065)],['fore'+s,V(0,0,-.045)],['hand'+s,V(...E['fingers'+s]).sub(J('hand'+s))])}
    this.contact.push(['chest',V(0,.08,.15)],['hips',V(0,0,.13)],['spine',V(0,.0,.14)],['head',V(0,.06,.13)],['hips',V(0,-.06,-.14)]);
  }
  // p: ángulos en grados, absolutos respecto al mundo salvo rodilla, codo y tobillo
  pose(p,lift=0,hipY=null){
    const W=this.W,id=this.id,rx=(q,a)=>q.setFromAxisAngle(X,a*R);
    const set=(n,f)=>{f(W[id[n]])};
    const body=(q,pitch,yaw,roll)=>{q.setFromAxisAngle(Y,yaw*R).multiply(rx(q1,pitch)).multiply(q2.setFromAxisAngle(Z,roll*R))};
    set('hips',q=>body(q,p.hp,p.hy,p.hr));set('spine',q=>body(q,(p.hp+p.cp)/2,(p.hy+p.cy)/2,p.hr*.3));set('chest',q=>body(q,p.cp,p.cy,-p.hr*.5));
    set('neck',q=>body(q,(p.cp+p.np*1.4)/2.4,p.cy*.3,0));set('head',q=>body(q,p.np,p.gy||0,p.gr||0));
    for(const s of'LR'){
      const k=s==='L'?1:-1,t=p['t'+s],kn=p['k'+s],a=p['a'+s],e=p['e'+s];
      set('thigh'+s,q=>q.setFromAxisAngle(Y,p.hy*.5*R).multiply(q2.setFromAxisAngle(Z,k*p.sp*R)).multiply(rx(q1,-t)).multiply(this.al['thigh'+s]));
      set('shin'+s,q=>q.setFromAxisAngle(Y,p.hy*.3*R).multiply(rx(q1,-(t-kn))).multiply(this.al['shin'+s]));
      set('foot'+s,q=>rx(q,-(t-kn)+p['f'+s]));
      set('toe'+s,q=>rx(q,-(t-kn)+p['f'+s]-p['o'+s]));
      set('clav'+s,q=>q.copy(W[id.chest]).multiply(q2.setFromAxisAngle(Y,-k*a*.12*R)));
      const tw=q1.setFromAxisAngle(Y,p.cy*.8*R).clone();
      set('arm'+s,q=>q.copy(tw).multiply(q2.setFromAxisAngle(Z,k*p.ab*R)).multiply(rx(q1,-a)).multiply(this.al['arm'+s]));
      set('fore'+s,q=>q.copy(tw).multiply(q2.setFromAxisAngle(Z,k*p.ab*.5*R)).multiply(q2.setFromAxisAngle(Y,-k*p.ei*R)).multiply(rx(q1,-(a+e))).multiply(this.al['fore'+s]));
      set('hand'+s,q=>q.copy(tw).multiply(q2.setFromAxisAngle(Y,-k*p.ei*R)).multiply(rx(q1,-(a+e+p.hb))).multiply(this.al['hand'+s]));
    }
    const P=this.P;let mn=1e9;P[0].set(0,0,0);
    for(let i=1;i<P.length;i++)P[i].copy(this.off[i]).applyQuaternion(W[this.par[i]]).add(P[this.par[i]]);
    for(const[n,o]of this.contact){const y=P[id[n]].y+v1.copy(o).applyQuaternion(W[id[n]]).y;if(y<mn)mn=y}
    this.hipY=hipY??(-mn+lift);
    this.bones[0].position.set(0,this.hipY,0);
    this.bones.forEach((b,i)=>{const p=this.par[i];if(p<0)b.quaternion.copy(W[i]);else b.quaternion.copy(W[p]).invert().multiply(W[i])});
  }
}
// ---------- Ciclo de carrera (0 = contacto, .24 = despegue) ----------
// Curvas sacadas de velocistas de élite: apoyo bajo la cadera, talón al glúteo, muslo casi horizontal
const K={
  t:[[0,27],[.12,3],[.24,-25],[.32,-25],[.42,-3],[.54,42],[.64,72],[.73,81],[.83,69],[.92,46]],
  k:[[0,16],[.08,27],[.17,17],[.24,8],[.32,46],[.42,104],[.51,130],[.6,122],[.7,94],[.8,54],[.9,20]],
  f:[[0,9],[.1,-14],[.24,40],[.34,32],[.5,8],[.7,-10],[.88,0]],
  o:[[0,6],[.1,0],[.17,16],[.24,36],[.33,4],[.6,0],[.85,10]]};
const cyc=(t,x)=>{ // Catmull-Rom periódico
  x-=Math.floor(x);const n=t.length;let i=n-1;for(let j=0;j<n;j++)if(t[j][0]<=x)i=j;
  const at=j=>{const m=((j%n)+n)%n;return[t[m][0]+Math.floor(j/n),t[m][1]]},[a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)],u=(x-b[0])/(c[0]-b[0]);
  const h=c[0]-b[0],m1=(c[1]-a[1])/(c[0]-a[0])*h,m2=(d[1]-b[1])/(d[0]-b[0])*h,u2=u*u,u3=u2*u;
  return(2*u3-3*u2+1)*b[1]+(u3-2*u2+u)*m1+(-2*u3+3*u2)*c[1]+(u3-u2)*m2;
};
export const strideLen=v=>1.45+.275*v;
// st: estilo propio de cada corredor (braceo, inclinación, codos)
export function runPose(ph,v,x,out={},st={}){
  const k=Math.min(1,v/7.5),am=.42+.58*k,c=Math.min(.36,Math.max(.15,.78*am/strideLen(v))),warp=p=>{p-=Math.floor(p);return p<c?p/c*.24:.24+(p-c)/(1-c)*.76};
  const mv=Math.min(1,v/1.2),acc=Math.exp(-Math.max(0,x)/13)*mv,lean=(5+3*k+(st.lean||0))*mv+46*acc,TAU=Math.PI*2;
  for(const[s,o]of[['L',0],['R',.5]]){
    const p=warp(ph+o),idle=Math.min(1,v/1.5),push=.5+.5*Math.cos((p-.2)*TAU);
    // en la salida empuja más atrás y recoge el talón más bajo
    out['t'+s]=(cyc(K.t,p)*am-acc*20*push)*idle;
    out['k'+s]=cyc(K.k,p)*(.5+.5*k)*(1-acc*.22*(1-push))*idle+4*(1-idle);
    out['f'+s]=cyc(K.f,p)*am*idle;out['o'+s]=cyc(K.o,p)*idle;
    // brazo opuesto a su pierna: codo atrás y alto cuando la rodilla de ese lado sube
    const w=Math.cos((ph+o-.68)*TAU),A=(20+38*k)*(st.arm||1)*(1+acc*.3);
    out['a'+s]=(-w*A*(w<0?.84:1)-10*k)*idle+3-lean*.55;
    out['e'+s]=14+(74+16*acc)*Math.min(1,k*1.7)-w*(14+8*acc)*k+(w>0?-w*22*acc:0);
  }
  const w=Math.cos((ph-.68)*TAU);
  Object.assign(out,{hp:lean*.8+3,cp:lean+1,np:lean*(.35+.4*acc)+1,hy:-w*11*k,cy:w*17*k*(st.arm||1),hr:Math.cos((ph-c/2)*TAU)*6*k,sp:1.2-2.6*k,ab:12+(st.ab??12)*1.25*k,ei:8+(st.ei??9)*k,hb:-4+(st.hb||0)*k,gy:((st.gy||0)-w*2.5)*k,gr:((st.gr||0)+w*1.5)*k});
  let u=((ph%.5)+.5)%.5;out.lift=u>c?Math.sin((u-c)/(.5-c)*Math.PI)*.07*k:0; // fase de vuelo
  return out;
}
const P0={hp:0,cp:0,np:0,hy:0,cy:0,hr:0,sp:2,ab:10,ei:10,hb:5,tL:0,kL:3,fL:0,oL:0,tR:0,kR:3,fR:0,oR:0,aL:0,eL:10,aR:0,eR:10,lift:0};
const mk=o=>({...P0,...o});
export const POSES={
  stand:mk({}),
  espera:mk({hp:16,cp:24,np:-6,cy:-16,ab:14,tL:34,kL:36,tR:-6,kR:26,oR:14,aL:14,eL:62,aR:-24,eR:52}),   // relevos: listo para salir
  recibe:mk({hp:22,cp:32,np:-10,cy:-22,ab:16,tL:44,kL:46,tR:-12,kR:22,oR:24,aL:26,eL:70,aR:-74,eR:6}), // mano atrás para el bastón
  marks:mk({hp:80,cp:88,np:78,ab:20,ei:0,hb:-60,tL:78,kL:112,fL:-12,oL:38,tR:14,kR:102,fR:6,oR:50,aL:6,eL:0,aR:6,eR:0}),
  set:mk({hp:107,cp:103,np:104,ab:20,ei:0,hb:-60,tL:48,kL:84,fL:-4,oL:26,tR:16,kR:56,fR:10,oR:34,aL:-2,eL:0,aR:-2,eR:0}),
  trip:mk({hp:52,cp:58,np:20,ab:34,ei:0,hb:-30,tL:-38,kL:62,fL:40,oL:10,tR:22,kR:88,fR:30,oR:10,aL:104,eL:18,aR:84,eR:26}),
  lie:mk({hp:91,cp:84,np:62,ab:24,ei:18,hb:-14,tL:-86,kL:8,fL:46,oL:4,tR:-84,kR:46,fR:40,oR:4,aL:128,eL:-30,aR:112,eR:-16}),
  push:mk({hp:78,cp:62,np:30,ab:20,ei:0,hb:-70,tL:-34,kL:52,fL:14,oL:46,tR:-20,kR:74,fR:14,oR:46,aL:14,eL:0,aR:14,eR:0}),
  knee:mk({hp:46,cp:52,np:18,ab:16,ei:8,hb:-20,tL:84,kL:104,fL:-8,oL:6,tR:-6,kR:88,fR:8,oR:48,aL:26,eL:22,aR:-24,eR:50}),
  aim:mk({aR:176,eR:4,ab:6,hb:0,np:-4}),
  sit:mk({hp:-4,cp:4,tL:86,kL:82,tR:84,kR:88,aL:34,eL:42,aR:34,eR:42,ab:8}),
  cheer:mk({aL:168,eL:10,aR:160,eR:20,ab:16,np:-8,hp:-3,cp:-5}),
  clap:mk({aL:44,eL:58,aR:44,eR:58,ab:2,ei:34}),
  win:mk({aL:158,eL:8,aR:158,eR:8,ab:-26,ei:0,np:-14,cp:-6,hp:-2})
};
export function mix(a,b,t,out={}){t=Math.max(0,Math.min(1,t));t=t*t*(3-2*t);for(const k in P0)out[k]=a[k]+(b[k]-a[k])*t;return out}
