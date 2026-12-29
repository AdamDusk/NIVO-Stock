/* NIVO sans connexion : l'appli est gardée dans le téléphone, puis mise à jour quand une nouvelle version est en ligne.
   Fabriqué par outils/version.js : ne pas modifier sw.js à la main. La base de produits n'est gardée que morceau par morceau, quand on s'en sert. */
const V='nivo-@@VERSION@@',BASE='nivo-base-2',F=@@FICHIERS@@;
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(K=>Promise.all(K.filter(k=>k.startsWith('nivo-')&&k!=V&&k!=BASE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data=='maj')self.skipWaiting()});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!='GET'||u.origin!=location.origin||/\/(decouvrir|demo)(\.html)?$/.test(u.pathname)||u.search=='?demo')return; // la présentation et la démonstration se lisent en ligne, elles ne sont pas dans l'appli
 e.respondWith((async()=>{const c=await caches.open(V),x=await c.match(r.mode!='navigate'?r:/\/donnees(\.html)?$/.test(u.pathname)?'donnees.html':'./',{ignoreSearch:true});
  // Cloudflare renvoie donnees.html vers donnees : le navigateur refuse une page gardée avec sa redirection, on la rend à neuf
  if(x)return x.redirected?new Response(x.body,{status:x.status,headers:x.headers}):x;
  if(!u.pathname.includes('/base/'))return fetch(r);
  const b=await caches.open(BASE),y=await b.match(r);if(y)return y;const n=await fetch(r);if(n.ok)await b.put(r,n.clone()).catch(()=>{});return n})())});
