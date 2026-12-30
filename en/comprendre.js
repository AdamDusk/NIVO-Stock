// IRBAH en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* Leo understands everyday orders in English, on the phone, for free: nothing is sent anywhere.
   Same shape and same rules as comprendre.js (the French file): Comprendre(sentence, context) -> null, or { fiches:[{outil,args}], texte, etat }.
   Leo never changes anything alone: every order becomes a card to check and confirm. */
const Comprendre=(()=>{
const cuisine=c=>c.metier?!!c.metier.cuisine:/fast/i.test(c.type); // “used” rather than “sold”
const net=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’`]/g,"'").replace(/\s+/g,' ').trim();
const N={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,fifteen:15,twenty:20,thirty:30};
const nb='\\d+|'+Object.keys(N).sort((a,b)=>b.length-a.length).join('|'),val=x=>N[x]??+x;
const MOIS=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'],M='jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?',JOURS=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'],J='sun(?:day)?|mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?';
const jour=x=>JOURS.findIndex(d=>d.startsWith(x.slice(0,3)));
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const plus=n=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+n);return d};
// a date said by the shopkeeper, never guessed; without a year, the closest one that makes sense. 03/04 is read in the order of the country (region.js)
const date=s=>{let m,d;const pre="(?:(?:dated?|until|before|by|on|for|is|expires?|expiring)\\s+)*(?:the\\s+)?";
 const an=(j,mo,a)=>{const x=new Date(a?(a<100?2000+a:a):plus(0).getFullYear(),mo,j,12);if(x.getMonth()!=mo)return null;if(!a&&(x-plus(0))/864e5<-120)x.setFullYear(x.getFullYear()+1);return x},mo=x=>MOIS.indexOf(x.slice(0,3));
 if(m=s.match(RegExp(pre+`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${M})\\b(?:,? (\\d{4}))?`)))d=an(+m[1],mo(m[2]),+m[3]);
 else if(m=s.match(RegExp(pre+`\\b(${M}) (?:the )?(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,? (\\d{4}))?`)))d=an(+m[2],mo(m[1]),+m[3]);
 else if(m=s.match(RegExp(pre+'\\b(\\d{1,2})[/.-](\\d{1,2})(?:[/.-](\\d{2,4}))?\\b')))d=Region.us?an(+m[2],m[1]-1,+m[3]):an(+m[1],m[2]-1,+m[3]);
 else if(m=s.match(RegExp(`\\bin (${nb}) (days?|weeks?)\\b`)))d=plus(val(m[1])*(/^w/.test(m[2])?7:1));
 else if(m=s.match(RegExp(pre+"\\b(day after tomorrow|tomorrow|today|tonight)\\b")))d=plus({tomorrow:1,today:0,tonight:0}[m[1]]??2);
 else if(m=s.match(RegExp(pre+`(?:(?:next|this) )?\\b(${J})\\b`)))d=plus((jour(m[1])-new Date().getDay()+7)%7||7);
 return d?{date:iso(d),reste:s.replace(m[0],' ')}:{reste:s}};
const quantite=s=>{let m;
 if(m=s.match(RegExp(`\\b(?:(${nb}) )?(?:packs?|cartons?|cases?|boxe?s?|crates?|trays?|multipacks?) of (${nb})\\b`)))return{q:val(m[1]||1)*val(m[2]),reste:s.replace(m[0],' ')};
 if(m=s.match(RegExp(`\\b(?:(${nb}) )?(\\d+)[- ]packs?\\b`)))return{q:val(m[1]||1)*+m[2],reste:s.replace(m[0],' ')};
 if(m=s.match(RegExp(`\\b(?:(${nb}) )?(half(?: a)? )?dozens?\\b`)))return{q:val(m[1]||1)*(m[2]?6:12),reste:s.replace(m[0],' ')};
 if(m=s.match(RegExp(`^\\W*(?:(?:the|my|another|about|only) )?(${nb})\\b(?!¤| ?(?:l|cl|g|kg|ml|oz|lb|pints?|%)\\b)`)))return{q:val(m[1]),reste:s.replace(m[0],' ')};
 return{reste:s}};
const VIDE=/\b(?:please|leo|me|i've|i have|we've|we have|got|i|we|us|to stock|in stock|to the stock|in the stock|from stock|from the stock|off the shelf|on the shelf|in the bin|bin|to|in|the|a|an|some|of|my|our|these|those|this|bottles?|cans?|tins?|cartons?|units?|pieces?|packs?|boxe?s?|more|again|also|with|and|date|dated|use by|best before|normal|all|every|everything|almost|nearly|left|that|are|is|there|was|were|today|for|on|it|them|away|out|down|just|by)\b ?/g;
// “1.5 L”, “330 ml” and “2 pints” become one word: two sizes are never mixed up. Plurals go: tomatoes, tomato
const un=x=>x.length>3?x.replace(/ies$/,'y').replace(/(sh|ch|ss|x|o)es$/,'$1').replace(/s$/,''):x;
const mots=s=>net(s).replace(/\bcokes?\b/g,'coca').replace(/(\d+)(?:[.,¤](\d+))? ?(l|cl|ml|g|kg|oz|lb|pints?|pt)\b/g,(m,a,b,u)=>a+(b?'v'+b:'')+(u[0]=='p'?'pt':u)).replace(/'s\b/g,'').replace(/[^a-z0-9 ]/g,' ').split(' ').filter(x=>x.length>1&&!/^(of|the|an|and|some|de|du|la|le|les|et|au)$/.test(x)).map(un);
const cherche=(nom,L)=>{const q=mots(nom);if(!q.length)return[];const P=x=>/^\d+(v\d+)?(l|cl|ml|g|kg|oz|lb|pt)$/.test(x),qp=q.find(P),n=L.filter(l=>{const p=mots(l.nom).find(P);return!qp||!p||p==qp}).map(l=>{const w=mots(l.nom);return{l,s:q.filter(a=>w.some(b=>a==b||(a.length>3&&b.startsWith(a))||(b.length>3&&a.startsWith(b)))).length/q.length}}).filter(x=>x.s>=.5),m=Math.max(0,...n.map(x=>x.s));return n.filter(x=>x.s==m).map(x=>x.l).sort((a,b)=>a.jours-b.jours)};
const PRESQUE="(?:(?:i'm|i am|we're|we are) )?(?:(?:almost|nearly|all) )?";
const ACTES=[['rachat',RegExp(`\\b(?:(?:(?:i|we) )?(?:need|have|got|must)(?: to)? (?:re-?order|order|buy|restock|get)\\b(?: (?:more|some))?|re-?order|order|restock|buy(?: (?:more|some))?|${PRESQUE}(?:sold out(?: of)?|out of|running (?:low|out)(?: on| of)?|low on|short (?:of|on))|(?:there's )?no more|(?:(?:i|we) )?need(?: (?:more|some))?)\\b`)],
 ['jete',/\b(?:thr[eo]w(?:n|ing)?(?: (?:away|out))?|bin(?:ned)?|chuck(?:ed)?(?: (?:away|out))?|wasted?|lost|broken?|expired|to the bin|in the bin)\b/],['remise',/\b(?:mark(?:ed)?(?: down)?|markdown|reduced?|discount(?:ed)?|on offer|30% off|minus 30|-30 ?%?)\b/],
 ['utilise',/\b(?:used?(?![- ]by\b)|serv(?:e|ed)|consumed?)\b/],['vendu',/\b(?:sold|sell|sale of|sales of)\b/],['ajout',/\b(?:add(?:ed)?|put(?: in)?|receiv(?:e|ed)|got(?: in)?|delivered|stock(?:ed)?(?: up)?(?: on)?|bought)\b/]];
const joli=(orig,nom)=>{ // finds the original spelling again (accents, capitals)
 const w=orig.split(/\s+/),k=nom.split(' ').filter(Boolean),r=k.map(x=>{if(x.includes('¤'))return x.replace('¤','.');const y=w.find(y=>net(y).replace(/[.,!?]/g,'')==x)?.replace(/[.,!?]/g,'');return y||x}).join(' ');return r?r[0].toUpperCase()+r.slice(1):''};
const quand=j=>j<0?'past its date':j==0?'last day':j==1?'tomorrow':'in '+j+' days';
// what is said aloud → what would be written: “twenty-four”, “one and a half litres”, “five hundred grams”
const UN={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90,hundred:100,thousand:1000};
const MOT=Object.keys(UN).sort((a,b)=>b.length-a.length).join('|');
const lireNombre=w=>{let t=0,c=0;for(const x of w){const v=UN[x];if(v==1000){t+=(c||1)*1000;c=0}else if(v==100)c=(c||1)*100;else c+=v}return t+c};
const oral=p=>{let s=p.replace(/[’`]/g,"'").replace(/\ba couple of\b/gi,'2').replace(/\b(?:a |an )(?=hundred|thousand)/gi,'one ').replace(RegExp(`\\b(hundred|thousand) and (?=(?:${MOT})\\b)`,'gi'),'$1 ').replace(RegExp(`(^|[^\\p{L}\\d'])((?:${MOT})(?:[- ](?:${MOT}))*)(?![\\p{L}'])(?! up\\b)`,'giu'),(_,av,m)=>{const w=net(m).split(/[- ]/);
  // “two five” is not one number: only what is said together is put together
  const bon=w.every((x,i)=>!i||UN[x]>=100||UN[w[i-1]]>=20&&UN[w[i-1]]<100&&UN[x]>0&&UN[x]<10||UN[w[i-1]]>=100);
  if(w.length==1&&UN[w[0]]==1)return av+m;return av+(bon?String(lireNombre(w)):w.map(x=>UN[x]).join(' '))});
 const U='(lit(?:re|er)s?|l|kilos?|kilogram(?:me)?s?|kg|pints?)';
 s=s.replace(/\b(?:a )?half (?:a |an )?lit(?:re|er)\b/gi,'500 ml').replace(/\b(?:a )?half (?:a )?(?:kilo|kg)\b/gi,'500 g').replace(RegExp(`\\b(\\d+|one|an?) and (?:a )?half ${U}\\b`,'gi'),(m,a,u)=>`${/^\d/.test(a)?a:1}.5 ${u}`).replace(RegExp(`\\ban? (?=${U}\\b)`,'gi'),'1 ')
  .replace(/(\d) ?point ?(\d)/gi,'$1.$2').replace(/(\d) ?centilit(?:re|er)s?\b/gi,'$1 cl').replace(/(\d) ?millilit(?:re|er)s?\b/gi,'$1 ml').replace(/(\d) ?lit(?:re|er)s?\b/gi,'$1 L').replace(/(\d) ?(?:kilogram(?:me)?s?|kilos?)\b/gi,'$1 kg').replace(/(\d) ?gram(?:me)?s?\b/gi,'$1 g').replace(/(\d) ?ounces?\b/gi,'$1 oz').replace(/(\d) ?lbs\b/gi,'$1 lb')
  .replace(RegExp(`\\bfirst (?=(?:of )?(?:${M})\\b)`,'gi'),'1 ');
 return s.replace(/,? ?\b(?:please|thank you|thanks|cheers)\b/gi,' ').replace(/\s+/g,' ').trim()};
const AVOIR="(?:there (?:is|are)|there's|(?:i|we) (?:still )?have(?: got)?|(?:i|we)'ve(?: still)? got|only|still)",RESTE=[RegExp(`^(?:(?:ok|right|so|tonight),? )?(?:${AVOIR} )*((?:${nb})\\b.*?),? (?:left|remaining)(?: (?:over|tonight|today|in stock|in the fridge))?$`),RegExp(`^(?:left|remaining)(?: tonight)?:? ((?:${nb})\\b.*)$`)];
const compte=s=>s.match(RESTE[0])||s.match(RESTE[1]);
const lire=(phrase,c)=>{phrase=oral(phrase);
 const s=net(phrase).replace(/(\d)[.,](\d{1,3})(?= ?(?:l|cl|ml|g|kg|oz|lb|pints?)\b)/g,'$1¤$2').replace(/\b(thr[eo]w(?:n|ing)?|chuck(?:ed)?|mark(?:ed)?)\b(.+?) (away|out|down)\b/,'$1 $3$2').replace(RegExp(`\\b(?:(?:which|that) )?(?:expir(?:es?|ing)|go(?:es|ing)? off|ending|ends?)(?= (?:on|in|by|the|today|tomorrow|day after|${J}|${M}|\\d))`,'g'),' ').replace(/\s+/g,' ').replace(/[!?.]+$/,'').trim(),L=c.produits;
 // things to remember
 const mem=phrase.trim().match(/^(?:remember|don't forget|note|keep in mind)(?:,? (?:that|to))?\s+(.{3,})$/i)?.[1]||(/^(?:we're|we are|i'm|i am) (?:delivered|closed|open)\b/.test(s)?phrase.trim():'');
 if(mem)return{etat:'happy',fiches:[{outil:'retenir',args:{fait:mem[0].toUpperCase()+mem.slice(1).replace(/[.!]+$/,'')}}],texte:'Got it, I’ll remember that.'};
 // “12 patties and 3 cokes left”: what is left is counted, the difference went out. The closest dates go first
 const rs=!/\?\s*$/.test(phrase)&&compte(s);
 if(rs){const F=[],T=[];let vu=0,non=0;for(const b of rs[1].split(RegExp(`(?:,| and | then )\\s*(?=(?:${nb})\\b)`)).filter(Boolean)){const Q=quantite(b.trim()),nom=Q.reste.replace(/^\s*(?:of |the )/,'').replace(/[.,;:]/g,' ').trim(),R=nom?cherche(nom,L):[],N=[...new Set(R.map(l=>l.nom))];if(Q.q==null||/^(?:days?|euros?|pounds?|dollars?|weeks?|months?|hours?|minutes?)\b/.test(nom))return null;
   if(!R.length){non++;T.push(`I can’t find “${joli(phrase,nom)}” in your stock.`);continue}if(N.length>1){non++;T.push(`Which one do you mean: ${N.join(' or ')}?`);continue}
   const B=R.filter(l=>!(l.mention=='DLC'&&l.jours<0)),n=B.reduce((t,l)=>t+l.quantite,0);let x=n-Q.q;if(x<0){non++;T.push(`I only count ${n} for “${N[0]}”. Correct the stock if you have more.`);continue}if(!x){T.push(`${N[0]}: that’s already what I have.`);continue}
   vu+=x;for(const l of B){if(x<1)break;const m=Math.min(x,l.quantite);F.push({outil:'preparer_traitement',args:{id:l.id,action:cuisine(c)?'utilise':'vendu',quantite:m}});x-=m}}
  return{etat:non&&!F.length?'thinking':'happy',...(F.length?{fiches:F}:{}),texte:[F.length?`So that’s ${vu} ${cuisine(c)?'used':'sold'}. Check and confirm.`:'',...T].filter(Boolean).join(' '),boutons:[{t:'Count all the stock',va:'reste'}]}}
 // simple questions about the stock
 let m=s.match(/^(?:how (?:much|many)|do (?:i|we) (?:still )?have|have (?:i|we) (?:still )?got|(?:is|are) there|any)\b(.*)$/);
 if(m&&!/\b(?:prices?|margins?|sell|sold|order\w*|costs?|spen[dt]|ow(?:e|ed)|make|made|earn\w*|sales?|takings?|profit\w*|tax|vat|charge|customers?|receipts?|thr[eo]w\w*|binn?\w*|wasted?|used?|money|pa(?:y|id)|saved?|did)\b/.test(s)){const nom=m[1].replace(/\b(?:do|does|have|has|got|is|are|there|i|we|still|any|some|much|many|more|of|the|my|our|left|remaining|in|on|at|stock|shelf|fridge|right now|now)\b ?/g,' ').replace(/[-']/g,' ').replace(/\s+/g,' ').trim(),R=cherche(nom,L);
  if(nom)return R.length?{etat:'speaking',texte:R.map(l=>`${l.quantite} × ${l.nom} (${quand(l.jours)})`).join(', ')+'. This is estimated stock.',boutons:[{t:'Correct the stock',ouvrir:R[0].id,corriger:1},{t:'To reorder',racheter:[R[0].nom]}]}:{etat:'thinking',texte:`I have no “${joli(phrase,nom)}” in your stock.`,boutons:[{t:'Add it',demande:'Add '+joli(phrase,nom)},{t:'To reorder',racheter:[joli(phrase,nom)]}]}}
 if(/\b(?:what|which|anything|list)\b.*\b(?:throw|bin|expir\w*|out of date|past (?:its|their) date|urgent|go(?:es|ing)? off)\b/.test(s)){const R=L.filter(l=>l.mention=='DLC'&&l.jours<0),V=L.filter(l=>l.jours>=0&&l.jours<=1);return{etat:R.length?'warning':'happy',texte:(R.length?`To throw away: ${R.map(l=>l.quantite+' × '+l.nom).join(', ')}.`:'Nothing to throw away.')+(V.length?` To move quickly: ${V.map(l=>l.nom).join(', ')}.`:''),boutons:R.length||V.length?[{t:'Deal with them now',va:'traiter'}]:[{t:'See my stock',va:'stock'}]}}
 // a real question or a request for advice is not an order
 if(/\?\s*$/.test(phrase)&&!/^(?:can|could|would|will) you\b/.test(s)||/\b(?:how|why|advice|tips?|ideas?|think|should|when|which|what|where|who|too (?:much|many)|often|always|never|each|every (?:day|week|month|time))\b/.test(s)||/\b(?:i'm|i am|we're|we are)\b/.test(s)&&!ACTES[0][1].test(s))return null;
 const T=s.replace(/^(?:ok |right |so |hi |hello |hey )*(?:leo,? )?(?:(?:can|could|would|will) you |i want to |i'd like to |i would like to |let's )?/,'');
 // “throw away 2 salads and add 6 cokes”, “add 6 cokes and 4 milks”
 const bouts=T.split(RegExp(`(?:,| and | then )\\s*(?=(?:${nb}|some|the)\\b|(?:(?:i|we)(?:'ve)? )?(?:add|receiv|got\\b|put|thr[eo]w|bin|chuck|wast|sold|sell|mark|reduc|discount|use|serv|re-?order|order|buy|bought|need))`)).filter(Boolean);
 let acte=null;const F=[],T2=[];let etat='happy';
 for(let b of bouts){const a=ACTES.find(x=>x[1].test(b));if(a){acte=a[0];b=b.replace(a[1],' ')}if(!acte)return null;b=b.trim();
  let mention=/\b(?:use[- ]by|dlc)\b/.test(b)?'DLC':/\b(?:best[- ]before|bbe?|ddm)\b/.test(b)?'DDM':undefined;b=b.replace(/\b(?:use[- ]by|best[- ]before|bbe?|dlc|ddm)\b(?: date)?/g,' ').replace(/\s+/g,' ');
  const D=acte=='ajout'?date(b):{reste:b};let Q=quantite(D.reste.trim().replace(/^(?:(?:i|we)(?:'ve| have)?|have) /,''));
  const tout=/\b(?:all|every)\b/.test(b),brut=Q.reste.replace(/[.,;:]/g,' ').replace(/\s+/g,' ').trim();
  // small words go at the start and at the end, not in the middle (“bag of crisps”)
  const vide=x=>!x||(x+' ').replace(VIDE,'').trim()=='';let W=brut.replace(/\b(?:to|in|from|on|off)(?: the| my)? (?:stock|shelf|shop|bin)\b/g,' ').split(/\s+/).filter(Boolean);
  while(W.length&&vide(W[0]))W.shift();while(W.length&&vide(W.at(-1)))W.pop();
  // “1.5 l of orange juice”: the name first, the size after
  if(/^\d/.test(W[0]||'')){const k=/^\d+(?:¤\d+)?(?:l|cl|ml|g|kg|oz|lb|pints?)$/.test(W[0])?1:/^\d+(?:¤\d+)?$/.test(W[0])&&/^(?:l|cl|ml|g|kg|oz|lb|pints?)$/.test(W[1]||'')?2:0;if(k&&W.length>k){const t=W.splice(0,k);while(W.length&&vide(W[0]))W.shift();W.push(...t)}}const nom=W.join(' ');
  if(!nom)return null;
  if(acte=='ajout'){const k=cherche(nom,L).find(l=>mots(nom).every(x=>mots(l.nom).some(y=>y.startsWith(x))));F.push({outil:'preparer_ajout',args:{produit:k?.nom||joli(phrase,nom),quantite:Q.q||1,mention,date:D.date}});continue}
  if(acte=='rachat'){F.push({outil:'preparer_rachat',args:{produit:cherche(nom,L)[0]?.nom||joli(phrase,nom)}});continue}
  const R=cherche(nom,L),noms=[...new Set(R.map(l=>l.nom))];
  if(!R.length){T2.push(`I can’t find “${joli(phrase,nom)}” in your stock.`);etat='thinking';continue}
  if(noms.length>1){T2.push(`Which one do you mean: ${noms.join(' or ')}?`);etat='thinking';continue}
  let l=R[0],act=acte=='vendu'&&cuisine(c)?'utilise':acte;
  if(act!='jete'){const bon=R.find(x=>!(x.mention=='DLC'&&x.jours<0));if(!bon){T2.push(`No, “${l.nom}” is past its date. It has to be thrown away.`);etat='warning';F.push({outil:'preparer_traitement',args:{id:l.id,action:'jete',quantite:l.quantite}});continue}l=bon}
  if(Q.q>l.quantite)T2.push(`I only count ${l.quantite} for this date.`);
  F.push({outil:'preparer_traitement',args:{id:l.id,action:act,quantite:tout?l.quantite:Q.q||l.quantite}})}
 if(!F.length&&!T2.length)return null;
 const aj=F.filter(f=>f.outil=='preparer_ajout'),manque=aj.some(f=>!f.args.date||!f.args.mention);
 return{etat,fiches:F,texte:[...T2,F.length?(manque?'Look at the packaging, complete the card and confirm.':F.length>1?`I’ve prepared ${F.length} cards. Check and confirm.`:'It’s ready. Check and confirm.'):''].filter(Boolean).join(' ')}};
/* money orders: “expense 45 electricity”, “today’s sales 420”, “Metro bill 300 to pay”. Nothing is written without Confirm. */
const POSTES=[['loyer',/\brent\b|\blease\b/],['energie',/electric\w*|\bgas\b|\bwater (?:bill|rates)\b|energy|utilit/],['salaire',/\bwages?\b|salar(?:y|ies)|payroll|\bstaff\b/],['tel',/\bphones?\b|telephone|internet|broadband|\bmobile\b|wi-?fi/],['assur',/insurance/],['impot',/\btax(?:es)?\b|\bvat\b|\bgst\b|\b(?:business|council) rates?\b/],['materiel',/equipment|repairs?|maintenance|fridge|tools?|cleaning|building work/],['transport',/petrol|diesel|\bfuel\b|parking|transport|delivery van|\bvan\b|tolls?|\bgasoline\b/]];
const SOU='[£$€]',MOTS_SOU="(?:£|\\$|€|euros?\\b|pounds?\\b|quid\\b|dollars?\\b|bucks\\b)";
lire.argent=(phrase,c)=>{const p=oral(phrase),s=net(p).replace(/(\d),(?=\d{3}\b)/g,'$1');if(/\?\s*$/.test(phrase)||/^(?:how|what|which|why|who|when|where|is|are|do|does|did|show)\b/.test(s))return null;
 // “the 12th”, “12 march”, “march 12”: a day, not an amount
 const jourS=s.replace(RegExp(`\\b(?:the )?\\d{1,2}(?:st|nd|rd|th)\\b|\\bthe \\d{1,2}\\b(?![.,]\\d)|\\b\\d{1,2} (?:${M})\\b|\\b(?:${M}) \\d{1,2}\\b|\\b\\d{1,2}[/-]\\d{1,2}(?:[/-]\\d{2,4})?\\b`,'g'),x=>x.replace(/\d/g,'#'));
 const nu=/^(?:(?:add|log|record|paid|pay|i|we|have|'ve) )*(?:the |my )?(?:rent|lease|wages?|salary|salaries|insurance|electricity|broadband|water bill|gas bill|phone bill)(?: bill)? \d{1,6}(?:[.,]\d{1,2})?(?: (?:yesterday|today|on|the|\d{1,2}(?:st|nd|rd|th)))*$/.test(s); // “rent 800”
 const m=s.match(RegExp(SOU+'\\s?(\\d{1,7})(?:[.,](\\d{1,2}))?(?!\\d)'))||s.match(RegExp('(\\d{1,7})(?:[.,](\\d{1,2}))?\\s?'+MOTS_SOU+'(?:\\s?(?:and )?(\\d{1,2})\\b(?! ?(?:'+M+'|[/.-]\\d|days?|st|nd|rd|th)))?'))||(/\b(?:sales(?! of (?!\d))|takings?|expenses?|spent)\b|\b(?:i|we)(?:'ve| have)? (?:made|took|taken)\b/.test(s)||/^(?:(?:add|log|record) )?(?:an? |the )?(?:[a-z&' -]+ )?(?:bill|invoice|purchase)\b(?!.*\bnumber\b)[^\d]*\d{1,6}(?:[.,]\d{1,2})?(?: (?:to pay|not paid|unpaid|paid|due|yesterday|today|by|before|on|the|\d{1,2}(?:st|nd|rd|th)))*$/.test(s)?jourS.match(/(?:^|[^\d#])(\d{1,7})(?:[.,](\d{1,2}))?(?![\d/#]| ?days?)/):nu?jourS.match(/(?:^|[^\d#])(\d{1,7})(?:[.,](\d{1,2}))?(?![\d/#]| ?days?)/):null);
 const vide=/^(?:add|log|record|enter|i want to (?:add|log|record)|new)\b.*\b(?:expense|sales|takings|purchase|goods|bill|invoice)\b/.test(s);if(!m&&!vide)return null;
 const montant=m?+(m[1]+'.'+(m[2]||m[3]||'0').padEnd(2,'0')):null,sans=m?s.slice(0,m.index)+' '+s.slice(m.index+m[0].length):s;let j;if(/\byesterday\b/.test(s)){j=iso(plus(-1))}else{const D=date(sans.replace(/\btoday's\b/,' '));j=D.date;
  // “the 12th”: the last one, or the next one for a bill to pay
  const x=!j&&(sans.match(/\bthe (\d{1,2}|first)(?:st|nd|rd|th)?\b(?![/.,-]\d)/)||sans.match(/\b(\d{1,2})(?:st|nd|rd|th)\b/));if(x){const k=parseInt(x[1])||1,du=/to pay|due|before|\bby\b/.test(s),t=plus(0),a=t.getDate();if(k<32){const d=new Date(t.getFullYear(),t.getMonth()+(du&&k<a?1:!du&&k>a?-1:0),k,12);if(d.getDate()==k)j=iso(d)}}}
 if(j&&j>iso(plus(0))){const d=new Date(j+'T12:00');const futur=/\bbefore\b|to pay|\bdue\b|\bby\b/.test(s);if(!futur){if(RegExp(`\\b(?:${J})\\b`).test(sans))d.setDate(d.getDate()-7);else d.setFullYear(d.getFullYear()-1);j=iso(d)}}
 const F=(outil,args)=>({etat:'happy',fiches:[{outil,args}],texte:montant==null?'Enter the amount and confirm.':'It’s ready. Check and confirm.'}),passee=j&&j<=iso(plus(0))?j:undefined;
 const poste=POSTES.find(x=>x[1].test(s))?.[0],four=(c.argent?.fournisseurs||[]).find(f=>(' '+net(sans)+' ').includes(' '+net(f)+' ')),du=/\b(?:to pay|not (?:yet )?paid|unpaid|outstanding|due|(?:i|we) owe)\b/.test(s);
 if(!poste&&/\b(?:sales(?! of (?!\d))|takings?|turnover|revenue|till)\b|\b(?:i|we)(?:'ve| have)? (?:made|took|taken|done)\b/.test(s))return F('preparer_recette',{montant,date:passee});
 if(four||!poste&&/\b(?:goods|suppliers?|bill|invoice|wholesalers?|cash and carry|purchases?|bought)\b/.test(s)){let nom=four;if(!nom){const x=sans.match(/\b(?:from|at|supplier)\s+(?!the\b|my\b|an?\b)([a-z][a-z0-9'& -]{1,30}?)(?=\s+(?:to|for|of|before|not|unpaid|paid|due|on|by|yesterday|today)\b|\s*$)/)||sans.match(/^(?:(?:add|log|record|new) )?(?:an? |the )?([a-z][a-z0-9'& -]{1,30}?) (?:bill|invoice)\b/)||sans.match(/\b(?:bill|invoice)\s+(?:from )?(?!to\b|for\b|of\b|not\b|unpaid\b|due\b|on\b|by\b|before\b|the\b|yesterday\b|today\b|paid\b)([a-z][a-z0-9'& -]{1,30}?)(?=\s+(?:to|for|of|before|not|unpaid|paid|due|on|by|yesterday|today)\b|\s*$)/);nom=x&&!/^(?:add|log|record|enter|new|supplier|bill|invoice|purchase)$/.test(x[1].trim())?joli(p,x[1].trim()):''}return F('preparer_achat',{montant,fournisseur:nom,a_payer:du,echeance:du?j:undefined,date:passee})}
 if(nu||poste&&/\b(?:expens\w*|spen[dt]|pa(?:y|id)|costs?|bill|invoice|rent|add|log|record)\b/.test(s)||/\b(?:expenses?|spend|spent)\b|\b(?:i|we)(?:'ve| have)? paid\b/.test(s)){const note=poste?'':joli(p,sans.replace(/\b(?:add|log|record|enter|i've|i|we've|we|have|expenses?|spent|spend|paid|an?|of|some|for|the|on|to|in|yesterday|today|euros?|pounds?|dollars?|quid|new|my)\b|[£$€]/g,' ').replace(/[^a-z0-9' ]/g,' ').replace(/\s+/g,' ').trim());return F('preparer_depense',{montant,type:poste,note,date:passee})}
 return null};
lire.oral=oral;
// “12 patties left” is about stock, not about the money left
lire.compte=p=>{const m=!/\?\s*$/.test(p)&&compte(net(oral(p)));return!!m&&!/^(?:\S+ )(?:€|£|\$|euros?|pounds?|dollars?|quid|days?|weeks?|months?)(?![a-z])|^[£$€]|^\d+ ?[£$€]/.test(m[1])};
return lire
})();
if(typeof module!='undefined')module.exports=Comprendre;
