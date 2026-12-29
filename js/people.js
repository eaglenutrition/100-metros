// Corredores: carga de modelos, materiales y animación por ángulos biomecánicos
import * as THREE from 'three';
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
    g.setIndex(new THREE.BufferAttribute(arr(m.idx),1));
    g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),2.5);h.geo[k]=g;
  }
  return h;
}
// ---------- Uniforme: se recorta y pinta en el espacio de reposo ----------
function bibTex(num,name){
  const c=document.createElement('canvas');c.width=512;c.height=384;const g=c.getContext('2d');
  g.fillStyle='#f6f5f0';g.fillRect(0,0,512,384);g.fillStyle='#14204f';g.fillRect(0,0,512,74);
  g.fillStyle='#fff';g.font='600 50px "Barlow Condensed",Arial';g.textAlign='center';g.fillText('ATLETISMO',256,55);
  g.fillStyle='#111';g.font='700 190px "Barlow Condensed",Arial';g.fillText(num,256,250);g.font='600 74px "Barlow Condensed",Arial';g.fillText(name.toUpperCase(),256,345,470);
  g.fillStyle='#999';for(const[x,y]of[[18,94],[494,94],[18,366],[494,366]]){g.beginPath();g.arc(x,y,6,0,7);g.fill()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
// cambia el nombre del dorsal sin tocar el uniforme
export function setBib(person,num,name){
  for(const m of person.meshes){const b=m.material.userData?.bib;if(b&&num!=null&&b.name!==num+name){b.value.dispose();b.value=bibTex(num,name);b.name=num+name}}
}
// cambia los colores del uniforme (cada equipo de relevos lleva el suyo)
export function setKit(person,kit){
  for(const m of person.meshes){const k=m.material.userData?.kit;if(k)['top','short','trim'].forEach(n=>k[n].value.set(kit[n]))}
}
function suitMat(s,kit,num,name){
  const m=new THREE.MeshStandardMaterial({color:'#fff',roughness:.6,side:THREE.DoubleSide});
  const col=c=>({value:new THREE.Color(c)});
  const ck=m.userData.kit={top:col(kit.top),short:col(kit.short),trim:col(kit.trim)};
  const bib=m.userData.bib={value:num==null?new THREE.Texture():bibTex(num,name)};
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{uS:{value:new THREE.Vector4(...s.sh,...s.d)},uH:{value:new THREE.Vector4(s.hem,s.waist,s.neck[0],s.nr)},uA:{value:new THREE.Vector2(s.arm,s.pit)},uK:{value:new THREE.Vector3(s.k??1,s.px??9,num==null?0:1)}, // escala, ancho del torso (mangas) y si lleva dorsal
      uT:ck.top,uB:ck.short,uC:ck.trim,uBib:bib,uCh:{value:s.chest[1]}});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vR;varying float vF;').replace('#include <begin_vertex>','#include <begin_vertex>\nvR=position;vF=normal.z;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vR;varying float vF;uniform vec4 uS,uH;uniform vec2 uA;uniform vec3 uK;uniform float uCh;uniform vec3 uT,uB,uC;uniform sampler2D uBib;')
    .replace('#include <color_fragment>',`#include <color_fragment>
      float ax=abs(vR.x);
      float eA=max(uA.x-((ax-uS.x)*uS.z+(vR.y-uS.y)*uS.w),min(uA.y-vR.y,uK.y-ax)), eN=length(vec2(ax*1.05,vR.y-uH.z))-uH.w, eH=vR.y-uH.x;
      float e=min(eH,min(eA,eN)); if(e<0.) discard;
      vec3 k=vR.y<uH.y?uB:uT;
      if(vR.y>uH.y&&vR.y<uH.y+.012) k=uC;
      if(min(eA,eN)<.011&&vR.y>uH.y) k=uC;
      float side=1.-smoothstep(.018,.022,abs(vR.z-.012));
      if(ax>.1&&vR.y<uS.y-.1) k=mix(k,uC,side);
      if(eH<.012) k*=.7;
      k*=.94+.06*sin(vR.y*2600.)*sin(vR.x*2600.);
      vec2 b=vec2((vF>0.?vR.x:-vR.x)/(.24*uK.x)+.5,(vR.y-(uCh+.045*uK.x))/(.18*uK.x)+.5);
      if(uK.z>.5&&ax<.12*uK.x&&b.y>0.&&b.y<1.&&abs(vF)>.25) k=texture2D(uBib,b).rgb*.93;
      diffuseColor.rgb=k;`);
  };
  return m;
}
const cache={};
const shared=(k,f)=>cache[k]??=f();
export function dress(model,o){
  const skin=shared('s'+o.skin+o.tint,()=>{const t=shared('t'+o.skin,()=>tex(`img/piel_${o.skin}.jpg`));
    return new THREE.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:1.2,color:o.tint||'#fff',roughness:.5})});
  const alpha=(f,c)=>new THREE.MeshStandardMaterial({map:shared('t'+f,()=>tex(f)),color:c,roughness:.6,alphaTest:.35,side:THREE.DoubleSide,alphaToCoverage:true});
  const M={body:skin,eyes:shared('eyes',()=>new THREE.MeshStandardMaterial({map:tex('img/ojos.png'),roughness:.08})),
    brows:shared('brows',()=>alpha('img/cejas.png','#221510')),lashes:shared('lashes',()=>alpha('img/pestanas.png','#111')),
    hair:o.hairTex&&alpha(o.hairTex,o.hair||'#fff'),
    shoes:new THREE.MeshStandardMaterial({map:shared('t'+(o.shoeTex||'z'),()=>tex(o.shoeTex||'img/zapatillas.jpg')),color:o.shoe||'#fff',roughness:.45}),
    outfit:o.outfit&&new THREE.MeshStandardMaterial({map:shared('t'+o.outfit,()=>tex(o.outfit)),color:o.outfitTint||'#fff',roughness:.85,side:THREE.DoubleSide}),
    suit:o.kit&&suitMat(model.suit,o.kit,o.num,o.name)};
  // pelo teñido: la textura solo da las sombras y el color elegido se ve tal cual
  if(M.hair&&o.hairLum){const l=o.hairLum.toFixed(4);M.hair.customProgramCacheKey=()=>'pelo'+l;M.hair.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`vec4 h=texture2D(map,vMapUv);diffuseColor.rgb*=.55+.45*min(dot(h.rgb,vec3(.33))/${l},2.);diffuseColor.a*=h.a;`)}}
  M.shoes.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`vec3 tint=diffuseColor.rgb;diffuseColor.rgb=vec3(1.);
#include <map_fragment>
  if(vMapUv.x>.76&&vMapUv.y<.16)diffuseColor.rgb=vec3(.85);else diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*tint*1.5,smoothstep(.12,.4,diffuseColor.g));`)};
  for(const k of['hair','shoes','suit'])if(M[k])M[k].userData.solo=true;
  return new Person(model,M,o);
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
      const m=new THREE.SkinnedMesh(g,mats[k]);m.bind(sk,new THREE.Matrix4());m.frustumCulled=false;m.castShadow=!['eyes','brows','lashes'].includes(k);m.receiveShadow=true;this.root.add(m);this.meshes.push(m);if(!m.castShadow)(this.fine??=[]).push(m);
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
    set('neck',q=>body(q,(p.cp+p.np*1.4)/2.4,p.cy*.3,0));set('head',q=>body(q,p.np,0,0));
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
  const mv=Math.min(1,v/1.2),acc=Math.exp(-Math.max(0,x)/11)*mv,lean=(5+3*k+(st.lean||0))*mv+40*acc,TAU=Math.PI*2;
  for(const[s,o]of[['L',0],['R',.5]]){
    const p=warp(ph+o),idle=Math.min(1,v/1.5),push=.5+.5*Math.cos((p-.2)*TAU);
    // en la salida empuja más atrás y recoge el talón más bajo
    out['t'+s]=(cyc(K.t,p)*am-acc*20*push)*idle;
    out['k'+s]=cyc(K.k,p)*(.5+.5*k)*(1-acc*.22*(1-push))*idle+4*(1-idle);
    out['f'+s]=cyc(K.f,p)*am*idle;out['o'+s]=cyc(K.o,p)*idle;
    // brazo opuesto a su pierna: codo atrás y alto cuando la rodilla de ese lado sube
    const w=Math.cos((ph+o-.68)*TAU),A=(20+38*k)*(st.arm||1)*(1+acc*.3);
    out['a'+s]=(-w*A-10*k)*idle+3-lean*.55;
    out['e'+s]=14+(74+16*acc)*Math.min(1,k*1.7)-w*(14+8*acc)*k+(w>0?-w*22*acc:0);
  }
  const w=Math.cos((ph-.68)*TAU);
  Object.assign(out,{hp:lean*.8+3,cp:lean+1,np:lean*(.35+.4*acc)+1,hy:-w*10*k,cy:w*15*k*(st.arm||1),hr:Math.cos((ph-c/2)*TAU)*4.5*k,sp:1.2,ab:10+(st.ab??12)*k,ei:10+16*k,hb:-4});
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
