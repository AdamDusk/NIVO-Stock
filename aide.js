/* « Un souci ? » : le commerçant raconte, l'appli ajoute de quoi comprendre (version, appareil, dernières erreurs), il relit et envoie lui-même.
   Rien ne part tout seul. Aucun produit, aucun montant, aucun nom de commerce n'est ajouté. */
const Aide=(()=>{const K='nivo-soucis',MAX=5,MAIL='nivocorporation@gmail.com'; // la même adresse que dans donnees.html
const lit=()=>{try{const L=JSON.parse(localStorage.getItem(K));return Array.isArray(L)?L:[]}catch{return[]}};
const garde=(m,f,l)=>{try{const t=String(m||'erreur').slice(0,160)+(f?' ('+String(f).split('/').pop().split('?')[0].slice(0,30)+':'+(l||0)+')':''),L=lit().filter(x=>x.t!=t);L.push({q:new Date().toISOString().slice(0,16).replace('T',' '),t});localStorage.setItem(K,JSON.stringify(L.slice(-MAX)))}catch{}};
addEventListener('error',e=>{if(e.message)garde(e.message,e.filename,e.lineno)});addEventListener('unhandledrejection',e=>{const r=e.reason;if(r?.name!='AbortError')garde(r?.message||r)});
const version=async()=>{try{return(await caches.keys()).filter(k=>/^nivo-[0-9a-f]{10}$/.test(k)).map(k=>k.slice(5)).join(' / ')||'pas installée'}catch{return'inconnue'}};
const technique=async()=>{const n=navigator,t=(k=>{try{return Math.round((localStorage.getItem(k)||'').length/1000)}catch{return'?'}})('nivo-apercu-1');
 return[`Version : ${await version()}`,`Appareil : ${n.userAgent}`,`Écran : ${innerWidth} × ${innerHeight}, ${n.standalone||matchMedia('(display-mode:standalone)').matches?'appli installée':'navigateur'}`,`Réseau : ${n.onLine===false?'non':'oui'} · en ligne : ${typeof Ligne!='undefined'&&Ligne.lie()?Ligne.etat()||'en cours':'sans compte'} · ${t} Ko`,...lit().map(x=>`Erreur le ${x.q} : ${x.t}`)].join('\n')};
/* le panneau, affiché par bureau.js */
const panneau=e=>{let dit='',tech='';return{ouvre(){e.montre({b:'aide',x:{}});technique().then(t=>{tech=t;const p=document.getElementById('atech');if(p)p.textContent=t})},
 panneau:()=>`<h2 id="st" tabindex="-1">Un souci ?</h2><p class="s">Raconte avec tes mots. Une capture d’écran aide aussi beaucoup.</p><form class="form"><label for="adit">Qu’est-ce qui s’est passé ?</label><textarea id="adit" rows="4" maxlength="1500" placeholder="Ex. : j’ai scanné un lait et rien ne s’est passé">${e.esc(dit)}</textarea><p class="e" role="alert"></p><button class="p large">Envoyer par e-mail</button><button type="button" class="large" data-ae>Envoyer autrement</button></form><p class="s">Adresse : ${MAIL}</p><details><summary>Ce que j’ajoute à ton message</summary><p class="s">Rien sur ton stock ni ton argent.</p><pre id="atech">${e.esc(tech||'Un instant…')}</pre></details><div class="bas"><a class="t" href="donnees.html">Mes données personnelles</a></div>`,
 saisie(t){if(t.id=='adit')dit=t.value},
 message(){const v=!dit.trim();e.sh.querySelector('.e').textContent=v?'Écris d’abord ce qui s’est passé.':'';return v?'':`${dit.trim()}\n\n---\n${tech}`},
 // autre appli (messages, WhatsApp…), ou copie sur ordinateur
 async clic(b){if(!('ae'in b.dataset))return;const t=this.message();if(t&&await e.envoyer('NIVO, un souci :\n'+t)!==false){dit='';e.close()}},
 // l'appli de mail s'ouvre avec le message prêt ; on ne sait pas s'il est parti, donc le texte reste ici
 valider(){const t=this.message();if(t)location.href=`mailto:${MAIL}?subject=${encodeURIComponent('NIVO : un souci')}&body=${encodeURIComponent(t.slice(0,3500))}`}}};
return{MAIL,garde,lit,technique,panneau}})();
