// à lancer avant chaque mise en ligne : node outils/version.js → fabrique sw.js avec la liste des fichiers et un numéro de version
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..');
const F=['index.html','donnees.html','manifest.webmanifest',...fs.readdirSync(R).filter(f=>/\.js$/.test(f)&&!/^sw/.test(f)),...['img','icones','lecteur','polices'].flatMap(d=>fs.readdirSync(path.join(R,d)).filter(f=>f!='LICENCE.txt'&&f!='secours.js').map(f=>d+'/'+f)),'base/marques.js','base/table.js','base/mots.js','base/courants.js','base/connues.js'].sort();
// l'appli n'a le droit de parler qu'à elle-même et à la base écrite dans serveur.js
const url=/url:'([^']*)'/.exec(fs.readFileSync(path.join(R,'serveur.js'),'utf8'))[1],I=path.join(R,'index.html'),page=fs.readFileSync(I,'utf8'),juste=page.replace(/connect-src [^;]*;/,"connect-src 'self' blob:"+(url?' '+new URL(url).origin:'')+';');
if(/sb_secret_|service_role'|eyJ[\w-]{20}/.test(fs.readFileSync(path.join(R,'serveur.js'),'utf8'))){console.log('RATÉ : clé interdite dans serveur.js');process.exit(1)}
// le relais (Cloudflare) vérifie les comptes dans la même base que l'appli, et son réglage ne contient aucun secret
const wr=fs.readFileSync(path.join(R,'wrangler.jsonc'),'utf8'),cle=/cle:'([^']*)'/.exec(fs.readFileSync(path.join(R,'serveur.js'),'utf8'))[1];
if(!wr.includes(`"SUPABASE_URL": "${url}"`)||!wr.includes(`"SUPABASE_CLE": "${cle}"`)||/"(SUMUP|SQUARE|ZETTLE)_\w+"\s*:|sb_secret_|eyJ[\w-]{20}/.test(wr)){console.log('RATÉ : wrangler.jsonc ne va pas avec serveur.js');process.exit(1)}
if(juste!=page){if(process.argv[2]=='verifie'){console.log('RATÉ : relance node outils/version.js');process.exit(1)}fs.writeFileSync(I,juste)}
const h=require('crypto').createHash('sha256');for(const f of F)h.update(f).update(fs.readFileSync(path.join(R,f)));const s=fs.readFileSync(path.join(R,'sw.src.js'),'utf8');h.update(s);
const v=h.digest('hex').slice(0,10),L=['./',...F.filter(f=>f!='index.html')];
const out=s.replace('@@VERSION@@',v).replace('@@FICHIERS@@',JSON.stringify(L)),a=path.join(R,'sw.js');
if(process.argv[2]=='verifie'){const ok=fs.existsSync(a)&&fs.readFileSync(a,'utf8')==out;console.log(ok?'version à jour':'RATÉ : relance node outils/version.js');process.exit(ok?0:1)}
fs.writeFileSync(a,out);console.log('version',v,L.length+' fichiers,',Math.round(F.reduce((n,f)=>n+fs.statSync(path.join(R,f)).size,0)/1024)+' Ko');
