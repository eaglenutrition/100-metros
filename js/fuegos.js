import*as THREE from'three';
// Fuegos artificiales: todo el vuelo se calcula en la tarjeta gráfica, así no cuesta cuadros
const B=20,P=80,H=5; // explosiones, chispas por explosión, puntos de estela
const TONO=['#ffd21f','#ff4fb0','#5ce1ff','#ffffff','#8dff5a','#ff7a3c','#b58cff'];
export function fuegos(){
  const n=B*P*H,g=new THREE.BufferGeometry(),pos=new Float32Array(n*3),vel=new Float32Array(n*3),dat=new Float32Array(n*3),col=new Float32Array(n*3);
  for(const[k,a]of[['position',pos],['vel',vel],['dat',dat],['col',col]])g.setAttribute(k,new THREE.BufferAttribute(a,3));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:-1},h:{value:800}},
    vertexShader:`uniform float t,h;attribute vec3 vel,dat,col;varying vec4 c;
      void main(){float a=t-dat.x-dat.y*.05,L=dat.z;vec3 p=position;
        if(a<0.||a>L||t<0.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
        p+=vel*(1.-exp(-1.9*a))/1.9;p.y-=1.6*a*a;vec4 q=modelViewMatrix*vec4(p,1.);
        float f=1.-a/L;c=vec4(mix(col,vec3(1.),smoothstep(.16,0.,a)),f*(1.-dat.y*.19)*(.75+.25*sin(a*38.+vel.x*9.)));
        gl_PointSize=max(1.5,h*(.5+.5*f)*(1.-dat.y*.13)/-q.z);gl_Position=projectionMatrix*q;}`,
    fragmentShader:`varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float k=pow(1.-d,1.6);gl_FragColor=vec4(c.rgb*(1.+k),c.a*k);}`});
  const o=new THREE.Points(g,m);o.frustumCulled=false;o.renderOrder=9;
  // lanza n explosiones frente a la cámara; devuelve los segundos en que revienta cada una
  o.lanza=(cam,cuantas,alto)=>{
    const dir=cam.getWorldDirection(new THREE.Vector3());dir.y=0;dir.normalize();const lado=new THREE.Vector3(-dir.z,0,dir.x),h=[],k=new THREE.Color(),wide=Math.min(1,cam.aspect/1.6);
    dat.fill(1e6);
    for(let b=0;b<cuantas;b++){
      const dist=46+Math.random()*26,x=(b%2?1:-1)*(.08+Math.random()*.42)*dist*wide,y=dist*(alto+Math.random()*alto*.75),t0=b<3?b*.14:.5+b*.24+Math.random()*.15;h.push(t0);
      const cx=cam.position.x+dir.x*dist+lado.x*x,cz=cam.position.z+dir.z*dist+lado.z*x,v=(11+Math.random()*6)*(alto>.2?1.4:1)*(.55+.45*wide);k.set(TONO[b%TONO.length]);
      for(let i=0;i<P;i++){
        const u=1-2*(i+.5)/P,s=Math.sqrt(1-u*u),a=i*2.39996,r=v*(.88+Math.random()*.2),L=1.5+Math.random()*.7;
        for(let e=0;e<H;e++){const j=((b*P+i)*H+e)*3;pos[j]=cx;pos[j+1]=y;pos[j+2]=cz;vel[j]=Math.cos(a)*s*r;vel[j+1]=u*r;vel[j+2]=Math.sin(a)*s*r;dat[j]=t0;dat[j+1]=e;dat[j+2]=L;col[j]=k.r;col[j+1]=k.g;col[j+2]=k.b}
      }
    }
    for(const k in g.attributes)g.attributes[k].needsUpdate=true;return h;
  };
  return o;
}
