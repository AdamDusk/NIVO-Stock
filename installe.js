/* NIVO comme une vraie appli : installation sur le téléphone, marche sans connexion, mises à jour. */
const Installe=(()=>{
const $=i=>document.getElementById(i),ua=navigator.userAgent,iOS=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1),android=/Android/.test(ua);
const dedans=()=>navigator.standalone===true||matchMedia('(display-mode:standalone)').matches;
let demande=null,fin=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();demande=e;if(!$('inst').hidden)peindre()});addEventListener('appinstalled',()=>{demande=null;if(!$('inst').hidden)fermer()});
const P={part:'M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1',plus:'M4 4h16v16H4zM12 8v8M8 12h8',ok:'M5 12l5 5 9-10',menu:'M12 5h.01M12 12h.01M12 19h.01'},etape=(p,t)=>`<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg><span>${t}</span></li>`;
// dans Instagram, WhatsApp… l'iPhone ne sait pas installer : il faut Safari
const ailleurs=iOS&&!/Safari\//.test(ua);
const peindre=()=>{const E=ailleurs?etape(P.part,'Copie le lien, puis ouvre-le dans <b>Safari</b>.'):iOS?etape(P.part,'Touche <b>Partager</b>. Si tu ne le vois pas, touche d’abord <b>⋯</b> en bas.')+etape(P.plus,'Descends et choisis <b>Sur l’écran d’accueil</b>.')+etape(P.ok,'Touche <b>Ajouter</b>, puis ouvre NIVO avec son icône.'):demande?'':android?etape(P.menu,'Ouvre le menu <b>⋮</b> de ton navigateur.')+etape(P.plus,'Choisis <b>Installer</b> ou <b>Ajouter à l’écran d’accueil</b>.'):/Chrome|Edg/.test(ua)?etape(P.plus,'Clique sur l’icône <b>Installer</b>, à droite de l’adresse du site.')+etape(P.menu,'Pas d’icône ? Menu <b>⋮</b>, puis <b>Installer NIVO</b>.'):etape(P.part,'Sur Mac : dans Safari, menu <b>Fichier</b>, puis <b>Ajouter au Dock</b>.')+etape(P.plus,'Sur Windows : ouvre ce site avec <b>Edge</b> ou <b>Chrome</b> pour l’installer.');
 $('ie').innerHTML=E;$('ie').hidden=!E;$('ib').hidden=!(demande||ailleurs);$('ib').textContent=ailleurs?'Copier le lien':'Installer';$('it').textContent='Installe NIVO sur '+(iOS||android?/iPad|Macintosh/.test(ua)?'ton iPad':'ton téléphone':'ton ordinateur');$('ip').textContent=iOS&&!ailleurs&&!Compte.actif?'Fais-le avant de commencer : ce que tu notes ici ne passe pas dans l’appli.':'Elle s’ouvre comme une appli, même sans connexion.'};
const ouvrir=f=>{fin=f||null;peindre();$('inst').hidden=false;$('it').focus({preventScroll:true})};
const fermer=()=>{$('inst').hidden=true;try{localStorage.setItem('nivo-installe','vu')}catch{}const f=fin;fin=null;f?.()};
$('in').onclick=fermer;$('ib').onclick=async()=>{if(ailleurs){try{await navigator.clipboard.writeText(location.href.split('?')[0]);$('ib').textContent='Lien copié'}catch{$('ip').textContent=location.href.split('?')[0]}return}
 const d=demande;demande=null;try{await d.prompt();if((await d.userChoice).outcome=='accepted')return fermer()}catch{}peindre()};
/* l'ancienne adresse (GitHub) : un nouveau venu part tout de suite à la bonne ; celui qui a déjà des données ici est prévenu, sans être déplacé */
const ADRESSE='https://nivo-stock.nivocorporation.workers.dev/',ancienne=location.hostname=='adamdusk.github.io';
if(ancienne)try{if(!Object.keys(localStorage).some(k=>k.startsWith('nivo-'))&&!/[?&#](code|error)=/.test(location.href))location.replace(ADRESSE)}catch{}
let vu=false;try{vu=!!localStorage.getItem('nivo-installe')}catch{}
// le téléphone garde les données plus sûrement si on le demande
if(dedans())navigator.storage?.persist?.().catch(()=>{});
/* nouvelle version : proposée, jamais imposée pendant qu'on travaille ; sinon elle s'installe à la prochaine ouverture */
const suivre=prevenir=>{if(!('serviceWorker'in navigator)||!/^https?:$/.test(location.protocol))return;let voulu=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(voulu)location.reload()});
 navigator.serviceWorker.register('sw.js').then(r=>{const pret=w=>prevenir(()=>{voulu=true;w.postMessage('maj')});if(r.waiting&&navigator.serviceWorker.controller)pret(r.waiting);
  const guette=w=>w?.addEventListener('statechange',()=>{if(w.state=='installed'&&navigator.serviceWorker.controller)pret(w)});
  guette(r.installing);r.addEventListener('updatefound',()=>guette(r.installing)); // elle peut avoir commencé avant qu'on écoute
  const voir=()=>{if(!document.hidden)r.update().catch(()=>{})};voir();document.addEventListener('visibilitychange',voir)}) // le navigateur seul peut attendre longtemps avant de vérifier
 .catch(e=>console.warn('Mode hors connexion indisponible',e))};
return{ADRESSE,ancienne,ouvrir,suivre,dedans,utile:()=>(iOS||android)&&!dedans(),premiere:()=>!vu}})();
