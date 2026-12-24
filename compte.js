/* Le compte : se connecter avec un code reçu par e-mail, créer son commerce en ligne, sortir, tout effacer.
   Compte.{actif,etat,panneau,clic,valider}. La session reste sur l'appareil ; aucun mot de passe n'existe. */
const Compte=(()=>{const K='nivo-compte',actif=!!(SERVEUR.url&&SERVEUR.cle);let ses=null,e=null;try{ses=JSON.parse(localStorage.getItem(K))}catch{}
const garde=s=>{ses=s;try{s?localStorage.setItem(K,JSON.stringify(s)):localStorage.removeItem(K)}catch{}};
class Souci extends Error{constructor(k,s){super(k);this.k=k;this.s=s}}
const appel=async(m,u,b,j)=>{let r;try{r=await fetch(SERVEUR.url+u,{method:m,headers:{apikey:SERVEUR.cle,'content-type':'application/json',prefer:'return=representation',...(j?{authorization:'Bearer '+j}:{})},body:b===undefined?undefined:JSON.stringify(b),signal:AbortSignal.timeout?.(15000)})}catch{throw new Souci('reseau')}
 const t=await r.text();let v=null;try{v=t?JSON.parse(t):null}catch{}if(!r.ok)throw new Souci(r.status==429?'trop':r.status>=500?'panne':v?.error_code||v?.code||'refus',r.status);return v};
const pose=v=>garde({j:v.access_token,r:v.refresh_token,fin:Date.now()+v.expires_in*1e3,mail:v.user.email,id:v.user.id,c:ses?.id==v.user.id?ses.c:null});
/* un jeton dure une heure : on le renouvelle avant. Une seule demande à la fois, même avec deux onglets ouverts. */
const verrou=f=>navigator.locks?navigator.locks.request('nivo-compte',f):f();
const jeton=async()=>{if(!ses)throw new Souci('dehors');if(ses.fin-Date.now()>6e4)return ses.j;return verrou(async()=>{try{ses=JSON.parse(localStorage.getItem(K))||ses}catch{}if(ses.fin-Date.now()>6e4)return ses.j;
 try{pose(await appel('POST','/auth/v1/token?grant_type=refresh_token',{refresh_token:ses.r}))}catch(x){if(x.s>=400&&x.s<500&&x.k!='trop'){garde(null);throw new Souci('dehors')}throw x}return ses.j})};
const api=async(m,u,b)=>appel(m,'/rest/v1/'+u,b,await jeton());
const envoie=mail=>appel('POST','/auth/v1/otp',{email:mail,create_user:true});
const verifie=async(mail,code)=>pose(await appel('POST','/auth/v1/verify',{type:'email',email:mail,token:code}));
const commerces=async()=>{const L=await api('GET','membres?select=role,prenom,commerces(id,nom,type)&personne=eq.'+ses.id+'&order=depuis');const l=L.map(x=>({id:x.commerces.id,n:x.commerces.nom,t:x.commerces.type,r:x.role}));garde({...ses,c:l});return l};
const creer=async a=>{await api('POST','rpc/creer_commerce',{nom:a.shop,type:a.type=='ff'?'ff':'epi',besoin:a.need||'tout',prenom:a.nom||''});return commerces()};
const sortir=async()=>{const j=ses?.j;garde(null);if(j)appel('POST','/auth/v1/logout?scope=local',{},j).catch(()=>{})};
const effacer=async()=>{await api('POST','rpc/effacer_mon_compte',{});garde(null)};
const DIT={reseau:'Pas de connexion internet. Réessaie dans un moment.',trop:'Trop d’essais. Attends quelques minutes.',panne:'Le service ne répond pas. Réessaie plus tard.',dehors:'Ta connexion a expiré. Reconnecte-toi.',otp_expired:'Ce code n’est pas bon ou il est trop vieux.',over_email_send_rate_limit:'Trop de codes demandés. Attends quelques minutes.',email_address_invalid:'Cette adresse n’existe pas.',validation_failed:'Vérifie l’adresse e-mail.',signup_disabled:'Les nouveaux comptes sont fermés pour le moment.',otp_disabled:'Cette adresse n’a pas de compte.',email_address_not_authorized:'L’envoi d’e-mails n’est pas encore réglé.'};
const dit=x=>DIT[x.k]||'Ça n’a pas marché. Réessaie.';

/* --- Panneau --- */
const h2=(t,p)=>`<h2 id="st" tabindex="-1">${t}</h2>${p?`<p class="s">${p}</p>`:''}`,err='<p class="e" role="alert"></p>';
const P={
mail:x=>h2('Mon compte','Pour retrouver ton commerce sur tous tes appareils. Pas de mot de passe : tu reçois un code.')+`<form class="form" novalidate><label for="km">Ton e-mail</label><input id="km" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="120" value="${e.esc(x.mail||'')}">${err}<button class="p large">Recevoir mon code</button></form>`,
code:x=>h2('Ton code',`Envoyé à ${e.esc(x.mail)}. Regarde aussi dans les indésirables.`)+`<form class="form"><label for="kc">Les 6 chiffres</label><input id="kc" class="kc" inputmode="numeric" autocomplete="one-time-code" maxlength="8">${err}<button class="p large">Me connecter</button><div class="bas"><button type="button" class="t" data-kz="encore">Renvoyer un code</button><button type="button" class="t" data-kz="autre">Changer d’adresse</button></div></form>`,
nom:()=>h2('Ton commerce','C’est ce nom qui sera gardé en ligne.')+`<form class="form"><label for="kn">Son nom</label><input id="kn" maxlength="40" value="${e.esc(e.a().shop||'')}" autocomplete="organization">${err}<button class="p large">Créer mon commerce</button></form>`,
charge:()=>h2('Mon compte')+'<p class="s" role="status">Un instant…</p>'+err+'<div class="act"><button class="one" data-kz="relance" hidden>Réessayer</button></div>',
dedans:()=>h2('Mon compte',e.esc(ses.mail))+`<ul class="fic">${(ses.c||[]).map(c=>`<li><span>${e.esc(c.n)}</span><b>${c.r=='patron'?'Patron':'Employé'}</b></li>`).join('')}</ul><p class="carte">Ton compte est prêt. Pour l’instant, tes produits et ton argent restent sur cet appareil : ils ne sont pas encore en ligne.</p>${err}<div class="act"><button class="one" data-kz="sortir">Me déconnecter</button></div><div class="bas"><button class="t x" data-kz="effacer">Effacer mon compte</button></div>`,
effacer:()=>h2('Effacer ton compte ?','Ton compte et ton commerce en ligne sont supprimés pour toujours. Ce qui est sur cet appareil reste.')+err+'<div class="act"><button class="p" data-kz="oui">Oui, effacer</button><button class="one" data-kz="non">Garder mon compte</button></div>'};
const va=(k,x={})=>{e.montre({k,x:{...e.cur()?.x,...x}});if(k!='charge')e.sh.querySelector('.form input')?.focus({preventScroll:true})},ici=c=>e.cur()===c;
/* lance une demande : bouton occupé, message clair si ça échoue, et rien si le panneau a été fermé entre-temps */
const fais=async(b,f)=>{const c=e.cur(),p=()=>e.sh.querySelector('.e');if(c.occupe)return;c.occupe=1;if(b)b.disabled=true;if(p())p().textContent='';try{await f(()=>ici(c))}catch(x){if(!(x instanceof Souci))console.error(x);if(ici(c)){if(x.k=='dehors'){va('mail');p().textContent=dit(x)}else{p().textContent=dit(x);const r=e.sh.querySelector('[data-kz=relance]');if(r){r.hidden=false;e.sh.querySelector('[role=status]').hidden=true}}}}finally{c.occupe=0;if(b)b.disabled=false}};
const entre=()=>{va('charge');return fais(null,async la=>{const L=await commerces();if(!la())return;va(L.length?'dedans':'nom')})};
const ouvrir=()=>ses?(ses.c?.length?va('dedans'):entre()):va('mail');
const valider=()=>{const c=e.cur(),b=e.sh.querySelector('.form .p'),faux=t=>{e.sh.querySelector('.e').textContent=t};
 if(c.k=='mail'){const m=e.sh.querySelector('#km').value.trim().toLowerCase();if(!/^\S+@\S+\.\S{2,}$/.test(m))return faux('Vérifie l’adresse e-mail.');return fais(b,async la=>{await envoie(m);if(la())va('code',{mail:m})})}
 if(c.k=='code'){const n=e.sh.querySelector('#kc').value.replace(/\D/g,'');if(n.length<6)return faux('Il faut les 6 chiffres.');return fais(b,async la=>{await verifie(c.x.mail,n);if(la())await entre()})}
 if(c.k=='nom'){const n=e.sh.querySelector('#kn').value.trim();if(!n)return faux('Écris le nom de ton commerce.');return fais(b,async la=>{await creer({...e.a(),shop:n});e.nomme(n);if(la())va('dedans')})}};
const clic=b=>{const z=b.dataset.kz,c=e.cur();if(z=='autre')va('mail');if(z=='relance')entre();if(z=='encore')fais(b,async la=>{await envoie(c.x.mail);if(la())e.toast('Nouveau code envoyé')});if(z=='sortir')fais(b,async()=>{await sortir();e.close();e.toast('Déconnecté. Tes données restent sur cet appareil.')});if(z=='effacer')va('effacer');if(z=='non')va('dedans');if(z=='oui')fais(b,async()=>{await effacer();e.close();e.toast('Compte effacé')})};
return{actif,lie:x=>e=x,ouvrir,valider,clic,panneau:()=>P[e.cur().k](e.cur().x),mail:()=>ses?.mail||'',api,jeton}})();
