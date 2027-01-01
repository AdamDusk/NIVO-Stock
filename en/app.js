// Irbah en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* Irbah : écrans, règles de dates et actions. Tout est d'abord écrit sur l'appareil (localStorage), puis gardé en ligne par ligne.js quand on a un compte.
   Toute modification du stock passe par agir(), ajouter() ou corriger() : les règles de dates y sont vérifiées une seule fois. */
{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/ ([?!:»])/g,'\u00a0$1').replace(/« /g,'«\u00a0').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),uni=s=>esc(s).replace(/(\d) (?=(?:kg|g|cl|ml|L)\b)/g,'$1\u00a0'); // « 1 L » ne se coupe pas en deux lignes
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const eur=n=>Region.eur(n),pl=Region.pl;
const ic=p=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const I=Icones;

/* --- Dates : toujours la vraie date écrite, jamais un compte à rebours --- */
const day=n=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+n);return d};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const at=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
// demandés des milliers de fois par écran : gardés jusqu'à minuit
let deb=0,fin=0,auj='',vus={};const frais=()=>{const t=Date.now();if(t>=deb&&t<fin)return;const d=new Date();d.setHours(0,0,0,0);deb=+d;d.setDate(d.getDate()+1);fin=+d;auj=iso(day(0));vus={}};
const jours=s=>{frais();return vus[s]??=Math.round((at(s)-day(0))/864e5)},now=()=>{frais();return auj};
const isDate=v=>/^\d{4}-\d\d-\d\d$/.test(v||'')&&!isNaN(at(v))&&iso(at(v))==v;
const fd=s=>at(s).toLocaleDateString(Region.loc,{day:'numeric',month:'long',...(Math.abs(jours(s))>300?{year:'numeric'}:{})});
const prix=v=>{const t=Region.nb(v);if(!/^\d{1,7}([.,]\d{1,3})?$/.test(t))return null;const n=parseFloat(t.replace(',','.'));return n>0?Math.round(n*100)/100:null};
const UNITES=Region.us?['oz','lb','fl oz','pints','g','ml','L']:['g','kg','ml','L','pints'],TOUTES=['g','kg','ml','cl','L','oz','lb','fl oz','pints'];
const couper=n=>{const m=n.trim().match(/^(.*\S)\s+(\d+(?:[.,]\d+)?)\s?(kg|g|ml|cl|l|fl oz|oz|lb|pints)$/i);return m&&!/[\s\d][×x*]$/.test(m[1])?{b:m[1],v:m[2],u:TOUTES.find(u=>u.toLowerCase()==m[3].toLowerCase())}:{b:n.trim(),v:'',u:''}};
const complet=(n,v='',u='')=>{const c=couper(n);v=String(v).trim();if(v){c.v=v;c.u=u}return c.b&&c.v?`${c.b} ${c.v} ${c.u}`:c.b};
const poidsFaux=(v,u)=>{v=String(v||'').trim();return!v?'':!/^\d{1,5}([.,]\d{1,3})?$/.test(v)||!(parseFloat(v.replace(',','.'))>0)?'That weight isn’t clear. Type 250 or 1.5, for example.':!u?'Choose the unit: g, kg, ml, cl or L.':''};
const net=Argent.net,plats=new Map(),plat=s=>{let r=plats.get(s);if(!r){const t=net(s).replace(/['’]/g,'').replace(/[-.,]/g,' ');r=[t,t.replace(/ /g,''),t.split(/\s+/)];if(plats.size>5e3)plats.clear();plats.set(s,r)}return r}, // gardé en mémoire : relu à chaque lettre tapée
 dans=(n,q)=>{const[t,c]=plat(n),[,y,M]=plat(q);return M.every(m=>t.includes(m))||y.length>4&&c.includes(y)}, // chaque mot tapé, dans n'importe quel ordre, collé ou non : « coca 33 » et « cocacola » trouvent « Coca-Cola 33 cl »
 fine=h=>h.replace(/« /g,'«\u00a0').replace(/ »/g,'»'), // les guillemets ne restent jamais seuls en bout de ligne
 lisible=s=>s.replace(/\u00a0/g,' '); // l'affichage met des espaces insécables, les données jamais

/* --- Données --- */
const KEY='nivo-apercu-1';
// ceux du métier (metiers.js). Toujours signalés à l'écran et retirables d'un geste
const exemples=t=>Metiers.de(t).ex.map(x=>({id:uid(),n:x[0],t:x[1],e:iso(day(x[2])),q:x[3],p:x[4],ex:1}));
const fresh=()=>({v:2,day:now(),nid:1000,step:0,a:{},draft:'',done:0,lots:[],hist:[],out:[],buy:[],min:{},cat:{},codes:{},mem:[],h:[],note:'',form:null,per:'j',rec:{},tk:{},dep:[],rep:[],fou:[],ach:[],cde:[],inv:[],cpt:null,cpr:null,ray:{},pv:{},fic:[],sauve:'',semv:'',tva:null});
// données illisibles : elles sont mises de côté telles quelles, jamais écrasées par un Irbah vide
let S;{const t=(()=>{try{return localStorage.getItem(KEY)}catch{}})();if(t)try{S=Memoire.ouvre(t)}catch{try{localStorage.setItem(KEY+'-abime',t)}catch{}}}
const uid=()=>++S.nid;
if(!S||!S.a)S=fresh();
else if(S.v!==2){ // ancienne version : on garde tout, les « jours restants » deviennent de vraies dates
 try{localStorage.setItem(KEY+'-avant',JSON.stringify(S))}catch{}
 const o=S,b=new Date(o.day);b.setHours(12,0,0,0);const d0=isNaN(b)?day(0):b,j=n=>{const d=new Date(d0);d.setDate(d.getDate()+n);return iso(d)};
 S={...fresh(),step:o.step||0,a:o.a,done:o.done?1:0,buy:o.buy||[],mem:o.mem||[],h:o.h||[],day:iso(d0)};
 S.lots=(o.lots||[]).map(l=>({id:uid(),n:l.n,t:l.t,e:j(l.d),q:l.q,p:l.p??null,...(l.r?{r:1}:{}),...(l.id<20?{ex:1}:{})}));
 if(o.sv)S.hist.push({d:S.day,k:'ok',n:'',q:0,v:o.sv});if(o.ls)S.hist.push({d:S.day,k:'jet',n:'',q:0,v:o.ls})}
S={...fresh(),...S};if(S.form?.o==1)S.form.o=0;
let plein=false;const save=()=>{try{localStorage.setItem(KEY,Memoire.ferme(S));plein=false}catch{if(!plein&&S.done){plein=true;setTimeout(()=>toast('Careful: this phone can’t save anything.'))}}Ligne.bientot()};
// nouveau jour : les exemples suivent le calendrier pour rester parlants, les vrais produits ne bougent pas
const jour=()=>{const n=now();if(S.day===n)return;const k=-jours(S.day);if(k>0)for(const l of S.lots)if(l.ex){const d=at(l.e);d.setDate(d.getDate()+k);l.e=iso(d)}S.day=n;reveil();save()};
// dépenses qui reviennent chaque mois, et vieux mouvements regroupés sans perdre un seul total
const reveil=()=>{Argent.mensuelles(S,now(),uid);Argent.tasser(S,now())};
// employé : l'appli n'a reçu aucun montant (c'est la base qui décide), elle cache donc les écrans d'argent
const emp=()=>S.role=='employe',RESERVE=['argent','depense','recette','achat','depenses','factures','fourn','hausse','marge','prix','sauve','tva','moi','equipe','partage','exemples','ventes','relie','fiches','gain','invendu'],peut=k=>!emp()||!RESERVE.includes(k),patron=()=>toast('Only the owner can see that.');
// ff : le commerce cuisine (fast-food, restaurant, boulangerie…), il utilise ses produits. Sinon il les revend
const ff=()=>Metiers.cuisine(S.a.type),metier=()=>Metiers.de(S.a.type),USE=()=>ff()?'Used':'Sold';

/* --- Règles de dates --- */
const left=l=>jours(l.e),dead=l=>l.t=='DLC'&&left(l)<0,old=l=>l.t=='DDM'&&left(l)<0&&!l.ok;
const when=l=>{const d=left(l);return dead(l)?['r','Past its date']:old(l)?['o','To check']:d<0?['o','Checked']:d==0?['r','Last day']:d>3?['g',fd(l.e)]:['o',d==1?'Tomorrow':'In '+d+' days']};
const rang=l=>dead(l)?0:old(l)?3:left(l)==0?1:2;
const todo=()=>S.lots.filter(l=>left(l)<=3&&!l.ok).sort((a,b)=>rang(a)-rang(b)||left(a)-left(b));
const manque=(n,t,e)=>!n?'The name is missing.':!t?'Choose what’s written on the pack.':!isDate(e)?'The date is missing.':'';

/* --- Stock : les trois seules portes d'entrée --- */
const note=(k,n,q,p,ex,o)=>{S.hist.push({d:now(),k,n,q,v:p==null?null:Math.round(q*p*100)/100,...(ex?{ex:1}:{}),...o})};
const lien=(l,w)=>l.ex?{}:{l:l.id,w}; // le lot touché et ce que ça change à son stock, pour la mise en ligne
const connu=(n,t,p,f)=>{const c=S.cat[net(n)];f??=c?.f;S.cat[net(n)]={n,t,p:p??c?.p??null,...(f?{f}:{})}};
const agir=(l,k,q,r,d)=>{const q0=l.q,at=k=='ok'&&Resultat.aTemps(S,l,d||now()); // d = le jour de la vente, quand elle vient du fichier de la caisse
 // ok = vendu/utilisé, jet = jeté, rem = remisé, plein = remise enlevée, ver = vérifié, sup = supprimé
 if(dead(l)&&!['jet','sup'].includes(k))throw Error('Past its use-by date: the only possible action is “jete”.');
 q=Math.max(1,Math.min(l.q,q));
 if(k=='rem')l.r=1;else if(k=='plein')delete l.r;else if(k=='ver')l.ok=1;
 else{l.q=k=='sup'?0:l.q-q;if(l.q<1){S.lots=S.lots.filter(x=>x!=l);connu(l.n,l.t,l.p);if(k=='ok'&&!S.lots.some(x=>net(x.n)==net(l.n))&&!S.out.includes(l.n)&&S.min[net(l.n)]!==0)S.out.push(l.n)}}
 if(k!='plein'){r=k=='jet'?r||(left(l)<=0?'date':''):k=='ok'&&at?l.r?'remise':'date':'';note(k,l.n,k=='sup'?0:q,l.p,l.ex,{...(d?{d}:{}),...(r?{r}:{}),...lien(l,l.q-q0)})}};
const ajouter=(n,t,e,q,p,f)=>{n=complet(n);const m=manque(n,t,e)||(t=='DLC'&&jours(e)<0?'This date has passed: this product must not go on sale.':'');if(m)return m;
 p??=S.cat[net(n)]?.p??null;const s=S.lots.find(l=>net(l.n)==net(n)&&l.t==t&&l.e==e&&l.p===p&&!l.r&&!l.ex);
 const z=s||{id:uid(),n,t,e,q:0,p};z.q+=q;if(!s)S.lots.push(z);
 connu(n,t,p,f);note('add',n,q,p,0,{...(f?{f}:{}),...lien(z,q)});S.out=S.out.filter(x=>net(x)!=net(n));S.buy=S.buy.filter(x=>net(x)!=net(n));return''};
const cle=c=>c.length==13&&c[0]=='2'?c.slice(0,7):c;
const corriger=(l,c)=>{const m=manque(c.n,c.t,c.e);if(m)return m;if(c.e!=l.e||c.t!=l.t)delete l.ok;if(net(c.n)!=net(l.n)&&!S.lots.some(x=>x!=l&&net(x.n)==net(l.n)))for(const o of[S.pv,S.ray,S.min]){const a=net(l.n),b=net(c.n);if(a in o){o[b]??=o[a];delete o[a]}}if(net(c.n)!=net(l.n)&&!S.lots.some(x=>x!=l&&net(x.n)==net(l.n)))Fiches.renomme(S,l.n,c.n);if(c.n!=l.n)for(const k in S.codes)if(net(S.codes[k])==net(l.n)&&!S.lots.some(x=>x!=l&&net(x.n)==net(l.n)))S.codes[k]=c.n;const w=c.q-l.q;Object.assign(l,c);connu(c.n,c.t,c.p);note('cor',c.n,c.q,null,l.ex,lien(l,w));return''};
const veut=n=>{if(!S.buy.some(x=>net(x)==net(n)))S.buy.push(n);S.out=S.out.filter(x=>net(x)!=net(n))};
let gel=0;const snap=()=>{const K=['lots','hist','out','buy','min','cat','form','codes','rec','dep','rep','fou','ach','cde','inv','cpt','cpr','cr','ray','pv','tk','tkon','fic'],w=JSON.stringify(K.map(k=>k=='hist'?Memoire.serre(S.hist):S[k])),cu=S.cu;gel=Date.now()+5500;return()=>{gel=0;if(S.cu!==cu)return toast('Too late to undo: it’s already online.');JSON.parse(w).forEach((v,i)=>S[K[i]]=K[i]=='hist'?Memoire.deplie(v):v);draw()}};

/* --- Presque fini : seuil réglable produit par produit --- */
const seuil=n=>S.min[net(n)]??(ff()?1:2);
const bas=()=>{const g={};for(const l of S.lots)if(!dead(l))(g[net(l.n)]??={n:l.n,q:0,id:l.id}).q+=l.q;
 return[...S.out.map(n=>({n,q:0})),...Object.values(g).filter(x=>x.q<=seuil(x.n)).sort((a,b)=>a.q-b.q)].filter(x=>!S.buy.some(b=>net(b)==net(x.n)))};

/* --- Chiffres : seulement ce qui a été noté --- */
const stats=(a,b)=>{const r={vq:0,sq:0,sv:0,jq:0,jv:0,av:0,aq:0,n:0,sans:0,V:{},J:{},R:{}};for(const h of S.hist){if(h.d<a||h.d>b)continue;if(h.k=='add'){r.av+=h.v||0;r.aq+=h.q;continue}const j=h.k=='jet';if(!j&&h.k!='ok')continue;r.n++;if(h.v==null)r.sans++;
  if(j){r.jq+=h.q;r.jv+=h.v||0;if(h.r){const x=r.R[h.r]??={q:0,v:0};x.q+=h.q;x.v+=h.v||0}}else{r.vq+=h.q;if(h.r){r.sq+=h.q;r.sv+=h.v||0}}if(h.n){const m=j?r.J:r.V,x=m[h.n]??={n:h.n,q:0,v:0};x.q+=h.q;x.v+=h.v||0}}
 r.V=Object.values(r.V).sort((x,y)=>y.q-x.q);r.J=Object.values(r.J).sort((x,y)=>y.v-x.v||y.q-x.q);return r};
const J=n=>iso(day(n)),PER={j:['Today','hier'],s:['7 days','the 7 days before'],m:['This month','the same point last month']};
const periode=p=>{const d=day(0);if(p=='j')return[[J(0),J(0)],[J(-1),J(-1)]];if(p=='s')return[[J(-6),J(0)],[J(-13),J(-7)]];
 const y=d.getFullYear(),m=d.getMonth(),f=new Date(y,m,0).getDate();return[[iso(new Date(y,m,1,12)),J(0)],[iso(new Date(y,m-1,1,12)),iso(new Date(y,m-1,Math.min(d.getDate(),f),12))]]};

/* --- Rencontre avec Léo : textes écrits à l'avance, sans IA --- */
const NEED={jeter:['Waste less','We’ll get there together. Every morning, I show you what needs to go first.'],dates:['Stop missing dates','You can leave that to me. I keep an eye on the dates you give me, and I warn you in time.'],stock:['Know what I have left','We’ll get a clear picture. Add your products bit by bit, and I’ll keep count with you.'],tout:['A bit of everything','Works for me! We’ll start with the dates and go at your pace.']};
const TYPE=Metiers.noms;
const Q=[
{k:'nom',pose:'greeting',say:()=>['Hi, I’m Leo!','I’m here to give you a hand, every day. What’s your name?'],ph:'Your first name',ac:'given-name'},
{k:'shop',pose:'happy',say:a=>[(a.nom?`Nice to meet you, ${a.nom}!`:'No problem!')+' And what’s your business called?'],ph:'Your business name',ac:'organization'},
{k:'type',pose:'speaking',say:a=>[(a.shop?`“${a.shop}”, I like it!`:'We’ll sort that out later.')+' What kind of business is it?'],o:TYPE},
{k:'need',pose:'thinking',say:()=>['Got it. You already have enough on your plate. Where should I start?'],o:Object.fromEntries(Object.entries(NEED).map(([k,v])=>[k,v[0]]))},
{k:'fin',pose:'success',say:a=>[NEED[a.need][1],S.lots.length?'Your stock is still here. Shall we carry on?':'Shall we start with one product from your shelf? It takes a few seconds.']}];
const shown=(q,v)=>v?(q.o?q.o[v]:v):'Skip';
let tick=0;
const talk=live=>{const me=++tick,q=Q[S.step];
 $('back').style.visibility=S.step?'':'hidden';
 $('dots').innerHTML=Q.slice(0,4).map((_,i)=>`<i class="${i<S.step?'on':''}"></i>`).join('');
 $('leo').state=q.pose;
 const b=(c,t,n)=>`<p class="${c}${n?' new':''}">${esc(t)}</p>`;
 $('log').innerHTML=Q.slice(0,S.step).map((x,i)=>x.say(S.a).map(t=>b('l',t)).join('')+b('m',shown(x,S.a[x.k]),live&&i==S.step-1)).join('');
 const down=()=>$('log').scrollTop=1e6;down();
 q.say(S.a).forEach((t,i)=>{const go=()=>{if(me==tick){$('log').insertAdjacentHTML('beforeend',b('l',t,live));down()}};live&&!calm()?setTimeout(go,220+i*420):go()});
 $('ans').className=q.k=='type'?'two dix':'';$('hi').classList.toggle('dix',q.k=='type');
 $('ans').innerHTML=q.o?Object.entries(q.o).map(([k,t])=>`<button type="button" data-v="${k}">${t}</button>`).join(''):q.ph?`<input id="txt" aria-label="${q.ph}" placeholder="${q.ph}" maxlength="40" autocomplete="${q.ac}" autocapitalize="words" enterkeyhint="next" value="${esc(S.draft||S.a[q.k]||'')}"><button class="p">Continue</button><button type="button" class="t" data-v="">Skip</button>${!S.step&&Compte.actif&&Compte.mail()&&!S.com?'<button type="button" class="t" data-v="!equipe">I have a team code</button>':''}`
  :S.lots.length?'<button type="button" class="p" data-v="voir">See my day</button>':'<button type="button" class="p" data-v="mien">Add my first product</button><button type="button" data-v="ex">Try it with examples</button>';down()}; // les réponses viennent de prendre leur place : la question reste visible
const answer=v=>{if(v=='!equipe')return Compte.rejoindre();const q=Q[S.step];if(q.k=='fin'){S.done=1;tab='0';if(v=='ex')S.lots=exemples(S.a.type);if(v=='mien')tab='1';save();draw();leave();plan();return}S.a[q.k]=v;S.draft='';S.step++;save();talk(true)};
const leave=()=>{const h=$('hi');h.animate(calm()?[{opacity:1},{opacity:0}]:[{transform:'none',opacity:1},{transform:'translateY(-100%)',opacity:1}],{duration:calm()?200:480,easing:'cubic-bezier(.3,.8,.2,1)'}).onfinish=()=>h.hidden=true;inerte(false);scrollTo(0,0)};
const inerte=b=>{$('app').inert=b;document.querySelector('nav').inert=b};
const rencontre=()=>{clearTimeout(nt);$('note').hidden=true;$('hi').hidden=false;inerte(true);talk(true)};
$('ans').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b)answer(b.dataset.v)});
$('ans').addEventListener('submit',e=>{e.preventDefault();const t=$('txt');if(t)answer(t.value.trim())});
$('ans').addEventListener('input',e=>{S.draft=e.target.value;save()});
$('back').onclick=()=>{S.step--;S.draft='';save();talk(false)};

/* --- Petit mot de Léo : un seul par jour, seulement pour un vrai produit presque fini --- */
let nt;const busy=()=>cur||!$('hi').hidden||!$('chat').hidden||!$('toast').hidden||tab!='0'||document.activeElement?.matches('input');
const plan=()=>{clearTimeout(nt);if(!S.done||S.note===now()||!bas().length)return;nt=setTimeout(()=>{if(busy())return plan();const x=bas()[0];if(!x)return;S.note=now();save();
 $('note').innerHTML=`<leo-bot state="warning"></leo-bot><p>${x.q?`You only have ${x.q} × ${esc(x.n)} left.`:`You’re out of ${esc(x.n)}.`}</p><div><button class="p" data-n="buy">To reorder</button>${x.q?'<button data-n="fix">Correct the stock</button>':'<button data-n="add">Add to stock</button>'}<button class="t" data-n="">Later</button></div>`;$('note').x=x;$('note').hidden=false},4500)};
$('note').onclick=e=>{const b=e.target.closest('button');if(!b)return;const x=$('note').x,k=b.dataset.n;$('note').hidden=true;if(k=='buy')noter(x.n);if(k=='fix')open(x.id,1);if(k=='add')remplir(x.n)};
const noter=n=>{const u=snap();veut(n);draw();toast(n+': added to your reorder list',u)};

/* --- Écrans --- */
let tab='0',sub='',filtre='',cherche='',choix='',ray='',montres=100,mrq='',tout={};
// une ligne du stock : le nombre dans sa colonne, puis le produit et son format, puis la date
const ligne=(l,ed)=>{const w=when(l),c=couper(l.n),nom=c.v?c.b:l.n;return`<li data-l="${l.id}" class="lot">${ed&&B.grand()&&!choix?B.coche(l):''}<button data-id="${l.id}" aria-label="${esc(l.n)}, ${l.q} in stock, ${w[1]}"><b class="nb">${l.q}</b><span><strong>${esc(nom)}</strong><span class="s">${[c.v?`<span class="fmt">${esc(c.v)} ${c.u}</span>`:'',l.r?'<span class="tag">−30%</span>':'',ed&&B.grand()&&B.vedette(l.n)?'<span class="vd">Best seller</span>':'',ed&&l.p==null&&!emp()?'no price':''].filter(Boolean).join(' ')}</span></span>${ed&&B.grand()?B.cellules(l):''}<em class="${w[0]}">${w[1]}</em>${ic(I.go)}</button></li>`};
const cols='<div class="cols" aria-hidden="true"><span>Stock</span><span>Product</span><span>Date</span></div>';
// à l'accueil, 5 lignes par groupe quand il y en a beaucoup : le nombre est écrit, et un bouton montre le reste
const rows=(t,L)=>{const n=L.length>7&&!tout[t]?5:L.length;return L.length?`<h4>${t}${n<L.length?` · ${L.length}`:''}</h4>${cols}<ul>${L.slice(0,n).map(l=>ligne(l)).join('')}</ul>${n<L.length?`<button class="t large" data-tout="${t}">See all ${L.length}</button>`:''}`:''};
const deux=(attr,n,s,cta,a2)=>`<li class="d"><button ${attr}><span><strong>${esc(n)}</strong><span class="s">${s}</span></span></button><button class="mini" ${a2}>${cta}</button></li>`;
const rowsBas=L=>L.map(x=>deux(`data-bas="${esc(x.n)}"`,x.n,x.q?`<span class="o">Only ${x.q} left</span>`:'<span class="r">Out of stock</span>','To reorder',`data-veut="${esc(x.n)}” aria-label="Add ${esc(x.n)} to the reorder list”`)).join('');
const vide=(pose,t,s,b)=>`<div class="vide"><leo-bot state="${pose}"></leo-bot><h2>${t}</h2><p class="s">${s}</p>${b}</div>`;
const carte=(F,su)=>{const reste=[!F.v&&'the weight',!F.t&&'what’s written on the pack',!F.e&&'the date'].filter(Boolean);
 const[t,x,b,k]=su||F.o==2?[su?complet(F.n,F.v,F.u):'Product found',(su?'Product recognised. ':'')+(F.e?'Check it, then add it to stock.':`Check it. Still needed: ${reste.length>1?reste.slice(0,-1).join(', ')+' and '+reste.at(-1):reste[0]}.`),'That’s not it','pasca']:F.o==1?['Looking up the product…','Code '+F.c]:F.o==3?['The search didn’t work','Check your connection, or type the name.','Try again','rechercher']:F.o==5?['Brand recognised','Complete the name once and I’ll remember it.','That’s not it','pasca']:['Code read, unknown product',`Code ${F.c}. Name it once and I’ll remember it.`,'Remove','pasca'];
 return`<div class="ex vu" role="status"><p><b>${esc(t)}</b><br><span class="s">${esc(x)}</span></p>${b?`<button type="button" data-do="${k}">${b}</button>`:''}</div>`};
const V={
0(){const a=S.a,L=todo(),ok=L.filter(l=>!dead(l)),px=ok.filter(l=>l.p!=null),v=px.reduce((s,l)=>s+l.q*l.p,0),fait=new Set(S.hist.filter(h=>h.d==now()&&['ok','jet','rem','ver'].includes(h.k)).map(h=>h.n)).size,BA=bas().filter(x=>!L.some(l=>net(l.n)==net(x.n)));
 $('hello').textContent='Hello'+(a.nom?' '+a.nom:'');$('where').innerHTML=(a.shop?`<span>${esc(a.shop)}</span><span class="pt"> · </span>`:'')+`<span>${day(0).toLocaleDateString(Region.loc,{weekday:'long',day:'numeric',month:'long'})}</span>`;
 $('act').innerHTML=S.lots.length||S.out.length?`<button class="neuf" data-do="ajout">${ic(I.plus)}Add</button>`:'';
 if(!S.lots.length&&!S.out.length){$('sum').hidden=true;return`<div class="a-vide">${vide('greeting','Your stock is empty','Add a first product with its date. I’ll warn you before it’s too late.','<button class="p" data-do="ajout">Add a product</button>'+(emp()?'':'<button data-do="exemples">Try it with examples</button>'))}<div>${B.premiers()}</div></div>`}
 const cta=`<button class="p" data-do="traiter">${fait?'Continue':'Start'}</button>`,deja=fait?` ${pl(fait,'product')} already done today.`:'';
 $('sum').hidden=false;$('sum').innerHTML=!L.length?`<b class="w">All done, well done!</b><p>Nothing expires in the next 3 days.</p><button data-do="bilan">${emp()?'See the activity':'See my report'}</button><leo-bot state="success"></leo-bot>`
  :px.length?`<b class="m" style="--c:${eur(v).length}">${eur(v)}</b><p class="un" style="--c:${('to save · '+pl(ok.length,'product')).length}">to save · ${pl(ok.length,'product')}<button id="quoi" data-do="quoi" aria-label="Where does this amount come from?">${ic(I.info)}</button></p>${px.length<ok.length||deja?`<p>${((px.length<ok.length?`${ok.length-px.length} without a price.`:'')+deja).trim()}</p>`:''}${cta}<leo-bot state="${L.some(dead)?'warning':'results'}"></leo-bot>`
  :`<b class="w">${pl(L.length,'product')} to ${ok.length?'deal with':'throw away'}</b><p>It won’t take long.${deja}</p>${cta}<leo-bot state="warning"></leo-bot>`;
 const rac=`<div class="a-rac"><div class="rac">${[['scan',I.code,'Scan'],['vente',ff()?I.utilise:I.vente,ff()?'Used':'Sale'],['perte',I.poub,'Waste'],emp()?['rachat',I.caddie,'To reorder']:['depense',I.carte,'Expense']].map(x=>`<button data-do="${x[0]}">${ic(x[1])}${x[2]}</button>`).join('')}</div></div>`,
 stats2=emp()?'':`<div class="a-stats"></div>`,ex=S.lots.some(l=>l.ex)?`<div class="ex"><p>Example products</p><button data-do="sansex">Use my own</button></div>`:'',nb=L.length+BA.length,
 // alertes de stock : les dates d'abord (c'est ce qui se perd), puis ce qui manque
 alertes=`<section class="a-g"><div class="tt"><h3>Stock alerts</h3>${nb?`<em>${nb}</em>`:''}<button class="lien" data-do="stock">All stock</button></div>${rows('To throw away',L.filter(dead))+rows('Last day',L.filter(l=>left(l)==0))+(rows('In the next 3 days',L.filter(l=>left(l)>0))||`<h4>In the next 3 days</h4><p class="carte s" id="rien3">${L.some(l=>left(l)==0)?'Nothing else to use in the next 3 days.':'Nothing to use up in the next 3 days.'}</p>`)+rows('To check',L.filter(old))}<h4>To reorder</h4>${BA.length?`<ul>${rowsBas(BA.slice(0,4))}</ul>${BA.length>4?`<button class="t large" data-do="basse">See all ${BA.length}</button>`:''}`:'<p class="carte s">Nothing is running out for now.</p>'}</section>`,sec=(c,h)=>h?`<section class="${c}">${h}</section>`:'',G2=B.grand();
 return`<div class="col-a">${rac}${G2?sec('a-cour',B.courbe())+sec('a-sem',B.semaine())+B.tableau()+sec('a-act',B.activite()):''}</div><div class="col-b">${stats2}${ex}${alertes}${G2?'':sec('a-sem',B.semaine())}${sec('a-d',B.conseils())}${G2?B.rayons():''}</div>${sec('a-kpi',B.chiffres())}`},
1(){const F=S.form={n:'',v:'',u:'',t:'',e:'',q:1,p:'',c:'',o:0,ts:0,fin:0,...S.form},n=S.hist.filter(h=>h.d==now()&&h.k=='add').length;$('hello').textContent='Add a product';$('where').textContent='The name, how many, the date. That’s it.';$('act').innerHTML='';if(!B.grand()){$('ret').hidden=false;$('ret').querySelector('span').textContent={2:'Stock',3:'Report',4:'Profile'}[dou]||'Home'}
 const su=S.codes[cle(F.c||'')];
 // produit déjà connu, au téléphone : la date passe en premier, c'est tout ce qu'il reste à mettre
 const connu=su&&!B.grand(),chaine=F.c&&S.serie&&n, // deuxième produit scanné : il remplit son stock, la caméra revient toute seule
 bNom=`<label for="fn">The product</label><input id="fn" maxlength="60" placeholder="e.g. ${metier().ph}" autocapitalize="sentences" enterkeyhint="next" value="${esc(F.n)}"><p class="s" id="mq"></p><div id="sug" class="sug"></div><p class="s" id="deja"></p>
 ${poids('f',F)}`,
 bNombre=`<label id="lq">How many?${metier().compte?` <span class="s">(${metier().compte})</span>`:''}</label>${pas('fq',F.q,1)}<div class="sug" role="group" aria-label="Common quantities">${[6,12,24].map(x=>`<button type="button" data-q="${x}">${x}</button>`).join('')}</div>`,
 bDate=`<label id="lt">What’s written on the pack</label>${mention(F.t)}<p class="s" id="ts">${dit(F)}</p>${metier().main?`<p class="s">${metier().main}</p>`:''}
 <label for="fet">The date</label>${Dateur.champ({id:'fe',e:F.e,fin:F.fin})}`,
 bPrix=`${emp()?'':`<label for="fp">Cost price per item <span class="s">(optional)</span></label><input id="fp" inputmode="decimal" placeholder="e.g. ${Region.px('0.95')}" value="${esc(F.p)}">${S.fou.length?`<label id="lf">Supplier <span class="s">(optional)</span></label><div class="sug fo" role="group" aria-labelledby="lf">${S.fou.map(f=>`<button type="button" data-fo="${f.id}" aria-pressed="${F.f==f.id}">${esc(f.n)}</button>`).join('')}</div>`:''}`}`;
 return`<div class="deux"><button class="large gros ${F.n?'':'p'}" id="bs" data-do="scan">${ic(I.code)}${F.c?'Scan another':S.serie&&n?'Scan next':'Scan'}</button><button class="gros" data-do="dicter" id="bv">${ic(I.mic)}Speak</button></div><form id="add" class="form" autocomplete="off">${F.c?carte(F,su):''}${connu?`<div class="fg"><div>${bDate+bNombre+bNom+bPrix}</div></div>`:`<div class="fg"><div>${bNom+bNombre}</div><div>${bDate+bPrix}</div></div>`}
 <div class="bas">${n?'<button type="button" class="t" data-do="stock">See my stock</button>':''}</div><p class="e" id="err" role="alert"></p><button class="${F.n?'p ':''}large colle" id="bo" value="${chaine?1:''}">${chaine?'Add and scan the next':'Add to stock'}</button>${chaine?'<button class="t large">Add and finish</button>':''}</form>${B.grand()?ajouts():''}`},
2(){B.prepare();if(sub=='cde')return B.commandes();if(sub=='inv')return G.inventaire();if(sub=='reste')return Rs.ecran();if(sub=='ventes')return Vt.ecran();if(sub=='mouv')return G.mouvements();const val=S.lots.reduce((s,l)=>s+l.q*(l.p||0),0),RY=Argent.rayons(S).filter(r=>S.lots.some(l=>Argent.rayon(S,l.n)==r));if(ray&&!RY.includes(ray))ray='';const BA=bas(),nd=B.nbDort(),sans=S.lots.filter(l=>l.p==null);if(filtre=='prix'&&!sans.length||filtre=='dort'&&!nd||filtre.startsWith('d:')&&!S.lots.some(l=>l.e==filtre.slice(2)))filtre='';
 $('hello').textContent=choix=='ok'?(ff()?'What did you use?':'What did you sell?'):choix=='jet'?'What did you throw away?':'Estimated stock';
 $('where').textContent=choix?(S.lots.some(l=>!l.ex)?'Scan, or tap the product.':'Tap the product.'):S.lots.length?`${pl(S.lots.reduce((s,l)=>s+l.q,0),'item')}${emp()?'':` · ${eur(val)} at cost price${sans.length?` (${sans.length} without a price)`:''}`}. ${Liaison.nom()?'Estimated stock.':'Not connected to the till.'}`:Liaison.nom()?'Estimated stock.':'Not connected to the till.';
 $('act').innerHTML=choix?'<button data-do="fin">Cancel</button>':S.lots.length||S.buy.length||S.out.length?`<button class="${filtre=='buy'?'':'p'}" data-do="ajout">Add</button>`:'';
 if(!S.lots.length&&!S.buy.length&&!S.out.length)return vide('thinking','Nothing in stock yet','Your products will show here, most urgent first.','<button class="p" data-do="ajout">Add a product</button>');
 return(choix?S.lots.some(l=>!l.ex)?Z.bouton(choix):'':`<div class="seg" role="group" aria-label="Filter">${[['','All'],['bas','Running low'+(BA.length?' '+BA.length:'')],['buy','To reorder'+(S.buy.length?' '+S.buy.length:'')],...(nd?[['dort','Not moving '+nd]]:[]),...(filtre=='prix'?[['prix','No price '+sans.length]]:[]),...(filtre.startsWith('d:')?[[filtre,'Date: '+fd(filtre.slice(2))]]:[])].map(x=>`<button data-f="${x[0]}" aria-pressed="${filtre==x[0]}">${x[1]}</button>`).join('')}</div>`)
 +(choix=='ok'&&S.lots.some(l=>!l.ex)?'<button class="large" data-do="reste">Count what’s left</button>'+(emp()?'':'<button class="large" data-do="ventes">I have my till’s file</button>'):choix=='jet'&&!emp()&&Fiches.mots(S)?.iv&&S.fic.some(f=>f.k!='d')?`<button class="large" data-do="invendu">${Fiches.mots(S).iv}</button>`:'')
 +(filtre=='buy'&&!choix?achats():filtre=='bas'&&!choix?(BA.length?`<ul class="haut">${rowsBas(BA)}</ul>`:'<p class="s rien">Nothing is running low. You’re all set.</p>')
 :`<div class="ligne"><input id="find" type="search" placeholder="Search for a product" aria-label="Search for a product" value="${esc(cherche)}"><button type="button" data-do="cherchescan" aria-label="Search by scanning">${ic(I.code)}</button></div>${RY.length>1?`<div class="defile" role="group" aria-label="Section">${['',...RY].map(r=>`<button data-ray="${r}" aria-pressed="${ray==r}">${r||'All sections'}</button>`).join('')}</div>`:''}${rangMarques()}<div id="found">${trouve()}</div>${choix||!S.lots.length?'':'<button class="large" data-do="reste">Count what’s left</button><div class="duo"><button data-s="inv">Do a stock count</button><button data-s="mouv">History</button></div><button class="large" data-do="commandes">Supplier orders</button>'}`)},
3(){if(emp())return G.mouvements(1);if(sub!='stk')return`${sub?'':SEG()}`+({rec:G.recettes,dep:G.depenses,ach:G.achats,marge:G.marges,gain:G.gains,fic:G.fiches}[sub]||G.argent)();const[A,B]=periode(S.per),r=stats(...A),b=stats(...B),avant=S.hist.some(h=>h.d<=B[1]),s0=PER[S.per][1],u=ff()?'used':'sold';$('hello').textContent='Report';$('where').textContent='Based on what you log here, at cost price.';$('act').innerHTML='';
 const seg=SEG()+`<div class="seg" role="group" aria-label="Period">${Object.entries(PER).map(([k,x])=>`<button data-per="${k}" aria-pressed="${S.per==k}">${x[0]}</button>`).join('')}</div>`,
 cta=S.lots.length?`<div class="duo"><button class="p" data-do="vente">${ff()?'Log use':'Log a sale'}</button><button data-do="perte">Log waste</button></div>`:'<button class="p large" data-do="ajout">Add a product</button>';
 // le stock est toujours visible ici : le bilan compte les sorties, le stock dit ce qu'il reste
 const quand={j:'today',s:'these 7 days',m:'this month'}[S.per],px=S.lots.filter(l=>l.p!=null),sp=S.lots.length-px.length,td=todo().length,
 reste=S.lots.length?`<h3>Your estimated stock</h3><ul id="reste"><li class="d"><div><strong>${pl(S.lots.reduce((s,l)=>s+l.q,0),'item')} in stock</strong><span class="s">${[px.length?eur(px.reduce((s,l)=>s+l.q*l.p,0))+(sp?` (${sp} without a price)`:''):'Cost prices to fill in',td?td+' to deal with':''].filter(Boolean).join(' · ')}</span></div><button class="mini" data-do="stock">See</button></li>${r.aq?`<li class="d"><div><strong>${pl(r.aq,'item')} ${r.aq>1?'added':'added'}</strong><span class="s">${quand}${r.av?' · '+eur(r.av):''}</span></div></li>`:''}</ul>`:'';
 if(!r.n)return seg+reste+vide('results',`Nothing ${u} or thrown away ${quand}`,`Log what leaves your stock: I count what you save and what you lose.`,'')+cta;
 const dq=r.vq-b.vq,dj=r.jv-b.jv,cmp=!avant?'I’ll compare as soon as I have enough days logged.':Math.abs(dj)<.005?`Same waste as ${s0}.`:`${eur(Math.abs(dj))} ${dj<0?'less thrown away':'more thrown away'} than ${s0}.`;
 return seg+`<div class="chif"><div><p>Saved in time</p><b class="g">${eur(r.sv)}</b><p class="s">${r.sq} of ${pl(r.vq,u)}</p></div><div><p>Thrown away</p><b class="r">${eur(r.jv)}</b><p class="s">${pl(r.jq,'thrown away')}</p></div></div>
 <p class="cmp">${cmp}${avant&&dq?` ${pl(Math.abs(dq),u)} ${dq>0?'more':'fewer'}.`:''}${avant&&b.jv>0&&S.per!='j'?` Goal: keep waste under ${eur(b.jv)}.`:''}</p>${r.sans?`<div class="ex"><p>Total incomplete: some cost prices are missing.</p>${S.lots.some(l=>l.p==null)?'<button data-do="prix">Fill in</button>':''}</div>`:''}${cta}${reste}`
 +(Object.keys(r.R).length?`<h3>Why you throw things away</h3><ul>${Object.entries(r.R).sort((x,y)=>y[1].v-x[1].v||y[1].q-x[1].q).map(([k,x])=>`<li class="d"><div><strong>${Argent.RAISONS[k]||'Other'}</strong><span class="s">${pl(x.q,'thrown away')}${x.v?' · '+eur(x.v):''}</span></div></li>`).join('')}</ul>`:'')
 +(r.J.length?`<h3>What you throw away most</h3><ul>${r.J.slice(0,3).map(x=>`<li class="d"><div><strong>${esc(x.n)}</strong><span class="s">${pl(x.q,'thrown away')}${x.v?' · '+eur(x.v):''}</span></div><button class="mini" data-conseil="${esc(x.n)}">What can I do?</button></li>`).join('')}</ul>`:'')
 +(r.V.length?`<h3>What sells best</h3><ul>${r.V.slice(0,3).map(x=>`<li class="d"><div><strong>${esc(x.n)}</strong><span class="s">${pl(x.q,u)}</span></div>${S.buy.some(n=>net(n)==net(x.n))?'<span class="s mot">Already logged</span>':`<button class="mini" data-veut="${esc(x.n)}">To reorder</button>`}</li>`).join('')}</ul>`:'')
 +`<button class="large" data-do="semaine">My last week</button><button class="t large" data-do="partage">Send this report</button>`},
4(){$('hello').textContent='Profile';$('where').textContent='Your account, your settings and all your tools.';$('act').innerHTML='';const O=['Settings','Money','Stock'];
 return`<section class="carte iden"></section>${Compte.actif&&!Compte.mail()&&!emp()?`<section class="carte creer"><i>${ic(I.nuage)}</i><div><strong>Keep your stock online</strong><span class="s">With an account, you’ll find it on all your devices.</span></div><button class="p" data-do="compte">Create my account</button></section>`:''}<div class="groupes">${menuL().filter(x=>O.includes(x[0])).sort((a,b)=>O.indexOf(a[0])-O.indexOf(b[0])).map(([t,M])=>`<section><h3>${t}</h3>${rangs(M,'do')}</section>`).join('')}</div>`}};
// Bilan : l'argent d'un côté, les produits de l'autre
const SEG=()=>`<div class="seg s3" role="group" aria-label="Report">${[['','Money'],['stk','Products']].map(x=>`<button data-s3="${x[0]}" aria-pressed="${sub==x[0]}">${x[1]}</button>`).join('')}</div>`;
// les marques du stock, de la plus présente à la moins présente
const rangMarques=()=>{const c={};for(const n of new Set(S.lots.map(l=>l.n))){const m=Produits.reconnait(n);if(m)c[m]=(c[m]||0)+1}const L=Object.keys(c).sort((a,b)=>c[b]-c[a]||a.localeCompare(b,'fr'));if(mrq&&!c[mrq])mrq='';return L.length>1?`<div class="defile" role="group" aria-label="Brand">${['',...L.slice(0,30)].map(m=>`<button data-mrq="${esc(m)}" aria-pressed="${mrq==m}">${esc(m)||'All brands'}</button>`).join('')}</div>`:''};
const trouve=()=>{const q=net(cherche),L=S.lots.filter(l=>dans(l.n,q)&&(!ray||Argent.rayon(S,l.n)==ray)&&(!mrq||Produits.reconnait(l.n)==mrq)&&(filtre!='prix'||l.p==null)&&(filtre!='dort'||B.dort(l.n))&&(!filtre.startsWith('d:')||l.e==filtre.slice(2))&&!(choix=='ok'&&dead(l))).sort((x,y)=>dead(y)-dead(x)||left(x)-left(y));const gr=B.grand()&&!choix;if(gr)B.range(L);
 return L.length?`${gr?B.entete(L):cols}<ul class="lots">${L.slice(0,montres).map(l=>ligne(l,1)).join('')}</ul>${L.length>montres?`<button class="large" data-suite2>See more (${L.length-montres})</button>`:''}`:q?`<div class="rien"><p>No “${esc(cherche.trim())}” in your stock.</p>${choix?'':`<button class="large" data-do="creer">Add “${esc(cherche.trim())}”</button>`}</div>`:'<p class="s rien">No products here.</p>'};
const achats=()=>{const m=stats(...periode('m')[0]).J;return`<form id="buyf" class="ligne"><input id="bn" maxlength="60" placeholder="Add to the list" aria-label="Product to reorder" autocomplete="off" enterkeyhint="done"><button aria-label="Add to the list">${ic(I.plus)}</button></form>`
 +(S.buy.length?`<ul>${S.buy.map(n=>{const j=m.find(x=>net(x.n)==net(n)),b=Argent.besoin(S,n,now()),f=S.cat[net(n)]?.f;return deux(`data-achat="${esc(n)}"`,n,[f?esc(G.nomF(f)):'',b?.prendre?`about ${b.prendre} for a week`:'',j?`<span class="o">${pl(j.q,'thrown away')} this month, get fewer</span>`:''].filter(Boolean).join(' · '),'Bought',`data-fait="${esc(n)}” aria-label="${esc(n)} bought, add it to stock”`)}).join('')}</ul><button class="p large" data-do="commandes">Prepare my orders</button><button class="large" data-do="liste">Send the whole list</button>`:'<p class="s rien">Your list is empty.</p>')};
const ajouts=()=>{const L=S.hist.filter(h=>h.d==now()&&h.k=='add').slice(-8).reverse();return L.length?`<h3>Added today</h3><ul>${L.map(h=>G.mvLi(h)).join('')}</ul>`:''};
const pas=(id,q,min,suf='')=>`<div class="pas" data-pas="${id}" data-min="${min}"><button type="button" data-p="-1" aria-label="One less">${ic(I.moins)}</button><input id="${id}" inputmode="numeric" pattern="[0-9]*" maxlength="4" aria-label="Quantity" value="${q}">${suf}<button type="button" data-p="1" aria-label="One more">${ic(I.plus)}</button></div>`;
const poids=(id,c)=>`<label for="${id}v">Weight or volume <span class="s">(optional)</span></label><div class="poids"><input id="${id}v" inputmode="decimal" maxlength="7" placeholder="250" value="${esc(c.v)}"><div role="group" aria-label="Unit">${(UNITES.includes(c.u)||!c.u?UNITES:[...UNITES,c.u]).map(u=>`<button type="button" data-u="${u}" aria-pressed="${c.u==u}">${u}</button>`).join('')}</div></div>`;
const DDMS={1:'Suggested from the product. Check it on the pack.',2:'With no day, it’s “Best before”. Check it on the pack.',3:'“Use by” always has a day. Check it on the pack.'},dit=F=>DDMS[F.fin&&F.t=='DLC'?3:F.ts]||'';
const mention=t=>`<div class="duo men" role="group"><button type="button" data-m="DLC" aria-pressed="${t=='DLC'}">Use by</button><button type="button" data-m="DDM" aria-pressed="${t=='DDM'}">Best before</button></div>`;
const sug=()=>{const q=net($('fn').value),c={},moi=net(complet($('fn').value,S.form.v,S.form.u));for(const l of[...Object.values(S.cat),...S.lots])if(!l.ex)c[net(l.n)]??=l;const L=Object.entries(c).filter(([k])=>k!=moi&&(!q||dans(k,q))).slice(-4);const X=S.lots.filter(l=>!l.ex&&net(l.n)==moi).sort((a,b)=>left(a)-left(b));$('deja').textContent=X.length?`You already have ${X.reduce((s,l)=>s+l.q,0)}, the oldest dated ${fd(X[0].e)}.`:'';const mq=Produits.reconnait($('fn').value);$('mq').textContent=mq?'Brand: '+mq:'';const plein=!!$('fn').value.trim();$('bs').classList.toggle('p',!plein);$('bo').classList.toggle('p',plein);
 $('sug').innerHTML=L.map(([,l])=>`<button type="button" data-sug="${esc(l.n)}">${esc(l.n)}</button>`).join('')};
// noms courants proposés pendant qu'on tape (ou qu'on dicte au clavier)
let po=0,OFF=[];const proposer=async()=>{const q=$('fn').value.trim(),me=++po;if(q.length<2||S.form.o==2)return;await new Promise(r=>setTimeout(r,180));if(me!=po)return;
 const R=await Produits.proches(q).catch(()=>[]);if(me!=po||tab!='1'||$('fn').value.trim()!=q)return;const deja=[...$('sug').children].map(b=>net(b.textContent)),moi=net(complet(q,S.form.v,S.form.u));OFF=R.filter(p=>{const k=net(complet(p.n,p.v,p.u));return k!=moi&&!deja.includes(k)}).slice(0,Math.max(2,6-deja.length));
 $('sug').insertAdjacentHTML('beforeend',OFF.map((p,i)=>`<button type="button" data-off="${i}">${esc(complet(p.n,p.v,p.u))}</button>`).join(''))};
const draw=()=>{jour();save();document.documentElement.classList.toggle('emp',emp());$('tabs').querySelector('[data-t="3"]').lastChild.data=emp()?'Activity':'Report';$('ret').hidden=true;$('app').dataset.e=tab+sub;document.querySelectorAll('#tabs [data-t]').forEach(b=>b.dataset.t==tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));$('sum').hidden=tab!='0';if(tab=='1')reprendre();Pilotage.unefois(()=>{$('list').innerHTML=fine(V[tab]());if(tab=='1')sug();if(tab=='2')B.barre();if(B.grand())B.cote(tab,sub,filtre)});signes();dates();$('list').querySelectorAll('.defile').forEach(x=>{const b=x.querySelector('[aria-pressed=true]');if(b&&b.offsetLeft+b.offsetWidth>x.scrollLeft+x.clientWidth)x.scrollLeft=b.offsetLeft-16})}; // le choix fait reste visible
const dates=()=>document.querySelectorAll('input[type=date]').forEach(x=>{x.dataset.t='Choose the date';x.toggleAttribute('data-nu',!x.value)});for(const t of['input','change'])addEventListener(t,e=>{if(e.target.type=='date')dates()});
let dou='0';const va=(t,o={})=>{if(t==1&&tab!='1')dou=tab;tab=String(t);sub=o.s||'';filtre=o.f||'';choix=o.c||'';cherche='';ray='';mrq='';montres=100;tout={};Ry.debut();$('note').hidden=true;draw();scrollTo(0,0)};
const remplir=n=>{const c=S.cat[net(n)]||S.lots.find(l=>net(l.n)==net(n));const x=couper(n);S.form={n:x.b,v:x.v,u:x.u,t:c?.t||'',e:'',q:1,p:c?.p?String(c.p):'',f:S.cat[net(n)]?.f||null};va('1')};

/* --- Boutons des écrans --- */
const envoyer=async t=>{if(navigator.share&&matchMedia('(pointer:coarse)').matches)try{await navigator.share({text:t});return true}catch(e){if(e.name=='AbortError')return false}
 return await copier(t,'Copied: paste it into a message')};
const copier=async(t,dit)=>{
 try{await navigator.clipboard.writeText(t)}catch{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();const ok=document.execCommand('copy');a.remove();if(!ok){toast('This phone can’t copy.');return false}}toast(dit);return true};
// relance : la page s'est rechargée pendant un scan (autorisation de la caméra), on rouvre une seule fois
let relance=false,fait=null;const scanner=(f,o,g,av)=>{hush();inerte(true);S.scan=relance?0:Date.now();if(g)S.scg=g;else delete S.scg;relance=false;save();Scanner.ouvrir(f,o,av)};
// code lu : d'abord ce que le commerçant a déjà nommé, sinon la base de produits, sinon il donne le nom
// F.o : 0 inconnu, 1 on cherche, 2 trouvé, 3 base pas chargée, 4 refusé par le commerçant
const voir=()=>{draw();document.querySelector('.vu')?.scrollIntoView({block:'center'})};
const lu=c=>{hush();const n=S.codes[cle(c)];if(n){remplir(n);S.form.c=c;voir();return} // la carte dit « Produit reconnu » : un message de plus cacherait le bouton
 S.form={n:'',v:'',u:'',t:'',e:'',q:1,p:'',c,o:1};va('1');voir();return chercher(c,1)};
// toutes les lignes connues d'un coup ; la date n'est jamais devinée, la mention est seulement proposée
const remplit=(F,p)=>{F.n=p.n;if(p.v){F.v=p.v;F.u=p.u}if(p.m&&!F.t){F.t=p.m;F.ts=1}};
const cherches=new Set(),chercher=async(c,scan)=>{cherches.add(c);let o=0,p=null;
 try{p=await Promise.race([Produits.chercher(c),new Promise((r,non)=>setTimeout(()=>non(Error('lent')),15000))])||await Produits.enLigne(c);if(p)o=2;else{const m=await Produits.marque(c).catch(()=>'');if(m){p={n:m+' '};o=5}}}catch{o=3}
 const F=S.form;if(F?.c!=c||F.o!=1)return;F.o=o;const av=document.activeElement,tape=av?.id=='fn'?[av.selectionStart,av.selectionEnd]:0,sien=!!F.n.trim();if(p){if(sien)F.o=0;else remplit(F,p)}
 if(tab!='1')return save();scan&&!tape?voir():draw();
 // il est en train de taper le nom : le curseur reste où il est, et ce qu'il tape remplace la proposition
 if(tape){const x=$('fn');x.focus({preventScroll:true});sien?x.setSelectionRange(...tape):x.select()}else if((!o||o==5)&&scan){const x=$('fn');x.focus({preventScroll:true});x.setSelectionRange(x.value.length,x.value.length)}};
// un code scanné resté sans nom (ancien scan, base pas chargée) : on recherche tout seul en revenant sur l'écran
const reprendre=()=>{const F=S.form;if(F?.c&&!F.n.trim()&&F.o!=4&&!S.codes[cle(F.c)]&&!cherches.has(F.c)){F.o=1;chercher(F.c)}};
document.addEventListener('scanner-ferme',()=>{inerte(false);S.scan=0;save();if(fait){const[t,u]=fait;fait=null;toast(t,u)}}); // scan enchaîné : « Annuler » revient quand on ferme
// liste à racheter : rangée par fournisseur quand on le connaît, avec un nombre quand il y a assez de ventes notées
const parFour=L=>{const g={};for(const n of L)(g[S.cat[net(n)]?.f||0]??=[]).push('- '+G.avecNombre(n));const K=Object.keys(g);return K.length==1&&K[0]=='0'?g[0].join('\n'):K.sort((a,b)=>(a=='0')-(b=='0')).map(k=>(k=='0'?'Others':G.nomF(k))+':\n'+g[k].join('\n')).join('\n\n')};
const DO={ajout(){va('1')},quoi(){montre({quoi:1})},
 scan(){if(tab!='1')va('1');scanner(lu)},
 rechercher(){S.form.o=1;draw();chercher(S.form.c)},
 pasca(){const F=S.form,k=cle(F.c);if(S.codes[k]||F.o==2||F.o==5){S.form={...F,n:'',v:'',u:'',t:'',ts:0,p:'',o:4};delete S.codes[k]}else F.c='';draw();$('fn').focus()},
 cherchescan(){scanner(async c=>{const n=S.codes[cle(c)],L=n?S.lots.filter(l=>net(l.n)==net(n)&&!(choix=='ok'&&dead(l))).sort((a,b)=>left(a)-left(b)):[];if(tab=='2'&&/^(inv|reste)$/.test(sub)&&L.length){Ry.met(n);draw();return}if(L.length==1)return open(L[0].id);if(n){cherche=n;draw();if(!L.length)toast(n+': no longer in stock');return}
  const p=await Produits.chercher(c).catch(()=>null);toast((p?complet(p.n,p.v,p.u)+': not yet':'This code isn’t')+' in your stock',p||!choix?()=>lu(c):null,0,'Add')})},
 ventes(){Vt.oublie();va('2',{s:'ventes'})},relie(){Liaison.ouvrir()},plus(){montre({plus:1})},profil(){va('4')},avis(){montre({avis:1})},compte(){Compte.ouvrir()},aide(){Ai.ouvre()},equipe(){Compte.equipe()},leo(){parler()},mois(){S.per='m';va('3',{s:'stk'})},argent(){va('3')},retour(){va(tab=='1'?dou:tab)},depense(){G.ouvrir('dep')},recette(){G.ouvrir('rec')},achat(){G.ouvrir('ach')},depenses(){va('3',{s:'dep'})},factures(){G.ecran({s:'ach'})},fourn(){G.ecran({s:'four'})},hausse(){G.ecran({s:'prix'})},marge(){va('3',{s:'marge'})},gain(){va('3',{s:'gain'})},fiches(){va('3',{s:'fic'})},invendu(){G.ouvrir('fic',0,{qui:1})},inventaire(){va('2',{s:'inv'})},reste(){va('2',{s:'reste'})},mouv(){va('2',{s:'mouv'})},sauve(){G.ouvrir('svg')},tva(){G.ouvrir('tva')},exemple(){va('0')},installer(){inerte(true);Installe.ouvrir(()=>inerte(false))},rachat(){va('2',{f:'buy'})},commandes(){va('2',{s:'cde'})},neuf(){montre({b:'neuf'})},stock(){va('2')},bilan(){va('3',{s:'stk'})},basse(){va('2',{f:'bas'})},prix(){va('2',{f:'prix'})},vente(){va('2',{c:'ok'})},perte(){va('2',{c:'jet'})},fin(){va('3',{s:'stk'})},moi(){montre({moi:1})},
 traiter(){const L=todo();if(L.length)montre({l:L[0],q:L[0].q,file:L.slice(1).map(l=>l.id),tot:L.length})},
 exemples(){S.lots=exemples(S.a.type);va('0');plan()},creer(){const n=cherche.trim();remplir(n[0].toUpperCase()+n.slice(1))},
 sansex(){const u=snap(),ex=new Set(S.lots.filter(l=>l.ex).map(l=>net(l.n)));S.lots=S.lots.filter(l=>!l.ex);S.hist=S.hist.filter(h=>!h.ex);S.out=[];for(const k of ex)delete S.cat[k];S.buy=S.buy.filter(n=>!ex.has(net(n)));draw();scrollTo(0,0);toast('Examples removed',u)},
 dicter(){parler();ecoute('Try saying: “add 6 milks, date 28 December”.')},
 liste(){envoyer('To reorder'+(S.a.shop?' for '+S.a.shop:'')+':\n'+parFour(S.buy))},
 semaine(){S.semv=Resultat.lundi(now());save();montre({b:'sem',x:{k:-1}});if(tab=='0')draw()},partage(){const r=stats(...periode(S.per)[0]);envoyer(`Report${S.a.shop?' '+S.a.shop:''}, ${PER[S.per][0].toLowerCase()}: ${eur(r.sv)} saved in time, ${eur(r.jv)} thrown away.${r.J[0]?' Most thrown away: '+r.J[0].n+'.':''}`)}};
for(const k of RESERVE){const f=DO[k];DO[k]=()=>peut(k)?f():patron()}
$('app').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=Object.fromEntries(Object.entries(b.dataset).map(([k,v])=>[k,lisible(v)]));
 if(d.do)DO[d.do]();else if(d.serie)Z.ouvre(d.serie);else if('s3'in d){sub=d.s3;G.debut();draw()}else if('mrq'in d){mrq=d.mrq;montres=100;draw()}else if('ray'in d){ray=d.ray;montres=100;draw()}else if('suite2'in d){montres+=200;$('found').innerHTML=fine(trouve())}else if(d.fo){S.form.f=S.form.f==+d.fo?null:+d.fo;b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.fo==S.form.f))}else if(d.tout){tout[d.tout]=1;draw()}else if(Ry.clic(d)||Rs.clic(d,b)||Vt.clic(d)||B.ecran(d,b)||G.ecran(d,b)){}else if(d.id)open(d.id);else if(d.ray2){va('2');ray=d.ray2;draw()}else if(d.veut)noter(d.veut);else if(d.bas)montre({bas:d.bas});else if(d.achat)montre({achat:d.achat});else if(d.fait)remplir(d.fait);
 else if(d.per){S.per=d.per;draw()}else if('f'in d){if(tab!='2')return va('2',{f:d.f});filtre=d.f;cherche='';draw()}else if(d.conseil){parler();ask('I throw away too much '+d.conseil)}
 else if(d.sug){const c=S.cat[net(d.sug)]||S.lots.find(l=>net(l.n)==net(d.sug));const x=couper(c.n);Object.assign(S.form,{n:x.b,v:x.v,u:x.u,t:c.t,f:c.f||null,p:c.p?String(c.p):''});draw()}
 else if(d.m){S.form.t=d.m;S.form.ts=0;$('ts').textContent=dit(S.form);presse(b)}else if(d.u){S.form.u=d.u;presse(b);sug()}else if(d.q){$('fq').value=S.form.q=+d.q}else if(d.off){const F=S.form,c=F.c;Object.assign(F,{v:'',u:''},F.ts?{t:'',ts:0}:{});remplit(F,OFF[d.off]);if(c)F.o=0;draw()}else if(d.p)S.form.q=pousse(b);save()});
const presse=b=>b.parentNode.querySelectorAll('[data-m],[data-ty],[data-u],[data-gc],[data-pp],[data-r],[data-ry]').forEach(x=>x.setAttribute('aria-pressed',x==b));
const pousse=b=>{const i=b.parentNode.querySelector('input'),m=+b.parentNode.dataset.min;return i.value=Math.max(m,Math.min(9999,(parseInt(i.value)||0)+ +b.dataset.p))};
$('app').addEventListener('input',e=>{const x=e.target,F=S.form;if(x.closest('[data-rk]'))return Rs.saisie(x);if(x.closest('[data-inv]'))return G.compte(x);if(x.closest('[data-qc]'))return B.compte(x);if(x.id=='qa')return G.chercheA(x.value);if(x.id=='rq')return Ry.cherche(x.value);if(x.id=='find'){cherche=x.value;montres=100;$('found').innerHTML=fine(trouve());B.barre();return}if(!F)return;if(x.id=='fn'){F.n=x.value;sug();proposer()}if(x.id=='fv'){F.v=x.value;sug()}if(x.id=='fq')F.q=Math.max(1,parseInt(x.value)||1);if(x.id=='fe'){F.e=x.value;F.fin=+x.dataset.fin||0;const m=F.fin&&!F.t?'DDM':!F.fin&&F.ts==2?'':null;if(m!=null){F.t=m;F.ts=m?2:0;$('add').querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m==m))}$('ts').textContent=dit(F)}if(x.id=='fp')F.p=x.value;save()});
// un nombre à compter : touché, il se remplace d'un coup ; Entrée passe au suivant
const NB='[data-rk] input,[data-inv] input,.q input';addEventListener('focusin',e=>{const x=e.target;if(x.matches?.(NB))setTimeout(()=>{if(document.activeElement==x)x.select()})});addEventListener('focusout',e=>{if(e.target.matches?.('[data-rk] input'))Rs.quitte(e.target)});
addEventListener('keydown',e=>{if(e.key!='Enter'||!e.target.matches?.(NB))return;e.preventDefault();e.target.closest('[data-rk]')?Rs.suivant(e.target):e.target.blur()});
$('app').addEventListener('submit',e=>{e.preventDefault();if(e.target.id=='buyf'){const n=$('bn').value.trim();if(n){veut(n[0].toUpperCase()+n.slice(1));draw();$('bn').focus()}return}
 if(!S.form)return;const code=(S.form.n.match(/(\d{13}|\d{12}|\d{8})\s*$/)||[])[1];if(code&&Scanner.valide(code)){S.form.n='';return lu(Scanner.net(code))} // douchette USB : le code arrive à la fin du champ du nom
 const F=S.form,n=F.n.trim()&&complet(F.n,F.v,F.u),u=snap(),bad=poidsFaux(F.v,F.u)||(F.p.trim()&&prix(F.p)==null?'That price isn’t clear. Type 0.95, for example.':'')||Dateur.mal('fe',F.t),m=bad||ajouter(n,F.t,F.e,F.q,prix(F.p),F.f);
 if(m){$('err').textContent=m;$('err').scrollIntoView({block:'center',behavior:calm()?'auto':'smooth'});return}
 if(F.c)S.codes[cle(F.c)]=n;S.serie=!!F.c;S.form=null;document.activeElement?.blur();draw();scrollTo(0,0);const h=G.prix(n),fini=`${F.q} × ${n} in stock`,t=fini+(F.p.trim()&&h?.pct&&h.L>1?`. Price: ${h.pct>0?'+':'−'}${Math.abs(h.pct)}%`:'');
 if(F.c&&e.submitter?.value){scanner(lu,null,0,{dit:fini+'.',code:F.c});fait=[t,u]}else toast(t,u)});

/* --- Panneau : monte du bas sur téléphone, vient de la droite sur grand écran. Ressort interruptible, suit le doigt --- */
const sh=$('sheet'),dim=$('dim');let cur=null,y=0,vy=0,goal=0,raf=0,H=1,last=0,from;
const haut=()=>B.grand()?sh.offsetWidth+20:sh.offsetHeight-60,axe=e=>B.grand()?e.clientX:e.clientY;
const put=()=>{const v=y<0?B.grand()?0:y*.55*300/(300-.55*y):y;sh.style.transform=B.grand()?`translateX(${v}px)`:`translateY(${v}px)`;dim.style.opacity=Math.max(0,Math.min(1,1-y/H))*.6};
const spring=t=>{goal=t;cancelAnimationFrame(raf);if(calm()){y=t;vy=0;put();end();return}last=performance.now();const w=2*Math.PI/.36;
 const f=n=>{let dt=Math.min(.04,Math.max(0,(n-last)/1000));last=n;for(;dt>0;dt-=.004){const h=Math.min(dt,.004);vy+=(-w*w*(y-goal)-2*w*vy)*h;y+=vy*h}
  if(Math.abs(y-goal)<.5&&Math.abs(vy)<8){y=goal;put();end()}else{put();raf=requestAnimationFrame(f)}};raf=requestAnimationFrame(f)};
const end=()=>{if(goal>0){sh.hidden=dim.hidden=true}};
const lock=b=>{inerte(b);if(b)$('note').hidden=true;document.body.style.overflow=b?'hidden':''};
const close=()=>{lock(false);const b=cur?.l&&document.querySelector(`#list [data-id="${cur.l.id}"]`);cur=null;$('toast').classList.remove('up');b?.focus({preventScroll:true});spring(H)};
const actions=l=>{const f=ff();if(dead(l))return[['jet','Thrown away','p']];const R=f?[]:l.r?[['plein','Remove the discount','']]:[['rem','Mark down 30%','']];
 if(choix=='jet')return[['jet','Thrown away','p']];if(choix=='ok')return[['ok',USE(),'p']];
 return old(l)?[['ver','I’m keeping it','p'],['ok',USE(),''],['jet','Thrown away','x']]:[['ok',USE(),'p'],...R,['jet','Thrown away','x'+(R.length?'':' one')]]};
const fiche=()=>{const{l,q,file,tot}=cur,w=when(l),n=l.q>1;
 const why=dead(l)?'The use-by date has passed. It has to be thrown away.':old(l)?'The best-before date has passed. Look at the product before you decide.':(l.t=='DLC'?'Use by ':'Best before ')+fd(l.e)+'.';
 return(file?`<p class="s">${tot-file.length} of ${tot}</p>`:'')+`<h2 id="st" tabindex="-1">${esc(l.n)}</h2>${Produits.reconnait(l.n)?`<p class="s">Brand: ${esc(Produits.reconnait(l.n))}</p>`:''}<p><b class="${w[0]}">${w[1]}.</b> ${why}</p>${n?`<div class="q"><button data-s="-1" aria-label="One less" ${q<2?'disabled':''}>${ic(I.moins)}</button><div><input id="sq" inputmode="numeric" pattern="[0-9]*" maxlength="5" enterkeyhint="done" aria-label="How many, out of ${l.q}" value="${q}"><small>out of ${l.q}</small></div><button data-s="1" aria-label="One more" ${q>=l.q?'disabled':''}>${ic(I.plus)}</button></div><button class="t large" data-tout>${q==l.q?'Just 1':'All: '+l.q}</button>`:''}${choix=='jet'&&left(l)>0?`<div class="sug cen" role="group" aria-label="Why">${Object.entries(Argent.RAISON).map(([k,t])=>`<button data-r="${k}" aria-pressed="${cur.r==k}">${t}</button>`).join('')}</div>`:''}
 <div class="act">${actions(l).map(x=>`<button data-k="${x[0]}" class="${x[2]}">${x[1]}${n&&['ok','jet'].includes(x[0])?': '+q:''}</button>`).join('')}</div><div class="bas"><button class="t" data-ed>Correct or delete</button>${file?'<button class="t" data-suite>Later</button>':''}</div>`};
const edition=()=>{const{l,c}=cur;if(cur.sur)return`<h2 id="st" tabindex="-1">Delete ${esc(l.n)}?</h2><p>It leaves the stock without counting as ${USE().toLowerCase()} or thrown away.</p><div class="act"><button data-non>Keep</button><button class="x" data-k="sup">Yes, delete</button></div>`;
 return`<h2 id="st" tabindex="-1">Correct</h2><form class="form" id="ed"><label>How many are in stock?</label>${pas('eq',c.q,1)}<label for="eet">The date</label>${Dateur.champ({id:'ee',e:c.e})}${dead(l)?'<p class="s">Only change it if it doesn’t match the pack.</p>':''}${mention(c.t)}
 <details ${l.p==null&&!emp()?'open':''}><summary>${emp()?'Name, weight and alert':S.fou.length?'Name, price, supplier and alert':'Name, weight, price and alert'}</summary><label for="en">Name</label><input id="en" maxlength="60" value="${esc(c.n)}">${poids('e',c)}${emp()?'':`<label for="ep">Cost price per item</label><input id="ep" inputmode="decimal" placeholder="e.g. ${Region.px('0.95')}" value="${esc(c.p)}">`}${ff()||emp()?'':`<label for="ev2">Selling price per item</label><input id="ev2" inputmode="decimal" placeholder="e.g. ${Region.px('1.50')}" value="${esc(c.pv)}">`}<label>Warn me when I’m down to</label>${pas('em',c.min,0)}<p class="s">0: never.</p><label>Section</label><div class="sug" role="group" aria-label="Section">${Argent.rayons(S).map(r=>`<button type="button" data-ry="${r}" aria-pressed="${c.ry==r}">${r}</button>`).join('')}</div>${emp()||!S.fou.length?'':`<label>Supplier</label><div class="sug" role="group" aria-label="Supplier">${S.fou.map(f=>`<button type="button" data-ef="${f.id}" aria-pressed="${c.f==f.id}">${esc(f.n)}</button>`).join('')}</div>`}</details>${mvts(l.n)}
 <p class="e" role="alert"></p><button class="p large">Save</button><div class="bas"><button type="button" class="t x" data-sur>Delete</button><button type="button" class="t" data-non>Cancel</button></div></form>`};
// les derniers mouvements de ce produit
const mvts=n=>{const L=S.hist.filter(h=>net(h.n)==net(n)).slice(-8).reverse();return L.length?`<details><summary>Its latest history</summary><ul class="mvs">${L.map(h=>G.mvLi({...h,n:fd(h.d)})).join('')}</ul></details>`:''};
const moi=()=>cur.sur?`<h2 id="st" tabindex="-1">Erase everything?</h2><p>Your stock, your accounts, your photos and your chats with Leo will be lost${S.com?', here, online and on all your devices':''}. This can’t be undone. Think about making a backup first.</p><div class="act"><button data-non>Keep</button><button class="x" data-vider>Yes, erase everything</button></div>`
 :`<h2 id="st" tabindex="-1">My business</h2><form class="form" id="mo"><label for="mn">Your first name</label><input id="mn" maxlength="40" autocomplete="given-name" value="${esc(S.a.nom||'')}"><label for="ms">Your business</label><input id="ms" maxlength="40" autocomplete="organization" value="${esc(S.a.shop||'')}"><label id="mt">Type of business</label><div class="duo men" role="group" aria-labelledby="mt">${Object.entries(TYPE).map(([k,t])=>`<button type="button" data-ty="${k}" aria-pressed="${(S.a.type||'epi')==k}">${t}</button>`).join('')}</div><label id="mc">Currency</label><div class="duo men trois" role="group" aria-labelledby="mc">${Object.entries({GBP:'£ Pound',USD:'$ Dollar',EUR:'€ Euro'}).map(([k,t])=>`<button type="button" data-mo="${k}" aria-pressed="${Region.cur==k}">${t}</button>`).join('')}</div><p class="s">Changing the currency doesn’t convert your amounts.</p><label id="mj">Dates</label><div class="duo men" role="group" aria-labelledby="mj">${[['dmy','27/12/26'],['mdy','12/27/26']].map(([k,t])=>`<button type="button" data-da="${k}" aria-pressed="${Region.us==(k=='mdy')}">${t}</button>`).join('')}</div><button class="p large">Save</button></form>
 ${S.mem.length?`<h3>What Leo remembers</h3><ul class="mem">${S.mem.map((m,i)=>`<li><span>${esc(m)}</span><button class="mini" data-oubli="${i}">Forget</button></li>`).join('')}</ul>`:''}<button class="large" data-va="sauve">Back up or restore my data</button><div class="bas"><button class="t" data-revoir>Meet Leo again</button><button class="t x" data-sur>Erase everything</button></div><p class="s">Names of scanned products: <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a>, open database (ODbL licence).</p><a class="t large" href="./" hreflang="fr" lang="fr">Français</a>`;
const menuL=()=>{const s=S.sauve?'Last copy: '+fd(S.sauve):'Never made',L=[['Every day',[['traiter',I.cal,'Go through today’s dates',pl(todo().length,'product')],['scan',I.code,'Scan a product',''],['vente',ff()?I.utilise:I.vente,ff()?'Log use':'Log a sale',''],['perte',I.poub,'Log waste',''],['leo',I.bulle,'Ask Leo','']]],
 ['Money',[['recette',I.recette,'Log today’s sales',''],...(Compte.actif?[['relie',I.lien,'Connect my till or card reader',Liaison.nom()?esc(Liaison.nom())+' is connected':'SumUp, Square, Zettle and others']]:[]),['depense',I.carte,'Add an expense',''],['achat',I.camion,'Log a purchase',''],['argent',I.courbe,'Where my money stands','Margin, expenses, cash flow'],...(Fiches.mots(S)?[['fiches',I.assiette,Fiches.mots(S).t,Fiches.mots(S).c]]:[]),...(ff()?[]:[['gain',I.euro,'What makes you money','By section and by product, minus waste']]),['fourn',I.shop,'Suppliers and prices','']]],
 ['Stock',[['rachat',I.caddie,'My reorder list',pl(S.buy.length,'product')],['commandes',B.PI.cmd,'Supplier orders',''],['basse',I.bas,'What’s running low',pl(bas().length,'product')],['reste',I.utilise,'Count what’s left','The quickest way, in the evening'],['ventes',I.facture,'Sales from your till',Liaison.nom()?'With '+esc(Liaison.nom())+', or a file':'With your till’s file'],['inventaire',I.liste,'Do a stock count',''],['mouv',I.mouv,'All the history',''],['mois',I.poub,ff()?'Used and thrown away this month':'Sold and thrown away this month','']]],
 ['Settings',[...(Compte.actif?[['compte',I.compte,'My account',Compte.mail()?({ok:'Everything is saved online',hors:'No connection',choix:'One choice to make'}[Ligne.etat()]||esc(Compte.mail())):'For all your devices']]:[]),...(Compte.actif&&Compte.mail()?[['equipe',I.equipe,'My team','Invite an employee, without showing the money']]:[]),['sauve',I.copie,'Back up my data',s],['tva',I.taux,`${Region.Taxe}`,'For a more accurate margin'],['moi',I.shop,'My business','Name, type, Leo’s memory'],['aide',I.aide,'Something wrong?','Tell us what happened'],...(Installe.dedans()?[]:[['installer',I.disque,'Install the app','An icon on your device']])]]];
 return L.map(([t,M])=>[t,M.filter(x=>peut(x[0]))]).filter(x=>x[1].length)},
rangs=(M,k)=>`<ul class="menu">${M.map(x=>`<li><button data-${k}="${x[0]}"><i>${ic(x[1])}</i><span><strong>${x[2]}</strong>${x[3]?`<span class="s">${x[3]}</span>`:''}</span>${ic(I.go)}</button></li>`).join('')}</ul>`,
menu=()=>`<h2 id="st" tabindex="-1">Settings</h2>${menuL().filter(x=>x[0]=='Settings').map(x=>rangs(x[1],'va')).join('')}`;
/* --- Notifications : ce qui demande quelque chose maintenant, lu dans le stock et les comptes. Rien n'est inventé, rien n'est envoyé --- */
const liste3=L=>[...new Set(L.map(l=>couper(l.n).b))].slice(0,3).join(', ');
const avis=()=>{const T=todo(),X=[],met=(c,i,t,s,k)=>X.push({c,i,t,s,k}),D=T.filter(dead),A=T.filter(l=>left(l)==0),P=T.filter(l=>left(l)>0),V=T.filter(old),BA=bas(),W=S.cde.filter(c=>!c.rec).length;
 if(D.length)met('r',I.alerte,pl(D.length,'product')+' to throw away',esc(liste3(D)),'traiter');if(A.length)met('r',I.cal,pl(A.length,'product')+': last day',esc(liste3(A)),'traiter');if(P.length)met('o',I.cal,pl(P.length,'product')+' in the next 3 days',esc(liste3(P)),'traiter');if(V.length)met('o',I.info,pl(V.length,'product')+' to check','Best-before date passed','traiter');
 if(BA.length)met('o',I.bas,pl(BA.length,'product')+' to reorder',esc(liste3(BA)),'basse');if(W)met('',I.camion,pl(W,'order')+' pending','Tick it off on delivery','commandes');if(B.neuve())met('',I.courbe,'Your week is ready',B.neuve(),'semaine');
 if(!emp()){const F=Argent.apayer(S).filter(x=>x.ech&&jours(x.ech)<=3);if(F.length)met(F.some(x=>jours(x.ech)<0)?'r':'o',I.facture,pl(F.length,'bill')+' to pay',eur(Argent.som(F,x=>x.m)),'factures');if(Liaison.perdu())met('o',I.lien,esc(Liaison.ditNom())+' is no longer connected','Reconnect it in one tap','relie');const H=Argent.neuves(S,now());if(H.length)met('',I.courbe,H.length>1?pl(H.length,'prix').replace(/s$/,'')+' have gone up':'A cost price has gone up',esc(H.map(x=>x.n).slice(0,3).join(', ')),'hausse')}
 if(Compte.actif&&!Compte.mail()&&S.lots.some(l=>!l.ex))met('',I.nuage,'Your data is only here','Create your account to keep it online','compte');else if(Ligne.lie()&&Compte.etat()[0]=='o')met('o',I.horsligne,Compte.etat()[1],Compte.etat()[2],'compte');return X};
const avisP=()=>{const X=avis();return`<h2 id="st" tabindex="-1">Notifications</h2>`+(X.length?`<ul class="menu avis">${X.map(x=>`<li><button data-va="${x.k}"><i class="${x.c}">${ic(x.i)}</i><span><strong>${x.t}</strong>${x.s?`<span class="s">${x.s}</span>`:''}</span>${ic(I.go)}</button></li>`).join('')}</ul>`:`<div class="vide"><leo-bot state="success"></leo-bot><h3>Nothing to report</h3><p class="s">I’ll let you know here as soon as a product${emp()?'':' or a bill'} needs your attention.</p></div>`)};
const initiales=()=>((S.a.nom||'')[0]||(S.a.shop||'N')[0]).toUpperCase();
// l'en-tête, la carte « Sauvegarde » et la pastille des notifications suivent l'état réel, sans tout redessiner
const change=(x,h)=>{if(x&&x.dataset.h!=h){x.dataset.h=h;x.innerHTML=h}};
const signes=()=>{const n=avis().filter(x=>x.c).length,c=$('cloche');c.querySelector('em').textContent=n||'';c.querySelector('em').hidden=!n;c.setAttribute('aria-label',n?`Notifications, ${n} to see`:'Notifications');change($('qui'),`<i class="ava">${esc(initiales())}</i><span><b>${esc(S.a.nom||'My profile')}</b><small>${esc(S.a.shop||'My business')}</small></span>`);if(tab=='0'&&!emp())change(document.querySelector('.a-stats'),G.accueil());if(tab=='4')change(document.querySelector('.iden'),identite())};
const identite=()=>{const e=Compte.actif&&Compte.mail()?Compte.etat():null;return`<i class="ava">${esc(initiales())}</i><div><strong>${esc(S.a.nom||'Your first name')}</strong><span class="s">${esc(S.a.shop||'Your business')} · ${emp()?'Employee':TYPE[S.a.type]||TYPE.epi}</span>${e?`<span class="s et"><i class="pastille ${e[0]=='g'?'v':e[0]?'':'n'}"></i>${e[1]}</span>`:''}</div>${emp()?'':'<button class="mini" data-do="moi">Edit</button>'}`};
// le montant de la carte d'accueil, expliqué avec les mêmes règles que son calcul
const quoi=()=>{const L=todo().filter(l=>!dead(l)),n=L.filter(l=>l.p==null).length,j=todo().filter(dead).length;return`<h2 id="st" tabindex="-1">Where does this amount come from?</h2><p>This is the <strong>cost price</strong> of the products reaching their date in the next 3 days${L.some(old)?', or that need checking':''}.</p><p>${ff()?'Use them':'Sell them'} in time so you don’t lose this money.</p>${n||j?`<p class="s">Not counted: ${[n?pl(n,'product')+' no price':'',j?pl(j,'product')+' to throw away':''].filter(Boolean).join(' and ')}.</p>`:''}<div class="act"><button class="p one" data-ferme>Got it</button></div>`};
const petit=()=>{const n=cur.bas||cur.achat;return`<h2 id="st" tabindex="-1">${esc(n)}</h2><p>${cur.bas?'Soon out of stock.':'On your reorder list.'}</p><div class="act">${cur.bas?`<button class="p" data-b="veut">Add to reorder list</button><button data-b="add">I’ve received some</button><button data-b="chut">Stop warning me</button>`:`<button class="p" data-b="add">Bought, add it to stock</button><button class="one" data-b="retire">Remove from the list</button>`}</div>`};
// quantité baissée à la main : on demande où c'est parti, sinon le bilan ne le saurait pas
const moins=()=>{const m=cur.moins;return`<h2 id="st" tabindex="-1">${m.q} fewer in stock</h2><p>${esc(m.n)}. ${m.q>1?'Where did they go':'Where did it go'}? I’ll add it to your report.</p><div class="act">${m.jete?'':`<button class="p" data-mv="ok">${USE()}</button>`}<button class="${m.jete?'p':'x one'}" data-mv="jet">Thrown away</button><button class="one" data-mv="">Typing mistake</button></div>`};
const fill=()=>{const ed=cur.c||cur.moi||cur.plus||cur.avis||cur.g||cur.b||cur.k||cur.li||B.grand();sh.classList.toggle('ed',!!ed);sh.innerHTML='<div class="grip"><button data-ferme aria-label="Close">'+ic(B.PI.x)+'</button></div>'+fine(cur.k?Compte.panneau():cur.li?Liaison.panneau():cur.b?B.panneau():cur.g?G.panneau():cur.moins?moins():cur.moi?moi():cur.plus?menu():cur.avis?avisP():cur.quoi?quoi():cur.l?(cur.c?edition():fiche()+(B.grand()?B.infos(cur.l):'')):petit());sh.scrollTop=0;dates()};
const montre=c=>{cur=c;hush();fill();const was=sh.hidden;sh.hidden=dim.hidden=false;sh.scrollTop=0;H=haut();if(was){y=H;vy=0}put();lock(true);spring(0);$('st').focus({preventScroll:true})};
const copie=l=>({n:couper(l.n).b,v:couper(l.n).v,u:couper(l.n).u,t:l.t,e:l.e,q:l.q,p:l.p==null?'':String(l.p),min:seuil(l.n),pv:S.pv[net(l.n)]==null?'':String(S.pv[net(l.n)]),ry:Argent.rayon(S,l.n),f:S.cat[net(l.n)]?.f||null});
const open=(id,ed)=>{const l=S.lots.find(x=>x.id==id);if(l)montre({l,q:choix=='ok'?1:l.q,...(ed||filtre=='prix'?{c:copie(l),seul:1}:{})})};
const suite=()=>{while(cur.file?.length){const l=S.lots.find(x=>x.id==cur.file[0]);cur.file=cur.file.slice(1);if(l){cur={l,q:l.q,file:cur.file,tot:cur.tot};fill();H=haut();if(!calm())[...sh.children].slice(1).forEach(x=>x.animate([{opacity:0,transform:'translateX(28px)'},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'}));$('st').focus({preventScroll:true});return true}}return false};
const aller=k=>{if(cur)close();setTimeout(()=>k=='traiter'?(va('0'),DO.traiter()):DO[k](),calm()||sh.hidden?0:240)};
dim.onclick=()=>cur&&close();addEventListener('keydown',e=>{if(e.key=='Escape'&&cur)close()});
sh.addEventListener('change',e=>{if(e.target.id=='sq')e.target.value=cur.q;if(cur?.li)Liaison.choisit(e.target);if(cur?.g)G.change(e.target)});
sh.addEventListener('input',e=>{if(e.target.id=='sq'){const{l}=cur,x=e.target,v=parseInt(x.value);if(!(v>0))return;cur.q=Math.min(l.q,v);if(v>l.q)x.value=cur.q;sh.querySelectorAll('[data-k=ok],[data-k=jet]').forEach(b=>b.textContent=b.textContent.replace(/\d+$/,cur.q));sh.querySelector('[data-s="-1"]').disabled=cur.q<2;sh.querySelector('[data-s="1"]').disabled=cur.q>=l.q;sh.querySelector('[data-tout]').textContent=cur.q==l.q?'Just 1':'All: '+l.q;return}if(cur?.b)return B.saisie(e.target);if(cur?.g)return G.saisie(e.target);const c=cur?.c;if(!c)return;const v=e.target.value,k={ee:'e',en:'n',ev:'v',ep:'p',ev2:'pv'}[e.target.id];if(k)c[k]=v;if(e.target.id=='eq')c.q=Math.max(1,parseInt(v)||1);if(e.target.id=='em')c.min=Math.max(0,parseInt(v)||0)});
sh.addEventListener('submit',e=>{e.preventDefault();if(cur?.k)return Compte.valider();if(cur?.b)return B.valider();if(cur?.g)return G.valider();const u=snap();if(e.target.id=='mo'){S.a.nom=$('mn').value.trim();S.a.shop=$('ms').value.trim();S.a.type=sh.querySelector('[data-ty][aria-pressed=true]').dataset.ty;{const q=k=>sh.querySelector(`[data-${k}][aria-pressed=true]`).dataset[k];if(q('mo')!=Region.cur)Region.monnaie(q('mo'));if((q('da')=='mdy')!=Region.us)Region.dates(q('da'))}close();draw();toast('Saved');return}
 const{l,c}=cur,q0=l.q,mort=dead(l),t=c.p.trim(),p=prix(t),pv=c.pv.trim(),m=poidsFaux(c.v,c.u)||(t&&p==null||pv&&prix(pv)==null?'That price isn’t clear. Type 0.95, for example.':'')||Dateur.mal('ee',c.t)||corriger(l,{n:c.n.trim()&&(c.v.trim()?complet(c.n,c.v,c.u):c.n.trim()),t:c.t,e:c.e,q:c.q,p});if(m){sh.querySelector('.e').textContent=m;return}
 if(c.min!=seuil(l.n))S.min[net(l.n)]=c.min;if(pv)S.pv[net(l.n)]=prix(pv);else delete S.pv[net(l.n)];if(c.ry!=Argent.rayon(S,l.n))S.ray[net(l.n)]=Metiers.stocke(c.ry);if(!emp()){const x=S.cat[net(l.n)];if(x)if(c.f)x.f=c.f;else delete x.f}document.activeElement?.blur();if(l.q<q0){draw();cur={moins:{n:l.n,q:q0-l.q,p:l.p,ex:l.ex,at:Resultat.aTemps(S,l,now()),jete:mort||dead(l)},u};fill();H=haut();$('st').focus({preventScroll:true});return}close();draw();toast('Corrected',u)});
sh.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!cur||from?.drag)return;const d=b.dataset;if('ferme'in d)return close();if(d.bx)return B.surFiche(d.bx,cur.l);if(cur.k)return Compte.clic(b);if(cur.li)return Liaison.clic(b);if(cur.b)return B.clic(b);if(cur.g)return G.clic(b);if(d.r){cur.r=cur.r==d.r?'':d.r;b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.r==cur.r));return}if(d.ry){cur.c.ry=d.ry;presse(b);return}if(d.ef){cur.c.f=cur.c.f==+d.ef?null:+d.ef;b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.ef==cur.c.f));return}
 if(d.s||'tout'in d){cur.q=d.s?Math.max(1,Math.min(cur.l.q,cur.q+ +d.s)):cur.q==cur.l.q?1:cur.l.q;fill();sh.querySelector(d.s?`[data-s="${d.s}"]`:'[data-tout]').focus();return}
 if(d.va)return aller(d.va);
 if('mv'in d){const{moins:m,u}=cur;if(d.mv&&!(d.mv=='ok'&&m.jete))note(d.mv,m.n,m.q,m.p,m.ex,d.mv=='ok'&&m.at?{r:'date'}:{});close();draw();toast(!d.mv?'Corrected':d.mv=='jet'?pl(m.q,'thrown away'):m.at&&m.p?eur(m.q*m.p)+' saved':pl(m.q,ff()?'used':'sold'),u);return}
 if('ed'in d){cur.c=copie(cur.l);fill();H=haut();return}
 if('sur'in d){cur.sur=1;fill();return}
 if('non'in d){if(cur.sur)delete cur.sur;else if(cur.seul){close();return}else delete cur.c;fill();return}
 if('suite'in d){if(!suite()){close();draw()}return}
 if(d.m){cur.c.t=d.m;presse(b);return}if(d.u){cur.c.u=d.u;presse(b);return}if(d.ty){presse(b);return}if(d.mo||d.da){b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x==b));return}
 if(d.p){const v=pousse(b);cur.c[b.parentNode.dataset.pas=='em'?'min':'q']=v;return}
 if(d.oubli){S.mem.splice(+d.oubli,1);save();fill();return}
 if('revoir'in d){close();S.step=0;S.done=0;save();rencontre();return}
 if('vider'in d){close();Liaison.quitte();S={...fresh(),...(S.com?{rem:1}:{})};tab='0';sub='';Photos.nettoyer(new Set()).catch(()=>{});$('cg').innerHTML='';save();draw();rencontre();return}
 if(d.b){const n=cur.bas||cur.achat,u=snap();close();if(d.b=='add')remplir(n);else{if(d.b=='veut')veut(n);if(d.b=='retire')S.buy=S.buy.filter(x=>x!=n);if(d.b=='chut'){S.min[net(n)]=0;S.out=S.out.filter(x=>x!=n)}draw();toast(d.b=='veut'?n+': added to your reorder list':d.b=='retire'?'Removed from the list':'OK, I’ll stop warning you',u)}return}
 const k=d.k;if(!k)return;const{l,q}=cur,u=snap(),pick=choix,at=k=='ok'&&Resultat.aTemps(S,l,now());try{agir(l,k,q,cur.r)}catch{close();draw();return}save();
 const gone=!S.lots.includes(l)||k=='ver',msg=k=='rem'?'Marked down 30%':k=='plein'?'Discount removed':k=='ver'?'Checked, you’re keeping it':k=='sup'?'Deleted from stock':k=='jet'?pl(q,'thrown away'):at&&l.p?eur(q*l.p)+' saved':pl(q,ff()?'used':'sold'),back=()=>{u();if(cur)close()};
 if(cur.file&&suite()){draw();toast(msg,back,1);return}
 const li=document.querySelector(`[data-l="${l.id}"]`);close();if(pick){va('3',{s:'stk'});toast(msg,back);return}
 if(gone&&tab=='0'&&li&&!calm()){li.animate([{height:li.offsetHeight+'px',opacity:1},{height:0,opacity:0}],{duration:300,easing:'cubic-bezier(.3,.8,.2,1)',fill:'forwards'}).onfinish=draw}else draw();
 toast(msg,back)});
sh.addEventListener('pointerdown',e=>{if(!cur||B.grand()&&(e.pointerType=='mouse'||e.target.closest('input,textarea,button'))||!B.grand()&&sh.classList.contains('ed')&&!e.target.closest('.grip'))return;from={y:axe(e),z:B.grand()?e.clientY:e.clientX,at:y,h:[[e.timeStamp,axe(e)]],id:e.pointerId};if(!e.target.closest('button')){cancelAnimationFrame(raf);vy=0}});
sh.addEventListener('pointermove',e=>{if(!from||from.up||from.doigt||!cur)return;const d=axe(e)-from.y;if(!from.drag&&B.grand()&&Math.abs((B.grand()?e.clientY:e.clientX)-from.z)>Math.abs(d)+4){from=null;return}if(!from.drag&&Math.abs(d)<10)return;if(!from.drag){from.drag=1;from.y=axe(e);from.at=y;cancelAnimationFrame(raf);sh.setPointerCapture(from.id)}
 y=from.at+axe(e)-from.y;from.h.push([e.timeStamp,axe(e)]);from.h=from.h.slice(-5);put()});
const up=()=>{if(!from||from.up)return;from.up=1;if(!cur){from=null;return}if(!from.drag){from=null;spring(0);return}const h=from.h,a=h[0],b=h.at(-1),v=b[0]>a[0]?(b[1]-a[1])/(b[0]-a[0])*1000:0;setTimeout(()=>from=null,0);vy=v;if(y+v/1000*.99/.01>Math.min(H/2,120))close();else spring(0)};
for(const t of['pointerup','pointercancel'])sh.addEventListener(t,()=>{if(!from?.doigt)up()});
/* téléphone, panneau qui défile : quand on est tout en haut, glisser vers le bas n'importe où le ferme. Vers le haut, il défile normalement */
let doigt=null;const seul=e=>e.touches.length==1?e.touches[0]:null;
sh.addEventListener('touchstart',e=>{const t=seul(e);doigt=t&&cur&&!from&&!B.grand()&&sh.classList.contains('ed')&&sh.scrollTop<=0&&!e.target.closest('.grip,textarea,select,input[type=range]')?{x:t.clientX,y:t.clientY}:null},{passive:true});
sh.addEventListener('touchmove',e=>{const t=seul(e);if(!doigt||!t||!cur){doigt=null;return}const dx=t.clientX-doigt.x,dy=t.clientY-doigt.y;
 if(!from){if(Math.abs(dx)<7&&Math.abs(dy)<7)return;if(dy<=Math.abs(dx)||sh.scrollTop>0){doigt=null;return}cancelAnimationFrame(raf);document.activeElement?.matches?.('input')&&document.activeElement.blur();from={doigt:1,drag:1,y:t.clientY,at:y,h:[[e.timeStamp,t.clientY]]}}
 if(e.cancelable)e.preventDefault();y=from.at+t.clientY-from.y;from.h.push([e.timeStamp,t.clientY]);from.h=from.h.slice(-5);put()},{passive:false});
for(const t of['touchend','touchcancel'])sh.addEventListener(t,()=>{doigt=null;if(from?.doigt)up()},{passive:true});

let tm,undo;const hush=()=>{clearTimeout(tm);$('toast').hidden=true;undo=null};
const toast=(t,u,haut,nom='Undo')=>{hush();undo=u;$('toast').classList.toggle('up',!!haut);$('toast').innerHTML=`<span>${esc(t)}</span>${u?`<button>${nom}</button>`:''}`;$('toast').hidden=false;$('note').hidden=true;tm=setTimeout(hush,5000)};
$('toast').onclick=e=>{if(e.target.closest('button')&&undo){const u=undo;hush();u()}};
$('tabs').innerHTML=[['Home',I.maison],['Add',I.plus],['Stock',I.cmd],['Report',I.courbe],['Profile',I.profil]].map((x,i)=>`<button data-t="${i}"${i==1?' class="xl"':''}>${ic(x[1])}${x[0]}</button>`).join('');$('tabs').children[2].insertAdjacentHTML('afterend',`<button id="fab" aria-label="Assistant, ask Leo"><i><leo-bot pose="icone" aria-hidden="true"></leo-bot></i><span class="court">Assistant</span><span class="long">Ask Leo</span></button>`);
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b?.dataset.t){G.debut();va(b.dataset.t)}};
$('ret').onclick=()=>DO.retour();
$('haut').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id=='chercher')return B.chercher();if(b.id=='logo'){G.debut();return va('0')}DO[b.dataset.do]()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S.done&&S.day!==now()&&!cur){draw();plan()}});

/* --- Conversation --- */
const court=r=>({vendus:r.vq,sauve:r.sv,nsauve:r.sq,jetes:r.jq,perdu:r.jv,plusVendus:r.V.slice(0,3),plusJetes:r.J.slice(0,3)});
const DIT={ok:()=>USE(),jet:()=>'Thrown away',rem:()=>'Marked down 30%',ver:()=>'Checked and kept',add:()=>'added',cor:()=>'corrected',sup:()=>'deleted',inv:()=>'stock count difference'};
const ctx=()=>({type:metier().nom,metier:metier(),prenom:S.a.nom,commerce:S.a.shop,date:day(0).toLocaleDateString(Region.loc,{weekday:'long',day:'numeric',month:'long',year:'numeric'}),produits:S.lots.map(l=>({id:l.id,nom:l.n,mention:l.t,jours:left(l),quantite:l.q})),prix:Object.values(S.cat).concat(S.lots).filter(x=>x.p!=null&&!x.ex).map(x=>({nom:x.n,prix:x.p})),racheter:S.buy,bas:bas().map(x=>({nom:x.n,quantite:x.q})),souci:NEED[S.a.need]?.[0],memoire:S.mem,actions:S.hist.filter(h=>h.d==now()&&h.n).slice(-20).map(h=>`${DIT[h.k]()}: ${h.q} × ${h.n}`),employe:emp(),jour:court(stats(J(0),J(0))),hier:court(stats(J(-1),J(-1))),semaine:court(stats(...periode('s')[0])),mois:court(stats(...periode('m')[0])),aTraiter:todo().map(l=>l.id),argent:G.pourLeo(),origine:Object.values(S.cat).filter(x=>x.f).map(x=>({nom:x.n,f:x.f})),carnet:S.fou.map(f=>({id:f.id,nom:f.n,tel:f.tel,mail:f.mail||'',jour:f.j})),echanges:S.h.slice(-10)});
const fond=()=>{$('cg').scrollTop=1e6},line=(c,t)=>{$('cg').insertAdjacentHTML('beforeend',`<p class="${c} new">${esc(t)}</p>`);fond();return $('cg').lastElementChild};
new ResizeObserver(()=>fond()).observe($('cg'));
const fini=(el,t,back)=>{draw();el.className='fiche ok';el.innerHTML=`<span>${esc(t)}</span><button>Undo</button>`;el.querySelector('button').onclick=()=>{back();el.innerHTML='<span>Undone</span>';mood('idle')};setTimeout(()=>el.querySelector('button')?.remove(),5000);mood('success',2600);fond()};
const card=h=>{const e=document.createElement('div');e.className='fiche';e.innerHTML=h;$('cg').append(e);dates();fond();return e};
const ajout=i=>{let q=Math.max(1,Math.min(9999,Math.round(+i.quantite)||1)),t=['DLC','DDM'].includes(i.mention)?i.mention:'';const id='f'+uid();
 const e=card(`<label for="${id}n">Product<input id="${id}n" maxlength="60" autocomplete="off" value="${esc(String(i.produit||'').slice(0,60)).replace(/\u00a0/g,' ')}"></label><div class="k"><button data-q="-1" aria-label="One less">${ic(I.moins)}</button><span aria-live="polite"></span><button data-q="1" aria-label="One more">${ic(I.plus)}</button></div><label>What’s written on the pack</label>${mention(t)}<p class="s sg"></p><div class="ld"><label for="${id}dt">The date</label>${Dateur.champ({id:id+'d',e:isDate(i.date)?i.date:''})}</div><p class="e" role="alert"></p><div class="two"><button data-x>Cancel</button><button class="p" data-ok>Confirm</button></div>`);
 const paint=()=>e.querySelector('.k span').textContent=q;paint();
 // mention proposée quand le produit est connu de la base ; le commerçant vérifie et confirme
 if(!t)Produits.mention(String(i.produit||'')).then(m=>{if(!m||t||!e.querySelector('[data-ok]'))return;t=m;presse(e.querySelector(`[data-m=${m}]`));e.querySelector('.sg').textContent='Suggested. Check it on the pack.';fond()}).catch(()=>{});
 e.onclick=v=>{const b=v.target.closest('button');if(!b)return;if(b.dataset.q){q=Math.max(1,Math.min(999,q+ +b.dataset.q));paint()}else if(b.dataset.m){t=b.dataset.m;e.querySelector('.sg').textContent='';presse(b)}else if('x'in b.dataset)e.remove();
  else if('ok'in b.dataset){const n=$(id+'n').value.trim(),back=snap(),m=Dateur.mal(id+'d',t)||ajouter(n,t,$(id+'d').value,q,null);e.querySelector('.e').textContent=m;if(m){mood('warning',2500);fond();return}fini(e,`${q} × ${n} in stock`,back)}}};
const NOM={vendu:'Sold',utilise:'Used',jete:'Thrown away',remise:'Marked down 30%'},CLE={vendu:'ok',utilise:'ok',jete:'jet',remise:'rem'};
const traiter=i=>{const l=S.lots.find(x=>x.id==i.id);if(!l)throw Error('Product not found in stock.');if(!NOM[i.action])throw Error('Unknown action.');if(dead(l)&&i.action!='jete')throw Error('Past its use-by date: the only possible action is “jete”.');
 const q=i.action=='remise'?l.q:Math.max(1,Math.min(l.q,Math.round(+i.quantite)||l.q)),e=card(`<b class="n">${NOM[i.action]}: ${q} × ${esc(l.n)}</b><div class="two"><button data-x>Cancel</button><button class="p" data-ok>Confirm</button></div>`);
 e.onclick=v=>{const b=v.target.closest('button');if(!b)return;if('x'in b.dataset)e.remove();else if('ok'in b.dataset){const c=S.lots.find(x=>x.id==l.id);if(!c||c.q<q){e.innerHTML='<span>The stock has changed, ask me again.</span>';return}const back=snap();agir(c,CLE[i.action],q);fini(e,`${NOM[i.action]}: ${q} × ${l.n}`,back)}}};
const racheter=i=>{const n=String(i.produit||'').trim().slice(0,60);if(!n)throw Error('Name missing.');const e=card(`<b class="n">To reorder: ${esc(n)}</b><div class="two"><button data-x>Cancel</button><button class="p" data-ok>Confirm</button></div>`);e.onclick=v=>{const b=v.target.closest('button');if(!b)return;if('x'in b.dataset)e.remove();else if('ok'in b.dataset){const back=snap();veut(n);fini(e,n+' to reorder',back)}}};
const retenir=i=>{const f=String(i.fait||'').trim().slice(0,140);if(!f)throw Error('Nothing to remember.');if(!S.mem.includes(f))S.mem=[...S.mem,f].slice(-30);save();const e=card(`<span>I’ll remember: ${esc(f)}</span><button>Forget</button>`);e.classList.add('ok');e.querySelector('button').onclick=()=>{S.mem=S.mem.filter(x=>x!=f);save();e.innerHTML='<span>Forgotten</span>'}};
// boutons sous une réponse de Léo : chaque réponse mène à une action
const suites=B=>{if(!B?.length)return;const e=document.createElement('div');e.className='go new';e.innerHTML=B.map((b,i)=>b.url?`<a class="${i?'':'p'}" href="${esc(b.url)}">${esc(b.t)}</a>`:`<button class="${i?'':'p'}" data-i="${i}">${esc(b.t)}</button>`).join('');$('cg').append(e);fond();
 e.onclick=v=>{const b=B[v.target.closest('button')?.dataset.i];if(!b)return;e.remove();
  if(b.racheter){const back=snap();b.racheter.forEach(veut);fini(card(''),b.racheter.join(', ')+' to reorder',back)}else if(b.retenir)retenir({fait:b.retenir});else if(b.demande)ask(b.demande);
  else{bye();if(b.ouvrir)setTimeout(()=>open(b.ouvrir,b.corriger),calm()?0:300);else if(b.fou||b.g||b.jour)setTimeout(()=>b.jour?G.ouvrir('rec',0,{d:b.jour}):G.ouvrir(b.g||'fou',b.fou),calm()?0:300);else if(b.chez)G.chez(b.chez);else if(b.va=='traiter'){va('0');setTimeout(DO.traiter,calm()?0:300)}else DO[b.va]()}}};
let turn=0,ct;const mood=(m,ms)=>{clearTimeout(ct);$('cl').state=m;if(ms)ct=setTimeout(()=>$('cl').state='idle',ms)};
const ask=async t=>{if(!t)return;const me=++turn;$('cg').querySelectorAll('.go').forEach(x=>x.remove());$('cg').querySelectorAll('.pense').forEach(x=>x.remove());line('m',t);line('l pense','');mood('thinking');let p=null,cards=[];const pense=$('cg').lastElementChild;pense.innerHTML='<i></i><i></i><i></i>';
 const wrap=f=>async i=>{if(me!=turn)return'Request cancelled.';f(i||{});cards.push($('cg').lastElementChild);return'Card shown. Nothing is done yet: the shopkeeper must confirm.'};
 const outils=[{name:'preparer_ajout',description:'Shows a card to add a product to stock.',inputSchema:{type:'object',properties:{produit:{type:'string'},quantite:{type:'integer',description:'Number of items'},mention:{type:'string',enum:['DLC','DDM'],description:'Only if the shopkeeper said it'},date:{type:'string',description:'YYYY-MM-DD, only if the shopkeeper said it'}},required:['produit','quantite']},execute:wrap(ajout)},
 {name:'preparer_traitement',description:'Shows a card to mark a product in stock as sold, used, thrown away or marked down.',inputSchema:{type:'object',properties:{id:{type:'integer',description:'id of the product in stock'},action:{type:'string',enum:Object.keys(NOM)},quantite:{type:'integer'}},required:['id','action']},execute:wrap(traiter)},
 {name:'preparer_rachat',description:'Shows a card to add a product to the reorder list.',inputSchema:{type:'object',properties:{produit:{type:'string'}},required:['produit']},execute:wrap(racheter)},
 ...[['preparer_depense','dep','Shows a card to log an expense (rent, electricity…), not goods.',{montant:{type:'number'},type:{type:'string',enum:Object.keys(Argent.TYPES)},note:{type:'string'},date:{type:'string',description:'YYYY-MM-DD, only if said'}}],['preparer_recette','rec','Shows a card to log a day’s total sales.',{montant:{type:'number'},date:{type:'string',description:'YYYY-MM-DD, only if said'}}],['preparer_achat','ach','Shows a card to log a purchase of goods.',{montant:{type:'number'},fournisseur:{type:'string'},a_payer:{type:'boolean'},echeance:{type:'string'},date:{type:'string'}}]].map(([name,g,description,properties])=>({name,description,inputSchema:{type:'object',properties,required:[]},execute:wrap(i=>G.fiche(g,i))})),
 {name:'retenir',description:'Remembers a lasting, useful fact about the business. The shopkeeper sees it and can have it forgotten.',inputSchema:{type:'object',properties:{fait:{type:'string'}},required:['fait']},execute:async i=>{if(me!=turn)return'Request cancelled.';retenir(i||{});return'Remembered.'}}];
 const show=x=>{if(me!=turn||!x)return;pense.remove();if(!p){p=line('l',x);if(cards[0]?.isConnected)$('cg').insertBefore(p,cards[0]);mood('speaking')}p.textContent=fine(x).replace(/ ([?!:])/g,'\u00a0$1');fond()};
 let a;try{a=await Cerveau.demander(t,ctx(),outils,show)}catch(e){console.warn(e);a={etat:'warning',texte:'I can’t answer. The app still works without me.'}}
 if(me!=turn)return;show(a.texte);suites(a.boutons);S.h.push({role:'user',content:t},{role:'assistant',content:a.texte});S.h=S.h.slice(-20);save();
 mood(a.etat=='idle'?'speaking':a.etat,Math.min(5000,900+a.texte.length*22))};
// ce que Léo propose dépend de la journée : d'abord ce qui presse, puis ses raccourcis habituels
const idees=()=>{const X=[],m=stats(...periode('m')[0]);if(todo().length)X.push([I.cal,'What expires soon?']);if(bas().length)X.push([I.caddie,'What should I reorder?']);if(!emp()&&Argent.apayer(S).length)X.push([I.facture,'Which bills are due?']);if(m.jq)X.push([I.poub,'What do I throw away most?']);if(!emp()&&S.lots.some(l=>l.p!=null))X.push([I.recette,'What is my stock worth?']);
 const D={'My sales':I.vente,'My stock':I.cmd,'My results':I.courbe,'Tips':I.idee};return[...X.slice(0,2),...Cerveau.raccourcis.map(t=>[D[t]||I.bulle,t])]};
const proposeIdees=()=>{$('chips').innerHTML=idees().map(([i,t])=>`<button>${ic(i)}<span>${esc(t)}</span></button>`).join('')};
$('chips').onclick=e=>{const b=e.target.closest('button');if(b)ask(b.textContent)};
$('ask').onsubmit=e=>{e.preventDefault();Voix.annule();const t=$('cq').value.trim();$('cq').value='';repos();if(t)ask(t)};
// parler : le bouton est un micro quand le champ est vide, une flèche quand il y a du texte
const bascule=()=>{const v=!$('cq').value.trim();$('cm').hidden=!v;$('ce').hidden=v};
const repos=t=>{$('chat').classList.remove('ecoute');$('cm').setAttribute('aria-label','Speak');$('cq').placeholder='Type or speak';$('ch').textContent=t||'';bascule()};
// deuxième appui sans rien dire : son clavier n'a peut-être pas de micro
let aideMicro=0;const clavier=()=>{const encore=Date.now()-aideMicro<6e4;aideMicro=encore?0:Date.now();$('ch').textContent=encore?'No microphone on your keyboard? Go to Settings › General › Keyboard and turn on Dictation.':'Tap the microphone at the bottom of your keyboard and speak. Then send.';$('cq').placeholder='Speak with the keyboard’s microphone';$('cq').focus()};
// clavier ouvert : la conversation tient dans la partie visible, la croix et le champ restent à l'écran
// pareil pour la création du compte et les premières questions ; dans un panneau, le champ remonte au-dessus du clavier
const PLEINS=['chat','porte','hi'],cadre=()=>{const v=globalThis.visualViewport,h=document.documentElement,E=parseFloat(h.style.getPropertyValue('--ecran'))||h.clientHeight,a=document.activeElement,ouvert=/INPUT|TEXTAREA/.test(a?.tagName)&&v.scale==1&&v.height<E*.85;
 for(const id of PLEINS){const c=$(id),o=ouvert&&!c.hidden&&c.contains(a),avant=c.classList.contains('clav');if(!o&&!avant)continue;c.classList.toggle('clav',o);Object.assign(c.style,o?{top:v.offsetTop+'px',height:v.height+'px',bottom:'auto'}:{top:'',height:'',bottom:''});if(o&&id=='chat')fond();if(o&&id=='hi')c.querySelector('.log').scrollTop=1e6;if(o&&id=='porte'&&!avant)c.scrollTop=0}
 clearTimeout(monte);if(ouvert&&cur&&sh.contains(a))monte=setTimeout(()=>champ(a,E),120);else if(sh.style.getPropertyValue('--clav')){sh.style.removeProperty('--clav');if(cur)H=haut()}};
let monte=0;const champ=(a,E)=>{const v=visualViewport,bas=()=>a.getBoundingClientRect().bottom-(v.offsetTop+v.height-24);if(!cur||document.activeElement!=a||!a.isConnected||bas()<=0)return;
 sh.style.setProperty('--clav',E-v.height+'px');H=haut();if(bas()>0)sh.scrollTop+=bas()};
if(globalThis.visualViewport){for(const t of['resize','scroll'])visualViewport.addEventListener(t,cadre);for(const id of[...PLEINS,'sheet'])for(const t of['focusin','focusout'])$(id).addEventListener(t,()=>setTimeout(cadre,60))}
const RATE={page:'This page isn’t allowed to use the microphone. Open Irbah in Safari or from its icon.',refuse:'The microphone was refused. Reload the page, tap the microphone and choose Allow.',micro:'The iPhone is blocking the microphone. Go to Settings › Apps › Safari › Microphone.',vocale:'Go to Settings › Privacy & Security › Speech Recognition, and turn on Safari.',dictee:'Go to Settings › General › Keyboard and turn on Dictation.',occupe:'The microphone is already in use. Close the other app using it and try again.',reseau:'No connection. You can type.',muet:'The microphone won’t start. Try again.',silence:'I didn’t hear anything. Tap the microphone and try again.'};
let echecs=0; // après deux essais ratés, le bouton ouvre le clavier : son micro marche toujours
const ecoute=aide=>{if($('chat').classList.contains('ecoute'))return Voix.stop();
 if(echecs>1||S.sansmic&&Installe.dedans()){echecs=0;return clavier()}
 // S.vx : si l'autorisation recharge la page, on rouvre la conversation au bon endroit
 S.vx=Date.now();save();const pret=()=>{S.vx=0;save();$('cq').placeholder='I’m listening…';$('ch').textContent=aide||'I’m listening. Speak now.'};
 const ok=Voix.ecouter({pret,partiel:t=>{$('cq').value=t;$('cq').scrollLeft=1e5},fini:t=>{echecs=0;S.vx=0;$('cq').value='';repos();ask(t)},rate:c=>{echecs++;if(Installe.dedans()&&/page|dictee|muet/.test(c)){echecs=2;S.sansmic=1} // l'iPhone n'offre pas toujours l'écoute aux applis installées : on passe au clavier
  if(!/page|refuse/.test(c)){S.vx=0;save()}$('cq').value='';repos(RATE[c]+(echecs>1&&c!='reseau'?' Or tap the microphone again: I’ll open the keyboard, with its own microphone.':''));mood('idle')}});
 if(!ok){S.vx=0;save();return clavier()}$('chat').classList.add('ecoute');$('cm').hidden=false;$('ce').hidden=true;$('cm').setAttribute('aria-label','I’ve finished speaking');$('cq').placeholder='One moment…';$('ch').textContent='If you’re asked, allow the microphone.';mood('idle')};
$('cm').onclick=()=>ecoute();$('cq').oninput=bascule;
const grow=[{opacity:0,transform:'scale(.2)',borderRadius:'60px'},{opacity:1,transform:'none',borderRadius:'0px'}],ease={duration:380,easing:'cubic-bezier(.2,.8,.2,1)'};let ca;const venir=()=>B.grand()?[{transform:'translateX(102%)'},{transform:'none'}]:grow;document.addEventListener('click',e=>{if(B.grand()&&!$('chat').hidden&&!e.target.closest('#chat,#fab,#sheet,#toast,#pal')&&(e.target==document.body||e.target==document.documentElement))bye()});
const parler=()=>{hush();repos();proposeIdees();$('note').hidden=true;const c=$('chat');c.hidden=false;lock(true);if(!$('cg').children.length)S.h.length?S.h.forEach(x=>line(x.role=='user'?'m':'l',x.content)):line('l',`Hi${S.a.nom?' '+S.a.nom:''}! How can I help?`);mood('greeting',2800);if(!calm()){ca?.cancel();ca=c.animate(venir(),ease)}$('ct').focus({preventScroll:true})};
const bye=()=>{Voix.annule();repos();const c=$('chat');lock(false);$('fab').focus({preventScroll:true});if(calm()){c.hidden=true;return}ca?.cancel();ca=c.animate([...venir()].reverse(),{...ease,duration:240});ca.onfinish=()=>c.hidden=true};
$('fab').onclick=parler;$('cx').onclick=bye;addEventListener('keydown',e=>{if(e.key=='Escape'&&!$('chat').hidden)bye()});

// l'autorisation de la caméra recharge la page : on revient au bon endroit
if(S.done&&S.scan&&Date.now()-S.scan<9e4){const g=S.scg;tab=g?'2':'1';if(g)choix=g;S.scan=0;relance=true;setTimeout(()=>g?Z.lance(g):DO.scan(),50)}
const Vt=Ventes({S:()=>S,esc,uni,pl,ic,I,fd,net,toast,ff,dead,agir,snap,save,now,va,relie:()=>Liaison.ouvrir(),titre:(...a)=>G.titre(...a),draw:()=>draw()});
Liaison.lie({S:()=>S,esc,pl,eur,ic,I,toast,montre,close,fill,sh,emp,cur:()=>cur,compte:()=>Compte.ouvrir(),ventes:()=>DO.ventes(),recette:d=>G.ouvrir('rec',0,d?{d}:{}),montre0(){if(S.done)signes()}});
$('app').addEventListener('change',e=>{Vt.change(e.target)});
const Ry=Rayons({esc,fine,ic,I,$,draw:()=>draw()});
const Rs=Reste({Ry,dans,S:()=>S,$,esc,uni,pl,ic,I,net,toast,ff,dead,agir,note,snap,save,now,va,titre:(...a)=>G.titre(...a),draw:()=>draw()});
const Z=Serie({S:()=>S,esc,uni,pl,ic,I,net,toast,ff,dead,cle,complet,agir,snap,save,scanner,montre,close,sh,va,draw:()=>draw()});
const Ai=Aide.panneau({montre,esc,close,envoyer,sh});
const B=Bureau({uni,fill:()=>{fill();H=haut()},serie:()=>Z,aide:()=>Ai,S:()=>S,$,esc,eur,pl,ic,I,fd,at,now,jours,isDate,net,uid,toast,snap,save,draw:()=>draw(),montre,close,vide,ff,bas,envoyer,agir,ajouter,veut,when,lock,lu:c=>lu(c),aller:k=>aller(k),open:id=>open(id),remplir:n=>remplir(n),trouve:()=>trouve(),mvts:n=>mvts(n),mvLi:h=>G.mvLi(h),nomF:f=>G.nomF(f),titre:(...a)=>G.titre(...a),gestion:()=>G,menuL,peut,sh,cur:()=>cur,
 oublie(n){S.buy=S.buy.filter(x=>net(x)!=net(n));S.out=S.out.filter(x=>net(x)!=net(n))},demander(t){parler();ask(t)}});
B.large.addEventListener('change',()=>{if(cur){sh.hidden=dim.hidden=true;cur=null;y=0;lock(false)}if(S.done)draw()});
$('cote2').onclick=e=>{const b=e.target.closest('button');if(b)DO[b.dataset.do]()};
// une copie de cet appareil, mise de côté avant de le remplacer par ce qui est en ligne
// c'est le commerce noté dans la copie qui dit à qui elle est : jamais montrée à un autre compte
const cote=()=>{try{const o=Memoire.ouvre(localStorage.getItem(KEY+'-avant'));return o&&(!o.com||o.com==S.com)?o:null}catch{return null}};
const deCote=()=>{try{localStorage.setItem(KEY+'-avant',Memoire.ferme(S))}catch{}};
Compte.lie({montre,close,toast,esc,fine,sh,inerte,cur:()=>cur,a:()=>S.a,pret:()=>!!S.done,connu:()=>!!(S.done||S.deja),vraies:()=>!!S.done&&Ligne.vraies(S),emp,envoyer,gestes:id=>{const k=(S.eq||[]).findIndex(x=>x.i==id)+1,n=k?S.hist.filter(h=>h.a==k&&h.d==now()&&h.n).length:0;return n?pl(n,'action')+' today':''},detache(){Ligne.detache(S);save()},reprise:()=>debut(),
 oublie(){localStorage.removeItem(KEY+'-avant');S={...fresh(),deja:1};B.oubli();Z.oubli();$('cg').innerHTML='';tab='0';sub='';Photos.nettoyer(new Set()).catch(()=>{});save();draw()},
 async arrive(c){const E=c?.r=='employe';if(c&&S.com!=c.id&&(S.com||E)){if(S.done&&Ligne.vraies(S))deCote();S=fresh();B.oubli()}if(E)S.role='employe';if(c&&!S.done){S.a={nom:c.p||'',shop:c.n,type:c.t,need:'tout'};S.step=4;S.done=1;$('hi').hidden=true;tab='0';sub='';save();await Ligne.va();draw()}else if(S.done)Ligne.va()}});
const G=Gestion({Ry,dans,uni,S:()=>S,cote:()=>cote(),$,esc,eur,pl,ic,I,fd,at,now,jours,isDate,net,uid,toast,snap,save,draw:()=>draw(),va,montre,fill,close,presse,vide,ff,note,bas,envoyer,copier,card,fini,fond,fresh,sh,cur:()=>cur,patron,remplacer:(o,neuf)=>{const r=neuf&&S.com?{rem:1}:{};B.oubli();S={...fresh(),...o,...r};reveil();save()}});
// iPhone, appli installée : la taille de l'écran et la marge du bas sont mesurées une fois pour toutes (iOS les change après le clavier ou selon la longueur de la page). Ne jamais suivre visualViewport.offsetTop : il bouge quand on tire la page, et la barre partait à l'envers
if(navigator.standalone===true&&/iPhone|iPod/.test(navigator.userAgent)){const h=document.documentElement,bas={},vv=globalThis.visualViewport;const cale=()=>{const c=Math.abs(globalThis.orientation||0)==90,H=c?Math.min(screen.width,screen.height):Math.max(screen.width,screen.height);h.style.removeProperty('--bot');bas[c]=Math.max(bas[c]||0,parseFloat(getComputedStyle($('mesure')).paddingBottom)||0);h.style.setProperty('--bot',bas[c]+'px');h.style.setProperty('--ecran',H+'px');h.classList.add('fixe')};
 cale();for(const t of['resize','orientationchange','pageshow'])addEventListener(t,cale);vv?.addEventListener('resize',cale);addEventListener('focusout',()=>setTimeout(cale,350))}
reveil();draw();
Produits.pret().then(()=>{if(tab=='1')sug();else if(tab=='2'&&document.activeElement?.id!='find')draw()}).catch(()=>{});
Ligne.lance({S:()=>S,now,uid,relache(){hush();gel=0},
 calme:tout=>!undo&&!cur?.u&&Date.now()>gel&&(!tout||(!cur||!!cur.k)&&$('chat').hidden&&$('hi').hidden),
 exclu(){if(cur)close();if(!$('chat').hidden)bye();hush();Compte.vide();Compte.exclu()},
 garde(){try{localStorage.setItem(KEY,Memoire.ferme(S))}catch{save()}},
 redessine(){B.oubli();reveil();if(!$('app').contains(document.activeElement)||!document.activeElement.matches('input,textarea'))draw();else save()},copie:deCote,
 repart(){S={...fresh(),a:S.a,step:4,done:1,...(S.role?{role:S.role}:{}),...(S.eq?{eq:S.eq}:{}),mem:S.mem,h:S.h,per:S.per,note:S.note,sauve:S.sauve,nid:S.nid,ids:S.ids};B.oubli()},
 etat(){if(S.done)signes();if(cur?.k=='dedans')fill();const k=Ligne.etat();if(k=='choix'&&!cur&&$('hi').hidden&&$('chat').hidden)Compte.ouvrir();if(k=='dehors')toast('You’ve been signed out',()=>Compte.porte({login:1},()=>Ligne.va()),0,'Sign in')}});
// le même Irbah ouvert dans deux fenêtres : chacune reprend ce que l'autre vient d'écrire
addEventListener('storage',e=>{if(e.key!=KEY||!e.newValue)return;try{S={...fresh(),...Memoire.ouvre(e.newValue)}}catch{return}B.oubli();if(cur?.l)close();if(S.done&&!cur&&!document.activeElement?.matches('input,textarea')){jour();$('list').innerHTML=fine(V[tab]());if(tab=='2')B.barre()}});
const debut=()=>{if(S.done){plan();Liaison.suite();const k=new URLSearchParams(location.search).get('va');if(k){history.replaceState(null,'','./en');if(['scan','depense','recette'].includes(k))DO[k]()}}else rencontre()};
const entree=()=>Compte.debut(debut);if(Installe.utile()&&Installe.premiere()&&!S.done&&!/[?&#](code|error)=/.test(location.href)){inerte(true);Installe.ouvrir(entree)}else entree();
Installe.suivre(maj=>toast('New version of Irbah',maj,0,'Update'));
setTimeout(()=>Photos.nettoyer(new Set(G.photos())).catch(()=>{}),3000);
// l'autorisation du micro recharge la page : on rouvre la conversation
if(S.done&&S.vx&&Date.now()-S.vx<6e4){S.vx=0;save();parler();$('ch').textContent='Tap the microphone and speak.'}
}
