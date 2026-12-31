// Personajes: cada uno con su ritmo en los 100 m (segundos a 14 toques parejos por segundo). Ninguno tiene tope.
export const PJ=[['Rayo',0],['Guepardo',10],['Halcón',10.2],['Puma',10.4],['Galgo',10.6],['Lobo',10.8],['Zorro',11],['Liebre',11.2],['Gato',11.4],['Oso',11.6],['Panda',11.8],['Tortuga',12]];
// Apariencia: solo índices de estas listas, así viaja liviana y segura entre jugadores
export const CUERPO=['a','b','c','d'];
export const PIEL=[['a','#c9b0a4','#4a2f25'],['a','#ffffff','#5f3d2f'],['a','#ffd9b8','#6e4530'],['b','#e2b48e','#a8704c'],['b','#ffffff','#c08f73'],['c','#d6a883','#c99a78'],['c','#ffffff','#e6bfa6']];
export const PELO=[['Rapado',null],['Negro','#111111'],['Castaño oscuro','#2a1c14'],['Castaño','#5a4030'],['Rubio','#c9a36a'],['Rojo','#8c3a1c'],['Blanco','#d8d8d8'],['Azul','#2456d6']];
export const COLOR=[['Magenta','#e0189f'],['Rojo','#c4161c'],['Naranjo','#ff7a1a'],['Amarillo','#f2cf1d'],['Verde','#0b7a4b'],['Verde lima','#6dff3c'],['Celeste','#3cc8ff'],['Azul','#1d2bd0'],['Azul marino','#1b2a6b'],['Morado','#6a2fc0'],['Blanco','#ffffff'],['Negro','#101114']];
const L=(b,s,h,t,o,r,z)=>({b,s,h,t,o,r,z}); // cuerpo, piel, pelo, polera, short, ribete, zapatillas
export const BASE=[L(1,3,2,0,7,10,5),L(0,2,1,3,11,11,2),L(2,6,3,8,10,1,1),L(0,0,0,11,11,3,3),L(1,4,4,6,10,8,10),L(2,5,1,10,11,7,6),L(1,3,5,2,10,11,2),L(2,6,4,10,4,4,5),L(0,1,1,9,3,3,9),L(1,4,3,4,8,10,1),L(2,5,1,10,11,11,11),L(1,3,6,4,3,5,4)];
const N={b:CUERPO.length,s:PIEL.length,h:PELO.length,t:COLOR.length,o:COLOR.length,r:COLOR.length,z:COLOR.length};
export const limpia=l=>{if(!l||typeof l!=='object')return null;const o={};for(const k in N){if(!Number.isInteger(l[k])||l[k]<0||l[k]>=N[k])return null;o[k]=l[k]}return o};
export const viste=l=>({peinado:(l.b*2+l.h+l.t)%4,barba:[.9,0,.4,.65,0,1][(l.s+l.t+l.b)%6],tatuaje:(l.b+l.s+l.o)%4===0?1:0,cuerpo:CUERPO[l.b],skin:PIEL[l.s][0],tint:PIEL[l.s][1],hair:PELO[l.h][1],hairTex:PELO[l.h][1]?`img/pelo_${CUERPO[l.b%3]}.png`:null,hairLum:[.0025,.047,.018,.0025][l.b],kit:{top:COLOR[l.t][1],short:COLOR[l.o][1],trim:COLOR[l.r][1]},shoe:COLOR[l.z][1]});
