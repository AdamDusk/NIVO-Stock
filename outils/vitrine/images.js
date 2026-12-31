// Captures de la page « découvrir » : la vraie appli, avec un commerce d'exemple et une date fixe (mardi 12 janvier 2027).
// NIVO_LANGUE=en : la version anglaise (Londres, livres), à ranger avec NIVO_LANGUE=en python3 outils/vitrine/webp.py.
// node outils/vitrine/images.js [dossier] : écrit les PNG, clairs et sombres. Puis python3 outils/vitrine/webp.py pour les ranger dans vitrine/.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '../..'), O = (process.argv[2] || require('os').tmpdir()) + '/', T = { html: 'text/html', js: 'text/javascript', webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2' };
const EN = process.env.NIVO_LANGUE == 'en', DE = EN ? '../../en/' : '../../'; if (EN) globalThis.Region = require('../../en/region.js');
const LG = (fr, en) => EN ? en : fr;
const D = '2027-01-12', J = (k, b = D) => new Date(Date.UTC(...b.split('-').map((x, i) => i == 1 ? x - 1 : +x)) + k * 864e5).toISOString().slice(0, 10);

// le commerce d'exemple est celui de la démonstration (/demo)
const etat = () => require(DE + 'demo.js').etat(D);

// un autre métier : ses exemples à lui, sans marque
const M = require(DE + 'metiers.js'), metier = k => { const e = etat(), m = M.de(k); return { ...e, a: { ...e.a, type: k, shop: m.nom }, hist: [], rec: {}, ach: [], dep: [], lots: m.ex.filter(x => !/coca/i.test(x[0]) && x[2] >= 0).map(([n, t, j, q, p], i) => ({ id: i + 1, n, t, e: J(j), q, p })) }; };

(async () => {
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = R + (u == '/' ? LG('/index.html', '/en.html') : u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.setHeader('content-type', T[f.split('.').pop()] || ''); r.end(/^\/(en\/)?serveur\.js$/.test(u) ? "const SERVEUR={url:'',cle:''}" : fs.readFileSync(f)); });
  await new Promise(f => srv.listen(0, f)); const U = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = async (mode, w, h, s = etat(), leo = 1) => {
    const c = await b.newContext({ serviceWorkers: 'block', locale: LG('fr-FR', 'en-GB'), timezoneId: LG('Europe/Paris', 'Europe/London'), colorScheme: mode, viewport: { width: w, height: h }, deviceScaleFactor: w < 500 ? 3 : 2, hasTouch: w < 500, isMobile: w < 500, reducedMotion: 'reduce' }), p = await c.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', e => console.log('ERREUR JS', e.message));
    await p.clock.setFixedTime(new Date(D + 'T09:12:00+01:00'));
    await p.addInitScript(s => { localStorage.setItem('nivo-installe', 'vu'); if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('nivo-apercu-1', s); } Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: () => Promise.reject(new DOMException('n', 'NotAllowedError')) } }); }, JSON.stringify(s));
    await p.goto(U); await p.waitForSelector('#sum', { state: 'attached' }); await p.waitForTimeout(leo ? 1500 : 500); return p;
  };
  // ces captures se posent sur la page du site sans cadre : elles prennent son fond, lu dans decouvrir.html, sinon on verrait un rectangle
  const SANS_CADRE = /^(grand|stock|argent|achats|depenses|marges|metier)/, SITE = fs.readFileSync(path.join(R, 'decouvrir.html'), 'utf8'), FOND = Object.fromEntries(['light', 'dark'].map(m => [m, SITE.match(new RegExp(`:root\\{color-scheme:${m};[^}]*?--bg:(#\\w{6})`))[1]]));
  const vue = async (p, n, o = {}) => { if (SANS_CADRE.test(n)) { const f = FOND[n.endsWith('dark') ? 'dark' : 'light']; await p.addStyleTag({ content: `:root{--bg:${f}!important;--v0:${f}00!important;--v1:${f}dd!important}` }); } await p.waitForTimeout(500); await p.screenshot({ path: O + n + '.png', ...o }); }, fin = p => p.context().close();
  const stock = async p => { await p.locator('#tabs button:visible').nth(1).tap(); await p.waitForTimeout(600); };
  const REMISE = `#sheet button:has-text("${LG('Remiser', 'Mark down')}")`, S = {
    async ordi(m) { const p = await page(m, 1440, 900); await vue(p, 'ordi-' + m); await fin(p); },
    async stock(m) { const p = await page(m, 390, 844); await stock(p); await vue(p, 'stock-' + m); await fin(p); },
    async livraison(m) { const p = await page(m, 390, 844); await p.locator('#app [data-do=ajout]:visible').first().tap(); await p.locator('#bs').tap(); await p.waitForTimeout(400); await p.fill('#sc', '3000000000014'); await p.locator('#sf button').tap(); await p.waitForTimeout(1200); await p.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0); }); await vue(p, 'livraison-' + m); await fin(p); },
    async argent(m) { const e = etat(); e.rec[D] = 612; const p = await page(m, 390, 844, e); await p.locator('#tabs [data-t="3"]:visible').tap(); await vue(p, 'argent-' + m); if (m == 'light') console.log('BILAN', (await p.locator('#app').innerText()).replace(/\n+/g, ' | ').slice(0, 400)); await fin(p); },
    async equipe(m) { const e = etat(), p = await page(m, 390, 844, { ...e, a: { ...e.a, nom: 'Sam' }, role: 'employe', rec: {}, dep: [], ach: [], fou: [], lots: e.lots.map(l => ({ ...l, p: null })), hist: e.hist.map(h => ({ ...h, v: null })) }); /* le serveur n'envoie aucun prix à un employé */ await vue(p, 'employe-' + m); await fin(p); },
    async ventes(m) { const p = await page(m, 390, 844, { ...etat(), codes: Object.fromEntries([4, 13, 12].map((k, i) => ['30000000000' + [14, 21, 38][i], etat().lots[k].n])) }); await p.locator('#app [data-do=vente]:visible').first().tap(); await p.waitForTimeout(400); await p.locator('[data-serie]').tap(); await p.waitForTimeout(300); for (const c of ['3000000000014', '3000000000014', '3000000000021', '3000000000038']) { await p.fill('#sc', c); await p.locator('#sf button').tap(); await p.waitForTimeout(250); } await p.locator('#sz').tap(); await vue(p, 'ventes-' + m); await fin(p); },
    async leo(m) { const p = await page(m, 390, 844); await p.locator('#tabs [data-t="1"]:visible, #tabs button:visible >> nth=2').first().tap(); await p.waitForSelector('#chat:not([hidden]) input, #chat:not([hidden]) textarea'); const i = p.locator('#chat input:visible, #chat textarea:visible').first(); for (const q of LG(['Qu’est-ce qui périme bientôt ?', 'Combien j’ai encaissé ce mois-ci ?'], ['What expires soon?', 'How much did I make this month?'])) { await i.fill(q); await i.press('Enter'); await p.waitForTimeout(2500); } await p.evaluate(() => document.activeElement.blur()); await vue(p, 'leo-' + m); console.log((await p.locator('#chat').innerText()).replace(/\n+/g, ' | ').slice(0, 500)); await fin(p); },
    // l'ordinateur : le stock et le bilan
    async grand(m) { const e = etat(); e.rec[D] = 612; const p = await page(m, 1440, 900, e); for (const [n, t] of [['stock', 'Stock'], ['bilan', LG('Bilan', 'Report')]]) { await p.locator('#tabs button:visible, nav button:visible').filter({ hasText: new RegExp('^\\s*' + t + '\\s*$') }).first().click(); await p.waitForTimeout(700); await vue(p, `grand${n}-` + m); } await fin(p); },
    // l'argent, page par page (toujours en sombre sur le site) : ordinateur, puis téléphone
    async finances(m) { if (m == 'light') return; for (const [w, h, g] of [[1440, 900, 'grand'], [390, 844, '']]) for (const [n, t] of [['achats', LG('Achats', 'Purchases')], ['depenses', LG('Dépenses', 'Expenses')], ['marges', LG('Marges', 'Margins')]]) { const e = etat(); e.rec[D] = 612; const p = await page(m, w, h, e, 0); if (g) await p.locator('nav button:visible').filter({ hasText: new RegExp('^\\s*' + t + '\\s*$') }).first().click(); else await p.evaluate(n => { const b = document.createElement('button'); b.dataset.do = { achats: 'factures', depenses: 'depenses', marges: 'marge' }[n]; document.getElementById('app').append(b); b.click(); b.remove(); }, n); await p.waitForTimeout(600); await vue(p, `${g}${n}-` + m); await fin(p); } },
    // la démonstration, en couches comme dans l'appli : l'accueil (demo0 à 4), la feuille sans sa poignée (feuille1 à 4), le message (mot1 à 4). On traite les quatre produits du jour.
    // Écrit aussi la place de chaque couche et des boutons à toucher, en pour cent : c'est COUCHES dans vitrine/site.js
    async demo(m) {
      const p = await page(m, 390, 844), Z = { accueil: [], feuille: [], mot: [] }, box = async s => p.locator(s).first().boundingBox(), pc = (r, d) => [(r.x - d.x) / d.width, (r.y - d.y) / d.height, r.width / d.width, r.height / d.height].map(x => +(x * 100).toFixed(2)), ecran = { x: 0, y: 0, width: 390, height: 844 };
      const montre = (s, o) => p.evaluate(([s, o]) => document.querySelectorAll(s).forEach(e => e.style.visibility = o ? '' : 'hidden'), [s, o]), dit = async s => (await p.locator(s).first().innerText()).trim();
      for (const [i, s] of ['', '#sheet .p', REMISE, '#sheet .p', '#sheet .p'].entries()) {
        if (i) { await p.locator(s).first().tap(); await p.waitForTimeout(600); const t = await box('#toast'); await vue(p, `mot${i}-` + m, { clip: t }); Z.mot.push([await dit('#toast span'), pc(t, ecran), pc(await box('#toast button'), t)]); }
        await montre('#sheet,#dim,#toast', 0); await vue(p, `demo${i}-` + m); await montre('#sheet,#dim,#toast', 1); Z.accueil.push([await dit('#sum .p'), pc(await box('#sum .p'), ecran)]);
        if (i == 4) break; if (!i) { await p.locator('#sum .p').tap(); await p.waitForTimeout(600); }
        const f = await box('#sheet'), g = await box('#sheet .grip'), haut = g.y + g.height, c = { x: 0, y: haut, width: 390, height: 844 - haut }, b = ['#sheet .p', REMISE, '#sheet .p', '#sheet .p'][i];
        await montre('#toast', 0); await vue(p, `feuille${i + 1}-` + m, { clip: c }); await montre('#toast', 1); Z.feuille.push([await dit(b), pc(await box(b), c), { haut: +(f.y / 8.44).toFixed(2), poignee: haut - f.y }]);
      }
      if (m == 'light') console.log('COUCHES', JSON.stringify(Z)); await fin(p);
    },
    async metiers(m) { for (const k of Object.keys(M.noms).filter(k => k != 'aut')) { const p = await page(m, 390, 844, metier(k), 0); await stock(p); await vue(p, 'metier-' + k + '-' + m); await fin(p); } },
  };
  const veut = process.argv[3]?.split(',') || Object.keys(S);
  for (const L of [veut.filter(x => x != 'metiers'), veut.filter(x => x == 'metiers')]) for (let i = 0; i < L.length; i += 2) await Promise.all(L.slice(i, i + 2).flatMap(n => ['light', 'dark'].map(m => S[n](m).catch(e => console.log('RATÉ', n, m, e.message.slice(0, 200))))));
  await b.close(); srv.close();
})().catch(e => { console.log(e.message.slice(0, 600)); process.exit(1); });
