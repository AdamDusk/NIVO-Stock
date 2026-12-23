/* Reconnaître un produit, sans IA. Données : Open Food Facts (licence ODbL), fabriquées par outils/produits.py.
   Produits.chercher(code) -> {n,v,u,m} (nom, poids, unité, mention probable DLC/DDM) ou null si inconnu ; erreur si la base ne se charge pas.
   Produits.marque(code)   -> marque probable d'un code inconnu, d'après le début du code.
   Produits.proches(texte) -> jusqu'à 4 produits courants dont le nom ressemble. */
const Produits=(()=>{
const FICHIERS=61,lus={},textes={};
const recu=(k,t)=>{textes[k]=t};
const script=u=>new Promise((ok,non)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>{s.remove();non(Error('base'))};document.head.append(s)});
const degonfle=async b=>{const u=Uint8Array.from(atob(b),c=>c.charCodeAt(0));
 if(globalThis.DecompressionStream)try{return await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text()}catch{}
 if(!globalThis.fflate)await script('lecteur/fflate.js');return new TextDecoder().decode(fflate.gunzipSync(u))};
const bloc=k=>lus[k]??=(async()=>{await script('produits/'+k+'.js');if(!(k in textes))throw Error('base');const t='\n'+await degonfle(textes[k]);delete textes[k];return t})().catch(e=>{delete lus[k];throw e});
const lire=l=>{const[,n,v,u,m]=l.split('\t');return{n,v:v||'',u:u||'',m:{P:'DDM',L:'DLC'}[m]||''}};
const ligne=(t,c)=>{const i=t.indexOf('\n'+c+'\t');return i<0?null:t.slice(i+1,t.indexOf('\n',i+1)<0?undefined:t.indexOf('\n',i+1))};
// un code maison (2…) ne veut rien dire hors du magasin qui l'a imprimé
const maison=c=>c.length==13&&c[0]=='2';
const chercher=async c=>{if(maison(c))return null;const l=ligne(await bloc(+c%FICHIERS),c);return l?lire(l):null};
const marque=async c=>{if(c.length!=13||maison(c))return'';const t=await bloc('marques');for(let n=10;n>6;n--){const l=ligne(t,c.slice(0,n));if(l)return l.split('\t')[1]}return''};
const net=s=>s.toLowerCase().replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
let L;const proches=async(q,max=4)=>{const w=net(q).split(' ').filter(x=>!/^(l|de|du|la|le|les|d|eau)$/.test(x)||net(q)=='eau');if(!w.length||w.join('').length<3)return[];
 L??=(await bloc('noms')).split('\n').filter(Boolean).map(l=>{const p=lire(l);return{...p,k:' '+net(p.n+' '+p.v+' '+p.u)}});
 const R=[];for(const p of L)if(w.every(x=>p.k.includes(' '+x))){R.push(p);if(R.length>=max)break}return R};
return{chercher,marque,proches,recu}})();
