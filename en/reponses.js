// Irbah en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* Les réponses précises de Léo : un fournisseur, une catégorie, un repère, un jour ou un mois passé, un numéro de téléphone.
   Reponses.carnet(question, contexte) : contacts, jours de livraison, commandes. Pas d'argent : l'employé y a droit aussi.
   Reponses.argent(question, contexte) : les chiffres. Tout vient de ce qui est noté ; s'il manque quelque chose, Léo le dit. Rien n'est écrit ici. */
const Reponses=(()=>{
const eur=n=>Region.eur(n),pl=Region.pl,p2=n=>String(n).padStart(2,'0');
const net=q=>String(q).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').replace(/[’`]/g,"'").replace(/[\u00a0\u202f]/g,' ').replace(/[?!.;:]+/g,' ').replace(/\s+/g,' ').trim();
const at=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)},iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()),plus=(s,n)=>{const d=at(s);d.setDate(d.getDate()+n);return iso(d)};
const R=(texte,boutons=[],etat='results')=>({etat,texte,boutons}),maj=s=>s[0].toUpperCase()+s.slice(1);
const V={rec:{t:'Log today’s sales',va:'recette'},dep:{t:'Add an expense',va:'depense'},ach:{t:'Log a purchase',va:'achat'},voir:{t:'See my accounts',va:'argent'},fact:{t:'See my purchases',va:'factures'}};

/* de quel fournisseur parle-t-on ? Son nom entier, sinon un mot qui n'est qu'à lui. Un mot commun (« boucherie », « boissons ») ne suffit pas */
const COMMUN=/^(?:drinks?|meats?|grocer(?:y|ies)|packaging|butchers?|bakery|bakers?|greengrocers?|wholesalers?|wholesale|market|suppliers?|fresh|fruits?|veg(?:etables)?|distribution|foods?|company|limited|month|days?|purchases?|products?|service|cash|super|shop|store|direct|from|with|into|more|this|that|have|much)$/;
const qui=(s,L)=>{const mot=(m,x=s)=>new RegExp('(?:^|[^a-z0-9])'+m.replace(/[^a-z0-9 ]/g,'\\$&')+'(?:$|[^a-z0-9])').test(x),T=(L||[]).map(f=>({f,n:net(f.nom)})).filter(x=>x.n),E=T.filter(x=>mot(x.n)).sort((a,b)=>b.n.length-a.n.length);if(E.length)return[E[0].f];
 return T.filter(x=>x.n.split(/[^a-z0-9]+/).some(m=>m.length>3&&!COMMUN.test(m)&&mot(m))).map(x=>x.f)};
const lequel=L=>R(`Which one do you mean: ${L.slice(0,3).map(f=>f.nom).join(' or ')}?`,L.slice(0,3).map(f=>({t:f.nom,fou:f.id})),'thinking');

const JS=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
const carnet=(q,c)=>{const s=net(q),L=qui(s,c.carnet),f=L[0];
 if(/\b(?:send\w*|prepar\w*|mak\w*|do|place|start|creat\w*)\b.{0,12}\borders?\b|^(?:i want to |i'd like to |can you |could you )?order from /.test(s)&&!/\bhow\b/.test(s)&&!(/ from /.test(s)&&/^\S*order\S* \d/.test(s))){const n=(c.bas||[]).length+(c.racheter||[]).length;
  return n?R(`I’ll put in what’s finished, nearly finished or on your reorder list. You check the quantities, then you send it${f?' to '+f.nom:''}.`,[{t:'Prepare the order',va:'commandes'}],'speaking'):R('Nothing is missing for now, going by what you’ve logged. Add a product to your list to order it.',[{t:'Add to my list',va:'rachat'},{t:'My orders',va:'commandes'}],'happy')}
 /* « qui me livre le pain », « chez qui je prends le lait » : le fournisseur choisi sur la fiche du produit */
 const de=s.match(/\b(?:who (?:supplies|delivers|sells|brings|provides)(?: me| us)?|(?:who|which supplier|where) (?:do|did|can) (?:i|we) (?:get|buy|order))\s+(?:the |my |our |some )?(?!(?:tomorrow|today|on|next|this|\w+day)\b)(.+?)(?: from)?$/);
 if(de){const w=de[1].split(/[^a-z0-9]+/).filter(x=>x.length>2).map(x=>x.replace(/[sx]$/,'')),P=(c.origine||[]).filter(p=>{const m=net(p.nom).split(/[^a-z0-9]+/).map(x=>x.replace(/[sx]$/,''));return w.length&&w.every(x=>m.includes(x))}),F=[...new Set(P.map(p=>p.f))].map(id=>(c.carnet||[]).find(x=>x.id==id)).filter(Boolean);
  return F.length?R(`${P[0].nom}: ${F.map(x=>x.nom+(x.jour?` (${x.jour})`:'')).join(', ')}.`,c.employe?[]:[{t:'Their card',fou:F[0].id}],'speaking'):R('No supplier is noted for this product. Pick one when you add the product, or in Orders.',[{t:'My orders',va:'commandes'}],'thinking')}
 /* « qui livre demain » : d'après le jour écrit sur chaque fiche */
 if(!f&&/\bwho\b.{0,12}\b(?:deliver\w*|com(?:es|ing)|visit\w*)\b|\bdeliver(?:y|ies) (?:for |on )?(?:tomorrow|today|\w+day)\b|\bwhat deliver(?:y|ies)\b/.test(s)){const C=(c.carnet||[]).filter(x=>x.jour),d=new Date(),j=/\btomorrow\b/.test(s)?(d.getDay()+1)%7:/\btoday\b/.test(s)?d.getDay():JS.findIndex(x=>s.includes(x)),B=[{t:'My orders',va:'commandes'}];if(!C.length)return R('You haven’t noted any delivery days. Put them on each supplier’s card.',c.employe?[]:[{t:'My suppliers',va:'fourn'}],'thinking');
  const O=j<0?C:C.filter(x=>net(x.jour).includes(JS[j])||/every ?day|daily/.test(net(x.jour)));return R(j<0?C.slice(0,5).map(x=>`${x.nom}: ${x.jour}`).join(', ')+'.':O.length?`${maj(JS[j])}: ${O.map(x=>x.nom).join(', ')}.`:`Nobody listed for ${maj(JS[j])}.`,B,'speaking')}
 if(!f)return null;
 if(/\b(?:number|phone|telephone|tel|call|ring|mail|e-mail|email|contact\w*|details|reach|write)\b/.test(s)&&!/\b(?:bills?|invoices?)\b/.test(s)){if(L.length>1)return lequel(L);const t=String(f.tel||'').replace(/[^\d+]/g,'').length>5;
  return t||f.mail?R(`${f.nom}: ${[t&&f.tel,f.mail].filter(Boolean).join(', ')}.`,[...(t?[{t:'Call',url:'tel:'+f.tel.replace(/[^\d+]/g,'')}]:[]),...(f.mail?[{t:'Write an email',url:'mailto:'+encodeURI(f.mail)}]:[])],'speaking'):R(`I have no phone number or email for ${f.nom}.`,c.employe?[]:[{t:'Complete their card',fou:f.id}],'thinking')}
 if(/\b(?:when|(?:what|which) days?)\b.*\b(?:deliver\w*|com(?:e|es|ing)|visit\w*|arriv\w*)\b|\bdelivery days?\b/.test(s)){if(L.length>1)return lequel(L);return f.jour?R(`${f.nom}: ${f.jour}.`,[{t:'My orders',va:'commandes'}],'speaking'):R(`You haven’t noted when ${f.nom} delivers.`,c.employe?[]:[{t:'Complete their card',fou:f.id}],'thinking')}
 return null};

/* « hier », « samedi », « le 12 », « en novembre », « la semaine dernière » : toujours dans le passé */
const MS=['january','february','march','april','may','june','july','august','september','october','november','december'];
const quand=(s,auj)=>{let m;if(/\bday before yesterday\b/.test(s))return{d:plus(auj,-2)};if(/\btoday\b/.test(s))return{d:auj};if(/\byesterday\b/.test(s))return{d:plus(auj,-1)};
 const dj=s.match(RegExp('\\b(?:the )?(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ('+MS.join('|')+')\\b')),md=s.match(RegExp('\\b('+MS.join('|')+') (?:the )?(\\d{1,2})(?:st|nd|rd|th)?\\b')),sj=s.match(/\bthe (\d{1,2}|first)(?:st|nd|rd|th)?\b/)||s.match(/\b(\d{1,2})(?:st|nd|rd|th)\b/);if(m=dj||md&&[md[0],md[2],md[1]]||sj){const j=parseInt(m[1])||1;let[y,k]=auj.split('-').map(Number);if(m[2]){k=MS.indexOf(m[2])+1;if(`${y}-${p2(k)}-${p2(j)}`>auj)y--}else if(`${y}-${p2(k)}-${p2(j)}`>auj&&!--k){k=12;y--}const d=`${y}-${p2(k)}-${p2(j)}`;return iso(at(d))==d?{d}:null}
 if(/\b(?:last|previous) week\b/.test(s))return{s:-1};if(/\bthis week\b/.test(s))return{s:0};if(/\bthis month\b/.test(s))return{m:0};if(/\bthis year\b/.test(s))return{a:0};if(/\b(?:last|previous) year\b/.test(s))return{a:-1};
 if(/\b(?:last|previous) month\b/.test(s))return{m:-1};
 if(m=s.match(RegExp('\\b(?:in|for|of|during) ('+MS.join('|')+')\\b'))){const k=MS.indexOf(m[1])+1,y=+auj.slice(0,4)-(k>+auj.slice(5,7)?1:0);return{m:y+'-'+p2(k)}}
 if(m=s.match(RegExp('\\b('+JS.join('|')+')\\b(?!s)'))){const n=(at(auj).getDay()-JS.indexOf(m[1])+7)%7||7;return{d:plus(auj,-n)}}return null};
const jl=d=>at(d).toLocaleDateString(Region.loc,{weekday:'long',day:'numeric',month:'long'});

const TYPES=[[/\brent\b/,'loyer'],[/\b(?:electric\w*|gas|energy|power|water|utilities)\b/,'energie'],[/\b(?:wages?|salar(?:y|ies)|staff|payroll)\b/,'salaire'],[/\b(?:phones?|telephone|internet|broadband|mobile)\b/,'tel'],[/\binsurance\b/,'assur'],[/\b(?:tax\w*|rates)\b/,'impot'],[/\b(?:equipment|maintenance|repairs?)\b/,'materiel'],[/\b(?:transport|fuel|petrol|diesel|parking)\b/,'transport']];
const CAT=[[/\bmeats?\b/,'viande'],[/\b(?:drinks?|beverages?)\b/,'boisson'],[/\bgrocer(?:y|ies)\b|\bdry goods\b/,'epicerie'],[/\bpackaging\b/,'emballage'],[/\b(?:fresh|chilled) (?:food|products?|goods|produce)\b/,'viande']];
// la case « produits frais » porte le nom du métier : « combien en fromages » chez un fromager
const FRAIS_DU_METIER={'Fruit and veg':/\b(?:fruits?|veg(?:etables)?|produce)\b/,Cheese:/\bcheeses?\b/};
const ecartP=(x,y)=>{const p=Math.round((x-y)/y*100);return p?`${Math.abs(p)}% ${p>0?'more':'less'}`:'the same'};

const argent=(q,c)=>{const g=c.argent;if(!g?.auj)return null;const s=net(q),L=qui(s,g.chez),f=L[0],sorti=/\b(?:spen[dt]\w*|b(?:uy|ought)\w*|purchas\w*|pa(?:y|id)|costs?|bills?|invoices?|order\w*)\b/.test(s),combien=/\b(?:how (?:much|many)|what|total|amount|tell|give|show|my)\b/.test(s);
 /* un fournisseur */
 if(f&&!/\bprices?\b/.test(s)){const dois=/\b(?:owe\w*|to pay|unpaid|outstanding|overdue|late)\b/.test(s);if((dois||sorti||/\bhow much\b.*\b(?:from|at|to|with)\b/.test(s)||s.split(' ').length<=net(f.nom).split(' ').length+1)){if(L.length>1)return lequel(L);const B=[{t:'See their bills',chez:f.id},{t:'Their card',fou:f.id}];
  if(!f.n)return R(`You haven’t logged any bill from ${f.nom}.`,[V.ach,{t:'Their card',fou:f.id}],'thinking');
  if(dois)return f.du?R(`You still owe ${f.nom} ${eur(f.du)}, across ${pl(f.nDu,'bill')}.${f.retard?' It’s overdue.':f.avant?` To pay before ${f.avant}.`:''}`,B,f.retard?'warning':'results'):R(`You don’t owe ${f.nom} anything, going by what you’ve logged.`,B,'happy');
  return R(`${f.nom}: ${f.nMois?`${eur(f.mois)} this month (${pl(f.nMois,'bill')})`:'nothing this month'}, ${eur(f.total)} since the start.${f.du?` ${eur(f.du)} still to pay.`:''}`,B)}}
 if(/\bsuppliers?\b/.test(s)&&/\b(?:biggest|largest|main|top|most|rank\w*)\b/.test(s)&&!/\b(?:expensive|cheap\w*|prices?)\b/.test(s)||/\b(?:who|where|which supplier)\b.*\bspen[dt]\b.*\bmost\b/.test(s)){const M=g.chez.filter(x=>x.mois),T=(M.length?M:g.chez.filter(x=>x.total)).sort((a,b)=>M.length?b.mois-a.mois:b.total-a.total).slice(0,3);
  return T.length?R(`${M.length?'This month':'Since the start'}: ${T.map((x,i)=>`${i+1}. ${x.nom}, ${eur(M.length?x.mois:x.total)}`).join('; ')}.`,[{t:'See my suppliers',va:'fourn'}]):R('I can’t tell yet: log your purchases with their supplier.',[V.ach],'thinking')}
 /* les catégories d'achats */
 const cat=CAT.find(x=>x[0].test(s))?.[1]||(FRAIS_DU_METIER[c.metier?.frais]?.test(s)?'viande':undefined),K=g.categories;
 if(cat&&sorti&&!/\b(?:left|stock|prices?|remain\w*)\b/.test(s)||/\b(?:breakdown|split|(?:by|per) categor(?:y|ies)|which categor(?:y|ies))\b/.test(s)&&!/\bexpenses?\b/.test(s)){const B=[V.fact];if(!K)return R('This month’s bills aren’t sorted yet. Open a bill and pick what it is.',B,'thinking');
  if(cat){const x=K.L.find(y=>y.k==cat),nom=g.nomsCat[cat].toLowerCase();return R(x?`This month: ${eur(x.m)} on ${nom}, that’s ${x.pct}% of your purchases${K.n<K.sur?` sorted (${K.n} of ${K.sur} bills)`:''}.`:`No bill sorted under ${nom} this month.`,B)}
  return R(`This month: ${K.L.map(x=>`${x.n.toLowerCase()} ${x.pct}\u00a0%`).join(', ')}.${K.n<K.sur?` Based on ${K.n} sorted bills out of ${K.sur}.`:''}`,B)}
 /* les repères du bilan */
 if(/\baverage (?:spend|basket|order|sale|receipt|ticket|check|transaction)\b|\bhow much\b.*\bcustomers?\b.*\b(?:spend|pay|leave)\b|\bhow many (?:receipts?|tickets?|customers?|clients?|covers?|transactions?)\b/.test(s)){const k=g.ticket,nb=/\bhow many (?:receipts?|tickets?|customers?|clients?|covers?|transactions?)\b/.test(s);return k?R(nb?`${g.tickAuj?`Today: ${pl(g.tickAuj,'receipt')}. `:''}This month: ${pl(k.n,'receipt')} over ${pl(k.jours,'day')}, ${eur(k.m)} on average.`:`This month, a customer spends ${eur(k.m)} on average: ${pl(k.n,'receipt')} over ${pl(k.jours,'day')}.`,[V.voir]):R(g.tickets?'No number of receipts logged this month. Add it with your evening sales.':'I can work it out if you also log the day’s number of receipts. It’s on your till’s end-of-day report.',[g.tickets?V.rec:{t:'Track this figure',g:'tick'}],'thinking')}
 if(/\bfood ?cost\b|\bcost of (?:goods|sales|food)\b|\bcogs\b/.test(s)){const k=g.food,ff=c.metier?!!c.metier.cible:/fast/i.test(c.type);return k?R(`For every ${Region.sym}100 of sales, ${Region.sym}${k.pct} goes on goods.${ff?k.pct<35?' That’s good: under 35.':k.pct<=40?' One to watch: aim for under 35.':' That’s too high: aim for under 35.':''}${k.sur?'':' It’s an estimate, without a stock count.'}`,[V.voir],ff&&k.pct>40?'warning':'results'):R('I need your sales and your purchases for the month to work it out.',[V.rec,V.ach],'thinking')}
 if(/\bbreak ?-?even\b|\bhow much\b.*\b(?:need|have|left|must|more)\b.*\b(?:take|sell|make|earn|bring in)\b(?!.*\b(?:price|margin|stock)\b)/.test(s)){const k=g.seuil;return k?R(`To cover your costs, you need ${eur(k.m)} in sales this month. ${k.encore?`${eur(k.encore)} to go.`:'You’ve made it, well done.'} It’s an estimate.`,[V.voir],k.encore?'results':'success'):R('I need at least 7 days of sales, your purchases and your expenses to work it out.',[V.voir],'thinking')}
 if(/\b(?:vat|gst|sales tax)\b/.test(s)&&/\b(?:how much|owe|do i|pay|due|estim\w*|amount|my (?:vat|gst|sales tax))\b/.test(s)&&!/\b(?:how (?:do|can|to|does)|rates?|what(?:'s| is) (?:vat|gst|sales tax))\b/.test(s)){const k=g.tva;return k?R(k.m<0?`This month, you’ve paid ${eur(-k.m)} more ${Region.taxe} than you’ve collected. It’s an estimate.`:`About ${eur(k.m)} of ${Region.taxe} to pay for this month. It’s an estimate: for your return, check with your accountant.`,[V.voir]):R(`Give me your ${Region.taxe} rates first, and I’ll do the estimate.`,[{t:'Set my rates',va:'tva'}],'thinking')}
 /* meilleurs jours : huit dernières semaines, sans les jours fermés */
 if(/\b(?:best|busiest|strongest|quietest|slowest|worst|weakest|calmest)\b.*\bdays?\b|\b(?:which|what) days?\b.*\b(?:sell|busy|busiest|best|quiet\w*|make|earn|most|slow\w*)\b/.test(s)){const J={},d0=plus(g.auj,-56);for(const[d,m]of Object.entries(g.jours))if(d>=d0&&m>0)(J[at(d).getDay()]??=[]).push(m);const M=Object.entries(J).filter(x=>x[1].length>2).map(([k,x])=>[JS[k],x.reduce((a,b)=>a+b,0)/x.length]).sort((a,b)=>b[1]-a[1]);
  return M.length>3?R(`Your strongest day: ${maj(M[0][0])}, ${eur(M[0][1])} on average. The quietest: ${maj(M.at(-1)[0])}, ${eur(M.at(-1)[1])}. Based on your last 8 weeks.`,[V.voir]):R('I need a few more weeks of sales to tell you.',[V.rec],'thinking')}
 /* un type de dépense */
 const ty=TYPES.find(x=>x[0].test(s))?.[1];
 if(ty&&/\b(?:how much|total|spen[dt]\w*|costs?|pa(?:y|id))\b/.test(s)&&!/\bhow (?:do|can|to)\b/.test(s)&&(ty!='energie'||!/\bleft\b/.test(s))){const x=g.mois.parType.find(y=>y[0]==g.types[ty]),w=ty=='salaire'?g.salaires?.pct:null;return x?R(`${g.types[ty]}: ${eur(x[1])} this month${w!=null?`, that’s ${w}% of your sales`:''}.`,[{t:'See my expenses',va:'depenses'}]):R(`Nothing logged under “${g.types[ty]}” this month.`,[V.dep],'thinking')}
 /* un jour de la semaine en général : « combien je fais le samedi » */
 const jr=s.match(RegExp('\\b(?:(?:on )?an? (?:average |typical |normal )?('+JS.join('|')+')|('+JS.join('|')+')s)\\b'));if(jr&&/\b(?:do|make|take|earn|sales|takings)\b/.test(s)&&!/[£$€] ?\d|\d ?(?:[£$€]|euros?|pounds?|dollars?|quid)/.test(s)){const k=JS.indexOf(jr[1]||jr[2]),d0=plus(g.auj,-56),M=Object.entries(g.jours).filter(([d,m])=>d>=d0&&m>0&&at(d).getDay()==k).map(x=>x[1]);return M.length>1?R(`On ${maj(jr[1]||jr[2])}s, you make ${eur(M.reduce((a,b)=>a+b,0)/M.length)} on average, going by your last ${M.length}.`,[V.voir]):R(`I don’t have enough ${maj(jr[1]||jr[2])}s logged to tell you.`,[V.rec],'thinking')}
 /* un jour, une semaine, un mois ou une année */
 const t=quand(s,g.auj),rec=/\b(?:takings?|sales|took|taken|take|made|make|earn\w*|turnover|revenue|did (?:i|we) do|have (?:i|we) done)\b/.test(s);
 if(t&&(combien||/\b(?:takings?|sales)\b/.test(s))&&(rec||sorti)&&!/\b(?:sold|thr[eo]wn?|binned|wasted|lost)\b/.test(s)&&!/[£$€] ?\d|\d ?(?:[£$€]|euros?|pounds?|dollars?|quid)/.test(s)){
  if(t.m===0&&!rec)return null; // la réponse générale compare avec le mois d'avant
  if(t.d){if(!rec)return null;const m=g.jours[t.d],j=t.d==g.auj?'Today':maj(jl(t.d));return m==null?R(`${j}: sales not logged${t.d==g.auj?' yet':''}.`,[{t:'Log it',jour:t.d}],'thinking'):m?R(`${j}: ${eur(m)} in sales.`,[V.voir]):R(`${j}: you were closed.`,[V.voir])}
  const mo=typeof t.m=='string'?t.m:t.m!=null?iso(new Date(+g.auj.slice(0,4),+g.auj.slice(5,7)-1+t.m,1,12)).slice(0,7):null,an=+g.auj.slice(0,4)+(t.a||0);
  const k=t.s!=null?g.semaines[t.s?'avant':'cette']:mo?g.parMois[mo]:g.annees[t.a?'avant':'cette'],nom=t.s!=null?t.s?'Last week':'This week':mo==g.auj.slice(0,7)?'This month':mo?maj(at(mo+'-01').toLocaleDateString(Region.loc,{month:'long',...(mo.slice(0,4)!=g.auj.slice(0,4)?{year:'numeric'}:{})})):'In '+an;
  if(!k||!k.joursNotes&&!k.nbAchats&&!k.nbDepenses)return R(`${nom}: nothing logged.`,[V.voir],'thinking');
  if(sorti&&!rec)return R(`${nom}: ${eur(k.achats)} on goods and ${eur(k.depenses)} on expenses.`,[V.voir]);
  return R(`${nom}: ${k.joursNotes?`${eur(k.recettes)} in sales, over ${pl(k.joursNotes,'day')} logged`:'no sales logged'}.${k.resultat!=null&&t.s==null?` You have about ${k.resultat<0?'−\u00a0'+eur(-k.resultat):eur(k.resultat)} left, before tax.`:''}`,[V.voir])}
 if(/\b(?:better|worse|compar\w*|versus|vs|progress\w*|improv\w*|growing)\b/.test(s)&&!/\b(?:spen[dt]\w*|expenses?|prices?|suppliers?)\b/.test(s)&&(/\b(?:sales|takings?|turnover|revenue)\b|\b(?:last|previous) month\b/.test(s))){const m=g.mois,v=g.avant;return m.joursNotes&&v.joursNotes?R(`You’re at ${eur(m.recettes)} in sales, against ${eur(v.recettes)} up to ${g.avantJusque}: ${ecartP(m.recettes,v.recettes)}.${m.joursNotes!=v.joursNotes?` Careful: days logged so far: ${m.joursNotes}, against ${v.joursNotes}.`:''}`,[V.voir]):R('I’m missing some sales to compare the two months.',[V.rec],'thinking')}
 return null};
return{carnet,argent,qui,quand}})();
if(typeof module!='undefined')module.exports=Reponses;
