// Salas online sobre la capacidad "room" de la página: todo viaja como presencia (estado absoluto), nada se guarda.
// Todos comparten el reloj del anfitrión, y solo él publica el resultado oficial (res), para que todas las pantallas muestren lo mismo.
// Vestíbulo: cada jugador anuncia su sala. Sala: {n:nombre, h:anfitrión, d:prueba, go:{id,d,l:[peers],m}, r:{i,x,v,t,f}, q:mi hora, e:{peer:[q,hora anfitrión]}, res:{id,at,o:[[peer,tiempo,vel]],w:[quién batió el récord, 1 si había una marca antes]}}
import{limpia,PJ}from'./personajes.js';
export const MAX=8,DIST=[10,20,30,40,50,60,70,80,90,100,200,'4x100','2x200'];
export const LEGS={'4x100':4,'2x200':2}; // corredores por equipo
const dist=v=>DIST.includes(v)?v:100;
export const clock=()=>performance.timeOrigin+performance.now();
const num=(v,a,b)=>typeof v==='number'&&isFinite(v)?Math.min(b,Math.max(a,v)):null;
const name=v=>typeof v==='string'&&v.trim().slice(0,12)||'Amigo';
// récords que trae cada jugador: {prueba:[tiempo,nombre]}
const marcas=o=>{const r={};if(o&&typeof o==='object')for(const d of DIST){const x=o[d];if(Array.isArray(x)&&num(x[0],.5,600)===x[0]&&typeof x[1]==='string')r[d]=[x[0],x[1].trim().slice(0,60)||'Amigo']}return r};
const rid=()=>Math.random().toString(36).slice(2,9);
const race=r=>r&&typeof r==='object'&&typeof r.i==='string'?{i:r.i,x:num(r.x,0,400)??0,v:num(r.v,0,25)??0,t:num(r.t,0,600)??0,f:num(r.f,.5,600)}:null;
export class Net{
  constructor(on){this.on=on;this.room=null;this.status='conectando';this.game=null;this.nick='Jugador';this.mio={};this.seen=new Set();this.noHost=0;this.clean();
    this.ready=this.open();setInterval(()=>{this.ping();this.tick()},500)}
  clean(){this.last=null;this.res=null;this.fin={};this.firstAt=0;this.off=null;this.sam=[];this.hid=null;this.echo={};this.ordS=''}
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
      const o=m.get(s.id)??{id:s.id,n:0,host:''};o.n++;if(s.h)o.host=name(s.n);o.host||=name(s.n);m.set(s.id,o)}
    return[...m.values()];
  }
  announce(){this.room?.presence({sala:this.game?{id:this.game.name,n:this.nick,h:this.isHost?1:0}:null}).catch(()=>{})}
  async enter(id,d){
    const g=await(this.p2p?this.room.join(id,!id):this.room.join(id??'s-'+rid()));
    this.game=g;this.noHost=Date.now();this.clean();
    g.onPeers(()=>this.tick(),()=>{if(this.game===g){this.game=null;this.announce();this.on('cortada')}});
    await g.presence({n:this.nick,d,go:null,r:null,h:id?null:1,...this.mio});this.announce();this.tick();
  }
  get code(){return this.p2p&&this.game?this.game.name.slice(2).toUpperCase():''}
  leave(){const g=this.game;this.game=null;g?.leave().catch(()=>{});this.announce();this.on()}
  members(){return(this.game?.peers()??[]).filter(p=>p.kind==='viewer').map(p=>({id:p.peer,me:p.sameTab,h:p.presence.h===1,n:name(p.presence.n),d:dist(p.presence.d),go:p.presence.go,ord:p.presence.ord,res:p.presence.res,look:limpia(p.presence.p),pj:PJ[p.presence.pj]?p.presence.pj:0,rc:p.presence.rc,q:num(p.presence.q,0,1e14),e:p.presence.e,r:race(p.presence.r)}))}
  // orden de la sala, igual en todas las pantallas: el que fijó el anfitrión y al final los recién llegados
  order(){const M=this.members(),o=M.filter(m=>m.h).sort((a,b)=>a.id<b.id?-1:1)[0]?.ord,k=m=>{const i=Array.isArray(o)?o.indexOf(m.id):-1;return i<0?1e3:i};
    return M.sort((a,b)=>k(a)-k(b)||b.h-a.h||(a.id<b.id?-1:1))}
  move(id,s){const l=this.order().map(m=>m.id),i=l.indexOf(id),j=i+s;if(!this.isHost||i<0||j<0||j>=l.length)return;[l[i],l[j]]=[l[j],l[i]];this.game.presence({ord:l}).then(()=>this.tick()).catch(()=>{})}
  get host(){return this.members().filter(m=>m.h).sort((a,b)=>a.id<b.id?-1:1)[0]}
  get isHost(){return!!this.host?.me}
  tick(){
    if(!this.game)return;
    const M=this.members(),me=M.find(m=>m.me),h=this.host,was=this.wasHost;
    if(h){this.noHost=0;this.d=h.d;if(me?.h&&!h.me)this.game.presence({h:null}).catch(()=>{})}
    else{this.noHost||=Date.now(); // si el anfitrión se fue, hereda uno solo: el de menor etiqueta
      if(me&&Date.now()-this.noHost>2500&&M.every(m=>m.id>=me.id))this.game.presence({h:1,d:this.d??100}).catch(()=>{})}
    if(this.isHost!==was){this.wasHost=this.isHost;this.announce()}
    if(h?.me){const o=this.order().map(m=>m.id).join();if(o!==this.ordS&&M.length){this.ordS=o;this.game.presence({ord:o.split(',')}).catch(()=>{})}} // fija el orden de llegada
    if(h&&h.id!==this.hid){this.hid=h.id;this.sam=[];this.off=null;this.qSeen=0}
    if(h?.me){let ch=false;for(const m of M)if(!m.me&&m.q!=null&&this.echo[m.id]?.[0]!==m.q){this.echo[m.id]=[m.q,Math.round(clock()*10)/10];ch=true}
      if(ch){for(const k in this.echo)if(!M.some(m=>m.id===k))delete this.echo[k];this.game.presence({e:{...this.echo}}).catch(()=>{})}}
    else if(h&&me){const a=h.e?.[me.id],q=Array.isArray(a)?num(a[0],0,1e14):null,t=Array.isArray(a)?num(a[1],0,1e14):null;
      if(q&&t&&q===this.q&&q!==this.qSeen){this.qSeen=q;const n=clock(),rtt=n-q;this.sam.push([rtt,t-(q+rtt/2)]);if(this.sam.length>12)this.sam.shift();this.off=this.sam.reduce((x,y)=>y[0]<x[0]?y:x)[1]}}
    const g=h?.go;
    if(g&&typeof g.id==='string'&&!this.seen.has(g.id)&&Array.isArray(g.l)&&me){
      this.seen.add(g.id);const l=g.l.filter(x=>typeof x==='string').slice(0,MAX),nm=Array.isArray(g.n)?g.n:[],wait=num(g.m,2200,4200)??2900;
      this.last={id:g.id,l,d:dist(g.d)};this.res=null;this.fin={};this.firstAt=0;this.goAt=Date.now();
      // disparo a la misma hora para todos; sin medición de reloj, desde que llegó el aviso
      const left=h.me||this.off!=null?num((num(g.g,0,1e14)??0)-this.now(),-3000,4200):wait;
      if((l.includes(me.id)||l.length<MAX)&&left>-3000)this.on('largada',{...this.last,gun:performance.now()+left,at:Date.now(),names:Object.fromEntries(l.map((id,k)=>[id,name(nm[k])])),looks:Object.fromEntries(M.map(m=>[m.id,m.look])),me:me.id});
    }
    const L=this.last;
    if(L){
      for(const m of M)if(m.r?.i===L.id&&m.r.f&&L.l.includes(m.id)&&!this.fin[m.id]){this.fin[m.id]=[m.r.f,m.r.v]}
      const rs=h?.res;
      if(rs&&rs.id===L.id&&!this.res&&Array.isArray(rs.o)){
        const o=rs.o.filter(x=>Array.isArray(x)&&L.l.includes(x[0])).slice(0,MAX).map(x=>({id:x[0],t:num(x[1],.5,600),v:num(x[2],0,25)??9}));
        const w=Array.isArray(rs.w)&&L.l.includes(rs.w[0])?{id:rs.w[0],epico:rs.w[1]===1}:null;this.res={id:L.id,o,w};this.on('oficial',{...this.res,wait:num((num(rs.at,0,1e14)??0)-this.now(),0,2500)??0});
      }else if(h?.me&&!this.res&&rs?.id!==L.id){
        // en relevos manda el último corredor de cada equipo; sin uno de sus integrantes, el equipo no termina
        const k=LEGS[L.d]??1,T=[];for(let i=0;i+k<=L.l.length;i+=k)T.push(L.l.slice(i,i+k));
        const all=T.every(t=>this.fin[t[k-1]]||t.some(id=>!this.fin[id]&&!M.some(m=>m.id===id))),fst=T.some(t=>this.fin[t[k-1]]);if(!fst)this.firstAt=0;else this.firstAt||=Date.now();
        const late=this.firstAt&&Date.now()-this.firstAt>(k>1?60000:30000)||Date.now()-this.goAt>(k>1?240000:120000);
        if(all||late){const o=T.map(t=>t[k-1]).map(id=>[id,this.fin[id]?.[0]??null,this.fin[id]?.[1]??0]).sort((a,b)=>(a[1]??1e9)-(b[1]??1e9));
          this.game.presence({res:{id:L.id,at:clock()+1300,o,w:this.juez?.(L.d,o[0])??null}}).then(()=>this.tick()).catch(()=>{})}
      }
    }
    this.on();
  }
  get running(){return!!this.last&&!this.res}
  fire(d){const k=LEGS[d]??1,A=this.order().slice(0,MAX),M=A.slice(0,A.length-A.length%k),m=Math.round(2700+Math.random()*900);
    this.game.presence({d,res:null,go:{id:rid(),d,l:M.map(x=>x.id),n:M.map(x=>x.n),m,g:clock()+m}}).then(()=>this.tick()).catch(()=>{})}
  marcas(){return this.members().filter(m=>!m.me&&m.rc).map(m=>marcas(m.rc))}
  event(d){this.game?.presence({d}).catch(()=>{})}
  send(r){this.game?.presence({r}).catch(()=>{})}
  // apariencia y récords propios, que ven los demás en la sala
  soy(o){Object.assign(this.mio,o);this.game?.presence(o).catch(()=>{})}
  rename(n){this.nick=name(n);if(this.game){this.game.presence({n:this.nick}).catch(()=>{});this.announce()}}
}
