/* Irbah sans connexion : l'appli est gardée dans le téléphone, puis mise à jour quand une nouvelle version est en ligne.
   Fabriqué par outils/version.js : ne pas modifier sw.js à la main. La base de produits n'est gardée que morceau par morceau, quand on s'en sert. */
const V='@@NOM@@-@@VERSION@@',BASE='nivo-base-2',F=@@FICHIERS@@;
// seules l'appli et la page des données viennent du téléphone : toute autre page se lit en ligne, même une page inventée plus tard
const CHEZ=new URL('@@ACCUEIL@@',location).pathname,chez=p=>p==CHEZ||p==CHEZ+(CHEZ.endsWith('/')?'index.html':'.html')||/\/@@DONNEES@@(\.html)?$/.test(p);
// les versions d'avant ouvraient l'appli à la place d'une page qu'elles ne connaissaient pas (/discover, /try…). Leur réserve n'a pas la marque « ./chez » :
// dans ce cas seulement, on prend le relais tout de suite et on rouvre la bonne page
const vieilles=()=>caches.keys().then(K=>K.filter(k=>k.startsWith('@@NOM@@-')&&k!=V&&k!=BASE)),egarees=async()=>{try{const K=await vieilles(),M=await Promise.all(K.map(async k=>(await caches.open(k)).match('./chez')));if(!K.length||M.every(Boolean))return[];
 return(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(w=>{const p=new URL(w.url).pathname;return w.url.startsWith(self.registration.scope)&&!chez(p)&&!/\/(decouvrir|demo)$/.test(p)})}catch{return[]}};
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(V);await c.addAll(F.map(u=>new Request(u,{cache:'reload'})));await c.put('./chez',new Response(''));if((await egarees()).length)self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{const L=await egarees();await Promise.all((await vieilles()).map(k=>caches.delete(k)));await self.clients.claim();for(const w of L)w.navigate?.(w.url).catch(()=>{})})()));
self.addEventListener('message',e=>{if(e.data!='maj')return;self.skipWaiting();if(!self.registration.waiting&&!self.registration.installing)e.source?.navigate?.(e.source.url).catch(()=>{})});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!='GET'||u.origin!=location.origin||@@AILLEURS@@.test(u.pathname)||u.search=='?demo'||r.mode=='navigate'&&!chez(u.pathname))return; // la présentation et la démonstration se lisent en ligne, elles ne sont pas dans l'appli ; l'autre langue a son propre programme
 e.respondWith((async()=>{const c=await caches.open(V),x=await c.match(r.mode!='navigate'?r:/\/@@DONNEES@@(\.html)?$/.test(u.pathname)?'@@DONNEES@@.html':'@@ACCUEIL@@',{ignoreSearch:true});
  // Cloudflare renvoie donnees.html vers donnees : le navigateur refuse une page gardée avec sa redirection, on la rend à neuf
  if(x)return x.redirected?new Response(x.body,{status:x.status,headers:x.headers}):x;
  if(!u.pathname.includes('/base/'))return fetch(r);
  const b=await caches.open(BASE),y=await b.match(r);if(y)return y;const n=await fetch(r);if(n.ok)await b.put(r,n.clone()).catch(()=>{});return n})())});
