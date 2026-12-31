// Irbah en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* Compter ce qu'il reste : on tape ce qu'on voit en rayon ou au frigo, Irbah note la différence comme vendue (ou utilisée).
   Plus rapide que noter chaque sortie. Rien n'est noté avant le bouton du bas. Les dates les plus proches sortent d'abord, et une DLC dépassée ne compte jamais.
   Différent de l'inventaire, qui corrige le stock sans rien compter comme vendu. Reste(env) reçoit les outils d'app.js. */
const Reste=e=>{
const{esc,uni,pl,ic,I,net,toast,$}=e,S=()=>e.S(),u=()=>e.ff()?'used':'sold';
/* un produit = tous ses paquets encore bons, le plus urgent d'abord */
const produits=()=>{const G={};for(const l of S().lots){const k=net(l.n),g=G[k]??={k,n:l.n,L:[],q:0,mort:0};if(e.dead(l))g.mort+=l.q;else{g.L.push(l);g.q+=l.q}}
 return Object.values(G).filter(g=>g.q>0).map(g=>{g.L.sort((a,b)=>a.e.localeCompare(b.e));return g})};
/* le comptage en cours : { d: jour, q: { produit: [compté, noté à ce moment-là] } }. Trop vieux, il ne veut plus rien dire */
const cours=()=>{const s=S();if(s.cr&&s.cr.d<Argent.plus(e.now(),-1))delete s.cr;return s.cr?.q||{}};
/* une livraison arrivée depuis le comptage reste en stock : elle n'a pas été vendue */
const cible=g=>{const c=cours()[g.k];return c?c[0]+Math.max(0,g.q-c[1]):g.q},parti=g=>g.q-cible(g);
const bilan=P=>P.reduce((t,g)=>{const x=parti(g);if(x>0)t.moins+=x;else t.plus-=x;return t},{moins:0,plus:0});
const etat=g=>{const x=parti(g);return x>0?`<b class="g">${pl(x,u())}</b>`:x<0?`<span class="o">${-x} more than logged</span>`:`<span class="nw">logged ${g.q}</span>`};
const texte=t=>t.moins?`Log: ${pl(t.moins,u())}`:t.plus?'Correct the stock':'Log what’s gone';
const ligne=g=>`<li class="${cours()[g.k]?'fait':''}"><div><strong>${uni(g.n)}</strong><span class="s">${etat(g)}</span></div><div class="pas" data-rk="${g.L[0].id}"><button data-rv="-1" aria-label="One less">${ic(I.moins)}</button><input inputmode="numeric" pattern="[0-9]*" maxlength="5" enterkeyhint="next" aria-label="Left: ${esc(g.n)}" value="${cible(g)}"><button data-rv="1" aria-label="One more">${ic(I.plus)}</button></div></li>`;
const ecran=()=>{const s=S(),P=produits(),long=P.length>e.Ry.SEUIL,n=Object.keys(cours()).length,mort=s.lots.filter(e.dead).reduce((t,l)=>t+l.q,0);e.titre('How many are left?',`Count, and change the numbers. What’s missing is logged as ${u()}.`,'Stock');
 const jeter=mort?`<div class="ex"><p>${pl(mort,'past the date')}, not counted here: throw away.</p><button data-do="traiter">See</button></div>`:'';if(!P.length)return jeter||'<p class="s rien">Nothing to count: your stock is empty.</p>';
 // ce qui bouge le plus en premier : souvent, le reste n'a pas besoin d'être compté
 const Y=Argent.rythmes(s,e.now()),V=P.length>8?P.filter(g=>Y[g.k]?.q>0).sort((a,b)=>Y[b.k].q-Y[a.k].q).slice(0,8):[],haut=V.length>2?V:[],ul=(t,L)=>L.length?`<h3>${t}</h3><ul class="inv">${L.map(ligne).join('')}</ul>`:'';
 const top=e.ff()?'What you use most':'What you sell most',nu=L=>L.length?`<ul class="inv">${L.map(ligne).join('')}</ul>`:'',par=r=>P.filter(g=>Argent.rayon(s,g.n)==r).sort((a,b)=>a.n.localeCompare(b.n));
 return jeter+(long?e.Ry.ecran({choix:[...(haut.length?[{k:'',t:top}]:[]),...Argent.rayons(s).filter(r=>P.some(g=>Argent.rayon(s,g.n)==r)).map(r=>({k:r,t:r}))],liste:k=>nu(k?par(k):haut),trouve:m=>nu(P.filter(g=>e.dans(g.n,m)))})
 :ul(top,haut)+Argent.rayons(s).map(r=>ul(r,P.filter(g=>!haut.includes(g)&&Argent.rayon(s,g.n)==r).sort((a,b)=>a.n.localeCompare(b.n)))).join(''))
 +`<button class="p large colle" data-rok>${texte(bilan(P))}</button><button class="t large" data-rz ${n?'':'hidden'}>Start again</button>`};
const compte=(i,v)=>{const d=i.closest('[data-rk]'),P=produits(),g=P.find(g=>g.L.some(l=>l.id==+d.dataset.rk));if(!g)return;const s=S();s.cr??={d:e.now(),q:{}};cours();s.cr??={d:e.now(),q:{}};s.cr.d=e.now();
 if(v==g.q)delete s.cr.q[g.k];else s.cr.q[g.k]=[v,g.q];if(!Object.keys(s.cr.q).length)delete s.cr;e.save();
 const li=d.closest('li');li.classList.toggle('fait',v!=g.q);li.querySelector('.s').innerHTML=etat(g);document.querySelector('[data-rok]').textContent=texte(bilan(P));document.querySelector('[data-rz]').hidden=!s.cr};
const saisie=i=>{if(i.value.trim()!=='')compte(i,Math.max(0,parseInt(i.value)||0))};
// champ laissé vide : on remet le nombre d'avant
const quitte=i=>{if(i.value.trim()==='')e.draw()};
const suivant=i=>{const L=[...document.querySelectorAll('[data-rk] input')],n=L[L.indexOf(i)+1];n?n.focus():i.blur()};
const valide=()=>{const P=produits().filter(parti),t=bilan(P);if(!P.length)return toast('Change at least one number.');const s=S(),annule=e.snap();
 for(const g of P){let x=parti(g);if(x<0){const l=g.L.at(-1);e.note('inv',l.n,-x,l.p,l.ex,l.ex?null:{l:l.id,w:-x});l.q-=x}else for(const l of g.L){if(x<1)break;const m=Math.min(x,l.q);e.agir(l,'ok',m);x-=m}}
 delete s.cr;document.activeElement?.blur();e.va('2');toast(t.moins?pl(t.moins,u())+(t.plus?`, and ${t.plus} extra corrected`:''):'Stock corrected',annule)};
const clic=(d,b)=>{if('rok'in d){valide();return true}if('rz'in d){delete S().cr;e.draw();scrollTo(0,0);return true}if(d.rv){const i=b.parentNode.querySelector('input');i.value=Math.max(0,Math.min(99999,(parseInt(i.value)||0)+ +d.rv));compte(i,+i.value);return true}return false};
return{ecran,clic,saisie,quitte,suivant}};
