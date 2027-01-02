/* Les endroits où traduire ne suffit pas : dates, montants, pluriels, et le code qui dépend de la langue.
   [français exact, anglais, combien de fois (1 par défaut, '*' : partout)]. Si le français change, la fabrication s'arrête et montre la ligne. */
const fs = require('fs'), path = require('path');
const partout = [
  ["n=>n.toLocaleString('fr-FR',{style:'currency',currency:'EUR'})", 'n=>Region.eur(n)'], ["pl=(n,w)=>n.toLocaleString('fr-FR')+' '+w+(n>1?'s':'')", 'pl=Region.pl'], ["'fr-FR'", 'Region.loc'],
  [".replace('.',',')", ''], [".replace('.', ',')", ''], [".replace(/^1 /,'1er ')", ''], [".replace(' 1 ',' 1er ')", ''], ["'utilisé':'vendu'", "'used':'sold'"], ["'utilisé' : 'vendu'", "'used' : 'sold'"],
].map(x => [...x, '*']);

const R = {
  aide: [["'tablette')+' Android'", "'tablet')+' Android'"], [":'ordinateur'}", ":'computer'}"], ["'dans '+x[1]", "'in '+x[1]"], ['/^nivo-[0-9a-f]{10}$/', '/^nivoen-[0-9a-f]{10}$/'], ['k.slice(5)', 'k.slice(7)']],
  // le signe de la monnaie dans les menus : £ ou $ (dessins Lucide), € ailleurs
  icones: [["euro:'M4 10h12M4 14h9M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2'", "get euro(){return{GBP:'M18 7c0-5.333-8-5.333-8 0M10 7v14M6 21h12M6 13h10',USD:'M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6'}[Region.cur]||'M4 10h12M4 14h9M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2'}"]],
  app: [
    ["nom='Annuler'", "nom='Undo'"],
    ['<span>${esc(t)}</span><button>Annuler</button>', '<span>${esc(t)}</span><button>Undo</button>'],
    [".replace('€','')", '', '*'],
    ["replaceState(null,'','./')", "replaceState(null,'','./en')"],
    ['href="./en" hreflang="en" lang="en">English<', 'href="./" hreflang="fr" lang="fr">Français<'],
    // « My business » : la monnaie et l'ordre des dates
    ['</button>`).join(\'\')}</div><button class="p large">Enregistrer</button></form>', '</button>`).join(\'\')}</div><label id="mc">Currency</label><div class="duo men trois" role="group" aria-labelledby="mc">${Object.entries({GBP:\'£ Pound\',USD:\'$ Dollar\',EUR:\'€ Euro\'}).map(([k,t])=>`<button type="button" data-mo="${k}" aria-pressed="${Region.cur==k}">${t}</button>`).join(\'\')}</div><p class="s">Changing the currency doesn’t convert your amounts.</p><label id="mj">Dates</label><div class="duo men" role="group" aria-labelledby="mj">${[[\'dmy\',\'27/12/26\'],[\'mdy\',\'12/27/26\']].map(([k,t])=>`<button type="button" data-da="${k}" aria-pressed="${Region.us==(k==\'mdy\')}">${t}</button>`).join(\'\')}</div><button class="p large">Save</button></form>'],
    ['if(d.ty){presse(b);return}', "if(d.ty){presse(b);return}if(d.mo||d.da){b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x==b));return}"],
    ["S.a.type=sh.querySelector('[data-ty][aria-pressed=true]').dataset.ty;close();", "S.a.type=sh.querySelector('[data-ty][aria-pressed=true]').dataset.ty;{const q=k=>sh.querySelector(`[data-${k}][aria-pressed=true]`).dataset[k];if(q('mo')!=Region.cur)Region.monnaie(q('mo'));if((q('da')=='mdy')!=Region.us)Region.dates(q('da'))}close();"],
    ["String(v??'').replace(/[\\s\\u00a0\\u202f€]/g,'')", 'Region.nb(v)'],
    ["UNITES=['g','kg','ml','cl','L']", "UNITES=Region.us?['oz','lb','fl oz','pints','g','ml','L']:['g','kg','ml','L','pints'],TOUTES=['g','kg','ml','cl','L','oz','lb','fl oz','pints']"],
    ['(kg|g|ml|cl|l)$/i)', '(kg|g|ml|cl|l|fl oz|oz|lb|pints)$/i)'], ['u:UNITES.find(', 'u:TOUTES.find('], ["${UNITES.map(u=>`", "${(UNITES.includes(c.u)||!c.u?UNITES:[...UNITES,c.u]).map(u=>`"],
    ["ok.length?'traiter':'jeter'", "ok.length?'deal with':'throw away'"], ["dq>0?'plus':'moins'", "dq>0?'more':'fewer'"], ['S.ray[net(l.n)]=c.ry', 'S.ray[net(l.n)]=Metiers.stocke(c.ry)'],
    ["' inclus.'", "'.'"], ["${USE()}${m.q>1?'s':''}", '${USE()}'], ["$('hello').textContent='Bonjour'", "$('hello').textContent='Hello'"],
  ],
  argent: [
    ["String(v??'').replace(/[\\s\\u00a0\\u202f€]/g,'')", 'Region.nb(v)'], ["r=PROPRE.test(t)?", 'r=Mt.genre(t)||(PROPRE.test(t)?'], ['lire(c,TYPES_,TYPE_RE);', 'lire(c,TYPES_,TYPE_RE));'],
    ['if(S.ray[k]&&rayons(S).includes(S.ray[k]))return S.ray[k];', 'const y=Mt.local(S.ray[k]);if(y&&rayons(S).includes(y))return y;'], ['TX=[0,2.1,5.5,10,20]', "TX={includes:v=>typeof v=='number'&&v>=0&&v<=30}"],
    ['/[;"\\n]/', '/[,"\\n]/'], ["join(';')).join('\\r\\n')", "join(',')).join('\\r\\n')"], ["+' tickets'", "+' receipts'"], ["' le '+x.ech", "' by '+x.ech"],
  ],
  bureau: [
    ["${(u?x.q:x.v)>=2?'s':''}", ''],
    ["' noté'+(m.jours>1?'s':'')", "' logged'"], ["' noté'+(N.length>1?'s':'')+' à racheter'", "' added to reorder'"], ["?'environ '+", "?'about '+"], ["'utilises':'vends'", "'use':'sell'", 2],
    ["?'croissant':'décroissant'", "?'ascending':'descending'"], ["d<0?'moins':'plus'", "d<0?'less':'more'"], ["`du ${a.getDate()}${a.getMonth()==b.getMonth()?'':' '+a.toLocaleDateString('fr-FR',{month:'long'})} au ${b.getDate()} ${b.toLocaleDateString('fr-FR',{month:'long'})}`", "(Region.us?(m=>`${m(a)} ${a.getDate()} to ${a.getMonth()==b.getMonth()?'':m(b)+' '}${b.getDate()}`):(m=>`${a.getDate()}${a.getMonth()==b.getMonth()?'':' '+m(a)} to ${b.getDate()} ${m(b)}`))(x=>x.toLocaleDateString(Region.loc,{month:'long'}))"], ["${y.toLocaleString('fr-FR')} €", '${Region.sym+y.toLocaleString(Region.loc)}'], ["pages.dev'", "pages.dev/en'"],
  ],
  caisse: [
    ["s = bouts.length > 2 ? bouts.join('') : bouts.join('.');", "s = bouts.length > 2 || /^[-+]?\\d{1,3},\\d{3}$/.test(s) ? bouts.join('') : bouts.join('.');"],
    ['const mdy = !possible(jm) && possible(mj) || !bon(jm) && bon(mj);', 'const mdy = Region.us ? !(!possible(mj) && possible(jm) || !bon(mj) && bon(jm)) : !possible(jm) && possible(mj) || !bon(jm) && bon(mj);'], ['F.length > 0 && !mdy &&', 'F.length > 0 && mdy == Region.us &&'],
  ],
  cerveau: [
    ["u=='vendu'", "u=='sold'", '*'], ["'vends':'utilises'", "'sell':'use'"], [":'pareil'}", ":'the same'}"], ["'dans '+pl(x.jours", "'in '+pl(x.jours"], 
    ["x.nsauve>1||x.sauve>=2?'sauvés':'sauvé'", "'saved'"],
  ],
  compte: [['href="./en" hreflang="en" lang="en">English<', 'href="./" hreflang="fr" lang="fr">Français<'], ['href="donnees.html"', 'href="en-privacy.html"', 2], ["{email:mail,create_user:neuf}", "{email:mail,create_user:neuf,data:{lang:'en'}}"], ['ecrit(KV,{v,t:Date.now()})', "ecrit(KV,{v,t:Date.now(),l:'en'})"]],
  dateur: [
    ['decembre:12}', 'decembre:12,january:1,february:2,march:3,april:4,june:6,july:7,august:8,september:9,october:10,november:11,december:12}'],
    ['faux=`Le ${j}/${p2(m)} n’existe pas.`', 'faux=`${Region.jm(j,m)} doesn’t exist.`'], ['faux=`Le ${j}/${p2(m)}/${a} n’existe pas.`', 'faux=`${Region.jm(j,m,a)} doesn’t exist.`'],
    // aux États-Unis le mois est devant : 12/27/26. « 00 » à la place du jour : seulement le mois
    [' if(!s)return null;', ' const deux=(a,b,t)=>Region.us?b>31?mois(a,t):b&&pose(b,a):b<=12?pose(a,b):mois(a,t),trois=(a,b,y)=>!Region.us?pose(a,b,y):b?pose(b,a,y):mois(a,y);\n if(!s)return null;'],
    ['/(?:^|\\bfin )(20[2-9]\\d)$/', '/(?:^|\\bend (?:of )?)(20[2-9]\\d)$/'], ['if(b<=12)pose(a,b);else mois(a,b)', 'deux(a,b,b)'], ["if(c.slice(2,4)=='20')mois(a,c.slice(2))", "if(!Region.us&&c.slice(2,4)=='20')mois(a,c.slice(2))"], ['else pose(a,b,c.slice(4))}', 'else trois(a,b,c.slice(4))}'], ['if(c.length==8)pose(a,b,c.slice(4))', 'if(c.length==8)trois(a,b,c.slice(4))'],
    ["  prend(/(?:\\b(\\d{1,2})(?:er)?[ .\\/-]*)?", "  prend(/(?:^|[a-z:,]\\s+)\\b([a-z]{3,9})\\.? (\\d{1,2})(?:st|nd|rd|th)?,? (20\\d\\d|\\d\\d)\\b/g,(m,j,a)=>{if(MO[m])pose(+j,MO[m],a)});\n  const u=Region.us&&!L.length&&s.match(/^([a-z]{3,9})\\.? (\\d{1,2})(?:st|nd|rd|th)?$/);if(u&&MO[u[1]]&&(!plausible(2000+ +u[2])||/[a-z]$/.test(s))){pose(+u[2],MO[u[1]]);return L[0]||{mal:faux}}if(u&&MO[u[1]])return{mal:'Is that a day or a year? Type the full date, for example 12/27/26.'};\n  prend(/(?:\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)?[ .\\/-]*)?"],
    ['pose(+j,+m,a);return v', 'trois(+j,+m,a);return v'], ['+b<=12?pose(+a,+b):mois(+a,b)', 'deux(+a,+b,b)'],
    ["if(/^[4-9]/.test(d))d='0'+d", "if((Region.us?/^[3-9]/:/^[4-9]/).test(d))d='0'+d"], ["d.slice(2,4)=='20'&&+d.slice(0,2)<=12?", "!Region.us&&d.slice(2,4)=='20'&&+d.slice(0,2)<=12?"],
    ["fin?e.slice(5,7)+'/'+e.slice(0,4):e.slice(8)+'/'+e.slice(5,7)+'/'+e.slice(2,4)", "fin?Region.us?e.slice(5,7)+'/00/'+e.slice(2,4):e.slice(5,7)+'/'+e.slice(0,4):Region.jm(e.slice(8),e.slice(5,7),e.slice(2,4))"],
    ["AIDE='Pas de jour écrit ? Tape le mois : 03/2027.'", "AIDE=Region.us?'No day on it? Type 00 for the day: 03/00/27.':'No day on it? Type the month: 03/2027.'"],
  ],
  demo: [["P = 'demo:'", "P = 'demo-en:'"], ["'demo-' + n", "'demo-en-' + n"], ["location.replace('./decouvrir')", "location.replace('./discover')"], ["j: 'mardi'", "j: 'Tuesday'"], ["j: 'jeudi'", "j: 'Thursday'", 2], ["'demo-nivo-photos'", "'demo-en-nivo-photos'"]],
  // les fiches de plats : onces et livres aux États-Unis, grammes et kilos ailleurs. La base garde toujours des grammes et des millilitres
  fiches: [
    ["pint: ['ml', 568] }", "get pint() { return ['ml', Region.us ? 473 : 568]; } }"], ['const PU = { g: 1, ml: 1 };', 'const PU = { get g() { return Region.us ? 28.35 : 1; }, get ml() { return Region.us ? 29.57 : 1; } };'],
    ["const gramme = (m, q) => m == 'g' ? (q >= 1000 ? N(q / 1000) + ' kg' : N(q) + ' g') : q >= 1000 ? N(q / 1000) + ' L' : N(q) + ' ml';", "const gramme = (m, q) => Region.us ? N(Math.round(q / PU[m] * 10) / 10) + (m == 'g' ? ' oz' : ' fl oz') : m == 'g' ? (q >= 1000 ? N(q / 1000) + ' kg' : N(q) + ' g') : q >= 1000 ? N(q / 1000) + ' L' : N(q) + ' ml';"],
    ["g: 'Combien de grammes\u00a0?', ml: 'Combien de millilitres\u00a0?',", "get g() { return Region.us ? 'How many ounces?' : 'How many grams?'; }, get ml() { return Region.us ? 'How many fluid ounces?' : 'How many millilitres?'; },"],
    ["g: 'En grammes', ml: 'En millilitres',", "get g() { return Region.us ? 'In ounces' : 'In grams'; }, get ml() { return Region.us ? 'In fluid ounces' : 'In millilitres'; },"],
    ["{ g: 'Ex.\u00a0: 80', ml: 'Ex.\u00a0: 30',", "{ g: 'e.g. ' + (Region.us ? 3 : 80), ml: 'e.g. ' + (Region.us ? 1 : 30),"], ["({ g: '80', ml: '30',", "({ g: Region.us ? '3' : '80', ml: Region.us ? '1' : '30',"],
  ],
  // la carte du jour de chaque métier : montants et pluriels
  geste: [
    ["const eur = n => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }), pl = (n, w) => n.toLocaleString('fr-FR') + ' ' + w + (n > 1 ? 's' : '');", 'const eur = n => Region.eur(n), pl = (n, w) => Region.pl(n, w);'], ["toLocaleString('fr-FR')", 'toLocaleString(Region.loc)', 2],
    ["|brulee|pudding|patisserie|dessert/", "|brulee|pudding|pastr|tart|dessert/"],
  ],
  // les noms et les poids viennent de la base française : « 1,5 L » → « 1.5 L », « 33 cl » → « 330 ml », « lot de 6 » → « x6 »
  produits: [
    ["return{n,v:v||'',u:u||'',m:", "return{n:n.replace(/ lot de (\\d+)$/,' x$1').replace(/^Eau (\\S+)$/,'$1 water'),...Region.poids(v,u),m:"],
    ["fetch('/relais/produit/'+c,", "fetch('/relais/produit/'+c+'?l=en',"], ["v:String(p.v||''),u:String(p.u||''),m:''", "...Region.poids(p.v,p.u),m:''"],
  ],
  gestion: [
    ["jma=d=>d.slice(8)+'/'+d.slice(5,7)+'/'+d.slice(0,4)", 'jma=Region.jma'],
    ['placeholder="0,00 €"', 'placeholder="${Region.px(\'0.00\')}"', 3],
    ["mo?'par rapport à '+nomMois(mo-1):'par rapport au '+fd(", "mo?'compared with '+nomMois(mo-1):'compared with '+fd("], ["'Pareil '+vers().replace('par rapport à','qu’en').replace('par rapport au','que le')", "'Same '+vers().replace('compared with','as')"], ["`:'pareil'", "`:'same'"], ["'Pareil'+fin.replace(/par rapport (?:à|au) /,'que ')", "'Same'+fin.replace('compared with ','as ')"],
    ["'avant le '+", "'before '+", 2], ["'À payer avant le '+", "'To pay before '+"], ["return'Du '+(a.slice(0,7)==b.slice(0,7)?jm(a):fd(a))+' au '+fd(b)", "return(!Region.us&&a.slice(0,7)==b.slice(0,7)?jm(a):fd(a))+' to '+fd(b)"], ["at(d).getDate()==1?'1er':", ''],
    ["'mois':'jour ouvert'", "'month':'open day'"], ["'Le '+(r.j==1?'1er':r.j)+' du mois'", "'On the '+Region.ord(r.j)"], ["'Noté tout seul le '+(x.j==1?'1er':x.j)+' de chaque mois.'", "'Logged automatically on the '+Region.ord(x.j)+' of each month.'"], ["?'chaque mois'", "?'every month'"], ["?'hier'", "?'yesterday'"],
    ["'Recette du '+(x.d==now()?'jour':fd(x.d))", "(x.d==now()?'Today’s sales':'Sales for '+fd(x.d))", 2], ["' noté'+(t.jours>1?'s':'')", "' logged'"], ["' complété'+(Object.values(x.v).filter(v=>v.trim()).length>1?'s':'')", "' completed'"], ["' corrigé'+(E.length>1?'s':'')", "' corrected'"],
    ["const TX=[[0,'Aucune'],[5.5,'5,5\u00a0%'],[10,'10\u00a0%'],[20,'20\u00a0%']];", ''], ["<label>Sur tes ventes</label>${chips(TX,x.v,'data-tv')}", '<label for="tvv">On your sales (%)</label><input id="tvv" data-x="v" inputmode="decimal" maxlength="5" autocomplete="off" placeholder="${Region.tauxEx}" value="${x.v||\'\'}">'],
    ["<label>Sur ta marchandise</label>${chips(TX,x.a,'data-ta')}", '<label for="tva">On your goods (%)</label><input id="tva" data-x="a" inputmode="decimal" maxlength="5" autocomplete="off" placeholder="0" value="${x.a||\'\'}">'],
    ["if(g=='tva')s.tva=x.v||x.a?{v:x.v,a:x.a}:null;", "if(g=='tva'){const T=v=>{const t=Region.nb(v);return!t?0:/^\\d{1,2}(\\.\\d{1,3})?$/.test(t)&&+t<=30?+t:null},v=T(x.v),a=T(x.a);if(v==null||a==null)return faux('The rate isn’t clear. Enter for example '+Region.tauxEx+'.');s.tva=v||a?{v,a}:null}"],
  ],
  installe: [["pages.dev/'", "pages.dev/en'"], [".register('sw.js')", ".register('sw-en.js',{scope:'./en'})"], [":'ton ordinateur'", ":'your computer'"]],
  liaison: [['ecrit(KR, { f, s, v, t: Date.now() })', "ecrit(KR, { f, s, v, t: Date.now(), l: 'en' })"], ["'carte '", "'card '"], ["'autre '", "'other '"], ["' h du matin'", "' am'"]],
  releve: [
    ["jma=d=>d.slice(8)+'/'+d.slice(5,7)+'/'+d.slice(0,4)", 'jma=Region.jma'], ["(n,s=' ')", "(n,s=',')"], ["+','+b}", "+'.'+b}"], ["eu=n=>fr(n)+' €'", "eu=n=>fr(n).replace(/^-?/,x=>x+Region.sym)"], ['/[;"\\n]/', '/[,"\\n]/'], ["join(';')).join('\\r\\n')", "join(',')).join('\\r\\n')"],
    ['/Lang(fr-FR)', '/Lang(en)'], ["+' (suite)'", "+' (continued)'"], ["+' tickets'", "+' receipts'"], ["'n° '+", "'no. '+"], ["' avant le '+", "' before '+"],
  ],
  reponses: [
    ["pl=(n,w)=>n.toLocaleString('fr-FR')+' '+w+(n>1?'s':'')", 'pl=Region.pl'], ["JS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi']", "JS=['sunday','monday','tuesday','wednesday','thursday','friday','saturday']"], ["MS=['janvier','fevrier','mars','avril','mai','juin','juillet','aout','septembre','octobre','novembre','decembre']", "MS=['january','february','march','april','may','june','july','august','september','october','november','december']"],
    ['pour ${JS[j]}.', 'pour ${maj(JS[j])}.', 0], ['`Personne de noté pour ${JS[j]}.`', '`Nobody listed for ${maj(JS[j])}.`'],
    ["if(m=s.match(RegExp('\\\\b(?:le|du) (\\\\d{1,2}|premier|1er)(?: ('+MS.join('|')+'))?\\\\b(?! ?(?:€|euros?|%))')))", "const dj=s.match(RegExp('\\\\b(?:the )?(\\\\d{1,2})(?:st|nd|rd|th)?(?: of)? ('+MS.join('|')+')\\\\b')),md=s.match(RegExp('\\\\b('+MS.join('|')+') (?:the )?(\\\\d{1,2})(?:st|nd|rd|th)?\\\\b')),sj=s.match(/\\bthe (\\d{1,2}|first)(?:st|nd|rd|th)?\\b/)||s.match(/\\b(\\d{1,2})(?:st|nd|rd|th)\\b/);if(m=dj||md&&[md[0],md[2],md[1]]||sj)"],
    ["'\\\\b(?:en|de|du mois de|d\\'|mois de) ?('", "'\\\\b(?:in|for|of|during) ('"], ["'\\\\bles? ('+JS.join('|')+')s?\\\\b(?! (?:dernier|passe|\\\\d))'", "'\\\\b(?:(?:on )?an? (?:average |typical |normal )?('+JS.join('|')+')|('+JS.join('|')+')s)\\\\b'"],
    ['JS.indexOf(jr[1])', 'JS.indexOf(jr[1]||jr[2])'], ['Le ${jr[1]}, tu', 'Le ${maj(jr[1]||jr[2])}, tu', 0], ['jr[1]', 'maj(jr[1]||jr[2])', '*'], ['M[0][0]', 'maj(M[0][0])'], ['M.at(-1)[0]', 'maj(M.at(-1)[0])'],
    ["t.d==g.auj?'encore ':''", "t.d==g.auj?' yet':''"], ["p>0?'plus':'moins'", "p>0?'more':'less'"], ["`:'pareil'};", "`:'the same'};"], ['Fromages:/\\bfromages?\\b/', 'Cheese:/\\bcheeses?\\b/'],
    
  ],
  savoir: [["(ff(c)?'steaks':'laits')", "(ff(c)?'patties':'milks')"], ["produit${c.aTraiter.length>1?'s':''} à voir", "produit${c.aTraiter.length>1?'s':''} à voir"], ["'utilisée':'vendue'", "'used':'sold'"]],
  ventes: [["s_ = n => n > 1 ? 's' : ''", "s_ = () => ''"]],
  // la page de présentation : ses captures à elle, et la place de ses boutons (NIVO_LANGUE=en node outils/vitrine/images.js)
  site: [['[9.49, 33.42, 36.46, 5.92]', '[9.49, 33.49, 21.92, 5.92]'], ['[9.49, 39.34, 31.81, 5.92]', '[9.49, 39.41, 30.2, 5.92]', 3]],
  serie: [['${mot(total())} ?<', '${mot(total())}?<']],
  voix: [], leo: [["'Léo'", "'Leo'", '*']],
};
// Leo : les expressions qui reconnaissent les questions
for (const l of fs.readFileSync(path.join(__dirname, 'questions.txt'), 'utf8').split('\n')) if (l && l[0] != '#') { const [f, a, b] = l.split('\t'); R[f].push([a, b, '*']); }
for (const k in R) R[k] = R[k].filter(x => x[2] !== 0 && x[0] != x[1]);
const tete = () => [['<html lang="fr">', '<html lang="en">']];
const appli = [['<script defer src="icones.js"></script>', '<script defer src="en/region.js"></script><script defer src="icones.js"></script>'], [/<script defer src="([a-z]+\.js)">/g, '<script defer src="en/$1">']];
module.exports = { ...R, partout, copie: ['icones', 'serveur', 'leo'], pages: [
  ['index.html', 'en.html', [...tete(), ['<link rel="manifest" href="manifest.webmanifest">', '<link rel="manifest" href="en.webmanifest">'], ...appli]],
  ['donnees.html', 'en-privacy.html', [...tete(), ['href="./"', 'href="./en"']]],
  ['decouvrir.html', 'discover.html', [...tete(), ['hreflang="fr" href="https://irbah.pages.dev/decouvrir"', 'hreflang="fr" href="FRANCE"'], ['/decouvrir"', '/discover"', '*'], ['"FRANCE"', '"https://irbah.pages.dev/decouvrir"'], ['content="fr_FR"', 'content="en_GB"'], ["href=\"./discover\" hreflang=\"en\" lang=\"en\"", "href=\"./FR\" hreflang=\"fr\" lang=\"fr\""], ['href="./"', 'href="./en"', '*'], ['./FR', './decouvrir'], ['./histoire', './story', '*'], ['donnees.html', 'en-privacy.html', '*'],
    ['pages.dev/","description":"L’application de gestion des commerces alimentaires, du stock aux finances."', 'pages.dev/en","description":"The app for running a small food shop, from stock to money."'], ['Navigateur web', 'Web browser'], ['"inLanguage":"fr"', '"inLanguage":"en"'], ['Gratuit pendant la phase d’essai"', 'Free during the trial phase"'],
    ['--x:9.5;--y:33.4;--w:36.5;--k:5.9', '--x:9.49;--y:33.49;--w:21.92;--k:5.92'], [/vitrine\/(?!inter|site|store|feuillage)/g, 'vitrine/en/'], ['vitrine/site.js', 'vitrine/site-en.js'], ['Irbah%20%3A%20une%20question', 'Irbah%3A%20a%20question']]],
  ['histoire.html', 'story.html', [...tete(), ['hreflang="fr" href="https://irbah.pages.dev/histoire"', 'hreflang="fr" href="FRANCE"'], ['pages.dev/histoire"', 'pages.dev/story"', '*'], ['"FRANCE"', '"https://irbah.pages.dev/histoire"'], ['content="fr_FR"', 'content="en_GB"'], ['href="./story" hreflang="en" lang="en"', 'href="./FR" hreflang="fr" lang="fr"'], ['href="./"', 'href="./en"', '*'], ['./histoire', './story', '*'], ['./decouvrir', './discover', '*'], ['./FR', './histoire'], ['donnees.html', 'en-privacy.html'],
    ['vitrine/partage.jpg', 'vitrine/en/partage.jpg'], ['vitrine/site.js', 'vitrine/site-en.js'], ['Irbah%20%3A%20une%20question', 'Irbah%3A%20a%20question']]],
  ['demo.html', 'try.html', [['<html lang="fr">', '<html lang="en">'], ['<script defer src="metiers.js?demo">', '<script defer src="en/metiers.js?demo">'], ['<script defer src="demo.js?demo" data-suite="', '<script defer src="en/demo.js?demo" data-suite="en/region.js '], [/ ([a-z]+\.js)(?=[ "])/g, ' en/$1'], ['href="./demo"', 'href="./try"'], ['href="./demo?exemple=', 'href="./try?exemple=', 10], ['href="./decouvrir"', 'href="./discover"'], ['<a href="./">', '<a href="./en">'], ['fabriqué par outils/version.js à partir de index.html', 'fabriqué par outils/version.js']]],
] };
