// chaque commerce, à l'écran : la rencontre avec Léo, ses rayons, ses mots, ses exemples, sur téléphone, iPad et ordinateur, en clair et en sombre
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), M = require('../metiers.js');
const O = (process.env.NIVO_ESSAIS || require('os').tmpdir()) + '/', R = require('path').join(__dirname, '..'), T = { html: 'text/html', js: 'text/javascript', webp: 'image/webp', png: 'image/png' }, K = 'nivo-apercu-1';
let n = 0, bad = 0;
const ok = (c, m, x) => { n++; if (!c) bad++; console.log((c ? 'ok   ' : 'RATÉ ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 400))); };
(async () => {
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = R + (u == '/' ? '/index.html' : u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.setHeader('content-type', T[f.split('.').pop()] || ''); r.end(u == '/serveur.js' ? "const SERVEUR={url:'',cle:''}" : fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch(), TAILLES = [[320, 568], [390, 844], [430, 932], [820, 1180], [1180, 820], [1440, 900]], tous = Object.keys(M.noms);
  const st = p => p.evaluate(k => Memoire.ouvre(localStorage.getItem(k)), K), txt = async (p, s = '#list') => (await p.locator(s).innerText()).replace(/\u00a0|\u202f/g, ' '), large = p => p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  const onglet = (p, t) => p.evaluate(t => document.querySelector(`#tabs [data-t="${t}"]`).click(), t), profil = async p => { await p.evaluate(() => document.querySelector('#tabs [data-t="4"],[data-do=profil]').click()); await p.locator('[data-do=moi]:visible').first().click(); await p.waitForSelector('#mo'); };
  const un = async (t, i) => {
    const m = M.de(t), [width, height] = TAILLES[i % TAILLES.length], c = await b.newContext({ serviceWorkers: 'block', viewport: { width, height }, colorScheme: i % 2 ? 'dark' : 'light', reducedMotion: i % 3 ? 'reduce' : 'no-preference' }), p = await c.newPage(), D = m.nom + ' (' + width + ')';
    p.setDefaultTimeout(9000); p.on('pageerror', e => { bad++; console.log('ERREUR JS', t, e.message); });
    await p.addInitScript(() => localStorage.setItem('nivo-installe', 'vu')); await p.goto('http://localhost:' + srv.address().port + '/');
    await p.fill('#txt', 'Alex'); await p.click('#ans .p'); await p.fill('#txt', 'La boutique du coin de la rue'); await p.click('#ans .p'); await p.waitForSelector('#ans.dix'); await p.waitForTimeout(900);
    // la question et les dix réponses se voient sans rien faire défiler
    const v = await p.evaluate(() => { const B = [...document.querySelectorAll('#ans button')].map(x => [x.getBoundingClientRect(), x.scrollWidth > x.clientWidth]), q = [...document.querySelectorAll('#log p')].at(-1), r = q.getBoundingClientRect(), l = document.querySelector('#log').getBoundingClientRect(); return { n: B.length, bas: Math.max(...B.map(x => x[0].bottom)), petit: Math.min(...B.map(x => x[0].height)), coupe: B.some(x => x[1]), q: q.textContent, vu: r.top >= l.top - 1 && r.bottom <= l.bottom + 1 }; });
    ok(v.n == tous.length && v.bas <= height && v.petit >= 48 && !v.coupe, D + ' : dix réponses visibles d’un coup', v); ok(/quel type de commerce/.test(v.q) && v.vu, D + ' : la question reste visible', v); await p.screenshot({ path: O + 'com-' + t + '1.png' });
    await p.click(`#ans [data-v=${t}]`); ok((await txt(p, '#log')).includes(m.nom), D + ' : réponse notée'); await p.click('#ans [data-v=tout]'); await p.click('#ans [data-v=ex]'); await p.waitForFunction(() => document.querySelector('#hi').hidden);
    let s = await st(p); ok(s.a.type == t && s.lots.length == m.ex.length && s.lots.every(l => l.ex), D + ' : ses exemples, marqués comme tels', s.lots.length);
    ok(new RegExp(m.cuisine ? 'Utilisé' : 'Vente').test(await txt(p, '[data-do=vente] >> nth=0').catch(() => '')) || width >= 1080, D + ' : ' + (m.cuisine ? 'utilisé' : 'vendu')); ok(/exemple/.test(await txt(p)), D + ' : l’accueil dit que ce sont des exemples'); ok(!await large(p), D + ' : accueil, rien ne déborde');
    // le stock : les rayons du métier, et rien dans « Autre »
    await onglet(p, 2); await p.waitForTimeout(150); const X = await p.locator('#list [data-ray]').allInnerTexts(), rayons = X.filter(x => !/Tous/.test(x)); ok(rayons.length >= 3 && rayons.every(r => m.rayons.includes(r)) && !rayons.includes('Autre'), D + ' : ses rayons', X); ok(!await large(p), D + ' : stock, rien ne déborde'); await p.screenshot({ path: O + 'com-' + t + '2.png' });
    // la fiche d'un produit : tous ses rayons au choix, un prix de vente seulement si on revend
    await p.locator('#list .lot button[data-id]').nth(3).click(); await p.waitForTimeout(150); await p.locator('[data-ed]:visible, [data-bx=ed]:visible').first().click(); await p.waitForSelector('#ed'); await p.evaluate(() => document.querySelectorAll('#ed details').forEach(d => d.open = true));
    ok((await p.locator('#ed [data-ry]').allInnerTexts()).join() == m.rayons.join(), D + ' : tous ses rayons dans la fiche'); ok(await p.locator('#ev2').count() == (m.cuisine ? 0 : 1), D + ' : prix de vente'); ok(!await large(p), D + ' : fiche, rien ne déborde'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    // ajouter : les mots du métier, jamais une date proposée
    if (width < 1080) await p.evaluate(() => document.querySelector('[data-do=ajout]').click()); else await p.locator('[data-do=ajout]:visible').first().click(); await p.waitForSelector('#fn');
    ok(await p.getAttribute('#fn', 'placeholder') == 'Ex. : ' + m.ph && (!m.main || (await txt(p, '#add')).includes(m.main)) && (!m.compte || (await txt(p, '#lq')).includes(m.compte)), D + ' : ses mots dans le formulaire', await txt(p, '#add')); ok(await p.inputValue('#fe') == '' && !await p.locator('#add [data-m][aria-pressed=true]').count(), D + ' : aucune date choisie à sa place'); ok(!await large(p), D + ' : formulaire, rien ne déborde'); await p.screenshot({ path: O + 'com-' + t + '3.png' });
    // changer de commerce dans le profil, et revenir : rien n'est perdu
    await profil(p); ok(await p.locator('#mo [data-ty]').count() == tous.length && await p.locator(`#mo [data-ty=${t}][aria-pressed=true]`).count() == 1 && await p.locator('#mo [data-ty][aria-pressed=true]').count() == 1, D + ' : son commerce est coché'); const autre = t == 'prim' ? 'resto' : 'prim';
    await p.click(`#mo [data-ty=${autre}]`); await p.click('#mo button.p'); await p.waitForTimeout(200); s = await st(p); ok(s.a.type == autre && s.lots.length == m.ex.length, D + ' : changer de commerce garde le stock'); await onglet(p, 2); await p.waitForTimeout(100); const Y = (await p.locator('#list [data-ray]').allInnerTexts()).filter(x => !/Tous/.test(x)); ok(Y.every(r => M.de(autre).rayons.includes(r)), D + ' : les rayons suivent', Y);
    await onglet(p, 3); await p.waitForTimeout(150); ok(!await large(p), D + ' : bilan, rien ne déborde'); await c.close();
  };
  const F = tous.map((t, i) => [t, i]); const file = async () => { for (let x; (x = F.shift());) try { await un(...x); } catch (e) { bad++; console.log('ARRÊT ' + x[0] + ' ' + e.message.slice(0, 400)); } };
  await Promise.all([file(), file(), file()]);

  // le coût matière : un repère seulement pour qui en a un
  for (const [t, titre, repere] of [['resto', 'Food cost', true], ['boul', 'Coût matière', false], ['bouch', null, false]]) {
    const J = k => { const d = new Date(); d.setDate(d.getDate() + k); return d.toLocaleDateString('sv'); }, c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => { bad++; console.log('ERREUR JS', e.message); });
    await p.addInitScript(([k, s]) => { localStorage.setItem('nivo-installe', 'vu'); if (!localStorage.getItem(k)) localStorage.setItem(k, s); }, [K, JSON.stringify({ v: 2, day: J(0), nid: 1000, step: 4, done: 1, a: { nom: 'Alex', shop: 'Le coin', type: t, need: 'tout' }, note: 'x', hist: [], lots: [{ id: 1, n: 'Lait', t: 'DLC', e: J(5), q: 9, p: 1 }], rec: { [J(0)]: 1000 }, ach: [{ id: 5, d: J(0), m: 300, f: null, paye: J(0), ech: null, num: '', cat: 'viande' }] })]);
    await p.goto('http://localhost:' + srv.address().port + '/'); await p.waitForSelector('#list button'); await onglet(p, 3); await p.waitForTimeout(200); const x = await txt(p); ok(titre ? x.includes(titre) && /30 %/.test(x) : !/Food cost|Coût matière/.test(x), M.noms[t] + ' : ' + (titre || 'pas de coût matière'), x.slice(0, 600));
    if (titre) { await p.click('[data-n=food]'); await p.waitForTimeout(200); const y = await txt(p, '#sheet'); ok(/moins de 35/.test(y) == repere && y.includes(titre), M.noms[t] + (repere ? ' : avec le repère' : ' : sans repère inventé'), y); await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
    await p.click('#fab'); await p.fill('#cq', titre ? 'mon food cost' : 'combien j’ai vendu aujourd’hui'); await p.keyboard.press('Enter'); await p.waitForTimeout(900); const z = await txt(p, '#chat'); ok(titre ? /30 € partent/.test(z) && /35/.test(z) == repere : /vendu/.test(z) && !/utilisé/.test(z), M.noms[t] + ' : Léo dit pareil', z.slice(-300)); await c.close();
  }
  console.log(`\n${n} vérifications, ${bad} problème(s)`); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
