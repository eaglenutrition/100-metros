// Estadio: pista, césped, gradas con público, techo, carteles y meta
import * as THREE from 'three';
import {mergeGeometries} from '../lib/utils/BufferGeometryUtils.js';
export const LANE=1.22,W8=8*LANE,SUN=new THREE.Vector3(.28,.86,.42).normalize();
const RAD=36.5,H=Math.PI*RAD;
// Óvalo con la meta en x=100. "a" es donde empieza la recta: en 200 m la largada queda en la curva
export function makeTrack(dist,a,B=122){ // a, B: dónde empieza y termina la recta de meta
  const L=B-a,TOTAL=2*(L+H);
  const path=(s,o)=>{ // s: avance por el borde interior, o: distancia desde ese borde
    s=((s%TOTAL)+TOTAL)%TOTAL;const r=RAD+o;
    if(s<L)return[a+s,o,0,1];s-=L;
    if(s<H){const t=s/RAD;return[B+r*Math.sin(t),-RAD+r*Math.cos(t),Math.sin(t),Math.cos(t)]}s-=H;
    if(s<L)return[B-s,-2*RAD-o,0,-1];s-=L;const t=s/RAD;return[a-r*Math.sin(t),-RAD-r*Math.cos(t),-Math.sin(t),-Math.cos(t)];
  };
  // d: metros recorridos por el carril de centro "ref"; o: posición lateral. Devuelve x, z y rumbo
  const at=(d,o,ref=o,out={})=>{
    const x=100-dist+d,R=RAD+ref,r=RAD+o,W=Math.PI*R;let t=0,c=x,b=0;
    if(x>B){t=(x-B)/R;c=B;b=x-B}
    else if(x<a){const u=a-x;             // hacia atrás: curva, recta opuesta y primera curva
      if(u<=W){t=-u/R;c=a;b=Math.min(u,W-u)}
      else if(u<=W+L){t=-Math.PI;c=a+u-W}
      else{const w=u-W-L;t=-Math.PI-w/R;c=B;b=w}}
    out.x=c+r*Math.sin(t);out.z=-RAD+r*Math.cos(t);out.t=t;out.yaw=Math.PI/2+t;out.bend=Math.min(1,Math.max(0,b)/6);return out;
  };
  const seg=[];const add=(x0,len,n)=>{for(let i=0;i<n;i++)seg.push(x0+len*i/n)};add(0,L,14);add(L,H,64);add(L+H,L,14);add(2*L+H,H,64);seg.push(TOTAL-1e-6);
  return{dist,a,B,L,TOTAL,path,at,seg};
}
// Varias vueltas (relevos de 400): la primera va por el carril de cada uno, con salida escalonada. Después todos miden
// por la cuerda (30 cm), donde la vuelta son 400 m justos, y cada entrega queda en la línea de meta
export const CUERDA=.296;
export function vueltas(base,dist){const n=dist/400;return{...base,dist,at:(d,o,ref=o,out={})=>{const l=Math.max(0,Math.min(n-1,Math.floor(d/400)));return base.at(d-l*400,o,l?CUERDA:ref,out)}}}
const memo={},once=(k,f)=>memo[k]??=f();
// banda extruida entre (o1,y1) y (o2,y2)
let TK;
function strip(o1,y1,o2,y2,su=1){
  const segs=TK.seg,path=TK.path;
  const p=[],u=[],ix=[],len=Math.hypot(o2-o1,y2-y1);
  segs.forEach((s,i)=>{const a=path(s,o1),b=path(s,o2);p.push(a[0],y1,a[1],b[0],y2,b[1]);u.push(s*su,0,s*su,len*su);if(i)ix.push(2*i-2,2*i,2*i-1,2*i,2*i+1,2*i-1)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();
  return g;
}
export const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=16;return t};
export const noiseTex=(n,base,amp,dots)=>{const t=canvas(n,n,(g)=>{const d=g.createImageData(n,n);for(let i=0;i<n*n;i++){let v=(Math.random()-.5)*amp;if(Math.random()<dots)v-=amp*.9;else if(Math.random()<dots)v+=amp*.7;for(let k=0;k<3;k++)d.data[i*4+k]=base[k]+v*(base[k]/128+.35);d.data[i*4+3]=255}g.putImageData(d,0,0)});t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
// variación grande para que no se note la repetición
export const macro=(m,amt,stripes,lane)=>{m.customProgramCacheKey=()=>'macro'+amt+stripes+lane;m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vWp;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`)
  .replace('#include <map_fragment>',`#include <map_fragment>
  float mv=vn(vWp.xz*.35)*.5+vn(vWp.xz*1.3)*.3+vn(vWp.xz*5.)*.2;diffuseColor.rgb*=1.+(mv-.5)*${amt.toFixed(2)};
  ${stripes?'diffuseColor.rgb*=mix(.86,1.12,smoothstep(-.03,.03,sin(vWp.x*.5236)));':lane?'diffuseColor.rgb*=1.-.1*exp(-pow((fract((9.86-vMapUv.y/1.1)/1.22)-.5)*5.,2.));':''}`)};return m};
const words=['ATLETISMO','VELOCIDAD','ESTADIO','SPRINT','META','PISTA RÁPIDA'];
// cielo de día, para el colegio y su pista
export function cieloDia(){
  const o=new THREE.Mesh(new THREE.SphereGeometry(900,48,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<6;i++){r+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return r;}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(vec3(.62,.78,.95),vec3(.1,.28,.72),pow(smoothstep(0.,.75,y),.7));
      float k=smoothstep(.5,.78,fb(v.xz/(y+.22)*1.1));c=mix(c,vec3(1.05),k*.85*smoothstep(.02,.2,y));gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));o.frustumCulled=false;return o;
}
// árboles: copas de varias esferas irregulares con sombra pintada por altura
export function arboles(L){
  const T=[],H=[];
  for(const[x,z,k]of L){
    const t=new THREE.CylinderGeometry(.13*k,.24*k,2.6*k,9);t.translate(x,1.3*k,z);T.push(t);
    for(let i=0;i<9;i++){const a=i*2.4,r=i?(.55+.75*((i*37)%10)/10)*k:0,g=new THREE.IcosahedronGeometry((1.35-.07*i)*k,3),p=g.attributes.position,c=new Float32Array(p.count*3),q=.8+.35*((i*53+x*7|0)%10+10)%10/10;
      const cy=(3.2+((i*29)%10)/10*1.9)*k,cx=x+Math.cos(a)*r,cz=z+Math.sin(a)*r;
      for(let j=0;j<p.count;j++){const X=p.getX(j),Y=p.getY(j),Z=p.getZ(j),s=1+.13*Math.sin(X*5/k+i)*Math.sin(Y*6/k+x)*Math.sin(Z*5/k)+.07*Math.sin(X*17/k)*Math.sin(Y*19/k+i)*Math.sin(Z*15/k);
        p.setXYZ(j,X*s+cx,Y*s*.85+cy,Z*s+cz);const l=(.5+.5*Math.max(-.6,Y/(1.35*k)))*q*(.85+.3*Math.abs(Math.sin(X*23+Y*31+Z*27)));c.set([.16*l,.36*l,.07*l],j*3)}
      g.deleteAttribute('uv');g.deleteAttribute('normal');g.computeVertexNormals();g.setAttribute('color',new THREE.BufferAttribute(c,3));H.push(g)}
  }
  const g=new THREE.Group(),a=new THREE.Mesh(mergeGeometries(T),new THREE.MeshStandardMaterial({color:'#5b4231',roughness:.95})),hm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,side:THREE.DoubleSide});
  // hojas: el ruido recorta el borde y da claros y oscuros
  hm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vH;').replace('#include <begin_vertex>','#include <begin_vertex>\nvH=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vH;float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float hn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
    .replace('#include <color_fragment>',`#include <color_fragment>
      float hq=hn(vH*7.)*.55+hn(vH*15.)*.45,cara=abs(dot(normalize(vNormal),normalize(vViewPosition)));if(hq<.3+.3*(1.-smoothstep(.0,.55,cara)))discard;diffuseColor.rgb*=.35+1.5*hq;`)};
  const b=new THREE.Mesh(mergeGeometries(H),hm);
  a.castShadow=b.castShadow=true;b.receiveShadow=true;g.add(a,b);return g;
}
// cole: pista escolar de día, con una grada baja y sin techo ni focos
// chute: las carreras cortas parten en una recta aparte que se une a la curva, como en un estadio de verdad
export function buildStadium(track,cole=false,recta=null){
  TK=track;const{TOTAL,L,path,dist,a:A0,B}=track,pos=(recta||track).at,scene=new THREE.Group(),ini=new THREE.Group();scene.add(ini); // ini: todo lo que se corre con la largada
  const add=(g,m,rec=true)=>{const o=new THREE.Mesh(g,m);o.receiveShadow=rec;o.matrixAutoUpdate=false;scene.add(o);return o},std=o=>new THREE.MeshStandardMaterial(o);
  // césped
  const gt=once('gt',()=>noiseTex(512,cole?[60,94,40]:[84,104,50],cole?46:26,.06));const gm=macro(std({map:gt,roughness:.95}),.45,true);
  const gg=new THREE.PlaneGeometry(420,260);gg.rotateX(-Math.PI/2);gg.translate(36,-.02,-36);const uv=gg.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*210,uv.getY(i)*130);add(gg,gm);
  // pista
  const tt=once(cole?'ttc':'tt',()=>noiseTex(512,cole?[186,92,70]:[126,123,183],cole?44:20,.1));const tm=macro(std({map:tt,bumpMap:tt,bumpScale:cole?.7:.35,roughness:cole?.86:.7}),cole?.3:.1,false,true);
  add(strip(W8+.1,.0,-.18,.0,1.1),tm);
  // recta de largada: superficie propia, con las líneas cortadas donde la cruza la curva
  const pl=(x0,x1,o1,o2,y)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([x0,y,o1,x0,y,o2,x1,y,o1,x1,y,o2],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([x0*1.1,(W8+.1-o1)*1.1,x0*1.1,(W8+.1-o2)*1.1,x1*1.1,(W8+.1-o1)*1.1,x1*1.1,(W8+.1-o2)*1.1],2));g.setIndex([0,1,2,1,3,2]);g.computeVertexNormals();return g};
  if(recta){const t2=macro(std({map:tt,bumpMap:tt,bumpScale:.35,roughness:.7,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),.1,false,true);add(pl(-5.4,A0,-.18,W8+.1,.002),t2)}
  const at=once(cole?'atc':'at',()=>noiseTex(256,cole?[150,146,138]:[92,84,124],cole?26:15,.08));add(strip(16,-.004,W8+.1,-.004,.8),macro(std({map:at,roughness:.85}),.25,false));
  const wt=once('wt',()=>noiseTex(256,cole?[228,224,216]:[246,246,250],14,.06)),wl=macro(std({map:wt,roughness:.75,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),.22,false),ln=[],ls=[];
  for(let i=0;i<=8;i++)ln.push(strip(i*LANE+(cole?.034:.026),.004,i*LANE-(cole?.034:.026),.004));
  if(recta)for(let i=0;i<=8;i++){const o=i*LANE;ln.push(pl(-5.2,.6,o-.026,o+.026,.006));for(let x=1.4;x<A0-1;x+=2.6)ln.push(pl(x,x+(i===8?2.6:1.7),o-.026,o+.026,.006))}
  // línea en diagonal pasada la meta: por ahí se cierran las carreras largas
  if(!cole){const l=[];for(let j=0;j<40;j++){const u=j/40,v=(j+1)/40,f=k=>[100+k*21,W8*Math.pow(k,1.35)],[x0,z0]=f(u),[x1,z1]=f(v),n=Math.hypot(x1-x0,z1-z0),nx=-(z1-z0)/n*.022,nz=(x1-x0)/n*.022,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([x0-nx,.005,z0-nz,x0+nx,.005,z0+nz,x1-nx,.005,z1-nz,x1+nx,.005,z1+nz],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,0,1,1,0,1,1],2));g.setIndex([0,1,2,1,3,2]);g.computeVertexNormals();l.push(g)}ln.push(mergeGeometries(l));for(let i=0;i<8;i++)ln.push(pl(98.25,98.29,i*LANE+.16,(i+1)*LANE-.16,.005))}
  // líneas transversales, orientadas según la curva
  const mark=(d,ref,o1,o2,w,l=ln)=>{const g=new THREE.PlaneGeometry(w,o2-o1);g.rotateX(-Math.PI/2);const p=pos(d,(o1+o2)/2,ref);g.rotateY(p.t);g.translate(p.x,.005,p.z);l.push(g)};
  for(let i=0;i<8;i++){const c=(i+.5)*LANE;mark(-.025,c,i*LANE,(i+1)*LANE,.05,ls);mark(dist+.025,c,i*LANE,(i+1)*LANE,.05);if(cole||dist===400)for(let d=10;d<dist;d+=10)if(cole||d%100===0)mark(d,c,i*LANE,i*LANE+(dist===400&&d%100===0?LANE:.24),.05)}   // en 400, línea completa en cada entrega
  // marcas finas de colores de otras pruebas, como en una pista de verdad
  if(!cole)for(const[c,ds]of[['#c9b46a',[13.7,31.2,58.6,76.1]],['#5f86d8',[17.9,54.8,83.6]],['#7fae9a',[43.1,64.2]]]){const l=[];for(const d of ds)if(d<dist)for(let i=0;i<8;i++){const c0=(i+.5)*LANE;mark(d+(i*37%5)*.12,c0,i*LANE-.36,i*LANE+.36,.02,l)}if(l.length)add(mergeGeometries(l),std({color:c,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}))}
  const mrg=l=>mergeGeometries(l.map(g=>{g.deleteAttribute('normal');g=g.index?g.toNonIndexed():g;g.computeVertexNormals();return g}));
  add(mrg(ln),wl);ini.add(add(mrg(ls),wl));
  // bordillo
  add(strip(-.05,.05,-.12,.05),wl);add(strip(-.05,0,-.05,.05),wl);add(strip(-.12,.05,-.12,0),wl);
  // números pintados
  const decal=(txt,d,o,ref,w,h,par,lado)=>{const p=pos(d,o,ref),t=once('d'+txt+w,()=>canvas(256,256*h/w|0,(g,a,b)=>{g.fillStyle='#efece4';g.font=`600 ${b*1.15}px "Barlow Condensed","Arial Narrow",Arial`;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,a/2,b*.54)}));
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),std({map:t,transparent:true,roughness:.7,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,depthWrite:false}));
    m.matrixAutoUpdate=false;m.matrix.makeBasis(...(lado?[new THREE.Vector3(1,0,0),new THREE.Vector3(0,0,-1)]:[new THREE.Vector3(Math.sin(p.t),0,Math.cos(p.t)),new THREE.Vector3(Math.cos(p.t),0,-Math.sin(p.t))]),new THREE.Vector3(0,1,0)).setPosition(p.x,.008,p.z);m.receiveShadow=true;(par??scene).add(m);return m};
  for(const d of[-1.6,dist-1.1])for(let i=0;i<8;i++){const l=d>0&&!cole;decal(i+1,l?dist-.95:d,(i+.5)*LANE,(i+.5)*LANE,l?1.05:.62,l?.86:1,d<0?ini:null,l)}
  const paso=dist===400?50:dist/10;if(cole)for(let d=paso;d<=dist;d+=paso)decal(d,d,W8+1.4,7.5*LANE,1.9,1.15,ini).userData.d=d;
  // gradas
  const ct=once('ct',()=>noiseTex(256,[98,98,100],20,.05)),conc=std({map:ct,roughness:.92,side:THREE.DoubleSide}),seat=std({color:cole?'#2f6fb4':'#4a4470',roughness:.55,side:THREE.DoubleSide}),C=[],S=[],seats=[];
  const tier=(o0,y0,n,dep,rise)=>{for(let r=0;r<n;r++){const o=o0+r*dep,y=y0+r*rise;C.push(strip(o,y-(r?rise:0),o,y,.5),strip(o+dep,y,o,y,.5));S.push(strip(o+.62,y+.38,o+.3,y+.36),strip(o+.62,y+.38,o+.68,y+.78));
    const per=TOTAL;for(let s=0;s<per;s+=.56*RAD/(RAD+((s%(L+H))>L?o:0)))if(Math.random()<(cole?.62:.9))seats.push([s,o+.42,y,r])}};
  C.push(strip(15.6,0,15.6,1.5,.5),strip(16.2,1.5,15.6,1.5,.5));tier(16.2,1.5,cole?5:20,.82,.42);
  if(cole)C.push(strip(20.3,0,20.3,3.18,.3));else{
  C.push(strip(33.2,10.2,33.2,13.4,.4));tier(33.4,13.4,14,.84,.56);C.push(strip(45.2,21,45.2,33,.2));}
  add(mergeGeometries(C),conc,false);add(mergeGeometries(S),seat,false);
  // baranda y techo
  const steel=std({color:'#c9ced6',metalness:.8,roughness:.35,side:THREE.DoubleSide});
  add(mergeGeometries([...(cole?[strip(20.25,4.3,20.25,4.36),strip(20.25,3.75,20.25,3.79)]:[strip(33.35,14.3,33.35,14.38),strip(33.35,13.85,33.35,13.9)]),strip(15.65,2.35,15.65,2.41)]),steel,false);
  if(cole){const L=[];for(let s=4,i=0;s<TOTAL;s+=8.5,i++){const p=path(s,25+(i*7)%11);L.push([p[0],p[1],1.25+((i*13)%7)/9])}scene.add(arboles(L))}else{
  add(mergeGeometries([strip(20,29.6,47,33.4,.1),strip(47,33.7,20,29.9,.1),strip(20,29.2,20,30.1,.1)]),std({color:'#e4e7ec',roughness:.6,side:THREE.DoubleSide}),false);
  const beams=[];for(let s=0;s<TOTAL;s+=9){const a=path(s,20.5),b=path(s,46.5),g=new THREE.BoxGeometry(.28,1,Math.hypot(b[0]-a[0],b[1]-a[1]));g.rotateX(-.141);g.rotateY(Math.atan2(b[0]-a[0],b[1]-a[1]));g.translate((a[0]+b[0])/2,30.8,(a[1]+b[1])/2);beams.push(g)}
  add(mergeGeometries(beams),steel,false);
  // focos bajo el borde del techo
  const lamp=[];for(let s=3;s<TOTAL;s+=4.5){const a=path(s,20.2),g=new THREE.BoxGeometry(1.6,.5,.25);g.rotateY(Math.atan2(a[2],a[3]));g.translate(a[0],28.8,a[1]);lamp.push(g)}add(mergeGeometries(lamp),new THREE.MeshBasicMaterial({color:new THREE.Color(3.6,3.5,3.3)}),false);
  // resplandor de los focos
  const gp=[];for(let s=3;s<TOTAL;s+=9){const a=path(s,19.8);gp.push(a[0],28.8,a[1])}
  const gt2=once('glow',()=>canvas(128,128,g=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'#fff');r.addColorStop(.12,'#dfe4ff90');r.addColorStop(.4,'#aab4ff22');r.addColorStop(1,'#0000');g.fillStyle=r;g.fillRect(0,0,128,128)}));
  const gg2=new THREE.BufferGeometry();gg2.setAttribute('position',new THREE.Float32BufferAttribute(gp,3));
  const pts=new THREE.Points(gg2,new THREE.PointsMaterial({map:gt2,size:9,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));scene.add(pts);}
  // carteles LED
  const bt=once(cole?'btc':'bt',()=>canvas(4096,128,(g,w,h)=>{const c=cole?['#14213a','#23304a','#101a2e','#1d5a66','#c9cdd2','#1a2740']:['#46358c','#a79bd8','#3a2b78','#7f6fc4','#c9c0ea','#4b3a96'],fg=cole?i=>i===4?'#14213a':'#e9edf2':i=>i===4||i===1?'#3a2b78':'#f1eefb';
    let sem=7;const az=()=>(sem=(sem*16807)%2147483647)/2147483647;
    words.forEach((t,i)=>{const X=i*w/6,W=w/6;g.fillStyle=c[i];g.fillRect(X,0,W+1,h);
      if(!cole){const P=['#5b48ab','#8f80d0','#c3b8ec','#33256d','#e3dcf7'];for(let q=0;q<5;q++){const x=X+q*h/2*1+(i%2?W-h*2.5:0),s=h/2;for(let y=0;y<2;y++){const k=az();g.fillStyle=P[az()*5|0];g.fillRect(x,y*s,s,s);g.fillStyle=P[az()*5|0];g.beginPath();if(k<.3){g.arc(x+s/2,y*s+s/2,s/2,0,7)}else if(k<.55){g.moveTo(x,y*s+s);g.arc(x,y*s+s,s,-Math.PI/2,0)}else if(k<.8){g.moveTo(x,y*s);g.lineTo(x+s,y*s);g.lineTo(x,y*s+s)}else for(let r=0;r<4;r++)g.rect(x,y*s+r*s/4,s,s/8);g.fill()}}}
      g.fillStyle=fg(i);g.font=(cole?'italic 700 100px':'600 74px')+' "Barlow Condensed","Arial Narrow",Arial';g.textAlign='center';g.textBaseline='middle';if(!cole)g.letterSpacing='7px';g.fillText(t,X+W*(cole?.5:i%2?.26:.74),h*.55,cole?W:W*.5)});if(!cole){g.fillStyle='#fff';for(let i=1;i<12;i++)g.fillRect(i*w/12-1,0,2,h)}}));bt.wrapS=THREE.RepeatWrapping;
  const bg=strip(14.6,.08,14.6,1.12);const bu=bg.attributes.uv;for(let i=0;i<bu.count;i++)bu.setXY(i,-bu.getX(i)/33,i%2);
  // valla interior: se lee desde la tribuna
  const bi2=strip(-1.7,.05,-1.7,.85),b2=bi2.attributes.uv;for(let i=0;i<b2.count;i++)b2.setXY(i,b2.getX(i)/26,i%2);
  add(bi2,std({map:bt,emissiveMap:bt,emissive:'#fff',emissiveIntensity:.1,roughness:.55,side:THREE.DoubleSide}),false);
  add(bg,std({map:bt,emissiveMap:bt,emissive:'#fff',emissiveIntensity:.12,roughness:.55,side:THREE.DoubleSide}),false);add(strip(14.6,1.12,14.75,1.12),steel,false);
  // público: 6 personas x 2 colores x 3 poses, renderizadas desde modelos 3D
  const pt=once('pt',()=>new THREE.TextureLoader().load('img/publico.png'));pt.colorSpace=THREE.SRGBColorSpace;pt.anisotropy=4;
  // en sectores, para dibujar solo los que ve la cámara
  const q=new THREE.PlaneGeometry(1.5,2.26);q.translate(0,1.11,0);const NS=56,sec=Array.from({length:NS},()=>[]),crowds=[];
  for(const e of seats)sec[Math.min(NS-1,e[0]/TOTAL*NS|0)].push(e);
  const crowd=new THREE.ShaderMaterial({uniforms:{t:{value:pt},time:{value:0},hype:{value:.15},fogC:{value:new THREE.Color()},fogD:{value:0}},side:THREE.DoubleSide,
    vertexShader:`attribute vec4 ip,idd;uniform float time,hype;varying vec2 vU;varying vec3 vK;varying float vD;
    void main(){float ph=idd.y*40.,on=step(idd.z,hype),beat=sin(time*(5.+idd.y*3.)+ph);float row=on>.5?(sin(time*.7+ph)>-.3?1.:2.):(fract(idd.z*7.3)<.25?2.:0.);
      vec3 c=ip.xyz;c.y+=on*max(0.,beat)*.14*step(.5,row)*step(row,1.5);
      vec3 r=normalize(cross(vec3(0,1,0),vec3(cameraPosition.x-c.x,0.,cameraPosition.z-c.z)));
      vec3 w=c+r*position.x*ip.w+vec3(0,position.y*ip.w,0);vU=vec2((idd.x+uv.x)/12.,1.-(row+1.-uv.y)/3.);vK=vec3(idd.w,fract(idd.y*13.7),fract(idd.z*9.1));
      vec4 m=viewMatrix*vec4(w,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader:`uniform sampler2D t;uniform vec3 fogC;uniform float fogD;varying vec2 vU;varying vec3 vK;varying float vD;
    void main(){vec4 c=texture2D(t,vU,.7);if(c.a<.45)discard;c.rgb/=max(c.a,.5);
      float b=smoothstep(.0,.06,c.b-c.r);vec3 k=c.rgb;float l=dot(c.rgb,vec3(.35,.4,.25));
      vec3 a=vK.y<.16?c.brg*1.5:vK.y<.3?c.bgr*vec3(1.5,1.1,.7):vK.y<.48?vec3(l*3.6):vK.y<.6?c.bbg*vec3(1.5,1.2,.4):vK.y<.7?vec3(l*.8):vK.y<.82?c.grb*vec3(.8,1.5,.8):c.rgb;
      k=mix(k,a,b)*vK.x*(.85+.3*vK.z);k=mix(k,fogC,1.-exp(-vD*fogD));gl_FragColor=vec4(k,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  for(const S of sec){
    for(let i=S.length-1;i>0;i--){const k=Math.random()*(i+1)|0;[S[i],S[k]]=[S[k],S[i]]} // mezclados: se puede dibujar una parte
    const cg=new THREE.InstancedBufferGeometry(),n=S.length,ip=new Float32Array(n*4),id=new Float32Array(n*4),bb=new THREE.Box3(),v=new THREE.Vector3();
    cg.index=q.index;cg.setAttribute('position',q.attributes.position);cg.setAttribute('uv',q.attributes.uv);
    S.forEach(([s,o,y],i)=>{const a=path(s,o);bb.expandByPoint(v.set(a[0],y+1,a[1]));ip.set([a[0],y,a[1],Math.random()*.12+.94],i*4);const deep=Math.min(1,Math.max(0,(o-22)/26));id.set([Math.random()*12|0,Math.random(),Math.random(),(1-.5*deep)*(cole?1.15:.8)],i*4)});
    cg.setAttribute('ip',new THREE.InstancedBufferAttribute(ip,4));cg.setAttribute('idd',new THREE.InstancedBufferAttribute(id,4));cg.instanceCount=n;cg.userData.n=n;
    cg.boundingSphere=bb.getBoundingSphere(new THREE.Sphere());cg.boundingSphere.radius+=2;
    const cm=new THREE.Mesh(cg,crowd);cm.matrixAutoUpdate=false;scene.add(cm);crowds.push(cg);
  }
  // cielo
  const sky=cole?cieloDia():new THREE.Mesh(new THREE.SphereGeometry(900,48,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{s:{value:SUN}},vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;uniform vec3 s;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<6;i++){r+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return r;}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(vec3(.42,.42,.43),vec3(.16,.2,.28),smoothstep(0.,.6,y));
      float k=smoothstep(.45,.85,fb(v.xz/(y+.15)*.9));c+=vec3(.1,.095,.09)*k*(1.-y*.5);gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));sky.frustumCulled=false;scene.add(sky);
  // briznas de césped que siguen a la cámara
  const NB=26000,bl=new THREE.InstancedBufferGeometry();bl.setAttribute('position',new THREE.Float32BufferAttribute([-.006,0,0,.006,0,0,.002,1,0],3));bl.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0],3));
  const bi=new Float32Array(NB*4);for(let i=0;i<NB;i++)bi.set([Math.random()*24,-.2-Math.pow(Math.random(),1.5)*7,(cole?.035:.014)+Math.random()*(cole?.04:.016),Math.random()*6.28],i*4);bl.setAttribute('b',new THREE.InstancedBufferAttribute(bi,4));bl.instanceCount=NB;
  const blm=std({color:cole?'#56782f':'#5d7a35',roughness:.8,side:THREE.DoubleSide}),cx={value:0};blm.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);');s.uniforms.cx=cx;s.uniforms.uA={value:A0};s.uniforms.uB={value:B};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 b;uniform float cx,uA,uB;').replace('#include <begin_vertex>',`float bx=mod(b.x-cx,24.)+cx-6.;float gt=bx<uA?(bx-uA)/36.5:bx>uB?(bx-uB)/36.5:0.,gr=36.5+b.y;vec3 transformed=vec3(clamp(bx,uA,uB)+gr*sin(gt)+position.x*cos(b.w)+position.y*b.z*.5*cos(b.w*3.),position.y*b.z-.01,-36.5+gr*cos(gt)+position.x*sin(b.w)+position.y*b.z*.5*sin(b.w*3.));`)};
  const blades=new THREE.Mesh(bl,blm);blades.frustumCulled=false;blades.receiveShadow=cole;scene.add(blades);
  // tacos de salida
  const bk=[],pd=[];for(let i=0;i<8;i++){const c=(i+.5)*LANE,p=pos(0,c),put=(g,l)=>{if(cole)g.scale(.8,.8,.8);g.rotateY(p.t);g.translate(p.x,0,p.z);l.push(g)};
    const r=new THREE.BoxGeometry(.75,.03,.06);r.translate(-1.12,.02,0);put(r,bk);for(const[x,d]of[[-1.02,-.13],[-1.36,.13]]){const b=new THREE.BoxGeometry(.05,.2,.14);b.rotateZ(.6);b.translate(x,.09,d);put(b,pd)}}
  for(const[g,m]of[[bk,steel],[pd,std({color:'#8c3b2c',roughness:.8})]]){const o=add(mergeGeometries(g),m);o.castShadow=true;o.userData.caja=true;ini.add(o)}
  const blando=(w,h,r)=>{const s=new THREE.Shape(),a=w/2,b=h/2;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);return s};
  const rojo=std({color:'#b5121b',roughness:.42}),caja=(o,x,y,p,yaw)=>{o.position.set(p.x+x,y,p.z);o.rotation.y=yaw;o.castShadow=true;o.userData.caja=true;ini.add(o)};
  for(let i=0;i<8;i++){const c=(i+.5)*LANE,p=pos(-2.15,c);
    const t=once('box'+cole+i,()=>canvas(256,320,(g,w,h)=>{g.fillStyle=cole?'#d79a2a':'#171a3c';g.fillRect(0,0,w,h);if(cole){g.fillStyle='#08090b';g.fillRect(16,16,w-32,h-32)}g.fillStyle='#fff';g.shadowColor='#cfd6ff';g.shadowBlur=22;g.font='700 226px "Barlow Condensed",Arial';g.textAlign='center';g.fillText(i+1,w/2,h*.75)}));
    const marco=once('marco'+cole,()=>std({color:cole?'#d79a2a':'#e79bb8',roughness:.5}));
    const m=new THREE.Mesh(once('cajag',()=>new THREE.ExtrudeGeometry(blando(.42,.54,.06),{depth:.2,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2,steps:1}).translate(0,0,-.1)),marco);caja(m,0,.31,p,p.yaw);
    const f=new THREE.Mesh(once('cajaf',()=>new THREE.PlaneGeometry(.36,.48)),std({map:t,emissiveMap:t,emissive:'#fff',emissiveIntensity:.9,roughness:.35}));f.position.z=.115;m.add(f);
    // parlantes rojos detrás de la largada
    if(!cole){const p2=pos(-6.3-(i%3===1?.5:0),c+.1),alto=i%4===2,s=new THREE.Mesh(once('par'+alto,()=>{const g=new THREE.CylinderGeometry(.2,.29,alto?.7:.44,4,1);g.rotateY(Math.PI/4);const n=g.toNonIndexed();n.computeVertexNormals();return n}),rojo);caja(s,0,alto?.35:.22,p2,p2.yaw)}}
  // meta: poste con cámara y reloj
  const pole=[];const cyl=(x,z,h,r=.05)=>{const g=new THREE.CylinderGeometry(r,r,h,12);g.translate(x,h/2,z);return g};pole.push(cyl(100,-1.1,cole?3.6:6),cyl(100,W8+2.6,cole?3.6:2.2,.03),cyl(101.5,-2.05,1),cyl(101.5,-2.95,1));add(mergeGeometries(pole),steel).castShadow=true;
  const box=(w,h,d,x,y,z,c)=>{const g=new THREE.BoxGeometry(w,h,d);g.translate(x,y,z);const o=add(g,std({color:c,roughness:.45}));o.castShadow=true};
  if(cole){box(.42,.26,.3,100,3.7,-1.1,'#e6c400');box(.42,.26,.3,100,3.7,W8+2.6,'#e6c400');box(.3,.62,1.7,101.5,1.3,-2.5,'#111')}
  else{ // poste blanco con base roja, cámaras de llegada, mesón de los jueces y cámara de televisión
    box(.2,1.75,.12,100,.95,-.62,'#f2f2f4');box(.22,.5,.14,100,.25,-.62,'#b5121b');box(.34,.24,.3,100,6.05,-1.1,'#1b1c20');box(.12,.9,.12,100,.45,W8+2.6,'#b5121b');
    box(4.6,.95,.6,96.6,.47,-2.75,'#b5121b');box(.24,.78,1.9,101.5,1.28,-2.5,'#b5121b');box(1.1,.5,.7,103.4,.25,-2.6,'#17181b');box(.5,.34,.3,103.3,.72,-2.6,'#26272c');box(.3,.3,.8,104.1,.62,-2.5,'#17181b');
    for(const[x,z]of[[107,-6],[62,-8],[34,-9]]){box(.62,.5,.5,x,1.75,z,'#b5121b');for(let k=0;k<3;k++){const g=new THREE.CylinderGeometry(.02,.02,1.6,6);g.translate(0,-.8,0);g.rotateZ(.32);g.rotateY(k*2.1);g.translate(x,1.55,z);add(g,once('patas',()=>std({color:'#1b1c20',roughness:.5}))).castShadow=true}}
  }
  const cc=document.createElement('canvas');cc.width=512;cc.height=160;const ctx=cc.getContext('2d'),ct2=new THREE.CanvasTexture(cc);ct2.colorSpace=THREE.SRGBColorSpace;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(1.6,.5),new THREE.MeshBasicMaterial({map:ct2}));face.position.set(101.34,1.3,-2.5);face.rotation.y=-Math.PI/2;scene.add(face);
  const rel={c:document.createElement('canvas'),d:dist};rel.c.width=512;rel.c.height=307;rel.t=new THREE.CanvasTexture(rel.c);rel.t.colorSpace=THREE.SRGBColorSpace;
  // reloj rojo en el césped, mirando a la tribuna
  if(!cole)for(const x of[A0>0?31:72]){let g=new THREE.CylinderGeometry(1.5,1.75,1.5,4,1);g.rotateY(Math.PI/4);g.scale(1,1,.35);g=g.toNonIndexed();g.computeVertexNormals();const o=add(g.translate(x,.75,-4.6),rojo);o.castShadow=true;const f=new THREE.Mesh(new THREE.PlaneGeometry(1.75,1.05),new THREE.MeshBasicMaterial({map:rel.t}));f.position.set(x,.82,-4.6+.45);f.rotation.x=-.06;scene.add(f)}let lastTxt='',cv=true;
  return{group:scene,cajas(v){if(v!==cv)for(const o of ini.children)if(o.userData.caja)o.visible=v;cv=v},start(d){rel.d=d;lastTxt='';ini.position.x=dist-d;for(const o of ini.children)if(o.userData.d)o.visible=o.userData.d<=d},density(k){for(const c of crowds)c.instanceCount=Math.ceil(c.userData.n*k)},grass(k){bl.instanceCount=NB*k|0},update(t,camP,wx,hype,txt,fog){crowd.uniforms.time.value=t;crowd.uniforms.hype.value+=(hype-crowd.uniforms.hype.value)*.03;cx.value=Math.max(camP,A0-90);sky.position.x=wx;{crowd.uniforms.fogC.value.copy(fog.color);crowd.uniforms.fogD.value=fog.density}
    if(txt!==lastTxt){lastTxt=txt;ctx.fillStyle=cole?'#080808':'#4a45b8';ctx.fillRect(0,0,512,160);ctx.fillStyle=cole?'#ffc21a':'#fff';ctx.font='700 150px "Barlow Condensed",Arial';ctx.textAlign='center';ctx.fillText(txt,256,132);ct2.needsUpdate=true;if(!cole){const g=rel.c.getContext('2d'),q=g.createLinearGradient(0,0,0,307);q.addColorStop(0,'#5a62d8');q.addColorStop(1,'#8f8fd6');g.fillStyle=q;g.fillRect(0,0,512,307);g.fillStyle='#fff';g.fillRect(24,160,464,4);g.font='700 128px "Barlow Condensed",Arial';g.textAlign='right';g.fillText(txt,480,136);g.textAlign='left';g.font='600 96px "Barlow Condensed",Arial';g.fillText(dist===400?'Relevo':rel.d+' metros',30,264);rel.t.needsUpdate=true}}}};
}
