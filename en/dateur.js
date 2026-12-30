// IRBAH en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* La date d'un emballage, tapée comme elle est écrite : 27/12/26, 271226, 05/01, 03/2027, « 27 DEC 26 ». Le calendrier du téléphone reste à côté.
   La date n'est jamais inventée : elle est toujours réécrite en toutes lettres pour être vérifiée, et rien n'est enregistré avant « Ajouter ».
   Sans jour (03/2027), c'est la fin du mois : ça n'existe que pour « De préférence avant ». Pour « À consommer jusqu'au », le jour est obligatoire.
   Le vrai champ reste <input type=date> (sa valeur est AAAA-MM-JJ) ; le champ à taper lui écrit dedans. */
const Dateur=(()=>{
const MO={jan:1,janv:1,janvier:1,fev:2,fevr:2,fevrier:2,feb:2,mar:3,mars:3,avr:4,avril:4,apr:4,mai:5,may:5,jun:6,juin:6,jul:7,juil:7,juillet:7,aou:8,aout:8,aug:8,sep:9,sept:9,septembre:9,oct:10,octobre:10,nov:11,novembre:11,dec:12,decembre:12,january:1,february:2,march:3,april:4,june:6,july:7,august:8,september:9,october:10,november:11,december:12};
const p2=n=>String(n).padStart(2,'0'),dernier=(a,m)=>new Date(a,m,0,12).getDate(),ecart=(a,b)=>Math.round((new Date(a+'T12:00')-new Date(b+'T12:00'))/864e5);
const aujourdhui=()=>{const d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
/* texte → {e:'2026-12-27'} | {e:'2027-03-31',fin:1} (mois sans jour, ou année seule : fin:2) | {mal:'pourquoi'} | null (vide ou pas fini) */
const lire=(texte,auj=aujourdhui())=>{const s=String(texte??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\u00a0/g,' ').trim(),an0=+auj.slice(0,4),L=[];let faux='';
 const an=a=>a==null||a===''?0:+a<100?2000+ +a:+a,plausible=a=>a>=an0-3&&a<=an0+15;
 const pose=(j,m,a)=>{a=an(a);if(m<1||m>12)return;if(!a){ // sans année : la plus proche d'aujourd'hui
   const C=[an0-1,an0,an0+1].filter(y=>j>=1&&j<=dernier(y,m)).map(y=>y+'-'+p2(m)+'-'+p2(j)).sort((x,y)=>Math.abs(ecart(x,auj))-Math.abs(ecart(y,auj)));if(C[0])L.push({e:C[0]});else faux=`${Region.jm(j,m)} doesn’t exist.`;return}
  if(!plausible(a))return;if(j<1||j>dernier(a,m)){faux=`${Region.jm(j,m,a)} doesn’t exist.`;return}L.push({e:a+'-'+p2(m)+'-'+p2(j)})};
 const mois=(m,a)=>{a=an(a);if(m>=1&&m<=12&&plausible(a))L.push({e:a+'-'+p2(m)+'-'+p2(dernier(a,m)),fin:1})};
 const deux=(a,b,t)=>Region.us?b>31?mois(a,t):b&&pose(b,a):b<=12?pose(a,b):mois(a,t),trois=(a,b,y)=>!Region.us?pose(a,b,y):b?pose(b,a,y):mois(a,y);
 if(!s)return null;
 const c=s.replace(/\D/g,''),seule=s.match(/(?:^|\bend (?:of )?)(20[2-9]\d)$/);if(seule&&+c.slice(-2)>12&&plausible(+seule[1]))return{e:seule[1]+'-12-31',fin:2};
 if(/^\d{1,2}([.\/ -])\d{1,2}\1\d{1,3}$/.test(s)&&!/\D\d\d$/.test(s))return null; // l'année n'est pas finie
 // rien que des chiffres : 0501, 271226, 032027, 27122026
 if(/^\d+$/.test(s)){const a=+c.slice(0,2),b=+c.slice(2,4);
  if(c.length==4){deux(a,b,b)}else if(c.length==6){if(!Region.us&&c.slice(2,4)=='20')mois(a,c.slice(2));else if(c.slice(4)=='20')return null;else trois(a,b,c.slice(4))}else if(c.length==8)trois(a,b,c.slice(4));else if(c.length<8)return null}
 else{let r=s;const prend=(re,f)=>{r=r.replace(re,(...x)=>{f(...x.slice(1));return' | '})};
  prend(/\b(20\d\d)[-\/.](\d{1,2})[-\/.](\d{1,2})(?!\d)/g,(a,m,j)=>pose(+j,+m,a));
  prend(/(?:^|[a-z:,]\s+)\b([a-z]{3,9})\.? (\d{1,2})(?:st|nd|rd|th)?,? (20\d\d|\d\d)\b/g,(m,j,a)=>{if(MO[m])pose(+j,MO[m],a)});
  const u=Region.us&&!L.length&&s.match(/^([a-z]{3,9})\.? (\d{1,2})(?:st|nd|rd|th)?$/);if(u&&MO[u[1]]&&(!plausible(2000+ +u[2])||/[a-z]$/.test(s))){pose(+u[2],MO[u[1]]);return L[0]||{mal:faux}}if(u&&MO[u[1]])return{mal:'Is that a day or a year? Type the full date, for example 12/27/26.'};
  prend(/(?:\b(\d{1,2})(?:st|nd|rd|th)?(?: of)?[ .\/-]*)?(?:^|\b|(?=[a-z]))([a-z]{3,9})\.?[ .\/-]*(20\d\d|\d\d)?(?![\d:])/g,(j,m,a)=>{const k=MO[m];if(!k)return;if(j)pose(+j,k,a);else if(a)mois(k,a)});
  // chaque morceau qui n'était pas un mois en lettres est relu tel quel
  r=s.replace(/\b(20\d\d)[-\/.](\d{1,2})[-\/.](\d{1,2})(?!\d)/g,' ');
  const sep=/[a-z]/.test(s)?'[.\\/-]':'[ .\\/-]';
  r=r.replace(RegExp(`(^|[^\\d])(\\d{1,2})${sep}(\\d{1,2})${sep}(\\d{4}|\\d{2})(?!\\d)`,'g'),(x,v,j,m,a)=>{if(a=='20'&&r.trim().endsWith('20')&&!/[a-z]/.test(s)){faux=faux||'…';return' '}trois(+j,+m,a);return v+' '});
  r=r.replace(/(^|[^\d.\/-])(\d{1,2})[.\/-](20\d\d)(?!\d)/g,(x,v,m,a)=>{mois(+m,a);return v+' '});
  r.replace(/(^|[^\d.\/-])(\d{1,2})[.\/-](\d{2})(?![\d.\/-])/g,(x,v,a,b)=>{deux(+a,+b,b)})}
 const U=[...new Map(L.map(x=>[x.e,x])).values()];
 if(U.length>1)return{mal:'There are several dates. Keep only the one that counts.'};if(U[0])return U[0];if(faux=='…')return null;
 return faux?{mal:faux+' Look at the pack again.'}:c.length>=6||/[a-z]{3}/.test(s)&&c.length>3?{mal:`I don’t understand this date. Type ${Region.J1}, for example.`}:null};
/* ajoute les barres pendant qu'on tape. Un seul chiffre suivi d'une barre, ou un 5 pour commencer, devient 05 */
const forme=v=>{if(/[^\d\/.\- ]/.test(v)||/^20\d\d[-\/.]/.test(v))return v;let d=v.trim().replace(/(^|\D)(\d)(?=[\/.\- ])/g,'$10$2').replace(/\D/g,'');if(d.length>8||/^20(1[3-9]|[2-9]\d)$/.test(d))return d.length>8?v:d;if((Region.us?/^[3-9]/:/^[4-9]/).test(d))d='0'+d;if(/^\d\d[4-9]/.test(d))d=d.slice(0,2)+'0'+d.slice(2);
 return(!Region.us&&d.slice(2,4)=='20'&&+d.slice(0,2)<=12?[d.slice(0,2),d.slice(2)]:[d.slice(0,2),d.slice(2,4),d.slice(4)]).filter(Boolean).join('/')};
const court=(e,fin)=>!e?'':fin==2?e.slice(0,4):fin?Region.us?e.slice(5,7)+'/00/'+e.slice(2,4):e.slice(5,7)+'/'+e.slice(0,4):Region.jm(e.slice(8),e.slice(5,7),e.slice(2,4));
const maj=t=>t[0].toUpperCase()+t.slice(1);
/* la date en toutes lettres, sous le champ */
const phrase=(e,fin,auj=aujourdhui())=>{const d=new Date(e+'T12:00'),k=ecart(e,auj),t=fin==2?'End of '+e.slice(0,4):fin?'End of '+d.toLocaleDateString(Region.loc,{month:'long',year:'numeric'}):maj(d.toLocaleDateString(Region.loc,{weekday:'long',day:'numeric',month:'long',year:'numeric'}));return t+(k<0?': that’s already passed':k==0?': that’s today':k==1?': that’s tomorrow':'')};
const AIDE=Region.us?'No day on it? Type 00 for the day: 03/00/27.':'No day on it? Type the month: 03/2027.';
const etat=(e,fin,mal)=>mal?['r',mal]:e?[ecart(e,aujourdhui())<0?'r':'ec',phrase(e,fin)]:['',AIDE];
/* id : celui du vrai champ. attr : attributs en plus pour le vrai champ */
const champ=({id,e='',fin=0,nom='',attr='',ph=`${Region.JJ}`,aide=1})=>{const[c,t]=e||aide?etat(e,fin):['',''];return`<div class="jma"><input id="${id}t" data-jma="${id}" inputmode="numeric" autocomplete="off" maxlength="40" placeholder="${ph}"${nom?` aria-label="${nom}"`:''} aria-describedby="${id}j" value="${court(e,fin)}"><span class="cal">${typeof Icones=='undefined'?'':`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${Icones.cal}"/></svg>`}<input id="${id}" type="date" ${attr} aria-label="${nom?nom+', in':'Choose in'} the calendar" value="${e}"${fin?` data-fin="${fin}"`:''} tabindex="-1"></span></div><p class="s jj ${c}" id="${id}j"${aide?'':' data-muet'} role="status">${t}</p>`};
/* ce qui empêche d'enregistrer, à demander avant les autres vérifications */
const mal=(id,mention)=>{const v=document.getElementById(id),t=document.getElementById(id+'t');if(!v||!t)return'';if(!v.value&&t.value.trim())return lire(t.value)?.mal||`The date isn’t complete. Type ${Region.J1}, for example.`;return mention=='DLC'&&v.dataset.fin?'“Use by” always has a day. Type the full date, or choose “Best before”.':''};
if(typeof document!='undefined'){
 const dit=(id,e,fin,m)=>{const p=document.getElementById(id+'j');if(!p)return;const[c,t]=!e&&!m&&'muet'in p.dataset?['','']:etat(e,fin,m);p.className='s jj '+c;if(p.textContent!=t)p.textContent=t};
 let nous=false;
 document.addEventListener('input',v=>{const x=v.target;
  if(x.dataset?.jma){const id=x.dataset.jma,d=document.getElementById(id),bout=x.selectionStart==null||x.selectionStart==x.value.length;
   if(bout&&/^insert/.test(v.inputType||'insert')){const f=forme(x.value);if(f!=x.value)x.value=f}
   const r=lire(x.value),e=r?.e||'',av=d.value+'|'+(d.dataset.fin||'');if(r?.fin)d.dataset.fin=r.fin;else delete d.dataset.fin;dit(id,e,r?.fin,r?.mal);
   if(av!=e+'|'+(r?.fin||'')){d.value=e;nous=true;d.dispatchEvent(new Event('input',{bubbles:true}));nous=false}
   // la date est entière : le clavier se ferme, il ne reste qu'à vérifier
   if(e&&bout&&e>=aujourdhui()&&x.value.replace(/\D/g,'').length>=6&&matchMedia('(pointer:coarse)').matches)x.blur()}
  else if(x.type=='date'&&!nous){const t=document.getElementById(x.id+'t');if(t?.dataset.jma==x.id){delete x.dataset.fin;t.value=court(x.value);dit(x.id,x.value)}}},true);
 // ordinateur : un clic n'importe où sur le bouton ouvre le calendrier (sur téléphone, c'est déjà le cas)
 document.addEventListener('click',v=>{if(v.target.matches?.('.cal input')&&matchMedia('(pointer:fine)').matches)try{v.target.showPicker()}catch{}})}
return{lire,forme,champ,mal,phrase,court}})();
if(typeof module!='undefined')module.exports=Dateur;
