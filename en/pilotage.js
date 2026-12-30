// IRBAH en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* Pilotage du stock : uniquement des calculs, aucun affichage. Tout part de ce que le commerçant a noté.
   Une donnée manquante donne null, jamais une valeur inventée. Les rythmes de vente viennent d'Argent.besoin :
   28 jours au plus, 7 jours d'historique et 3 jours de ventes au moins, sinon on ne prévoit rien. */
const Pilotage=(()=>{
const A=typeof Argent!='undefined'?Argent:require('./argent.js'),{net,plus,ecart,som}=A;
const mort=(l,j)=>l.t=='DLC'&&l.e<j,vrais=S=>S.lots.filter(l=>!l.ex);

/* ce qui arrive à sa date, jour par jour ; les produits dont la date est passée sont comptés à part */
const semaine=(S,j,n=7)=>{const J=Array.from({length:n},(_,i)=>({d:plus(j,i),q:0,v:0,sans:0,L:[]}));for(const l of S.lots){if(l.ok)continue;const x=J[ecart(j,l.e)];if(!x)continue;x.q+=l.q;x.L.push(l.id);if(l.p==null)x.sans++;else x.v+=l.q*l.p}for(const x of J)x.v=som([x],y=>y.v);return J};

/* fiche de chaque produit du stock : lots, valeur, rythme, combien de temps ça tient, et ce qui ne partira pas à temps */
const produits=(S,j)=>A.fois('produits'+j,()=>fiches(S,j)),fiches=(S,j)=>{const G={},V={},D={},E={},deb=plus(j,-27),R=A.rythmes(S,j);
 for(const l of S.lots)(G[net(l.n)]??={k:net(l.n),n:l.n,q:0,v:0,sans:0,lots:[]}).lots.push(l);
 for(const h of S.hist){if(h.ex||!h.n)continue;const k=net(h.n);if(h.k=='ok'){if(h.d>=deb&&h.d<=j)V[k]=(V[k]||0)+h.q;if(!(D[k]>h.d))D[k]=h.d}if(h.k=='add'&&!(E[k]<h.d))E[k]=h.d}
 for(const k in G){const g=G[k];g.lots.sort((a,b)=>a.e.localeCompare(b.e));for(const l of g.lots){g.q+=l.q;if(l.p==null)g.sans++;else g.v+=l.q*l.p}g.v=som([g],x=>x.v);
  g.sortis=V[k]||0;g.dernier=D[k]||null;g.entree=E[k]||null;g.b=A.besoin(S,g.n,j,R);g.tient=g.b?g.b.tient:null;
  // dort en rayon : entré depuis 30 jours ou plus, et rien de sorti depuis 30 jours
  g.dort=!g.lots.some(l=>l.ex)&&!!g.entree&&ecart(g.entree,j)>=30&&(!g.dernier||ecart(g.dernier,j)>=30);
  // les plus anciens partent d'abord : au rythme noté, combien resteront à leur date ?
  g.trop=0;g.tropLot=null;if(g.b){const par=g.b.semaine/7;let avant=0;for(const l of g.lots){if(mort(l,j)||l.e<j)continue;const part=Math.max(0,Math.min(l.q,Math.floor(par*(ecart(j,l.e)+1)-avant+1e-9))),r=l.q-part;if(r>0&&ecart(j,l.e)<=21){g.trop+=r;g.tropLot??=l}avant+=part}}}
 return G};

/* les produits qui font 80 % des sorties en valeur. Rien si l'on a trop peu de recul. */
const vedettes=(S,j)=>{const deb=plus(j,-27),X={},J=new Set();for(const h of S.hist)if(h.k=='ok'&&h.n&&!h.ex&&h.d>=deb&&h.d<=j){const k=net(h.n),pv=S.pv[k];J.add(h.d);const v=pv!=null?pv*h.q:h.v;if(v!=null)X[k]=(X[k]||0)+v}
 const L=Object.entries(X).sort((a,b)=>b[1]-a[1]),t=L.reduce((s,x)=>s+x[1],0),R=new Set();if(J.size<5||L.length<5||!t)return R;let c=0;for(const[k,v]of L){if(c>=t*.8)break;R.add(k);c+=v}return R};

/* recettes jour par jour ; un jour pas noté reste vide (null), ce n'est pas zéro */
const recettes=(S,j,n=30)=>Array.from({length:n},(_,i)=>{const d=plus(j,i-n+1);return{d,m:S.rec[d]??null}});

/* ce qu'il faudrait commander : la liste à racheter, puis ce qui est fini, bas ou bientôt vide. Rien de déjà commandé. */
const aCommander=(S,j,bas=[])=>{const P=produits(S,j),R=A.rythmes(S,j),X={},att=new Set(S.cde.filter(c=>!c.rec).flatMap(c=>c.L.map(l=>net(l.n)))),met=(n,p)=>{const k=net(n);if(!k||att.has(k)||X[k])return;const b=A.besoin(S,n,j,R);X[k]={k,n,p,f:S.cat[k]?.f||null,q:Math.max(1,b?.prendre||1),sur:!!b?.prendre,reste:P[k]?.q||0,tient:b?b.tient:null}};
 for(const n of S.buy)met(n,'liste');for(const x of bas)met(x.n,x.q?'bas':'fini');for(const g of Object.values(P))if(g.b&&g.tient<=3&&g.b.prendre>0&&!g.lots.some(l=>l.ex))met(g.n,'vide');return Object.values(X)};

/* conseils du jour, du plus urgent au moins urgent. Chacun dit sur quoi il s'appuie. */
const conseils=(S,j)=>{const P=Object.values(produits(S,j)),C=[];
 for(const g of P.filter(g=>g.trop>0).sort((a,b)=>a.tropLot.e.localeCompare(b.tropLot.e)))C.push({t:'trop',g});
 for(const g of P.filter(g=>g.b&&!(g.trop>0)&&g.tient<=3&&g.q>0&&!S.cde.some(c=>!c.rec&&c.L.some(l=>net(l.n)==g.k))).sort((a,b)=>a.tient-b.tient))C.push({t:'rupture',g});
 const D=P.filter(g=>g.dort);if(D.length)C.push({t:'dort',L:D,v:som(D,g=>g.v)});return C};
return{unefois:A.unefois,semaine,produits,vedettes,recettes,aCommander,conseils,mort}})();
if(typeof module!='undefined')module.exports=Pilotage;
