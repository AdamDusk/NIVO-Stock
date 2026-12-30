// à lancer avant chaque mise en ligne : node outils/version.js → fabrique sw.js avec la liste des fichiers et un numéro de version
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..'),{fabrique}=require('./anglais.js');
const F=['index.html','donnees.html','manifest.webmanifest',...fs.readdirSync(R).filter(f=>/\.js$/.test(f)&&!/^(sw|demo)/.test(f)),...['img','icones','lecteur','polices'].flatMap(d=>fs.readdirSync(path.join(R,d)).filter(f=>f!='LICENCE.txt'&&f!='secours.js').map(f=>d+'/'+f)),'base/marques.js','base/table.js','base/mots.js','base/courants.js','base/connues.js'].sort();
// l'appli n'a le droit de parler qu'à elle-même et à la base écrite dans serveur.js
const url=/url:'([^']*)'/.exec(fs.readFileSync(path.join(R,'serveur.js'),'utf8'))[1],I=path.join(R,'index.html'),page=fs.readFileSync(I,'utf8'),juste=page.replace(/connect-src [^;]*;/,"connect-src 'self' blob:"+(url?' '+new URL(url).origin:'')+';');
if(/sb_secret_|service_role'|eyJ[\w-]{20}/.test(fs.readFileSync(path.join(R,'serveur.js'),'utf8'))){console.log('RATÉ : clé interdite dans serveur.js');process.exit(1)}
// le relais (Cloudflare) vérifie les comptes dans la même base que l'appli, et son réglage ne contient aucun secret
const wr=fs.readFileSync(path.join(R,'wrangler.jsonc'),'utf8'),cle=/cle:'([^']*)'/.exec(fs.readFileSync(path.join(R,'serveur.js'),'utf8'))[1];
if(!wr.includes(`"SUPABASE_URL": "${url}"`)||!wr.includes(`"SUPABASE_CLE": "${cle}"`)||/"(SUMUP|SQUARE|ZETTLE)_\w+"\s*:|sb_secret_|eyJ[\w-]{20}/.test(wr)){console.log('RATÉ : wrangler.jsonc ne va pas avec serveur.js');process.exit(1)}
if(juste!=page){if(process.argv[2]=='verifie'){console.log('RATÉ : relance node outils/version.js');process.exit(1)}fs.writeFileSync(I,juste)}
// la démonstration : la même page, sans la base (demo.js à la place de serveur.js), et une ligne en haut qui dit que c'en est une
let demo=juste;const change=(a,b)=>{if(demo.split(a).length!=2){console.log('RATÉ : demo.html,',a);process.exit(1)}demo=demo.replace(a,()=>b)};
change('<title>IRBAH</title>','<title>IRBAH, la démonstration</title>\n<meta property="og:title" content="IRBAH, la démonstration"><meta property="og:description" content="L’application, sans compte, avec un commerce d’exemple."><meta property="og:image" content="https://nivo-stock.nivocorporation.workers.dev/vitrine/partage.jpg">');
change(/connect-src [^;]*;/,"connect-src 'self' blob:;");change('<link rel="manifest" href="manifest.webmanifest">','');
change('</style></head><body>',`
/* la démonstration */
:root{--top:calc(env(safe-area-inset-top,0px) + 49px)}#demo{position:fixed;z-index:30;top:0;left:0;right:0;height:var(--top);padding:env(safe-area-inset-top,0px) 16px 0;display:flex;align-items:center;justify-content:space-between;gap:16px;background:var(--g1);border-bottom:1px solid var(--line);color:var(--soft);white-space:nowrap}#demo a{display:flex;align-items:center;min-height:48px;color:var(--vif);font-weight:600;text-decoration:none}@media(max-width:559px){#demo span span{display:none}}[data-v="installer"],[data-do="installer"]{display:none!important}
#panne{position:fixed;z-index:29;inset:40% 24px auto;margin:0;text-align:center;animation:panne 0s 12s both}#panne a{display:inline-flex;align-items:center;min-height:48px;color:var(--vif);font-weight:600}#panne.vu{animation:none}@keyframes panne{from{visibility:hidden}}
</style></head><body>
<div id="demo"><span>Démonstration<span>, avec un commerce d’exemple</span></span><a href="./">Créer mon compte</a></div><p id="panne" role="status">La démonstration n’a pas pu s’ouvrir.<br><a href="./demo">Réessayer</a></p>`);
// demo.js est seul dans la page : c'est lui qui charge la suite, une fois la mémoire à part en place. S'il manque, rien d'autre ne tourne
const suite=[...demo.matchAll(/<script defer src="([^"]+)"><\/script>/g)].map(x=>x[1]).filter(f=>f!='serveur.js');if(suite.length<20||!demo.includes('serveur.js')){console.log('RATÉ : demo.html, scripts');process.exit(1)}
demo=demo.replace(/(<script defer src="[^"]+"><\/script>)+/,`<script defer src="demo.js?demo" data-suite="${suite.join(' ')}"></script>`).replace('<!DOCTYPE html>','<!DOCTYPE html>\n<!-- fabriqué par outils/version.js à partir de index.html : ne pas modifier à la main -->');
// l'anglais : les mêmes fichiers, traduits. Une phrase sans traduction arrête tout ici
const{S:EN,manque}=fabrique(demo);if(manque.length){console.log('RATÉ : textes sans anglais (outils/anglais/)\n'+[...new Set(manque.map(m=>m.join(' | ')))].slice(0,40).join('\n'));process.exit(1)}
// un programme hors connexion par langue, chacun avec sa liste de fichiers et son numéro
const src=fs.readFileSync(path.join(R,'sw.src.js'),'utf8'),lu=f=>f in EN?EN[f]:fs.readFileSync(path.join(R,f)),FEN=['en.html','en-privacy.html','en.webmanifest',...Object.keys(EN).filter(f=>/^en\/.*\.js$/.test(f)&&f!='en/demo.js'),...F.filter(f=>f.includes('/'))].sort();
const hors=(F,nom,accueil,page,donnees,ailleurs)=>{const h=require('crypto').createHash('sha256');for(const f of F)h.update(f).update(lu(f));h.update(src);const v=h.digest('hex').slice(0,10),L=[accueil,...F.filter(f=>f!=page)];const out=src.replaceAll('@@NOM@@',nom).replace('@@VERSION@@',v).replace('@@FICHIERS@@',()=>JSON.stringify(L)).replaceAll('@@DONNEES@@',donnees).replaceAll('@@ACCUEIL@@',accueil).replace('@@AILLEURS@@',()=>ailleurs);if(/@@/.test(out))throw Error('sw.src.js : un mot @@…@@ est resté');return{v,L,out}};
const fr=hors(F,'nivo','./','index.html','donnees','/\\/(decouvrir|demo|discover|try|en|en-privacy)(\\.html)?$|\\/en\\/|\\/(en\\.webmanifest|sw-en\\.js)$/'),en=hors(FEN,'nivoen','./en','en.html','en-privacy','/\\/(discover|try)(\\.html)?$/');
const{v,L}=fr,SORTIES={'sw.js':fr.out,'sw-en.js':en.out,'demo.html':demo,...EN};
if(process.argv[2]=='verifie'){const faux=Object.keys(SORTIES).filter(f=>!fs.existsSync(path.join(R,f))||fs.readFileSync(path.join(R,f),'utf8')!=SORTIES[f]),ok=!faux.length;console.log(ok?'version à jour':'RATÉ : relance node outils/version.js');process.exit(ok?0:1)}
fs.mkdirSync(path.join(R,'en'),{recursive:true});for(const f in SORTIES)fs.writeFileSync(path.join(R,f),SORTIES[f]);console.log('version',v,'(anglais '+en.v+')',L.length+' fichiers,',Math.round(F.reduce((n,f)=>n+fs.statSync(path.join(R,f)).size,0)/1024)+' Ko');
