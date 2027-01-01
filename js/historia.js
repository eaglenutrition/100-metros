// Modo historia: la competencia escolar (64 corredores, 8 series), el patio del colegio y las cinemáticas
import*as THREE from'three';
import{mergeGeometries}from'../lib/utils/BufferGeometryUtils.js';
import{canvas,noiseTex,macro,cieloDia,arboles}from'./stadium.js?v=70258e8c';
import{runPose,strideLen,POSES,mix}from'./people.js?v=70258e8c';
// Marca de Leo en 60 m con 14 toques parejos por segundo. Es una referencia, no un tope.
export const REF={5:8.9,6:8.2};
export const ALTO={5:.89,6:.99};              // tamaño del protagonista en cada curso
export const PASO=.85;                        // la zancada de un niño, respecto a la de un adulto de igual velocidad
const az=(a,b)=>a+Math.random()*(b-a),mezcla=a=>{for(let i=a.length-1;i>0;i--){const k=Math.random()*(i+1)|0;[a[i],a[k]]=[a[k],a[i]]}return a};
const NOMBRES='Mateo Lucas Diego Tomás Bruno Nico Simón Martín Joaquín Benja Emilio Gael Iván Hugo Max Dylan Samuel Andrés Pablo Franco Julián Oliver Noah Liam Ethan Ian Alan Kevin Marco Dante Elías Rafa'.split(' ');
// Tiempos según el puesto: el más rápido entre 7.70 y 8.10, el promedio entre 8.6 y 8.7 y los últimos cerca de 10
const CURVA=[[0,7.9],[.032,8.02],[.111,8.17],[.25,8.37],[.5,8.61],[.75,8.88],[.9,9.2],[.97,9.6],[1,10]];
const tiempo=(u,t1)=>{let i=1;while(CURVA[i][0]<u)i++;const[a,b]=[CURVA[i-1],CURVA[i]];return a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0])+(t1-7.9)*(1-u)**6};
const TINTE={a:['#c9b0a4','#ffffff'],b:['#e2b48e','#ffffff'],c:['#d6a883','#ffffff']},PELOS=['#111111','#2a1c14','#5a4030','#c9a36a','#8c3a1c','#1d1512'];
const CLUBES=[['#1f6fd0','#101114','#ffffff'],['#0b7a4b','#f4f4f2','#f0c400'],['#f4f4f2','#1b2a6b','#c4161c'],['#6a2fc0','#101114','#f0c400'],['#ff7a1a','#101114','#ffffff'],['#101114','#c4161c','#ffffff'],['#3cc8ff','#1b2a6b','#ffffff'],['#f2cf1d','#0b7a4b','#101114']];
const ZAPAS=['#ff5a2c','#ffe23c','#ffffff','#ff3c6d','#3cc8ff','#b58cff'];
const look=()=>{const m='abc'[Math.random()*3|0];return{m,s:TINTE[m][Math.random()*2|0],h:Math.random()<.08?null:m!=='b'?PELOS[[0,1,5][Math.random()*3|0]]:PELOS[Math.random()*6|0],k:CLUBES[Math.random()*8|0],z:ZAPAS[Math.random()*6|0]}};
export const LEO={m:'b',s:'#ffffff',h:'#5a4030',k:['#e0262d','#1b2a6b','#ffffff'],z:'#6dff3c'};
// Sortea la competencia completa. El protagonista va en una serie con al menos un candidato a la final
export function campo(g,nombre){
  const t1=az(7.7,8.1),N=mezcla(NOMBRES.flatMap(n=>{const l=mezcla([...'ABCDFGLMPRSTV']);return[n+' '+l[0]+'.',n+' '+l[1]+'.']})),L=[];
  for(let i=0;i<63;i++){const t=i?Math.max(t1+.01,tiempo(i/62,t1)+(i<5||i>60?az(-.02,.02):az(-.07,.07))):t1,c=Math.random()<(t<8.3?.85:t<8.7?.55:.3)?6:5;L.push({n:N[i],g:c,t,z:(c===6?1.01:.925)*az(.965,1.035)+(t<8.2?.015:0),l:look()})}
  const top=L.splice(Math.random()*8|0,1)[0];mezcla(L);
  const yo={n:nombre,g,yo:true,t:0,z:ALTO[g],l:LEO},serie=Math.random()*8|0,S=[];
  for(let s=0;s<8;s++)S.push(s===serie?mezcla([top,...L.splice(0,6)]):L.splice(0,8));
  S[serie].push(yo);return{g,yo,serie,S};
}
export const tabla=c=>c.S.flat().sort((a,b)=>a.t-b.t);
// En la final cada uno corre cerca de lo que hizo en su serie; el ganador sigue entre 7.70 y 8.10
export function tiemposFinal(F){const T=F.map(r=>r.yo?0:r.t+az(-.09,.07)),m=Math.min(...T.filter(t=>t)),d=m<7.7?7.7-m+az(0,.04):m>8.1?8.1-m-az(0,.04):0;return T.map(t=>t?t+d:0)}

// ---------- El patio del colegio ----------
const std=o=>new THREE.MeshStandardMaterial(o);
export function patio(){
  const G=new THREE.Group(),add=(g,m,x=0,y=0,z=0,s=true)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.receiveShadow=true;o.castShadow=s;G.add(o);return o},B=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
  G.add(cieloDia());
  const pg=new THREE.PlaneGeometry(400,300);pg.rotateX(-Math.PI/2);const uv=pg.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*200,uv.getY(i)*150);
  add(pg,macro(std({map:noiseTex(512,[70,122,40],50,.1),roughness:.95}),.5,false),0,-.02,0,false);
  const plano=(w,d,x,z,y,m,ru=1)=>{const g=new THREE.PlaneGeometry(w,d);g.rotateX(-Math.PI/2);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*w/ru,u.getY(i)*d/ru);return add(g,m,x,y,z,false)};
  plano(74,18,4,-1,0,macro(std({map:noiseTex(512,[132,130,128],30,.12),roughness:.92}),.35,false),2);
  plano(84,5,4,-15.4,.005,macro(std({map:noiseTex(256,[176,170,158],22,.08),roughness:.9}),.25,false),2);
  const wl=std({color:'#f1efe6',roughness:.8}),yl=std({color:'#f0c23a',roughness:.8});
  for(const x of[-14,24])plano(.1,9,x,1.5,.006,wl);for(const z of[-9.6,7.6])plano(74,.09,4,z,.006,yl);
  // rayuela
  [[0,0],[1,-.5],[1,.5],[2,0],[3,-.5],[3,.5],[4,0]].forEach(([a,b],i)=>{const t=canvas(128,128,g=>{g.strokeStyle='#ffe98a';g.lineWidth=9;g.strokeRect(6,6,116,116);g.fillStyle='#ffe98a';g.font='700 84px Arial';g.textAlign='center';g.fillText(i+1,64,95)});plano(.62,.62,-4+a*.64,-6.4+b*.64,.007,std({map:t,transparent:true,roughness:.8}),.62)});
  // edificio: ladrillo y ventanas pintados, pilares, losa y entrada con relieve
  const fach=canvas(2048,512,(g,w,h)=>{g.fillStyle='#b5694a';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=6)for(let x=(y/6%2)*8;x<w;x+=16){const v=Math.random()*26-13;g.fillStyle=`rgb(${181+v|0},${105+v*.8|0},${74+v*.7|0})`;g.fillRect(x,y,15,5)}
    for(let f=0;f<2;f++)for(let i=0;i<8;i++){const x=34+i*256,y=60+f*240;g.fillStyle='#e9e4d8';g.fillRect(x-8,y-8,204,142);for(let k=0;k<3;k++){const q=g.createLinearGradient(0,y,0,y+126);q.addColorStop(0,'#a9c9e6');q.addColorStop(.5,'#5d7f9e');q.addColorStop(1,'#33485c');g.fillStyle=q;g.fillRect(x+k*64,y,60,126);g.fillStyle='#ffffff28';g.beginPath();g.moveTo(x+k*64,y+90);g.lineTo(x+k*64+60,y+20);g.lineTo(x+k*64+60,y+50);g.lineTo(x+k*64,y+120);g.fill();if((i*7+k*3+f)%4===0){g.fillStyle='#e8dfc9';g.fillRect(x+k*64,y,60,30+(i*13)%40)}}g.fillStyle='#cfc8b8';g.fillRect(x-14,y+134,216,12)}});
  const lad=std({color:'#a86043',roughness:.9});add(B(64,8,12),[lad,lad,lad,lad,std({map:fach,roughness:.85}),lad],4,4,-24.5);
  const cre=std({color:'#e7e1d3',roughness:.8});add(B(65.4,.5,13.4),cre,4,8.2,-24.5);add(B(64.3,.35,.3),cre,4,4,-18.4);
  const pil=[];for(let i=0;i<=8;i++){const g=B(.5,8,.45);g.translate(-28+i*8,4,-18.35);pil.push(g)}add(mergeGeometries(pil),cre);
  add(B(6.4,3.3,1.4),cre,4,1.65,-18);add(B(7.4,.3,3.4),std({color:'#2f6fb4',roughness:.6}),4,3.45,-17);for(const x of[.7,7.3])add(new THREE.CylinderGeometry(.09,.09,3.3,12),cre,x,1.65,-15.6);
  add(B(3.4,2.6,.1),std({color:'#27455f',roughness:.25,metalness:.3}),4,1.3,-17.28);add(B(.08,2.6,.14),cre,4,1.3,-17.26);
  const le=canvas(1024,192,(g,w,h)=>{g.fillStyle='#2f6fb4';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='700 130px "Barlow Condensed",Arial';g.textAlign='center';g.fillText('ESCUELA',w/2,142)}),az2=std({color:'#2f6fb4'});
  add(B(7,1.3,.16),[az2,az2,az2,az2,std({map:le,roughness:.6}),az2],4,4.5,-15.3);
  // aro de básquet, bancas, reja y árboles
  const st=std({color:'#8d959c',metalness:.6,roughness:.45}),red=std({color:'#d8421f',roughness:.5}),wd=std({color:'#a8743f',roughness:.8});
  add(new THREE.CylinderGeometry(.08,.1,3.4,12),st,-24,1.7,-3);add(B(.06,1.05,1.7),cre,-23.4,3.35,-3);add(B(.7,.08,.08),st,-23.7,3.3,-3);const ar=new THREE.TorusGeometry(.23,.018,8,28);ar.rotateX(Math.PI/2);add(ar,red,-23.1,3.05,-3);
  for(const x of[-9,14]){add(B(2.2,.06,.42),wd,x,BANCA,-10.6);add(B(2.2,.36,.05),wd,x,BANCA+.38,-10.86);for(const k of[-.9,.9])add(B(.07,BANCA,.4),st,x+k,BANCA/2,-10.6)}
  const re=[];for(let x=-60;x<=68;x+=2.4){const g=new THREE.CylinderGeometry(.03,.03,1.7,6);g.translate(x,.85,17);re.push(g)}for(const y of[.5,1.1,1.68]){const g=B(130,.035,.035);g.translate(4,y,17);re.push(g)}add(mergeGeometries(re),st);
  const A=[[27.5,1.2,1.35]];for(let i=0;i<34;i++){const x=-62+i*4;A.push([x,20.5+(i*7)%9,1.3+(i*5%7)/9]);if(x<-31||x>39)A.push([x,-14-(i*11)%16,1.4+(i*3%7)/8])}for(let i=0;i<16;i++)A.push([-44+i*6.2,-36-(i*5)%7,2+(i*3%5)/6]);G.add(arboles(A));
  return G;
}
const BANCA=.4;
// ---------- Cinemáticas ----------
// Cada toma: d segundos, q quién habla, t qué dice, s dónde ocurre y f(segundos) que mueve actores y cámara
const P=(b,o)=>({...POSES[b],...o}),PI=Math.PI;
const CANSADO=P('stand',{hp:42,cp:52,np:16,tL:18,kL:26,tR:14,kR:24,aL:44,eL:4,aR:44,eR:4,ab:12}),TRISTE=P('sit',{hp:12,cp:26,np:48,aL:30,eL:40,aR:30,eR:40}),BRAZOS=P('stand',{aL:18,eL:78,aR:18,eR:78,ab:26,ei:52,cp:-3,np:-5});
const LISTO=P('espera',{});
export function cinematicas(c){ // c: elenco, profe, actor, cam, pista, leo, finalistas
  const{E,actor,cam}=c,br=(s,i)=>Math.sin(s*2.1+i*1.7),idle=(s,i,o={})=>P('stand',{cp:br(s,i)*1.2,np:br(s,i)+2,cy:Math.sin(s*.8+i*2)*5,aL:5+br(s,i),aR:4-br(s,i),eL:16,eR:14,...o});
  const habla=(s,i,o={})=>idle(s,i,{aR:28+Math.sin(s*5+i)*12,eR:62+Math.sin(s*4+i)*18,ei:22,np:Math.sin(s*6)*3,...o});
  const corre=(i,x,z,v,st,dir=1)=>{const k=E[i].z*PASO,p=runPose(x*dir/strideLen(v)/k+i*.23,v,30,{},st);actor(i,x,z,dir>0?PI/2:-PI/2,p)};
  const fondo=(s,desde=4)=>{ // recreo: los demás juegan atrás
    if(desde<=4)actor(4,-3.4+Math.min(2.4,s*.35),-6.4,PI/2,idle(s,4,{tL:18+12*Math.sin(s*5),kL:40}),Math.abs(Math.sin(s*5))*.13);
    if(desde<=5)actor(5,-19.5,-3+.2*br(s,5),-PI/2,P('stand',{aL:120+30*Math.sin(s*3),eL:20,aR:120+30*Math.sin(s*3),eR:20}));
    if(desde<=6)actor(6,13.4,-10.5,0,P('sit',{np:6+br(s,6)*3,aL:26,aR:30}));
    actor(7,14.7,-9.6,-2.7,habla(s,7))};
  const V=[5.7,5,4.75,4.55,4.35],Z=[1.4,-.1,2.9,4.4,-1.6],carrera=(s,x0=-14)=>{for(let i=0;i<5;i++)corre(i,x0+V[i]*s,Z[i],V[i],{arm:1+.06*i,ab:14+3*i,lean:i-1})};
  const nom=c.nombre,leoT=nom;
  return{
  intro:[
    {d:5.2,s:'patio',n:1,t:`5th grade. ${nom} tiene 10 años.`,f(s){fondo(s);actor(0,1,1.2,-.5,idle(s,0));actor(1,-.1,.6,1.1,habla(s,1));actor(2,.2,2,1.9,idle(s,2));actor(3,1.9,.1,-1.2,idle(s,3));const a=s/5.2;cam(17-a*4,6.4-a*3.2,17-a*5,1,2-a*.7,-6+a*3,42)}},
    {d:4.6,s:'patio',q:'Un amigo',t:'¡Carrera hasta el árbol! ¿Quién se anima?',f(s){fondo(s);actor(0,1,1.2,-1.9,idle(s,0));actor(1,-.2,.7,1.2,habla(s,1,{aR:70+20*Math.sin(s*5),eR:40}));actor(2,.1,2.1,1.8,idle(s,2));actor(3,1.8,.2,-1.4,idle(s,3));cam(2.4,1.3,3.9-s*.08,.15,1.02,.9,34)}},
    {d:3.6,s:'patio',q:leoT,t:'Fácil. Siempre les gano.',f(s){fondo(s);actor(1,-.2,.7,1.2,idle(s,1));actor(2,.1,2.1,1.8,idle(s,2));actor(3,1.8,.2,-1.4,idle(s,3));actor(0,1,1.2,.15,mix(idle(s,0),{...BRAZOS,np:-6+Math.sin(s*6)*2},s*1.6));cam(1.5-s*.04,1.16,3.2,1,1.1,1.2,27)}},
    {d:2.6,s:'patio',q:'Un amigo',t:'En sus marcas… listos… ¡ya!',f(s){fondo(s,5);for(let i=0;i<5;i++)actor(i,-14.3,Z[i],PI/2,LISTO);cam(-8.6,.75,5.2-s*.35,-14,.85,1.2,36)}},
    {d:5.6,s:'patio',n:1,t:`En el recreo nadie le gana a ${nom}.`,f(s){fondo(s,5);carrera(s+.5);const x=-14+5.7*(s+.5);s<2.7?cam(x+4.6,1.25,6.6,x-.9,.85,1,40):cam(x+4.4,.7,2.6,x-1.2,.9,1.1,38)}},
    {d:4.8,s:'patio',q:leoT,t:'¡Otra vez gané! Debo ser el más rápido del mundo.',f(s){fondo(s,5);actor(0,24.6,2.2,-.35,mix(idle(s,0),P('win',{aL:158+6*Math.sin(s*9),aR:158-6*Math.sin(s*9)}),s*2.2),Math.abs(Math.sin(s*7))*.1*(s<3?1:0));for(let i=1;i<5;i++)actor(i,22.4-i*.75,.2+((i*37)%3)*.75,PI/2-.3,{...CANSADO,cp:52+br(s*2.2,i)*3});cam(26.3-s*.12,1.05,6,23.9,1.06,1.6,35)}},
    {d:5.4,s:'patio',q:'Profe',t:'Eres rápido, '+nom+'. El sábado hay una competencia de verdad: 60 metros, 5th y 6th grade.',f(s){fondo(s);actor(0,1.3,1.4,-1.35,idle(s,0,{np:-16}));c.profe(.2,1.55,1.75,{...habla(s,9),np:16});actor(1,3.2,.2,-1,idle(s,1));actor(2,3.7,1.1,-1.3,idle(s,2));actor(3,-30,30,0,POSES.stand);cam(2.5,1.42,5.1-s*.1,.75,1.2,1.4,34)}},
    {d:3.6,s:'patio',q:leoT,t:'Voy a ganar, profe. Seguro.',f(s){fondo(s);actor(0,1.3,1.4,-.25,{...BRAZOS,np:-9+Math.sin(s*6)*2});c.profe(.2,1.35,1.4,{...idle(s,9),np:12});actor(1,3.2,.2,-1,idle(s,1));actor(2,3.7,1.1,-1.3,idle(s,2));cam(1.2,1.15,3.5-s*.06,1.25,1.08,1.4,30)}},
    {d:5,s:'pista',n:1,t:'Sábado. Su primera competencia.',f(s){c.pista();const a=s/5;c.camPista(17-a*5,7.5-a*3,17-a*3,-2,1,-3,44)}},
    {d:4.8,s:'pista',n:1,t:'64 corredores en 8 series. Muchos son de 6th grade, un año más grandes.',f(s){c.pista();const a=s/4.8;c.camPista(3.1,1.22,4.9-a*4.4,-.4,.98,2.6-a*4.4,40)}},
    {d:4,s:'pista',q:leoT,t:'Uy… son mucho más grandes que mis amigos.',f(s){c.pista({cy:Math.sin(s*1.6)*26,cp:8,np:-8+3*Math.sin(s*2),hp:3});c.camPista(2.5-s*.05,1.2,.75,0,1.02,.05,32)}}],
  crece:[
    {d:5.2,s:'patio',n:1,t:c.fue?`${nom} llegó a la final en su primera competencia. Ahora quiere más.`:`Ese día ${nom} entendió algo: ser el más rápido del recreo no es ser el más rápido.`,f(s){for(let i=1;i<8;i++)actor(i,-60,40,0,POSES.stand);actor(0,-9,-10.5,0,c.fue?P('sit',{np:-4+br(s,0)*2}):{...TRISTE,np:46+br(s,0)*2});cam(-6.6+s*.1,1.15,-6.6,-8.9,.82,-10.4,32)}},
    {d:5.4,s:'patio',n:1,t:'Así que entrenó. Todos los días, durante un año.',f(s){for(let i=1;i<8;i++)actor(i,-60,40,0,POSES.stand);const x=-16+6.4*s;corre(0,x,1.4,6.4,{ab:12});s<2.8?cam(x+4,.62,3.6,x-.4,.85,1.4,38):cam(x-3.4,1.5,3.5,x+2,.9,1.2,44)}},
    {d:5,s:'patio',crece:1,n:1,t:'6th grade. Más alto, más fuerte y más rápido.',f(s){fondo(s);actor(0,1,1.2,.1,mix(idle(s,0),BRAZOS,s-.6));actor(1,-.3,.6,1.2,idle(s,1));actor(2,2.2,.6,-1.2,habla(s,2));actor(3,-60,40,0,POSES.stand);cam(1.9,.7+s*.09,5-s*.18,1,.95,1.1,34)}},
    {d:4,s:'patio',q:leoT,t:'Esta vez quiero una medalla.',f(s){fondo(s);actor(1,-.3,.6,1.2,idle(s,1));actor(2,2.2,.6,-1.2,idle(s,2));actor(0,1,1.2,.15,{...BRAZOS,np:-4+Math.sin(s*6)*2});cam(1.4-s*.04,1.26,3.1,1,1.2,1.2,27)}}],
  podio:[
    {d:5.5,s:'pista',n:1,t:c.podioTxt,f(s){c.podio(s);cam(c.px+2.6-s*.3,1.5,c.pz+6.4-s*.12,c.px,1.32,c.pz,36)}},
    {d:4.2,s:'pista',q:leoT,t:c.podioLeo,f(s){c.podio(s+5.5);const[x,y]=c.lugar;cam(x+.7-s*.05,y+1.22,c.pz+2.7,x,y+1.12,c.pz,32)}}]};
}
// Podio y medallas, junto a la recta
export function podio(x,z){
  const G=new THREE.Group();[[0,.6,1],[-1.05,.42,2],[1.05,.3,3]].forEach(([dx,h,n])=>{const t=canvas(256,256,g=>{g.fillStyle='#f4f4f2';g.fillRect(0,0,256,256);g.fillStyle='#1b2a6b';g.font='700 200px "Barlow Condensed",Arial';g.textAlign='center';g.fillText(n,128,200)}),w=std({color:'#f4f4f2',roughness:.6}),f=std({map:t,roughness:.6});t.repeat.set(1,h);t.offset.y=(1-h)/2;
    const o=new THREE.Mesh(new THREE.BoxGeometry(1,h,.8),[w,w,w,w,f,w]);o.position.set(x+dx,h/2,z);o.castShadow=o.receiveShadow=true;G.add(o)});
  return G;
}
export const LUGARES=[[0,.6],[-1.05,.42],[1.05,.3]];
export function medalla(i){
  const G=new THREE.Group(),m=new THREE.Mesh(new THREE.CylinderGeometry(.036,.036,.008,28),std({color:['#ffcf3a','#d9dee6','#c9814a'][i],metalness:.55,roughness:.28,emissive:['#6b4a00','#33363c','#4a2208'][i],emissiveIntensity:.5}));m.rotation.x=PI/2;G.add(m);
  for(const s of[-1,1]){const r=new THREE.Mesh(new THREE.BoxGeometry(.018,.2,.004),std({color:'#1d4fd0',roughness:.7}));r.position.set(s*.036,.125,-.012);r.rotation.z=-s*.36;r.rotation.x=-.12;G.add(r)}
  G.traverse(o=>o.castShadow=true);return G;
}
