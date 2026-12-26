/* Les comptes de NIVO : uniquement des calculs, aucun affichage. Tout part de ce que le commerçant a noté.
   Règles : une donnée manquante donne null (l'écran dit ce qui manque), jamais une valeur inventée.
   - Recettes      = totaux encaissés notés jour par jour (S.rec)
   - Marchandises  = achats notés (S.ach), à leur date d'achat, payés ou non
   - TVA (S.tva, au choix) = part de TVA dans les recettes − part de TVA dans les marchandises, aux taux donnés par le commerçant
   - Marge brute estimée = recettes − marchandises − TVA
   - Résultat estimé     = marge brute − dépenses (S.dep)
   - Pertes : montrées à part, jamais retirées une 2e fois (elles sont déjà dans les marchandises achetées)
   - Trésorerie = ce qui est entré − ce qui est vraiment payé ; le reste à payer est montré à côté */
const Argent=(()=>{
const c2=n=>Math.round(n*100)/100,som=(L,f)=>c2(L.reduce((s,x)=>s+(f(x)||0),0));
const vus=new Map(),net=s=>{let r=vus.get(s);if(r==null){r=String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\u00a0/g,' ').trim();if(vus.size>2e4)vus.clear();vus.set(s,r)}return r}; // gardé en mémoire : appelé des milliers de fois
const p2=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()),at=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
const plus=(s,n)=>{const d=at(s);d.setDate(d.getDate()+n);return iso(d)},ecart=(a,b)=>Math.round((at(b)-at(a))/864e5);
/* « 1 250,50 € » → 1250.5 ; tout ce qui est ambigu est refusé (null) */
const montant=(v,zero)=>{const t=String(v??'').replace(/[\s\u00a0\u202f€]/g,'');if(!/^\d{1,7}([.,]\d{1,2})?$/.test(t))return null;const n=parseFloat(t.replace(',','.'));return n>0||zero?n:null};
const TYPES={loyer:'Loyer',energie:'Électricité, eau',salaire:'Salaires',tel:'Téléphone, internet',assur:'Assurance',impot:'Impôts, taxes',materiel:'Matériel, entretien',transport:'Transport',autre:'Autre'};
const RAISON={date:'Date passée',abime:'Abîmé',vol:'Volé',autre:'Autre'};

/* mois k : 0 = en cours, -1 = le précédent… ; le mois en cours s'arrête aujourd'hui */
const mois=(auj,k=0)=>{const d=at(auj),a=new Date(d.getFullYear(),d.getMonth()+k,1,12),f=new Date(d.getFullYear(),d.getMonth()+k+1,0,12);return[iso(a),k==0?auj:iso(f)]};
/* même durée le mois d'avant, pour comparer ce qui est comparable */
const avant=(auj,k=0)=>{const[a,b]=mois(auj,k-1);if(k)return[a,b];const n=at(auj).getDate(),fin=at(a.slice(0,8)+'01');fin.setMonth(fin.getMonth()+1,0);return[a,a.slice(0,8)+p2(Math.min(n,fin.getDate()))]};

const total=(S,a,b)=>{const dans=d=>d>=a&&d<=b,R=Object.entries(S.rec).filter(([d])=>dans(d)),A=S.ach.filter(x=>dans(x.d)),D=S.dep.filter(x=>dans(x.d)),J=S.hist.filter(h=>h.k=='jet'&&!h.ex&&dans(h.d));
 const rec=som(R,x=>x[1]),ach=som(A,x=>x.m),dep=som(D,x=>x.m),cat={};for(const x of D)cat[x.c]=c2((cat[x.c]||0)+x.m);
 const part=(m,t)=>m-m/(1+(t||0)/100),tva=S.tva?c2(part(rec,S.tva.v)-part(ach,S.tva.a)):0,marge=R.length&&rec>0&&A.length?c2(rec-ach-tva):null,paye=c2(som(S.ach.filter(x=>x.paye&&dans(x.paye)),x=>x.m)+dep);
 return{rec,jours:R.length,sur:ecart(a,b)+1,ach,nach:A.length,dep,ndep:D.length,cat:Object.entries(cat).sort((x,y)=>y[1]-x[1]),jete:som(J,h=>h.v),njete:J.reduce((s,h)=>s+h.q,0),jsans:J.some(h=>h.v==null),
  marge,tva,taux:marge==null?null:Math.round(marge/(S.tva?rec/(1+S.tva.v/100):rec)*100),res:marge!=null&&D.length?c2(marge-dep):null,paye,solde:R.length||paye?c2(rec-paye):null}};

/* factures pas encore payées, la plus urgente d'abord */
const apayer=S=>S.ach.filter(x=>!x.paye).sort((x,y)=>(x.ech||'9999').localeCompare(y.ech||'9999'));

/* dépenses qui reviennent chaque mois : écrites le jour prévu, une seule fois par mois, même si on supprime ensuite la ligne */
const mensuelles=(S,auj,uid)=>{let n=0;for(const r of S.rep){let[y,m]=r.der.split('-').map(Number);for(;;){m++;if(m>12){m=1;y++}const f=new Date(y,m,0).getDate(),d=y+'-'+p2(m)+'-'+p2(Math.min(r.j,f));if(d>auj)break;S.dep.push({id:uid(),d,m:r.m,c:r.c,n:r.n,r:r.id});r.der=y+'-'+p2(m);n++}}return n};

/* prix d'achat vus à chaque ajout au stock : hausses, baisses et fournisseur le moins cher */
const prix=S=>{const P={};for(const h of S.hist)if(h.k=='add'&&h.v!=null&&h.q>0&&!h.ex)(P[net(h.n)]??={n:h.n,L:[]}).L.push({d:h.d,p:c2(h.v/h.q),f:h.f||null});
 return Object.values(P).map(x=>{const L=x.L.slice().sort((a,b)=>a.d.localeCompare(b.d)),der=L.at(-1),av=L.slice(0,-1).reverse().find(y=>y.p!=der.p),F={};for(const y of L)if(y.f)F[y.f]=y;
  const four=Object.entries(F).map(([f,y])=>({f:+f,p:y.p,d:y.d})).sort((a,b)=>a.p-b.p);return{n:x.n,L:L.length,p:der.p,d:der.d,f:der.f,av:av?.p??null,pct:av?Math.round((der.p-av.p)/av.p*100):null,four}})};
const hausses=S=>prix(S).filter(x=>x.pct>0).sort((a,b)=>b.pct-a.pct);

/* combien en reprendre : rythme de sortie noté sur 28 jours, seulement s'il y a assez de jours notés */
// pendant un même affichage, les mêmes calculs ne sont faits qu'une fois (voir Pilotage.unefois)
let garde=null;const fois=(k,f)=>garde?garde[k]??=f():f(),unefois=f=>{if(garde)return f();garde={};try{return f()}finally{garde=null}};
const rythmes=(S,auj)=>fois('rythmes'+auj,()=>rythme(S,auj)),rythme=(S,auj)=>{const deb=plus(auj,-27),R={},de=k=>R[k]??={q:0,nb:new Set(),p:null,reste:0};
 for(const h of S.hist){if(h.ex||!h.n)continue;const r=de(net(h.n));r.p??=h.d;if(h.k=='ok'&&h.d>=deb&&h.d<=auj){r.q+=h.q;r.nb.add(h.d)}}for(const l of S.lots)if(!(l.t=='DLC'&&l.e<auj))de(net(l.n)).reste+=l.q;return R};
/* R : l'index des rythmes, à passer quand on parcourt tout le stock */
const besoin=(S,n,auj,R=rythmes(S,auj))=>{const r=R[net(n)],deb=plus(auj,-27);if(!r||r.nb.size<3)return null;const n0=Math.min(28,ecart(r.p>deb?r.p:deb,auj)+1);if(n0<7)return null;const par=r.q/n0,q=r.reste;
 return{semaine:Math.round(par*7*10)/10,reste:q,tient:Math.floor(q/par),prendre:Math.max(0,Math.ceil(par*7-q))}};

/* marge produit par produit : prix de vente saisi − prix d'achat */
const produits=S=>{const G={};for(const l of S.lots)if(!l.ex)(G[net(l.n)]??={n:l.n,p:null,q:0,id:l.id}).q+=l.q,G[net(l.n)].p=l.p??G[net(l.n)].p;
 return Object.entries(G).map(([k,x])=>{const v=S.pv[k]??null,ok=v!=null&&x.p!=null;return{...x,v,gain:ok?c2(v-x.p):null,taux:ok?Math.round((v-x.p)/v*100):null}}).sort((a,b)=>(a.taux??999)-(b.taux??999)||a.n.localeCompare(b.n))};

/* la marge la plus juste : entre deux inventaires, le stock du début et de la fin est compté */
const inventaires=S=>{const[x,y]=S.inv.slice(-2);if(!y||x.d>=y.d||x.sans||y.sans)return null;const a=plus(x.d,1),t=total(S,a,y.d);if(!t.rec)return null;const cout=c2(x.v+t.ach-y.v),m=c2(t.rec-cout);return cout<0?null:{a,b:y.d,cout,rec:t.rec,marge:m,taux:Math.round(m/t.rec*100),jours:t.jours,sur:t.sur}};

/* vieux mouvements (plus de 13 mois) regroupés par mois : aucun total perdu, on gagne de la place */
const tasser=(S,auj,max=12000)=>{if(S.hist.length<=max)return false;const lim=plus(auj,-400).slice(0,8)+'01',G=new Map(),N=[];for(const h of S.hist){if(h.d>=lim||h.k=='inv'){N.push(h);continue}const k=[h.d.slice(0,7),h.k,h.n,h.ex||'',h.f||'',h.r||'',h.v==null,h.s||''].join('|'),g=G.get(k);if(g){g.q+=h.q;if(h.v!=null)g.v=c2(g.v+h.v)}else{const{a,...o}=h;G.set(k,{...o,d:h.d.slice(0,8)+'01'})}}
 S.hist=[...G.values(),...N].sort((a,b)=>a.d.localeCompare(b.d));return true};

/* rayon proposé d'après le nom ; le commerçant peut le changer */
const RAYONS={epi:['Boissons','Frais','Fruits et légumes','Épicerie','Surgelés','Hygiène et maison','Autre'],ff:['Viandes','Frais','Légumes','Sauces','Pain','Surgelés','Boissons','Autre']};
// un yaourt reste un yaourt, quel que soit son parfum : on le reconnaît avant de lire « fraise », « pêche » ou « café ».
// Danone fait aussi de l'eau et des compotes, et « yogurt raisins » est une friandise : ceux-là gardent leur rayon
const YAOURT=/^(?:(?:\d+|x\d+|lot|pack|pots?|de|du|le|les|mini|petits?|grands?|gros|bio) )*(?:yaourts?|(?:yoghourts?|yogourts?|yogh?urts?)\b(?!.*\b(?:coated|covered|flavou?red|biscuits?|pretzels?|chips|raisins?|soda)\b))\b|\b(?:yop|yoplait|danonino|activia|actimel|petits? filous?|petits? suisses?|skyr|raibi?|veloutes? fruix)\b|^(?!.*\b(?:eaux?|aguas?|water|volvic|evian|badoit|nutri\w*|jus|juice|compotes?|biscuits?|pates|riz|bledi\w*)\b).*\bdanone\b/;
const MOTS=[['Surgelés',/surgel|glace\b|glaces\b/],['Hygiène et maison',/savon|shampo|lessive|papier toilette|essuie|dentifrice|gel douche|eponge|javel|couche/],['Sauces',/^(?:la )?sauce|ketchup|mayo|moutarde|harissa/],['Frais',YAOURT],['Boissons',/\beau\b|coca|soda|\bjus\b|biere|limonade|sirop|orangina|fanta|sprite|oasis|ice tea|perrier|evian|volvic|cristaline|\bvin\b|cafe\b|\bthe\b|red bull|energy/],['Viandes',/steak|poulet|viande|kebab|boeuf|dinde|merguez|saucisse|agneau|kefta|nugget|tenders/],['Pain',/\bpains?\b|buns?\b|tortilla|galette|brioche|baguette/],['Frais',/lait|yaourt|fromage|beurre|creme|jambon|oeuf|mozza|emmental|raclette|lardon|saumon|dessert/],['Légumes',/salade|tomate|oignon|carotte|frites?\b|concombre|poivron|avocat|champignon|chou\b|pommes? de terre/],['Fruits',/\bpommes?\b|banane|orange|citron|fraise|raisin|poire|mandarine|clementine/],['Épicerie',/pates?\b|riz\b|farine|sucre|huile|chips|biscuit|gateau|chocolat|bonbon|conserve|thon|semoule|cereale|confiture|nutella|\bsel\b|epice|soupe/]];
const rayon=(S,n)=>{const k=net(n),t=S.a.type=='ff'?'ff':'epi',L=RAYONS[t];if(S.ray[k]&&L.includes(S.ray[k]))return S.ray[k];const m=MOTS.find(x=>x[1].test(k))?.[0];if(!m)return'Autre';if(L.includes(m))return m;return t=='epi'?{Viandes:'Frais',Sauces:'Épicerie',Pain:'Épicerie','Légumes':'Fruits et légumes',Fruits:'Fruits et légumes'}[m]||'Autre':{Fruits:'Légumes'}[m]||'Autre'};

/* sauvegarde relue : on ne reprend que ce qui a la bonne forme (un fichier abîmé ou trafiqué ne passe pas) */
const T=(v,n)=>String(v??'').slice(0,n),NB=(v,m=1e7)=>typeof v=='number'&&isFinite(v)?Math.max(-m,Math.min(m,v)):null,DT=v=>/^\d{4}-\d\d-\d\d$/.test(v||'')&&iso(at(v))==v?v:null,L=v=>Array.isArray(v)?v:[],O=v=>v&&typeof v=='object'&&!Array.isArray(v)?Object.entries(v).filter(([k])=>k!='__proto__'&&k.length<=90):[];
const propre=(o,vide)=>{if(!o||typeof o!='object'||!o.a||typeof o.a!='object'||!Array.isArray(o.lots)||!Array.isArray(o.hist))return null;const E=x=>Number.isInteger(x)&&x>0&&x<1e9?x:null,S=vide;
 S.a={nom:T(o.a.nom,40),shop:T(o.a.shop,40),type:o.a.type=='ff'?'ff':'epi',need:['jeter','dates','stock','tout'].includes(o.a.need)?o.a.need:'tout'};S.step=4;S.done=1;
 S.lots=L(o.lots).map(l=>({id:E(l?.id),n:T(l?.n,80),t:l?.t=='DLC'?'DLC':'DDM',e:DT(l?.e),q:Math.max(1,Math.min(99999,Math.round(NB(l?.q)||0))),p:NB(l?.p),...(l?.r?{r:1}:{}),...(l?.ok?{ok:1}:{}),...(l?.ex?{ex:1}:{})})).filter(l=>l.id&&l.n&&l.e);
 S.hist=L(o.hist).map(h=>({d:DT(h?.d),k:['ok','jet','add','rem','ver','sup','cor','inv'].includes(h?.k)?h.k:null,n:T(h?.n,80),q:Math.round(NB(h?.q)||0),v:NB(h?.v),...(h?.ex?{ex:1}:{}),...(E(h?.f)?{f:h.f}:{}),...(Object.hasOwn(RAISON,h?.r)?{r:h.r}:{})})).filter(h=>h.d&&h.k);
 S.out=L(o.out).map(x=>T(x,80));S.buy=L(o.buy).map(x=>T(x,80));S.mem=L(o.mem).slice(-30).map(x=>T(x,140));S.h=[];
 const nb=(src)=>Object.fromEntries(O(src).map(([k,v])=>[k,NB(v)]).filter(x=>x[1]!=null&&x[1]>=0));S.min=nb(o.min);S.pv=nb(o.pv);S.ray=Object.fromEntries(O(o.ray).map(([k,v])=>[k,T(v,30)]));S.codes=Object.fromEntries(O(o.codes).filter(([k])=>/^\d{4,16}$/.test(k)).map(([k,v])=>[k,T(v,80)]));
 S.cat=Object.fromEntries(O(o.cat).filter(([,c])=>c&&c.n).map(([k,c])=>[k,{n:T(c.n,80),t:c.t=='DLC'?'DLC':'DDM',p:NB(c.p),...(E(c.f)?{f:c.f}:{})}]));
 S.rec=Object.fromEntries(O(o.rec).filter(([k,v])=>DT(k)&&NB(v)>=0&&NB(v)!=null).map(([k,v])=>[k,NB(v)]));
 S.fou=L(o.fou).map(f=>({id:E(f?.id),n:T(f?.n,40),tel:T(f?.tel,20),j:T(f?.j,40)})).filter(f=>f.id&&f.n);
 const cat=c=>Object.hasOwn(TYPES,c)?c:'autre';S.dep=L(o.dep).map(x=>({id:E(x?.id),d:DT(x?.d),m:NB(x?.m),c:cat(x?.c),n:T(x?.n,60),...(E(x?.r)?{r:x.r}:{}),...(x?.ph?{ph:1}:{})})).filter(x=>x.id&&x.d&&x.m>0);
 S.rep=L(o.rep).map(x=>({id:E(x?.id),m:NB(x?.m),c:cat(x?.c),n:T(x?.n,60),j:Math.max(1,Math.min(31,Math.round(NB(x?.j)||1))),der:/^20\d\d-(0[1-9]|1[0-2])$/.test(x?.der)?x.der:null})).filter(x=>x.id&&x.m>0&&x.der);
 S.ach=L(o.ach).map(x=>({id:E(x?.id),d:DT(x?.d),m:NB(x?.m),f:E(x?.f),paye:DT(x?.paye),ech:DT(x?.ech),num:T(x?.num,30),...(x?.ph?{ph:1}:{})})).filter(x=>x.id&&x.d&&x.m>0);
 S.cde=L(o.cde).map(c=>({id:E(c?.id),d:DT(c?.d),f:E(c?.f),L:L(c?.L).map(l=>({n:T(l?.n,80),q:Math.max(0,Math.min(99999,Math.round(NB(l?.q)||0)))})).filter(l=>l.n&&l.q),rec:DT(c?.rec)})).filter(c=>c.id&&c.d&&c.L.length);
 S.inv=L(o.inv).map(x=>({d:DT(x?.d),v:NB(x?.v),q:NB(x?.q)||0,ec:NB(x?.ec)||0,sans:NB(x?.sans)||0})).filter(x=>x.d&&x.v!=null);
 const TX=[0,2.1,5.5,10,20];S.tva=o.tva&&TX.includes(o.tva.v)&&TX.includes(o.tva.a)&&o.tva.v+o.tva.a?{v:o.tva.v,a:o.tva.a}:null;S.sauve=DT(o.sauve)||'';S.nid=Math.max(1000,...[S.lots,S.fou,S.dep,S.rep,S.ach,S.cde].flat().map(x=>x.id),E(o.nid)||0);S.day=DT(o.day)||S.day;return S};

/* tableau pour Excel : point-virgule, virgule décimale, et aucune cellule qui se prendrait pour une formule */
const csv=(S,nomF)=>{const c=v=>{if(typeof v=='number')return String(v).replace('.',',');v=String(v??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return/[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v},M={ok:S.a.type=='ff'?'Utilisé':'Vendu',jet:'Jeté',add:'Ajouté au stock',inv:'Écart d’inventaire'};
 const L=[...Object.entries(S.rec).map(([d,m])=>[d,'Recette du jour','','','',m,'']),...S.ach.map(x=>[x.d,'Achat de marchandises',nomF(x.f),x.num,'',-x.m,x.paye?'Payé le '+x.paye:'À payer'+(x.ech?' le '+x.ech:'')]),...S.dep.map(x=>[x.d,'Dépense',TYPES[x.c],x.n,'',-x.m,x.r?'Chaque mois':'']),
  ...S.hist.filter(h=>M[h.k]&&h.n&&!h.ex).map(h=>[h.d,M[h.k],h.n,'',h.q,h.v??'',h.r?RAISON[h.r]:h.f?nomF(h.f):''])].sort((a,b)=>a[0].localeCompare(b[0]));
 return'\ufeff'+[['Date','Type','Détail','Note','Quantité','Montant €','Info'],...L].map(l=>l.map(c).join(';')).join('\r\n')};
return{TYPES,RAISON,RAYONS,net,montant,mois,avant,total,apayer,mensuelles,prix,hausses,besoin,rythmes,produits,inventaires,tasser,rayon,propre,csv,plus,ecart,som,fois,unefois}})();
if(typeof module!='undefined')module.exports=Argent;
