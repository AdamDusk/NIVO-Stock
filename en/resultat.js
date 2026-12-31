// Irbah en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* Ce qu’Irbah t'a vraiment évité de perdre. Un seul calcul, montré partout : bilan, semaine, Léo, message envoyé.
   « Sauvé à temps » = noté vendu (ou utilisé) alors que le paquet était dans ses 3 derniers jours, sa date conseillée passée, ou remisé à −30 %.
   Prudent exprès : un produit arrivé avec 3 jours ou moins n'est pas compté (une salade du matin est toujours « près de la date »), ni un produit sans prix dans les euros.
   La marque est écrite sur la ligne d'historique au moment de la vente (raison « date ») : chaque euro se retrouve, ligne par ligne, dans les mouvements. */
const Resultat=(()=>{
const A=typeof Argent!='undefined'?Argent:require('./argent.js'),{plus,ecart,net}=A,PRES=3;
/* le paquet est-il arrivé déjà près de sa date ? Dans le doute (historique venu d'un autre appareil), on ne compte pas */
const frais=(S,l)=>{const lim=plus(l.e,-PRES),k=net(l.n);return S.hist.some(h=>h.k=='add'&&h.d>=lim&&(h.l?h.l==l.id:net(h.n)==k))};
const aTemps=(S,l,auj)=>{const j=ecart(auj,l.e);if(l.t=='DLC'&&j<0)return false;return!!l.r||j<=PRES&&!frais(S,l)};
const c2=v=>Math.round(v*100)/100;
const compte=(S,a,b)=>{const un=()=>({q:0,v:0,sans:0,L:{}}),r={sauve:un(),jete:un(),sorti:0};for(const h of S.hist){if(h.ex||h.d<a||h.d>b||h.k!='ok'&&h.k!='jet')continue;if(h.k=='ok'){r.sorti+=h.q;if(!h.r)continue}
  const x=h.k=='jet'?r.jete:r.sauve;x.q+=h.q;if(h.v==null)x.sans+=h.q;else x.v+=h.v;const y=x.L[net(h.n)]??={n:h.n,q:0,v:0};y.q+=h.q;y.v+=h.v||0}
 for(const x of[r.sauve,r.jete]){x.v=c2(x.v);x.L=Object.values(x.L).map(y=>({...y,v:c2(y.v)})).sort((p,q)=>q.v-p.v||q.q-p.q)}return r};
/* semaines du lundi au dimanche ; k = 0 : celle en cours, -1 : la dernière terminée */
const lundi=(auj,k=0)=>plus(auj,-((new Date(auj+'T12:00').getDay()+6)%7)+7*k);
const semaine=(S,auj,k=-1)=>{const a=lundi(auj,k),b=plus(a,6),r=compte(S,a,b),p=compte(S,plus(a,-7),plus(a,-1));return{a,b,...r,vide:!r.sorti&&!r.jete.q,avant:p.sorti||p.jete.q?p:null}};
return{PRES,aTemps,compte,lundi,semaine}})();
if(typeof module!='undefined')module.exports=Resultat;
