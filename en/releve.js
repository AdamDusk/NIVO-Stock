// IRBAH en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* Le relevé d'une période, pour soi ou pour son comptable : un tableau pour Excel ou un vrai PDF, fabriqués ici, sans internet.
   Seulement ce qui est noté : recettes, achats, dépenses. Rien n'est calculé ici, à part les totaux. */
const Releve=(()=>{
const A=typeof Argent!='undefined'?Argent:require('./argent.js');
const jma=Region.jma,fr=(n,s=',')=>{const[a,b]=Math.abs(n).toFixed(2).split('.');return(n<0&&+Math.abs(n).toFixed(2)?'-':'')+a.replace(/\B(?=(\d{3})+$)/g,s)+'.'+b},eu=n=>fr(n).replace(/^-?/,x=>x+Region.sym);
const dans=(S,a,b,nomF)=>{const o=d=>d>=a&&d<=b,t=(x,y)=>x.d.localeCompare(y.d);
 return{rec:Object.entries(S.rec).filter(x=>o(x[0])).map(([d,m])=>({d,t:m?'Day’s sales':'Closed',i:S.tk?.[d]?S.tk[d]+' receipts':'',m})).sort(t),ach:S.ach.filter(x=>o(x.d)).map(x=>({d:x.d,t:nomF(x.f),i:[x.num&&'no. '+x.num,x.paye?'paid on '+jma(x.paye):'to pay'+(x.ech?' before '+jma(x.ech):''),A.MODES[x.mp]?.toLowerCase()].filter(Boolean).join(', '),c:A.nomCat(S,x.cat),num:x.num,m:x.m})).sort(t),
 dep:S.dep.filter(x=>o(x.d)).map(x=>({d:x.d,t:A.TYPES[x.c],i:x.n||'',m:x.m})).sort(t)}};
/* Excel : point-virgule, virgule décimale, et aucune cellule qui se prendrait pour une formule */
const cel=v=>{if(typeof v=='number')return fr(v,'');v=String(v??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return/[,"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
const csv=(S,a,b,nomF)=>{const X=dans(S,a,b,nomF),L=[['Date','Type','Who or what','Category','Details',`In ${Region.sym}`,`Out ${Region.sym}`],...X.rec.map(x=>[jma(x.d),'Sales',x.t,'',x.i,x.m,'']),...X.ach.map(x=>[jma(x.d),'Purchase of goods',x.t,x.c,x.i,'',x.m]),...X.dep.map(x=>[jma(x.d),'Expense',x.t,'',x.i,'',x.m])];return'\ufeff'+L.map(l=>l.map(cel).join(',')).join('\r\n')};
/* --- PDF : la police Helvetica est dans tous les lecteurs. Largeurs de ses lettres, de l'espace au tilde --- */
const LG='278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584'.split(' ').map(Number);
const large=(s,c)=>[...s].reduce((n,x)=>n+(LG[x.normalize('NFD').charCodeAt(0)-32]??556),0)*c/1000;
const WIN={'€':128,'…':133,'Œ':140,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151,'œ':156,'Ÿ':159,'−':45,'\u00a0':32,'\u202f':32};
const code=s=>[...s.normalize('NFC')].map(x=>{const n=WIN[x]??x.codePointAt(0);return n>255||n<32?'?':'()\\'.includes(x)?'\\'+x:n>126?'\\'+n.toString(8).padStart(3,'0'):String.fromCharCode(n)}).join('');
const court=(s,c,l)=>{if(large(s,c)<=l)return s;while(s&&large(s+'…',c)>l)s=s.slice(0,-1);return s.trim()+'…'};
/* o = {titre, sous, resume:[[texte, montant, gras]], note, sections:[{t, L:[{d,t,i,m}]}], pied} */
const pdf=o=>{const G=50,D=545,P=[];let y=0,C;const neuve=()=>{P.push(C=[]);y=800},texte=(x,s,c=10,g=0,gris=0)=>C.push(`${gris?'.4 g':'.07 g'} BT /F${g?2:1} ${c} Tf ${x.toFixed(1)} ${y.toFixed(1)} Td (${code(s)}) Tj ET`),droite=(x,s,c,g,gris)=>texte(x-large(s,c),s,c,g,gris),trait=()=>C.push(`.85 G .6 w ${G} ${(y-5).toFixed(1)} m ${D} ${(y-5).toFixed(1)} l S`),place=h=>{if(y-h<60)neuve()};
 neuve();texte(G,court(o.titre,18,D-G),18,1);y-=20;texte(G,o.sous,11,0,1);y-=34;
 for(const[t,m,g]of o.resume){texte(G,t,g?12:11,g);droite(D,eu(m),g?12:11,g);trait();y-=22}
 for(const l of o.note){texte(G,l,9,0,1);y-=13}
 for(const s of o.sections){y-=16;place(70);texte(G,s.t,13,1);droite(D,eu(A.som(s.L,x=>x.m)),11,1);y-=20;if(!s.L.length){texte(G,'Nothing logged.',10,0,1);y-=17}
  for(const x of s.L){if(y<72){neuve();texte(G,s.t+' (continued)',11,1);y-=20}texte(G,jma(x.d),10,0,1);texte(118,court(x.t,10,150),10);texte(278,court(x.i,9,185),9,0,1);droite(D,eu(x.m),10);trait();y-=17}}
 P.forEach((c,i)=>{C=c;y=34;texte(G,court(o.pied,8,430),8,0,1);droite(D,`Page ${i+1} of ${P.length}`,8,0,1)});
 const N=P.length,O=['<</Type/Catalog/Pages 2 0 R/Lang(en)>>',`<</Type/Pages/Count ${N}/Kids[${P.map((_,i)=>5+i*2+' 0 R').join(' ')}]>>`,'<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>','<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>'];
 P.forEach((c,i)=>{const f=c.join('\n');O.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${6+i*2} 0 R>>`,`<</Length ${f.length}>>stream\n${f}\nendstream`)});
 let r='%PDF-1.4\n';const X=[];O.forEach((b,i)=>{X.push(r.length);r+=`${i+1} 0 obj\n${b}\nendobj\n`});const x=r.length;r+=`xref\n0 ${O.length+1}\n0000000000 65535 f \n${X.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${O.length+1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
 return Uint8Array.from(r,c=>c.charCodeAt(0))};
return{dans,csv,pdf,fr}})();
if(typeof module!='undefined')module.exports=Releve;
