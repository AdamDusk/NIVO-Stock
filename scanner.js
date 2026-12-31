/* Lecture des codes-barres dans le téléphone : gratuite, rien n'est envoyé.
   Scanner.ouvrir(code => …) : caméra en direct si elle est permise, sinon photo, sinon code tapé.
   Scanner.ouvrir(f, {titre,n,fin}) : à la suite. Le scanner reste ouvert, f(code) renvoie {t: texte, mal, n: total}, et fin() est appelée à la fermeture.
   Scanner.ouvrir(f, null, {dit,code}) : le produit d'avant vient d'être ajouté. On le dit, et son code n'est pas relu tant qu'il reste devant la caméra.
   Scanner.lire(image) -> code ou null. Lecteur : ZXing (licence MIT), dossier lecteur/. */
const Scanner=(()=>{
const $=i=>document.getElementById(i),F=['EAN13','EAN8','UPCA','UPCE'];
let pret,secours=false;
const script=u=>new Promise((ok,non)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>non(Error('lecteur'));document.head.append(s)});
// lecteur principal, sinon lecteur de secours en JavaScript simple (téléphones qui bloquent WebAssembly)
const charger=()=>pret??=(async()=>{try{
 if(!globalThis.ZXingWASM)await script('lecteur/zxing.js');
 const r=await fetch('lecteur/zxing_reader.wasm');if(!r.ok)throw Error('lecteur');
 await ZXingWASM.prepareZXingModule({overrides:{wasmBinary:await r.arrayBuffer()},fireImmediately:true})
 }catch{if(!globalThis.ZXing)await script('lecteur/secours.js');secours=true}})().catch(e=>{pret=null;throw e});
// chiffre de contrôle : un code mal lu ou mal tapé est refusé
const valide=c=>/^(\d{8}|\d{12,13})$/.test(c)&&[...c].reverse().reduce((s,x,i)=>s+ +x*(i%2?3:1),0)%10==0;
const net=c=>c.length==12?'0'+c:c;
const lireSecours=d=>{const g=new Uint8ClampedArray(d.width*d.height);for(let i=0;i<g.length;i++)g[i]=(d.data[i*4]*3+d.data[i*4+1]*6+d.data[i*4+2])/10;
 const Z=ZXing,R=new Z.MultiFormatReader();R.setHints(new Map([[Z.DecodeHintType.TRY_HARDER,true],[Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13,Z.BarcodeFormat.EAN_8,Z.BarcodeFormat.UPC_A]]]));
 try{return R.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.RGBLuminanceSource(g,d.width,d.height)))).getText()}catch{return''}};
const decode=async d=>{if(secours){const c=lireSecours(d);return valide(c)?net(c):null}
 const R=await ZXingWASM.readBarcodes(d,{formats:F,tryHarder:true,tryRotate:true,tryInvert:false,maxNumberOfSymbols:1});const c=R.find(r=>r.isValid!==false&&valide(r.text))?.text;return c?net(c):null};
// morceau central (zone) de l'image, réduit à max pixels, tourné de angle degrés
const pixels=(img,w,h,max,zone=1,angle=0)=>{const z=Math.min(1,max/(Math.max(w,h)*zone)),c=document.createElement('canvas'),sw=w*zone,sh=h*zone;c.width=Math.round(sw*z);c.height=Math.round(sh*z);const x=c.getContext('2d',{willReadFrequently:true});if(angle){x.translate(c.width/2,c.height/2);x.rotate(angle*Math.PI/180);x.translate(-c.width/2,-c.height/2)}x.drawImage(img,(w-sw)/2,(h-sh)/2,sw,sh,0,0,c.width,c.height);return x.getImageData(0,0,c.width,c.height)};
// photo floue : on redonne du contraste aux bords des barres (r = largeur du flou en pixels)
const net2=(d,r,k)=>{const{width:w,height:h}=d,n=w*h,g=new Float32Array(n),t=new Float32Array(n),f=new Float32Array(n);for(let i=0;i<n;i++)g[i]=(d.data[i*4]*3+d.data[i*4+1]*6+d.data[i*4+2])/10;
 const boite=(a,b,L,C,p,q)=>{for(let y=0;y<C;y++){let s=0;const o=y*q;for(let x=-r;x<L+r;x++){if(x+r<L)s+=a[o+(x+r)*p];if(x-r-1>=0)s-=a[o+(x-r-1)*p];if(x>=0&&x<L)b[o+x*p]=s/(Math.min(L-1,x+r)-Math.max(0,x-r)+1)}}};
 boite(g,t,w,h,1,w);boite(t,f,h,w,w,1);const o=new ImageData(w,h);for(let i=0;i<n;i++){const v=g[i]+k*(g[i]-f[i]);o.data[i*4]=o.data[i*4+1]=o.data[i*4+2]=v;o.data[i*4+3]=255}return o};
// du plus courant au plus difficile : taille, zone, angle, netteté
const ESSAIS=[[1600,1],[900,1],[1600,.6],[2400,.6],[500,1],[1600,.35],[1200,1],[1600,.6,20,2,2],[2400,.6,12,2,2],[900,.6,-12],[1600,.6,-20,2,2],[2400,.6,0,2,2],[1600,1,35],[1600,1,-35],[900,1,0,2,4],[2400,.6,0,1,2],[1200,.6,0,3,2],[1200,.6,0,6,4],[900,1,0,3,2],[700,.6,0,2,2],[2400,.35,0,2,2],[1600,.35,0,2,4]];
const image=async f=>{const url=URL.createObjectURL(f),i=new Image();i.src=url;await new Promise((ok,non)=>{i.onload=ok;i.onerror=()=>non(Error('photo'))});return i};
const lire=async f=>{const i=f instanceof Image?f:await image(f);await charger();try{
  for(const[m,z,a,r,k]of ESSAIS){let d=pixels(i,i.naturalWidth,i.naturalHeight,m,z,a);if(r)d=net2(d,r,k);const c=await decode(d);if(c)return c;await new Promise(r=>setTimeout(r))}return null}finally{if(i!==f)URL.revokeObjectURL(i.src)}};
let flux=null,suite=null,serie=null,avant=null,tour=0,direct=true; // direct : la vidéo est-elle permise ici ?
const dire=(t,mal)=>{$('sm').textContent=t.replace(/« /g,'«\u00a0').replace(/ »/g,'\u00a0»');$('sm').className=mal?'e':''};
const stop=()=>{tour++;flux?.getTracks().forEach(t=>t.stop());flux=null;$('sv').srcObject=null;$('scan').classList.remove('direct','bloque');lampe(0);$('sl').hidden=true};
// le bouton du flash : allumé ou éteint se lit aussi, pas seulement à la couleur
const lampe=on=>{$('sl').setAttribute('aria-pressed',!!on);$('sl').lastChild.data=on?'Flash allumé':'Flash'};
const vue=i=>{const v=$('si');if(v.src)URL.revokeObjectURL(v.src);v.hidden=!i;i?v.src=i.src:v.removeAttribute('src')};
const fermer=()=>{stop();vue();$('sb').textContent='Prendre en photo';$('scan').hidden=true;$('sz').hidden=true;const f=serie?.fin;suite=serie=null;document.dispatchEvent(new Event('scanner-ferme'));f?.()};
const compte=n=>{$('sz').hidden=!n;$('sz').textContent='Terminer · '+n};
const trouve=c=>{if(serie){navigator.vibrate?.(60);$('sc').value='';const o=serie;return Promise.resolve(suite(c)).then(r=>{if(serie!=o)return;dire(r.t,r.mal);if(r.n)compte(r.n);$('scan').classList.remove('bloque','vu');void $('cadre').offsetWidth;if(!r.mal)$('scan').classList.add('vu')})}
 const f=suite;navigator.vibrate?.(60);fermer();f?.(c)};
// vidéo refusée d'office : on ouvre tout de suite l'appareil photo du téléphone, sans bouton de plus
const sansVideo=()=>{direct=false;photo();if(matchMedia('(pointer:coarse)').matches)try{$('sp').click()}catch{}};
const PLACE='Place le code-barres dans le cadre.',place=()=>avant?avant.dit+' Au suivant.':PLACE,NOIRE='La caméra ne démarre pas. Prends le code en photo ou tape les chiffres.';
const video=async()=>{const me=++tour,t1=Date.now();if(!direct||!navigator.mediaDevices?.getUserMedia)return sansVideo();
 // quelque chose ne démarre pas : on le dit au lieu de laisser attendre, et on reprend si ça finit par venir. photo : elle peut aider, son bouton passe devant
 const veille=(ms,t,photo)=>{let dit=0;const id=setTimeout(()=>{if(me!=tour)return;dit=1;$('scan').classList.toggle('bloque',!!photo);dire(t)},ms);return()=>{clearTimeout(id);if(dit&&me==tour){$('scan').classList.remove('bloque');dire(place())}}};
 dire('J’ouvre la caméra…');let s;const accord=veille(8000,'Pas d’image ? Autorise la caméra, ou prends le code en photo.',1);
 try{s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1920},height:{ideal:1080}}})}
 catch(e){accord();if(me!=tour)return;if(Date.now()-t1<700)return sansVideo();direct=false;photo();return}
 accord();if(me!=tour||$('scan').hidden){s.getTracks().forEach(t=>t.stop());return}
 flux=s;const v=$('sv'),piste=s.getVideoTracks()[0];v.srcObject=s;$('scan').classList.add('direct');dire(place());
 const a={};piste.getCapabilities&&(()=>{const c=piste.getCapabilities();if(c.focusMode?.includes('continuous'))a.focusMode='continuous';if(c.zoom?.max>=2&&c.zoom.min<=2)a.zoom=2;if(Object.keys(a).length)piste.applyConstraints({advanced:[a]}).catch(()=>{})})(); // zoom ×2 : on reste à la distance où l'image est nette
 // flash. Certains téléphones annoncent leur lampe en retard, ou jamais : sur un téléphone on montre donc le bouton, et on essaie. Tablette, ordinateur : seulement si la lampe est annoncée.
 let refus=false;const annonce=()=>!!piste.getCapabilities?.().torch,tel=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<600,montre=()=>{if(me==tour)$('sl').hidden=refus||!(annonce()||tel)};montre();for(const t of[600,2000])setTimeout(montre,t);
 $('sl').onclick=async()=>{const on=$('sl').getAttribute('aria-pressed')!='true',sur=annonce(),mets=L=>piste.applyConstraints({advanced:L});$('sl').disabled=true;
  // le zoom et la mise au point sont redonnés avec la lampe, sinon le téléphone les oublie
  try{await(sur?mets([{...a,torch:on}]).catch(()=>mets([{torch:on}])):mets([{torch:on},...(Object.keys(a).length?[a]:[])]));if(me!=tour)return;lampe(on);
   if(on)dire(sur||piste.getSettings?.().torch?PLACE:'Rien ne s’allume ? Ce téléphone ne laisse pas Irbah utiliser le flash. Prends le code en photo.')}
  catch{if(me==tour){refus=true;$('sl').hidden=true;dire('Ce téléphone ne laisse pas Irbah utiliser le flash. Prends le code en photo.')}}finally{$('sl').disabled=false}};
 try{const image=veille(5000,NOIRE,1);await v.play();image();const lecteur=veille(8000,'Le lecteur met du temps à démarrer. Tape les chiffres écrits sous les barres.');await charger();lecteur()}catch(e){if(me==tour){stop();photo('Le lecteur n’a pas pu démarrer.')}return}
 let vu='',n=0,k=0;const Z=[[1280,.85],[1280,.55],[960,1],[1280,.85,35],[1280,.55,0,2,2],[1280,.7,18,2,2],[1280,.55],[1280,.7,-12],[960,1],[1280,.85,-35]];let t0=Date.now(),aide=0,sombre=0,der=avant?.code||'',vuA=der?Date.now()+1200:0,meme=0;
 while(me==tour){ // deux lectures identiques d'affilée pour être sûr
  if(v.videoWidth){const[m,z,a,r,f]=Z[k++%Z.length];let d=pixels(v,v.videoWidth,v.videoHeight,m,z,a);
   // trop sombre pour lire : on propose le flash, une fois
   if(!sombre&&Date.now()-t0>1500&&!$('sl').hidden&&$('sl').getAttribute('aria-pressed')=='false'){let q=0,nb=0;for(let i=0;i<d.data.length;i+=388){q+=d.data[i]+d.data[i+1]+d.data[i+2];nb+=3}if(q/nb<45){sombre=1;t0=Date.now();dire('Il fait sombre. Touche « Flash ».')}}
   if(r)d=net2(d,r,f);const c=await decode(d).catch(()=>null);if(me!=tour)return;if(c){n=c==vu?n+1:1;vu=c;
   // à la suite : le même produit ne recompte que s'il a quitté l'image un moment
   if(serie){if(c==der&&Date.now()-vuA<1300)vuA=Date.now();else if(n>1){der=c;vuA=Date.now();n=0;await trouve(c);t0=Date.now();aide=1}}
   else if(c==der&&Date.now()-vuA<1300){vuA=t0=Date.now();n=0;meme||=t0;if(meme>1&&t0-meme>3000){meme=1;dire('C’est encore le même produit. Éloigne-le, puis remontre-le pour l’ajouter aussi.')}}
   else if(n>1)return trouve(c)}
   const s=(Date.now()-t0)/1000,noire=!v.videoWidth||piste.muted; // muted : le téléphone a coupé la caméra (appel, bug d'iOS)
   if(noire){if(aide<3&&s>4){aide=3;$('scan').classList.add('bloque');dire(NOIRE)}}else if(aide==3){aide=0;t0=Date.now();$('scan').classList.remove('bloque');dire(PLACE)}else if(aide<1&&s>4){aide=1;dire('Je cherche… Mets les barres bien à plat face à toi, à 20 cm.')}else if(aide<2&&s>10){aide=2;$('scan').classList.add('bloque');dire('Je n’y arrive pas. Prends-le en photo ou tape les chiffres.')}}
  await new Promise(r=>setTimeout(r,40))}};
const photo=t=>{stop();dire(t||(avant?avant.dit+' ':'')+'Prends la photo à 20 cm du code, puis touche « Utiliser la photo ».',!!t);charger().catch(()=>{})};
const recu=async f=>{if(!f)return;stop();const me=tour;$('scan').classList.add('lit');dire('Je lis le code…');let i;
 try{i=await image(f)}catch{if(me==tour){$('scan').classList.remove('lit');dire('La photo n’est pas arrivée jusqu’ici. Réessaie, ou tape les chiffres.',1)}return}
 if(me!=tour)return;vue(i);
 try{const c=await lire(i);if(me!=tour)return;if(c){if(serie){vue();$('sb').textContent='Photo suivante'}return trouve(c)}$('sb').textContent='Reprendre la photo';dire('Je ne vois pas de code net. Recule à 20 cm, sans reflet, et réessaie.',1)}
 catch(e){if(me==tour)dire(e.message=='lecteur'?'Le lecteur ne démarre pas sur ce téléphone. Tape les chiffres sous le code.':'Je n’arrive pas à ouvrir cette photo. Tape les chiffres sous le code.',1)}finally{$('scan').classList.remove('lit')}};
const ouvrir=(f,o,av)=>{suite=f;serie=o||null;avant=av||null;$('st2').textContent=o?.titre||'Scanner';compte(o?.n||0);$('scan').classList.remove('vu');$('scan').hidden=false;vue();$('sc').value='';$('sl').hidden=true;$('st2').focus({preventScroll:true});video()};
$('sx').onclick=$('sz').onclick=fermer;$('sp').onclick=e=>{e.target.value=''};$('sp').onchange=e=>recu(e.target.files[0]);
$('sf').onsubmit=e=>{e.preventDefault();const c=$('sc').value.replace(/\D/g,'');valide(c)?trouve(net(c)):dire('Ce code n’est pas bon. Vérifie les chiffres sous les barres.',1)};
addEventListener('keydown',e=>{if(e.key=='Escape'&&!$('scan').hidden){e.stopImmediatePropagation();fermer()}},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&flux){stop();dire('Caméra en pause. Ferme et rouvre pour reprendre.')}});
return{ouvrir,lire,charger,valide,net}})();
