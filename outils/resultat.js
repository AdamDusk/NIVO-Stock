// ce qu’Irbah a évité de perdre : règle prudente, chaque euro vérifiable
const R=require('../resultat.js'),A=require('../argent.js');let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('RATÉ '+m)}};
const J='2026-12-28',j=k=>A.plus(J,k); // un lundi
const S=(h=[],o={})=>({lots:[],hist:h,...o}),l=(t,k,o={})=>({id:1,n:'Lait',t,e:j(k),q:5,p:1,...o});
for(const[m,lot,h,w]of[
 ['3 jours avant',l('DLC',3),[],true],['4 jours avant : vente normale',l('DLC',4),[],false],['dernier jour',l('DLC',0),[],true],['DLC dépassée : jamais',l('DLC',-1),[],false],
 ['date conseillée passée',l('DDM',-5),[],true],['dans 8 mois',l('DDM',240),[],false],['remisé, même loin',l('DDM',20,{r:1}),[],true],['remisé mais DLC dépassée',l('DLC',-1,{r:1}),[],false],
 ['arrivé il y a 10 jours',l('DLC',2),[{k:'add',n:'Lait',d:j(-10),q:5,l:1}],true],['arrivé ce matin avec 2 jours',l('DLC',2),[{k:'add',n:'Lait',d:J,q:5,l:1}],false],
 ['arrivé pile à 3 jours de la date',l('DLC',0),[{k:'add',n:'Lait',d:j(-3),q:5,l:1}],false],['arrivé à 4 jours de la date',l('DLC',0),[{k:'add',n:'Lait',d:j(-4),q:5,l:1}],true],
 ['un autre paquet arrivé ce matin',l('DLC',2),[{k:'add',n:'Lait',d:J,q:9,l:2}],true],['autre appareil, arrivée récente du même produit : dans le doute, non',l('DLC',2),[{k:'add',n:'LAIT',d:J,q:9}],false],['autre appareil, arrivée ancienne',l('DLC',2),[{k:'add',n:'Lait',d:j(-9),q:9}],true]])ok(R.aTemps(S(h),lot,J)===w,m);
const H=[{d:j(-7),k:'ok',n:'Lait',q:3,v:3,r:'date'},{d:j(-6),k:'ok',n:'Lait',q:10,v:10},{d:j(-1),k:'ok',n:'Yaourt',q:4,v:6.4,r:'date'},{d:j(-1),k:'ok',n:'Pain',q:2,v:null,r:'date'},{d:j(-2),k:'jet',n:'Salade',q:3,v:2.7,r:'date'},{d:j(-3),k:'jet',n:'Verre',q:1,v:5,r:'abime'},{d:J,k:'ok',n:'Lait',q:1,v:1,r:'date'},{d:j(-8),k:'jet',n:'Salade',q:9,v:8.1,r:'date'},{d:j(-4),k:'ok',n:'Exemple',q:50,v:99,r:'date',ex:1},{d:j(-4),k:'add',n:'Lait',q:50,v:50}];
const w=R.semaine(S(H),J);ok(w.a=='2026-12-21'&&w.b=='2026-12-27','du lundi au dimanche');ok(w.sauve.v==9.4&&w.sauve.q==9&&w.sauve.sans==2,'sauvé : seulement ce qui est marqué, sans les exemples');ok(w.sorti==19,'tout ce qui est sorti');ok(w.jete.v==7.7&&w.jete.q==4&&w.avant.jete.v==8.1,'jeté, et la semaine d’avant');ok(w.sauve.L[0].n=='Yaourt'&&w.sauve.L.length==3,'le détail, du plus cher au moins cher');
ok(Math.abs(w.sauve.L.reduce((a,x)=>a+x.v,0)-w.sauve.v)<.001,'le détail fait bien le total');ok(R.semaine(S(H),J,0).sauve.v==1,'la semaine en cours');ok(R.semaine(S([]),J).vide&&R.semaine(S([]),J).avant===null,'rien de noté : vide');
ok(R.lundi('2026-12-27')=='2026-12-21'&&R.lundi(J)==J&&R.lundi('2026-03-30',-1)=='2026-03-23','lundis, dimanche compris, et au changement d’heure');
console.log(n+' calculs, '+bad+' problème(s)');process.exit(bad?1:0);
