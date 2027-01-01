// Récords de todos, en la base de datos de Pedro (Firebase Realtime Database, sin cuentas): cienmetros/v1/general y /personaje.
// La dirección la pone p2p.js; en la página de Claude no hay acceso a otros servidores y los récords se comparten solo en la sala.
const ve=async(r,o)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),10000);try{const q=await fetch(globalThis.NUBE+r,{...o,signal:c.signal});return q.ok?q:null}catch{return null}finally{clearTimeout(t)}};
export const nube={
  get hay(){return !!globalThis.NUBE},
  // todo lo guardado, o null si no se pudo leer
  async lee(){const q=await ve('.json',{cache:'no-store'});try{return q&&(await q.json()??{})}catch{return null}},
  // la base solo acepta una marca mejor que la guardada
  sube:(r,t,n)=>ve(`/${r}.json?print=silent`,{method:'PUT',body:JSON.stringify({t,n})})};
