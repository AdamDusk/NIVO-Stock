// La page de présentation : lisible partout, vraie (métiers de l'appli, images présentes, rien d'extérieur), et ses boutons ouvrent NIVO, même chez ceux qui l'ont installée.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), M = require('../metiers.js'), pales = require('./contraste.js');
const R = path.join(__dirname, '..'), O = (process.env.NIVO_ESSAIS || require('os').tmpdir()) + '/', T = { html: 'text/html', js: 'text/javascript', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2', webmanifest: 'application/json' };
let n = 0, bad = 0; const ok = (c, m, x) => { n++; if (!c) bad++; console.log((c ? 'ok   ' : 'RATÉ ') + m, c || x === undefined ? '' : JSON.stringify(x).slice(0, 600)); };
const page = fs.readFileSync(R + '/decouvrir.html', 'utf8');
(async () => {
  // le même comportement que Cloudflare : /decouvrir sert decouvrir.html, /decouvrir.html y renvoie
  const srv = http.createServer((q, r) => { let u = q.url.split('?')[0]; if (/\.html$/.test(u) && u != '/index.html') { r.writeHead(307, { location: u.slice(0, -5) }); return r.end(); } const f = R + (u == '/' ? '/index.html' : fs.existsSync(R + u + '.html') ? u + '.html' : u); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.setHeader('content-type', T[f.split('.').pop()] || ''); r.end(u == '/serveur.js' ? "const SERVEUR={url:'',cle:''}" : fs.readFileSync(f)); });
  await new Promise(f => srv.listen(0, f)); const U = 'http://localhost:' + srv.address().port, b = await chromium.launch();

  // le fond : rien d'inventé, rien d'extérieur
  const noms = [...page.matchAll(/<li><h3>([^<]+)<\/h3><p>([^<]+)<\/p>/g)], K = Object.keys(M.noms).filter(k => k != 'aut');
  ok(noms.map(x => x[1]).join() == K.map(k => M.noms[k]).join(), 'les métiers sont ceux de l’appli, dans le même ordre', noms.map(x => x[1]));
  for (const [i, k] of K.entries()) { const L = M.de(k).rayons.map(x => x.toLowerCase()); ok((noms[i]?.[2] || '?').toLowerCase().split(', ').every(x => L.includes(x)), M.noms[k] + ' : ses vrais rayons', noms[i]?.[2]); }
  ok(!/<script|https?:\/\/(?!nivo-stock\.nivocorporation\.workers\.dev)/i.test(page), 'ni programme, ni adresse extérieure');
  ok(!/conforme|garanti|n°\s?1|clients satisfaits|témoignage|HACCP/i.test(page), 'ni promesse de conformité, ni faux avis');
  ok(/avec un commerce d’exemple/.test(page) && /phase d’essai/.test(page) && /Regarde toujours la date sur l’emballage/.test(page), 'dit que c’est un exemple, un essai, et de vérifier l’emballage');
  const og = page.match(/og:image" content="[^"]*workers\.dev\/([^"]+)/)?.[1]; ok(og && fs.statSync(R + '/' + og).size < 3e5, 'image de partage présente et légère', og);
  ok(page.includes('mailto:' + fs.readFileSync(R + '/aide.js', 'utf8').match(/MAIL='([^']+)'/)[1]), 'la même adresse que dans l’appli');

  await Promise.all([[320, 568], [390, 844], [768, 1024], [860, 700], [1360, 850]].flatMap(([w, h]) => ['light', 'dark'].map(async m => {
    const v = w + (m == 'dark' ? ' sombre' : '') + ' : ', p = await b.newPage({ viewport: { width: w, height: h }, colorScheme: m, reducedMotion: 'reduce' }), E = [];
    p.on('pageerror', e => E.push(e.message)); p.on('console', x => x.type() == 'error' && E.push(x.text())); p.on('requestfailed', x => E.push(x.url()));
    await p.goto(U + '/decouvrir'); await p.evaluate(async () => { for (const i of document.images) { i.loading = 'eager'; await i.decode().catch(() => {}); } await document.fonts.ready; });
    const r = await p.evaluate(() => {
      const vis = [...document.querySelectorAll('body *')].filter(e => e.offsetParent && [...e.childNodes].some(x => x.nodeType == 3 && x.data.trim()));
      return { large: document.documentElement.scrollWidth, petit: vis.filter(e => parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.textContent.slice(0, 30)), cassees: [...document.images].filter(i => !i.naturalWidth).map(i => i.src), sansAlt: [...document.images].filter(i => !i.hasAttribute('alt')).length, formes: [...document.images].filter(i => Math.abs(i.naturalWidth / i.naturalHeight - i.getAttribute('width') / i.getAttribute('height')) > .01).map(i => i.currentSrc),
        boutons: [...document.querySelectorAll('.p,.tete a,footer a')].filter(e => e.getBoundingClientRect().height < 48).map(e => e.textContent), titre: [...document.querySelectorAll('h1 span')].map(e => { const g = document.createRange(); g.selectNodeContents(e); return g.getClientRects().length; }),
        cta: document.querySelector('.p').getBoundingClientRect().bottom, sombre: [...document.images].filter(i => /vitrine/.test(i.currentSrc)).every(i => /sombre/.test(i.currentSrc) == matchMedia('(prefers-color-scheme:dark)').matches) };
    });
    ok(r.large <= w, v + 'rien ne dépasse', r.large); ok(!r.petit.length, v + 'textes en 16 au moins', r.petit); ok(!r.cassees.length && !r.sansAlt && !r.formes.length && r.sombre, v + 'images présentes, décrites, bien proportionnées, au bon mode', r);
    ok(!r.boutons.length, v + 'boutons de 48 au moins', r.boutons); ok(r.titre.every(x => x == 1), v + 'le titre tient en deux lignes', r.titre); ok(r.cta <= h, v + '« Essayer NIVO » visible sans défiler', r.cta);
    const c = await pales(p); ok(!c.length, v + 'textes lisibles (4,5 au moins)', c); ok(!E.length, v + 'aucune erreur', E); await p.screenshot({ path: O + `dec-${w}-${m}.png`, fullPage: true }); await p.close();
  })));

  // les boutons ouvrent NIVO ; chez ceux qui l'ont installée, /decouvrir montre bien la présentation et pas l'appli
  const c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(); await p.goto(U + '/decouvrir'); await p.click('.hero .p'); await p.waitForSelector('#tabs', { state: 'attached' }); ok(new URL(p.url()).pathname == '/', '« Essayer NIVO » ouvre l’appli', p.url());
  await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForFunction(() => !!navigator.serviceWorker.controller); await p.goto(U + '/decouvrir'); ok(/périme demain/.test(await p.locator('h1').innerText().catch(() => '')), 'NIVO installé : la présentation s’ouvre quand même');
  await p.click('footer a[href="donnees.html"]'); ok(/Tes données/.test(await p.locator('h1').innerText()), '« Tes données » s’ouvre'); await c.close();
  await b.close(); srv.close(); console.log(n + ' vérifications, ' + bad + ' problème(s)'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('ARRÊT', e.message.slice(0, 500)); process.exit(1); });
