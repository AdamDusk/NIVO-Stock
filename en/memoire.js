// Irbah en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* L'historique rangé serré dans l'appareil. Un an de ventes tient ainsi environ cinq fois moins de place : un iPhone refuse d'enregistrer au-delà de quelques Mo.
   Rien n'est perdu ni arrondi : ouvre(ferme(S)) redonne exactement S. Un petit historique reste écrit tel quel ; les anciennes données, jamais serrées, se lisent aussi.
   Une ligne : la lettre du geste (majuscule : déjà en ligne), le numéro du nom, la quantité, le montant, puis le reste s'il y en a. « = » change de jour. */
const Memoire=(()=>{
const K={ok:'o',jet:'j',add:'a',rem:'r',ver:'v',sup:'s',cor:'c',inv:'i'},R=Object.fromEntries(Object.entries(K).map(([k,l])=>[l,k])),MINI=400;
const j=o=>JSON.stringify(o).replace(/~/g,'\\u007e'),nb=v=>typeof v=='number'&&isFinite(v)&&!Object.is(v,-0);
const serre=H=>{const N=new Map(),L=[];let jour='';for(const h of H){const{d,k,n,q,v,s,...x}=h;
 if(!K[k]||typeof d!='string'||!/^\d{4}-\d\d-\d\d$/.test(d)||typeof n!='string'||!nb(q)||v!==null&&!nb(v)||s!==undefined&&s!==1){L.push('#'+j(h));continue}
 if(d!=jour)L.push('='+(jour=d));let i=N.get(n);if(i===undefined)N.set(n,i=N.size);let l=(s?K[k].toUpperCase():K[k])+i.toString(36)+' '+q+' '+(v===null?'':v);for(const _ in x){l+=' '+j(x);break}L.push(l)}
 return{v:1,n:[...N.keys()],l:L.join('~')}};
const deplie=o=>{const H=[];let d='';if(o.l)for(const l of o.l.split('~')){const c=l[0];if(c=='='){d=l.slice(1);continue}if(c=='#'){H.push(JSON.parse(l.slice(1)));continue}
 const a=l.indexOf(' '),b=l.indexOf(' ',a+1),e=l.indexOf(' ',b+1),m=c.toLowerCase(),v=e<0?l.slice(b+1):l.slice(b+1,e),h={d,k:R[m],n:o.n[parseInt(l.slice(1,a),36)],q:+l.slice(a+1,b),v:v===''?null:+v};if(!h.k||h.n===undefined)throw Error('historique');
 if(c!=m)h.s=1;H.push(e<0?h:Object.assign(h,JSON.parse(l.slice(e+1))))}return H};
return{serre,deplie,ferme:S=>JSON.stringify(S.hist?.length>MINI?{...S,hist:serre(S.hist)}:S),ouvre:t=>{const S=JSON.parse(t);if(S&&S.hist?.v===1)S.hist=deplie(S.hist);return S}}})();
if(typeof module!='undefined')module.exports=Memoire;
