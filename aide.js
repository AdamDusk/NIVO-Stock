/* « Un souci ? » : le commerçant raconte, l'appli ajoute une phrase simple (quel appareil, ouvert où, avec ou sans compte), il relit et envoie lui-même.
   Rien ne part tout seul. Aucun produit, aucun montant, aucun nom de commerce n'est ajouté.
   Un bug n'est joint que s'il vient d’Irbah et date de moins de deux jours : Snapchat, Instagram ou une extension ajoutent leur propre code dans la page, et leurs erreurs ne sont pas les nôtres. */
const Aide=(()=>{const K='nivo-soucis',MAX=5,MAIL='nivocorporation@gmail.com',FRAIS=2*864e5; // la même adresse que dans donnees.html
const lit=()=>{try{const L=JSON.parse(localStorage.getItem(K));return Array.isArray(L)?L.filter(x=>x&&x.t&&x.f&&Date.now()-Date.parse(x.q)<FRAIS):[]}catch{return[]}}; // les anciennes notes n'ont pas de fichier : oubliées
const nous=f=>{try{const u=new URL(f);return u.origin==location.origin&&/\.js$/.test(u.pathname)?u.pathname.split('/').pop():''}catch{return''}}; // le nom de notre fichier, ou rien
const garde=(m,f,l)=>{try{const t=String(m||'erreur').slice(0,160);localStorage.setItem(K,JSON.stringify([...lit().filter(x=>x.t!=t),{q:new Date().toISOString(),t,f:f+(l?':'+l:'')}].slice(-MAX)))}catch{}};
addEventListener('error',e=>{const f=nous(e.filename);if(e.message&&f)garde(e.message,f,e.lineno)});
addEventListener('unhandledrejection',e=>{const r=e.reason;if(r?.name=='AbortError')return;for(const[,u,l]of String(r?.stack||'').matchAll(/(https?:[^\s()]+?\.js)(?:\?[^\s:]*)?:(\d+)/g)){const f=nous(u);if(f)return garde(r.message||r,f,l)}});
const version=async()=>{try{return(await caches.keys()).filter(k=>/^nivo-[0-9a-f]{10}$/.test(k)).map(k=>k.slice(5)).join(' / ')}catch{return''}};
const quoi=(n=navigator)=>{const u=n.userAgent;return/iPhone|iPod/.test(u)?'iPhone':/iPad/.test(u)||(/Macintosh/.test(u)&&n.maxTouchPoints>1)?'iPad':/Android/.test(u)?(/Mobile/.test(u)?'téléphone':'tablette')+' Android':/Macintosh/.test(u)?'Mac':/Windows/.test(u)?'ordinateur Windows':'ordinateur'};
const NAV=[[/Snapchat/,'Snapchat'],[/Instagram/,'Instagram'],[/FBA[NV]|FB_IAB/,'Facebook'],[/TikTok|musical_ly|Bytedance/i,'TikTok'],[/WhatsApp/,'WhatsApp'],[/Edg/,'Edge'],[/Firefox|FxiOS/,'Firefox'],[/OPR|OPT\//,'Opera'],[/SamsungBrowser/,'Samsung Internet'],[/Chrome|CriOS/,'Chrome'],[/Safari/,'Safari']];
const ou=(n=navigator)=>{if(n.standalone===true||matchMedia('(display-mode:standalone)').matches)return'appli installée';const x=NAV.find(x=>x[0].test(n.userAgent));return x?'dans '+x[1]:'dans un navigateur'};
const phrase=()=>`Envoyé depuis Irbah : ${[quoi(),ou(),typeof Ligne!='undefined'&&Ligne.lie()?'avec un compte':'sans compte',...(navigator.onLine===false?['sans internet']:[])].join(', ')}.`;
const bug=v=>{const x=lit().pop();if(!x)return'';const d=new Date(x.q);return`Bug noté le ${d.toLocaleDateString('fr-FR',{day:'numeric',month:'long'})} à ${d.getHours()} h ${String(d.getMinutes()).padStart(2,'0')}, pour le réparer : ${x.t} (${x.f}${v?', version '+v:''})`};
/* le panneau, affiché par bureau.js */
const panneau=e=>{let dit='',v='';const joint=()=>[phrase(),bug(v)].filter(Boolean).join('\n');return{ouvre(){e.montre({b:'aide',x:{}});version().then(x=>{v=x;const p=document.getElementById('atech');if(p)p.textContent=joint()})},
 panneau:()=>`<h2 id="st" tabindex="-1">Un souci ?</h2><p class="s">Raconte avec tes mots. Une capture d’écran aide aussi beaucoup.</p><form class="form"><label for="adit">Qu’est-ce qui s’est passé ?</label><textarea id="adit" rows="4" maxlength="1500" placeholder="Ex. : j’ai scanné un lait et rien ne s’est passé">${e.esc(dit)}</textarea><p class="e" role="alert"></p><button class="p large">Envoyer par e-mail</button><button type="button" class="large" data-ae>Envoyer autrement</button></form><p class="s">Adresse : ${MAIL}</p><details><summary>Ce que j’ajoute à ton message</summary><p class="s">Rien sur ton stock ni ton argent.</p><p id="atech">${e.esc(joint())}</p></details><div class="bas"><a class="t" href="donnees.html">Mes données personnelles</a></div>`,
 saisie(t){if(t.id=='adit')dit=t.value},
 message(){const vide=!dit.trim();e.sh.querySelector('.e').textContent=vide?'Écris d’abord ce qui s’est passé.':'';return vide?'':`${dit.trim()}\n\n${joint()}`},
 // autre appli (messages, WhatsApp…), ou copie sur ordinateur
 async clic(b){if(!('ae'in b.dataset))return;const t=this.message();if(t&&await e.envoyer('Irbah, un souci :\n'+t)!==false){dit='';e.close()}},
 // l'appli de mail s'ouvre avec le message prêt ; on ne sait pas s'il est parti, donc le texte reste ici. Un mail veut \r\n à chaque ligne
 valider(){const t=this.message();if(t)location.href=`mailto:${MAIL}?subject=${encodeURIComponent('Irbah : un souci')}&body=${encodeURIComponent(t.replace(/\r?\n/g,'\r\n'))}`}}};
return{MAIL,garde,lit,quoi,ou,phrase,bug,panneau}})();
