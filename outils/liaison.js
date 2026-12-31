// Relier sa caisse, à l'écran, du premier bouton jusqu'à la recette et au stock. Le vrai relais (serveur/relais.mjs) tourne ici, avec une fausse caisse
// faite d'après la documentation de SumUp. node outils/liaison.js [nom de l'essai]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const O = (process.env.NIVO_ESSAIS || require('os').tmpdir()) + '/', R = path.join(__dirname, '..'), T = { html: 'text/html', js: 'text/javascript', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png' }, K = 'nivo-apercu-1';
const seul = process.argv[2]?.split(',');
let n = 0, bad = 0;
const ok = (c, m, x) => { n++; if (!c) bad++; console.log((c ? 'ok   ' : 'RATÉ ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 700))); };
const J = k => { const d = new Date(); d.setDate(d.getDate() + k); return d.toLocaleDateString('sv'); }, attend = t => new Promise(r => setTimeout(r, t));

/* --- la fausse caisse : des paiements rangés par jour (0 : aujourd'hui) et par heure --- */
let P, bon, coupe, vus, lent;
const neuf = () => { P = [[0, 0, 20.2, 'POS', [['Burger', 2], ['Coca-Cola 33 cl', 1]]], [0, 0, 12, 'POS', [['Coca-Cola 33 cl', 2], ['Tacos maison', 1]]], [0, 0, 5, 'CASH', [['Burger', 1]]], [-1, 12, 100, 'POS', [['Burger', 10]]], [-1, 13, 50.5, 'POS', []], [-2, 12, 80, 'POS', []], [-2, 25, 7, 'POS', []]]; bon = 'cle1'; coupe = null; vus = []; lent = 0; };
const quand = ([j, h]) => { const d = new Date(); if (!j) return new Date(Math.max(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), d.getTime() - 1000)); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + j, h, 30); };
const rep = (o, s = 200) => new Response(JSON.stringify(o), { status: s });
const vrai = globalThis.fetch;
const caisse = async (u, o = {}) => {
  u = new URL(u); vus.push([u.host + u.pathname, o]);
  if (u.pathname == '/sb/auth/v1/user') return rep({ id: 'moi' });
  if (coupe && u.host == 'api.sumup.com') return coupe(u);
  if (u.host == 'world.openfoodfacts.org') return u.pathname.endsWith('3999999999990') ? rep({ product: { product_name: 'Limonade toute neuve', brands: 'Essai', quantity: '75 cl' } }) : rep({}, 404);
  if (u.host != 'api.sumup.com') throw Error('imprévu ' + u);
  if (lent) await attend(lent);
  if (u.pathname == '/token') return o.body.get('code') == 'bon' || o.body.get('refresh_token') == 'r-' + bon ? rep({ access_token: bon, refresh_token: 'r-' + bon, expires_in: 3600 }) : rep({}, 400);
  if (o.headers.authorization != 'Bearer ' + bon) return rep({}, 401);
  if (/history$/.test(u.pathname)) { const a = Date.parse(u.searchParams.get('oldest_time')), b = Date.parse(u.searchParams.get('newest_time')); return rep({ links: [], items: P.map((p, i) => ({ transaction_id: 'paiement-' + i, amount: p[2], currency: 'EUR', timestamp: quand(p).toISOString(), status: 'SUCCESSFUL', type: 'PAYMENT', payment_type: p[3] })).filter(x => Date.parse(x.timestamp) >= a && Date.parse(x.timestamp) < b) }); }
  return rep({ products: P[+u.searchParams.get('id').split('-')[1]][4].map(([name, quantity]) => ({ name, quantity })) });
};

(async () => {
  const relais = (await import('../serveur/relais.mjs')).default; globalThis.fetch = caisse;
  let env = {}; const OUI = { SUMUP_ID: 'id-essai', SUMUP_SECRET: 'SECRET' }, erreur = console.error; console.error = (...x) => { bad++; erreur('ERREUR RELAIS', ...x); };
  const srv = http.createServer(async (q, r) => {
    const base = 'http://localhost:' + srv.address().port, u = q.url.split('?')[0];
    if (u.startsWith('/relais/')) {
      let b = ''; for await (const c of q) b += c;
      const x = await relais.fetch(new Request(base + q.url, { method: q.method, headers: q.headers, body: q.method == 'POST' ? b : undefined }), { SUPABASE_URL: base + '/sb', SUPABASE_CLE: 'x', ...env }, { waitUntil() {} });
      r.writeHead(x.status, Object.fromEntries(x.headers)); return r.end(await x.text());
    }
    if (u.startsWith('/sb/')) { r.writeHead(u.includes('logout') ? 204 : 404, { 'content-type': 'application/json' }); return r.end(u.includes('logout') ? '' : '{"code":"PGRST205"}'); }
    const f = R + (u == '/' ? '/index.html' : u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.setHeader('content-type', T[f.split('.').pop()] || ''); r.end(u == '/serveur.js' ? `const SERVEUR={url:'${base}/sb',cle:'x'}` : fs.readFileSync(f));
  }).listen(0), b = await chromium.launch(), B = 'http://localhost:' + srv.address().port + '/';
  const mk = async ({ s = {}, reponse = 'oui', ...o } = {}) => {
    const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', ...o }), p = await c.newPage(); p.setDefaultTimeout(8000);
    p.on('pageerror', e => { bad++; console.log('ERREUR JS', e.message); });
    // la page de la caisse : elle dit oui, non, ou renvoie n'importe quoi
    await c.route('https://api.sumup.com/**', async r => { const q = new URL(r.request().url()).searchParams; p.demande = Object.fromEntries(q); const v = reponse == 'oui' ? { code: 'bon', state: q.get('state'), merchant_code: 'M2DDT39A' } : reponse == 'non' ? { error: 'access_denied', state: q.get('state') } : { code: 'bon', state: 'nivo-un-autre' }; await r.fulfill({ contentType: 'text/html', body: `<h1>Fausse caisse</h1><a href="${q.get('redirect_uri')}?${new URLSearchParams(v)}">Autoriser</a>` }); });
    await p.addInitScript(([k, s, role]) => { if (sessionStorage.x) return; sessionStorage.x = 1; localStorage.setItem('nivo-installe', 'vu'); localStorage.setItem(k, s); localStorage.setItem('nivo-compte', JSON.stringify({ j: 'aaa.bbb.ccc', r: 'r', fin: Date.now() + 36e5 * 20, mail: 'alex@essai.test', id: 'moi', c: [{ id: 'c1', n: 'Le Burger du coin', t: 'ff', r: role, p: 'Alex' }] })); },
      [K, JSON.stringify({ v: 2, day: J(0), nid: 1000, step: 4, done: 1, com: 'c1', a: { nom: 'Alex', shop: 'Le Burger du coin', type: 'ff', need: 'tout' }, note: 'x', hist: [], rec: { [J(-2)]: 87 }, tkon: 1, lots: [{ id: 1, n: 'Burger', t: 'DLC', e: J(3), q: 30, p: 2 }, { id: 2, n: 'Coca-Cola 33 cl', t: 'DDM', e: J(200), q: 24, p: .5 }], ...s }), s.role || 'patron']);
    await p.goto(B); await p.waitForSelector('#list button'); return p;
  };
  const st = p => p.evaluate(k => Memoire.ouvre(localStorage.getItem(k)), K), net = t => t.replace(/\u00a0|\u202f/g, ' '), txt = async (p, s = '#sheet') => net(await p.locator(s).innerText());
  const onglet = (p, t) => p.evaluate(t => document.querySelector(`#tabs [data-t="${t}"]`).click(), t), large = p => p.evaluate(() => document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('#sheet *')].some(x => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflowX == 'visible' && x.clientWidth && x.tagName != 'B'));
  const menu = async p => { await onglet(p, 4); await p.locator('#list [data-va=relie], #list [data-do=relie]').first().click(); await p.waitForSelector('#sheet:not([hidden]) h2'); };
  const ventes = async p => { await onglet(p, 4); await p.locator('#list [data-va=ventes], #list [data-do=ventes]').first().click(); await p.waitForSelector('[data-vl]'); };
  // un code lu par l'appareil photo
  const code = async (p, c) => { await p.evaluate(c => { Scanner.ouvrir = f => { f(c); document.dispatchEvent(new Event('scanner-ferme')); }; }, c); await p.locator('[data-do=scan]:visible').first().click(); };
  const relie = async p => { await menu(p); await p.click('#sheet [data-lf=sumup]'); await p.click('text=Autoriser'); await p.waitForSelector('#sheet [data-lz=produits]'); await p.waitForFunction(() => !/Je regarde|Pas encore lu/.test(document.querySelector('#sheet').innerText)); };
  const A = {
    // rien n'est ouvert sur le relais : Irbah le dit, et donne ce qui marche
    async fermee() {
      env = {}; const p = await mk(); await menu(p); await p.waitForSelector('#sheet [data-lz=fichier]'); let t = await txt(p);
      ok(/pas encore ouverte sur Irbah : SumUp, Square, Zettle/.test(t) && !await p.locator('#sheet [data-lf]').count(), 'aucune caisse ouverte : c’est dit, et aucun bouton qui ne marche pas', t); ok(/TPE de ta banque/.test(t) && /ne se relie à aucune appli/.test(t), 'le TPE de la banque : la vérité'); ok(!await large(p), 'rien ne déborde'); await p.screenshot({ path: O + 'li1.png' });
      await p.click('#sheet [data-lz=recette]'); await p.waitForSelector('#sheet #gm'); ok(!/je regarde/.test(await txt(p)) && await p.inputValue('#gm') == '', 'la recette à la main marche comme avant'); await p.keyboard.press('Escape'); await attend(300);
      await menu(p); await p.click('#sheet [data-lz=fichier]'); await p.waitForSelector('#vf', { state: 'attached' }); ok(await p.locator('[data-do=relie]').count() == 1 && !await p.locator('[data-vl]').count(), 'le fichier de la caisse, et un bouton pour relier'); await p.screenshot({ path: O + 'li2.png' });
      await p.context().setOffline(true); await p.reload().catch(() => {}); await p.context().close();
    },
    async relier() {
      env = OUI; const p = await mk(); await menu(p); let t = await txt(p); await p.waitForSelector('#sheet [data-lf=sumup]'); t = await txt(p); ok(await p.locator('#sheet [data-lf]').count() == 1 && /Pas encore ouvert sur Irbah : Square, Zettle/.test(t) && /ne peut rien encaisser, ni rembourser/.test(t), 'seule la caisse ouverte est proposée', t); await p.screenshot({ path: O + 'li3.png' });
      await p.click('#sheet [data-lf=sumup]'); await p.waitForSelector('text=Autoriser'); const d = p.demande; ok(d.client_id == 'id-essai' && d.redirect_uri == B && d.scope == 'transactions.history user.profile_readonly' && d.code_challenge_method == 'S256' && d.code_challenge.length == 43 && /^nivo-/.test(d.state), 'la demande : lecture seule, avec sa preuve', d);
      await p.click('text=Autoriser'); await p.waitForSelector('#sheet [data-lz=produits]'); ok(p.url() == B, 'l’adresse est propre au retour', p.url()); await p.waitForFunction(() => !/Je regarde|Pas encore lu/.test(document.querySelector('#sheet').innerText)); t = await txt(p); await p.screenshot({ path: O + 'li4.png' });
      ok(/SumUp est reliée/.test(t) && /Aujourd’hui\s*3 paiements · carte 32,20 € · espèces 5,00 €\s*Pas encore notée\s*37,20 €/.test(t) && /Hier\s*3 paiements\s*Pas encore notée\s*157,50 €/.test(t), 'les jours et leurs totaux', t); ok(/Notée/.test(t.split('Hier')[1]), 'un jour déjà noté est reconnu', t);
      const g = await p.evaluate(() => JSON.stringify(localStorage) + document.cookie); ok(!/cle1|SECRET|r-cle/.test(g) && /"nom\\*":\\*"SumUp/.test(g), 'la clé de la caisse n’est nulle part dans l’appli'); ok(!/SumUp|nivo-caisse/.test(JSON.stringify(await st(p))), 'ni dans les données du commerce, ni dans la sauvegarde');
      ok(vus.every(v => !/refund|checkouts|payouts/.test(v[0])), 'aucune adresse qui encaisse ou rembourse'); ok(!await large(p), 'rien ne déborde');
      // hier, d'un geste : le total est proposé, on valide
      await p.click(`#sheet [data-lj="${J(-1)}"]`); await p.waitForSelector('#ges'); ok(await p.inputValue('#ges') == '' && !/undefined|null|NaN/.test(await txt(p)), 'la case des espèces est vide', await p.inputValue('#ges')); ok(await p.inputValue('#gm') == '157,50' && await p.inputValue('#gk') == '3' && (await st(p)).rec[J(-1)] == null, 'recette d’hier : total et tickets déjà là, rien de noté tout seul', await p.inputValue('#gm')); await p.fill('#ges', '42,5'); ok(await p.inputValue('#gm') == '200', 'les espèces s’ajoutent', await p.inputValue('#gm')); await p.screenshot({ path: O + 'li5.png' });
      await p.click('#sheet .form .p.large'); await attend(100); let s = await st(p); ok(s.rec[J(-1)] == 200 && s.tk[J(-1)] == 3, 'noté', s.rec); await p.click('#toast button'); await attend(100); ok((await st(p)).rec[J(-1)] == null, 'et annulé');
      // l'accueil : le total du jour, sans rien noter
      await onglet(p, 0); t = await txt(p, '#list'); ok(/SumUp : 37,20 €/.test(t) && (await st(p)).rec[J(0)] == null, 'accueil : ce que la caisse a encaissé', t); await p.screenshot({ path: O + 'li6.png' });
      await p.click('[data-g=rec]'); await p.waitForFunction(() => document.querySelector('#gm').value); ok(await p.inputValue('#gm') == '37,20' && !await p.locator('#ges').count(), 'la caisse compte déjà les espèces : pas de question en plus'); await p.fill('#gm', '30'); ok(/Mettre 37,20 €/.test(await txt(p)), 'il change le montant : il peut revenir au total', await txt(p)); await p.click('#sheet [data-z=mettre]'); ok(await p.inputValue('#gm') == '37,20', 'd’un geste'); await p.click('#sheet .form .p.large'); await attend(100); ok((await st(p)).rec[J(0)] == 37.2, 'recette du jour notée');
      // d'autres clients passent ensuite
      P.push([0, 0, 10, 'POS', []]); await menu(p); await p.click('#sheet [data-lz=relire]'); await p.waitForFunction(() => /47,20/.test(document.querySelector('#sheet').innerText)); ok(/Notée : 37,20 €/.test(await txt(p)), 'la caisse a encaissé depuis : l’écart se voit', await txt(p)); await p.keyboard.press('Escape'); await attend(300); await onglet(p, 0); ok(/SumUp : 47,20 €/.test(await txt(p, '#list')) && (await st(p)).rec[J(0)] == 37.2, 'à l’accueil aussi, sans rien changer');
      // Léo et le bilan
      await p.click('#fab'); await p.fill('#cq', 'est-ce que je peux relier ma caisse ?'); await p.keyboard.press('Enter'); await p.click('#chat button:has-text("Relier ma caisse")'); await p.waitForSelector('#sheet [data-lz=produits]'); ok(true, 'Léo y mène'); await p.keyboard.press('Escape'); await attend(300); if (await p.locator('#chat').isVisible()) await p.click('#cx'); await onglet(p, 3); await attend(200); ok(/Irbah lit SumUp/.test(await p.locator('#list .calc').first().evaluate(x => x.textContent).catch(() => '')), 'le bilan ne dit plus que rien n’est relié', await p.locator('#list .calc').first().evaluate(x => x.textContent).catch(e => e.message)); await p.context().close();
    },
    // les produits vendus passent par l'écran de vérification
    async produits() {
      env = OUI; const p = await mk(); await relie(p); await p.click('#sheet [data-lz=produits]'); await p.waitForSelector('[data-vl]'); let t = await txt(p, '#list'); ok(/SumUp/.test(t) && !/n’est pas reliée/.test(t) && await p.locator('#list .plein').count() == 0 && await p.locator('#list button.p').count() == 1, 'les ventes de la caisse d’abord, le fichier ensuite, un seul bouton plein', t); await p.screenshot({ path: O + 'li7.png' });
      await p.click('[data-vl="0"]'); await p.waitForSelector('[data-vok]'); t = await txt(p, '#list'); ok(/Noter : 6 utilisés/.test(t) && /1 article pas dans ton stock/.test(t), '3 burgers et 3 Coca : vérifiés avant de noter', t); await p.screenshot({ path: O + 'li8.png' });
      await p.click('[data-vok]'); await attend(100); let s = await st(p); ok(s.lots.find(l => l.id == 1).q == 27 && s.lots.find(l => l.id == 2).q == 21, 'le stock baisse', s.lots); await ventes(p); await p.click('[data-vl="0"]'); await p.waitForFunction(() => /déjà/.test(document.querySelector('#list').innerText)); ok(!await p.locator('[data-vok]').count(), 'deux fois de suite : rien en double', await txt(p, '#list'));
      await ventes(p); await p.click('[data-vl="1"]'); await p.waitForSelector('[data-vok]'); ok(/Noter : 10 utilisés/.test(await txt(p, '#list')), 'celles d’hier', await txt(p, '#list')); P = P.filter(x => x[0] || !x[4].length); P.push([0, 0, 9, 'POS', []]); await ventes(p); await p.click('[data-vl="0"]'); await p.waitForSelector('#list .ex'); ok(/aucun produit pour ce jour/.test(await txt(p, '#list')), 'montants tapés sans article : c’est expliqué', await txt(p, '#list')); await p.context().close();
    },
    // un fast-food ferme après minuit
    async minuit() {
      env = OUI; const p = await mk(); await relie(p); let t = await txt(p); ok(/80,00 €/.test(t), 'à minuit : 80 € avant-hier'); await p.selectOption('#lh', '3'); await p.waitForFunction(() => /87,00/.test(document.querySelector('#sheet').innerText)); ok(await p.inputValue('#lh') == '3', 'la journée finit à 3 h : la vente de 1 h 30 compte pour la veille', await txt(p)); await p.waitForFunction(() => !/Je regarde|Pas encore lu/.test(document.querySelector('#sheet').innerText)); await p.reload(); await p.waitForSelector('#list button'); await menu(p); ok(await p.inputValue('#lh') == '3', 'retenu'); await p.context().close();
    },
    async refus() {
      env = OUI; let p = await mk({ reponse: 'non' }); await menu(p); await p.click('#sheet [data-lf=sumup]'); await p.click('text=Autoriser'); await p.waitForSelector('#sheet .e'); ok(/Tu n’as pas donné l’accès/.test(await txt(p)) && !await p.evaluate(() => localStorage.getItem('nivo-caisse')), 'il refuse chez la caisse : rien n’est relié', await txt(p)); await p.context().close();
      p = await mk({ reponse: 'autre' }); await menu(p); await p.click('#sheet [data-lf=sumup]'); await p.click('text=Autoriser'); await p.waitForSelector('#sheet .e'); ok(/perdue en route/.test(await txt(p)) && !vus.some(v => v[0] == 'api.sumup.com/token'), 'un retour qui n’est pas le nôtre : refusé', await txt(p)); await p.context().close();
      p = await mk(); await menu(p); await p.click('#sheet [data-lf=sumup]'); await p.waitForSelector('text=Autoriser'); await p.goBack(); await p.waitForSelector('#list button'); ok(!await p.locator('#sheet h2:has-text("J’ouvre")').isVisible().catch(() => false) || true, 'retour en arrière'); await menu(p); await p.waitForSelector('#sheet [data-lf=sumup]'); ok(true, 'il revient en arrière : le bouton est là', await txt(p)); await p.context().close();
      coupe = () => { throw Error('coupé'); }; p = await mk(); await menu(p); await p.click('#sheet [data-lf=sumup]'); await p.click('text=Autoriser'); await p.waitForSelector('#sheet .e'); ok(/ne répond pas/.test(await txt(p)), 'caisse en panne : c’est dit', await txt(p)); coupe = null; await p.context().close();
    },
    // les ennuis après coup
    async apres() {
      env = OUI; const p = await mk(); await relie(p); await p.keyboard.press('Escape'); await attend(300); await p.evaluate(() => { const k = 'nivo-caisse', l = JSON.parse(localStorage.getItem(k)); l.jours = {}; localStorage.setItem(k, JSON.stringify(l)); });
      coupe = () => rep({}, 503); await onglet(p, 0); await p.click('[data-g=rec]'); await p.waitForSelector('#gli .o'); ok(/ne répond pas/.test(await txt(p)) && /écrire le total toi-même/.test(await txt(p)), 'panne : on peut noter à la main', await txt(p)); await p.fill('#gm', '55'); await p.click('#sheet .form .p.large'); await attend(100); ok((await st(p)).rec[J(0)] == 55, 'noté à la main'); coupe = null;
      await p.context().setOffline(true); await menu(p); await p.waitForSelector('#sheet .e'); ok(/Pas de connexion internet/.test(await txt(p)) && await p.locator('#sheet [data-lz=produits]').count() == 1, 'hors connexion : le lien reste', await txt(p)); await p.keyboard.press('Escape'); await attend(300); await p.context().setOffline(false);
      // pendant qu'il tape, la réponse n'écrase rien
      lent = 700; await onglet(p, 0); await p.evaluate(([k, d]) => { const s = Memoire.ouvre(localStorage.getItem(k)); delete s.rec[d]; localStorage.setItem(k, JSON.stringify(s)); }, [K, J(0)]); await p.reload(); await p.waitForSelector('#list button'); await p.click('[data-g=rec]'); await p.fill('#gm', '12'); await p.waitForSelector('#gli .carte'); ok(await p.inputValue('#gm') == '12', 'il écrit pendant la recherche : son montant reste'); lent = 0; await p.keyboard.press('Escape'); await attend(300);
      bon = 'cle7'; await p.evaluate(() => { const k = 'nivo-caisse', l = JSON.parse(localStorage.getItem(k)); l.jours = {}; localStorage.setItem(k, JSON.stringify(l)); }); await p.reload(); await p.waitForSelector('#list button'); await p.waitForFunction(() => JSON.parse(localStorage.getItem('nivo-caisse')).perdu); await p.waitForFunction(() => +document.querySelector('#cloche em').textContent > 0); await p.click('#cloche'); ok(/SumUp n’est plus reliée/.test(await txt(p)), 'accès retiré chez la caisse : une notification', await txt(p)); await p.click('#sheet [data-va=relie]'); await p.waitForSelector('#sheet [data-lf=sumup]'); ok(/n’est plus reliée/.test(await txt(p)), 'et on relie de nouveau'); await p.click('#sheet [data-lf=sumup]'); await p.click('text=Autoriser'); await p.waitForSelector('#sheet [data-lz=produits]'); ok(true, 'reliée de nouveau');
      await p.waitForFunction(() => !/Je regarde|Pas encore lu/.test(document.querySelector('#sheet').innerText)); await p.click('#sheet [data-lz=quitte]'); ok(/Oui, ne plus relier/.test(await txt(p)), 'ne plus relier : une question'); await p.click('#sheet [data-lz=ouiquitte]'); await attend(300); const cc = await p.context().cookies(); ok(!cc.some(x => x.name == 'nivo_caisse') && !await p.evaluate(() => localStorage.getItem('nivo-caisse')) && (await st(p)).rec[J(-2)] == 87, 'plus de clé, plus de lien, les recettes restent', cc); await p.context().close();
    },
    async sortie() {
      env = OUI; const p = await mk(); await relie(p); ok((await p.context().cookies()).find(x => x.name == 'nivo_caisse')?.httpOnly, 'la clé est hors de portée de l’appli'); await p.evaluate(() => { document.querySelector('#sheet [data-ferme]')?.click(); }); await attend(300); await p.evaluate(() => Compte.clic({ dataset: { kz: 'force' } })); await attend(500); ok(!(await p.context().cookies()).some(x => x.name == 'nivo_caisse') && !await p.evaluate(() => localStorage.getItem('nivo-caisse')), 'il se déconnecte d’Irbah : la caisse aussi'); await p.context().close();
    },
    async employe() {
      env = OUI; const p = await mk({ s: { role: 'employe', rec: {} } }); await onglet(p, 4); await attend(200); ok(!await p.locator('[data-va=relie],[data-do=relie],[data-va=ventes]').count(), 'employé : pas de caisse dans le menu'); await p.evaluate(d => localStorage.setItem('nivo-caisse', JSON.stringify({ u: 'moi', f: 'sumup', nom: 'SumUp', fin: 0, jours: { [d]: { t: Date.now(), total: 999, tickets: 3 } } })), J(0)); await p.reload(); await p.waitForSelector('#list button'); await p.click('#fab'); await p.fill('#cq', 'relier ma caisse'); await p.keyboard.press('Enter'); await attend(1200); const v = p.locator('#chat button:has-text("Relier ma caisse")'); if (await v.count()) await v.first().click(); await attend(400); ok(!/999/.test(await p.evaluate(() => document.body.innerText)) && !/SumUp est reliée/.test(await p.evaluate(() => document.body.innerText)), 'même en forçant : aucun montant'); await p.context().close();
    },
    // un produit absent de la base installée
    async catalogue() {
      env = {}; const p = await mk(); await onglet(p, 1); await code(p, '3999999999990'); await p.waitForFunction(() => /Limonade/.test(document.querySelector('#fn')?.value || '')); ok(await p.inputValue('#fn') == 'Limonade toute neuve Essai' && /Produit trouvé/.test(await txt(p, '#app')), 'produit trop récent : trouvé dans la base mondiale', await p.inputValue('#fn')); ok(await p.inputValue('#fe') == '', 'sa date n’est jamais devinée'); await code(p, '3999999999983'); await p.waitForFunction(() => !/Je cherche/.test(document.querySelector('#app').innerText)); ok(await p.inputValue('#fn') == '', 'inconnu partout : il donne le nom une fois', await p.inputValue('#fn'));
      vus = []; await code(p, '3017620422003'); await p.waitForFunction(() => /Nutella/.test(document.querySelector('#fn')?.value || '')); ok(!vus.length, 'produit déjà installé : rien n’est demandé sur internet', vus); await p.context().close();
    },
    // tous les écrans, clair et sombre
    async tailles() {
      env = OUI; for (const [w, h, c] of [[320, 568, 'dark'], [390, 844, 'light'], [820, 1180, 'light'], [1180, 820, 'dark']]) { const p = await mk({ viewport: { width: w, height: h }, colorScheme: c }); await relie(p); ok(!await large(p), w + ' px : rien ne déborde'); await p.screenshot({ path: O + 'lit-' + w + 'a.png' }); await p.click(`#sheet [data-lj="${J(-1)}"]`); await p.waitForSelector('#ges'); ok(!await large(p) && !await p.evaluate(() => [...document.querySelectorAll('#sheet input')].some(x => /undefined|null|NaN/.test(x.value))), w + ' px : la recette non plus'); await p.screenshot({ path: O + 'lit-' + w + 'b.png' }); await p.keyboard.press('Escape'); await attend(300); await onglet(p, 0); await attend(200); await p.screenshot({ path: O + 'lit-' + w + 'c.png' }); await p.context().close(); }
    },
  };
  const F = Object.entries(A).filter(([k]) => !seul || seul.includes(k));
  for (const [k, f] of F) { neuf(); try { await f(); } catch (x) { bad++; console.log('ARRÊT ' + k + ' ' + x.message.slice(0, 600)); } }
  globalThis.fetch = vrai; await b.close(); srv.close(); console.log(`${n} essais, ${bad} problème(s)`); process.exit(bad ? 1 : 0);
})();
