/* Les réponses précises de Léo : un fournisseur, une catégorie, un repère, un jour ou un mois passé, un numéro de téléphone.
   Reponses.carnet(question, contexte) : contacts, jours de livraison, commandes. Pas d'argent : l'employé y a droit aussi.
   Reponses.argent(question, contexte) : les chiffres. Tout vient de ce qui est noté ; s'il manque quelque chose, Léo le dit. Rien n'est écrit ici. */
const Reponses=(()=>{
const eur=n=>n.toLocaleString('fr-FR',{style:'currency',currency:'EUR'}),pl=(n,w)=>n.toLocaleString('fr-FR')+' '+w+(n>1?'s':''),p2=n=>String(n).padStart(2,'0');
const net=q=>String(q).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').replace(/[’`]/g,"'").replace(/[\u00a0\u202f]/g,' ').replace(/[?!.;:]+/g,' ').replace(/\s+/g,' ').trim();
const at=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)},iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()),plus=(s,n)=>{const d=at(s);d.setDate(d.getDate()+n);return iso(d)};
const R=(texte,boutons=[],etat='results')=>({etat,texte,boutons}),maj=s=>s[0].toUpperCase()+s.slice(1);
const V={rec:{t:'Noter la recette',va:'recette'},dep:{t:'Ajouter une dépense',va:'depense'},ach:{t:'Noter un achat',va:'achat'},voir:{t:'Voir mes comptes',va:'argent'},fact:{t:'Voir mes achats',va:'factures'}};

/* de quel fournisseur parle-t-on ? Son nom entier, sinon un mot qui n'est qu'à lui. Un mot commun (« boucherie », « boissons ») ne suffit pas */
const COMMUN=/^(?:boissons?|viandes?|epicerie|emballages?|boucherie|boulangerie|primeurs?|grossiste|marche|fournisseurs?|frais|fruits?|legumes?|distribution|france|maison|sarl|mois|jours?|achats?|produits?|service|cash|super|chez|pour|avec|dans|plus)$/;
const qui=(s,L)=>{const mot=(m,x=s)=>new RegExp('(?:^|[^a-z0-9])'+m.replace(/[^a-z0-9 ]/g,'\\$&')+'(?:$|[^a-z0-9])').test(x),T=(L||[]).map(f=>({f,n:net(f.nom)})).filter(x=>x.n),E=T.filter(x=>mot(x.n)).sort((a,b)=>b.n.length-a.n.length);if(E.length)return[E[0].f];
 return T.filter(x=>x.n.split(/[^a-z0-9]+/).some(m=>m.length>3&&!COMMUN.test(m)&&mot(m))).map(x=>x.f)};
const lequel=L=>R(`Tu parles duquel : ${L.slice(0,3).map(f=>f.nom).join(' ou ')} ?`,L.slice(0,3).map(f=>({t:f.nom,fou:f.id})),'thinking');

const JS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const carnet=(q,c)=>{const s=net(q),L=qui(s,c.carnet),f=L[0];
 if(/\b(?:envoi\w*|envoy\w*|prepar\w*|fai[st]|faire|pass\w*|lance\w*)\b.{0,12}\bcommandes?\b|^(?:je veux |je voudrais |peux-tu |tu peux )?command(?:e[rz]?) (?:a|chez) /.test(s)&&!/\b(?:comment|combien)\b/.test(s)&&!(/ (?:a|chez) /.test(s)&&/^\S*command\S* \d/.test(s))){const n=(c.bas||[]).length+(c.racheter||[]).length;
  return n?R(`Je mets dedans ce qui est fini, presque fini ou noté à racheter. Tu vérifies les quantités, puis tu envoies${f?' à '+f.nom:''}.`,[{t:'Préparer la commande',va:'commandes'}],'speaking'):R('Rien ne manque pour l’instant, d’après ce que tu as noté. Ajoute un produit à ta liste pour le commander.',[{t:'Ajouter à ma liste',va:'rachat'},{t:'Mes commandes',va:'commandes'}],'happy')}
 /* « qui me livre le pain », « chez qui je prends le lait » : le fournisseur choisi sur la fiche du produit */
 const de=s.match(/\b(?:qui (?:me |nous )?(?:livre|vend|fournit|amene)|(?:chez qui|quel fournisseur)\b.*?\b(?:achet\w*|prend\w*|command\w*|pour|livre|vend))\s+(?:l[ea]s? |l'|du |des |de la |de l'|mes |mon |ma )(.+)$/);
 if(de){const w=de[1].split(/[^a-z0-9]+/).filter(x=>x.length>2).map(x=>x.replace(/[sx]$/,'')),P=(c.origine||[]).filter(p=>{const m=net(p.nom).split(/[^a-z0-9]+/).map(x=>x.replace(/[sx]$/,''));return w.length&&w.every(x=>m.includes(x))}),F=[...new Set(P.map(p=>p.f))].map(id=>(c.carnet||[]).find(x=>x.id==id)).filter(Boolean);
  return F.length?R(`${P[0].nom} : ${F.map(x=>x.nom+(x.jour?` (${x.jour})`:'')).join(', ')}.`,c.employe?[]:[{t:'Sa fiche',fou:F[0].id}],'speaking'):R('Aucun fournisseur n’est noté pour ce produit. Tu le choisis en ajoutant le produit, ou dans Commandes.',[{t:'Mes commandes',va:'commandes'}],'thinking')}
 /* « qui livre demain » : d'après le jour écrit sur chaque fiche */
 if(!f&&/\bqui\b.{0,12}\b(?:livre\w*|pass\w*|vien\w*)\b|\blivraisons? (?:de |d'|du )?(?:demain|aujourd'hui|\w+di)\b|\bqui me livre\b/.test(s)){const C=(c.carnet||[]).filter(x=>x.jour),d=new Date(),j=/\bdemain\b/.test(s)?(d.getDay()+1)%7:/\baujourd'hui\b/.test(s)?d.getDay():JS.findIndex(x=>s.includes(x)),B=[{t:'Mes commandes',va:'commandes'}];if(!C.length)return R('Tu n’as noté aucun jour de livraison. Mets-le sur la fiche de chaque fournisseur.',c.employe?[]:[{t:'Mes fournisseurs',va:'fourn'}],'thinking');
  const O=j<0?C:C.filter(x=>net(x.jour).includes(JS[j])||/tous les jours|chaque jour/.test(net(x.jour)));return R(j<0?C.slice(0,5).map(x=>`${x.nom} : ${x.jour}`).join(', ')+'.':O.length?`${maj(JS[j])} : ${O.map(x=>x.nom).join(', ')}.`:`Personne de noté pour ${JS[j]}.`,B,'speaking')}
 if(!f)return null;
 if(/\b(?:numero|telephone|tel|appel\w*|mail|e-mail|email|contact\w*|coordonnees|joindre|ecri\w*)\b/.test(s)&&!/\bfacture/.test(s)){if(L.length>1)return lequel(L);const t=String(f.tel||'').replace(/[^\d+]/g,'').length>5;
  return t||f.mail?R(`${f.nom} : ${[t&&f.tel,f.mail].filter(Boolean).join(', ')}.`,[...(t?[{t:'Appeler',url:'tel:'+f.tel.replace(/[^\d+]/g,'')}]:[]),...(f.mail?[{t:'Écrire un mail',url:'mailto:'+encodeURI(f.mail)}]:[])],'speaking'):R(`Je n’ai ni téléphone ni mail pour ${f.nom}.`,c.employe?[]:[{t:'Compléter sa fiche',fou:f.id}],'thinking')}
 if(/\b(?:quand|quels? jours?)\b.*\b(?:livr\w*|pass\w*|vien\w*|arriv\w*)\b|\bjours? de livraison\b/.test(s)){if(L.length>1)return lequel(L);return f.jour?R(`${f.nom}, c’est : ${f.jour}.`,[{t:'Mes commandes',va:'commandes'}],'speaking'):R(`Tu n’as pas noté quand ${f.nom} livre.`,c.employe?[]:[{t:'Compléter sa fiche',fou:f.id}],'thinking')}
 return null};

/* « hier », « samedi », « le 12 », « en novembre », « la semaine dernière » : toujours dans le passé */
const MS=['janvier','fevrier','mars','avril','mai','juin','juillet','aout','septembre','octobre','novembre','decembre'];
const quand=(s,auj)=>{let m;if(/\bavant[- ]hier\b/.test(s))return{d:plus(auj,-2)};if(/\baujourd'hui\b/.test(s))return{d:auj};if(/\bhier\b/.test(s))return{d:plus(auj,-1)};
 if(m=s.match(RegExp('\\b(?:le|du) (\\d{1,2}|premier|1er)(?: ('+MS.join('|')+'))?\\b(?! ?(?:€|euros?|%))'))){const j=parseInt(m[1])||1;let[y,k]=auj.split('-').map(Number);if(m[2]){k=MS.indexOf(m[2])+1;if(`${y}-${p2(k)}-${p2(j)}`>auj)y--}else if(`${y}-${p2(k)}-${p2(j)}`>auj&&!--k){k=12;y--}const d=`${y}-${p2(k)}-${p2(j)}`;return iso(at(d))==d?{d}:null}
 if(/\bsemaine (?:derniere|passee|d'avant|precedente)\b/.test(s))return{s:-1};if(/\bcette semaine\b/.test(s))return{s:0};if(/\bce mois\b/.test(s))return{m:0};if(/\bcette annee\b/.test(s))return{a:0};if(/\ban(?:nee)? (?:derniere?|passee?|d'avant|precedente?)\b/.test(s))return{a:-1};
 if(/\bmois (?:dernier|passe|d'avant|precedent)\b/.test(s))return{m:-1};
 if(m=s.match(RegExp('\\b(?:en|de|du mois de|d\'|mois de) ?('+MS.join('|')+')\\b'))){const k=MS.indexOf(m[1])+1,y=+auj.slice(0,4)-(k>+auj.slice(5,7)?1:0);return{m:y+'-'+p2(k)}}
 if(m=s.match(RegExp('\\b('+JS.join('|')+')\\b(?!s)'))){const n=(at(auj).getDay()-JS.indexOf(m[1])+7)%7||7;return{d:plus(auj,-n)}}return null};
const jl=d=>at(d).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}).replace(' 1 ',' 1er ');

const TYPES=[[/\b(?:loyers?)\b/,'loyer'],[/\b(?:electricite|edf|gaz|energie)\b/,'energie'],[/\b(?:salaires?|personnel|paies?)\b/,'salaire'],[/\b(?:telephone|internet|forfait)\b/,'tel'],[/\bassurances?\b/,'assur'],[/\b(?:impots?|taxes?)\b/,'impot'],[/\b(?:materiel|entretien|reparations?)\b/,'materiel'],[/\b(?:transports?|essence|carburant|parking)\b/,'transport']];
const CAT=[[/\bviandes?\b/,'viande'],[/\bboissons?\b/,'boisson'],[/\bepiceries?\b/,'epicerie'],[/\bemballages?\b/,'emballage'],[/\b(?:produits? frais|(?:en|de|du) frais)\b(?! fixe)/,'viande']];
// la case « produits frais » porte le nom du métier : « combien en fromages » chez un fromager
const FRAIS_DU_METIER={'Fruits et légumes':/\b(?:fruits?|legumes?)\b/,Fromages:/\bfromages?\b/};
const ecartP=(x,y)=>{const p=Math.round((x-y)/y*100);return p?`${Math.abs(p)}\u00a0% de ${p>0?'plus':'moins'}`:'pareil'};

const argent=(q,c)=>{const g=c.argent;if(!g?.auj)return null;const s=net(q),L=qui(s,g.chez),f=L[0],sorti=/\b(?:depens\w*|achet\w*|achats?|paye\w*|coute\w*|factures?|commande\w*)\b/.test(s),combien=/\b(?:combien|quel(?:le)?s?|total|montant|c'est quoi|dis|donne|mes|mon|ma)\b/.test(s);
 /* un fournisseur */
 if(f&&!/\bprix\b/.test(s)){const dois=/\b(?:dois|doit|a payer|impayes?|reste a|en retard)\b/.test(s);if((dois||sorti||/\bcombien\b.*\b(?:chez|a)\b/.test(s)||s.split(' ').length<=net(f.nom).split(' ').length+1)){if(L.length>1)return lequel(L);const B=[{t:'Voir ses factures',chez:f.id},{t:'Sa fiche',fou:f.id}];
  if(!f.n)return R(`Tu n’as noté aucune facture chez ${f.nom}.`,[V.ach,{t:'Sa fiche',fou:f.id}],'thinking');
  if(dois)return f.du?R(`Il te reste ${eur(f.du)} à payer à ${f.nom}, sur ${pl(f.nDu,'facture')}.${f.retard?' C’est en retard.':f.avant?` À payer avant le ${f.avant}.`:''}`,B,f.retard?'warning':'results'):R(`Tu ne dois rien à ${f.nom}, d’après ce que tu as noté.`,B,'happy');
  return R(`Chez ${f.nom} : ${f.nMois?`${eur(f.mois)} ce mois-ci (${pl(f.nMois,'facture')})`:'rien ce mois-ci'}, ${eur(f.total)} depuis le début.${f.du?` Il te reste ${eur(f.du)} à payer.`:''}`,B)}}
 if(/\bfournisseurs?\b/.test(s)&&/\b(?:plus (?:gros|grand|important)s?|principa\w*|le plus|classement|top)\b/.test(s)&&!/\b(?:cher|prix)\b/.test(s)||/\bchez qui\b.*\b(?:le plus|depens\w*)\b/.test(s)){const M=g.chez.filter(x=>x.mois),T=(M.length?M:g.chez.filter(x=>x.total)).sort((a,b)=>M.length?b.mois-a.mois:b.total-a.total).slice(0,3);
  return T.length?R(`${M.length?'Ce mois-ci':'Depuis le début'} : ${T.map((x,i)=>`${i+1}. ${x.nom}, ${eur(M.length?x.mois:x.total)}`).join(' ; ')}.`,[{t:'Voir mes fournisseurs',va:'fourn'}]):R('Je ne peux pas encore le dire : note tes achats avec leur fournisseur.',[V.ach],'thinking')}
 /* les catégories d'achats */
 const cat=CAT.find(x=>x[0].test(s))?.[1]||(FRAIS_DU_METIER[c.metier?.frais]?.test(s)?'viande':undefined),K=g.categories;
 if(cat&&sorti&&!/\b(?:reste|stock|prix)\b/.test(s)||/\b(?:repartition|par categories?|quelles? categories?)\b/.test(s)&&!/\bdepenses?\b/.test(s)){const B=[V.fact];if(!K)return R('Tes factures de ce mois-ci ne sont pas encore classées. Ouvre une facture, et choisis ce que c’est.',B,'thinking');
  if(cat){const x=K.L.find(y=>y.k==cat),nom=g.nomsCat[cat].toLowerCase();return R(x?`Ce mois-ci : ${eur(x.m)} en ${nom}, soit ${x.pct}\u00a0% de tes achats${K.n<K.sur?` classés (${K.n} factures sur ${K.sur})`:''}.`:`Aucune facture classée en ${nom} ce mois-ci.`,B)}
  return R(`Ce mois-ci : ${K.L.map(x=>`${x.n.toLowerCase()} ${x.pct}\u00a0%`).join(', ')}.${K.n<K.sur?` D’après ${K.n} factures classées sur ${K.sur}.`:''}`,B)}
 /* les repères du bilan */
 if(/\b(?:ticket|panier|commande) moyenn?e?\b|\bcombien\b.*\b(?:depense|laisse|paye)\b.*\b(?:un |par |chaque )?clients?\b|\bcombien de (?:tickets?|clients?|couverts?)\b/.test(s)){const k=g.ticket,nb=/\bcombien de (?:tickets?|clients?|couverts?)\b/.test(s);return k?R(nb?`${g.tickAuj?`Aujourd’hui : ${pl(g.tickAuj,'ticket')}. `:''}Ce mois-ci : ${pl(k.n,'ticket')} sur ${pl(k.jours,'jour')}, à ${eur(k.m)} en moyenne.`:`Ce mois-ci, un client dépense ${eur(k.m)} en moyenne : ${pl(k.n,'ticket')} sur ${pl(k.jours,'jour')}.`,[V.voir]):R(g.tickets?'Aucun nombre de tickets noté ce mois-ci. Ajoute-le avec ta recette du soir.':'Je peux le calculer si tu notes aussi le nombre de tickets de la journée. Il est écrit sur le ticket de fin de journée de ta caisse.',[g.tickets?V.rec:{t:'Suivre ce chiffre',g:'tick'}],'thinking')}
 if(/\bfood ?cost\b|\bcout (?:des )?(?:matieres?|marchandises?)\b|\bratio matieres?\b/.test(s)){const k=g.food,ff=c.metier?!!c.metier.cible:/fast/i.test(c.type);return k?R(`Pour 100 € encaissés, ${k.pct} € partent en marchandises.${ff?k.pct<35?' C’est bon : moins de 35.':k.pct<=40?' À surveiller : vise moins de 35.':' C’est trop haut : vise moins de 35.':''}${k.sur?'':' C’est une estimation, sans inventaire.'}`,[V.voir],ff&&k.pct>40?'warning':'results'):R('Il me faut tes recettes et tes achats du mois pour le calculer.',[V.rec,V.ach],'thinking')}
 if(/\bseuil\b|\bpoint mort\b|\bcombien\b.*\b(?:reste|faut|manque|dois)\b.*\b(?:encaisser|vendre|faire|gagner)\b(?!.*\b(?:prix|marge|stock)\b)/.test(s)){const k=g.seuil;return k?R(`Pour payer tes charges, il faut encaisser ${eur(k.m)} ce mois-ci. ${k.encore?`Il en manque ${eur(k.encore)}.`:'C’est fait, bravo.'} C’est une estimation.`,[V.voir],k.encore?'results':'success'):R('Il me faut au moins 7 jours de recettes, tes achats et tes dépenses pour le calculer.',[V.voir],'thinking')}
 if(/\btva\b/.test(s)&&/\b(?:combien|dois|doit|payer|reverser|estim\w*|montant|ma tva)\b/.test(s)&&!/\b(?:comment|taux|c'est quoi)\b/.test(s)){const k=g.tva;return k?R(k.m<0?`Ce mois-ci, tu as payé ${eur(-k.m)} de TVA de plus que ce que tu as encaissé. C’est une estimation.`:`Environ ${eur(k.m)} de TVA à reverser pour ce mois-ci. C’est une estimation : pour ta déclaration, vois avec ton comptable.`,[V.voir]):R('Donne-moi d’abord tes taux de TVA, je ferai l’estimation.',[{t:'Mettre mes taux',va:'tva'}],'thinking')}
 /* meilleurs jours : huit dernières semaines, sans les jours fermés */
 if(/\b(?:meilleurs?|plus (?:forts?|gros|calmes?|faibles?|creux)|pires?)\b.*\bjours?\b|\bquels? jours?\b.*\b(?:vends?|marche|encaisse|gagne|travaille|fort|mieux|monde|calme|creux)\b|\bjours? les? plus\b/.test(s)){const J={},d0=plus(g.auj,-56);for(const[d,m]of Object.entries(g.jours))if(d>=d0&&m>0)(J[at(d).getDay()]??=[]).push(m);const M=Object.entries(J).filter(x=>x[1].length>2).map(([k,x])=>[JS[k],x.reduce((a,b)=>a+b,0)/x.length]).sort((a,b)=>b[1]-a[1]);
  return M.length>3?R(`Ton jour le plus fort : le ${M[0][0]}, ${eur(M[0][1])} en moyenne. Le plus calme : le ${M.at(-1)[0]}, ${eur(M.at(-1)[1])}. D’après tes 8 dernières semaines.`,[V.voir]):R('Il me faut encore quelques semaines de recettes pour te le dire.',[V.rec],'thinking')}
 /* un type de dépense */
 const ty=TYPES.find(x=>x[0].test(s))?.[1];
 if(ty&&/\b(?:combien|total|depens\w*|coute\w*|paye\w*)\b/.test(s)&&!/\bcomment\b/.test(s)&&(ty!='energie'||!/\breste\b/.test(s))){const x=g.mois.parType.find(y=>y[0]==g.types[ty]),w=ty=='salaire'?g.salaires?.pct:null;return x?R(`${g.types[ty]} : ${eur(x[1])} ce mois-ci${w!=null?`, soit ${w}\u00a0% de tes recettes`:''}.`,[{t:'Voir mes dépenses',va:'depenses'}]):R(`Rien de noté en « ${g.types[ty]} » ce mois-ci.`,[V.dep],'thinking')}
 /* un jour de la semaine en général : « combien je fais le samedi » */
 const jr=s.match(RegExp('\\bles? ('+JS.join('|')+')s?\\b(?! (?:dernier|passe|\\d))'));if(jr&&/\b(?:fais|gagne|encaisse|recettes?|rentre)\b/.test(s)&&!/\d ?(?:€|euros?)/.test(s)){const k=JS.indexOf(jr[1]),d0=plus(g.auj,-56),M=Object.entries(g.jours).filter(([d,m])=>d>=d0&&m>0&&at(d).getDay()==k).map(x=>x[1]);return M.length>1?R(`Le ${jr[1]}, tu fais ${eur(M.reduce((a,b)=>a+b,0)/M.length)} en moyenne, d’après tes ${M.length} derniers.`,[V.voir]):R(`Je n’ai pas assez de ${jr[1]}s notés pour te le dire.`,[V.rec],'thinking')}
 /* un jour, une semaine, un mois ou une année */
 const t=quand(s,g.auj),rec=/\b(?:recettes?|encaiss\w*|gagne\w*|chiffre|ca|rentre\w*|fait|fais)\b/.test(s);
 if(t&&(combien||/\brecettes?\b/.test(s))&&(rec||sorti)&&!/\b(?:vendu\w*|jete\w*|perdu\w*)\b/.test(s)&&!/\d ?(?:€|euros?)/.test(s)){
  if(t.m===0&&!rec)return null; // la réponse générale compare avec le mois d'avant
  if(t.d){if(!rec)return null;const m=g.jours[t.d],j=t.d==g.auj?'Aujourd’hui':maj(jl(t.d));return m==null?R(`${j} : la recette n’est pas ${t.d==g.auj?'encore ':''}notée.`,[{t:'La noter',jour:t.d}],'thinking'):m?R(`${j} : ${eur(m)} de recettes.`,[V.voir]):R(`${j} : c’était fermé.`,[V.voir])}
  const mo=typeof t.m=='string'?t.m:t.m!=null?iso(new Date(+g.auj.slice(0,4),+g.auj.slice(5,7)-1+t.m,1,12)).slice(0,7):null,an=+g.auj.slice(0,4)+(t.a||0);
  const k=t.s!=null?g.semaines[t.s?'avant':'cette']:mo?g.parMois[mo]:g.annees[t.a?'avant':'cette'],nom=t.s!=null?t.s?'La semaine dernière':'Cette semaine':mo==g.auj.slice(0,7)?'Ce mois-ci':mo?maj(at(mo+'-01').toLocaleDateString('fr-FR',{month:'long',...(mo.slice(0,4)!=g.auj.slice(0,4)?{year:'numeric'}:{})})):'En '+an;
  if(!k||!k.joursNotes&&!k.nbAchats&&!k.nbDepenses)return R(`${nom} : rien de noté.`,[V.voir],'thinking');
  if(sorti&&!rec)return R(`${nom} : ${eur(k.achats)} de marchandises et ${eur(k.depenses)} de dépenses.`,[V.voir]);
  return R(`${nom} : ${k.joursNotes?`${eur(k.recettes)} de recettes, sur ${pl(k.joursNotes,'jour')} noté${k.joursNotes>1?'s':''}`:'aucune recette notée'}.${k.resultat!=null&&t.s==null?` Il te reste environ ${k.resultat<0?'−\u00a0'+eur(-k.resultat):eur(k.resultat)}, avant impôts.`:''}`,[V.voir])}
 if(/\b(?:mieux|moins bien|compar\w*|par rapport|progress\w*|evolu\w*)\b/.test(s)&&!/\b(?:depens\w*|charges?|prix|fournisseurs?)\b/.test(s)&&(/\brecettes?\b|\bmois (?:dernier|d'avant|passe)\b|\bchiffre\b/.test(s))){const m=g.mois,v=g.avant;return m.joursNotes&&v.joursNotes?R(`Tu en es à ${eur(m.recettes)} de recettes, contre ${eur(v.recettes)} au ${g.avantJusque} : ${ecartP(m.recettes,v.recettes)}.${m.joursNotes!=v.joursNotes?` Attention : ${m.joursNotes} jours notés, contre ${v.joursNotes}.`:''}`,[V.voir]):R('Il me manque des recettes pour comparer les deux mois.',[V.rec],'thinking')}
 return null};
return{carnet,argent,qui,quand}})();
if(typeof module!='undefined')module.exports=Reponses;
