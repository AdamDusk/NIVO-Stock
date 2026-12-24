// fabrique l'aide à la recherche : base/table.js, base/m0.js …, base/mots.js et base/courants.js (sans connexion), à partir de noms.tsv (outils/produits.py) et de la liste des produits simples (outils/courants.txt)
// usage : node outils/mots.js noms.tsv base
const fs=require('fs'),z=require('zlib'),path=require('path'),{mots,rangs,LONG}=require('../produits.js').outils;const[,,src,out]=process.argv,CAP=2500,FOND=12000,GROS=330e3;
const L=[];for(const n of fs.readFileSync(path.join(__dirname,'courants.txt'),'utf8').split(/[;\n]/).map(x=>x.trim()).filter(Boolean))L.push([n,n+'\t\t\t\tG']);
const simples=L.length;for(const l of fs.readFileSync(src,'utf8').split('\n')){if(!l)continue;const[p,n,v,u,m]=l.split('\t');if(/^\d{6}/.test(n))continue;L.push([n,[n,v,u,m,Math.min(6,Math.round(Math.log2(+p+1)*.7*10)/10)].join('\t')])}
const voc=new Map(),P=new Map(),long=[];L.forEach(([n],i)=>{const[b,c]=mots(n),W=new Set([...b,...c]);for(const w of W){if(i<250000||voc.has(w))voc.set(w,(voc.get(w)||0)+(i<simples?500:1));for(const r of rangs(w)){let a=P.get(r);if(!a)P.set(r,a=[]);if(a[a.length-1]!=i)a.push(i)}}});
// un début de mot avec peu de produits est complet ; sinon il ne garde que les plus courants et ses suites (une lettre de plus) prennent le relais
const S=[];const utile=k=>{for(let n=3;n<k.length;n++)if((P.get(k.slice(0,n))||[]).length<=CAP)return false;return true};
let coupes=0;for(const[k,a]of P){if(k.length>3&&!k.endsWith(' ')&&!utile(k))continue;const max=k.length>=LONG||k.endsWith(' ')?FOND:CAP,plus=a.length>max;if(plus)coupes++;S.push([k,a.slice(0,max),plus])}
S.sort((a,b)=>a[0]<b[0]?-1:1);fs.mkdirSync(out,{recursive:true});for(const f of fs.readdirSync(out))if(/^(m\d+|mots|table|courants)\.js$/.test(f))fs.unlinkSync(path.join(out,f));
let tot=0,nf=0,lot=[],t=0;const table=[];const ecrit=(k,x)=>{const s=`Produits.recu(${JSON.stringify(k)},"${z.gzipSync(x,{level:9}).toString('base64')}")`;fs.writeFileSync(path.join(out,k+'.js'),s);tot+=s.length;return s.length};let gros=0;
const vide=()=>{if(!lot.length)return;gros=Math.max(gros,ecrit('m'+nf++,lot.join('')));lot=[];t=0};
for(const[k,a,plus]of S){const x='#'+k+'\n'+a.map(i=>L[i][1]).join('\n')+'\n';if(t+x.length>GROS*2.2)vide();lot.push(x);t+=x.length;table.push([k,nf,a.length,...(plus?['+']:[])].join('\t'))}vide();
ecrit('courants',L.slice(0,5000).map(x=>x[1]).join('\n')+'\n');
const V=[...voc].filter(([w,n])=>n>7&&w.length>2&&!/\d/.test(w)).sort((a,b)=>b[1]-a[1]).slice(0,30000).map(x=>x[0]);
console.log(L.length,'noms,',S.length,'débuts de mots,',coupes,'incomplets,',nf,'fichiers, le plus gros',Math.round(gros/1e3),'Ko, table',Math.round(ecrit('table',table.join('\n')+'\n')/1e3),'Ko, vocabulaire',V.length,Math.round(ecrit('mots',V.join('\n')+'\n')/1e3),'Ko, total',Math.round(tot/1e6),'Mo');
