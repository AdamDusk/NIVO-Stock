// Irbah en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* Noter plusieurs sorties d'un coup : on scanne à la suite, on vérifie la liste, on enregistre une seule fois.
   Ce n'est pas une caisse : rien n'est encaissé, on dit seulement au stock ce qui est parti. Les dates les plus proches sortent d'abord.
   Rien n'est noté avant « Tout noter ». Serie(env) reçoit les outils d'app.js. */
const Serie=e=>{
const{esc,uni,pl,ic,I,net,toast}=e,S=()=>e.S();let k='ok',L=[],r='';
const mort=l=>e.dead(l),lots=n=>S().lots.filter(l=>net(l.n)==net(n)&&!(k=='ok'&&mort(l))).sort((a,b)=>mort(b)-mort(a)||a.e.localeCompare(b.e)),reste=n=>lots(n).reduce((s,l)=>s+l.q,0);
const total=()=>L.reduce((s,x)=>s+x.q,0),mot=n=>k=='jet'?pl(n,'thrown away'):pl(n,e.ff()?'used':'sold');
/* un code lu : renvoie ce que le scanner affiche */
const lu=async c=>{const s=S();let n=s.codes[e.cle(c)];
 // code jamais vu, mais le produit est en stock sous exactement ce nom : on fait le lien
 if(!n){const p=await Produits.chercher(c).then(p=>p||Produits.enLigne(c)).catch(()=>null);const x=p&&e.complet(p.n,p.v,p.u),l=x&&s.lots.find(l=>net(l.n)==net(x)&&!l.ex);if(l){n=l.n;s.codes[e.cle(c)]=n;e.save()}else return{t:(x||'This code')+': not in your stock.',mal:1}}
 const q=reste(n);if(!q)return{t:k=='ok'&&s.lots.some(l=>net(l.n)==net(n))?n+': past its date, it has to be thrown away.':n+': no longer in stock.',mal:1};
 const x=L.find(x=>net(x.n)==net(n));if(x&&x.q>=q)return{t:`${n}: only ${q} left in Irbah.`,mal:1};if(x)x.q++;else L.push({n,q:1});return{t:`${n}: ${x?x.q:1}`,n:total()}};
const lance=g=>{if(g!=k){L=[];r=''}k=g;e.scanner(lu,{titre:g=='jet'?'Scan what you’re throwing away':e.ff()?'Scan what you’re using':'Scan what you’re selling',n:total(),fin:()=>{if(L.length)montre()}},g)};
const texte=n=>ic(I.code)+(n?`Back to my list (${n})`:'Scan one after another'),derriere=()=>{const b=document.querySelector('[data-serie]');if(b)b.innerHTML=texte(total())};
const montre=()=>{L=L.filter(x=>reste(x.n));derriere();if(L.length)e.montre({b:'serie',x:{}})};
const panneau=()=>`<h2 id="st" tabindex="-1">${mot(total())}?</h2><p class="s">Check the numbers. Nothing is logged yet.</p><ul class="srl">${L.map((x,i)=>`<li class="${x.q?'':'zero'}"><div><strong>${uni(x.n)}</strong><span class="s">${reste(x.n)} in stock</span></div><div class="pas"><button data-sq="-1" data-i="${i}" aria-label="One less">${ic(I.moins)}</button><input data-i="${i}" inputmode="numeric" maxlength="4" aria-label="Quantity: ${esc(x.n)}" value="${x.q}"><button data-sq="1" data-i="${i}" aria-label="One more">${ic(I.plus)}</button></div></li>`).join('')}</ul>
 ${k=='jet'?`<div class="sug cen" role="group" aria-label="Why">${Object.entries(Argent.RAISON).map(([v,t])=>`<button data-sr="${v}" aria-pressed="${r==v}">${t}</button>`).join('')}</div>`:''}<div class="act"><button class="p" data-sz="ok" ${total()?'':'disabled'}>Log it all</button><button class="one" data-sz="plus">Scan more</button></div><div class="bas"><button class="t x" data-sz="vide">Don’t log anything</button></div>`;
const maj=()=>{derriere();e.sh.querySelector('h2').textContent=mot(total())+'?';e.sh.querySelector('[data-sz=ok]').disabled=!total();e.sh.querySelectorAll('.srl li').forEach((li,i)=>li.classList.toggle('zero',!L[i].q))};
const regle=(i,v)=>{const m=reste(L[i].n);L[i].q=Math.max(0,Math.min(m,v));if(v>m)toast(`Only ${m} left in Irbah.`);maj();return L[i].q};
const saisie=t=>{if(t.dataset.i&&t.value!==''){const v=regle(+t.dataset.i,parseInt(t.value)||0);if(v!=t.value)t.value=v}};
const note=()=>{const n=total(),u=e.snap();if(!n)return;for(const x of L){let q=x.q;for(const l of lots(x.n)){if(q<1)break;const m=Math.min(q,l.q);e.agir(l,k,m,r);q-=m}}const t=mot(n),av=L,g=k;L=[];r='';e.close();e.va('3',{s:'stk'});toast(t,()=>{u();L=av;k=g})};
const clic=b=>{const d=b.dataset;if(d.sq){const i=+d.i;b.parentNode.querySelector('input').value=regle(i,L[i].q+ +d.sq)}if(d.sr){r=r==d.sr?'':d.sr;b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.sr==r))}
 if(d.sz=='ok')note();if(d.sz=='plus'){e.close();lance(k)}if(d.sz=='vide'){const av=L;L=[];e.close();e.draw();toast('Nothing was logged',()=>{L=av;montre()})}};
/* bouton en haut de « Qu'as-tu vendu ? » ; s'il reste une liste pas encore notée, on la rouvre */
const bouton=g=>{const n=g==k?total():0;return`<button class="p large gros sr" data-serie="${g}">${texte(n)}</button>`};
return{lance,bouton,ouvre:g=>g==k&&total()?montre():lance(g),panneau,clic,saisie,oubli:()=>{L=[];r=''}}};
