/* La date d'un emballage, tapée comme elle est écrite : 27/12/26, 271226, 05/01, 03/2027, « 27 DEC 26 ». Le calendrier du téléphone reste à côté.
   La date n'est jamais inventée : elle est toujours réécrite en toutes lettres pour être vérifiée, et rien n'est enregistré avant « Ajouter ».
   Sans jour (03/2027), c'est la fin du mois : ça n'existe que pour « De préférence avant ». Pour « À consommer jusqu'au », le jour est obligatoire.
   Le vrai champ reste <input type=date> (sa valeur est AAAA-MM-JJ) ; le champ à taper lui écrit dedans. */
const Dateur=(()=>{
const MO={jan:1,janv:1,janvier:1,fev:2,fevr:2,fevrier:2,feb:2,mar:3,mars:3,avr:4,avril:4,apr:4,mai:5,may:5,jun:6,juin:6,jul:7,juil:7,juillet:7,aou:8,aout:8,aug:8,sep:9,sept:9,septembre:9,oct:10,octobre:10,nov:11,novembre:11,dec:12,decembre:12};
const p2=n=>String(n).padStart(2,'0'),dernier=(a,m)=>new Date(a,m,0,12).getDate(),ecart=(a,b)=>Math.round((new Date(a+'T12:00')-new Date(b+'T12:00'))/864e5);
const aujourdhui=()=>{const d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
/* texte → {e:'2026-12-27'} | {e:'2027-03-31',fin:1} (mois sans jour, ou année seule : fin:2) | {mal:'pourquoi'} | null (vide ou pas fini) */
const lire=(texte,auj=aujourdhui())=>{const s=String(texte??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\u00a0/g,' ').trim(),an0=+auj.slice(0,4),L=[];let faux='';
 const an=a=>a==null||a===''?0:+a<100?2000+ +a:+a,plausible=a=>a>=an0-3&&a<=an0+15;
 const pose=(j,m,a)=>{a=an(a);if(m<1||m>12)return;if(!a){ // sans année : la plus proche d'aujourd'hui
   const C=[an0-1,an0,an0+1].filter(y=>j>=1&&j<=dernier(y,m)).map(y=>y+'-'+p2(m)+'-'+p2(j)).sort((x,y)=>Math.abs(ecart(x,auj))-Math.abs(ecart(y,auj)));if(C[0])L.push({e:C[0]});else faux=`Le ${j}/${p2(m)} n’existe pas.`;return}
  if(!plausible(a))return;if(j<1||j>dernier(a,m)){faux=`Le ${j}/${p2(m)}/${a} n’existe pas.`;return}L.push({e:a+'-'+p2(m)+'-'+p2(j)})};
 const mois=(m,a)=>{a=an(a);if(m>=1&&m<=12&&plausible(a))L.push({e:a+'-'+p2(m)+'-'+p2(dernier(a,m)),fin:1})};
 if(!s)return null;
 const c=s.replace(/\D/g,''),seule=s.match(/(?:^|\bfin )(20[2-9]\d)$/);if(seule&&+c.slice(-2)>12&&plausible(+seule[1]))return{e:seule[1]+'-12-31',fin:2};
 if(/^\d{1,2}([.\/ -])\d{1,2}\1\d{1,3}$/.test(s)&&!/\D\d\d$/.test(s))return null; // l'année n'est pas finie
 // rien que des chiffres : 0501, 271226, 032027, 27122026
 if(/^\d+$/.test(s)){const a=+c.slice(0,2),b=+c.slice(2,4);
  if(c.length==4){if(b<=12)pose(a,b);else mois(a,b)}else if(c.length==6){if(c.slice(2,4)=='20')mois(a,c.slice(2));else if(c.slice(4)=='20')return null;else pose(a,b,c.slice(4))}else if(c.length==8)pose(a,b,c.slice(4));else if(c.length<8)return null}
 else{let r=s;const prend=(re,f)=>{r=r.replace(re,(...x)=>{f(...x.slice(1));return' | '})};
  prend(/\b(20\d\d)[-\/.](\d{1,2})[-\/.](\d{1,2})(?!\d)/g,(a,m,j)=>pose(+j,+m,a));
  prend(/(?:\b(\d{1,2})(?:er)?[ .\/-]*)?(?:^|\b|(?=[a-z]))([a-z]{3,9})\.?[ .\/-]*(20\d\d|\d\d)?(?![\d:])/g,(j,m,a)=>{const k=MO[m];if(!k)return;if(j)pose(+j,k,a);else if(a)mois(k,a)});
  // chaque morceau qui n'était pas un mois en lettres est relu tel quel
  r=s.replace(/\b(20\d\d)[-\/.](\d{1,2})[-\/.](\d{1,2})(?!\d)/g,' ');
  const sep=/[a-z]/.test(s)?'[.\\/-]':'[ .\\/-]';
  r=r.replace(RegExp(`(^|[^\\d])(\\d{1,2})${sep}(\\d{1,2})${sep}(\\d{4}|\\d{2})(?!\\d)`,'g'),(x,v,j,m,a)=>{if(a=='20'&&r.trim().endsWith('20')&&!/[a-z]/.test(s)){faux=faux||'…';return' '}pose(+j,+m,a);return v+' '});
  r=r.replace(/(^|[^\d.\/-])(\d{1,2})[.\/-](20\d\d)(?!\d)/g,(x,v,m,a)=>{mois(+m,a);return v+' '});
  r.replace(/(^|[^\d.\/-])(\d{1,2})[.\/-](\d{2})(?![\d.\/-])/g,(x,v,a,b)=>{+b<=12?pose(+a,+b):mois(+a,b)})}
 const U=[...new Map(L.map(x=>[x.e,x])).values()];
 if(U.length>1)return{mal:'Il y a plusieurs dates. Garde seulement celle qui compte.'};if(U[0])return U[0];if(faux=='…')return null;
 return faux?{mal:faux+' Regarde encore l’emballage.'}:c.length>=6||/[a-z]{3}/.test(s)&&c.length>3?{mal:'Je ne comprends pas cette date. Tape par exemple 27/12/26.'}:null};
/* ajoute les barres pendant qu'on tape. Un seul chiffre suivi d'une barre, ou un 5 pour commencer, devient 05 */
const forme=v=>{if(/[^\d\/.\- ]/.test(v)||/^20\d\d[-\/.]/.test(v))return v;let d=v.trim().replace(/(^|\D)(\d)(?=[\/.\- ])/g,'$10$2').replace(/\D/g,'');if(d.length>8||/^20(1[3-9]|[2-9]\d)$/.test(d))return d.length>8?v:d;if(/^[4-9]/.test(d))d='0'+d;if(/^\d\d[4-9]/.test(d))d=d.slice(0,2)+'0'+d.slice(2);
 return(d.slice(2,4)=='20'&&+d.slice(0,2)<=12?[d.slice(0,2),d.slice(2)]:[d.slice(0,2),d.slice(2,4),d.slice(4)]).filter(Boolean).join('/')};
const court=(e,fin)=>!e?'':fin==2?e.slice(0,4):fin?e.slice(5,7)+'/'+e.slice(0,4):e.slice(8)+'/'+e.slice(5,7)+'/'+e.slice(2,4);
const maj=t=>t[0].toUpperCase()+t.slice(1);
/* la date en toutes lettres, sous le champ */
const phrase=(e,fin,auj=aujourdhui())=>{const d=new Date(e+'T12:00'),k=ecart(e,auj),t=fin==2?'Fin '+e.slice(0,4):fin?'Fin '+d.toLocaleDateString('fr-FR',{month:'long',year:'numeric'}):maj(d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}));return t+(k<0?' : c’est déjà passé':k==0?' : c’est aujourd’hui':k==1?' : c’est demain':'')};
const AIDE='Pas de jour écrit ? Tape le mois : 03/2027.';
const etat=(e,fin,mal)=>mal?['r',mal]:e?[ecart(e,aujourdhui())<0?'r':'ec',phrase(e,fin)]:['',AIDE];
/* id : celui du vrai champ. attr : attributs en plus pour le vrai champ */
const champ=({id,e='',fin=0,nom='',attr='',ph='JJ/MM/AA',aide=1})=>{const[c,t]=e||aide?etat(e,fin):['',''];return`<div class="jma"><input id="${id}t" data-jma="${id}" inputmode="numeric" autocomplete="off" maxlength="40" placeholder="${ph}"${nom?` aria-label="${nom}"`:''} aria-describedby="${id}j" value="${court(e,fin)}"><span class="cal">${typeof Icones=='undefined'?'':`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${Icones.cal}"/></svg>`}<input id="${id}" type="date" ${attr} aria-label="${nom?nom+', dans':'Choisir dans'} le calendrier" value="${e}"${fin?` data-fin="${fin}"`:''} tabindex="-1"></span></div><p class="s jj ${c}" id="${id}j"${aide?'':' data-muet'} role="status">${t}</p>`};
/* ce qui empêche d'enregistrer, à demander avant les autres vérifications */
const mal=(id,mention)=>{const v=document.getElementById(id),t=document.getElementById(id+'t');if(!v||!t)return'';if(!v.value&&t.value.trim())return lire(t.value)?.mal||'La date n’est pas finie. Tape par exemple 27/12/26.';return mention=='DLC'&&v.dataset.fin?'« À consommer jusqu’au » a toujours un jour. Tape la date entière, ou choisis « De préférence avant ».':''};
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
