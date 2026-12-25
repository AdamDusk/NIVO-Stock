// l'historique serré doit redonner exactement ce qu'on lui a donné, même avec des noms bizarres
const M=require('../memoire.js'),A=require('assert');let g=7;const al=n=>(g=(g*1103515245+12345)&0x7fffffff)%n,choix=L=>L[al(L.length)];
const noms=['Lait 1 L','M&M’s ~ 45 g','# spécial','= égal','a b  c','"guillemets" \\ ','Œufs','','ligne\nretour','😀 bonbons','\u2028'],K=['ok','jet','add','rem','ver','sup','cor','inv'];
const un=()=>{const h={d:`20${20+al(10)}-${String(1+al(12)).padStart(2,'0')}-${String(1+al(28)).padStart(2,'0')}`,k:choix(K),n:choix(noms),q:al(9)?al(200)-20:al(99)/7,v:al(4)?al(99999)/100:al(2)?null:-al(500)/100};
 if(al(2))h.s=1;if(!al(5))h.f=al(3000);if(!al(6))h.r=choix(['date','vol','~']);if(!al(7)){h.i='id~'+al(1e6);h.l=al(99);h.w=-al(9)}if(!al(9))h.ex=1;if(!al(9))h.a=1+al(3);if(!al(40))delete h.v;if(!al(40))h.k='autre';if(!al(40))h.d=null;if(!al(60))h.s=0;if(!al(60))delete h.n;return h};
let n=0;for(let t=0;t<300;t++){const S={a:{nom:'x'},hist:Array.from({length:al(900)},un)};const b=M.ouvre(M.ferme(S));A.deepStrictEqual(b,JSON.parse(JSON.stringify(S)));A.deepStrictEqual(M.deplie(JSON.parse(JSON.stringify(M.serre(S.hist)))),JSON.parse(JSON.stringify(S.hist)));n+=S.hist.length}
A.throws(()=>M.ouvre('{"hist":{"v":1,"n":[],"l":"=2026-01-01~o0 1 2"}}'));A.strictEqual(M.ouvre('null'),null);A.deepStrictEqual(M.ouvre('{"hist":[]}'),{hist:[]});
const H=Array.from({length:3e4},(_,i)=>({d:`2026-${String(1+i%12).padStart(2,'0')}-10`,k:'ok',n:'Produit courant n° '+i%900,q:2,v:3.4,s:1})).sort((a,b)=>a.d<b.d?-1:1),a=JSON.stringify(H).length,c=JSON.stringify(M.serre(H)).length;A.ok(a/c>5,'gain '+a/c);
console.log(`ok   ${n} lignes rendues à l'identique, ${(a/c).toFixed(1)} fois moins de place`);console.log('0 problème');
