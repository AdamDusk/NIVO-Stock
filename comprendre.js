/* Léo comprend les ordres du quotidien SANS IA : gratuit, immédiat, rien n'est envoyé nulle part.
   Comprendre(phrase, contexte) -> null si ce n'est pas un ordre connu, sinon { fiches:[{outil,args}], texte, etat }. */
const Comprendre=(()=>{
const cuisine=c=>c.metier?!!c.metier.cuisine:/fast/i.test(c.type); // « utilisé » plutôt que « vendu »
const net=s=>s.toLowerCase().replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’`]/g,"'").replace(/\s+/g,' ').trim();
const N={un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10,onze:11,douze:12,quinze:15,vingt:20,trente:30};
const nb='\\d+|'+Object.keys(N).join('|'),val=x=>N[x]??+x;
const MOIS=['janvier','fevrier','mars','avril','mai','juin','juillet','aout','septembre','octobre','novembre','decembre'],JOURS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const plus=n=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+n);return d};
// date dite par le commerçant, jamais devinée ; sans année, on prend la plus proche logique
const date=s=>{let m,d;const pre="(?:(?:la )?date(?: au| du| le)?|pour le|jusqu'au|avant le|au|du|le|pour)?\\s*";
 const an=(j,mo,a)=>{const x=new Date(a?(a<100?2000+a:a):plus(0).getFullYear(),mo,j,12);if(x.getMonth()!=mo)return null;if(!a&&(x-plus(0))/864e5<-120)x.setFullYear(x.getFullYear()+1);return x};
 if(m=s.match(RegExp(pre+`\\b(\\d{1,2})(?:er)? (${MOIS.join('|')})(?: (\\d{4}))?\\b`)))d=an(+m[1],MOIS.indexOf(m[2]),+m[3]);
 else if(m=s.match(RegExp(pre+'\\b(\\d{1,2})[/.-](\\d{1,2})(?:[/.-](\\d{2,4}))?\\b')))d=an(+m[1],m[2]-1,+m[3]);
 else if(m=s.match(RegExp(`\\bdans (${nb}) jours?\\b`)))d=plus(val(m[1]));
 else if(m=s.match(RegExp(pre+'\\b(apres-demain|demain|aujourd\'hui)\\b')))d=plus({demain:1,"aujourd'hui":0}[m[1]]??2);
 else if(m=s.match(RegExp(pre+`\\b(${JOURS.join('|')})( prochain)?\\b`)))d=plus((JOURS.indexOf(m[1])-new Date().getDay()+7)%7||7);
 return d?{date:iso(d),reste:s.replace(m[0],' ')}:{reste:s}};
const quantite=s=>{let m;
 if(m=s.match(RegExp(`\\b(?:(${nb}) )?(?:packs?|lots?|cartons?|caisses?|paquets?) de (${nb})\\b`)))return{q:val(m[1]||1)*val(m[2]),reste:s.replace(m[0],' ')};
 if(m=s.match(RegExp(`\\b(?:(${nb}) )?(demi-)?douzaines?\\b`)))return{q:val(m[1]||1)*(m[2]?6:12),reste:s.replace(m[0],' ')};
 if(m=s.match(RegExp(`^\\W*(?:(?:les|mes|encore|environ) )?(${nb})\\b(?!¤| ?(?:l|cl|g|kg|ml|%)\\b)`)))return{q:val(m[1]),reste:s.replace(m[0],' ')};
 return{reste:s}};
const VIDE=/\b(?:s'il te plait|stp|svp|merci|leo|moi|me|j'ai|jai|on a|il y a|je|a|au stock|en stock|dans le stock|du stock|du rayon|en rayon|a la poubelle|poubelle|a|la|le|les|l'|un|une|des|du|de la|de|d'|mes|mon|ma|bouteilles?|canettes?|briques?|unites?|pieces?|encore|aussi|avec|date|dlc|ddm|normal|normale|tous|toutes|tout|toute|presque|plus|il|n'y|y|en|ne|reste|que)\b ?/g;
// « 1,5 L » et « 33 cl » deviennent un seul mot : on ne confond pas deux formats
const mots=s=>net(s).replace(/(\d+)(?:[.,¤](\d+))? ?(l|cl|ml|g|kg)\b/g,(m,a,b,u)=>a+(b?'v'+b:'')+u).replace(/[^a-z0-9 ]/g,' ').split(' ').filter(x=>x.length>1&&!/^(de|du|la|le|les|des|un|une|au|et)$/.test(x)).map(x=>x.length>3?x.replace(/[sx]$/,''):x);
const cherche=(nom,L)=>{const q=mots(nom);if(!q.length)return[];const P=x=>/^\d+(v\d+)?(l|cl|ml|g|kg)$/.test(x),qp=q.find(P),n=L.filter(l=>{const p=mots(l.nom).find(P);return!qp||!p||p==qp}).map(l=>{const w=mots(l.nom);return{l,s:q.filter(a=>w.some(b=>a==b||(a.length>3&&b.startsWith(a))||(b.length>3&&a.startsWith(b)))).length/q.length}}).filter(x=>x.s>=.5),m=Math.max(0,...n.map(x=>x.s));return n.filter(x=>x.s==m).map(x=>x.l).sort((a,b)=>a.jours-b.jours)};
const ACTES=[['rachat',/\b(?:(?:je dois |faut |il faut )?(?:racheter|rachete|recommander|recommande|commander|commande)|(?:il )?(?:(?:ne |n')?(?:me |m'en )?reste )?presque plus (?:de|d')|(?:je n'ai |j'ai |y a |il n'y a |on (?:n')?a )plus (?:de|d')|(?:il )?(?:me )?manque)\b/],
 ['jete',/\b(?:jetes?|jetee?s?|jettes?|jeter|a la poubelle|perdus?|casses?|perimes?)\b/],['remise',/\b(?:remises?|remiser|soldes?|solder|en promo|brader?|moins 30|-30 ?%?)\b/],
 ['utilise',/\b(?:utilises?|utilisees?|utiliser|servis?|consommes?)\b/],['vendu',/\b(?:vendus?|vendues?|vends|vendre|partis?)\b/],['ajout',/\b(?:r?ajoute[rsz]?|mets|mettre|recus?|recues?|on m'a livre|livres?|rentre[rs]?|range[rs]?)\b/]];
const joli=(orig,nom)=>{ // retrouve l'écriture d'origine (accents, majuscules)
 const w=orig.split(/\s+/),k=nom.split(' ').filter(Boolean),r=k.map((x,i)=>{if(x.includes('¤'))return x.replace('¤',',');const y=w.find(y=>{const t=net(y).replace(/[.,!?]/g,'');return t==x||t.replace(/^[ld]'/,'')==x})?.replace(/[.,!?]/g,'');return y?(net(y)==x?y:y.replace(/^[ld][’']/i,'')):x}).join(' ');return r?r[0].toUpperCase()+r.slice(1):''};
const quand=j=>j<0?'date dépassée':j==0?'dernier jour':j==1?'demain':'dans '+j+' jours';
// ce qu'on dit à voix haute → ce qu'on écrirait : « vingt-quatre », « un litre cinq », « cinq cents grammes »
const UN={zero:0,un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10,onze:11,douze:12,treize:13,quatorze:14,quinze:15,seize:16,vingt:20,vingts:20,trente:30,quarante:40,cinquante:50,soixante:60,cent:100,cents:100,mille:1000};
const MOT=Object.keys(UN).sort((a,b)=>b.length-a.length).join('|');
const lireNombre=w=>{let t=0,c=0;for(const x of w){const v=UN[x];if(v==1000){t+=(c||1)*1000;c=0}else if(v==100)c=(c||1)*100;else if(v==20&&c%100==4)c+=76;else c+=v}return t+c};
const oral=p=>{let s=p.replace(/[’`]/g,"'").replace(/œ/g,'oe').replace(RegExp(`(^|[^\\p{L}\\d'])((?:${MOT})(?:(?:[- ]et[- ]|[- ])(?:${MOT}))*)(?![\\p{L}'])(?! up\\b)`,'giu'),(_,av,m)=>{const w=net(m).split(/[- ]/).filter(x=>x!='et');
  // « deux cinq » n'est pas un nombre : on ne regroupe que ce qui se dit ensemble
  const bon=w.every((x,i)=>!i||UN[x]>=100||UN[w[i-1]]>=20&&UN[x]<20||UN[w[i-1]]>=100||UN[x]==20&&UN[w[i-1]]==4||UN[w[i-1]]==10&&UN[x]>6&&UN[x]<10);
  if(w.length==1&&UN[w[0]]==1)return av+m;return av+(bon?String(lireNombre(w)):w.map(x=>UN[x]).join(' '))});
 const U='(litres?|l|kilos?|kilogrammes?|kg)';
 s=s.replace(/\b(?:un |1 )?demi[- ]litres?\b/gi,'50 cl').replace(/\b(?:un |1 )?demi[- ](?:kilos?|kg)\b|\bune livre\b/gi,'500 g').replace(RegExp(`\\bune? (?=${U}\\b|gramme|centilitre)`,'gi'),'1 ')
  .replace(RegExp(`\\b(\\d+) ?${U} (?:et )?(?:demie?|1/2)\\b`,'gi'),'$1,5 $2').replace(RegExp(`\\b(\\d) ?${U} (\\d{1,2})\\b(?! ?(?:${MOIS.join('|')}|fevrier|décembre|février|août|cl|g|kg|l|ml|x|/|jours?))`,'gi'),(m,a,u,b)=>`${a},${b.replace(/0$/,'')||'0'} ${u}`)
  .replace(/(\d) ?virgule ?(\d)/gi,'$1,$2').replace(/(\d) ?(?:centilitres?)\b/gi,'$1 cl').replace(/(\d) ?(?:millilitres?)\b/gi,'$1 ml').replace(/(\d) ?litres?\b/gi,'$1 L').replace(/(\d) ?(?:kilogrammes?|kilos?)\b/gi,'$1 kg').replace(/(\d) ?grammes?\b/gi,'$1 g')
  .replace(/\bpremier (?=janv|f[ée]v|mars|avril|mai|juin|juil|ao[uû]t|sept|oct|nov|d[ée]c)/gi,'1 ').replace(/(\d) (?=[lL]$|[lL][ ,.])/g,'$1 ');
 return s.replace(/,? ?\b(?:s'il (?:te|vous) pla[iî]t|stp|svp|merci)\b/gi,' ').replace(/\s+/g,' ').trim()};
const RESTE=RegExp(`^(?:bon |alors |ce soir )?(?:il )?(?:ne |n')?(?:me |m'en |nous |en )?reste(?:nt)?(?: plus)?(?: que| encore)? ((?:${nb})\\b.*)$`);
const lire=(phrase,c)=>{phrase=oral(phrase);
 const s=net(phrase).replace(/(\d)[.,](\d{1,3})(?= ?(?:l|cl|ml|g|kg)\b)/g,'$1¤$2').replace(/\b(?:qui )?(?:(?:se )?perime|expire|finit|finissent)(?:nt|s)?(?= (?:le|au|dans|demain|apres|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|\d))/g,' ').replace(/\s+/g,' ').replace(/[!?.]+$/,'').trim(),L=c.produits;
 // choses à retenir
 const mem=phrase.trim().match(/^(?:retiens|note bien|souviens-toi)(?:\s+que)?\s+(.{3,})$/i)?.[1]||(/^(?:je suis|on est) (?:livre|ferme|ouvert)/.test(s)?phrase.trim():'');
 if(mem)return{etat:'happy',fiches:[{outil:'retenir',args:{fait:mem.replace(/[.!]+$/,'')}}],texte:'C’est bon, je m’en souviendrai.'};
 // « il me reste 12 steaks et 3 coca » : on compte ce qui reste, la différence est sortie. Les dates les plus proches partent d'abord
 const rs=!/\?\s*$/.test(phrase)&&s.match(RESTE);
 if(rs){const F=[],T=[];let vu=0,non=0;for(const b of rs[1].split(RegExp(`(?:,| et | puis )\\s*(?=(?:${nb})\\b)`)).filter(Boolean)){const Q=quantite(b.trim()),nom=Q.reste.replace(/^\s*(?:de |d'|du |des )/,'').replace(/[.,;:]/g,' ').trim(),R=nom?cherche(nom,L):[],N=[...new Set(R.map(l=>l.nom))];if(Q.q==null||/^(?:jours?|euros?|semaines?|mois|heures?)\b/.test(nom))return null;
   if(!R.length){non++;T.push(`Je ne trouve pas « ${joli(phrase,nom)} » dans ton stock.`);continue}if(N.length>1){non++;T.push(`Tu parles duquel : ${N.join(' ou ')} ?`);continue}
   const B=R.filter(l=>!(l.mention=='DLC'&&l.jours<0)),n=B.reduce((t,l)=>t+l.quantite,0);let x=n-Q.q;if(x<0){non++;T.push(`Je n’en compte que ${n} pour « ${N[0]} ». Corrige le stock si tu en as plus.`);continue}if(!x){T.push(`${N[0]} : c’est déjà ce que j’ai noté.`);continue}
   vu+=x;for(const l of B){if(x<1)break;const m=Math.min(x,l.quantite);F.push({outil:'preparer_traitement',args:{id:l.id,action:cuisine(c)?'utilise':'vendu',quantite:m}});x-=m}}
  return{etat:non&&!F.length?'thinking':'happy',...(F.length?{fiches:F}:{}),texte:[F.length?`Donc ${vu} ${cuisine(c)?'utilisé':'vendu'}${vu>1?'s':''}. Vérifie et confirme.`:'',...T].filter(Boolean).join(' '),boutons:[{t:'Compter tout le stock',va:'reste'}]}}
 // questions simples sur le stock
 let m=s.match(/^(?:il )?(?:me |m'en )?(?:combien|reste|est-ce qu'il (?:me )?reste|j'ai encore|j'ai combien)\b(.*)$/);
 if(m&&!/\b(prix|marge|vendre|commander|coute)\b/.test(s)){const nom=m[1].replace(/\b(?:est-ce|que|qu'|il|me|m'en|reste|t-il|-t-il|ai-je|j'ai|encore|de|d'|du|en stock|des|la|le|les)\b ?/g,' ').replace(/[-']/g,' ').trim(),R=cherche(nom,L);
  if(nom)return R.length?{etat:'speaking',texte:R.map(l=>`${l.quantite} × ${l.nom} (${quand(l.jours)})`).join(', ')+'. C’est un stock estimé.',boutons:[{t:'Corriger le stock',ouvrir:R[0].id,corriger:1},{t:'À racheter',racheter:[R[0].nom]}]}:{etat:'thinking',texte:`Je n’ai pas de « ${joli(phrase,nom)} » dans ton stock.`,boutons:[{t:'L’ajouter',demande:'Ajoute '+joli(phrase,nom)},{t:'À racheter',racheter:[joli(phrase,nom)]}]}}
 if(/\b(?:quoi|qu'est-ce|que|quels?|quelles?|liste)\b.*\b(?:jeter|perime|perimes?|depasses?|urgent)\b/.test(s)){const R=L.filter(l=>l.mention=='DLC'&&l.jours<0),V=L.filter(l=>l.jours>=0&&l.jours<=1);return{etat:R.length?'warning':'happy',texte:(R.length?`À jeter : ${R.map(l=>l.quantite+' × '+l.nom).join(', ')}.`:'Rien à jeter.')+(V.length?` À sortir vite : ${V.map(l=>l.nom).join(', ')}.`:''),boutons:R.length||V.length?[{t:'Les traiter maintenant',va:'traiter'}]:[{t:'Voir mon stock',va:'stock'}]}}
 // une vraie question ou une demande de conseil n'est pas un ordre
 if(/\?\s*$/.test(phrase)&&!/^(?:tu peux|peux-tu|est-ce que tu peux)/.test(s)||/\b(?:comment|pourquoi|conseil|idee|penses|faut-il|devrais|dois-je|quand|quel|quelle|combien|trop|souvent|toujours|jamais|chaque|je suis|on est)\b/.test(s))return null;
 const T=s.replace(/^(?:ok |bon |alors |salut |bonjour )*(?:leo,? )?(?:tu peux |peux-tu |est-ce que tu peux |je veux |je voudrais |j'aimerais )?/,'');
 // découpe : « jette 2 salades et ajoute 6 coca », « ajoute 6 coca et 4 laits »
 const bouts=T.split(RegExp(`(?:,| et | puis )\\s*(?=(?:${nb}|des|du|de la|les)\\b|(?:j'ai |on a )?(?:r?ajoute|jet|vend|remis|utilis|rachet|command|recu|mets))`)).filter(Boolean);
 let acte=null;const F=[],T2=[];let etat='happy';
 for(let b of bouts){const a=ACTES.find(x=>x[1].test(b));if(a){acte=a[0];b=b.replace(a[1],' ')}if(!acte)return null;b=b.trim();
  let mention=/\b(?:dlc|a consommer)\b/.test(b)?'DLC':/\b(?:ddm|de preference)\b/.test(b)?'DDM':undefined;b=b.replace(/\b(?:a consommer(?: jusqu'au)?|de preference(?: avant(?: le)?)?|dlc|ddm)\b/g,' ');
  const D=acte=='ajout'?date(b):{reste:b};let Q=quantite(D.reste.trim().replace(/^(?:j'ai|on a|a) /,''));
  const tout=/\b(?:tous|toutes|tout|toute)\b/.test(b),brut=Q.reste.replace(/[.,;:]/g,' ').replace(/\s+/g,' ').trim();
  // on retire les petits mots au début et à la fin, pas au milieu (« pain de mie »)
  const vide=x=>!x||(x+' ').replace(VIDE,'').trim()==''||/^[ld]'$/.test(x);let W=brut.replace(/\b(?:au|en|dans le|du) (?:stock|rayon)\b|\b(?:a la )?poubelle\b/g,' ').split(/\s+/).filter(Boolean);
  while(W.length&&vide(W[0]))W.shift();while(W.length&&vide(W.at(-1)))W.pop();if(W[0])W[0]=W[0].replace(/^[ld]'/,'');
  // « 1,5 L d'eau » : le nom d'abord, le format après
  const f=/^\d+(?:¤\d+)?(?:l|cl|ml|g|kg)$/.test(W[0]||'')?1:/^\d+(?:¤\d+)?$/.test(W[0]||'')&&/^(?:l|cl|ml|g|kg)$/.test(W[1]||'')?2:0;if(f&&W.length>f){const t=W.splice(0,f);while(W.length&&vide(W[0]))W.shift();if(W[0])W[0]=W[0].replace(/^[ld]'/,'');W.push(...t)}const nom=W.join(' ');
  if(!nom)return null;
  if(acte=='ajout'){const k=cherche(nom,L).find(l=>mots(nom).every(x=>mots(l.nom).some(y=>y.startsWith(x))));F.push({outil:'preparer_ajout',args:{produit:k?.nom||joli(phrase,nom),quantite:Q.q||1,mention,date:D.date}});continue}
  if(acte=='rachat'){F.push({outil:'preparer_rachat',args:{produit:cherche(nom,L)[0]?.nom||joli(phrase,nom)}});continue}
  const R=cherche(nom,L),noms=[...new Set(R.map(l=>l.nom))];
  if(!R.length){T2.push(`Je ne trouve pas « ${joli(phrase,nom)} » dans ton stock.`);etat='thinking';continue}
  if(noms.length>1){T2.push(`Tu parles duquel : ${noms.join(' ou ')} ?`);etat='thinking';continue}
  let l=R[0],act=acte=='vendu'&&cuisine(c)?'utilise':acte;
  if(act!='jete'){const bon=R.find(x=>!(x.mention=='DLC'&&x.jours<0));if(!bon){T2.push(`Non, la date de « ${l.nom} » est dépassée. Il faut le jeter.`);etat='warning';F.push({outil:'preparer_traitement',args:{id:l.id,action:'jete',quantite:l.quantite}});continue}l=bon}
  if(Q.q>l.quantite)T2.push(`Je n’en compte que ${l.quantite} pour cette date.`);
  F.push({outil:'preparer_traitement',args:{id:l.id,action:act,quantite:tout?l.quantite:Q.q||l.quantite}})}
 if(!F.length&&!T2.length)return null;
 const aj=F.filter(f=>f.outil=='preparer_ajout'),manque=aj.some(f=>!f.args.date||!f.args.mention);
 return{etat,fiches:F,texte:[...T2,F.length?(manque?'Regarde l’emballage, complète la fiche et confirme.':F.length>1?`J’ai préparé ${F.length} fiches. Vérifie et confirme.`:'C’est prêt. Vérifie et confirme.'):''].filter(Boolean).join(' ')}};
/* ordres d'argent : « ajoute une dépense de 45 € électricité », « recette du jour 420 », « facture Metro 300 euros à payer ». Rien n'est écrit sans Confirmer. */
const POSTES=[['loyer',/\bloyers?\b|\bbail\b/],['energie',/electricite|\bedf\b|engie|\bgaz\b|\beau\b|energie/],['salaire',/salaires?|\bpaie\b|\bpayes? (?:de|d')|employes?|urssaf/],['tel',/telephone|internet|forfait|\bbox\b/],['assur',/assurances?|mutuelle/],['impot',/impots?|taxes?|\btva\b|\bcfe\b/],['materiel',/materiel|reparation|entretien|frigo|outils?|nettoyage|menage|travaux/],['transport',/essence|gasoil|diesel|parking|transport|livraison|camion|peage/]];
lire.argent=(phrase,c)=>{const p=oral(phrase),s=net(p).replace(/(\d) (?=\d{3}\b)/g,'$1');if(/\?\s*$/.test(phrase)||/^(?:combien|quel|quelle|quoi|comment|pourquoi|est-ce|montre|ou )/.test(s))return null;
 // « le 12 », « du 1er » : un jour, pas un montant. Sans (?<=…), que les iPhone d'avant iOS 16.4 ne lisent pas
 const jour=s.replace(/\b(?:le|du|au) \d{1,2}(?:er)?\b(?![.,]\d)|\b1er\b/g,x=>x.replace(/\d/g,'#'));
 const m=s.match(/(\d{1,7})(?:[.,](\d{1,2}))?\s?(?:€|euros?\b|e\b|balles\b)(?:\s?(?:et )?(\d{1,2})\b(?! ?(?:janv|fev|mars|avr|mai|juin|juil|aou|sept|oct|nov|dec|[/.-]\d|jours?)))?/)||(/\b(?:recette|depense|encaisse)\b/.test(s)||/^(?:(?:ajoute|note|enregistre) )?(?:une? |la |l')?(?:facture|achat)\b(?!.*\bnumero\b)[^\d]*\d{1,6}(?:[.,]\d{1,2})?(?: (?:a payer|pas payee?|payee?|hier))?$/.test(s)?jour.match(/\b(\d{1,7})(?:[.,](\d{1,2}))?(?![\d/]| ?(?:janv|fev|mars|avr|mai|juin|juil|aou|sept|oct|nov|dec|jours?))/):null);
 const vide=/^(?:ajoute|note|enregistre|je veux (?:ajouter|noter)|nouvelle?)\b.*\b(?:depense|recette|achat de marchandises?|facture)\b/.test(s);if(!m&&!vide)return null;
 const montant=m?+(m[1]+'.'+(m[2]||m[3]||'0').padEnd(2,'0')):null,sans=m?s.slice(0,m.index)+' '+s.slice(m.index+m[0].length):s;let j;if(/\bhier\b/.test(s)){j=iso(plus(-1))}else{const D=date(sans);j=D.date;
  // « le 12 », « du 1er » : le dernier passé, ou le prochain pour une facture à payer
  const x=!j&&sans.match(/\b(?:le|du|au) (\d{1,2}|premier)(?:er)?\b(?![/.,-]\d)/);if(x){const k=parseInt(x[1])||1,du=/a payer|echeance|avant|pour le/.test(s),t=plus(0),a=t.getDate();if(k<32){const d=new Date(t.getFullYear(),t.getMonth()+(du&&k<a?1:!du&&k>a?-1:0),k,12);if(d.getDate()==k)j=iso(d)}}}
 if(j&&j>iso(plus(0))){const d=new Date(j+'T12:00');const passe=/\bavant\b|a payer|echeance|pour le/.test(s);if(!passe){if(JOURS.some(x=>sans.includes(x)))d.setDate(d.getDate()-7);else d.setFullYear(d.getFullYear()-1);j=iso(d)}}
 const F=(outil,args)=>({etat:'happy',fiches:[{outil,args}],texte:montant==null?'Mets le montant et confirme.':'C’est prêt. Vérifie et confirme.'}),passee=j&&j<=iso(plus(0))?j:undefined;
 const poste=POSTES.find(x=>x[1].test(s))?.[0],four=(c.argent?.fournisseurs||[]).find(f=>(' '+net(sans)+' ').includes(' '+net(f)+' ')),du=/\b(?:a payer|pas (?:encore )?paye\w*|impaye\w*|je dois)\b/.test(s);
 if(!poste&&/\b(?:recette|encaisse|caisse|chiffre d'affaires?)\b|\b(?:j'ai|on a) fait\b/.test(s))return F('preparer_recette',{montant,date:passee});
 if(four||!poste&&/\b(?:marchandises?|fournisseurs?|facture|grossiste)\b|\bachats?\b/.test(s)){let nom=four;if(!nom){const x=sans.match(/\b(?:chez|a|fournisseur|facture)\s+(?!payer\b|la\b|le\b|les\b|de\b|du\b|un)([a-z][a-z0-9' -]{1,30}?)(?=\s+(?:de|du|a|avant|pour|pas|le|hier)\b|\s*$)/);nom=x?joli(p,x[1]):''}return F('preparer_achat',{montant,fournisseur:nom,a_payer:du,echeance:du?j:undefined,date:passee})}
 if(poste&&/\b(?:depens\w*|paye\w*|regle\w*|coute\w*|facture|loyer|ajoute|note)\b/.test(s)||/\b(?:depense|depenses|depenser)\b|\b(?:j'ai|on a) (?:paye|regle|depense)\b/.test(s)){const note=poste?'':joli(p,sans.replace(/\b(?:ajoute|note|enregistre|j'ai|jai|on a|depense|paye|regle|une?|de|d'|du|des|pour|la|le|les|en|hier|aujourd'hui|euros?|nouvelle)\b|€/g,' ').replace(/[^a-z0-9' ]/g,' ').replace(/\s+/g,' ').trim());return F('preparer_depense',{montant,type:poste,note,date:passee})}
 return null};
lire.oral=oral;
// « il me reste 12 steaks » parle du stock, pas de l'argent qui reste
lire.compte=p=>{const m=!/\?\s*$/.test(p)&&net(oral(p)).match(RESTE);return!!m&&!/^(?:\S+ )(?:€|euros?|balles|jours?|semaines?|mois)(?![a-z])|^\d+ ?€/.test(m[1])};
return lire
})();
if(typeof module!='undefined')module.exports=Comprendre;
