// Irbah en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* Les comptes d’Irbah : uniquement des calculs, aucun affichage. Tout part de ce que le commerçant a noté.
   Règles : une donnée manquante donne null (l'écran dit ce qui manque), jamais une valeur inventée.
   - Recettes      = totaux encaissés notés jour par jour (S.rec)
   - Marchandises  = achats notés (S.ach), à leur date d'achat, payés ou non
   - TVA (S.tva, au choix) = part de TVA dans les recettes − part de TVA dans les marchandises, aux taux donnés par le commerçant
   - Marge brute estimée = recettes − marchandises − TVA
   - Résultat estimé     = marge brute − dépenses (S.dep)
   - Pertes : montrées à part, jamais retirées une 2e fois (elles sont déjà dans les marchandises achetées)
   - Trésorerie = ce qui est entré − ce qui est vraiment payé ; le reste à payer est montré à côté */
const Argent=(()=>{
const Mt=typeof Metiers!='undefined'?Metiers:require('./metiers.js');
const c2=n=>Math.round(n*100)/100,som=(L,f)=>c2(L.reduce((s,x)=>s+(f(x)||0),0));
const vus=new Map(),net=s=>{let r=vus.get(s);if(r==null){r=String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\u00a0/g,' ').trim();if(vus.size>2e4)vus.clear();vus.set(s,r)}return r}; // gardé en mémoire : appelé des milliers de fois
const p2=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()),at=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
const plus=(s,n)=>{const d=at(s);d.setDate(d.getDate()+n);return iso(d)},ecart=(a,b)=>Math.round((at(b)-at(a))/864e5);
/* « 1 250,50 € » → 1250.5 ; tout ce qui est ambigu est refusé (null) */
const montant=(v,zero)=>{const t=Region.nb(v);if(!/^\d{1,7}([.,]\d{1,2})?$/.test(t))return null;const n=parseFloat(t.replace(',','.'));return n>0||zero?n:null};
const TYPES={loyer:'Rent',energie:'Electricity, water',salaire:'Wages',tel:'Phone, internet',assur:'Insurance',impot:'Taxes',materiel:'Equipment, repairs',transport:'Transport',autre:'Other'};
/* catégories d'un achat (facultatif) : cinq au plus. « Viandes » en fast-food, « Frais » en épicerie, « Fromages » en fromagerie : même case */
const CATS={viande:'Meat',boisson:'Drinks',epicerie:'Groceries',emballage:'Packaging',autre:'Others'},MODES={carte:'Card',especes:'Cash',virement:'Bank transfer',prelevement:'Direct debit',cheque:'Cheque'},nomCat=(S,k)=>k=='viande'?Mt.de(S.a.type).frais:CATS[k]||'';
const RAISON={date:'Out of date',abime:'Damaged',vol:'Stolen',autre:'Other'};
/* celles que l'appli écrit elle-même : un plat invendu, une vente à −30 % (c'est aussi une vente « à temps ») */
const RAISONS={...RAISON,invendu:'Unsold',remise:'Reduced'},REMISE=.7;

/* mois k : 0 = en cours, -1 = le précédent… ; le mois en cours s'arrête aujourd'hui */
const mois=(auj,k=0)=>{const d=at(auj),a=new Date(d.getFullYear(),d.getMonth()+k,1,12),f=new Date(d.getFullYear(),d.getMonth()+k+1,0,12);return[iso(a),k==0?auj:iso(f)]};
/* même durée le mois d'avant, pour comparer ce qui est comparable */
const avant=(auj,k=0)=>{const[a,b]=mois(auj,k-1);if(k)return[a,b];const n=at(auj).getDate(),fin=at(a.slice(0,8)+'01');fin.setMonth(fin.getMonth()+1,0);return[a,a.slice(0,8)+p2(Math.min(n,fin.getDate()))]};

const total=(S,a,b)=>{const dans=d=>d>=a&&d<=b,R=Object.entries(S.rec).filter(([d])=>dans(d)),A=S.ach.filter(x=>dans(x.d)),D=S.dep.filter(x=>dans(x.d)),J=S.hist.filter(h=>h.k=='jet'&&!h.ex&&dans(h.d));
 const rec=som(R,x=>x[1]),ach=som(A,x=>x.m),dep=som(D,x=>x.m),cat={};for(const x of D)cat[x.c]=c2((cat[x.c]||0)+x.m);
 const part=(m,t)=>m-m/(1+(t||0)/100),tva=S.tva?c2(part(rec,S.tva.v)-part(ach,S.tva.a)):0,marge=R.length&&rec>0&&A.length?c2(rec-ach-tva):null,paye=c2(som(S.ach.filter(x=>x.paye&&dans(x.paye)),x=>x.m)+dep);
 return{rec,jours:R.length,sur:ecart(a,b)+1,ach,nach:A.length,dep,ndep:D.length,cat:Object.entries(cat).sort((x,y)=>y[1]-x[1]),jete:som(J,h=>h.v),njete:J.reduce((s,h)=>s+h.q,0),jsans:J.some(h=>h.v==null),
  marge,tva,taux:marge==null?null:Math.round(marge/(S.tva?rec/(1+S.tva.v/100):rec)*100),res:marge!=null&&D.length?c2(marge-dep):null,paye,solde:R.length||paye?c2(rec-paye):null}};

/* période affichée : j jour, s semaine (du lundi au dimanche), m mois, a année ; k = 0 en cours, -1 celle d'avant… Celle en cours s'arrête aujourd'hui */
const periode=(auj,g='m',k=0)=>{if(g=='m')return mois(auj,k);if(g=='j'){const d=plus(auj,k);return[d,d]}
 if(g=='s'){const a=plus(auj,-((at(auj).getDay()+6)%7)+7*k),b=plus(a,6);return[a,b>auj?auj:b]}const y=+auj.slice(0,4)+k;return[y+'-01-01',k?y+'-12-31':auj]};
/* ce qui se compare honnêtement : même durée juste avant ; un jour se compare au même jour de la semaine d'avant */
const precedente=(auj,g='m',k=0)=>{if(g=='m')return avant(auj,k);const[a,b]=periode(auj,g,k);if(g!='a')return[plus(a,-7),plus(b,-7)];const y=+a.slice(0,4)-1;return[y+'-01-01',y+(b.slice(5)=='02-29'?'-02-28':b.slice(4))]};
/* le résultat avec ce qui est noté, et ce qui manque pour qu'il soit juste. Rien n'est inventé : l'écran dit « provisoire » tant qu'il manque quelque chose */
const resultat=t=>({m:c2(t.rec-t.ach-t.tva-t.dep),manque:[!t.jours&&'rec',!t.nach&&'ach',!t.ndep&&'dep'].filter(Boolean)});
/* jours sans recette notée, depuis la toute première recette (avant, Irbah n'était pas là) et jusqu'à hier */
const oublis=(S,a,b,auj)=>{const p=Object.keys(S.rec).sort()[0],L=[];if(!p)return L;const f=b<auj?b:plus(auj,-1);for(let d=a>p?a:p;d<=f;d=plus(d,1))if(S.rec[d]==null)L.push(d);return L};
const ht=(S,m,k)=>S.tva?m/(1+S.tva[k]/100):m;
/* coût des marchandises pour 100 € encaissés. Juste entre deux inventaires de la période, sinon estimé d'après les achats. Hors TVA si les taux sont connus */
const coutMatiere=(S,a,b)=>{const i=inventaires(S),t=total(S,a,b);if(i&&i.b>=a&&i.b<=b&&i.a>=plus(a,-31))return{pct:Math.round(ht(S,i.cout,'a')/ht(S,i.rec,'v')*100),sur:1,a:i.a,b:i.b};
 return t.rec>0&&t.ach>0?{pct:Math.round(ht(S,t.ach,'a')/ht(S,t.rec,'v')*100),sur:0}:null};
const salaires=(S,a,b)=>{const m=som(S.dep.filter(x=>x.c=='salaire'&&x.d>=a&&x.d<=b),x=>x.m),t=total(S,a,b);return m?{m,pct:t.rec>0?Math.round(m/ht(S,t.rec,'v')*100):null}:null};
/* recettes à atteindre dans le mois pour couvrir les dépenses. Les charges du mois pas encore tombées sont comptées ; la marge vient du mois et de celui d'avant */
const seuil=(S,auj,k=0)=>{const[a,b]=mois(auj,k),t=total(S,a,b),u=total(S,mois(auj,k-1)[0],b),q=a.slice(0,7),reste=k?0:som(S.rep.filter(r=>r.der<q),r=>r.m),charges=c2(t.dep+reste);if(!charges||u.marge==null||u.marge<=0||u.jours<7)return null;const taux=u.marge/u.rec,m=c2(charges/taux);return{m,charges,reste,taux:Math.round(taux*100),fait:t.rec,pct:Math.min(100,Math.round(t.rec/m*100)),encore:Math.max(0,c2(m-t.rec))}};
/* TVA : ce que les clients ont payé moins ce qui a été payé sur la marchandise, aux taux donnés par le commerçant */
const tva=(S,a,b)=>{if(!S.tva)return null;const t=total(S,a,b);return{m:t.tva,col:c2(t.rec-ht(S,t.rec,'v')),ded:c2(t.ach-ht(S,t.ach,'a'))}};
/* ce qui a été acheté, par rayon : d'après les produits ajoutés au stock avec leur prix (une facture, elle, ne dit pas ce qu'elle contient). 5 lignes au plus */
const parRayon=(S,a,b)=>{const G={};for(const h of S.hist)if(h.k=='add'&&h.v>0&&!h.ex&&h.n&&h.d>=a&&h.d<=b){const r=rayon(S,h.n);G[r]=(G[r]||0)+h.v}const T=Object.entries(G).filter(x=>x[0]!='Other').sort((x,y)=>y[1]-x[1]),L=T.slice(0,4),o=som(T.slice(4),x=>x[1])+(G.Autre||0),t=som(Object.values(G),x=>x);if(o)L.push(['Others',o]);
 return{total:t,L:L.map(([n,m])=>({n,m:c2(m),pct:Math.round(m/t*100)}))}};
/* les achats par catégorie, d'après les factures classées ; null si moins de la moitié du montant est classée */
const parCategorie=(S,a,b)=>{const L=S.ach.filter(x=>x.d>=a&&x.d<=b),C=L.filter(x=>CATS[x.cat]),t=som(C,x=>x.m);if(!t||t<som(L,x=>x.m)/2)return null;
 return{total:t,n:C.length,sur:L.length,L:Object.keys(CATS).map((k,i)=>({k,i,n:nomCat(S,k),m:som(C.filter(x=>x.cat==k),x=>x.m)})).filter(x=>x.m).sort((x,y)=>y.m-x.m).map(x=>({...x,pct:Math.round(x.m/t*100)}))}};
/* ticket moyen : seulement sur les jours où la recette et le nombre de tickets sont notés */
const ticket=(S,a,b)=>{const J=Object.entries(S.tk||{}).filter(([d,n])=>d>=a&&d<=b&&n>0&&S.rec[d]>0),n=J.reduce((s,x)=>s+x[1],0);return n?{m:c2(som(J,x=>S.rec[x[0]])/n),n,jours:J.length}:null};
/* fournisseurs du plus gros au plus petit sur la période ; délai = jours entre la facture et le paiement, en moyenne */
const parFournisseur=(S,a,b)=>{const L=S.ach.filter(x=>x.d>=a&&x.d<=b),t=som(L,x=>x.m),un=(id,A)=>{const m=som(A,x=>x.m);return{id,m,n:A.length,pct:t?Math.round(m/t*100):0}},ids=new Set(S.fou.map(f=>f.id)),sans=L.filter(x=>!ids.has(x.f));
 return[...S.fou.map(f=>un(f.id,L.filter(x=>x.f==f.id))),...(sans.length?[un(null,sans)]:[])].sort((x,y)=>y.m-x.m)};
const delai=(S,id)=>{const P=S.ach.filter(x=>x.f==id&&x.paye&&x.paye>=x.d);return P.length<2?null:Math.round(P.reduce((n,x)=>n+ecart(x.d,x.paye),0)/P.length)};

/* factures pas encore payées, la plus urgente d'abord */
const apayer=S=>S.ach.filter(x=>!x.paye).sort((x,y)=>(x.ech||'9999').localeCompare(y.ech||'9999'));

/* dépenses qui reviennent chaque mois : écrites le jour prévu, une seule fois par mois, même si on supprime ensuite la ligne */
const mensuelles=(S,auj,uid)=>{let n=0;for(const r of S.rep){let[y,m]=r.der.split('-').map(Number);for(;;){m++;if(m>12){m=1;y++}const f=new Date(y,m,0).getDate(),d=y+'-'+p2(m)+'-'+p2(Math.min(r.j,f));if(d>auj)break;S.dep.push({id:uid(),d,m:r.m,c:r.c,n:r.n,r:r.id});r.der=y+'-'+p2(m);n++}}return n};

/* prix d'achat vus à chaque ajout au stock : hausses, baisses et fournisseur le moins cher */
const prix=S=>{const P={};for(const h of S.hist)if(h.k=='add'&&h.v!=null&&h.q>0&&!h.ex)(P[net(h.n)]??={n:h.n,L:[]}).L.push({d:h.d,p:c2(h.v/h.q),f:h.f||null});
 return Object.values(P).map(x=>{const L=x.L.slice().sort((a,b)=>a.d.localeCompare(b.d)),der=L.at(-1),av=L.slice(0,-1).reverse().find(y=>y.p!=der.p),F={};for(const y of L)if(y.f)F[y.f]=y;
  const pts=L.map(y=>y.p),four=Object.entries(F).map(([f,y])=>({f:+f,p:y.p,d:y.d})).sort((a,b)=>a.p-b.p);return{n:x.n,L:L.length,pts:pts.slice(-12),p:der.p,d:der.d,f:der.f,av:av?.p??null,pct:av?Math.round((der.p-av.p)/av.p*100):null,four}})};
const hausses=S=>prix(S).filter(x=>x.pct>0).sort((a,b)=>b.pct-a.pct);
/* hausses récentes de plus de 5 %, pas encore vues par le patron (S.hv garde celles déjà regardées) */
const cleH=x=>net(x.n)+'|'+x.p,neuves=(S,auj)=>hausses(S).filter(x=>x.pct>5&&x.d>=plus(auj,-14)&&!(S.hv||[]).includes(cleH(x)));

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

/* ce que chaque produit a vraiment rapporté sur la période : ventes notées × prix de vente, moins ce qu'elles ont coûté, moins ce qui a été jeté.
   Un produit sans prix de vente ou sans prix d'achat n'est pas compté : il est dans « sans ». Une vente remisée compte 30 % de moins */
const gains=(S,a,b)=>{const G={};for(const h of S.hist){if(h.ex||!h.n||h.d<a||h.d>b||h.k!='ok'&&h.k!='jet')continue;const k=net(h.n),x=G[k]??={k,n:h.n,q:0,ca:0,cout:0,jq:0,jete:0,trou:0};if(h.v==null)x.trou=1;if(h.k=='jet'){x.jq+=h.q;x.jete+=h.v||0}else{x.q+=h.q;x.cout+=h.v||0;x.ca+=h.q*(S.pv[k]||0)*(h.r=='remise'?REMISE:1)}}
 const T=Object.values(G),L=T.filter(x=>!x.trou&&(!x.q||S.pv[x.k]!=null)).map(x=>({...x,ca:c2(x.ca),cout:c2(x.cout),jete:c2(x.jete),gain:c2(x.ca-x.cout-x.jete)})).sort((x,y)=>y.gain-x.gain||x.n.localeCompare(y.n)),R={};
 for(const x of L){const r=rayon(S,x.n),y=R[r]??={n:r,nb:0,q:0,ca:0,jete:0,gain:0};y.nb++;y.q+=x.q;for(const k of['ca','jete','gain'])y[k]=c2(y[k]+x[k])}
 return{L,rayons:Object.values(R).sort((x,y)=>y.gain-x.gain),gain:som(L,x=>x.gain),ca:som(L,x=>x.ca),jete:som(L,x=>x.jete),sans:T.filter(x=>!L.some(y=>y.k==x.k)).map(x=>x.n)}};

/* la marge la plus juste : entre deux inventaires, le stock du début et de la fin est compté */
const inventaires=S=>{const[x,y]=S.inv.slice(-2);if(!y||x.d>=y.d||x.sans||y.sans)return null;const a=plus(x.d,1),t=total(S,a,y.d);if(!t.rec)return null;const cout=c2(x.v+t.ach-y.v),m=c2(t.rec-cout);return cout<0?null:{a,b:y.d,cout,rec:t.rec,marge:m,taux:Math.round(m/t.rec*100),jours:t.jours,sur:t.sur}};

/* vieux mouvements (plus de 13 mois) regroupés par mois : aucun total perdu, on gagne de la place */
const tasser=(S,auj,max=12000)=>{if(S.hist.length<=max)return false;const lim=plus(auj,-400).slice(0,8)+'01',G=new Map(),N=[];for(const h of S.hist){if(h.d>=lim||h.k=='inv'){N.push(h);continue}const k=[h.d.slice(0,7),h.k,h.n,h.ex||'',h.f||'',h.r||'',h.v==null,h.s||''].join('|'),g=G.get(k);if(g){g.q+=h.q;if(h.v!=null)g.v=c2(g.v+h.v)}else{const{a,...o}=h;G.set(k,{...o,d:h.d.slice(0,8)+'01'})}}
 S.hist=[...G.values(),...N].sort((a,b)=>a.d.localeCompare(b.d));return true};

/* rayon proposé d'après le nom ; le commerçant peut le changer.
   On lit le nom comme un épicier : le premier mot connu dit ce que c'est (« confiture de fraise » est une confiture). Un fruit ou un légume ne compte
   que si rien d'autre n'est reconnu, sinon ce n'est qu'un parfum. À la même place, la ligne du haut gagne : les cas particuliers d'abord.
   Mots sans accent, en minuscules. Vérifié par outils/calculs.js */
const rayons=S=>Mt.de(S.a.type).rayons;
const HYG='Household and care',EPI='Groceries',mots=L=>new RegExp('\\b(?:'+L.map(x=>'('+x[1].trim().replace(/\s*\n\s*/g,'|')+')').join('|')+')\\b');
const FROID=/\b(?:surgel\w*|congel\w*|picard|mccain|findus|glacons?|pommes? (?:dauphines?|duchesses?|rissolees?)|rondelles? d oignons?|onion rings?|sorbets?|esquimaux?|magnum|cornetto|ben (?:and )?jerry s?|haagen dazs|ice cream)\b|^(?!.*\b(?:thes?|tea|cafe|cappuccino|infusions?|rooibos|tisanes?|boissons?|sucre|marrons?|cerises|fruits|citron) (?:\w+ ){0,3}?glace).*\bglace(?:s|e|es)?\b/,
 PROPRE=/\b(?:\w*shampo\w*|\w*savons?|dentifrice|javel|gels? douche|lessive|vaisselle|deodorant\w*|eaux? de (?:parfum|toilette)|papiers? toilettes?)\b/;
const TYPES_=[
[HYG,`liquide vaisselle|lave vaisselle|vaisselle|gels? douche|gel (?:lavant|intime|hydroalcoolique|wc|coiffant)|eau (?:de (?:javel|cologne|toilette|parfum)|micellaire|demineralisee|oxygenee)|papiers? (?:toilette|cuisson|alu\\w*|sulfurise|cadeau|essuie tout)|mousse a raser|bains? de bouche|bain moussant|brosses? a dents|sacs? (?:poubelles?|congelation|aspirateur)|films? (?:alimentaire|etirable)
 cremes? (?:pour les |a |de |pour )?(?:mains?|visage|jour|nuit|solaire|hydratante|lavante|depilatoire|corps|corporelle|douche|soin|change|recurer|nettoyante)|laits? (?:corporel|corps|hydratant|de toilette|demaquillant|solaire)|huiles? (?:de massage|seche|capillaire|solaire)|sel (?:regenerant|adoucisseur)|beurre de karite|vinaigre menager|serviettes? (?:hygieniques?|en papier|papier|de table)|pates? dentifrice|eponges?|savon\\w*|shampo\\w*
 apres shampo\\w*|lessive|assouplissant|adoucissant|detachant|detartrant|degraissant|desinfectant|nettoyant\\w*|desodorisant|deodorant\\w*|dentr?ifrice\\w*|essuie (?:tout|mains?)|sopalin|mouchoirs?|kleenex|cotons?|cotons? tiges?|couches?|pampers|lingettes?|protege slips?|tampons?|rasoirs?|javel|ajax|cif|ariel|skip|persil lessive|dettol|sanytol|harpic|canard wc|insecticide|^(?:grandes |boites? d )?allumettes?(?! \\w)|briquets?|bougies?|piles?|ampoules? led|pansements?|preservatifs?
 parfums? d interieur|maquillage|vernis|dissolvant|litiere\\w*|karite|le petit marseillais|petit marseillais|le petit olivier|mixa|nivea|dove(?!.* choc)|colgate|sensodyne|elmex|signal|always|barquettes? (?:alu\\w*|a (?!la )\\w+|kraft|carton)|gobelets?|boites? a \\w+|sacs? (?:en papier|a pain|kraft)|assiettes? (?:en|jetables?|cartons?|plates?|creuses?)|^assiettes?|couverts? (?:en|jetables?)|^pailles(?! d or| veg)|touillettes?|couvercles?|papiers? (?:ingraiss\\w*|kebab|burger|emballage)|bobines?|charbon de bois|ampoules?|laques?|baumes?|coloration|cremes? nivea|cadum|cerave|caudalie|yves rocher|head ?(?:and ?)?shoulders|pantene|champoings?|balea|petroleum jelly|glysolid|gel (?:d )?aloe vera|aloe vera gel|ultra doux|neutrogena|garnier|l ?oreal|la roche posay|eucerin|cicaplast|sanex|narta|ushuaia|rexona|labello|herbal essences|gillette|tampax|vania|paic|omo|soupline|vanish|gants? (?:menage|jetables?|latex|vinyle|nitrile)`],
['Other',`graines? pour (?:oiseaux|poules?|volailles?)|(?:croquettes?|patees?|sachets?|friandises?|nourriture|aliment|terrine|bouchees?) (?:\\w+ ){0,3}?(?:chats?|chiens?|chatons?|chiots?|oiseaux)|whiskas|friskies|pedigree|sheba|cesar chien|felix chat|frolic`],
['Drinks',`sirops? (?:de |d )?(?:menthe|grenadine|fraise|citron|peche|framboise|cassis|orgeat|violette|fruits|anis|the)|boissons? \\w+|eaux? de coco|cafe (?:au lait|glace|frappe)|lait fraise candia|laits? de poule|coconut water|ginger beer|cream soda`],
[EPI,`pates? (?:a tartiner|de fruits?|d amandes?|de curry|a sucre)|laits? (?:infantile|en poudre|concentre\\w*|de coco|(?:de )?croissance|1er age|2e(?:me)? age|3e(?:me)? age|1 age|2 age)|laits? (?:\\w+ ){0,3}?(?:en poudre|1er age|2e(?:me)? age|concentre\\w*)|cremes? (?:de |d )?(?:coco|marrons?|cacahuetes?|amandes?|balsamique|patissiere|anglaise)|beurres? (?:bio )?(?:de |d )?(?:cacahu\\w*|cacao|amandes?|noisettes?|noix)
 petits? beurres?|sirops? (?:de |d )?(?:erable|agave|glucose|datte\\w*|liege|canne)|eaux? de (?:fleurs? d oranger|rose)|peanut butter|milk choc\\w*|cigarettes russes|(?:oeufs?|lapins?|poules?|poissons?|elephants?|sujets?) (?:en|au) chocolat|oeufs? de paques|bledi\\w*|(?:coconut|coco) (?:milk|cream)|fleurs? d oranger|pains? d epices?|pains? (?:azymes?|croustillants?|suedois)|nestle desserts?|dessert (?:nestle|noir|patissier)|galettes? (?:de |d )?(?:riz|mais|cereales?|bretonnes?|epeautre|lentilles)|sucres? glace|sucre vanill\\w*|levures?|marrons? glaces?|fruits? (?:secs?|confits?|au sirop)|raisins? secs?|abricots? secs?|figues? sech\\w*|tomates? sech\\w*
 cafe noisette bonbon|noix de muscade|caramels?|cookie dough|haricots? (?:rouges?|blancs?|noirs?|mungo|cocos?)|petits? pois|pois (?:chiches?|casses?)|oignons? frits?|choux? chantilly|cremes? de marrons?|olives?|petits? ecoliers?|plats? cuisines?|chips|tuiles`],
['Meat',`steaks?|bifteck|boulettes|eminces?|poulets?|viandes?|kebabs?|b(?:oe|e)ufs?|dindes?|merguez|saucisses?|agneau|kefta|nuggets?|tenders?|veau|porc|canards?|canettes? de barbarie|volailles?|escalopes?|cotelettes?|cotes? (?:d agneau|de porc|de boeuf|de veau)|rotis?|aiguillettes?|cordons? bleus?|haches?|knacks?|chipolatas?|boudins?|bavettes?|entrecotes?|rumste\\w*|faux filet|lapins?|paupiettes?|andouillettes?|pintades?|magrets?|gesiers?|wings|broche kebab`],
['Chilled',`oeufs? (?:frais|plein air|bio|de poules?)|cremes? (?:desserts?|brulees?|caramel|fraiche|liquide|legere|epaisse|entiere|fouettee|chantilly)|chantilly|mousses? (?:au |de |aux )?(?:chocolat|canard|foie|citron|fruits?|marrons?|cafe|lait)|riz au lait|semoule au lait|gateaux? de (?:riz|semoule)|cafe liegeois|pates? (?:feuilletees?|brisees?|sablees?|fraiches?|a (?:pizza|tarte|brick)|en croute|croute|henaff|(?:de |du |d )(?:campagne|foie|porc|canard|volaille|lapin|tete|jambon|sanglier))
 salades? (?:de |d |aux? )?(?:riz|pates|poulet|cesar|piemontaise|nicoise|boulgh?our|lentilles|quinoa|cabouille|crabe|thon|museau|choux?|taboule)|salades?(?: \\w+)? sodebo|carottes rapees|galettes? (?:de |d |aux )?legumes|celeri remoulade|noix de (?:saint |st )?(?:jacques|jambon)|(?:thons?|sardines?|maquereaux?|anchois) frais\\w*|^bars?$|bars? de ligne|lieus? (?:noirs?|jaunes?)|gaspachos?|fjord|croq soja|fish burgers?|allumettes|caviar d aubergines?|cream cheese|fruit d or|saumons? fumes?|truites? fumees?|soupes? fraiches?
 laits?|laitiere|laitages?|laitieres?|yaourts?|yoghourts?|yogourts?|yogh?urts?|yop|yoplait|danone|danonino|danette|activia|actimel|petits? filous?|petits? suisses?|faisselle|skyr|raibi?|lben|leben|kefir|ayran|perle de lait|perly|jben|gervais|petit billy|grandlait|matin leger|bridelice|puddings?|yaos|brebis|tofou|sojasun|sojade|alpro|(?:almond|soy|oat|skimmed|whole|rice) milk|milk|cheese|joghurt|jogurt|yogur|iogurte|veloutes? fruix|beurres?|margarines?|primevere|(?:saint|st) hubert|cremes?|creme fraiche|flans?|liegeois|viennois|tiramisus?|cheesecakes?|crepes? (?:au |aux )?(?:jambon|fromages?)|panna cotta|ile flottante|desserts?
 fromages?|bries?|camemberts?|comte|emmental\\w*|mozza\\w*|cheddars?|raclettes?|roqueforts?|chevres?|buches? de chevre|feta|ricotta|parmesan\\w*|parmigiano|reggiano|goudas?|edam|maasdam|mimolette|reblochon|cantal|munster|bleu d auvergne|boursin|kiri|(?:la )?vache qui rit|babybel|philadelphia|(?:saint|st) moret|cancoillotte|mascarpone|burrata|halloumi|grana padano|asiago|gruyere|gorgonzola|(?:saint|st) nectaire|(?:saint|st) agur|sainte maure|soignon|salakis|chavroux|lurpak|etorki|ossau iraty|saint albray|chaussee aux moines|fol epi|fage|tartare|carre frais|violife|tomme|morbier|coulommiers|caprice des dieux|apericubes?|ficello|leerdammer|president
 jambons?|jambonneaux?|lardons?|allumettes? (?:de )?(?:lardons?|fumees?|nature)|bacons?|saucissons?|chorizos?|salamis?|mortadelle|coppa|rosette|pastrami|rillettes?|terrines?|cachir|serrano|foie gras|charcuterie|oeufs?|houmous|hoummous|hummus|guacamole|tzatziki|tarama|taboule|coleslaw|surimis?|gnocchis?|rana|pizzas?|quiches?|sandwich\\w*|croques? monsieur|blinis?|tofu|seitan|falafels?|gazpacho|sushis?|nems?|samoussas?|saumons?|truites?|crevettes?|poissons?|cabillauds?|colins?|morues?|brandade|moules|calamars?|crabe|dorades?|daurades?|soles?|haddock|gambas|bourguignon|parmentier|hachis|moussaka|gratins?|blanquette|piemontaise|macedoine a la mayonnaise|happyvore|garden gourmet|le gaulois|loue|ecrases? de`],
['Sauces',`sauces?|pizza sauce|\\w*ketch ?ups?|maille|amora|savora|heinz|kikkoman|sojasaus|guacamole en poudre|mayo\\w*|moutardes?|harissa|vinaigrettes?|pestos?|tabasco|sriracha|aioli|bolognaise|samourai|algerienne|biggy|(?:puree|coulis|concentre|pulpe|double concentre|concassee?) (?:de |d )?tomates?|tomates? frit\\w*|chopped tomatoes|tomates? (?:pelees?|concassees?|en des|cuisinees?)|passata|tapenade`],
['Bread',`pains?|buns?|tortillas?|wraps?|galettes?|brioches?|baguettes?|bagels?|pitas?|naans?|croissants?|pains? au chocolat|harrys|american sandwich|paninis?|toast(?:ed|iligne)|bread|brioch\\w*|crumpets?|rusks|pan (?:bauletto|bimbo|tostado)|tarti ?bon|\\w*brot|warburtons|hovis|pan de molde|jacquet|grand mie|maxi tranches|batbout|msemen`],
[EPI,`confitures?|marmelades?|gelees?|compotes?|pom potes?|miels?|nutella|chocolat\\w*|cacaos?|choco|kinder|milka|lindt|ferrero|mars|snickers|twix|bounty|kit ?kat|m m s|ovomaltine|nesquik|poulain|banania|carambar|haribo|bonbons?|chewing\\w*|hollywood|sucettes?|reglisses?|guimauves?|chamallows?|tic tac|mentos|ricola|vichy pastilles?|pastilles?
 biscuits?|gateaux?|cookies?|madeleines?|sables?|gaufr\\w*|oreo|princes?|granola|bn|belvita|speculoos|biscoff|lotus|savane|napolitains?|nocciolata|crunch|toblerone|raffaello|toffifee?|cote d or|alter eco|ethiquable|villars|fin carre|moser roth|lindor|after eight|cemoi|lutti|palmiers|fourres?|truffes|praline\\w*|stevia|edulcorants?|sweeteners?|mikado|pim s|figolu|chamonix|bastogne|palets?|macarons?|donuts?|beignets?|chouquettes?|gifflar|panettones?|buches? de noel|patisseries?|makrouts?|baklavas?|loukoums?|halva|nougats?|genoises?|digestives?|grany|gouters?|lulu|la paille d or|grilletine|galletas|quatre quarts|cakes?|muffins?|brownies?|tartelettes?|tartes?|chaussons?|financiers?|barres?|barquettes? lu|pepito|crepes? dentelles?|crepes?|gerble|bjorg|gullon|st michel|saint michel
 cereales?|corn ?flakes|flakes|mueslis?|musli|cruesli|spiruline|flocons?|avoine|chocapic|special k|tresor|kellogg s?|weetabix|frosties|smacks|cheerios|golden grahams|fitness|cerelac|lion|creatine|whey|collagen\\w*|jordans|country crisp|quaker|oats?|\\w*hafer\\w*|copos|nature valley|nakd|protein bars?|benco|chicorees? en grains|biscottes?|cracottes?|wasa|krisprolls|heudebert|toasts?|tartines?|crackers?|crousti\\w*|pringles|lay s|lays|doritos|curly|tucs?|monster munch|bretzels?|grissinis?|gressins?|popcorn|pop corn
 pates?|spaghettis?|pennes?|coquillettes?|macaronis?|nouilles?|vermicelles?|lasagnes?|fusillis?|farfalles?|tagliatelles?|linguines?|torsades?|raviolis?|barilla|panzani|lustucru|ramens?|ramyun|noodles?|noedels|udon|soba|crozets|pindakaas|jams?|aceite|olio|ebly|bles?(?! \\d)|tipiak|cassoulets?|choucroute|macedoine|corned beef|chapelure|chickpeas|thunfisch\\w*|andros|charles alice|materne|bonne maman|lucien georgelin|ratatouille|paella|riz|basmati|semoules?|couscous|boulgh?our|quinoa|lentilles?|flageolets?|feves?|mais|conserves?|thons?|sardines?|maquereaux?|anchois|harengs?|bonduelle|cassegrain|d aucy|saupiquet|connetable
 farines?|maizena|sucres?|cassonade|huiles?|vinaigres?|sels?|fleurs? de sel|poivres?|epices?|paprika|cumin|curry|curcuma|cannelle|ras el hanout|safran|origan|herbes de provence|laurier|thym|clous? de girofle|honey|syrup|vinegar|bicarbonate|gelatine|bouillons?|kub|maggi|knorr|soupes?|potages?|veloutes?|purees?|mousline|liebig|cornichons?|capres?|noix(?! de coco$)|noisettes?|amandes?|cacahu\\w*|pistaches?|cajou|alesto|nuts?|nuss\\w*|walnuts?|almonds?|cashews?|cranberr\\w*|crisps|vico|brets|belin|tyrrells?|graines?|sesame|chia|pruneaux?|feuilles? de bricks?|bricks?|tajin|bledina|gallia|petits? pots?`],
['Drinks',`eaux?|coca\\w*|coke|colas?|tonics?|tonik|bissap|^rose$|water|teas?|coffee|juices?|\\w*saft|succo|refresco|tourtel|oulmes|ain (?:saiss|ifrane|atlas)|aquafina|wattwiller|pressade|cappy|pulpy|ocean spray|cappuccino|fever tree|fuzetea|maytea|pago|saguaro|shots?|pepsi|sodas?|jus|bieres?|limonades?|citronnades?|orangeades?|sirops?|orangina|fanta|sprite|7 ?up|schweppes|canada dry|oasis|tropico|ice tea|icetea|lipton|fuze tea|perrier|evian|volvic|vittel|contrex|hepar|cristaline|badoit|san pellegrino|vichy|courmayeur|sidi ali|salvetat|rozana|thonon|mont roucous|tropicana|innocent|capri ?sun|kombuchas?|smoothies?|nectars?|grenadine|pulco|teisseire|candy ?up|boissons?|drinks?
 vins?|champagne|cidres?|cremant|whisky|vodka|rhum|pastis|ricard|martini|heineken|kronenbourg|desperados|leffe|corona|1664|red ?bull|monster|energy drinks?|energisante?s?|cafes?|nescafe|espresso|expresso|capsules?|dosettes?|chicorees?|ricore|nespresso|elephant$|cacolac|limonada|powerade|gatorade|isostar|aquarius|spa reine|predator|vita coco|grimbergen|chardonnay|merlot|cotes du rhone|carte noire|thes|the(?= (?:verts?|noirs?|blancs?|rouges?|a|au|aux|en|de|glace|menthe|bio|earl|lipton|twinings|matcha|infuse)\\b)|^the$|infusions?|tisanes?|matcha`]];
const PRIMEUR=[
['Vegetables',`pommes? de terre|potatoes|manioc|ignames?|gombos?|herbes? fraiches?|salades?|laitues?|roquette|mache|iceberg|endives?|epinards?|tomates?|oignons?|echalotes?|ails?|carottes?|frites?|concombres?|poivrons?|aubergines?|courgettes?|avocats?|champignons?|choux?|brocolis?|haricots?|radis|betteraves?|navets?|poireaux?|celeris?|courges?|potirons?|citrouilles?|butternut|fenouils?|artichauts?|asperges?|persil|coriandre|basilic|menthe|ciboulette|gingembre|patates?|piments?|legumes?`],
['Fruit',`pommes?|bananes?|oranges?|citrons?|fraises?|raisins?|poires?|mandarines?|clementines?|peches?|nectarines?|abricots?|prunes?|mirabelles?|cerises?|melons?|pasteques?|ananas|mangues?|kiwis?|framboises?|myrtilles?|mures?|figues?|dattes?|grenades?|papayes?|litchis?|pamplemousses?|cassis|groseilles?|rhubarbe|noix de coco|chataignes?|marrons?|fruits?`],
['Chilled',`cremeux|fromager\\w*|laiteries?`],
[EPI,`vanille|biscuit\\w*|multicereales?|arachides?|canistrelli\\w*|conserverie|achocolat\\w*|sucree?s?`]];
// ces marques ne font que du frais ; ces emballages ne font que de l'épicerie
const YAOURT=/^(?:(?:\d+|x\d+|lot|pack|pots?|de|du|le|les|mini|petits?|grands?|gros|bio) )*(?:yaourts?|(?:yoghourts?|yogourts?|yogh?urts?)\b(?!.*\b(?:coated|covered|flavou?red|biscuits?|pretzels?|chips|raisins?|soda)\b))\b|\b(?:yop|yoplait|danonino|activia|actimel|petits? filous?|petits? suisses?|skyr|raibi?|veloutes? fruix|hipro|yopro|les (?:2|deux) vaches)\b|^(?!.*\b(?:eaux?|aguas?|water|volvic|evian|badoit|nutri\w*|jus|juice|compotes?|biscuits?|pates|riz|bledi\w*)\b).*\bdanone\b/;
const FRAIS=/\b(?:sodebo|fleury michon|herta|daunat|pierre martinet|saladinettes|jaouda|(?:saint|st) hubert)\b/,SEC=/ (?:brets|vico|lay s|pringles|tyrrells?|doritos|connetable|william saurin|chips)\b/,CONSERVE=/ (?:en (?:boite|conserve|bocal|poudre)|au (?:sirop|vinaigre|naturel)|moulue?s?|sech(?:e|ee)s?)\b/;
const lire=(k,L,re)=>{const m=re.exec(k);return m?L[m.findIndex((x,i)=>i&&x!=null)-1][0]:''},TYPE_RE=mots(TYPES_),PRIMEUR_RE=mots(PRIMEUR),lus=new Map();
const genre=k=>{let r=lus.get(k);if(r==null){const p=' '+k.replace(/œ/g,'oe').replace(/[^a-z0-9%]+/g,' ').trim(),t=p.trim(),c=p.replace(/ (?:sans|pauvre en|riche en|reduite?s? en|allege\w* en|moins de|\d+% de) \w+(?: ajoutes?)?/g,' ').trim();
 r=Mt.genre(t)||(PROPRE.test(t)?HYG:FROID.test(t)?'Frozen':YAOURT.test(t)?'Chilled':/ (?:oranges?|citrons?) a jus/.test(p)?'Fruit':lire(c,TYPES_,TYPE_RE));
 if(r!=HYG&&r!='Frozen'&&FRAIS.test(t))r='Chilled';else if(r!=HYG&&r!='Frozen'&&SEC.test(p)&&!/ fish (?:and |n )?chips/.test(p))r=EPI;
 if(!r){r=lire(c,PRIMEUR,PRIMEUR_RE);if(r&&CONSERVE.test(p))r=EPI}if(lus.size>2e4)lus.clear();lus.set(k,r)}return r};
// « thé » et le « the » anglais, « pâté » et « pâte » s'écrivent pareil une fois l'accent retiré : on garde la différence
const net2=n=>net(String(n).normalize('NFC').replace(/\bthés?(?![a-zà-ÿ])/gi,'thes').replace(/\bp[âa]tés?(?![a-zà-ÿ]| (?:à tartiner|de fruits?|d.amandes?))/gi,'terrine'));
const rayon=(S,n)=>{const k=net(n);const y=Mt.local(S.ray[k]);if(y&&rayons(S).includes(y))return y;const x=net2(n);return Mt.rayon(S.a.type,genre(x),x.replace(/œ/g,'oe').replace(/[^a-z0-9%]+/g,' ').trim())};

/* sauvegarde relue : on ne reprend que ce qui a la bonne forme (un fichier abîmé ou trafiqué ne passe pas) */
const T=(v,n)=>String(v??'').slice(0,n),NB=(v,m=1e7)=>typeof v=='number'&&isFinite(v)?Math.max(-m,Math.min(m,v)):null,DT=v=>/^\d{4}-\d\d-\d\d$/.test(v||'')&&iso(at(v))==v?v:null,L=v=>Array.isArray(v)?v:[],O=v=>v&&typeof v=='object'&&!Array.isArray(v)?Object.entries(v).filter(([k])=>k!='__proto__'&&k.length<=90):[];
const propre=(o,vide)=>{if(!o||typeof o!='object'||!o.a||typeof o.a!='object'||!Array.isArray(o.lots)||!Array.isArray(o.hist))return null;const E=x=>Number.isInteger(x)&&x>0&&x<1e9?x:null,S=vide;
 S.a={nom:T(o.a.nom,40),shop:T(o.a.shop,40),type:Mt.est(o.a.type)?o.a.type:'epi',need:['jeter','dates','stock','tout'].includes(o.a.need)?o.a.need:'tout'};S.step=4;S.done=1;
 S.lots=L(o.lots).map(l=>({id:E(l?.id),n:T(l?.n,80),t:l?.t=='DLC'?'DLC':'DDM',e:DT(l?.e),q:Math.max(1,Math.min(99999,Math.round(NB(l?.q)||0))),p:NB(l?.p),...(l?.r?{r:1}:{}),...(l?.ok?{ok:1}:{}),...(l?.ex?{ex:1}:{})})).filter(l=>l.id&&l.n&&l.e);
 S.hist=L(o.hist).map(h=>({d:DT(h?.d),k:['ok','jet','add','rem','ver','sup','cor','inv'].includes(h?.k)?h.k:null,n:T(h?.n,80),q:Math.round(NB(h?.q)||0),v:NB(h?.v),...(h?.ex?{ex:1}:{}),...(E(h?.f)?{f:h.f}:{}),...(Object.hasOwn(RAISONS,h?.r)?{r:h.r}:{})})).filter(h=>h.d&&h.k);
 S.out=L(o.out).map(x=>T(x,80));S.buy=L(o.buy).map(x=>T(x,80));S.mem=L(o.mem).slice(-30).map(x=>T(x,140));S.h=[];
 const nb=(src)=>Object.fromEntries(O(src).map(([k,v])=>[k,NB(v)]).filter(x=>x[1]!=null&&x[1]>=0));S.min=nb(o.min);S.pv=nb(o.pv);S.ray=Object.fromEntries(O(o.ray).map(([k,v])=>[k,T(v,30)]));S.codes=Object.fromEntries(O(o.codes).filter(([k])=>/^\d{4,16}$/.test(k)).map(([k,v])=>[k,T(v,80)]));
 S.cat=Object.fromEntries(O(o.cat).filter(([,c])=>c&&c.n).map(([k,c])=>[k,{n:T(c.n,80),t:c.t=='DLC'?'DLC':'DDM',p:NB(c.p),...(E(c.f)?{f:c.f}:{})}]));
 S.rec=Object.fromEntries(O(o.rec).filter(([k,v])=>DT(k)&&NB(v)>=0&&NB(v)!=null).map(([k,v])=>[k,NB(v)]));
 S.tk=Object.fromEntries(O(o.tk).filter(([k,v])=>S.rec[k]!=null&&Number.isInteger(v)&&v>0&&v<1e5));
 S.fou=L(o.fou).map(f=>({id:E(f?.id),n:T(f?.n,40),tel:T(f?.tel,20),j:T(f?.j,40),...(f?.mail?{mail:T(f.mail,80)}:{})})).filter(f=>f.id&&f.n);
 const cat=c=>Object.hasOwn(TYPES,c)?c:'autre';S.dep=L(o.dep).map(x=>({id:E(x?.id),d:DT(x?.d),m:NB(x?.m),c:cat(x?.c),n:T(x?.n,60),...(E(x?.r)?{r:x.r}:{}),...(x?.ph?{ph:1}:{})})).filter(x=>x.id&&x.d&&x.m>0);
 S.rep=L(o.rep).map(x=>({id:E(x?.id),m:NB(x?.m),c:cat(x?.c),n:T(x?.n,60),j:Math.max(1,Math.min(31,Math.round(NB(x?.j)||1))),der:/^20\d\d-(0[1-9]|1[0-2])$/.test(x?.der)?x.der:null})).filter(x=>x.id&&x.m>0&&x.der);
 S.ach=L(o.ach).map(x=>({id:E(x?.id),d:DT(x?.d),m:NB(x?.m),f:E(x?.f),paye:DT(x?.paye),ech:DT(x?.ech),num:T(x?.num,30),...(Object.hasOwn(CATS,x?.cat)?{cat:x.cat}:{}),...(Object.hasOwn(MODES,x?.mp)?{mp:x.mp}:{}),...(x?.ph?{ph:1}:{})})).filter(x=>x.id&&x.d&&x.m>0);
 S.cde=L(o.cde).map(c=>({id:E(c?.id),d:DT(c?.d),f:E(c?.f),L:L(c?.L).map(l=>({n:T(l?.n,80),q:Math.max(0,Math.min(99999,Math.round(NB(l?.q)||0)))})).filter(l=>l.n&&l.q),rec:DT(c?.rec)})).filter(c=>c.id&&c.d&&c.L.length);
 S.inv=L(o.inv).map(x=>({d:DT(x?.d),v:NB(x?.v),q:NB(x?.q)||0,ec:NB(x?.ec)||0,sans:NB(x?.sans)||0})).filter(x=>x.d&&x.v!=null);
 const TX={includes:v=>typeof v=='number'&&v>=0&&v<=30};S.tva=o.tva&&TX.includes(o.tva.v)&&TX.includes(o.tva.a)&&o.tva.v+o.tva.a?{v:o.tva.v,a:o.tva.a}:null;S.sauve=DT(o.sauve)||'';S.imp={n:Object.fromEntries(Object.entries(O(o.imp?.n)).slice(-5e3).map(([k,v])=>[T(k,80),T(v,80)])),c:Object.fromEntries(Object.entries(O(o.imp?.c)).slice(-20).filter(([,v])=>Array.isArray(v)&&v.every(x=>x==null||Number.isInteger(x)&&x>=0&&x<200)))};S.semv=DT(o.semv)||'';S.fic=(typeof Fiches!='undefined'?Fiches:require('./fiches.js')).propre(o.fic);S.nid=Math.max(1000,...[S.lots,S.fou,S.dep,S.rep,S.ach,S.cde,S.fic].flat().map(x=>x.id),E(o.nid)||0);S.day=DT(o.day)||S.day;return S};

/* tableau pour Excel : point-virgule, virgule décimale, et aucune cellule qui se prendrait pour une formule */
const csv=(S,nomF)=>{const c=v=>{if(typeof v=='number')return String(v);v=String(v??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return/[,"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v},M={ok:Mt.cuisine(S.a.type)?'Used':'Sold',jet:'Thrown away',add:'Added to stock',inv:'Stock count difference'};
 const L=[...Object.entries(S.rec).map(([d,m])=>[d,'Day’s sales','','','',m,S.tk?.[d]?S.tk[d]+' receipts':'']),...S.ach.map(x=>[x.d,'Purchase of goods',nomF(x.f),x.num,'',-x.m,[x.paye?'Paid on '+x.paye:'To pay'+(x.ech?' by '+x.ech:''),MODES[x.mp],nomCat(S,x.cat)].filter(Boolean).join(', ')]),...S.dep.map(x=>[x.d,'Expense',TYPES[x.c],x.n,'',-x.m,x.r?'Every month':'']),
  ...S.hist.filter(h=>M[h.k]&&h.n&&!h.ex).map(h=>[h.d,M[h.k],h.n,'',h.q,h.v??'',h.r?h.k=='ok'?'In time':RAISONS[h.r]:h.f?nomF(h.f):''])].sort((a,b)=>a[0].localeCompare(b[0]));
 return'\ufeff'+[['Date','Type','Details','Note','Quantity',`Amount ${Region.sym}`,'Info'],...L].map(l=>l.map(c).join(',')).join('\r\n')};
return{TYPES,CATS,MODES,nomCat,parCategorie,ticket,RAISON,RAISONS,gains,rayons,net,montant,mois,avant,periode,precedente,resultat,oublis,coutMatiere,salaires,seuil,tva,parRayon,parFournisseur,delai,neuves,cleH,total,apayer,mensuelles,prix,hausses,besoin,rythmes,produits,inventaires,tasser,rayon,propre,csv,plus,ecart,som,fois,unefois}})();
if(typeof module!='undefined')module.exports=Argent;
