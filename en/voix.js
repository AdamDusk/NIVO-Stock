// Irbah en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* Parler à Léo : la voix passe par le téléphone ou le navigateur, jamais par une IA payante.
   Voix.ecouter({pret,partiel,fini,rate}) : vrai si l'écoute démarre, faux s'il faut passer par le micro du clavier.
   rate reçoit : page, refuse, micro, vocale, dictee, occupe, reseau, muet ou silence. */
const Voix=(()=>{
const R=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition,ua=navigator.userAgent;
// dans une appli (Claude, Instagram…) l'iPhone bloque le micro des pages ; et dans Irbah installé sur l'écran d'accueil, start() fige toute la page (bug d'iOS, WebKit 321436) :
// ne jamais l'appeler là, le micro du clavier fait le même travail
const iOS=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1),direct=!!R&&!(iOS&&(navigator.standalone===true||!/Safari\//.test(ua)));
const CAUSE={'not-allowed':'refuse','service-not-allowed':'dictee','audio-capture':'occupe',network:'reseau'};
// Safari dit précisément qui bloque : la page, la personne, les réglages de l'iPhone ou la dictée
const raison=e=>{const m=e.message||'';return/^Permission is denied/i.test(m)?'page':/^Microphone permission/i.test(m)?'micro':/service permission/i.test(m)?'vocale':CAUSE[e.error]||(e.error=='no-speech'||e.error=='aborted'?'':'muet')};
let r=null,arret=null;
const stop=()=>arret?.();
const annule=()=>{const x=r;r=arret=null;try{x?.abort()}catch{}};
const ecouter=({pret,partiel,fini,rate})=>{if(!direct)return false;annule();
 const x=r=new R();x.lang=Region.loc;x.interimResults=true;x.continuous=false;x.maxAlternatives=1;
 let t='',vu=false,cause='',m;const dans=(f,ms)=>{clearTimeout(m);m=setTimeout(f,ms)};
 const fin=()=>{clearTimeout(m);if(r!=x)return;r=arret=null;try{x.abort()}catch{}if(t)fini(t);else rate(cause||(vu?'silence':'muet'))};
 // l'iPhone n'annonce pas toujours la fin : on arrête nous-mêmes après un silence, et on n'attend pas sa réponse plus d'une seconde et demie
 const halte=arret=()=>{if(r!=x)return;try{x.stop()}catch{}dans(fin,1500)};
 const demarre=()=>{if(vu||r!=x)return;vu=true;pret?.();dans(halte,9000)};
 x.onstart=x.onaudiostart=demarre;
 x.onresult=e=>{if(r!=x)return;demarre();let n='';for(let i=0;i<e.results.length;i++)n+=' '+(e.results[i][0]?.transcript||'');n=n.replace(/\s+/g,' ').trim();if(n&&n!=t){t=n;partiel(t)}if(t)dans(halte,2000)};
 // après un refus, Safari envoie l'erreur mais jamais la fin : ne pas l'attendre
 x.onerror=e=>{if(r!=x)return;cause=raison(e);dans(fin,250)};x.onend=fin;
 dans(fin,60000); // le temps de répondre aux demandes d'autorisation
 try{x.start()}catch{clearTimeout(m);r=arret=null;return false}return true};
return{ecouter,stop,annule,direct}})();
