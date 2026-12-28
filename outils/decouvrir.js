// Le site de NIVO : peu de mots et beaucoup d'appli, lisible partout, vrai (métiers de l'appli, images présentes, rien d'extérieur), et ses boutons ouvrent NIVO, même chez ceux qui l'ont installé.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), M = require('../metiers.js'), pales = require('./contraste.js');
const R = path.join(__dirname, '..'), O = (process.env.NIVO_ESSAIS || require('os').tmpdir()) + '/', T = { html: 'text/html', js: 'text/javascript', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2', webmanifest: 'application/json' };
let n = 0, bad = 0; const ok = (c, m, x) => { n++; if (!c) bad++; console.log((c ? 'ok   ' : 'RATÉ ') + m, c || x === undefined ? '' : JSON.stringify(x).slice(0, 600)); };
const page = fs.readFileSync(R + '/decouvrir.html', 'utf8');
(async () => {
  // le même comportement que Cloudflare : /decouvrir sert decouvrir.html, /decouvrir.html y renvoie
  const srv = http.createServer((q, r) => { let u = q.url.split('?')[0]; if (/\.html$/.test(u) && u != '/index.html') { r.writeHead(307, { location: u.slice(0, -5) }); return r.end(); } const f = R + (u == '/' ? '/index.html' : fs.existsSync(R + u + '.html') ? u + '.html' : u); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.setHeader('content-type', T[f.split('.').pop()] || ''); r.end(u == '/serveur.js' ? "const SERVEUR={url:'',cle:''}" : fs.readFileSync(f)); });
  await new Promise(f => srv.listen(0, f)); const U = 'http://localhost:' + srv.address().port, b = await chromium.launch();

  // le fond : rien d'inventé, rien d'extérieur
  const noms = [...page.matchAll(/data-m="\w+"[^>]*>([^<]+)<\/button>/g)], K = Object.keys(M.noms).filter(k => k != 'aut');
  ok(noms.map(x => x[1]).join() == K.map(k => M.noms[k]).join(), 'les métiers sont ceux de l’appli, dans le même ordre', noms.map(x => x[1]));
  // peu de mots : l'appli se montre, elle ne se raconte pas
  const texte = h => h.replace(/<[^>]+>/g, ' ').replace(/&\w+;/g, ' ').split(/[\s\u00a0\u202f]+/).filter(x => /[\wÀ-ÿ]/.test(x)).length, titres = [...page.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map(x => [x[1].replace(/<[^>]+>/g, ''), texte(x[1])]);
  ok(texte(page.split('<main>')[1].split('</main>')[0]) <= 210, 'moins de 210 mots en tout', texte(page.split('<main>')[1].split('</main>')[0])); ok(titres.every(x => x[1] <= 16), 'une phrase courte par écran', titres.filter(x => x[1] > 16));
  const prog = [...page.matchAll(/<script([^>]*)>/g)].map(x => x[1].trim()), site = fs.readFileSync(R + '/vitrine/site.js', 'utf8');
  ok(prog.join() == 'src="vitrine/site.js",type="application/ld+json"' && !/https?:\/\/(?!nivo-stock\.nivocorporation\.workers\.dev|schema\.org")/i.test(page), 'un seul programme, le nôtre, et aucune adresse extérieure', prog);
  ok(!/fetch|XMLHttp|sendBeacon|WebSocket|cookie|localStorage|https?:/.test(site), 'ce programme n’envoie et ne garde rien'); ok(JSON.parse(page.match(/ld\+json">([^<]+)</)[1]).name == 'NIVO', 'fiche pour les moteurs de recherche lisible');
  ok(!/\bIA\b|intelligence artificielle|\bERP\b|leader|révolution|bientôt disponible/i.test(page.replace(/<[^>]+>/g, ' ')), 'ni surpromesse, ni fonction qui n’existe pas');
  ok(!/conforme|garanti|n°\s?1|clients satisfaits|témoignage|HACCP/i.test(page), 'ni promesse de conformité, ni faux avis');
  ok(/commerce d’exemple/.test(page) && /phase d’essai/.test(page) && /À toujours vérifier sur l’emballage/.test(page) && /sans lien avec la caisse/.test(page), 'dit que c’est un exemple, un essai, sans lien avec la caisse, et de vérifier l’emballage');
  const og = page.match(/og:image" content="[^"]*workers\.dev\/([^"]+)/)?.[1]; ok(og && fs.statSync(R + '/' + og).size < 3e5, 'image de partage présente et légère', og);
  ok(page.includes('mailto:' + fs.readFileSync(R + '/aide.js', 'utf8').match(/MAIL='([^']+)'/)[1]), 'la même adresse que dans l’appli');

  await Promise.all([[320, 568], [390, 844], [768, 1024], [860, 700], [1360, 850]].flatMap(([w, h]) => ['light', 'dark'].map(async m => {
    const v = w + (m == 'dark' ? ' sombre' : '') + ' : ', p = await b.newPage({ viewport: { width: w, height: h }, colorScheme: m, reducedMotion: 'reduce' }), E = [];
    p.on('pageerror', e => E.push(e.message)); p.on('console', x => x.type() == 'error' && E.push(x.text())); p.on('requestfailed', x => E.push(x.url()));
    await p.goto(U + '/decouvrir'); await p.evaluate(async () => { for (const i of document.images) { i.loading = 'eager'; await i.decode().catch(() => {}); } await document.fonts.ready; });
    const r = await p.evaluate(() => {
      const vis = [...document.querySelectorAll('body *')].filter(e => e.offsetParent && [...e.childNodes].some(x => x.nodeType == 3 && x.data.trim()));
      return { large: document.documentElement.scrollWidth, petit: vis.filter(e => parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.textContent.slice(0, 30)), cassees: [...document.images].filter(i => !i.naturalWidth).map(i => i.src), sansAlt: [...document.images].filter(i => !i.hasAttribute('alt')).length, formes: [...document.images].filter(i => i.hasAttribute('width') && Math.abs(i.naturalWidth / i.naturalHeight - i.getAttribute('width') / i.getAttribute('height')) > .01).map(i => i.currentSrc),
        boutons: [...document.querySelectorAll('.p,.barre a,.barre button,.choix button,.aide button,footer nav a')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 47.9).map(e => e.textContent), titre: (() => { const g = document.createRange(); g.selectNodeContents(document.querySelector('h1')); return g.getClientRects().length; })(), appli: document.querySelector(innerWidth < 720 ? '.demo .tel' : '.ecran').getBoundingClientRect().top,
        cta: document.querySelector('.hero .p').getBoundingClientRect().bottom, sombre: [...document.images].filter(i => /vitrine/.test(i.currentSrc)).filter(i => !/leo\.webp/.test(i.currentSrc) && !i.closest('.nuit')).every(i => /sombre/.test(i.currentSrc) == matchMedia('(prefers-color-scheme:dark)').matches) };
    });
    ok(r.large <= w, v + 'rien ne dépasse', r.large); ok(!r.petit.length, v + 'textes en 16 au moins', r.petit); ok(!r.cassees.length && !r.sansAlt && !r.formes.length && r.sombre, v + 'images présentes, décrites, bien proportionnées, au bon mode', r);
    ok(!r.boutons.length, v + 'boutons de 48 au moins', r.boutons); ok(r.titre <= (w < 720 ? 2 : 1), v + 'le titre tient en une ou deux lignes', r.titre); ok(r.cta <= h && r.appli <= h * (h < 600 ? .62 : .5), v + 'le bouton et l’appli se voient sans défiler', [r.cta, r.appli]);
    const c = await pales(p); ok(!c.length, v + 'textes lisibles (4,5 au moins)', c); ok(!E.length, v + 'aucune erreur', E); await p.screenshot({ path: O + `dec-${w}-${m}.png`, fullPage: true }); await p.close();
  })));

  // le mouvement ne cache jamais rien : en défilant, tout finit par apparaître ; et sans programme, tout est là
  const vues = async (w, h) => { const p = await b.newPage({ viewport: { width: w, height: h } }), E = []; p.on('pageerror', e => E.push(e.message)); await p.goto(U + '/decouvrir'); const D = [];
    const H = await p.evaluate(() => document.documentElement.scrollHeight); for (let y = 0; y < H; y += h * .6) { await p.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), y); await p.waitForTimeout(60); D.push(await p.evaluate(() => [[...document.querySelectorAll('.p')].filter(e => { const r = e.getBoundingClientRect(); return r.bottom > 80 && r.top < innerHeight; }).length, document.querySelector('.barre').classList.contains('loin')])); }
    await p.waitForTimeout(2600); const caches = await p.evaluate(() => [...document.querySelectorAll('[data-r],.reconnu,.demo .tel')].filter(e => getComputedStyle(e).opacity != '1').map(e => e.className || e.tagName)); ok(!caches.length && !E.length, w + ' : tout apparaît en défilant', [caches, E]); ok(D.every(([n, loin]) => !(n && loin)) && D.some(x => x[1]), w + ' : un seul bouton doré à la fois', D); return p; };
  await Promise.all([
    vues(390, 844).then(async p => {
      await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); const m = p.locator('#menu'), o = p.locator('.ouvre'); ok(!await m.isVisible(), 'menu du téléphone : fermé au départ'); await o.click(); await p.waitForTimeout(350); ok(await m.isVisible() && await o.getAttribute('aria-expanded') == 'true', 'menu : s’ouvre');
      await p.keyboard.press('Escape'); await p.waitForTimeout(350); ok(!await m.isVisible(), 'menu : Échap le ferme'); await o.click(); await p.click('#menu [href="#commerces"]'); await p.waitForTimeout(1400); ok(!await m.isVisible() && await p.evaluate(() => { const t = document.querySelector('#commerces').getBoundingClientRect().top; return t > 0 && t < 120; }), 'menu : mène à la bonne partie, puis se ferme'); 
      // la démonstration : les vrais écrans, l'un après l'autre, et le bouton à toucher toujours à l'écran
      await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(300); const L = []; const vu = () => p.evaluate(() => { const t = document.querySelector('.demo .tel'), P = t.querySelectorAll('picture'), b = document.querySelector('.la'), r = b.getBoundingClientRect(), c = t.getBoundingClientRect(); return [P[P.length - 1].querySelector('img').currentSrc.match(/vitrine\/(\w+)-/)[1], b.hidden ? '' : b.getAttribute('aria-label'), b.hidden || r.left >= c.left && r.right <= c.right && r.bottom <= c.bottom && r.bottom < innerHeight && r.top > 60]; });
      L.push(await vu()); for (let i = 0; i < 5; i++) { if (i % 2) await p.keyboard.press('Enter'); else await p.click('.la'); await p.waitForTimeout(1000); L.push(await vu()); }
      ok(L.map(x => x[0]).join() == 'accueil,dates,demo2,demo3,demo4,demo5' && L.map(x => x[1]).join() == 'Commencer,Vendu : 6,Remiser −30 %,Vendu : 5,Vendu : 4,' && L.every(x => x[2]), 'la démonstration va au bout, au doigt et au clavier', L); await p.click('.aide button'); await p.waitForTimeout(700); ok((await vu())[0] == 'accueil', 'et recommence', await vu());
      const Q = []; for (const n of ['achats', 'depenses', 'marges', '']) { await p.click(`[data-p="${n}"]`); await p.waitForTimeout(600); Q.push(await p.evaluate(() => document.querySelector('.fin-vue').lastElementChild.querySelector('img').currentSrc.match(/vitrine\/(\w+)-sombre/)?.[1])); } ok(Q.join() == 'achats,depenses,marges,argent', 'téléphone : les quatre pages de l’argent', Q); await p.close(); }),
    vues(1440, 900).then(async p => {
      const F = []; for (const n of ['achats', 'depenses', 'marges', '']) { await p.click(`[data-p="${n}"]`); await p.waitForTimeout(600); F.push(await p.evaluate(() => document.querySelector('.fin-vue').lastElementChild.querySelector('img').currentSrc.match(/vitrine\/(\w+)-sombre/)?.[1])); }
      ok(F.join() == 'grandachats,granddepenses,grandmarges,grandbilan', 'ordinateur : les quatre pages de l’argent', F);
      const G = []; for (const k of K) { await p.click(`[data-m=${k}]`); await p.waitForTimeout(500); G.push(await p.evaluate(k => { const i = document.querySelector('.met-vue').lastElementChild.querySelector('img'); return document.querySelectorAll('.met [aria-pressed=true]').length == 1 && i.currentSrc.includes('metier-' + k + '-') && i.naturalWidth > 0; }, k)); } ok(G.every(Boolean), 'les neuf métiers montrent leur écran', G);
      await p.keyboard.press('Tab'); ok(await p.evaluate(() => document.activeElement != document.body && getComputedStyle(document.activeElement).outlineStyle == 'solid'), 'au clavier, on voit où on est'); await p.close(); }),
    ...[390, 1360].map(async w => { const c = await b.newContext({ javaScriptEnabled: false, viewport: { width: w, height: 850 } }), p = await c.newPage(); await p.goto(U + '/decouvrir'); const L = await p.locator('h1,h2,.reconnu,.vue,.tel,.specs').all(), V = []; for (const x of L) V.push(await x.isVisible()); ok(V.length > 15 && V.every(Boolean), w + ' : sans programme, tout est lisible', V); await c.close(); }),
  ]);

  // les boutons ouvrent NIVO ; chez ceux qui l'ont installée, /decouvrir montre bien la présentation et pas l'appli
  const c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(); await p.goto(U + '/decouvrir'); await p.click('.hero .p'); await p.waitForSelector('#tabs', { state: 'attached' }); ok(new URL(p.url()).pathname == '/', '« Essayer NIVO » ouvre l’appli', p.url());
  await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForFunction(() => !!navigator.serviceWorker.controller); await p.goto(U + '/decouvrir'); ok(/plus simple à gérer/.test(await p.locator('h1').innerText().catch(() => '')), 'NIVO installé : la présentation s’ouvre quand même');
  await p.click('footer a[href="donnees.html"]'); ok(/Tes données/.test(await p.locator('h1').innerText()), '« Tes données » s’ouvre'); await c.close();
  await b.close(); srv.close(); console.log(n + ' vérifications, ' + bad + ' problème(s)'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('ARRÊT', e.message.slice(0, 500)); process.exit(1); });
