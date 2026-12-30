/* Le relais : un petit programme chez Cloudflare, entre IRBAH et la caisse du commerçant. Gratuit (100 000 demandes par jour).
   Il fait trois choses, et rien d'autre :
   1. relier une caisse ou un TPE (SumUp, Square, Zettle) : le commerçant dit oui sur le site de sa caisse, qui donne une clé de LECTURE ;
   2. lire les encaissements d'une journée, et n'en garder que les totaux et les produits. Ni carte, ni nom, ni adresse de client ;
   3. chercher dans Open Food Facts un code-barres absent d’IRBAH.
   Il n'enregistre rien. La clé de la caisse est dans un cookie que l'appli ne peut pas lire (HttpOnly), sur l'appareil du patron, lié à son compte.
   Une caisse n'est proposée que si ses deux réglages existent dans Cloudflare (Settings › Variables and Secrets, type « Secret ») :
   SUMUP_ID et SUMUP_SECRET, SQUARE_ID et SQUARE_SECRET, ZETTLE_ID et ZETTLE_SECRET. Aucune clé ici, ni dans Git.
   Sources : sumup/sumup-openapi, square/connect-api-specification, iZettle/api-documentation (GitHub). */
import { nommer } from './nommer.mjs';

class Souci extends Error { constructor(k, s = 502) { super(k); this.k = k; this.s = s; } }
const attend = 15000, NOM = 'nivo_caisse', UN_AN = 34560000;
const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...h } });
const b64 = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
const deb64 = t => { try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); } catch { return null; } };
const cookie = c => `${NOM}=${c ? b64(c) : ''}; Path=/relais; HttpOnly; Secure; SameSite=Strict; Max-Age=${c ? UN_AN : 0}`;
const lisCookie = r => { const m = new RegExp('(?:^|;\\s*)' + NOM + '=([\\w-]+)').exec(r.headers.get('cookie') || ''); return m ? deb64(m[1]) : null; };

const appel = async (u, o = {}) => {
  let r;
  try { r = await fetch(u, { ...o, signal: AbortSignal.timeout(attend) }); } catch { throw new Souci('panne'); }
  if (r.ok) try { return await r.json(); } catch { throw new Souci('panne'); }
  throw new Souci(r.status == 401 ? 'perime' : r.status == 403 ? 'interdit' : r.status == 429 ? 'trop' : r.status >= 500 ? 'panne' : 'refus', r.status == 429 ? 429 : 502);
};
const porteur = a => ({ authorization: 'Bearer ' + a, accept: 'application/json' });
const cents = x => Math.round(Number(x || 0) * 100);
const formulaire = o => ({ method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' }, body: new URLSearchParams(o) });

/* --- Ce qu'on rapporte d'une journée : des totaux en centimes, et les produits. total = carte + especes + autre - rendu --- */
const journee = () => {
  const T = { carte: 0, especes: 0, autre: 0, rendu: 0, tickets: 0 }, P = new Map();
  return {
    T,
    produit(n, v, c, q) { n = String(n || '').trim().slice(0, 80); q = Number(q); if (!n || !Number.isFinite(q)) return; const k = n + '\t' + (v || '') + '\t' + (c || ''); P.set(k, (P.get(k) || 0) + Math.round(q * 1000)); },
    lignes: () => [...P].filter(x => x[1] > 0).slice(0, 2000).map(([k, q]) => { const [n, v, c] = k.split('\t'); return { n, v, c, q: q / 1000 }; }),
    rend(plus) { return { ...T, total: T.carte + T.especes + T.autre - T.rendu, lignes: this.lignes(), ...plus }; },
  };
};

/* --- Les trois caisses. aller : la page où le commerçant dit oui. jetons : contre le code reçu, ou contre la clé de renouvellement. jour : lire --- */
const CAISSES = {
  sumup: {
    nom: 'SumUp', pkce: true,
    aller: id => 'https://api.sumup.com/authorize?' + new URLSearchParams({ response_type: 'code', client_id: id, scope: 'transactions.history user.profile_readonly' }),
    jetons: (id, secret, o) => appel('https://api.sumup.com/token', formulaire({ client_id: id, client_secret: secret, ...o })),
    async qui(a, x) {
      if (/^[A-Z0-9]{4,20}$/i.test(x.marchand || '')) return [x.marchand];
      const L = await appel('https://api.sumup.com/v0.1/memberships?kind=merchant&limit=25', { headers: porteur(a) });
      const m = (L.items || []).find(i => i.resource?.type == 'merchant' && i.status != 'disabled') || L.items?.[0];
      if (!m?.resource?.id) throw new Souci('compte', 404);
      return [m.resource.id];
    },
    async jour(a, [m], de, fin) {
      const J = journee(), ids = [], base = `https://api.sumup.com/v2.1/merchants/${encodeURIComponent(m)}/transactions/history?`;
      let q = new URLSearchParams([['oldest_time', de], ['newest_time', fin], ['order', 'ascending'], ['limit', '100'], ['types[]', 'PAYMENT'], ['statuses[]', 'SUCCESSFUL'], ['statuses[]', 'REFUNDED']]).toString(), page = 0;
      const vus = new Set();
      for (; q && page < 20; page++) {
        const r = await appel(base + q, { headers: porteur(a) });
        for (const t of r.items || []) {
          const id = t.transaction_id || t.id, quand = Date.parse(t.timestamp);
          if (vus.has(id) || t.type && t.type != 'PAYMENT' || !/^(SUCCESSFUL|REFUNDED)$/.test(t.status) || !(quand >= Date.parse(de) && quand < Date.parse(fin))) continue;
          if (t.currency && t.currency != 'EUR') throw new Souci('devise', 422);
          vus.add(id);
          const m = cents(t.amount), rendu = cents(t.refunded_amount) || (t.status == 'REFUNDED' ? m : 0);
          J.T[t.payment_type == 'CASH' ? 'especes' : 'carte'] += m;
          J.T.rendu += Math.min(m, rendu);
          if (rendu < m) { J.T.tickets++; ids.push(id); }
        }
        const s = (r.links || []).find(l => l.rel == 'next')?.href || '';
        q = s.slice(s.indexOf('?') + 1);
      }
      return J.rend({ lignes: null, ids, tronque: !!q });
    },
    // SumUp donne les produits un paiement à la fois
    async produits(a, [m], ids) {
      const J = journee();
      await Promise.all(ids.map(async id => {
        const t = await appel(`https://api.sumup.com/v2.1/merchants/${encodeURIComponent(m)}/transactions?id=${encodeURIComponent(id)}`, { headers: porteur(a) });
        for (const p of t.products || []) J.produit(p.name, '', '', p.quantity ?? 1);
      }));
      return { lignes: J.lignes() };
    },
  },

  square: {
    nom: 'Square',
    aller: id => 'https://connect.squareup.com/oauth2/authorize?' + new URLSearchParams({ client_id: id, scope: 'MERCHANT_PROFILE_READ ORDERS_READ', session: 'false' }),
    jetons: (id, secret, o) => appel('https://connect.squareup.com/oauth2/token', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client_id: id, client_secret: secret, ...o }) }),
    async qui(a) {
      const L = ((await appel('https://connect.squareup.com/v2/locations', { headers: porteur(a) })).locations || []).filter(l => l.status != 'INACTIVE');
      if (!L.length) throw new Souci('compte', 404);
      return L.slice(0, 10).map(l => l.id);
    },
    async jour(a, lieux, de, fin) {
      const J = journee();
      let cursor, page = 0;
      do {
        const r = await appel('https://connect.squareup.com/v2/orders/search', { method: 'POST', headers: { ...porteur(a), 'content-type': 'application/json' }, body: JSON.stringify({ location_ids: lieux, limit: 500, cursor, query: { filter: { state_filter: { states: ['COMPLETED'] }, date_time_filter: { closed_at: { start_at: de, end_at: fin } } }, sort: { sort_field: 'CLOSED_AT', sort_order: 'ASC' } } }) });
        for (const o of r.orders || []) {
          const quand = Date.parse(o.closed_at), M = x => { if (x?.currency && x.currency != 'EUR') throw new Souci('devise', 422); return x?.amount || 0; };
          if (!(quand >= Date.parse(de) && quand < Date.parse(fin))) continue;
          for (const t of o.tenders || []) J.T[t.type == 'CASH' ? 'especes' : /^(CARD|WALLET|SQUARE_ACCOUNT)$/.test(t.type) ? 'carte' : 'autre'] += M(t.amount_money) - M(t.tip_money);
          J.T.rendu += M(o.return_amounts?.total_money) - M(o.return_amounts?.tip_money);
          if ((o.tenders || []).some(t => M(t.amount_money) > 0)) J.T.tickets++;
          for (const l of o.line_items || []) if (!l.item_type || l.item_type == 'ITEM') J.produit(l.name, l.variation_name, '', l.quantity);
          for (const x of o.returns || []) for (const l of x.return_line_items || []) if (!l.item_type || l.item_type == 'ITEM') J.produit(l.name, l.variation_name, '', -l.quantity);
        }
        cursor = r.cursor;
      } while (cursor && ++page < 20);
      return J.rend({ tronque: !!cursor });
    },
    async quitte(a, id, secret) { await appel('https://connect.squareup.com/oauth2/revoke', { method: 'POST', headers: { authorization: 'Client ' + secret, 'content-type': 'application/json' }, body: JSON.stringify({ client_id: id, access_token: a }) }); },
  },

  zettle: {
    nom: 'Zettle',
    aller: id => 'https://oauth.zettle.com/authorize?' + new URLSearchParams({ response_type: 'code', client_id: id, scope: 'READ:PURCHASE' }),
    jetons: (id, secret, o) => appel('https://oauth.zettle.com/token', formulaire({ client_id: id, client_secret: secret, ...o })),
    qui: async () => ['zettle'],
    async jour(a, _, de, fin) {
      const J = journee(), h = t => t.slice(0, 16);
      let suite = '', page = 0, plein = true;
      while (plein && page++ < 10) {
        const r = await appel('https://purchase.izettle.com/purchases/v2?' + new URLSearchParams({ startDate: h(de), endDate: h(fin), limit: '500', ...(suite ? { lastPurchaseHash: suite } : {}) }), { headers: porteur(a) });
        const L = r.purchases || [];
        for (const p of L) {
          const quand = Date.parse(String(p.timestamp || p.created).replace(/([+-]\d\d)(\d\d)$/, '$1:$2'));
          if (!(quand >= Date.parse(de) && quand < Date.parse(fin))) continue;
          if (p.currency && p.currency != 'EUR') throw new Souci('devise', 422);
          let reste = 0;
          for (const y of p.payments || []) {
            const m = (y.amount || 0) - (y.gratuityAmount || 0);
            if (m < 0 || p.refund) { J.T.rendu -= m; continue; }
            J.T[y.type == 'IZETTLE_CASH' ? 'especes' : /^IZETTLE_CARD/.test(y.type) ? 'carte' : 'autre'] += m; reste += m;
          }
          if (reste > 0) J.T.tickets++;
          for (const l of p.products || []) if (!l.type || l.type == 'PRODUCT') J.produit(l.name, l.variantName, l.barcode, l.quantity);
        }
        suite = r.lastPurchaseHash || ''; plein = L.length == 500 && !!suite;
      }
      return J.rend({ tronque: plein });
    },
    async quitte(a) { await fetch('https://oauth.zettle.com/application-connections/self', { method: 'DELETE', headers: porteur(a), signal: AbortSignal.timeout(attend) }); },
  },
};
const cles = (env, f) => { const F = f.toUpperCase(), id = env[F + '_ID'], s = env[F + '_SECRET']; return Object.hasOwn(CAISSES, f) && id && s ? [String(id).trim(), String(s).trim()] : null; };
const range = (c, j) => Object.assign(c, { a: j.access_token, r: j.refresh_token || c.r, x: j.expires_at ? Date.parse(j.expires_at) : Date.now() + (j.expires_in || 3600) * 1e3 });

/* --- Qui demande ? Le compte IRBAH est vérifié auprès de la base à chaque fois (retenu une minute) --- */
const vus = new Map();
const personne = async (req, env) => {
  const j = /^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/.exec(req.headers.get('authorization') || '')?.[1];
  if (!j) throw new Souci('dehors', 401);
  const v = vus.get(j);
  if (v && v.t > Date.now()) return v.id;
  let u;
  try { u = await appel(env.SUPABASE_URL + '/auth/v1/user', { headers: { apikey: env.SUPABASE_CLE, authorization: 'Bearer ' + j } }); } catch (x) { throw x.k == 'panne' ? x : new Souci('dehors', 401); }
  if (!u?.id) throw new Souci('dehors', 401);
  if (vus.size > 500) vus.clear();
  vus.set(j, { id: u.id, t: Date.now() + 6e4 });
  return u.id;
};

/* --- Lire avec la clé : renouvelée quand elle expire. Si la caisse ne veut plus, il faut relier de nouveau --- */
const avec = async (c, env, f) => {
  const k = cles(env, c.f), renouvelle = async () => {
    try { range(c, await CAISSES[c.f].jetons(k[0], k[1], { grant_type: 'refresh_token', refresh_token: c.r })); c.neuf = 1; }
    catch (x) { throw x.k == 'panne' || x.k == 'trop' ? x : new Souci('relier', 409); }
  };
  if (!k) throw new Souci('relier', 409);
  if (c.x < Date.now() + 6e4) await renouvelle();
  try { return await f(c.a); } catch (x) { if (x.k != 'perime') throw x; await renouvelle(); }
  try { return await f(c.a); } catch (x) { throw x.k == 'perime' ? new Souci('relier', 409) : x; }
};
const iso = t => typeof t == 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(t) && Number.isFinite(Date.parse(t)) ? t : null;

const produit = async (code, ctx, en) => {
  if (!/^(\d{8}|\d{13})$/.test(code)) throw new Souci('code', 400);
  const cache = globalThis.caches?.default, cle = new Request('https://nivo.cache/produit/' + code + (en ? '?l=en' : '')), deja = await cache?.match(cle);
  if (deja) return new Response(deja.body, deja);
  let r, p = null;
  try { r = await fetch(`https://world.openfoodfacts.org/api/v3/product/${code}?product_type=all&${en ? 'lc=en&fields=product_name,product_name_en,generic_name_en' : 'lc=fr&cc=fr&fields=product_name,product_name_fr,generic_name_fr'},brands,quantity`, { headers: { 'user-agent': 'IRBAH/1.0 (https://nivo-stock.nivocorporation.workers.dev)', accept: 'application/json' }, signal: AbortSignal.timeout(8000) }); } catch { throw new Souci('panne'); }
  if (r.status == 429) throw new Souci('trop', 429);
  if (!r.ok && r.status != 404) throw new Souci('panne');
  try { p = nommer((await r.json()).product || {}, en ? 'en' : 'fr'); } catch { if (r.ok) throw new Souci('panne'); }
  const out = json({ p }, 200, { 'cache-control': 'public, max-age=' + (p ? 604800 : 21600) });
  if (cache) ctx.waitUntil(cache.put(cle, out.clone()));
  return out;
};

const ROUTES = {
  async entrer(req, env, u, b) {
    const k = cles(env, String(b.f)), C = CAISSES[b.f];
    if (!k) throw new Souci('absente', 404);
    if (typeof b.code != 'string' || !b.code || b.code.length > 4000) throw new Souci('refus', 400);
    const c = { f: b.f, u };
    let j;
    try { j = await C.jetons(k[0], k[1], { grant_type: 'authorization_code', code: b.code, redirect_uri: new URL(req.url).origin + '/', ...(C.pkce ? { code_verifier: String(b.v || '') } : {}) }); } catch (x) { throw x.k == 'panne' || x.k == 'trop' ? x : new Souci('refus', 400); }
    if (!j.access_token) throw new Souci('refus', 400);
    range(c, j);
    c.m = await C.qui(c.a, { marchand: b.marchand });
    c.neuf = 1;
    return [{ f: c.f, nom: C.nom }, c];
  },
  async ventes(req, env, u, b, c) {
    const de = iso(b.de), fin = iso(b.fin), d = Date.parse(fin) - Date.parse(de);
    if (!de || !fin || !(d > 0 && d <= 27 * 36e5)) throw new Souci('jour', 400);
    return [await avec(c, env, a => CAISSES[c.f].jour(a, c.m, de, fin)), c];
  },
  async produits(req, env, u, b, c) {
    const f = CAISSES[c.f].produits, L = Array.isArray(b.ids) ? b.ids.filter(x => typeof x == 'string' && /^[\w-]{6,64}$/.test(x)) : [];
    if (!f || !L.length || L.length > 40) throw new Souci('refus', 400);
    return [await avec(c, env, a => f(a, c.m, L)), c];
  },
  async sortir(req, env, u, b, c) {
    const k = cles(env, c.f);
    if (k && CAISSES[c.f].quitte) await CAISSES[c.f].quitte(c.a, ...k).catch(() => {});
    return [{ ok: 1 }, null];
  },
};

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), m = /^\/relais\/([a-z]+)(?:\/(\d+))?$/.exec(url.pathname);
    if (!url.pathname.startsWith('/relais/')) return env.ASSETS ? env.ASSETS.fetch(req) : new Response('', { status: 404 });
    let c = null, avant = null;
    try {
      // seulement depuis IRBAH : jamais depuis un autre site
      const o = req.headers.get('origin'), s = req.headers.get('sec-fetch-site');
      if (o && o != url.origin || s && s != 'same-origin') throw new Souci('ailleurs', 403);
      if (!m) throw new Souci('inconnu', 404);
      if (m[1] == 'etat' && req.method == 'GET') return json({ caisses: Object.fromEntries(Object.entries(CAISSES).filter(([f]) => cles(env, f)).map(([f, C]) => [f, { nom: C.nom, aller: C.aller(cles(env, f)[0]), pkce: !!C.pkce }])) });
      const u = await personne(req, env);
      if (m[1] == 'produit' && req.method == 'GET') return await produit(m[2] || '', ctx, new URL(req.url).searchParams.get('l') == 'en');
      if (req.method != 'POST' || !Object.hasOwn(ROUTES, m[1]) || !/^application\/json\b/.test(req.headers.get('content-type') || '')) throw new Souci('inconnu', 404);
      const t = await req.text();
      if (t.length > 2e4) throw new Souci('refus', 413);
      let b; try { b = JSON.parse(t || '{}'); } catch { throw new Souci('refus', 400); }
      if (m[1] != 'entrer') {
        c = avant = lisCookie(req);
        // la clé d'un autre compte resté sur cet appareil ne sert jamais
        if (!c || c.u !== u || !Object.hasOwn(CAISSES, c.f) || !Array.isArray(c.m)) { c = null; throw new Souci('relier', 409); }
      }
      const [r, n] = await ROUTES[m[1]](req, env, u, b || {}, c);
      c = n;
      const neuf = c?.neuf; if (c) delete c.neuf;
      return json(r, 200, neuf || !c ? { 'set-cookie': cookie(c) } : {});
    } catch (x) {
      const h = {};
      if (x.k == 'relier') h['set-cookie'] = cookie(null);
      else if (c?.neuf) { delete c.neuf; h['set-cookie'] = cookie(c); } // clé renouvelée, puis panne : on garde la nouvelle, l'ancienne ne marche plus
      if (!x.k) console.error(x);
      return json({ k: x.k || 'panne' }, x.s || 500, h);
    }
  },
};
export { CAISSES, produit };
