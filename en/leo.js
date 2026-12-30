// IRBAH en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* <leo-bot state="idle"> : la mascotte, réutilisable partout.
   États : idle, greeting, happy, thinking, speaking, warning, success, results.
   Léo est une marionnette : corps, tête, yeux, main et signes sont des pièces séparées et RIGIDES.
   Elles tournent et glissent autour de leurs articulations, elles ne sont jamais étirées.
   Pour passer à un vrai modèle 3D plus tard, seul ce fichier change. */
{
const POSE={idle:'parle',greeting:'accueil',happy:'pouce',thinking:'aide',speaking:'parle',warning:'alerte',success:'pouce',results:'bilan'};
// articulations mesurées sur les images (repère 1024) : cou, main (poignet), yeux, plus (signes), bloc = tête et corps d'une seule pièce
const G={"pouce":{"cou":[512.0,1075.2],"bloc":1,"yeux":[[416.4,561.6],[655.4,506.6]]},"accueil":{"main":[828.0,750.4],"cou":[574.3,751.8],"yeux":[[432.6,520.7],[659.1,490.7]]},"aide":{"plus":[798.4,180.2],"cou":[512.0,1075.2],"bloc":1,"yeux":[[367.6,465.5],[578.6,505.5]]},"bilan":{"plus":[882.6,302.3],"cou":[512.0,1075.2],"bloc":1,"yeux":[[431.5,484.1],[656.2,455.4]]},"alerte":{"plus":[826.8,243.2],"cou":[512.0,1075.2],"bloc":1,"yeux":[[440.9,492.2],[635.4,464.4]]},"parle":{"main":[764.2,859.7],"cou":[546.2,753.2],"yeux":[[436.7,524.5],[655.0,487.0]]},"icone":{"cou":[428.0,873.1],"yeux":[[413.9,648.4],[746.5,612.5]]}},N=1024;
const parts=p=>p=='icone'?['corps','tete','yeux']:G[p].bloc?['tete','yeux',...(G[p].plus?['plus']:[])]:['corps','tete','yeux','main'];
const css=document.createElement('style');css.textContent=`leo-bot{display:block;position:relative;aspect-ratio:1}leo-bot canvas,leo-bot img{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:contain}leo-bot>i{position:absolute;width:4%;aspect-ratio:1;border-radius:50%;background:#e8b565;left:50%;top:42%;opacity:0}`;document.head.append(css);
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;

/* --- carte graphique partagée --- */
const VS=`#version 300 es
in vec2 p;out vec2 u;uniform vec2 X;uniform vec4 A;uniform vec2 T;void main(){u=vec2(mix(X.x,X.y,p.x),p.y);vec2 q=mat2(A.xy,A.zw)*u+T;gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0,1);}`;
const FS=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D B;uniform float glow,al;
void main(){vec4 b=texture(B,u);float w=smoothstep(.12,.4,b.r-b.b)*smoothstep(.45,.9,b.r)*smoothstep(.33,.42,u.y);b.rgb=min(b.rgb*(1.+w*glow),b.a);o=b*al;}`;
let gl,cv,ctx,U={};const MAX=1024,TEX={},ALL=new Set();
const boot=()=>{gl=ctx;for(const k in TEX)delete TEX[k];const P=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(P,h)}
  gl.linkProgram(P);gl.useProgram(P);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(P,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  for(const n of['B','X','A','T','glow','al'])U[n]=gl.getUniformLocation(P,n);gl.uniform1i(U.B,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)};
try{cv=document.createElement('canvas');cv.width=cv.height=MAX;ctx=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false});
 if(ctx){boot();
  // le téléphone peut couper la carte graphique en arrière-plan : images fixes en attendant, puis l'animation repart
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;ALL.forEach(b=>b.plain())});
  cv.addEventListener('webglcontextrestored',()=>{try{boot();ALL.forEach(b=>b.wake())}catch(e){gl=null}})}
}catch(e){console.warn('Léo en image fixe :',e.message);gl=null}
const tex=async n=>{const r=await fetch(`img/${n}.webp`);if(!r.ok)throw Error(n);const url=URL.createObjectURL(await r.blob()),i=new Image();i.src=url;await i.decode();if(!gl)throw Error('carte graphique');const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);gl.generateMipmap(gl.TEXTURE_2D);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);URL.revokeObjectURL(url);return t};
const load=p=>TEX[p]??=Promise.all(parts(p).map(async k=>[k,await tex(p+'-'+k)])).then(t=>TEX[p]=Object.fromEntries(t)).catch(e=>{delete TEX[p];throw e});
const ready=p=>TEX[p]&&!TEX[p].then;

/* --- petites matrices : [a,b,c,d,x,y], toujours rotation + échelle égale + glissement --- */
const mul=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
const turn=([x,y],r,z=1,dx=0,dy=0)=>{x/=N;y/=N;const c=Math.cos(r)*z,s=Math.sin(r)*z;return[c,s,-s,c,x-c*x+s*y+dx,y-s*x-c*y+dy]};
const lid=([x,y],o,dx,dy)=>[1,0,0,o,dx,y/N*(1-o)+dy];
const quad=(t,m,al,glow=0,x0=0,x1=1)=>{gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform2f(U.X,x0,x1);gl.uniform4f(U.A,m[0],m[1],m[2],m[3]);gl.uniform2f(U.T,m[4],m[5]);gl.uniform1f(U.glow,glow);gl.uniform1f(U.al,al);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};

/* --- regard : Léo suit le doigt ou la souris --- */
let mx=0,my=0,mt=-1e9;for(const n of['pointermove','pointerdown'])addEventListener(n,e=>{mx=e.clientX;my=e.clientY;mt=performance.now()},{passive:true,capture:true});

/* --- une seule boucle pour tous les Léo visibles --- */
let raf=0,prev=0,wait=0;
const run=()=>{if(!raf&&!document.hidden){prev=performance.now();raf=requestAnimationFrame(tick)}};
const tick=n=>{raf=0;const dt=Math.max(0,Math.min(.05,(n-prev)/1000));prev=n;let any=false;for(const b of ALL)if(b.live&&!b.closest('[inert]')){b.step(dt);any=true}if(any)raf=requestAnimationFrame(tick);else if(ALL.size){clearTimeout(wait);wait=setTimeout(run,200)}};
document.addEventListener('visibilitychange',run);
// ressort : r = réponse en secondes, z = amorti
const S=(r,z=1)=>({x:0,v:0,go(t,dt){const w=2*Math.PI/r;for(let s=dt;s>1e-6;s-=.004){const h=Math.min(s,.004);this.v+=(-w*w*(this.x-t)-2*z*w*this.v)*h;this.x+=this.v*h}return this.x}});
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const bump=(k,a,b,f=.25)=>ease((k-a)/f)*ease((b-k)/f); // monte puis redescend en douceur
const SWAP=.1;

customElements.define('leo-bot',class extends HTMLElement{
 static observedAttributes=['state'];
 connectedCallback(){if(!this.c){this.setAttribute('role','img');if(!this.hasAttribute('aria-label'))this.setAttribute('aria-label','Leo');
   this.c=document.createElement('canvas');this.append(this.c);this.x2=this.c.getContext('2d');
   this.s={yaw:S(.5),pit:S(.5),roll:S(.55),hop:S(.3,.8),wave:S(.22),glow:S(.25),pop:S(.4,.7)};this.t=0;this.k=0;this.seed=Math.random()*9;this.bt=0;this.nb=1.5;this.mix=1}
  ALL.add(this);if(!gl)this.plain();this.io=new IntersectionObserver(e=>{this.live=e.at(-1).isIntersecting;if(this.live)run()});this.io.observe(this);
  this.ro=new ResizeObserver(()=>this.fit());this.ro.observe(this);this.pose()}
 disconnectedCallback(){ALL.delete(this);this.io.disconnect();this.ro.disconnect()}
 attributeChangedCallback(_,a,b){if(this.c&&a!==b)this.pose()}
 get state(){return this.getAttribute('state')||'idle'}set state(s){this.setAttribute('state',s)}
 // le dessin suit la taille affichée ; on redessine aussitôt pour ne jamais laisser une image vide
 fit(){const s=Math.min(MAX,Math.round(Math.min(this.clientWidth,this.clientHeight)*Math.min(3,devicePixelRatio||1)));if(s>0&&s!=this.c.width){this.c.width=this.c.height=s;this.last?this.paint(this.last):this.still()}}
 async pose(){const p=this.getAttribute('pose')||POSE[this.state]||'parle';this.want=p;this.k=0;
  if(this.flat){this.plain();return}
  try{if(gl)await load(p)}catch(e){if(this.want===p)this.plain();return}
  if(this.want!==p||!gl)return;
  if(!this.now)this.now=p;if(this.state=='success'&&!calm())this.party();this.still();run()}
 still(){if(calm()&&ready(this.want)&&gl){this.now=this.want;this.old=null;this.mix=1;this.paint({open:1,breath:0})}}
 // secours : images fixes empilées si la carte graphique n'est pas disponible
 plain(){this.flat=true;const p=this.want||'parle';this.querySelectorAll('img').forEach(i=>i.remove());this.c.style.display='none';this.insertAdjacentHTML('beforeend',parts(p).map(k=>`<img src="img/${p}-${k}.webp" alt="">`).join(''))}
 wake(){this.flat=false;this.now=this.old=null;this.mix=1;this.querySelectorAll('img').forEach(i=>i.remove());this.c.style.display='';this.pose()}
 party(){for(let i=0;i<10;i++){const s=document.createElement('i'),a=i*Math.PI/5,r=850+i%3*180;this.append(s);s.animate([{opacity:1,transform:'translate(-50%,-50%)'},{opacity:0,transform:`translate(${Math.cos(a)*r}%,${Math.sin(a)*r+200}%) scale(.3)`}],{duration:900,delay:220,easing:'cubic-bezier(.1,.7,.3,1)'}).onfinish=()=>s.remove()}}
 step(dt){if(!this.now||this.flat||calm()||!this.c.width||!gl)return;const s=this.s,sin=Math.sin;
  // changement de pose : une à la fois, yeux fermés, même place pour la tête
  if(this.mix<1)this.mix=Math.min(1,this.mix+dt/SWAP);
  if(this.mix>=1){this.old=null;if(this.want!==this.now&&ready(this.want)){this.old=this.now;this.now=this.want;this.mix=0;this.k=0;this.s.pop.x=0;this.s.pop.v=0;this.bt=this.t;this.nb=2+Math.random()*2}}
  this.t+=dt;this.k+=dt;const k=this.k,q=this.t+this.seed,st=this.state;
  // au repos : petits mouvements jamais identiques (angles en radians)
  let yaw=.35*sin(q*.7)+.2*sin(q*1.3),pit=.25*sin(q*.9),roll=.018*sin(q*.8)+.009*sin(q*1.7),hop=0,wave=.05*sin(q*1.4),glow=.12+.12*sin(q*1.8);
  if(performance.now()-mt<2500){const r=this.getBoundingClientRect(),f=v=>Math.max(-1,Math.min(1,v*2));yaw+=f((mx-r.x-r.width/2)/innerWidth)*1.3;pit+=f((my-r.y-r.height/2)/innerHeight)*1.1}
  if(st=='greeting'){const e=bump(k,.15,2.5,.35);wave+=.27*sin((k-.15)*10)*e;roll+=.04*sin((k-.15)*5)*e}
  if(st=='happy'){const e=bump(k,0,1.1);hop=Math.abs(sin(k*5.7))*.022*e;roll+=.03*sin(k*5.7)*e}
  if(st=='success'){const e=bump(k,0,1.5,.3);hop=Math.abs(sin(k*5.2))*.04*e;roll+=.025*sin(k*5.2)*e}
  if(st=='thinking'){roll+=.025*sin(k*1.8);yaw+=.7*sin(k*1.3);pit-=.7}
  if(st=='warning'){roll+=.03*sin(k*17)*bump(k,0,.75,.2)}
  if(st=='results'){hop=Math.abs(sin(k*5))*.014*bump(k,0,1.25)}
  if(st=='speaking'){const e=ease(k*3);roll+=.022*sin(k*3.1)*e;pit+=.35*sin(k*6.3)*e;yaw+=.4*sin(k*2.1)*e;hop=.004*(1+sin(k*6.3))*e;glow+=.18*(1+sin(k*7.3))*e;wave+=.13*sin(k*3.7)*e}
  s.yaw.go(yaw,dt);s.pit.go(pit,dt);s.roll.go(roll,dt);s.hop.go(hop,dt);s.wave.go(wave,dt);s.glow.go(glow,dt);s.pop.go(1,dt);
  // clignement : fermeture vive, ouverture plus douce, parfois double
  if(this.t>this.bt+this.nb){this.bt=this.t;this.nb=Math.random()<.2?.34:2+Math.random()*3}
  const b=this.t-this.bt,open=b<.07?1-ease(b/.07):b<.15?0:ease((b-.15)/.17);
  this.paint({open,breath:sin(q*1.7)})}
 paint(o){this.last=o;const z=this.c.width,x=this.x2;if(!z||!gl)return;x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.globalAlpha=1;x.clearRect(0,0,z,z);
  const m=ease(this.mix),put=(p,a)=>{if(!ready(p)||a<=0)return;this.draw(p,o,z);x.globalAlpha=a;x.drawImage(cv,0,MAX-z,z,z,0,0,z,z)};
  if(this.old&&m<1){put(this.old,1-m);x.globalCompositeOperation='lighter'}put(this.now,this.old?m:1);x.globalAlpha=1}
 // une pose = des pièces rigides empilées, chacune sur son articulation
 draw(p,{open,breath},z){const s=this.s,g=G[p],t=TEX[p];gl.viewport(0,0,z,z);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  const ic=p=='icone',glow=Math.max(0,s.glow.x)*(ic?.4:1),yx=s.yaw.x,py=s.pit.x,lift=-s.hop.x;
  const root=turn([N/2,N],s.roll.x*(ic?0:.12),1,0,ic?0:lift+breath*.0022);
  const head=mul(root,g.bloc?turn(g.cou,s.roll.x*.55,1,yx*.0018,py*.0012+breath*.0012):turn(g.cou,s.roll.x*(ic?1.1:1),1,yx*.003,py*.002+breath*.0016));
  if(t.corps)quad(t.corps,ic?[1,0,0,1,0,0]:root,1);
  quad(t.tete,head,1,glow);
  // les yeux glissent sur la visière et se ferment chacun sur leur centre. En petit (bouton du bas), jamais fermés : le visage paraîtrait éteint
  const mid=(g.yeux[0][0]+g.yeux[1][0])/2/N,o=ic?1:Math.max(.07,open),ex=yx*.006,ey=py*.005;
  quad(t.yeux,mul(head,lid(g.yeux[0],o,ex,ey)),1,0,0,mid);quad(t.yeux,mul(head,lid(g.yeux[1],o,ex,ey)),1,0,mid,1);
  if(t.main)quad(t.main,mul(root,turn(g.main,s.wave.x)),1);
  if(t.plus){const e=p===this.now?s.pop.x:1;quad(t.plus,mul(root,turn(g.plus,s.roll.x*1.5,(.6+.4*e)*(1+.03*breath),0,breath*.004)),Math.min(1,Math.max(0,e*1.4)))}}
});
}
