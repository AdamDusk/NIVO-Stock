// Irbah en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* Tout garder en ligne et le retrouver sur chaque appareil. L'appli marche toujours sur l'appareil d'abord : sans réseau rien ne bloque, tout part au retour.
   Principe : S.sy garde l'empreinte de chaque ligne connue de la base. Une ligne différente de son empreinte part ; une ligne reçue ne remplace jamais une modification pas encore partie.
   Le stock ne s'envoie pas comme un nombre : chaque entrée ou sortie est un mouvement, avec son numéro. Deux ventes en même temps comptent toutes les deux, une vente renvoyée ne compte qu'une fois.
   Ajouté à S : com (commerce), ep (époque), cu (dernière lecture), ids (numéro local → numéro en ligne), sy (empreintes), sq (stock connu de la base, par lot), cor (corrections à envoyer), eq (prénoms de l'équipe), role (« employe » : ni montants reçus, ni montants envoyés), pho (photos en ligne), phx (photos à effacer), ko (lignes refusées), rem (tout remplacer), b4 (la base a les cases de 04-achats.sql ; sinon elles restent sur l'appareil en attendant), b5 (la base accepte tous les commerces de metiers.js, voir 05-commerces.sql ; sinon elle reçoit le plus proche, épicerie ou fast-food), b7 (la base a les fiches de 07-fiches.sql, et cet appareil a repris celles qui y étaient ; sinon elles restent ici en attendant). */
const Ligne=(()=>{
const A=typeof Argent!='undefined'?Argent:require('./argent.js'),Mt=typeof Metiers!='undefined'?Metiers:require('./metiers.js'),Fc=typeof Fiches!='undefined'?Fiches:require('./fiches.js'),net=A.net,LIEN=['com','ep','cu','ids','sy','sq','cor','pho','phx','ko','rem','eq','role','b4','b5','b7'],ARGENT=['prix_achat','prix_produit','recettes','charges','depenses','achats','inventaires','tva','fiches'];
const empreinte=o=>{const s=JSON.stringify(o);let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return 4294967296*(2097151&b)+(a>>>0)};
/* cases ajoutées par 04-achats.sql. Vides, elles ne changent pas l'empreinte : une ligne d'avant ne repart pas pour rien */
const NEUFS={achats:['categorie','paiement'],fournisseurs:['mail'],recettes:['tickets']},marque=(k,l)=>{if(!NEUFS[k]?.some(y=>y in l&&!l[y]))return empreinte(l);const o={...l};for(const y of NEUFS[k])if(!o[y])delete o[y];return empreinte(o)};
const uuid=()=>crypto.randomUUID(),derive=(u,s)=>u.slice(0,24)+(BigInt('0x'+u.slice(24))^BigInt(empreinte(s))).toString(16).padStart(12,'0').slice(-12); // même origine, même numéro sur tous les appareils
const eu=v=>v==null?null:Math.min(9999999999,Math.max(0,Math.round(v*100)/100)),ent=(v,a,b)=>Math.max(a,Math.min(b,Math.round(v)||0)),t=(s,n)=>String(s??'').slice(0,n);
const prepare=S=>{S.ids??={};S.sy??={};S.sq??={};S.cor??=[];S.pho??={};S.phx??=[];S.ko??={};S.tk??={};S.fic??=[];return S};
const CLE={fournisseurs:'id',produits:'cle',codes_barres:'code',lots:'id',prix_achat:'lot',prix_produit:'cle',recettes:'jour',charges:'id',depenses:'id',achats:'id',commandes:'id',inventaires:'id',tva:'une',fiches:'id'},TABLES=Object.keys(CLE);
// un commerce inconnu de cette version (appareil plus récent) est gardé tel quel, jamais remplacé
const metier=S=>{const m=/^[a-z]{2,10}$/.test(S.a.type||'')?S.a.type:'epi';return S.b5?m:Mt.proche(m)};
const metierAttend=S=>!S.b5&&!S.role&&!!S.done&&!Mt.ancien(S.a.type||'epi');
const reglage=S=>({nom:t(S.a.shop,40).trim()||'My business',type:metier(S),besoin:['jeter','dates','stock','tout'].includes(S.a.need)?S.a.need:'tout'});

// une fiche (plat ou découpe) tient en une ligne, avec ses produits dedans ; les clés sont dans l'ordre où la base les rend
const ficheL=(f,id)=>({id,genre:f.k=='d'?'d':'p',nom:t(f.n,60),vente:f.k=='d'?null:eu(f.v),parts:f.k=='d'?1:ent(f.parts,1,9999),poids:f.k=='d'&&f.b?Math.round(f.b*1000)/1000:null,paye:f.k=='d'?eu(f.a):null,lignes:f.L.map(l=>f.k=='d'?{n:l.n,q:l.q,v:l.v??null}:{m:l.m,n:l.n,...(l.p?{p:l.p}:{}),q:l.q})}),
 ficheS=(x,i)=>Fc.propre([{id:i,k:x.genre,n:x.nom,...(x.genre=='d'?{b:x.poids,a:x.paye}:{v:x.vente,parts:x.parts}),L:x.lignes}])[0];
/* --- De l'appareil vers la base : chaque table, ligne par ligne --- */
const lignes=S=>{prepare(S);const M=Object.fromEntries(TABLES.map(k=>[k,new Map()])),u=id=>S.ids[id]??=uuid(),fous=new Set(S.fou.map(f=>f.id)),F=id=>fous.has(id)?u(id):null;
 // les produits d'exemple ne partent jamais
 const ex=new Set(),vrais=new Set();for(const x of S.lots)(x.ex?ex:vrais).add(net(x.n));for(const h of S.hist)if(h.n)(h.ex?ex:vrais).add(net(h.n));for(const k of vrais)ex.delete(k);
 for(const f of S.fou)M.fournisseurs.set(u(f.id),{id:u(f.id),nom:t(f.n,40),tel:t(f.tel,20),jour:t(f.j,40),...(S.b4?{mail:t(f.mail,80)}:{})});
 const noms={},buy=new Set(),out=new Set();for(const x of S.lots)noms[net(x.n)]=x.n;for(const n of S.out){noms[net(n)]=n;out.add(net(n))}for(const n of S.buy){noms[net(n)]=n;buy.add(net(n))}
 for(const k of new Set([...Object.keys(S.cat),...Object.keys(S.min),...Object.keys(S.ray),...Object.keys(S.pv),...buy,...out])){if(!k||k.length>80||ex.has(k))continue;const c=S.cat[k];
  M.produits.set(k,{cle:k,nom:t(c?.n||noms[k]||k,80),mention:c?.t||null,rayon:t(S.ray[k],30),mini:S.min[k]==null?null:ent(S.min[k],0,99999),a_racheter:buy.has(k),epuise:out.has(k),fournisseur:F(c?.f)});
  if(c?.p!=null||S.pv[k]!=null)M.prix_produit.set(k,{cle:k,achat:eu(c?.p),vente:eu(S.pv[k])})}
 for(const[c,n]of Object.entries(S.codes))if(/^\d{4,16}$/.test(c)&&n)M.codes_barres.set(c,{code:c,nom:t(n,80)});
 for(const l of S.lots)if(!l.ex){const i=u(l.id);M.lots.set(i,{id:i,nom:t(l.n,80),mention:l.t,date_limite:l.e,remise:!!l.r,verifie:!!l.ok});if(l.p!=null)M.prix_achat.set(i,{lot:i,prix:eu(l.p)})}
 for(const[d,m]of Object.entries(S.rec))M.recettes.set(d,{jour:d,montant:eu(m),...(S.b4?{tickets:S.tk[d]?ent(S.tk[d],1,99999):null}:{})});
 const reps=new Map(S.rep.map(r=>[r.id,u(r.id)]));for(const r of S.rep)M.charges.set(u(r.id),{id:u(r.id),montant:eu(r.m),categorie:t(r.c,20),note:t(r.n,60),jour_du_mois:ent(r.j,1,31),dernier_mois:r.der});
 // la dépense du mois créée toute seule sur deux appareils doit être la même ligne
 const pris=new Set(S.dep.map(x=>S.ids[x.id]).filter(Boolean));for(const x of S.dep){if(!S.ids[x.id]&&reps.has(x.r)){const i=derive(reps.get(x.r),x.d.slice(0,7));if(!pris.has(i)){S.ids[x.id]=i;pris.add(i)}}const i=u(x.id);M.depenses.set(i,{id:i,jour:x.d,montant:eu(x.m),categorie:t(x.c,20),note:t(x.n,60),charge:reps.get(x.r)||null,photo:!!x.ph})}
 for(const x of S.ach)M.achats.set(u(x.id),{id:u(x.id),jour:x.d,montant:eu(x.m),fournisseur:F(x.f),numero:t(x.num,30),paye_le:x.paye||null,echeance:x.ech||null,photo:!!x.ph,...(S.b4?{categorie:t(x.cat,20),paiement:t(x.mp,20)}:{})});
 for(const c of S.cde)M.commandes.set(u(c.id),{id:u(c.id),jour:c.d,fournisseur:F(c.f),lignes:c.L.map(l=>({n:l.n,q:l.q})),recue:c.rec||null});
 if(S.com)for(const x of S.inv){const i=derive(S.com,x.d);M.inventaires.set(i,{id:i,jour:x.d,valeur:eu(x.v),quantite:ent(x.q,0,2e9),ecart:Math.round((x.ec||0)*100)/100,sans_prix:ent(x.sans,0,2e9)})}
 if(S.b7)for(const f of S.fic)M.fiches.set(u(f.id),ficheL(f,u(f.id)));
 if(S.tva)M.tva.set('1',{vente:S.tva.v,achat:S.tva.a});if(S.role)for(const k of ARGENT)M[k].clear();return M};

/* --- Ce qui doit partir. Les numéros sont écrits dans S : il faut l'enregistrer avant d'envoyer --- */
const aPartir=(S,auj)=>{const M=lignes(S),sy=S.sy,R={haut:{},bas:{},mv:[],n:0,h:{}},f=id=>S.ids[id]||null,fous=new Set(S.fou.map(x=>x.id));
 for(const k of TABLES){const E=sy[k]??={};for(const[c,l]of M[k]){const h=marque(k,l);if(E[c]!==h&&S.ko[k+' '+c]!==h){(R.haut[k]??=[]).push(l);R.n++}}
  if(k!='lots')for(const c in E)if(!M[k].has(c)){if(k=='prix_achat'&&!M.lots.has(c)){delete E[c];continue}(R.bas[k]??=[]).push(c);R.n++}}
 // noté avant l'envoi : si la réponse se perd, on sait que cette ligne est peut-être déjà là-bas
 for(const k in R.haut)for(const l of R.haut[k])sy[k][l[CLE[k]]??'1']??=0;
 const connu=i=>M.lots.has(i)||i in(sy.lots||{}),som={};
 for(const h of S.hist){if(h.ex||h.s||h.ko)continue;h.i??=uuid();const lot=h.l&&connu(f(h.l))?f(h.l):null,w=lot?h.w||0:0;if(lot)som[lot]=(som[lot]||0)+w;
  R.mv.push({id:h.i,lot,jour:h.d,genre:h.k,nom:t(h.n,80)||' ',quantite:ent(h.q,-99999,99999),effet:w,raison:h.r||null,fournisseur:fous.has(h.f)?f(h.f):null,montant:h.v==null||S.role?null:eu(Math.abs(h.v))})}
 for(const c of S.cor)som[c.l]=(som[c.l]||0)+c.w;
 // stock changé sans mouvement (correction annulée, sauvegarde…) : on envoie la différence, pour que tout le monde ait le même nombre
 const loc=new Map(S.lots.filter(l=>!l.ex).map(l=>[f(l.id),l]));for(const i of new Set([...loc.keys(),...Object.keys(S.sq)])){const a=(S.sq[i]||0)+(som[i]||0),l=loc.get(i),c=l?l.q-a:a>0?-a:0;if(c)S.cor.push({i:uuid(),l:i,w:ent(c,-99999,99999),n:l?.n||'Stock',d:auj})}
 for(const c of S.cor)R.mv.push({id:c.i,lot:c.l,jour:c.d,genre:'cor',nom:t(c.n,80),quantite:c.w,effet:c.w,raison:'ajuste',fournisseur:null,montant:null});
 R.mv.sort((a,b)=>a.jour<b.jour?-1:a.jour>b.jour?1:0);R.n+=R.mv.length;const a=reglage(S);if(S.done&&!S.role&&sy.a!==empreinte(a)){R.a=a;R.n++}return R};
/* la base a bien reçu : on le retient */
const recu=(S,R)=>{for(const k in R.haut)for(const l of R.haut[k])S.sy[k][l[CLE[k]]??'1']=marque(k,l);for(const k in R.bas)for(const c of R.bas[k])delete S.sy[k][c];if(R.a)S.sy.a=empreinte(R.a);
 const V=new Map(R.mv.map(m=>[m.id,m]));for(const h of S.hist)if(V.has(h.i)&&!h.s){h.s=1;delete h.l;delete h.w}S.cor=S.cor.filter(c=>!V.has(c.i));for(const m of R.mv)if(m.lot)S.sq[m.lot]=(S.sq[m.lot]||0)+m.effet};

/* --- De la base vers l'appareil --- */
const applique=(S,r,uid)=>{const M=lignes(S),sy=S.sy,inv={},vu=[],perime=[];for(const[k,v]of Object.entries(S.ids))inv[v]=+k;let bouge=false;
 // l'équipe : dans l'historique, h.a dit qui a noté (rien si c'est moi)
 for(const x of r.equipe||[]){S.eq??=[];const v=S.eq.find(y=>y.i==x.id);if(!v)S.eq.push({i:x.id,n:x.prenom});else if(v.n!=x.prenom){v.n=x.prenom;bouge=true}}
 const qui=u=>{if(!u||!r.moi||u==r.moi)return 0;S.eq??=[];let k=S.eq.findIndex(y=>y.i==u);if(k<0)k=S.eq.push({i:u,n:''})-1;return k+1};
 const L=u=>{if(!u)return null;if(!inv[u]){inv[u]=uid();S.ids[inv[u]]=u}return inv[u]},met=(k,o)=>{const i=S[k].findIndex(x=>x.id==o.id);if(i<0)S[k].push(o);else S[k][i]=o},ote=(k,u)=>{S[k]=S[k].filter(x=>x.id!=inv[u])};
 const liste=(k,c,n,oui)=>{const i=S[k].findIndex(x=>net(x)==c);if(oui&&i<0)S[k].push(n);if(!oui&&i>=0)S[k].splice(i,1)},poser=(o,k,v)=>{if(v==null||v==='')delete o[k];else o[k]=v},cat=c=>A.TYPES[c]?c:'autre';
 // une base sans les nouvelles cases ne les renvoie pas : on garde ce qui est noté ici
 const garde=(k,u,o)=>{const v=S[k].find(x=>x.id==inv[u]),r={};for(const y in o){const z=S.b4?o[y]??v?.[y]:o[y]||v?.[y];if(z)r[y]=z}return r};
 const prixDe=x=>{if(!change('prix_produit',x.cle)){D.prix_produit(x);vu.push(['prix_produit',x.cle])}};
 const D={
  fournisseurs(x){if(x.efface){const i=inv[x.id];ote('fou',x.id);for(const a of S.ach)if(a.f==i)a.f=null;for(const h of S.hist)if(h.f==i)delete h.f;for(const k in S.cat)if(S.cat[k].f==i)delete S.cat[k].f}else met('fou',{id:L(x.id),n:x.nom,tel:x.tel,j:x.jour,...garde('fou',x.id,{mail:x.mail})})},
  // un appareil qui a seulement « à racheter : beurre » ne connaît ni la date ni le prix : sa fiche complète la nôtre, elle ne l'efface pas (false : la nôtre repart)
  produits(x){const k=x.cle;if(x.efface){for(const o of['cat','min','ray','pv'])delete S[o][k];liste('buy',k,'',false);liste('out',k,'',false);return}
   if(x.mention)S.cat[k]={n:x.nom,t:x.mention,p:S.cat[k]?.p??null,...(x.fournisseur?{f:L(x.fournisseur)}:{})};poser(S.min,k,x.mini);poser(S.ray,k,x.rayon);liste('buy',k,x.nom,x.a_racheter);liste('out',k,x.nom,x.epuise);prixDe(x);if(!x.mention&&S.cat[k])return false},
  prix_produit(x){if(S.cat[x.cle])S.cat[x.cle].p=x.achat??null;poser(S.pv,x.cle,x.vente)},
  codes_barres(x){poser(S.codes,x.code,x.efface?null:x.nom)},
  recettes(x){poser(S.rec,x.jour,x.efface?null:x.montant);if(x.efface||x.tickets||S.b4&&'tickets'in x)poser(S.tk,x.jour,x.efface?null:x.tickets)},
  charges(x){if(x.efface)return ote('rep',x.id);const i=L(x.id),v=S.rep.find(y=>y.id==i);met('rep',{id:i,m:x.montant,c:cat(x.categorie),n:x.note,j:x.jour_du_mois,der:v&&v.der>x.dernier_mois?v.der:x.dernier_mois})},
  depenses(x){if(x.efface)return ote('dep',x.id);const i=L(x.id);met('dep',{id:i,d:x.jour,m:x.montant,c:cat(x.categorie),n:x.note,...(x.charge?{r:L(x.charge)}:{}),...(x.photo?{ph:1}:{})});if(x.photo){S.pho[i]=1;perime.push(i)}},
  achats(x){if(x.efface)return ote('ach',x.id);const i=L(x.id);met('ach',{id:i,d:x.jour,m:x.montant,f:L(x.fournisseur),paye:x.paye_le,ech:x.echeance,num:x.numero,...garde('ach',x.id,{cat:x.categorie,mp:x.paiement}),...(x.photo?{ph:1}:{})});if(x.photo){S.pho[i]=1;perime.push(i)}},
  commandes(x){if(x.efface)return ote('cde',x.id);met('cde',{id:L(x.id),d:x.jour,f:L(x.fournisseur),L:x.lignes.map(l=>({n:l.n,q:l.q})),rec:x.recue})},
  inventaires(x){S.inv=S.inv.filter(y=>y.d!=x.jour);if(!x.efface)S.inv.push({d:x.jour,v:x.valeur,q:x.quantite,ec:x.ecart,sans:x.sans_prix})},
  fiches(x){if(x.efface)return ote('fic',x.id);const f=ficheS(x,L(x.id));if(f)met('fic',f)},
  tva(x){S.tva=x.vente||x.achat?{v:x.vente,a:x.achat}:null}};
 const change=(k,c)=>{const l=M[k].get(c);return(l?marque(k,l):undefined)!==sy[k]?.[c]};
 for(const k of['fournisseurs','produits','codes_barres','prix_produit','recettes','charges','depenses','achats','commandes','inventaires','tva',...(S.b7?['fiches']:[])])for(const x of r[k]||[]){const c=k=='tva'?'1':x[CLE[k]],l=M[k].get(c);
  if(change(k,c)){ // changé ici aussi : le nôtre gagne, mais on prend ce qui nous manque
   if(k=='produits'&&l&&!x.efface){if(!S.cat[c]&&x.mention){S.cat[c]={n:x.nom,t:x.mention,p:null,...(x.fournisseur?{f:L(x.fournisseur)}:{})};bouge=true}if(S.cat[c]){const p=S.cat[c].p;prixDe(x);if(S.cat[c].p!==p)bouge=true}}
   if(l||!x.efface)(sy[k]??={})[c]=0; // la base a autre chose que nous : le nôtre repart, même si on le remet comme avant
   continue}
  // rien de neuf : c'est notre propre ligne qui revient
  if(l&&!x.efface&&Object.keys(l).every(y=>JSON.stringify(l[y])==JSON.stringify(x[y]))||!l&&x.efface){if(k=='produits'&&l&&S.cat[c]?.p==null&&x.achat!=null)prixDe(x);continue}if(D[k](x)===false)(sy[k]??={})[c]=0;else vu.push([k,c]);bouge=true}
 // déjà arrivés, mais la réponse s'était perdue en route : on le retient avant de compter le stock
 const la=new Set((r.mouvements||[]).map(m=>m.id)),deja=(u,w)=>{if(u)S.sq[u]=(S.sq[u]||0)+w};for(const h of S.hist)if(!h.s&&h.i&&la.has(h.i)){const m=r.mouvements.find(m=>m.id==h.i);if(m.lot)deja(m.lot,h.w||0);h.s=1;delete h.l;delete h.w}S.cor=S.cor.filter(c=>{if(la.has(c.i))deja(c.l,c.w);return!la.has(c.i)});
 // lots : la fiche si on ne l'a pas changée ici ; la quantité, toujours, en ajoutant ce qui n'est pas encore parti
 const reste={};for(const h of S.hist)if(!h.s&&!h.ex&&!h.ko&&h.l&&S.ids[h.l])reste[S.ids[h.l]]=(reste[S.ids[h.l]]||0)+(h.w||0);for(const c of S.cor)reste[c.l]=(reste[c.l]||0)+c.w;
 for(const x of r.lots||[]){let l=S.lots.find(y=>y.id==inv[x.id]);const q=x.quantite;
  if(l){const d=q-(S.sq[x.id]||0);if(d){l.q+=d;bouge=true}S.sq[x.id]=q;const c=change('lots',x.id);if(!c&&(l.n!=x.nom||l.t!=x.mention||l.e!=x.date_limite||!!l.r!=x.remise||!!l.ok!=x.verifie)){Object.assign(l,{n:x.nom,t:x.mention,e:x.date_limite});poser(l,'r',x.remise?1:null);poser(l,'ok',x.verifie?1:null);bouge=true}if(!c)vu.push(['lots',x.id]);
   if(l.q<1){S.lots=S.lots.filter(y=>y!=l);bouge=true}}
  else{const n=q+(reste[x.id]||0);if(q>0)S.sq[x.id]=q;else delete S.sq[x.id];if(n>0){S.lots.push({id:L(x.id),n:x.nom,t:x.mention,e:x.date_limite,q:n,p:x.prix??null,...(x.remise?{r:1}:{}),...(x.verifie?{ok:1}:{})});vu.push(['lots',x.id],['prix_achat',x.id]);bouge=true}}}
 for(const x of r.prix_achat||[]){const l=S.lots.find(y=>y.id==inv[x.lot]);if(!l||l.p===x.prix||change('prix_achat',x.lot)&&!vu.some(v=>v[0]=='prix_achat'&&v[1]==x.lot))continue;l.p=x.prix;vu.push(['prix_achat',x.lot]);bouge=true}
 // historique : une ligne déjà là ne rentre pas deux fois
 const H=new Map();for(const h of S.hist)if(h.i)H.set(h.i,h);let neufs=0;
 for(const m of r.mouvements||[]){if(m.raison=='ajuste')continue;const v=m.montant==null?null:m.quantite<0?-m.montant:m.montant,h=H.get(m.id);if(h){if(h.v==null&&v!=null&&h.s)h.v=v;continue}S.hist.push({d:m.jour,k:m.genre,n:m.nom.trim(),q:m.quantite,v,i:m.id,s:1,...(qui(m.auteur)?{a:qui(m.auteur)}:{}),...(m.fournisseur&&inv[m.fournisseur]?{f:inv[m.fournisseur]}:{}),...(m.raison?{r:m.raison}:{})});neufs++}
 if(neufs){S.hist.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);bouge=true}else if(!(r.mouvements||[]).length)for(const h of S.hist)if(h.s)delete h.i; // la base ne nous les renverra plus : on gagne de la place
 if(r.commerce){const a={nom:r.commerce.nom,type:r.commerce.type,besoin:r.commerce.besoin};if(!Mt.ancien(a.type))S.b5=1;const m=reglage(S);if(empreinte(m)===sy.a&&empreinte(a)!==sy.a||sy.a==null){Object.assign(S.a,{shop:a.nom,type:a.type==m.type?S.a.type:a.type,need:a.besoin});sy.a=empreinte(a);bouge=true}S.ep=r.commerce.epoque}
 if(vu.length){const N=lignes(S);for(const[k,c]of vu){const E=sy[k]??={},l=N[k].get(c);if(l)E[c]=marque(k,l);else if(k!='lots')delete E[c]}}
 S.cu=r.quand;return{bouge,perime}};
/* la base vient de recevoir les nouvelles cases, ou cet appareil vient d'être mis à jour : on reprend ce que les autres appareils y ont déjà mis. Ce qui est noté ici gagne, et part */
const complete=(S,r)=>{prepare(S);const M=lignes(S),inv={},vu=[];for(const[k,v]of Object.entries(S.ids))inv[v]=+k;S.b4=1;let bouge=false;const met=(o,y,v)=>{if(o&&!o[y]&&v){o[y]=v;bouge=true}};
 for(const k in NEUFS)for(const x of r[k]||[]){const c=x[CLE[k]],l=M[k].get(c);if(!l)continue;if(marque(k,l)===S.sy[k]?.[c])vu.push([k,c,x]);
  if(k=='recettes')met(S.tk,c,x.tickets);else{const o=S[k=='achats'?'ach':'fou'].find(y=>y.id==inv[c]);if(k=='achats'){met(o,'cat',x.categorie);met(o,'mp',x.paiement)}else met(o,'mail',x.mail)}}
 const N=lignes(S);for(const[k,c,x]of vu){const l=N[k].get(c);if(NEUFS[k].every(y=>(l[y]||'')==(x[y]||'')))S.sy[k][c]=marque(k,l)}return bouge};
/* la base vient de recevoir la table des fiches, ou cet appareil vient d'être mis à jour : on prend celles des autres appareils, les nôtres partiront. La même fiche faite des deux côtés n'en fait qu'une ; deux fiches différentes du même nom sont gardées toutes les deux */
const fiches=(S,L)=>{prepare(S);const inv={},pris=new Set();for(const[k,v]of Object.entries(S.ids))inv[v]=+k;S.b7=1;const E=S.sy.fiches??={};let bouge=false;
 for(const x of L){if(x.efface||S.fic.some(f=>f.id==inv[x.id]))continue;const nu=o=>JSON.stringify({...o,id:0}),{efface,...y}=x,f=ficheS(x,1);if(!f)continue;const m=nu(ficheL(f,0)),v=S.fic.find(z=>!S.ids[z.id]&&!pris.has(z.id)&&nu(ficheL(z,0))==m);
  if(v){pris.add(v.id);S.ids[v.id]=x.id}else{const i=Math.max(S.nid||0,...Object.keys(S.ids).map(Number),...S.fic.map(z=>z.id),0)+1;S.nid=i;S.ids[i]=x.id;S.fic.push({...f,id:i});bouge=true}
  E[x.id]=marque('fiches',lignes(S).fiches.get(x.id))}
 return bouge};
// ce qui attend que la base ait ces cases
const enAttente=S=>!!S.com&&!S.b4&&(S.ach.some(x=>x.cat||x.mp)||S.fou.some(x=>x.mail)||Object.keys(S.tk||{}).length>0),ficheAttend=S=>!!S.com&&!S.b7&&!S.role&&S.fic?.length>0;
// numéros qui ne servent plus à rien (celui d'un fournisseur supprimé reste tant qu'une facture s'en sert : il peut revenir d'un autre appareil)
const range=S=>{const g=new Set([S.lots,S.fou,S.dep,S.rep,S.ach,S.cde,S.fic||[]].flat().map(x=>String(x.id)));for(const h of S.hist)if(h.l&&!h.s)g.add(String(h.l));for(const x of[...S.ach,...S.cde,...S.hist,...Object.values(S.cat)])if(x.f)g.add(String(x.f));for(const k in S.ids)if(!g.has(k)&&!S.phx.includes(S.ids[k]))delete S.ids[k];for(const k in S.pho)if(!g.has(k))delete S.pho[k];const l=new Set(S.lots.map(x=>S.ids[x.id]));for(const h of S.hist)if(h.l&&!h.s)l.add(S.ids[h.l]);for(const c of S.cor)l.add(c.l);for(const i in S.sy.lots||{})if(!l.has(i)&&!(S.sq[i]>0)){delete S.sy.lots[i];delete S.sq[i]}};
const vraies=S=>{const M=lignes(S);return TABLES.some(k=>k!='tva'&&M[k].size)||S.fic.length>0||S.hist.some(h=>!h.ex&&h.n)},pleine=r=>TABLES.some(k=>k!='tva'&&(r[k]||[]).some(x=>!x.efface))||r.mouvements.length>0;
const detache=S=>{for(const k of LIEN)delete S[k];for(const h of S.hist){delete h.s;delete h.i;delete h.l;delete h.w;delete h.ko;delete h.a}return S};

/* --- Le va-et-vient avec la base --- */
let e=null,tourne=null,etat='',quand=0,reste=0,minuteur=0,encore=false;
const dit=k=>{if(etat==k&&k!='ok')return;etat=k;e.etat?.()};
const rpc=(f,b)=>Compte.api('POST','rpc/'+f,b),pause=ms=>new Promise(r=>setTimeout(r,ms));
const libre=async()=>{while(!e.calme())await pause(250)};
const tirer=async(c,cu)=>{const r=await rpc('nouveautes',{c,depuis:cu||null});let p=r.mouvements;while(p.length==1000){const d=p.at(-1);p=await rpc('mouvements_depuis',{c,depuis:d.recu_le,apres:d.id});r.mouvements.push(...p)}
 r.moi=Compte.moi();const eq=e.S().eq||[];if(r.mouvements.some(m=>m.auteur&&m.auteur!=r.moi&&!eq.some(x=>x.i==m.auteur)))r.equipe=await rpc('equipe',{c}).catch(()=>null);return r};
// un paquet refusé est coupé en deux jusqu'à trouver la ligne fautive : elle seule est mise de côté, et l'appli le dit
const paquet=async(L,f,refus)=>{if(!L.length)return;try{await f(L)}catch(x){if(x.k=='PGRST204')e.S().b4=0;if(x.k=='PGRST204'||![400,409,422].includes(x.s))throw x;if(L.length==1)return refus(L[0],x);const m=L.length>>1;await paquet(L.slice(0,m),f,refus);await paquet(L.slice(m),f,refus)}};
const coupe=(L,n)=>{const R=[];for(let i=0;i<L.length;i+=n)R.push(L.slice(i,i+n));return R};
const pousser=async c=>{const S=e.S(),R=aPartir(S,e.now());reste=R.n;if(!R.n)return false;e.garde();const ko=[];
 if(R.a)await Compte.api('PATCH','commerces?id=eq.'+c,R.a);
 for(const k of TABLES){for(const L of coupe(R.haut[k]||[],400))await paquet(L,P=>Compte.api('POST',k,P.map(l=>({...l,commerce:c,...(['prix_achat','prix_produit','tva'].includes(k)?{}:{efface:false})})),{prefer:'resolution=merge-duplicates,return=minimal'}),l=>ko.push([k,l]));
  const B=R.bas[k]||[];if(k=='tva'){if(B.length)await Compte.api('PATCH','tva?commerce=eq.'+c,{vente:0,achat:0})}
  else for(const L of coupe(B,40))await Compte.api('PATCH',`${k}?commerce=eq.${c}&${CLE[k]}=in.(${encodeURIComponent(L.map(x=>'"'+x.replace(/["\\]/g,'\\$&')+'"').join())})`,k=='prix_achat'?{prix:null}:k=='prix_produit'?{achat:null,vente:null}:{efface:true},{prefer:'return=minimal'})}
 const perdus=new Set(),seuls=[];for(const L of coupe(R.mv,400))await paquet(L,P=>rpc('noter',{c,lignes:P}),m=>seuls.push(m));
 // vente juste au moment où elle a été faite, mais dont la date a changé depuis : on garde la vente dans l'historique, le stock suivra
 for(const m of seuls){const n={...m,lot:null,effet:0};await paquet([n],P=>rpc('noter',{c,lignes:P}),()=>perdus.add(m.id));Object.assign(m,n);encore=true}
 await libre();const Z=e.S();if(Z.com!=c)return false;for(const[k,l]of ko){Z.ko[k+' '+(l[CLE[k]]??'1')]=marque(k,l);R.haut[k]=R.haut[k].filter(x=>x!=l)}
 if(perdus.size){for(const h of Z.hist)if(perdus.has(h.i))h.ko=1;Z.cor=Z.cor.filter(x=>!perdus.has(x.i));R.mv=R.mv.filter(m=>!perdus.has(m.id))}
 for(const k of['depenses','achats'])for(const i of R.bas[k]||[])if(!Z.phx.includes(i))Z.phx.push(i);recu(Z,R);range(Z);e.garde();return true};
const images=async c=>{const S=e.S();for(const x of[...S.dep,...S.ach])if(x.ph&&!S.pho[x.id]){const b=await Photos.lire(x.id).catch(()=>null);if(!b)continue;await Compte.fichier('POST','object/photos/'+c+'/'+S.ids[x.id]+'.jpg',b);if(e.S()!==S)return;S.pho[x.id]=1;e.garde()}
 if(S.phx.length){await Compte.fichier('DELETE','object/photos',{prefixes:S.phx.map(i=>c+'/'+i+'.jpg')});S.phx=[];range(S);e.garde()}};
const prend=r=>{const S=prepare(e.S()),{bouge,perime}=applique(S,r,e.uid);range(S);for(const i of perime)Photos.oter(i).catch(()=>{});if(bouge)e.redessine();else e.garde()};
/* les nouvelles cases sont-elles dans la base ? On demande au plus toutes les dix minutes, jusqu'à ce que ce soit oui */
let vu4=0;const nouvelles=async c=>{if(e.S().b4||Date.now()-vu4<6e5)return;const r={};try{for(const k in NEUFS){r[k]=[];for(let n=0;;n+=1000){const L=await Compte.api('GET',`${k}?commerce=eq.${c}&efface=is.false&or=(${NEUFS[k].map(y=>y=='tickets'?y+'.not.is.null':y+'.neq.%22%22')})&select=${[CLE[k],...NEUFS[k]]}&order=${CLE[k]}&limit=1000&offset=${n}`);r[k].push(...L);if(L.length<1000)break}}}catch(x){if(x.s!=400)throw x;vu4=Date.now();return}
 await libre();const S=e.S();if(S.com!=c)return;if(complete(S,r))e.redessine();else e.garde()};
/* le vrai métier part dès que la base l'accepte. On le lui propose au plus toutes les dix minutes ; si elle refuse, rien ne change et on attend */
let vu5=0;const nouveauMetier=async c=>{const t=e.S().a.type;if(!metierAttend(e.S())||Date.now()-vu5<6e5)return;try{await Compte.api('PATCH','commerces?id=eq.'+c,{type:t})}catch(x){if(x.k!='23514')throw x;vu5=Date.now();return}
 await libre();const S=e.S();if(S.com!=c)return;S.b5=1;e.garde()};
/* la base connaît les fiches dès que « nouveautes » en parle : on lit alors toutes celles qui y sont, une seule fois */
const mesFiches=async(c,r)=>{if(e.S().b7||e.S().role||!('fiches'in r))return;const R=[];for(let n=0;;n+=500){const L=await Compte.api('GET',`fiches?commerce=eq.${c}&efface=is.false&select=id,genre,nom,vente,parts,poids,paye,lignes&order=id&limit=500&offset=${n}`);R.push(...L);if(L.length<500)break}
 await libre();const S=e.S();if(S.com!=c)return;if(fiches(S,R))e.redessine();else e.garde()};
const refait=(c,r,autre)=>{e.repart();const S=prepare(e.S());S.com=c;if(autre)S.a={...S.a,type:r.commerce.type};prend(r)}; // on repart de ce qui est en ligne
const tour=async choix=>{const S0=e.S();if(!S0.done&&!S0.rem)return;if(navigator.onLine===false)throw Object.assign(Error('reseau'),{k:'reseau'});
 let L=Compte.liste();if(!L?.length)L=await Compte.commerces();if(!L.length&&!S0.done)return;if(!L.length&&S0.role)return e.exclu();if(!L.length)L=await Compte.creer({...S0.a,shop:reglage(S0).nom});const c=L[0].id;if(S0.com&&S0.com!=c)return dit('autre');
 let r;try{r=await tirer(c,S0.rem||!S0.com?null:S0.cu)}catch(x){if(x.s==403&&S0.role&&!(await Compte.commerces()).some(y=>y.id==c))return e.exclu();throw x} // le patron a retiré cet employé
 const S=e.S();if(S.com!=S0.com)return;
 if(S.rem||choix=='ici'){await libre();if(!e.S().rem&&!choix)return;if(pleine(r)||S.ep!=null&&S.rem){await rpc('vider_commerce',{c});r=await tirer(c,null)}const Z=detache(e.S());prepare(Z);Z.com=c;Z.ep=r.commerce.epoque;Z.cu=r.quand;e.garde()}
 else if(!S.com){const a=vraies(S);if(a&&pleine(r)&&choix!='enligne')return dit('choix');if(a&&!pleine(r)){prepare(S);S.com=c;S.ep=r.commerce.epoque;S.cu=r.quand;e.garde()}else{if(a)e.copie();refait(c,r,pleine(r))}}
 else if(S.ep!=r.commerce.epoque){e.copie();r=await tirer(c,null);await libre();refait(c,r)} // les données ont été remplacées sur un autre appareil
 else if(e.calme(1))prend(r);
 await nouvelles(c);await nouveauMetier(c);await mesFiches(c,r);await libre();if(await pousser(c)){r=await tirer(c,e.S().cu);if(e.calme(1)&&e.S().com==c)prend(r)}
 reste=0;await images(c);quand=Date.now();encore=false;dit('ok')};
/* une seule synchronisation à la fois, même avec deux onglets */
const va=choix=>{if(!e||!Compte.actif||!Compte.mail())return Promise.resolve();if(tourne&&!choix){encore=true;return tourne}clearTimeout(minuteur);
 const f=()=>tour(choix).catch(x=>{if(!x.k)console.error(x);dit(x.k=='reseau'?'hors':x.k=='dehors'?'dehors':x.k=='PGRST202'?'base':'souci')});
 const p=(tourne||Promise.resolve()).then(()=>navigator.locks?navigator.locks.request('nivo-ligne',f):f()).finally(()=>{if(tourne==p)tourne=null;minuteur=setTimeout(va,encore?1500:document.hidden?3e5:45e3);encore=false});return tourne=p};
let vite=0;const bientot=()=>{if(!e)return;clearTimeout(vite);vite=setTimeout(()=>{if(etat!='ok'||attente())va()},2500)};
const attente=()=>{const S=e.S();return S.com?aPartir(S,e.now()).n+[...S.dep,...S.ach].filter(x=>x.ph&&!S.pho[x.id]).length:0};
const refuses=()=>{const S=e.S();return Object.keys(S.ko||{}).length+S.hist.filter(h=>h.ko).length};
const photo=async id=>{const S=e.S();if(!S.com||!S.pho[id])return null;const b=await Compte.fichier('GET','object/authenticated/photos/'+S.com+'/'+S.ids[id]+'.jpg');await Photos.garder(id,b);return b};
const lance=x=>{e=x;addEventListener('online',()=>va());document.addEventListener('visibilitychange',()=>{if(document.hidden)e.relache();va()});va()};
return{LIEN,NEUFS,metierAttend,metierEnAttente:()=>!!e&&!!e.S().com&&metierAttend(e.S()),complete,fiches,fichesEnAttente:()=>!!e&&ficheAttend(e.S()),enAttente:()=>!!e&&enAttente(e.S()),lignes,aPartir,recu,applique,prepare,detache,range,vraies,empreinte,derive,TABLES,CLE,lance,va,bientot,attente,refuses,photo,etat:()=>etat,quand:()=>quand,lie:()=>!!e?.S().com}})();
if(typeof module!='undefined')module.exports=Ligne;
