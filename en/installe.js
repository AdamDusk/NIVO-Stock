// Irbah en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* Irbah comme une vraie appli : installation sur le téléphone, marche sans connexion, mises à jour. */
const Installe=(()=>{
const $=i=>document.getElementById(i),ua=navigator.userAgent,iOS=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1),android=/Android/.test(ua);
const dedans=()=>navigator.standalone===true||matchMedia('(display-mode:standalone)').matches;
let demande=null,fin=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();demande=e;if(!$('inst').hidden)peindre()});addEventListener('appinstalled',()=>{demande=null;if(!$('inst').hidden)fermer()});
const P={part:Icones.partage,plus:Icones.ecran,ok:Icones.ok,menu:Icones.points},etape=(p,t)=>`<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg><span>${t}</span></li>`;
// ouvert depuis Instagram, Snapchat, TikTok… : leur navigateur ne sait pas installer, et Google y refuse la connexion. Il faut Safari ou Chrome.
// (Snapchat écrit « like Safari/ » dans sa signature : chercher « Safari » ne suffit pas)
const ailleurs=(iOS||android)&&!dedans()&&(/Snapchat|Instagram|FBA[NV]|TikTok|musical_ly|BytedanceWebview|\bLine\//i.test(ua)||(iOS?!/Safari\//.test(ua):/; wv\)/.test(ua)));
const peindre=()=>{const E=ailleurs?etape(P.part,iOS?'Copy the link, then open it in <b>Safari</b>.':'Copy the link, then open it in <b>Chrome</b>.'):iOS?etape(P.part,'Tap <b>Share</b>. If you can’t see it, tap <b>⋯</b> at the bottom first.')+etape(P.plus,'Scroll down and choose <b>Add to Home Screen</b>.')+etape(P.ok,'Tap <b>Add</b>, then open Irbah from its icon.'):demande?'':android?etape(P.menu,'Open the menu <b>⋮</b> in your browser.')+etape(P.plus,'Choose <b>Install</b> or <b>Add to Home screen</b>.'):/Chrome|Edg/.test(ua)?etape(P.plus,'Click the icon <b>Install</b>, to the right of the site’s address.')+etape(P.menu,'No icon? Menu <b>⋮</b>, then <b>Install Irbah</b>.'):etape(P.part,'On Mac: in Safari, menu <b>File</b>, then <b>Add to Dock</b>.')+etape(P.plus,'On Windows: open this site with <b>Edge</b> or <b>Chrome</b> to install it.');
 $('ie').innerHTML=E;$('ie').hidden=!E;$('ib').hidden=!(demande||ailleurs);$('ib').textContent=ailleurs?'Copy the link':'Install';$('it').textContent='Install Irbah on '+(iOS||android?/iPad|Macintosh/.test(ua)?'your iPad':'your phone':'your computer');$('ip').textContent=ailleurs?'This page is open inside another app, which can’t install Irbah.':iOS&&!Compte.actif?'Do it before you start: what you log here doesn’t carry over to the app.':'It opens like an app, even without a connection.'};
const ouvrir=f=>{fin=f||null;peindre();$('inst').hidden=false;$('it').focus({preventScroll:true})};
const fermer=()=>{$('inst').hidden=true;try{localStorage.setItem('nivo-installe','vu')}catch{}const f=fin;fin=null;f?.()};
$('in').onclick=fermer;$('ib').onclick=async()=>{if(ailleurs){try{await navigator.clipboard.writeText(location.href.split('?')[0]);$('ib').textContent='Link copied'}catch{$('ip').textContent=location.href.split('?')[0]}return}
 const d=demande;demande=null;try{await d.prompt();if((await d.userChoice).outcome=='accepted')return fermer()}catch{}peindre()};
/* les anciennes adresses (GitHub, puis celle au nom de NIVO) : un nouveau venu part tout de suite à la bonne ; celui qui a déjà des données ici est prévenu, sans être déplacé */
const ADRESSE='https://irbah.pages.dev/en',ancienne=/^(adamdusk\.github\.io|nivo-stock\.nivocorporation\.workers\.dev)$/.test(location.hostname);
if(ancienne)try{if(!Object.keys(localStorage).some(k=>k.startsWith('nivo-'))&&!/[?&#](code|error)=/.test(location.href))location.replace(new URL(location.pathname.replace(/^\/(NIVO-Stock|irbah)\//i,'/')+location.search,ADRESSE))}catch{}
let vu=false;try{vu=!!localStorage.getItem('nivo-installe')}catch{}
// le téléphone garde les données plus sûrement si on le demande
if(dedans())navigator.storage?.persist?.().catch(()=>{});
/* nouvelle version : proposée, jamais imposée pendant qu'on travaille ; sinon elle s'installe à la prochaine ouverture */
const suivre=prevenir=>{if(!('serviceWorker'in navigator)||!/^https?:$/.test(location.protocol))return;let voulu=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(voulu)location.reload()});
 navigator.serviceWorker.register('sw-en.js',{scope:'./en'}).then(r=>{const pret=w=>prevenir(()=>{voulu=true;w.postMessage('maj')});if(r.waiting&&navigator.serviceWorker.controller)pret(r.waiting);
  const guette=w=>w?.addEventListener('statechange',()=>{if(w.state=='installed'&&navigator.serviceWorker.controller)pret(w)});
  guette(r.installing);r.addEventListener('updatefound',()=>guette(r.installing)); // elle peut avoir commencé avant qu'on écoute
  const voir=()=>{if(!document.hidden)r.update().catch(()=>{})};voir();document.addEventListener('visibilitychange',voir)}) // le navigateur seul peut attendre longtemps avant de vérifier
 .catch(e=>console.warn('Offline mode unavailable',e))};
return{ADRESSE,ancienne,ailleurs,ouvrir,suivre,dedans,utile:()=>(iOS||android)&&!dedans(),premiere:()=>!vu}})();
