// IRBAH en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* Reconnaître un produit, sans IA. Données : Open Food Facts et ses bases sœurs, hygiène, maison, animaux (licence ODbL), fabriquées par outils/produits.py puis outils/mots.js.
   Produits.chercher(code) -> {n,v,u,m} (nom, poids, unité, mention probable DLC/DDM) ou null si inconnu ; erreur si la base ne se charge pas.
   Produits.enLigne(code)  -> pareil, mais dans la base mondiale telle qu'elle est aujourd'hui : pour un produit trop récent pour être installé ici.
                              null si elle ne le connaît pas, sans internet, sans compte, ou après 5 secondes. Jamais d'erreur, jamais de mention devinée.
   Produits.marque(code)   -> marque probable d'un code inconnu, d'après le début du code.
   Produits.reconnait(nom) -> la marque écrite dans ce nom, ou '' (après Produits.pret()).
   Produits.proches(texte) -> les produits dont le nom ressemble, les plus simples et les plus courants d'abord. Une faute de frappe est corrigée.
   Produits.mention(texte) -> mention probable (DLC/DDM) si la plupart des produits qui ressemblent en ont une et que c'est toujours la même, sinon ''. */
const Produits=(()=>{
const FICHIERS=211,lus={},textes={};
const recu=(k,t)=>{textes[k]=t};
const script=u=>new Promise((ok,non)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>{s.remove();non(Error('base'))};document.head.append(s)});
const degonfle=async b=>{const u=Uint8Array.from(atob(b),c=>c.charCodeAt(0));
 if(globalThis.DecompressionStream)try{return await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text()}catch{}
 if(!globalThis.fflate)await script('lecteur/fflate.js');return new TextDecoder().decode(fflate.gunzipSync(u))};
let source=async k=>{await script('base/'+k+'.js');if(!(k in textes))throw Error('base');const t=await degonfle(textes[k]);delete textes[k];return'\n'+t};
const bloc=k=>lus[k]??=source(k).catch(e=>{delete lus[k];throw e});
const lire=l=>{const[,n,v,u,m]=l.split('\t');return{n:n.replace(/ lot de (\d+)$/,' x$1').replace(/^Eau (\S+)$/,'$1 water'),...Region.poids(v,u),m:{P:'DDM',L:'DLC'}[m]||''}};
const ligne=(t,c)=>{const i=t.indexOf('\n'+c+'\t');return i<0?null:t.slice(i+1,t.indexOf('\n',i+1)<0?undefined:t.indexOf('\n',i+1))};
// un code maison (2…) ne veut rien dire hors du magasin qui l'a imprimé
const maison=c=>c.length==13&&c[0]=='2';
const chercher=async c=>{if(maison(c))return null;const l=ligne(await bloc('c'+ +c%FICHIERS),c);return l?lire(l):null};
const enligne={},enLigne=async c=>{if(maison(c)||typeof Compte=='undefined'||!Compte.moi()||navigator.onLine===false)return null;if(c in enligne)return enligne[c];
 try{const p=await Promise.race([(async()=>{const r=await fetch('/relais/produit/'+c+'?l=en',{headers:{authorization:'Bearer '+await Compte.jeton()}});if(!r.ok)throw Error('relais');return(await r.json()).p})(),new Promise((r,non)=>setTimeout(()=>non(Error('lent')),5000))]);return enligne[c]=p?.n?{n:String(p.n),...Region.poids(p.v,p.u),m:''}:null}catch{return null}};
const marque=async c=>{if(c.length!=13||maison(c))return'';const t=await bloc('marques');for(let n=10;n>6;n--){const l=ligne(t,c.slice(0,n));if(l)return l.split('\t')[1]}return''};

/* --- La marque écrite dans un nom : « Lait Lactel 1 L » -> Lactel. Le groupe de mots le plus long gagne (« Bonne Maman » avant « Bonne ») --- */
let MARQUES=null,lit=null;const pret=()=>lit??=bloc('connues').then(t=>{MARQUES=new Map(t.split('\n').filter(Boolean).map(l=>{const[k,b,g]=l.split('\t');return[k,[b,g]]}))}).catch(e=>{lit=null;throw e});
const reconnait=n=>{if(!MARQUES||!n)return'';const w=net(n.replace(/['’]/g,'')).split(' ');let gamme='';for(let z=Math.min(4,w.length);z;z--)for(let i=0;i+z<=w.length;i++){const b=MARQUES.get(w.slice(i,i+z).join(''));if(b){if(!b[1])return b[0];gamme||=b[0]}}return gamme};

/* --- Recherche par le nom. L'index est rangé par début de mot (3 lettres, plus quand il y a beaucoup de produits) : on ne charge que le morceau utile --- */
const net=s=>s.toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const VIDES=/^(l|d|a|au|aux|de|du|des|la|le|les|un|une|en|et|of|and|with|avec|pour|sur)$/,singulier=w=>w.length>3?w.replace(/[sx]$/,''):w;
// « M&M's » et « Coca-Cola » se cherchent aussi d'un seul tenant : mms, cocacola
const poids=s=>s.replace(/(\d)[.,](\d)/g,'$1$2').replace(/(\d)\s+(kg|g|ml|cl|l)(?![a-zà-ÿ])/gi,'$1$2');
const mots=s=>{s=poids(s);const b=net(s).split(' ').filter(w=>w&&!VIDES.test(w)).map(singulier),c=s.split(/\s+/).filter(x=>/\S[-&'’.]\S/.test(x)).map(x=>net(x).replace(/ /g,'')).filter(w=>w.length>2&&!b.includes(singulier(w))).map(singulier);return[b,c]};
const LONG=8,rangs=w=>w.length<3?[w+' ']:Array.from({length:Math.min(LONG,w.length)-2},(_,i)=>w.slice(0,i+3));
let T,VOC;const table=()=>T??=bloc('table').then(t=>{const o={};for(const l of t.split('\n'))if(l){const[k,f,n,x]=l.split('\t');o[k]={f,n:+n,plus:x=='+'}}return o}).catch(e=>{T=null;throw e});
// le meilleur morceau pour ces mots : le plus petit qui soit complet, sinon le plus précis
const morceau=(t,W)=>{let b=null;const N=W.filter(w=>!/^\d/.test(w));for(const w of N.length?N:W){let x=null;for(const r of rangs(w))if(t[r])x={k:r,...t[r]};if(!x)return null;if(!b||(x.plus?1:0)-(b.plus?1:0)<0||x.plus==b.plus&&x.n<b.n)b=x}return b};
const prets={},fiches=t=>t.split('\n').filter(Boolean).map(l=>{const p=lire('\t'+l),x=l.split('\t')[4]||'0',[b,c]=mots(p.n);return{...p,s:x=='G',f:x=='G'?7:+x,b,t:[...b,...c,...(p.v?[net(poids(p.v+p.u))]:[])]}});
// sans connexion : les 5 000 noms les plus courants, toujours gardés dans l'appareil
const rayon=(k,f)=>prets[k]??=bloc('m'+f).then(t=>{const i=t.indexOf('\n#'+k+'\n'),j=t.indexOf('\n#',i+2);return fiches(t.slice(i+k.length+3,j<0?undefined:j))}).catch(async()=>{delete prets[k];return prets['']??=bloc('courants').then(fiches).catch(e=>{delete prets[''];throw e})});
const essai=async(W,max,note=0)=>{const t=await table(),m=morceau(t,W);if(!m)return[];const R=[];
 for(const p of await rayon(m.k,m.f)){let s=p.f,ok=true,ex=0;for(const w of W){if(p.t.includes(w)){s+=2;ex++}else if(!p.t.some(x=>x.startsWith(w))){ok=false;break}}if(!ok)continue;
  if(p.b[0]?.startsWith(W[0]))s+=5;if(W.length>1&&(' '+p.b.join(' ')).includes(' '+W.join(' ')))s+=3;s-=Math.max(0,p.b.length-W.length)*1.1;if(p.s)s+=3;R.push([s+note,p])}
 return trie(R,max)};
const trie=(R,max)=>{R.sort((a,b)=>b[0]-a[0]);const vus=new Set(),L=[];for(const x of R){const p=x[1],k=[...p.b].sort().join(' ')+p.v+p.u;if(vus.has(k))continue;vus.add(k);L.push(x);if(L.length>=max)break}return L};
// distance entre deux mots : lettre en trop, oubliée, changée ou inversée
const ecart=(a,b,x)=>{if(Math.abs(a.length-b.length)>x)return 9;let p=[],q=Array.from({length:b.length+1},(_,i)=>i),pp;for(let i=1;i<=a.length;i++){pp=p;p=q;q=[i];let m=i;for(let j=1;j<=b.length;j++){q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]!=b[j-1]));if(i>1&&j>1&&a[i-1]==b[j-2]&&a[i-2]==b[j-1])q[j]=Math.min(q[j],pp[j-2]+1);m=Math.min(m,q[j])}if(m>x)return 9}return q[b.length]};
const son=w=>w.replace(/ph/g,'f').replace(/([^cs]|^)h/g,'$1').replace(/y/g,'i').replace(/eau|au/g,'o').replace(/ai|ei|e[rt]$|ez$/g,'e').replace(/qu|q|ck|c(?![eihy])/g,'k').replace(/c(?=[eiy])|z/g,'s').replace(/(.)\1/g,'$1').replace(/e$/,'');
const corrige=async w=>{if(w.length<4||/\d/.test(w))return w;VOC??=bloc('mots').then(t=>t.split('\n').filter(Boolean).map(w=>[w,son(w)])).catch(e=>{VOC=null;throw e});const V=await VOC,x=w.length>7?2:1,sw=son(w);let b=w,m=99;
 // les mots sont rangés du plus au moins courant : à égalité, le plus courant gagne ; le début du mot compte aussi (on est en train de taper)
 for(let i=0;i<V.length;i++){const[v,sv]=V[i];if(v==w)return m<1&&V.findIndex(x=>x[0]==b)<i/8?b:w;if(v[0]!=w[0]&&sv[0]!=sw[0])continue;let d=sv==sw?.5:ecart(w,v,x);if(d>x&&v.length>w.length+1)d=Math.min(ecart(w,v.slice(0,w.length),1)+.6,9);if(d>x+.6)continue;d+=i/V.length*.8;if(d<m){m=d;b=v}}return b};
const proches=async(q,max=5)=>{let[W]=mots(q);if(!W.length)W=net(q).split(' ').filter(Boolean);if(W.join('').length<2)return[];
 // le mot tel quel et le mot corrigé, ensemble : la base contient aussi des noms mal écrits
 const X=await Promise.all(W.map(corrige)),nets=R=>R.map(x=>x[1]);let R=await essai(W,max*2);if(X.join()!=W.join())R=trie([...R,...await essai(X,max*2,-1)],max*2);if(R.length)return nets(R).slice(0,max);
 if(W.length>1){R=await essai([W.join('')],max);if(R.length)return nets(R)}
 // un mot de trop ou inconnu : on cherche avec les autres
 if(X.length>1)for(let i=X.length-1;i>=0;i--){const Y=X.filter((_,j)=>j!=i);if(Y.join('').length>3){R=await essai(Y,max);if(R.length)return nets(R)}}
 return[]};
const mention=async q=>{const R=(await proches(q,12)).filter(p=>!p.s),C=R.filter(p=>p.m),m=C[0]?.m;return C.length>1&&C.length*2>=R.length&&C.every(p=>p.m==m)?m:''};
return{chercher,enLigne,marque,pret,reconnait,proches,mention,recu,outils:{mots,rangs,LONG,net,avec:f=>{source=f}}}})();
if(typeof module!='undefined')module.exports=Produits;
