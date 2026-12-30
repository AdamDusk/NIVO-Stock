/* Relier la caisse ou le TPE du commerçant : SumUp, Square ou Zettle, en lecture seule.
   Il dit oui sur le site de sa caisse, puis IRBAH lit ses encaissements par le relais (serveur/relais.mjs). La clé de la caisse n'arrive
   jamais ici : elle est dans un cookie que ce fichier ne peut pas lire. Cet appareil garde seulement le nom de la caisse et les totaux déjà lus.
   Rien n'est noté tout seul : le total est proposé dans « Recette du jour », et les produits passent par « Ventes de ta caisse ».
   Seulement pour le patron, avec un compte IRBAH. Une caisse pas encore ouverte côté relais n'est pas proposée. */
const Liaison = (() => {
const K = 'nivo-caisse', KR = 'nivo-caisse-retour', NOMS = { sumup: 'SumUp', square: 'Square', zettle: 'Zettle' };
const lit = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const ecrit = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let e = null, ouvertes = null;

/* Retour du site de la caisse. L'adresse est nettoyée tout de suite : le code ne sert qu'une fois, et la porte du compte ne doit pas le prendre pour le sien */
let arrive = null;
{
  const q = new URLSearchParams(location.search), s = q.get('state') || '';
  if (s.startsWith('nivo-')) {
    const m = lit(KR);
    if (m?.l == 'en' && !/\/en$/.test(location.pathname)) location.replace('./en' + location.search); // parti de la version anglaise
    else {
    ecrit(KR, null); history.replaceState(null, '', location.origin + location.pathname);
    arrive = m && m.s == s && Date.now() - m.t < 9e5 ? { f: m.f, v: m.v, code: q.get('code'), marchand: q.get('merchant_code'), x: q.get('error') || (q.get('code') ? '' : 'vide') } : { x: 'perdu' };
    }
  }
}

/* --- Le lien : { u: à quel compte, f, nom, fin: heure de fin de journée, jours: { jour: totaux } } --- */
const lien = () => { const l = lit(K), m = Compte.moi(); return l && m && l.u == m && !e?.emp() ? l : null; };
const nom = () => { const l = lien(); return l && !l.perdu ? l.nom : ''; };
const change = f => { const l = lien(); if (l) { f(l); ecrit(K, l); } };

class Souci extends Error { constructor(k) { super(k); this.k = k; } }
const appel = async (r, b) => {
  let x, o = null;
  try {
    const j = await Compte.jeton();
    x = await fetch('/relais/' + r, { method: 'POST', headers: { authorization: 'Bearer ' + j, 'content-type': 'application/json' }, body: JSON.stringify(b), signal: AbortSignal.timeout?.(45000) });
  } catch (y) { throw new Souci(y.k || 'reseau'); }
  try { o = await x.json(); } catch {}
  if (x.ok && o) return o;
  if (o?.k == 'relier') change(l => { l.perdu = 1; });
  throw new Souci(o?.k || 'panne');
};
const DIT = {
  reseau: 'Pas de connexion internet. Réessaie dans un moment.', panne: 'Ta caisse ne répond pas. Réessaie plus tard.', trop: 'Trop de demandes. Attends quelques minutes.',
  dehors: 'Reconnecte-toi d’abord à ton compte IRBAH.', relier: 'Ta caisse n’est plus reliée. Relie-la de nouveau.', interdit: 'Ta caisse refuse l’accès à tes ventes. Relie-la avec le compte du patron.',
  compte: 'Je ne trouve pas de commerce sur ce compte.', devise: 'Ces ventes ne sont pas en euros : je préfère ne rien noter.', absente: 'Cette caisse n’est pas encore ouverte sur IRBAH.',
  access_denied: 'Tu n’as pas donné l’accès. Rien n’est relié.', perdu: 'La connexion s’est perdue en route. Recommence d’ici.',
};
const dit = k => DIT[k] || 'Ça n’a pas marché. Réessaie.';

/* --- Les jours. Un fast-food ferme après minuit : sa journée finit à l'heure qu'il a choisie --- */
const p2 = n => String(n).padStart(2, '0'), local = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const auj = () => local(new Date(Date.now() - (lien()?.fin || 0) * 36e5));
const recule = (d, n) => { const [a, m, j] = d.split('-').map(Number); return local(new Date(a, m - 1, j - n, 12)); };
const bornes = (d, fin) => { const [a, m, j] = d.split('-').map(Number); return { de: new Date(a, m - 1, j, fin).toISOString(), fin: new Date(a, m - 1, j + 1, fin).toISOString() }; };

const cents = x => Math.round(x) / 100, cours = {}, cle = d => d + '|' + (lien()?.fin || 0);
/* les totaux d'un jour. Un jour fini n'est relu que si on le demande ; aujourd'hui, au plus toutes les 10 minutes */
const deja = d => { const c = lien()?.jours[d]; return c && (c.clos || Date.now() - c.t < 6e5) ? c : null; };
const jour = async (d, brut) => {
  const l = lien();
  if (!l || l.perdu) throw new Souci('relier');
  const b = bornes(d, l.fin), t = Date.now(), r = await appel('ventes', b);
  const c = { t, clos: t > Date.parse(b.fin) + 36e5 ? 1 : 0, total: cents(r.total), carte: cents(r.carte), especes: cents(r.especes), autre: cents(r.autre), rendu: cents(r.rendu), tickets: r.tickets, ...(r.tronque ? { tronque: 1 } : {}) };
  change(m => {
    if (m.f != l.f || m.fin != l.fin) return;
    m.jours[d] = c;
    for (const k of Object.keys(m.jours).sort().slice(0, -40)) delete m.jours[k];
  });
  return brut ? r : c;
};
const lire = (d, force) => { const c = !force && deja(d); return c ? Promise.resolve(c) : cours[cle(d)] ??= jour(d).finally(() => { delete cours[cle(d)]; }); };

/* les produits vendus un jour. SumUp les donne paiement par paiement : on les demande par paquets de 40 */
const produits = async d => {
  const r = await jour(d, 1);
  if (r.lignes) return r.lignes;
  const G = new Map();
  for (let i = 0; i < r.ids.length; i += 40) for (const x of (await appel('produits', { ids: r.ids.slice(i, i + 40) })).lignes) { const g = G.get(x.n); if (g) g.q += x.q; else G.set(x.n, x); }
  return [...G.values()];
};

/* à l'ouverture et au retour dans l'appli : la journée en cours, pour l'afficher à l'accueil */
const passe = async () => {
  if (!nom() || document.hidden || navigator.onLine === false || deja(auj())) return;
  try { await lire(auj()); } catch { if (!lien()?.perdu) return; }
  e.montre0();
};

/* --- Relier --- */
const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''), hasard = n => b64(crypto.getRandomValues(new Uint8Array(n)));
const demande = async () => {
  if (ouvertes) return;
  try { const r = await fetch('/relais/etat', { signal: AbortSignal.timeout?.(15000) }); ouvertes = r.ok ? (await r.json()).caisses || {} : {}; } catch { ouvertes = null; return 'reseau'; }
};
const partir = async f => {
  const C = ouvertes[f], v = hasard(48), s = 'nivo-' + hasard(18), u = new URL(C.aller);
  u.searchParams.set('redirect_uri', location.origin + '/'); u.searchParams.set('state', s);
  if (C.pkce) { u.searchParams.set('code_challenge', b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))))); u.searchParams.set('code_challenge_method', 'S256'); }
  ecrit(KR, { f, s, v, t: Date.now() });
  location.assign(u);
};
const suite = async () => {
  if (!arrive) return passe();
  const a = arrive; arrive = null;
  if (e.emp()) return;
  if (a.x) return ouvrir(dit(a.x));
  const x = { v: 'attend', nom: NOMS[a.f] };
  e.montre({ li: 1, x });
  try {
    const r = await appel('entrer', { f: a.f, code: a.code, v: a.v, marchand: a.marchand });
    ecrit(K, { u: Compte.moi(), f: r.f, nom: r.nom, fin: lit(K)?.fin || 0, jours: {} });
    e.toast(r.nom + ' est reliée');
    if (e.cur()?.x === x) ouvrir(); else passe();
  } catch (y) { if (e.cur()?.x === x) ouvrir(dit(y.k == 'refus' ? 'perdu' : y.k)); else e.toast(dit(y.k)); }
};
/* on enlève le lien ici, puis chez la caisse. j : la clé du compte IRBAH, quand il est en train de sortir */
const quitte = async j => {
  if (!lit(K)) return;
  ecrit(K, null);
  try { j ??= await Compte.jeton(); await fetch('/relais/sortir', { method: 'POST', headers: { authorization: 'Bearer ' + j, 'content-type': 'application/json' }, body: '{}', signal: AbortSignal.timeout?.(15000) }); } catch {}
};

/* --- Le panneau --- */
const jourDit = d => d == auj() ? 'Aujourd’hui' : d == recule(auj(), 1) ? 'Hier' : new Date(d + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' }).replace(/^./, c => c.toUpperCase());
const detail = c => [e.pl(c.tickets, 'paiement'), c.especes || c.autre ? 'carte ' + e.eur(c.carte) : '', c.especes ? 'espèces ' + e.eur(c.especes) : '', c.autre ? 'autre ' + e.eur(c.autre) : '', c.rendu ? 'déjà remboursé ' + e.eur(c.rendu) : ''].filter(Boolean).join(' · ');
const h2 = (t, p) => `<h2 id="st" tabindex="-1">${t}</h2>${p ? `<p class="s">${p}</p>` : ''}`;
const rang = d => {
  const c = lien().jours[d], n = e.S().rec[d];
  const rien = c && !c.tickets && !c.total, manque = c && n != null && Math.round((c.total - n) * 100) > 0;
  const suivi = !c ? '' : n != null ? `<span class="s ${manque ? 'o' : 'g'}">${manque ? 'Notée : ' + e.eur(n) : 'Notée'}</span>` : rien ? '' : '<span class="s o">Pas encore notée</span>';
  return `<li><button data-lj="${d}"><span><strong>${jourDit(d)}</strong><span class="s">${c ? rien ? 'Aucun paiement' : detail(c) : cours[cle(d)] ? 'Je regarde…' : 'Pas encore lu'}</span>${suivi}</span><em>${c && !rien ? e.eur(c.total) : ''}</em>${e.ic(e.I.go)}</button></li>`;
};
const P = {
  charge: () => h2('Ta caisse, ton TPE') + '<p class="s">Un instant…</p>',
  attend: x => h2('Je relie ' + x.nom) + '<p class="s">Un instant…</p>',
  part: x => h2('J’ouvre ' + x.nom) + '<p class="s">Connecte-toi chez eux et accepte. Tu reviens ici tout seul.</p><button class="large" data-lz="choix">Revenir</button>',
  compte: () => h2('Ta caisse, ton TPE', 'Il faut d’abord un compte IRBAH : la clé de ta caisse est gardée à ton nom.') + '<div class="act"><button class="p one" data-lz="compte">Me connecter</button></div>',
  choix: x => {
    const L = Object.entries(ouvertes || {}), F = Object.values(NOMS).filter((n, i) => !(Object.keys(NOMS)[i] in (ouvertes || {})));
    return h2('Relier ta caisse ou ton TPE', L.length ? 'IRBAH lit tes encaissements. Il ne peut rien encaisser, ni rembourser.' : '') + (x.e ? `<p class="e" role="alert">${e.esc(x.e)}</p>` : '')
      + (L.length ? `<div class="portes">${L.map(([f, C]) => `<button data-lf="${f}">Relier ${e.esc(C.nom)}</button>`).join('')}</div>` : '')
      + (F.length ? `<p class="s">${L.length ? 'Pas encore ouvert' : 'La liaison directe n’est pas encore ouverte'} sur IRBAH : ${F.join(', ')}.</p>` : '')
      + `<h3>Une autre caisse</h3><p class="s">Presque toutes savent donner un fichier de leurs ventes. IRBAH le lit.</p><button class="large" data-lz="fichier">Ouvrir le fichier de ma caisse</button>
 <h3>Le TPE de ta banque</h3><p class="s">Il ne se relie à aucune appli. Le soir, prends le total du ticket de fin de journée, et ajoute les espèces.</p><button class="large" data-lz="recette">Noter la recette</button>`;
  },
  relie: x => {
    const l = lien(), D = Array.from({ length: x.n }, (_, i) => recule(auj(), i)), c = l.jours[D[0]];
    return h2(e.esc(l.nom) + ' est reliée', c ? 'Lu à ' + new Date(c.t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + '. IRBAH ne peut rien encaisser, ni rembourser.' : 'IRBAH lit tes encaissements. Il ne peut rien encaisser, ni rembourser.')
      + (x.e ? `<p class="e" role="alert">${e.esc(x.e)}</p>` : '')
      + `<ul class="menu lij">${D.map(rang).join('')}</ul>${x.n < 14 ? '<button class="t large" data-lz="plus">Voir une semaine de plus</button>' : ''}
 <button class="p large" data-lz="produits">Reprendre les produits vendus</button>
 <div class="form"><label for="lh">Ta journée finit à</label><select id="lh" data-lh>${[0, 1, 2, 3, 4, 5, 6].map(h => `<option value="${h}" ${h == l.fin ? 'selected' : ''}>${h ? h + ' h du matin' : 'Minuit'}</option>`).join('')}</select><p class="s">Tu fermes après minuit ? Ces ventes comptent alors pour la veille.</p></div>
 <p class="s">À relier une fois sur chacun de tes appareils.</p><div class="bas"><button class="t" data-lz="relire">Relire maintenant</button><button class="t x" data-lz="${x.sur ? 'ouiquitte' : 'quitte'}">${x.sur ? 'Oui, ne plus relier' : 'Ne plus relier'}</button></div>`;
  },
};
const panneau = () => { const x = e.cur().x; return P[x.v == 'relie' && !nom() ? 'choix' : x.v](x); };
const ici = x => e.cur()?.x === x;

/* les jours affichés, un par un : aujourd'hui d'abord */
const remplit = async (x, force) => {
  for (let i = 0; i < x.n && ici(x) && nom(); i++) {
    const d = recule(auj(), i);
    if (!force && deja(d)) continue;
    const p = lire(d, force && i < 2);
    if (ici(x)) e.fill();
    try { await p; x.e = ''; } catch (y) { x.e = dit(y.k); if (ici(x)) { x.v = nom() ? 'relie' : 'choix'; if (!ouvertes) await demande(); e.fill(); } return; }
    if (ici(x)) e.fill();
  }
  e.montre0();
};
const ouvrir = async erreur => {
  if (!Compte.moi()) return e.montre({ li: 1, x: { v: 'compte' } });
  if (nom()) { const x = { v: 'relie', n: 7, e: erreur || '' }; e.montre({ li: 1, x }); return remplit(x); }
  const l = lien(), x = { v: ouvertes ? 'choix' : 'charge', e: erreur || (l?.perdu ? dit('relier') : '') };
  e.montre({ li: 1, x });
  if (ouvertes) return;
  const m = await demande();
  if (!ici(x)) return;
  x.v = 'choix'; if (m) x.e ||= dit(m); e.fill();
};
const clic = b => {
  const d = b.dataset, z = d.lz, x = e.cur().x;
  if (d.lj) return e.recette(d.lj);
  if (d.lf) { x.v = 'part'; x.nom = NOMS[d.lf]; e.fill(); return partir(d.lf).catch(y => { console.error(y); x.v = 'choix'; x.e = dit(); e.fill(); }); }
  if (z == 'choix') { globalThis.stop?.(); ecrit(KR, null); x.v = 'choix'; x.e = ''; e.fill(); }
  if (z == 'compte') { e.close(); e.compte(); }
  if (z == 'fichier' || z == 'produits') { e.close(); e.ventes(); }
  if (z == 'recette') e.recette();
  if (z == 'plus') { x.n = 14; e.fill(); return remplit(x); }
  if (z == 'relire') { x.e = ''; return remplit(x, 1); }
  if (z == 'quitte') { x.sur = 1; e.fill(); e.sh.querySelector('[data-lz=ouiquitte]').focus({ preventScroll: true }); }
  if (z == 'ouiquitte') { const n = nom(); quitte(); e.close(); e.montre0(); e.toast(n + ' n’est plus reliée. Tes recettes restent.'); }
};
const choisit = t => {
  if (!('lh' in t.dataset)) return;
  const x = e.cur().x;
  change(l => { l.fin = +t.value; l.jours = {}; });
  e.fill(); remplit(x);
};
/* il revient en arrière depuis le site de la caisse : la page est réaffichée telle quelle */
addEventListener('pageshow', v => { if (v.persisted && e?.cur()?.x?.v == 'part') { e.cur().x.v = 'choix'; e.fill(); } });
addEventListener('storage', v => { if (v.key == K && e) e.montre0(); });

const lie = x => { e = x; document.addEventListener('visibilitychange', () => { if (!document.hidden) passe(); }); };
return { lie, suite, ouvrir, panneau, clic, choisit, quitte, nom, perdu: () => !!lien()?.perdu, ditNom: () => lien()?.nom || '', auj, recule, lire, deja: d => lien()?.jours[d] || null, detail, dit, produits };
})();
