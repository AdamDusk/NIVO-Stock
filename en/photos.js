// IRBAH en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* Photos des tickets et factures : réduites puis rangées dans le téléphone (IndexedDB), à part du reste pour ne pas remplir la mémoire de l'appli. */
const Photos=(()=>{
let base;const ouvrir=()=>base??=new Promise((oui,non)=>{const r=indexedDB.open('nivo-photos',1);r.onupgradeneeded=()=>r.result.createObjectStore('p');r.onsuccess=()=>oui(r.result);r.onerror=()=>non(r.error)}).catch(e=>{base=null;throw e});
const acte=async(mode,f)=>{const b=await ouvrir();return new Promise((oui,non)=>{const t=b.transaction('p',mode),r=f(t.objectStore('p'));t.oncomplete=()=>oui(r?.result);t.onerror=t.onabort=()=>non(t.error)})};
const reduire=async f=>{const u=URL.createObjectURL(f);try{const i=new Image();i.src=u;await i.decode();const k=Math.min(1,1500/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.7));c.width=0;if(!b)throw Error('image');return b}finally{URL.revokeObjectURL(u)}};
const texte=b=>new Promise((oui,non)=>{const r=new FileReader();r.onload=()=>oui(r.result);r.onerror=()=>non(r.error);r.readAsDataURL(b)});
const image=o=>o?new Blob([o],{type:'image/jpeg'}):null;
return{reduire,
 // rangées en octets : Safari refuse parfois les Blob (navigation privée)
 garder:async(id,b)=>{const o=await b.arrayBuffer();return acte('readwrite',s=>s.put(o,id))},oter:id=>acte('readwrite',s=>s.delete(id)),lire:async id=>image(await acte('readonly',s=>s.get(id))),
 // au démarrage : on enlève les photos dont la dépense ou l'achat n'existe plus
 nettoyer:async ids=>{const K=await acte('readonly',s=>s.getAllKeys());const X=K.filter(k=>!ids.has(k));if(X.length)await acte('readwrite',s=>{for(const k of X)s.delete(k)})},
 tout:async ids=>{const o={};for(const id of ids){const b=image(await acte('readonly',s=>s.get(id)));if(b)o[id]=await texte(b)}return o},
 remettre:async o=>{for(const[id,d]of Object.entries(o||{})){if(!/^\d{1,9}$/.test(id)||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d))continue;const s=atob(d.slice(23)),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);await acte('readwrite',x=>x.put(u.buffer,+id))}}}})();
