// IRBAH en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* Les longues listes : un rayon à la fois, avec une recherche et le scan. Sert à l'inventaire et à « Compter ce qu'il reste ».
   Jusqu'à SEUIL lignes, tout tient sur la page et rien de tout ça ne s'affiche. Rayons(env) reçoit les outils d'app.js. */
const Rayons=e=>{
const{esc,ic,I,$}=e,SEUIL=30;let ou=null,q='',vue=null;
/* v : { choix : [{ k, t, ok }], liste(k) : les lignes d'un rayon, trouve(mot) : celles qui répondent, rien : ce qu'on dit sinon } */
const contenu=()=>q.trim()?vue.trouve(q.trim())||`<p class="s rien">No “${esc(q.trim())}” to count.</p>`:vue.liste(ou);
const ecran=v=>{vue=v;if(!v.choix.some(c=>c.k===ou))ou=(v.choix.find(c=>!c.ok)||v.choix[0]).k;
 return`<div class="ligne"><input id="rq" type="search" placeholder="Search for a product" aria-label="Search for a product" autocomplete="off" value="${esc(q)}"><button type="button" data-do="cherchescan" aria-label="Search by scanning">${ic(I.code)}</button></div>`
 +(v.choix.length>1?`<div class="defile" role="group" aria-label="Section">${v.choix.map(c=>`<button data-ry="${esc(c.k)}" aria-pressed="${!q.trim()&&c.k===ou}"${c.ok?` class="ok” aria-label="${esc(c.t)}, counted”`:''}>${c.ok?ic(I.ok):''}${esc(c.t)}</button>`).join('')}</div>`:'')+`<div id="rl">${contenu()}</div>`};
// pendant une recherche, le bouton du rayon s'efface : on ne valide pas un rayon qu'on ne voit pas
const signes=()=>{document.querySelectorAll('[data-ry]').forEach(b=>b.setAttribute('aria-pressed',!q.trim()&&b.dataset.ry===ou));const b=$('ryb');if(b)b.hidden=!!q.trim()};
const cherche=t=>{q=t;$('rl').innerHTML=e.fine(contenu());signes()};
return{SEUIL,ecran,cherche,signes,debut(){ou=null;q=''},met(t){q=t},ou:()=>ou,mot:()=>q.trim(),
 clic(d){if(!('ry'in d))return false;ou=d.ry;q='';e.draw();return true},
 suivant(){const L=vue.choix,i=L.findIndex(c=>c.k===ou),n=[...L.slice(i+1),...L.slice(0,i)].find(c=>!c.ok);if(n)ou=n.k;q='';e.draw();scrollTo(0,0);return n}}};
