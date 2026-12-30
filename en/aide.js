// IRBAH en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* « Un souci ? » : le commerçant raconte, l'appli ajoute une phrase simple (quel appareil, ouvert où, avec ou sans compte), il relit et envoie lui-même.
   Rien ne part tout seul. Aucun produit, aucun montant, aucun nom de commerce n'est ajouté.
   Un bug n'est joint que s'il vient d’IRBAH et date de moins de deux jours : Snapchat, Instagram ou une extension ajoutent leur propre code dans la page, et leurs erreurs ne sont pas les nôtres. */
const Aide=(()=>{const K='nivo-soucis',MAX=5,MAIL='nivocorporation@gmail.com',FRAIS=2*864e5; // la même adresse que dans donnees.html
const lit=()=>{try{const L=JSON.parse(localStorage.getItem(K));return Array.isArray(L)?L.filter(x=>x&&x.t&&x.f&&Date.now()-Date.parse(x.q)<FRAIS):[]}catch{return[]}}; // les anciennes notes n'ont pas de fichier : oubliées
const nous=f=>{try{const u=new URL(f);return u.origin==location.origin&&/\.js$/.test(u.pathname)?u.pathname.split('/').pop():''}catch{return''}}; // le nom de notre fichier, ou rien
const garde=(m,f,l)=>{try{const t=String(m||'erreur').slice(0,160);localStorage.setItem(K,JSON.stringify([...lit().filter(x=>x.t!=t),{q:new Date().toISOString(),t,f:f+(l?':'+l:'')}].slice(-MAX)))}catch{}};
addEventListener('error',e=>{const f=nous(e.filename);if(e.message&&f)garde(e.message,f,e.lineno)});
addEventListener('unhandledrejection',e=>{const r=e.reason;if(r?.name=='AbortError')return;for(const[,u,l]of String(r?.stack||'').matchAll(/(https?:[^\s()]+?\.js)(?:\?[^\s:]*)?:(\d+)/g)){const f=nous(u);if(f)return garde(r.message||r,f,l)}});
const version=async()=>{try{return(await caches.keys()).filter(k=>/^nivoen-[0-9a-f]{10}$/.test(k)).map(k=>k.slice(7)).join(' / ')}catch{return''}};
const quoi=(n=navigator)=>{const u=n.userAgent;return/iPhone|iPod/.test(u)?'iPhone':/iPad/.test(u)||(/Macintosh/.test(u)&&n.maxTouchPoints>1)?'iPad':/Android/.test(u)?(/Mobile/.test(u)?'phone':'tablet')+' Android':/Macintosh/.test(u)?'Mac':/Windows/.test(u)?'Windows computer':'computer'};
const NAV=[[/Snapchat/,'Snapchat'],[/Instagram/,'Instagram'],[/FBA[NV]|FB_IAB/,'Facebook'],[/TikTok|musical_ly|Bytedance/i,'TikTok'],[/WhatsApp/,'WhatsApp'],[/Edg/,'Edge'],[/Firefox|FxiOS/,'Firefox'],[/OPR|OPT\//,'Opera'],[/SamsungBrowser/,'Samsung Internet'],[/Chrome|CriOS/,'Chrome'],[/Safari/,'Safari']];
const ou=(n=navigator)=>{if(n.standalone===true||matchMedia('(display-mode:standalone)').matches)return'installed app';const x=NAV.find(x=>x[0].test(n.userAgent));return x?'in '+x[1]:'in a browser'};
const phrase=()=>`Sent from IRBAH: ${[quoi(),ou(),typeof Ligne!='undefined'&&Ligne.lie()?'with an account':'without an account',...(navigator.onLine===false?['offline']:[])].join(', ')}.`;
const bug=v=>{const x=lit().pop();if(!x)return'';const d=new Date(x.q);return`Bug noted on ${d.toLocaleDateString(Region.loc,{day:'numeric',month:'long'})} at ${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}, so it can be fixed: ${x.t} (${x.f}${v?', version '+v:''})`};
/* le panneau, affiché par bureau.js */
const panneau=e=>{let dit='',v='';const joint=()=>[phrase(),bug(v)].filter(Boolean).join('\n');return{ouvre(){e.montre({b:'aide',x:{}});version().then(x=>{v=x;const p=document.getElementById('atech');if(p)p.textContent=joint()})},
 panneau:()=>`<h2 id="st" tabindex="-1">Something wrong?</h2><p class="s">Tell us in your own words. A screenshot helps a lot too.</p><form class="form"><label for="adit">What happened?</label><textarea id="adit" rows="4" maxlength="1500" placeholder="e.g. I scanned some milk and nothing happened">${e.esc(dit)}</textarea><p class="e" role="alert"></p><button class="p large">Send by email</button><button type="button" class="large" data-ae>Send another way</button></form><p class="s">Address: ${MAIL}</p><details><summary>What I add to your message</summary><p class="s">Nothing about your stock or your money.</p><p id="atech">${e.esc(joint())}</p></details><div class="bas"><a class="t" href="donnees.html">My personal data</a></div>`,
 saisie(t){if(t.id=='adit')dit=t.value},
 message(){const vide=!dit.trim();e.sh.querySelector('.e').textContent=vide?'First, write what happened.':'';return vide?'':`${dit.trim()}\n\n${joint()}`},
 // autre appli (messages, WhatsApp…), ou copie sur ordinateur
 async clic(b){if(!('ae'in b.dataset))return;const t=this.message();if(t&&await e.envoyer('IRBAH, a problem:\n'+t)!==false){dit='';e.close()}},
 // l'appli de mail s'ouvre avec le message prêt ; on ne sait pas s'il est parti, donc le texte reste ici. Un mail veut \r\n à chaque ligne
 valider(){const t=this.message();if(t)location.href=`${MAIL}?subject=${encodeURIComponent('IRBAH: a problem')}&body=${encodeURIComponent(t.replace(/\r?\n/g,'\r\n'))}`}}};
return{MAIL,garde,lit,quoi,ou,phrase,bug,panneau}})();
