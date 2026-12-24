// synchronisation : trois appareils qui travaillent au hasard, avec coupures et réponses perdues, contre une base imitée. À la fin tout le monde doit avoir la même chose, et chaque vente doit compter une fois.
const L=require('../ligne.js'),A=require('../argent.js'),{randomUUID}=require('crypto');globalThis.crypto??=require('crypto').webcrypto;
let g=+process.argv[2]||1;const rnd=()=>(g=Math.imul(g^g>>>15,g|1),g^=g+Math.imul(g^g>>>7,g|61),((g^g>>>14)>>>0)/4294967296),de=n=>Math.floor(rnd()*n),un=a=>a[de(a.length)];
const C='11111111-1111-4111-8111-111111111111',J='2026-12-24',net=A.net,NOMS=['Lait','Yaourt','Pain','Eau','Chips','Beurre'];
const vide=()=>({nid:1000,done:1,a:{nom:'',shop:'Test',type:'epi',need:'tout'},lots:[],hist:[],out:[],buy:[],min:{},cat:{},codes:{},rec:{},dep:[],rep:[],fou:[],ach:[],cde:[],inv:[],ray:{},pv:{},tva:null});
const base=()=>{const T=Object.fromEntries(L.TABLES.map(k=>[k,new Map()])),M=[];let h=0,com={nom:'Test',type:'epi',besoin:'tout',m:0};const cle=(k,l)=>l[L.CLE[k]]??'1';
 return{T,M,haut(k,R){for(const l of R){const v=T[k].get(cle(k,l));T[k].set(cle(k,l),{...v,...structuredClone(l),efface:false,quantite:k=='lots'?v?.quantite||0:l.quantite,m:++h})}},bas(k,R){for(const c of R){const v=T[k].get(c);if(v){Object.assign(v,k=='prix_achat'?{prix:null}:k=='prix_produit'?{achat:null,vente:null}:k=='tva'?{vente:0,achat:0}:{efface:true},{m:++h})}}},
 noter(R){for(const x of R){if(M.some(y=>y.id==x.id))continue;if(x.lot){const l=T.lots.get(x.lot);if(l){l.quantite+=x.effet;l.m=++h}else Object.assign(x,{lot:null,effet:0})}M.push({...x,m:++h})}},a(a){com={...a,m:++h}},
 lire(cu){cu-=5;const r={quand:h,commerce:{...com,epoque:1},mouvements:M.filter(x=>x.m>cu).map(x=>({...x}))};for(const k of L.TABLES)r[k]=[...T[k].values()].filter(x=>x.m>cu).map(x=>structuredClone(k=='produits'?{...x,achat:T.prix_produit.get(x.cle)?.achat??null,vente:T.prix_produit.get(x.cle)?.vente??null}:k=='lots'?{...x,prix:T.prix_achat.get(x.id)?.prix??null}:x));return r}}};
const uidDe=S=>()=>++S.nid,note=(S,k,n,q,v,o)=>S.hist.push({d:J,k,n,q,v,...o});
let vrai; // ce que les gens ont vraiment fait
const gestes={
 ajout(S){const n=un(NOMS),q=1+de(9),e='2027-01-0'+(1+de(4)),p=un([null,1,1.5]);let l=S.lots.find(x=>x.n==n&&x.e==e&&x.p===p&&!x.r);if(!l)S.lots.push(l={id:++S.nid,n,t:'DLC',e,q:0,p});l.q+=q;S.cat[net(n)]={n,t:'DLC',p};S.out=S.out.filter(x=>x!=n);S.buy=S.buy.filter(x=>x!=n);note(S,'add',n,q,p==null?null:p*q,{l:l.id,w:q});vrai.add+=q;vrai.stock+=q},
 vente(S){const l=un(S.lots);if(!l)return;const q=1+de(l.q);l.q-=q;if(l.q<1){S.lots=S.lots.filter(x=>x!=l);if(!S.lots.some(x=>x.n==l.n)&&!S.out.includes(l.n))S.out.push(l.n)}const k=un(['ok','jet']);note(S,k,l.n,q,l.p==null?null:l.p*q,{l:l.id,w:-q});vrai[k]+=q;vrai.stock-=q},
 corrige(S){const l=un(S.lots);if(!l)return;const q=1+de(12),w=q-l.q;l.q=q;if(de(2)){l.e='2027-02-0'+(1+de(5))}if(de(3)==0)l.p=un([null,2,2.5]);if(de(4)==0)l.r=1;note(S,'cor',l.n,q,null,{l:l.id,w});vrai.stock+=w},
 recette(S){const d='2026-12-1'+de(9);if(de(5)==0)delete S.rec[d];else S.rec[d]=de(9000)/10},
 depense(S){if(S.dep.length&&de(3)==0)return S.dep.splice(de(S.dep.length),1);if(S.dep.length&&de(3)==0){un(S.dep).m=1+de(99);return}S.dep.push({id:++S.nid,d:J,m:1+de(500),c:'loyer',n:'',...(S.rep.length&&de(2)?{r:un(S.rep).id}:{})})},
 charge(S){if(S.rep.length>2)return S.rep.splice(0,1);S.rep.push({id:++S.nid,m:9,c:'loyer',n:'',j:3,der:'2026-12'})},
 fourn(S){if(S.fou.length&&de(3)==0){const f=un(S.fou);S.fou=S.fou.filter(x=>x!=f);for(const a of S.ach)if(a.f==f.id)a.f=null;for(const h of S.hist)if(h.f==f.id)delete h.f;for(const k in S.cat)if(S.cat[k].f==f.id)delete S.cat[k].f;return}S.fou.push({id:++S.nid,n:'F'+de(99),tel:'',j:''})},
 achat(S){S.ach.push({id:++S.nid,d:J,m:de(300)+1,f:S.fou.length?un(S.fou).id:null,paye:de(2)?J:null,ech:null,num:''})},payer(S){const a=un(S.ach);if(a)a.paye=J},
 liste(S){const n=un(NOMS),i=S.buy.indexOf(n);if(i<0)S.buy.push(n);else S.buy.splice(i,1)},reglage(S){const k=net(un(NOMS));un([()=>S.min[k]=de(5),()=>delete S.min[k],()=>S.pv[k]=1+de(9),()=>delete S.pv[k],()=>S.ray[k]='Frais',()=>S.codes['3017620'+(422003+de(3))]=un(NOMS),()=>S.tva=de(2)?{v:5.5,a:5.5}:null,()=>S.a.shop='Nom'+de(5),()=>S.inv=[...S.inv.filter(x=>x.d!=J),{d:J,v:de(99),q:de(9),ec:-1.5,sans:0}]])()},
 commande(S){if(S.cde.length&&de(2)){un(S.cde).rec=J;return}S.cde.push({id:++S.nid,d:J,f:null,L:[{n:'Lait',q:de(9)+1}],rec:null})}};
/* un va-et-vient, avec une panne possible à chaque pas ; l'appareil relit alors ce qu'il avait enregistré */
const sync=(D,B,panne)=>{const P=()=>panne&&rnd()<panne,S=D.S;L.prepare(S);S.com=C;if(P())return;let r=B.lire(S.cu??-1);if(P())return;if(de(4)){L.applique(S,r,uidDe(S));L.range(S)}
 const R=L.aPartir(S,J);D.S=JSON.parse(JSON.stringify(S));const Z=D.S;if(R.a){if(P())return;B.a(R.a)}for(const k of L.TABLES){if(R.haut[k]){if(P())return;B.haut(k,R.haut[k])}if(R.bas[k]){if(P())return;B.bas(k,R.bas[k])}}if(R.mv.length){if(P())return;B.noter(R.mv)}if(P())return;
 L.recu(Z,R);L.range(Z);r=B.lire(Z.cu??-1);if(P())return;L.applique(Z,r,uidDe(Z));L.range(Z)};
const photo=S=>{const M=L.lignes(S),o={};for(const k of L.TABLES)o[k]=[...M[k].entries()].sort((a,b)=>a[0]<b[0]?-1:1).map(x=>k=='charges'?{...x[1],dernier_mois:0}:x[1]);const q={};for(const l of S.lots)q[S.ids[l.id]]=l.q;o.q=Object.entries(q).sort();const H={};for(const h of S.hist)if(h.k!='cor'){const x=H[h.k+h.n]??=[0,0];x[0]+=h.q;x[1]+=Math.round((h.v||0)*100)}o.h=Object.entries(H).sort();o.a=[S.a.shop,S.a.type];return o};
let bad=0,n=0;const tours=+process.argv[3]||3000,t0=Date.now();
for(let i=0;i<tours&&bad<3;i++){const graine=g;vrai={add:0,ok:0,jet:0,stock:0};const B=base(),D=[{S:vide()},{S:vide()},{S:vide()}],G=Object.values(gestes),trace=[];
 for(let k=0;k<(+process.env.PETIT||30+de(40));k++){const d=de(3);if(rnd()<.3){sync(D[d],B,.12);trace.push('sync'+d)}else{const f=process.env.PETIT?un([gestes.ajout,gestes.vente,gestes.corrige]):rnd()<.5?un([gestes.ajout,gestes.vente]):un(G);f(D[d].S);trace.push(f.name+d)}}
 for(let k=0;k<3;k++)for(const d of D)sync(d,B,0);const P=D.map(d=>JSON.stringify(photo(d.S)));n++;
 const st=[...B.T.lots.values()].reduce((s,l)=>s+l.quantite,0),so=k=>B.M.filter(m=>m.genre==k&&m.raison!='ajuste').reduce((s,m)=>s+m.quantite,0),pb=[];
 if(P[0]!=P[1]||P[1]!=P[2]){const a=JSON.parse(P[0]),b=JSON.parse(P[P[0]!=P[1]?1:2]);pb.push('appareils différents : '+Object.keys(a).filter(k=>JSON.stringify(a[k])!=JSON.stringify(b[k])).map(k=>k+' '+JSON.stringify(a[k]).slice(0,300)+' / '+JSON.stringify(b[k]).slice(0,300)).join('\n'))}
 for(const k of['add','ok','jet'])if(so(k)!=vrai[k])pb.push(k+' : '+so(k)+' au lieu de '+vrai[k]);if(st!=vrai.stock)pb.push('stock : '+st+' au lieu de '+vrai.stock);
 for(const d of D){if(L.aPartir(d.S,J).n)pb.push('il reste des choses à envoyer '+JSON.stringify(L.aPartir(d.S,J)).slice(0,300));for(const l of d.S.lots)if(B.T.lots.get(d.S.ids[l.id])?.quantite!=l.q)pb.push('quantité affichée différente de la base')}
 if(pb.length&&process.env.TRACE){console.log(trace.join(' '));for(const m of B.M)console.log(m.m,m.genre,m.nom,(m.lot||'').slice(0,4),m.quantite,m.effet,m.raison||'')}
 if(pb.length){bad++;console.log('RATÉ essai',i,'graine',graine,[...new Set(pb)].join('\n').slice(0,1500))}}
console.log(`${n} vérifications, ${bad} problème(s) en ${Math.round((Date.now()-t0)/1000)} s`);process.exit(bad?1:0);
