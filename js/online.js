// Salas online sobre la capacidad "room" de la página: todo viaja como presencia (estado absoluto), nada se guarda.
// Todos comparten el reloj del anfitrión, y solo él publica el resultado oficial (res), para que todas las pantallas muestren lo mismo.
// Vestíbulo: cada jugador anuncia su sala. Sala: {n:nombre, h:anfitrión, d:prueba, go:{id,d,l:[peers],c:[pistas],m}, c:pista que pido, j2:{n,pj,p} segundo jugador del mismo compu (viaja como el corredor "<peer>~2", con c2 y r2), car:{peer:pista concedida}, r:{i,x,v,t,f}, q:mi hora, e:{peer:[q,hora anfitrión]}, res:{id,at,o:[[peer,tiempo,vel]],w:[quién batió el récord, 1 si había una marca antes]}}
import{limpia,PJ}from'./personajes.js?v=19a77015';
export const MAX=8,DIST=[10,20,30,40,50,60,70,80,90,100,200,300,400,'4x100','2x200','3x133','5x80','2x400','3x400','4x400'];
export const LEGS={'4x100':4,'2x200':2,'3x133':3,'5x80':5,'2x400':2,'3x400':3,'4x400':4}; // corredores por equipo; 3x133 son tramos de 133.33 m
export const EQ=4;                                          // equipos por relevo, como máximo
const cupo=d=>LEGS[d]?LEGS[d]*EQ:MAX,TOPE=5*EQ;             // corredores que caben en la prueba; los cupos que faltan los llenan bots
const equipo=v=>Number.isInteger(v)&&v>=0&&v<EQ?v:null;
const dist=v=>DIST.includes(v)?v:100;
export const clock=()=>performance.timeOrigin+performance.now();
const num=(v,a,b)=>typeof v==='number'&&isFinite(v)?Math.min(b,Math.max(a,v)):null;
const name=v=>typeof v==='string'&&v.trim().slice(0,12)||'Amigo';
// récords que trae cada jugador: {prueba:[tiempo,nombre]}
const marcas=o=>{const r={};if(o&&typeof o==='object')for(const d of DIST){const x=o[d];if(Array.isArray(x)&&num(x[0],.5,600)===x[0]&&typeof x[1]==='string')r[d]=[x[0],x[1].trim().slice(0,60)||'Amigo']}return r};
const ent=v=>Number.isInteger(v)&&v>=0&&v<8?v:null;
// pistas repartidas por el anfitrión: {jugador: pista}, sin repetir
const reparto=o=>{const r={},u=new Set();if(o&&typeof o==='object')for(const k of Object.keys(o).slice(0,20)){const v=ent(o[k]);if(v!=null&&!u.has(v)){u.add(v);r[k]=v}}return r};
export const MUERTO=.5; // segundos quietos en cada entrega del bastón
// Olympics: hasta seis rondas (se elige desde cuál partir), cada una con su nivel de bots; pasa la mitad de los corredores (o equipos)
export const NIVEL=100; // nivel más alto de los bots
export const RONDAS=[['1/32 de final',50,'los 1/32 de final'],['1/16 de final',60,'los 1/16 de final'],['1/8vos de final',70,'los 1/8vos de final'],['1/4vos de final',80,'los 1/4vos de final'],['Semifinal',90,'la semifinal'],['Final',100,'la final']],pasan=n=>Math.max(1,n>>1),FIN=RONDAS.length-1,PARTES=3,DIF=[['Fácil',20],['Intermedio',10],['Difícil',0]],nivelR=(r,g)=>RONDAS[r][1]-(DIF[g]??DIF[2])[1]; // FIN: la final; se puede partir desde cualquiera de las primeras PARTES. DIF: cuántos niveles se le bajan a los bots en cada ronda; RONDAS trae los de Difícil
const ronda=v=>Number.isInteger(v)&&v>=0&&v<=FIN?v:null;
const oly=o=>o&&typeof o==='object'&&ronda(o.r)!=null?{r:o.r,p:Math.min(o.r,PARTES-1,ronda(o.p)??0),g:DIF[o.g]&&typeof o.g==='number'?o.g:2,q:Array.isArray(o.q)?o.q.filter(x=>typeof x==='string').slice(0,TOPE):null,f:o.f===1?1:0}:null;
const LIBRES=[3,4,2,5,1,6,0,7];
const rid=()=>Math.random().toString(36).slice(2,9);
const race=r=>r&&typeof r==='object'&&typeof r.i==='string'?{i:r.i,x:num(r.x,0,1700)??0,v:num(r.v,0,25)??0,t:num(r.t,0,600)??0,f:num(r.f,.5,600)}:null;
export class Net{
  constructor(on){this.on=on;this.room=null;this.status='conectando';this.game=null;this.nick='Jugador';this.mio={};this.seen=new Set();this.noHost=0;this.clean();
    this.ready=this.open();setInterval(()=>{this.ping();this.tick()},500)}
  clean(){this.last=null;this.res=null;this.fin={};this.firstAt=0;this.off=null;this.sam=[];this.hid=null;this.echo={};this.ordS='';this.car={};this.carS=''}
  // hora del anfitrión: se queda con la medición de menor ida y vuelta
  ping(){if(this.game&&!this.isHost)this.game.presence({q:this.q=Math.round(clock()*10)/10}).catch(()=>{})}
  now(){return clock()+(this.isHost?0:this.off??0)}
  async open(){
    let r=null;try{r=await globalThis.claude?.use?.('room')}catch{}
    if(!r){this.status='no';return this.on()}
    this.room=r;this.p2p=!!r.p2p;this.status='ok';
    r.onPeers(()=>this.on(),()=>{this.status='no';this.game=null;this.on()});this.on();
  }
  // salas abiertas, según lo que anuncian quienes están en la página
  rooms(){
    const m=new Map();
    for(const p of this.room?.peers()??[]){const s=p.presence.sala;if(!s||typeof s.id!=='string'||!/^s-[a-z0-9]{3,12}$/.test(s.id))continue;
      const o=m.get(s.id)??{id:s.id,n:0,host:''};o.n+=s.j===2?2:1;if(s.h)o.host=name(s.n);o.host||=name(s.n);m.set(s.id,o)}
    return[...m.values()];
  }
  announce(){this.room?.presence({sala:this.game?{id:this.game.name,n:this.nick,h:this.isHost?1:0,j:this.mio.j2?2:1}:null}).catch(()=>{})}
  async enter(id,d,mia=false){
    const g=await(this.p2p?this.room.join(id??undefined,!id||mia):this.room.join(id??'s-'+rid()));
    this.game=g;this.noHost=Date.now();this.clean();
    g.onPeers(()=>this.tick(),e=>{if(this.game===g){this.game=null;this.announce();this.on('cortada',{c:g.name,fin:e?.code==='cerrada'})}});
    await g.presence({n:this.nick,d,go:null,r:null,h:id&&!mia?null:1,c:this.quiero??null,c2:this.quiero2??null,eq:this.quiereEq??null,eq2:this.quiereEq2??null,r2:null,...this.mio});this.announce();this.tick();
  }
  get lista(){return !this.p2p||!this.game||!this.isHost||this.game.lista}
  get code(){return this.p2p&&this.game?this.game.name.slice(2).toUpperCase():''}
  leave(){const g=this.game;this.game=null;g?.leave().catch(()=>{});this.announce();this.on()}
  members(){return(this.game?.peers()??[]).filter(p=>p.kind==='viewer').flatMap(p=>{const m=({id:p.peer,me:p.sameTab,h:p.presence.h===1,n:name(p.presence.n),d:dist(p.presence.d),go:p.presence.go,ord:p.presence.ord,res:p.presence.res,look:limpia(p.presence.p),pj:PJ[p.presence.pj]?p.presence.pj:0,rc:p.presence.rc,rp:p.presence.rp,c:ent(p.presence.c),eq:equipo(p.presence.eq),tu:Array.isArray(p.presence.tu)?p.presence.tu.filter(x=>typeof x==='string').slice(0,TOPE*2):null,b:num(p.presence.b,0,TOPE-1)??0,bl:num(p.presence.bl,0,NIVEL)??90,bn:Array.isArray(p.presence.bn)?p.presence.bn.slice(0,TOPE-1).map(v=>num(v,0,NIVEL)):null,ol:oly(p.presence.ol),car:p.presence.car,q:num(p.presence.q,0,1e14),e:p.presence.e,r:race(p.presence.r)}),b=p.presence.j2;
    // dos personas en el mismo compu: la segunda es un corredor más, sin poderes de anfitrión
    return b&&typeof b==='object'?[m,{id:m.id+'~2',me:m.me,j:2,h:false,n:name(b.n),d:m.d,look:limpia(b.p),pj:PJ[b.pj]?b.pj:0,c:ent(p.presence.c2),eq:equipo(p.presence.eq2),b:0,ol:null,q:null,r:race(p.presence.r2)}]:[m]})}
  // orden de la sala, igual en todas las pantallas: el que fijó el anfitrión y al final los recién llegados
  order(){const M=this.members(),o=M.filter(m=>m.h).sort((a,b)=>a.id<b.id?-1:1)[0]?.ord,k=m=>{const i=Array.isArray(o)?o.indexOf(m.id):-1;return i<0?1e3:i};
    return M.sort((a,b)=>k(a)-k(b)||b.h-a.h||(a.id<b.id?-1:1))}
  // Bots: el anfitrión elige cuántos y su nivel; llenan los cupos libres al final de la fila
  get ol(){return this.host?.ol??null}
  vivos(){const q=this.ol?.q,M=this.order();return q?M.filter(m=>q.includes(m.id)):M} // los que siguen en competencia
  olimpia(si,p=0,g=2){if(this.isHost)this.game.presence({ol:si?{r:p,p,g,q:null,f:0}:null}).then(()=>this.tick()).catch(()=>{})}
  get bots(){const h=this.host;if(LEGS[h?.d])return this.fila().filter(m=>m.bot).length;if(h?.ol){const n=this.vivos().length;return n?MAX-Math.min(MAX,n):0}return h?Math.max(0,Math.min(Math.round(h.b),MAX-this.members().length)):0}
  // Relevos: cada uno puede pedir equipo (eq). Quien no pide entra al primero con cupo. Si alguien eligió,
  // los cupos vacíos se completan con bots hasta el último equipo elegido. Sale igual en todas las pantallas.
  arma(){const h=this.host,k=LEGS[h?.d],V=this.vivos().slice(0,k*EQ),T=Array.from({length:EQ},()=>[]),S=[];
    for(const m of V)if(m.eq!=null&&T[m.eq].length<k)T[m.eq].push(m);else S.push(m);
    const top=V.some(m=>m.eq!=null)?T.findLastIndex(t=>t.length)+1:0;for(const m of S)T.find(t=>t.length<k).push(m);
    const min=Math.max(0,top*k-V.length),tot=V.length?h.ol?k*EQ-V.length:Math.max(min,Math.min(Math.round(h.b),k*EQ-V.length)):0;
    let n=0;for(const t of T)while(t.length<k&&n<tot)t.push({id:'bot'+n,bot:true,i:n++});
    const L=T.findLastIndex(t=>t.length);if(L>0&&T[L].length<k&&T[L].every(m=>m.bot))T[L]=[]; // bots que no alcanzan a formar equipo
    const u=h.tu??[],o=m=>{const i=u.indexOf(m.id);return i<0?1e3:i};for(const t of T)t.sort((a,b)=>o(a)-o(b));
    return{T,min}}
  // bots que habría con un equipo más o uno menos; null si no se puede
  botsEq(s){const k=LEGS[this.host?.d],{T,min}=this.arma(),n=T.flat().length,H=T.flat().filter(m=>!m.bot).length,b=(s>0?n+k-n%k:n-(n%k||k))-H;return s>0?n+k-n%k<=k*EQ?b:null:n>H&&n-H>min?Math.max(min,b):null}
  // nivel de cada bot: el suyo si el anfitrión los puso distintos, o el general
  nivelBot(i){const h=this.host;return h?.ol?nivelR(h.ol.r,h.ol.g):h?.bn?.[i]??h?.bl??90}
  ponBots(n,nivel,cada=null){if(this.isHost)this.game.presence({b:n,bl:nivel,bn:cada}).then(()=>this.tick()).catch(()=>{})}
  fila(){return LEGS[this.host?.d]?this.arma().T.flat():[...this.vivos().slice(0,MAX),...Array.from({length:this.bots},(_,i)=>({id:'bot'+i,bot:true,i}))]}
  // orden dentro del equipo, bots incluidos: el anfitrión publica la fila completa (tu)
  puedeMover(id,s){const t=this.arma().T.find(t=>t.some(m=>m.id===id));return!!t?.[t.findIndex(m=>m.id===id)+s]}
  move(id,s){const l=this.fila().map(m=>m.id),i=l.indexOf(id);if(!this.isHost||i<0||!this.puedeMover(id,s))return;[l[i],l[i+s]]=[l[i+s],l[i]];this.game.presence({tu:l}).then(()=>this.tick()).catch(()=>{})}
  pideEq(v,j=1){if(j===2)this.quiereEq2=v;else this.quiereEq=v;this.game?.presence(j===2?{eq2:v}:{eq:v}).then(()=>this.tick()).catch(()=>{})}
  // Pistas: cada uno pide la suya (c) y el anfitrión la concede al primero que llega (car)
  pistas(){const h=this.host;return h?reparto(h.car):{}}
  pide(v,j=1){if(j===2)this.quiero2=v;else this.quiero=v;this.game?.presence(j===2?{c2:v}:{c:v}).then(()=>this.tick()).catch(()=>{})}
  reparte(M){ // solo el anfitrión
    const c={},u=new Set();
    for(const m of M)if(m.c!=null&&this.car[m.id]===m.c&&!u.has(m.c)){c[m.id]=m.c;u.add(m.c)}
    for(const m of M)if(m.c!=null&&c[m.id]==null&&!u.has(m.c)){c[m.id]=m.c;u.add(m.c)}
    this.car=c;const s=JSON.stringify(c);if(s!==this.carS){this.carS=s;this.game.presence({car:c}).catch(()=>{})}
  }
  // pista de cada corredor (o de cada equipo: la del primero de la fila que eligió)
  carriles(l,k){const P=this.car,g=[],u=new Set();for(let i=0;i<l.length;i+=k){const v=l.slice(i,i+k).map(id=>P[id]).find(v=>v!=null&&!u.has(v))??null;g.push(v);if(v!=null)u.add(v)}
    const f=LIBRES.filter(v=>!u.has(v));return g.map(v=>v??f.shift())}
  get host(){return this.members().filter(m=>m.h).sort((a,b)=>a.id<b.id?-1:1)[0]}
  get isHost(){return!!this.host?.me}
  tick(){
    if(!this.game)return;
    const M=this.members(),me=M.find(m=>m.me),h=this.host,was=this.wasHost;
    if(h){this.noHost=0;this.d=h.d;this.hb=[h.b,h.bl,h.bn,h.ol,h.tu];if(me?.h&&!h.me)this.game.presence({h:null}).catch(()=>{})}
    else{this.noHost||=Date.now(); // si el anfitrión se fue, hereda uno solo: el de menor etiqueta
      if(me&&Date.now()-this.noHost>2500&&M.every(m=>m.id>=me.id))this.game.presence({h:1,d:this.d??100,b:this.hb?.[0]??0,bl:this.hb?.[1]??90,bn:this.hb?.[2]??null,ol:this.hb?.[3]??null,tu:this.hb?.[4]??null}).catch(()=>{})}
    if(this.isHost!==was){this.wasHost=this.isHost;this.announce()}
    if(h?.me){const o=this.order().map(m=>m.id).join();if(o!==this.ordS&&M.length){this.ordS=o;this.game.presence({ord:o.split(',')}).catch(()=>{})}} // fija el orden de llegada
    if(h?.me)this.reparte(this.vivos());else if(h){this.car=reparto(h.car);this.carS=''}
    if(h&&me)for(const[j,v,id]of[[1,this.quiero,me.id],[2,this.quiero2,me.id+'~2']])if(v!=null&&Object.keys(this.car).some(x=>x!==id&&this.car[x]===v))this.pide(null,j) // otro la tomó antes
    if(h&&h.id!==this.hid){this.hid=h.id;this.sam=[];this.off=null;this.qSeen=0}
    if(h?.me){let ch=false;for(const m of M)if(!m.me&&m.q!=null&&this.echo[m.id]?.[0]!==m.q){this.echo[m.id]=[m.q,Math.round(clock()*10)/10];ch=true}
      if(ch){for(const k in this.echo)if(!M.some(m=>m.id===k))delete this.echo[k];this.game.presence({e:{...this.echo}}).catch(()=>{})}}
    else if(h&&me){const a=h.e?.[me.id],q=Array.isArray(a)?num(a[0],0,1e14):null,t=Array.isArray(a)?num(a[1],0,1e14):null;
      if(q&&t&&q===this.q&&q!==this.qSeen){this.qSeen=q;const n=clock(),rtt=n-q;this.sam.push([rtt,t-(q+rtt/2)]);if(this.sam.length>12)this.sam.shift();this.off=this.sam.reduce((x,y)=>y[0]<x[0]?y:x)[1]}}
    const g=h?.go;
    if(g&&typeof g.id==='string'&&!this.seen.has(g.id)&&Array.isArray(g.l)&&me){
      this.seen.add(g.id);const l=g.l.filter(x=>typeof x==='string').slice(0,cupo(dist(g.d))),nm=Array.isArray(g.n)?g.n:[],wait=num(g.m,2200,4200)??2900;
      const bots={};(Array.isArray(g.b)?g.b:[]).forEach((x,i)=>{if(Array.isArray(x)&&l.includes('bot'+i))bots['bot'+i]=[num(x[0],1,100)??12,num(x[1],.5,100)??12,[-1,0,1].includes(x[2])?x[2]:0]});
      this.last={id:g.id,l,d:dist(g.d),bots,o:ronda(g.o)};this.res=null;this.fin={};this.firstAt=0;this.goAt=Date.now();
      // disparo a la misma hora para todos; sin medición de reloj, desde que llegó el aviso
      const left=h.me||this.off!=null?num((num(g.g,0,1e14)??0)-this.now(),-3000,4200):wait;
      if(left>-3000)this.on('largada',{...this.last,gun:performance.now()+left,at:Date.now(),names:Object.fromEntries(l.map((id,k)=>[id,name(nm[k])])),carril:(k=>{const n=Math.ceil(l.length/k),c=Array.isArray(g.c)?g.c.map(ent):[];return c.length===n&&!c.includes(null)&&new Set(c).size===n?c:LIBRES.slice(0,n)})(LEGS[dist(g.d)]??1),looks:Object.fromEntries(M.map(m=>[m.id,m.look])),pjs:(this.pjs=Object.fromEntries(M.map(m=>[m.id,m.pj]))),me:me.id,me2:M.find(m=>m.me&&m.j===2)?.id??null});
    }
    const L=this.last;
    if(L){
      for(const m of M)if(m.r?.i===L.id&&m.r.f&&L.l.includes(m.id)&&!this.fin[m.id]){this.fin[m.id]=[m.r.f,m.r.v]}
      const rs=h?.res;
      if(rs&&rs.id===L.id&&!this.res&&Array.isArray(rs.o)){
        const o=rs.o.filter(x=>Array.isArray(x)&&L.l.includes(x[0])).slice(0,MAX).map(x=>({id:x[0],t:num(x[1],.5,600),v:num(x[2],0,25)??9,p:(Array.isArray(x[3])?x[3]:[]).slice(0,5).map(v=>num(v,.5,600)??0)}));
        const w=Array.isArray(rs.w)&&L.l.includes(rs.w[0])?{id:rs.w[0],epico:rs.w[1]===1}:null;const wp=(Array.isArray(rs.wp)?rs.wp:[]).slice(0,MAX).filter(id=>L.l.includes(id)&&!L.bots[id]);this.res={id:L.id,o,w,wp};this.on('oficial',{...this.res,wait:num((num(rs.at,0,1e14)??0)-this.now(),0,2500)??0});
      }else if(h?.me&&!this.res&&rs?.id!==L.id){
        // en relevos manda el último corredor de cada equipo; sin uno de sus integrantes, el equipo no termina
        const k=LEGS[L.d]??1,largo=/x400$/.test(L.d),T=[];for(let i=0;i+k<=L.l.length;i+=k)T.push(L.l.slice(i,i+k));
        const B=id=>L.bots[id]?.[1];
        // el tiempo de un bot se sabe de antemano, apenas llega el compañero que va antes que él
        const llega=t=>{if(B(t[k-1])==null)return this.fin[t[k-1]]?.[0]??null;let s=0,f=null;for(const id of t){f=B(id)!=null?s+B(id):this.fin[id]?.[0];if(f==null)return null;s=f+MUERTO}return f};
        // hora de cada entrega: de ahí sale lo que corrió cada integrante
        const pasos=t=>{const r=[];let s=0;for(const id of t){const f=B(id)!=null?s+B(id):this.fin[id]?.[0];if(f==null)break;r.push(+f.toFixed(4));s=f+MUERTO}return r};
        const va=(Date.now()-this.goAt)/1000-3;
        const all=T.every(t=>llega(t)!=null||t.some(id=>B(id)==null&&!this.fin[id]&&!M.some(m=>m.id===id))),fst=T.some(t=>{const f=llega(t);return f!=null&&(B(t[k-1])==null||va>f)});if(!fst)this.firstAt=0;else this.firstAt||=Date.now();
        const late=this.firstAt&&Date.now()-this.firstAt>(largo?180000:k>1||L.d>200?60000:30000)||Date.now()-this.goAt>(largo?600000:k>1||L.d>200?240000:120000);
        // en relevos los bots que faltan corren de verdad: se espera al último equipo, o 20 s desde el primero
        const TT=k>1?T.map(llega).filter(t=>t!=null):[],corrio=!TT.length||va>=Math.min(Math.max(...TT),Math.min(...TT)+20);
        if(all&&corrio||late){const o=T.map(t=>{const id=t[k-1];return[id,llega(t),this.fin[id]?.[1]??(B(id)?10:0),...(k>1?[pasos(t)]:[])]}).sort((a,b)=>(a[1]??1e9)-(b[1]??1e9));
          const puro=o.find(x=>x[1]&&T.find(t=>t[k-1]===x[0]).every(id=>B(id)==null)); // los récords los rompen los jugadores, no los bots
          // en Olympics el mismo aviso trae quiénes siguen, así todas las pantallas cambian de ronda juntas
          const sig={};if(L.o!=null&&h.ol){const q=o.slice(0,pasan(T.length)).filter(x=>x[1]).flatMap(x=>T.find(t=>t[k-1]===x[0])).filter(id=>B(id)==null),f=L.o===FIN||!q.length;sig.ol={r:f?L.o:L.o+1,p:h.ol.p,g:h.ol.g,q,f:f?1:0}}
          this.game.presence({...sig,res:{id:L.id,at:clock()+1300,o,w:this.juez?.(L.d,puro)??null,wp:k>1?[]:this.juezP?.(L.d,o.filter(x=>B(x[0])==null),this.pjs??{})??[]}}).then(()=>this.tick()).catch(()=>{})}
      }
    }
    this.on();
  }
  get running(){return!!this.last&&!this.res}
  fire(d){const k=LEGS[d]??1,A=this.fila(),M=A.slice(0,A.length-A.length%k),m=Math.round(2700+Math.random()*900);
    this.reparte(this.vivos());
    this.game.presence({d,res:null,go:{id:rid(),d,o:this.ol?.r??null,l:M.map(x=>x.id),n:M.map((x,j)=>x.bot?this.apodo?.(j,x,k):x.n),b:this.tiempos?.(d,M.filter(x=>x.bot).sort((a,b)=>a.i-b.i).map(x=>this.nivelBot(x.i)))??[],c:this.carriles(M.map(x=>x.id),k),m,g:clock()+m}}).then(()=>this.tick()).catch(()=>{})}
  // [prueba, personaje, tiempo, nombre] de los demás
  marcasP(){return this.members().filter(m=>!m.me&&Array.isArray(m.rp)&&Array.isArray(m.rp[1])).flatMap(m=>{const d=dist(m.rp[0]);return m.rp[1].slice(0,PJ.length).filter(x=>Array.isArray(x)&&Number.isInteger(x[0])&&PJ[x[0]]&&num(x[1],.5,600)!=null).map(x=>[d,x[0],num(x[1],.5,600),name(x[2])])})}
  marcas(){return this.members().filter(m=>!m.me&&m.rc).map(m=>marcas(m.rc))}
  event(d){this.game?.presence({d}).catch(()=>{})}
  send(o){this.game?.presence(o).catch(()=>{})}
  // apariencia y récords propios, que ven los demás en la sala
  soy(o){const j=!!this.mio.j2;Object.assign(this.mio,o);this.game?.presence(o).then(()=>this.tick()).catch(()=>{});if(!!this.mio.j2!==j&&this.game)this.announce()}
  rename(n){this.nick=name(n);if(this.game){this.game.presence({n:this.nick}).catch(()=>{});this.announce()}}
}
