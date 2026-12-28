// Captures de la page « découvrir » : la vraie appli, avec un commerce d'exemple et une date fixe (mardi 12 janvier 2027).
// node outils/vitrine/images.js [dossier] : écrit les PNG, clairs et sombres. Puis python3 outils/vitrine/webp.py pour les ranger dans vitrine/.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '../..'), O = (process.argv[2] || require('os').tmpdir()) + '/', T = { html: 'text/html', js: 'text/javascript', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2' };
const D = '2027-01-12', J = (k, b = D) => new Date(Date.UTC(...b.split('-').map((x, i) => i == 1 ? x - 1 : +x)) + k * 864e5).toISOString().slice(0, 10);

// un petit commerce plausible, sans aucune marque
const LOTS = [['Yaourt nature x4', 'DLC', 0, 6, 1.35], ['Jambon blanc 4 tranches', 'DLC', 1, 3, 2.1], ['Salade en sachet', 'DLC', 1, 5, 1.1], ['Crème fraîche 20 cl', 'DLC', 2, 4, .98], ['Lait frais 1 L', 'DLC', 5, 18, .95], ['Emmental râpé 200 g', 'DLC', 9, 12, 1.6], ['Beurre doux 250 g', 'DLC', 16, 14, 1.9],
  ['Pain de mie', 'DDM', 4, 8, 1.2], ['Œufs x6', 'DDM', 11, 15, 1.45], ['Compote de pomme x4', 'DDM', 60, 10, 1.3], ['Chips nature 150 g', 'DDM', 75, 22, .99], ['Eau de source 1,5 L', 'DDM', 210, 36, .28], ['Jus d’orange 1 L', 'DDM', 95, 16, 1.25], ['Pâtes 500 g', 'DDM', 320, 30, .7], ['Riz long 1 kg', 'DDM', 400, 17, 1.4], ['Café moulu 250 g', 'DDM', 260, 11, 2.6]];
const etat = () => {
  const rec = {}, jour = [310, 0, 420, 455, 470, 640, 710]; // lundi fermé l'après-midi, dimanche… : par jour de semaine, dimanche = 0
  for (let i = 1; i <= 42; i++) { const d = J(-i), w = new Date(d + 'T12:00').getDay(); rec[d] = w == 0 ? 0 : Math.round(jour[w == 6 ? 6 : w] * (.93 + ((i * 7) % 11) / 70) * (i < 12 ? 1.3 : 1)) || 310; }
  const hist = [], vend = ['Lait frais 1 L', 'Pain de mie', 'Yaourt nature x4', 'Œufs x6', 'Chips nature 150 g', 'Jus d’orange 1 L'], prix = Object.fromEntries(LOTS.map(l => [l[0], l[4]]));
  for (let i = 28; i >= 1; i--) vend.forEach((n, k) => { if ((i + k) % 3) hist.push({ d: J(-i), k: 'ok', n, q: 1 + (i * (k + 2)) % 5, v: +(prix[n] * (1 + (i * (k + 2)) % 5)).toFixed(2), l: 1, ...((i + k) % 4 == 1 ? { r: 1 } : {}) }); });
  hist.push({ d: J(-8), k: 'jet', n: 'Salade en sachet', q: 2, v: 2.2, l: 1 });
  return { v: 2, day: D, nid: 900, step: 4, done: 1, note: D, sauve: D, a: { nom: 'Alex', shop: 'Le marché d’Alex', type: 'epi', need: 'tout' }, hist, rec,
    dep: [{ id: 300, d: '2027-01-05', m: 780, c: 'loyer', n: '' }, { id: 301, d: '2026-12-05', m: 780, c: 'loyer', n: '' }], rep: [], buy: [], codes: { '3000000000014': 'Lait frais 1 L' },
    fou: [{ id: 10, n: 'Grossiste du matin', tel: '', j: 'mardi' }, { id: 11, n: 'Crèmerie centrale', tel: '', j: 'jeudi' }],
    ach: [{ id: 100, d: J(-2), m: 412.3, f: 10, paye: J(-2), num: 'F-1042' }, { id: 101, d: J(-5), m: 186.4, f: 11, paye: J(-5), num: '887' }, { id: 102, d: J(-9), m: 365, f: 10, paye: J(-9), num: 'F-1031' }, { id: 103, d: J(-20), m: 540, f: 10, paye: J(-20), num: 'F-1019' }],
    lots: LOTS.map(([n, t, e, q, p], i) => ({ id: i + 1, n, t, e: J(e), q, p })) };
};

(async () => {
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = R + (u == '/' ? '/index.html' : u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.setHeader('content-type', T[f.split('.').pop()] || ''); r.end(u == '/serveur.js' ? "const SERVEUR={url:'',cle:''}" : fs.readFileSync(f)); });
  await new Promise(f => srv.listen(0, f)); const U = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = async (mode, w, h, dpr) => {
    const c = await b.newContext({ serviceWorkers: 'block', locale: 'fr-FR', timezoneId: 'Europe/Paris', colorScheme: mode, viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: w < 500, isMobile: w < 500, reducedMotion: 'reduce' }), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => console.log('ERREUR JS', e.message));
    await p.clock.setFixedTime(new Date(D + 'T09:12:00+01:00'));
    await p.addInitScript(s => { localStorage.setItem('nivo-installe', 'vu'); if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('nivo-apercu-1', s); } Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: () => Promise.reject(new DOMException('n', 'NotAllowedError')) } }); }, JSON.stringify(etat()));
    await p.goto(U); await p.waitForSelector('#sum'); await p.waitForTimeout(1500); return p;
  };
  const vue = (p, n) => p.screenshot({ path: O + n + '.png' });
  const mode = async m => {
    let p = await page(m, 390, 844, 3); await vue(p, 'accueil-' + m); await p.context().close();
    p = await page(m, 390, 640, 3); await p.locator('#sum .p').tap(); await p.waitForTimeout(700); await vue(p, 'dates-' + m); await p.context().close();
    p = await page(m, 390, 844, 3); await p.locator('#tabs [data-t="2"]:visible, #tabs button:visible >> nth=1').first().tap(); await p.waitForTimeout(700); await vue(p, 'stock-' + m);
    await p.locator('#tabs [data-t="3"]:visible').tap(); await p.waitForTimeout(900); await vue(p, 'argent-' + m); await p.context().close();
    p = await page(m, 1360, 850, 2); await vue(p, 'ordi-' + m); await p.context().close();
  };
  await Promise.all(['light', 'dark'].map(mode)); await b.close(); srv.close();
})().catch(e => { console.log(e.message.slice(0, 600)); process.exit(1); });
