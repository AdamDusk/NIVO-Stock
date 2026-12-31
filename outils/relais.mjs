// Essais du relais (serveur/relais.mjs) avec trois fausses caisses, faites d'après les documentations officielles.
// node outils/relais.mjs      Aucun vrai compte de caisse n'est utilisé.
import relais from '../serveur/relais.mjs';
import { nommer } from '../serveur/nommer.mjs';
let ok = 0, ko = 0;
const est = (t, a, b = true) => { const x = JSON.stringify(a), y = JSON.stringify(b); x === y ? ok++ : (ko++, console.log('RATÉ', t, '\n   reçu   ', x?.slice(0, 700), '\n   attendu', y?.slice(0, 700))); };
const SITE = 'https://nivo.essai', JETON = 'aaa.bbb.ccc', AUTRE = 'ddd.eee.fff';
const env = { SUPABASE_URL: 'https://base.essai', SUPABASE_CLE: 'publique', SUMUP_ID: 'su-id', SUMUP_SECRET: 'SECRET-su', SQUARE_ID: 'sq-id', SQUARE_SECRET: 'SECRET-sq', ZETTLE_ID: 'ze-id', ZETTLE_SECRET: 'SECRET-ze', ASSETS: { fetch: async r => new Response('page ' + new URL(r.url).pathname) } };
const DE = '2026-12-26T23:00:00.000Z', FIN = '2026-12-27T23:00:00.000Z'; // le 27 décembre à Paris
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });

/* --- les faux serveurs --- */
let appels = [], reponse = {}, vie = 7200, bon = 'cle1', tourne = 1;
const su = (id, m, x = {}) => ({ id, transaction_id: id, amount: m, currency: 'EUR', timestamp: '2026-12-27T12:00:00.000Z', status: 'SUCCESSFUL', type: 'PAYMENT', payment_type: 'POS', refunded_amount: 0, user: 'client@prive.fr', ...x });
const faux = {
  'base.essai': (u, o) => o.headers.authorization == 'Bearer ' + JETON ? J({ id: 'moi' }) : o.headers.authorization == 'Bearer ' + AUTRE ? J({ id: 'lui' }) : J({}, 401),
  jeton(o, json) {
    const b = json ? JSON.parse(o.body) : Object.fromEntries(o.body);
    if (!/^SECRET-/.test(b.client_secret)) return J({ error: 'invalid_client' }, 401);
    if (b.grant_type == 'authorization_code' && b.code != 'bon') return J({ error: 'invalid_grant' }, 400);
    if (b.grant_type == 'refresh_token') { if (b.refresh_token != 'r-' + bon) return J({ error: 'invalid_grant' }, 400); if (tourne) bon = 'cle' + (+bon.slice(3) + 1); }
    return J({ access_token: bon, ...(tourne || b.grant_type != 'refresh_token' ? { refresh_token: 'r-' + bon } : {}), ...(json ? { expires_at: new Date(Date.now() + vie * 1e3).toISOString() } : { expires_in: vie }) });
  },
  'api.sumup.com'(u, o) {
    if (u.pathname == '/token') return this.jeton(o);
    if (o.headers.authorization != 'Bearer ' + bon) return J({}, 401);
    if (u.pathname == '/v0.1/memberships') return J({ items: [{ resource: { id: 'ORGA', type: 'organization' } }, { resource: { id: 'M2DDT39A', type: 'merchant' } }], total_count: 2 });
    if (u.pathname == '/v2.1/merchants/M2DDT39A/transactions/history') return J(u.searchParams.get('page') == '2' ? { items: [su('tx-000007', 0.1), su('tx-000001', 10.1)], links: [] } : {
      items: [su('tx-000001', 10.1), su('tx-000002', 20.2), su('tx-000003', 5, { payment_type: 'CASH' }), su('tx-000004', 8, { status: 'REFUNDED', refunded_amount: 8 }), su('tx-000005', 12, { refunded_amount: 2.5 }), su('tx-000006', 99, { status: 'FAILED' }), su('tx-000008', 50, { timestamp: '2026-12-27T23:00:00.000Z' })],
      links: [{ rel: 'next', href: 'limit=100&page=2&statuses[]=SUCCESSFUL' }] });
    if (u.pathname == '/v2.1/merchants/M2DDT39A/transactions') return J({ id: u.searchParams.get('id'), card: { last_4_digits: '3456' }, username: 'client@prive.fr', products: u.searchParams.get('id') == 'tx-000001' ? [{ name: 'Burger', quantity: 2, total_price: 9 }, { name: 'Coca 33 cl', quantity: 1 }] : u.searchParams.get('id') == 'tx-000002' ? [{ name: 'Burger', quantity: 1 }] : undefined });
  },
  'connect.squareup.com'(u, o) {
    if (u.pathname == '/oauth2/token') return this.jeton(o, 1);
    if (u.pathname == '/oauth2/revoke') return J({ success: true });
    if (o.headers.authorization != 'Bearer ' + bon) return J({}, 401);
    if (u.pathname == '/v2/locations') return J({ locations: [{ id: 'L1', status: 'ACTIVE' }, { id: 'L2', status: 'INACTIVE' }] });
    const e = n => ({ amount: n, currency: 'EUR' }), b = JSON.parse(o.body);
    if (u.pathname == '/v2/orders/search') return J(b.cursor ? { orders: [{ id: 'o3', closed_at: '2026-12-27T18:00:00Z', state: 'COMPLETED', return_amounts: { total_money: e(450), tip_money: e(0) }, returns: [{ return_line_items: [{ name: 'Burger', quantity: '1' }] }] }] } : { cursor: 'c2', orders: [
      { id: 'o1', closed_at: '2026-12-27T11:00:00Z', state: 'COMPLETED', customer_id: 'PRIVE', tenders: [{ type: 'CARD', amount_money: e(1100), tip_money: e(100) }], line_items: [{ name: 'Burger', variation_name: 'Regular', quantity: '2', item_type: 'ITEM' }, { name: 'Pourboire', quantity: '1', item_type: 'CUSTOM_AMOUNT' }] },
      { id: 'o2', closed_at: '2026-12-27T12:00:00Z', state: 'COMPLETED', tenders: [{ type: 'CASH', amount_money: e(500) }, { type: 'OTHER', amount_money: e(300) }], line_items: [{ name: 'Burger', quantity: '1' }, { name: 'Olives', quantity: '0.350', quantity_unit: { measurement_unit: { weight_unit: 'METRIC_KILOGRAM' } } }] }] });
  },
  'oauth.zettle.com'(u, o) { return u.pathname == '/token' ? this.jeton(o) : new Response(null, { status: 204 }); },
  'purchase.izettle.com'(u, o) {
    if (o.headers.authorization != 'Bearer ' + bon) return J({}, 401);
    const p = (h, x) => ({ purchaseUUID1: h, timestamp: '2026-12-27T12:00:00.000+0000', currency: 'EUR', refund: false, userDisplayName: 'Prénom Nom', ...x });
    if (u.searchParams.get('lastPurchaseHash') == 'h500') return J({ purchases: [p('b', { payments: [{ type: 'IZETTLE_CASH', amount: 700 }], products: [{ name: 'Frites', variantName: 'Grande', quantity: '2', barcode: '3017620422003', type: 'PRODUCT' }, { name: 'Autre montant', quantity: '1', type: 'CUSTOM_AMOUNT' }] }), p('c', { refund: true, payments: [{ type: 'IZETTLE_CARD', amount: -100 }], products: [{ name: 'Café', quantity: '-1', type: 'PRODUCT' }] })], lastPurchaseHash: 'h502' });
    return J({ purchases: Array.from({ length: 500 }, (_, i) => p('a' + i, { payments: [{ type: 'IZETTLE_CARD', amount: 100, gratuityAmount: 0 }], products: [{ name: 'Café', quantity: '1', type: 'PRODUCT' }] })), lastPurchaseHash: 'h500' });
  },
  'world.openfoodfacts.org': u => u.pathname.endsWith('3017620422003') ? J({ status: 'success', product: { product_name: 'Nutella', product_name_fr: 'NUTELLA', brands: 'Ferrero', quantity: '400 g' } }) : u.pathname.endsWith('4006381333931') ? J({}, 429) : J({ status: 'failure' }, 404),
};
globalThis.fetch = async (u, o = {}) => {
  u = new URL(u); appels.push([u.href, o]);
  if (reponse[u.host]) { const r = reponse[u.host](u); if (r) return r; }
  if (!faux[u.host]) throw Error('adresse imprévue ' + u);
  return faux[u.host](u, o);
};
let pot = '';
const va = async (r, b, { j = JETON, m = 'POST', h = {}, e = env, biscuit = pot } = {}) => {
  const q = new Request(SITE + '/relais/' + r, { method: m, headers: { ...(j ? { authorization: 'Bearer ' + j } : {}), ...(m == 'POST' ? { 'content-type': 'application/json' } : {}), ...(biscuit ? { cookie: 'x=1; ' + biscuit } : {}), ...h }, body: m == 'POST' ? JSON.stringify(b || {}) : undefined });
  const x = await relais.fetch(q, e, { waitUntil() {} }), c = x.headers.get('set-cookie');
  if (c) { const v = c.split(';')[0]; pot = v == 'nivo_caisse=' ? '' : v; }
  const t = await x.text(); let o; try { o = JSON.parse(t); } catch { o = t; }
  return { s: x.status, o, t, c };
};
const jour = { de: DE, fin: FIN };

/* --- la porte --- */
let r = await va('etat', null, { m: 'GET', j: '' });
est('les trois caisses sont proposées', Object.keys(r.o.caisses), ['sumup', 'square', 'zettle']);
est('la liste ne montre aucun secret', /SECRET/.test(r.t), false);
est('SumUp : lecture seulement', new URL(r.o.caisses.sumup.aller).searchParams.get('scope'), 'transactions.history user.profile_readonly');
est('Square : lecture seulement', new URL(r.o.caisses.square.aller).searchParams.get('scope'), 'MERCHANT_PROFILE_READ ORDERS_READ');
est('Zettle : lecture seulement', new URL(r.o.caisses.zettle.aller).searchParams.get('scope'), 'READ:PURCHASE');
est('sans réglage, rien n’est proposé', (await va('etat', null, { m: 'GET', e: { ...env, SUMUP_SECRET: '', SQUARE_ID: undefined, ZETTLE_ID: '' } })).o.caisses, {});
est('sans compte Irbah : refusé', (await va('entrer', { f: 'sumup', code: 'bon' }, { j: '' })).s, 401);
est('faux compte Irbah : refusé', (await va('entrer', { f: 'sumup', code: 'bon' }, { j: 'x.y.z' })).s, 401);
est('depuis un autre site : refusé', (await va('ventes', jour, { h: { origin: 'https://ailleurs.fr' } })).s, 403);
est('depuis un autre site (navigateur) : refusé', (await va('ventes', jour, { h: { 'sec-fetch-site': 'cross-site' } })).s, 403);
est('depuis Irbah : accepté', (await va('etat', null, { m: 'GET', h: { origin: SITE, 'sec-fetch-site': 'same-origin' } })).s, 200);
est('adresse inconnue', [(await va('constructor')).s, (await va('etat/../../x')).s, (await va('toString', null, { m: 'GET' })).s], [404, 200, 404]);
est('caisse inconnue', [(await va('entrer', { f: 'constructor', code: 'bon' })).s, (await va('entrer', { f: 'autre', code: 'bon' })).s, (await va('entrer', {})).s], [404, 404, 404]);
est('formulaire d’un autre type : refusé', (await va('ventes', jour, { h: { 'content-type': 'text/plain' } })).s, 404);
est('les pages du site passent toujours', await (await relais.fetch(new Request(SITE + '/index.html'), env, {})).text(), 'page /index.html');
est('mauvais code', (await va('entrer', { f: 'sumup', code: 'faux' })).o, { k: 'refus' });
est('sans caisse reliée', (await va('ventes', jour)).o, { k: 'relier' });

/* --- SumUp --- */
appels = []; r = await va('entrer', { f: 'sumup', code: 'bon', v: 'verif' });
est('SumUp reliée', r.o, { f: 'sumup', nom: 'SumUp' });
est('le cookie est illisible par l’appli', /HttpOnly/.test(r.c) && /Secure/.test(r.c) && /SameSite=Strict/.test(r.c) && /Path=\/relais;/.test(r.c));
est('la preuve et l’adresse de retour partent avec le code', [...appels.find(a => a[0].endsWith('/token'))[1].body].filter(x => /redirect|verif|grant/.test(x[0])), [['grant_type', 'authorization_code'], ['redirect_uri', SITE + '/'], ['code_verifier', 'verif']]);
est('la clé ne revient jamais à l’appli', /cle1|SECRET/.test(r.t), false);
r = await va('ventes', jour);
est('SumUp : la journée', r.o, { carte: 5040, especes: 500, autre: 0, rendu: 1050, tickets: 5, total: 4490, lignes: null, ids: ['tx-000001', 'tx-000002', 'tx-000003', 'tx-000005', 'tx-000007'], tronque: false });
est('SumUp : rien de personnel', /prive|3456/.test(r.t), false);
est('SumUp : les produits', (await va('produits', { ids: r.o.ids })).o, { lignes: [{ n: 'Burger', v: '', c: '', q: 3 }, { n: 'Coca 33 cl', v: '', c: '', q: 1 }] });
est('SumUp : 40 paiements à la fois au plus', [(await va('produits', { ids: Array(41).fill('tx-000001') })).s, (await va('produits', { ids: ['../../me'] })).s, (await va('produits', {})).s], [400, 400, 400]);
est('le compte marchand donné par SumUp est utilisé', (await va('entrer', { f: 'sumup', code: 'bon', marchand: 'M2DDT39A' }), appels.at(-1)[0]), 'https://api.sumup.com/token');
est('un autre compte sur le même appareil ne lit rien', (await va('ventes', jour, { j: AUTRE })).o, { k: 'relier' });
est('… et la clé est effacée', pot, '');

/* --- la clé expire --- */
vie = 30; await va('entrer', { f: 'sumup', code: 'bon' }); vie = 7200; const vieux = pot, n0 = bon;
r = await va('ventes', jour);
est('clé vieillie : renouvelée toute seule', [r.s, bon != n0, pot != vieux, !!r.c], [200, true, true, true]);
est('ensuite, plus besoin', (await va('ventes', jour)).c, null);
bon = 'cle9'; r = await va('ventes', jour);
est('clé retirée chez SumUp : il faut relier', [r.s, r.o.k, pot], [409, 'relier', '']);
await va('entrer', { f: 'sumup', code: 'bon' }); vie = 30; await va('entrer', { f: 'sumup', code: 'bon' }); vie = 7200;
reponse['api.sumup.com'] = u => u.pathname.includes('history') ? J({}, 503) : null; const av = pot; r = await va('ventes', jour);
est('panne juste après un renouvellement : la nouvelle clé est gardée', [r.s, r.o.k, pot != av && !!pot], [502, 'panne', true]);
reponse = {}; est('… et elle marche', (await va('ventes', jour)).s, 200);
reponse['api.sumup.com'] = () => { throw Error('coupé'); }; est('caisse injoignable : on garde le lien', [(await va('ventes', jour)).o.k, !!pot], ['panne', true]);
reponse['api.sumup.com'] = () => J({}, 429); est('trop de demandes', (await va('ventes', jour)).o.k, 'trop');
reponse['api.sumup.com'] = () => J({}, 403); est('droit refusé', (await va('ventes', jour)).o.k, 'interdit');
reponse['api.sumup.com'] = () => new Response('<html>'); est('réponse illisible', (await va('ventes', jour)).o.k, 'panne');
reponse['api.sumup.com'] = u => J({ items: [su('tx-000001', 10, { currency: 'CHF' })] }); est('autre monnaie : on ne mélange pas', (await va('ventes', jour)).o.k, 'devise');
reponse = {};
for (const [t, b] of [['sans jour', {}], ['à l’envers', { de: FIN, fin: DE }], ['trop long', { de: DE, fin: '2026-12-30T23:00:00.000Z' }], ['autre écriture', { de: '2026-12-26', fin: '2026-12-27' }], ['date impossible', { de: '2026-13-41T00:00:00.000Z', fin: FIN }]]) est('jour refusé : ' + t, (await va('ventes', b)).o, { k: 'jour' });
est('jour du changement d’heure (25 h) accepté', (await va('ventes', { de: '2026-10-24T22:00:00.000Z', fin: '2026-10-25T23:00:00.000Z' })).s, 200);
est('faux cookie', [(await va('ventes', jour, { biscuit: 'nivo_caisse=abc' })).s, (await va('ventes', jour, { biscuit: 'nivo_caisse=' + btoa('{"f":"constructor","u":"moi","m":[]}').replace(/=/g, '') })).s], [409, 409]);

/* --- Square --- */
await va('entrer', { f: 'square', code: 'bon' }); appels = []; r = await va('ventes', jour);
est('Square : la journée, sans pourboire', r.o, { carte: 1000, especes: 500, autre: 300, rendu: 450, tickets: 2, total: 1350, lignes: [{ n: 'Burger', v: 'Regular', c: '', q: 2 }, { n: 'Olives', v: '', c: '', q: 0.35 }], tronque: false });
est('Square : seulement les lieux ouverts, deux pages', appels.filter(a => a[0].includes('orders')).map(a => [JSON.parse(a[1].body).location_ids, JSON.parse(a[1].body).cursor || '']), [[['L1'], ''], [['L1'], 'c2']]);
est('Square : pas de produits un par un', (await va('produits', { ids: ['tx-000001'] })).s, 400);
appels = []; r = await va('sortir'); est('Square : l’accès est retiré chez eux', [r.o, pot, appels.at(-1)[0], appels.at(-1)[1].headers.authorization], [{ ok: 1 }, '', 'https://connect.squareup.com/oauth2/revoke', 'Client SECRET-sq']);

/* --- Zettle --- */
await va('entrer', { f: 'zettle', code: 'bon' }); r = await va('ventes', jour);
est('Zettle : la journée, deux pages', r.o, { carte: 50000, especes: 700, autre: 0, rendu: 100, tickets: 501, total: 50600, lignes: [{ n: 'Café', v: '', c: '', q: 499 }, { n: 'Frites', v: 'Grande', c: '3017620422003', q: 2 }], tronque: false });
est('Zettle : rien de personnel', /Prénom/.test(r.t), false);
tourne = 0; vie = 30; await va('entrer', { f: 'zettle', code: 'bon' }); vie = 7200; await va('ventes', jour); est('Zettle : clé de renouvellement gardée si elle ne change pas', (await va('ventes', jour)).s, 200); tourne = 1;
appels = []; await va('sortir'); est('Zettle : l’accès est retiré chez eux', [appels.at(-1)[0], appels.at(-1)[1].method], ['https://oauth.zettle.com/application-connections/self', 'DELETE']);
await va('entrer', { f: 'zettle', code: 'bon' }); reponse['oauth.zettle.com'] = () => { throw Error('coupé'); }; est('retirer marche même si la caisse ne répond pas', [(await va('sortir')).o, pot], [{ ok: 1 }, '']); reponse = {};

/* --- Le catalogue en ligne --- */
r = await va('produit/3017620422003', null, { m: 'GET' }); est('produit trouvé', r.o, { p: { n: 'Nutella Ferrero', v: '400', u: 'g' } });
est('on se présente, sans adresse personnelle', appels.at(-1)[1].headers['user-agent'].startsWith('Irbah/1.0 (https://') && !/@/.test(appels.at(-1)[1].headers['user-agent']));
est('produit inconnu', (await va('produit/3017620422010', null, { m: 'GET' })).o, { p: null });
est('en anglais : le nom anglais, l’eau et les lots', [{ product_name: 'Haricots', product_name_en: 'Baked beans', brands: 'Heinz', quantity: '415 g' }, { product_name: 'Water', brands: 'Volvic', quantity: '6 x 50 cl' }].map(p => nommer(p, 'en')), [{ n: 'Baked beans Heinz', v: '415', u: 'g' }, { n: 'Volvic water x6', v: '50', u: 'cl' }]);
r = await va('produit/3017620422003?l=en', null, { m: 'GET' }); est('en anglais : on demande le nom anglais', [r.s, /lc=en&/.test(appels.at(-1)[0]), /_fr/.test(appels.at(-1)[0])], [200, true, false]);
est('trop de demandes', (await va('produit/4006381333931', null, { m: 'GET' })).o, { k: 'trop' });
est('code pas clair', [(await va('produit/12', null, { m: 'GET' })).s, (await va('produit', null, { m: 'GET' })).s, (await va('produit/abc', null, { m: 'GET' })).s], [400, 400, 404]);
est('sans compte : pas de recherche en ligne', (await va('produit/3017620422003', null, { m: 'GET', j: '' })).s, 401);
for (const [a, b] of [[{ product_name: 'Soupe 7 légumes', brands: 'Liebig', quantity: '1L' }, { n: 'Soupe 7 légumes Liebig', v: '1', u: 'L' }], [{ product_name: 'Coca-Cola 33 cl x 6', brands: 'Coca-Cola' }, { n: 'Coca-Cola 33 cl x 6 lot de 6', v: '33', u: 'cl' }], [{ product_name: '&eacute;clair caf&eacute;', quantity: '1000 g' }, { n: 'Éclair café', v: '1', u: 'kg' }], [{ product_name: 'chargement…' }, null], [{}, null], [{ product_name: '<b>Riz</b>', quantity: '500G' }, { n: 'B Riz /b', v: '500', u: 'g' }]]) est('nom : ' + a.product_name, nommer(a), b);
console.log(`${ok} essais, ${ko} raté`); process.exit(ko ? 1 : 0);
