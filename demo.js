/* La démonstration (/demo) : la vraie appli, sans compte, avec un commerce d'exemple. Rien n'est envoyé.
   Tout reste dans l'onglet et s'efface quand on le ferme : la mémoire de la vraie appli, sur le même appareil, n'est jamais ni lue ni touchée.
   demo.html est fabriqué par outils/version.js à partir de index.html : même appli, ce fichier à la place de serveur.js. */
const Exemple = (() => {
  const plus = (d, k) => { const [a, m, j] = d.split('-').map(Number); return new Date(Date.UTC(a, m - 1, j) + k * 864e5).toISOString().slice(0, 10); }, net = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u00a0/g, ' ').trim(); // comme Argent.net
  // un petit commerce plausible, sans aucune marque : nom, type, jours restants, nombre, prix d'achat, prix de vente
  const LOTS = [['Yaourt nature x4', 'DLC', 0, 6, 1.35, 2.1], ['Jambon blanc 4 tranches', 'DLC', 1, 3, 2.1, 3.4], ['Salade en sachet', 'DLC', 1, 5, 1.1, 1.9], ['Crème fraîche 20 cl', 'DLC', 2, 4, .98, 1.6], ['Lait frais 1 L', 'DLC', 5, 18, .95, 1.35], ['Emmental râpé 200 g', 'DLC', 9, 12, 1.6, 2.7], ['Beurre doux 250 g', 'DLC', 16, 14, 1.9, 2.95],
    ['Pain de mie', 'DDM', 4, 8, 1.2, 1.99], ['Œufs x6', 'DDM', 11, 15, 1.45, 2.45], ['Compote de pomme x4', 'DDM', 60, 10, 1.3, 2.2], ['Chips nature 150 g', 'DDM', 75, 22, .99, 1.89], ['Eau de source 1,5 L', 'DDM', 210, 36, .28, 0.65], ['Jus d’orange 1 L', 'DDM', 95, 16, 1.25, 2.3], ['Pâtes 500 g', 'DDM', 320, 30, .7, 1.3], ['Riz long 1 kg', 'DDM', 400, 17, 1.4, 2.6], ['Café moulu 250 g', 'DDM', 260, 11, 2.6, 4.5]];
  // en tout début de mois, rien n'est encore noté : la journée d'hier soir et la livraison du matin y sont déjà, pour que le Bilan ait quelque chose à montrer
  const debut = (D, s, r, m, f) => { if (+D.slice(8) < 4) { s.rec[D] = r; if (s.tk) s.tk[D] = Math.round(r / 12.4); s.ach.push({ id: 99, d: D, m, f, paye: D, num: '' }); } return s; };
  // l'état de l'appli pour ce commerce, à la date D
  const epicerie = D => {
    const J = k => plus(D, k), rec = {}, jour = [310, 0, 420, 455, 470, 640, 710]; // par jour de semaine, dimanche = 0
    for (let i = 1; i <= 75; i++) { const d = J(-i), w = new Date(d + 'T12:00').getDay(); rec[d] = w == 0 ? 0 : Math.round(jour[w == 6 ? 6 : w] * (.93 + ((i * 7) % 11) / 70) * (i < 12 ? 1.3 : 1)) || 310; }
    const hist = [], vend = ['Lait frais 1 L', 'Pain de mie', 'Yaourt nature x4', 'Œufs x6', 'Chips nature 150 g', 'Jus d’orange 1 L'], prix = Object.fromEntries(LOTS.map(l => [l[0], l[4]]));
    for (let i = 28; i >= 1; i--) vend.forEach((n, k) => { if ((i + k) % 3) hist.push({ d: J(-i), k: 'ok', n, q: 1 + (i * (k + 2)) % 5, v: +(prix[n] * (1 + (i * (k + 2)) % 5)).toFixed(2), l: 1, ...((i + k) % 4 == 1 ? { r: 1 } : {}) }); });
    hist.push({ d: J(-8), k: 'jet', n: 'Salade en sachet', q: 2, v: 2.2, l: 1 });
    const mois = [D.slice(0, 7), plus(D.slice(0, 7) + '-01', -1).slice(0, 7)];
    return debut(D, { v: 2, day: D, nid: 900, step: 4, done: 1, note: D, sauve: D, a: { nom: 'Alex', shop: 'Le marché d’Alex', type: 'epi', need: 'tout' }, hist, rec,
      pv: Object.fromEntries(LOTS.map(l => [net(l[0]), l[5]])),
      // les charges du mois passé, et celles de ce mois-ci qui sont déjà tombées
      dep: mois.flatMap((m, k) => [['05', 780, 'loyer'], ['07', 142, 'energie'], ['10', 58, 'assur']].map(([j, x, c], i) => ({ id: 300 + k * 10 + i, d: m + '-' + j, m: x, c, n: '' }))).filter(x => x.d <= D), rep: [], buy: [], codes: { '3000000000014': 'Lait frais 1 L' },
      fou: [{ id: 10, n: 'Grossiste du matin', tel: '', j: 'mardi' }, { id: 11, n: 'Crèmerie centrale', tel: '', j: 'jeudi' }],
      ach: [[2, 1412.3, 10, 'F-1042'], [5, 986.4, 11, '887'], [9, 1965, 10, 'F-1031'], [16, 1240.5, 11, '871'], [20, 2140, 10, 'F-1019'], [25, 1685, 10, 'F-1008'], [33, 2210, 10, 'F-994'], [38, 1120.4, 11, '846'], [44, 2075, 10, 'F-981'], [51, 1305.9, 11, '829'], [58, 2160, 10, 'F-966']].map(([k, m, f, num], i) => ({ id: 100 + i, d: J(-k), m, f, paye: J(-k), num })),
      lots: LOTS.map(([n, t, e, q, p], i) => ({ id: i + 1, n, t, e: J(e), q, p })) }, 455, 198.4, 10);
  };

  /* le même, pour quelqu'un qui cuisine : un petit fast-food, avec ses plats */
  const SNACK = [['Tomates coupées (bac)', 'DLC', 0, 2, 3.4], ['Salade émincée (bac)', 'DLC', 1, 2, 2.6], ['Steak haché 100 g', 'DLC', 2, 42, .95], ['Filets de poulet 1 kg', 'DLC', 3, 6, 8.4], ['Cheddar (paquet de 50)', 'DLC', 12, 3, 7.5],
    ['Pains burger (sachet de 6)', 'DDM', 6, 11, 1.9], ['Galettes wrap (paquet de 12)', 'DDM', 18, 5, 2.9], ['Sauce burger (bouteille)', 'DDM', 40, 4, 4.8], ['Frites surgelées 2,5 kg', 'DDM', 180, 9, 5.2], ['Soda cola 33 cl', 'DDM', 150, 96, .52], ['Eau de source 50 cl', 'DDM', 210, 60, .18]];
  const fastfood = D => {
    const J = k => plus(D, k), rec = {}, tk = {}, jour = [690, 0, 520, 540, 610, 860, 930], P = Object.fromEntries(SNACK.map(l => [l[0], l[4]])), hist = []; // fermé le lundi
    for (let i = 1; i <= 75; i++) { const d = J(-i), w = new Date(d + 'T12:00').getDay(); rec[d] = Math.round(jour[w] * (.93 + ((i * 7) % 11) / 70) * (i < 12 ? 1.12 : 1)); if (rec[d]) tk[d] = Math.round(rec[d] / (12 + (i % 5) / 4)); }
    for (let i = 28; i >= 1; i--) if (rec[J(-i)]) [['Steak haché 100 g', 24], ['Pains burger (sachet de 6)', 4], ['Frites surgelées 2,5 kg', 3], ['Soda cola 33 cl', 22], ['Salade émincée (bac)', 1], ['Tomates coupées (bac)', 1]].forEach(([n, q], k) => { const x = q + (i * (k + 3)) % (q > 9 ? 9 : 2); hist.push({ d: J(-i), k: 'ok', n, q: x, v: +(P[n] * x).toFixed(2), l: 1 }); });
    hist.push({ d: J(-16), k: 'add', n: 'Steak haché 100 g', q: 200, v: 176, f: 20, l: 1 }, { d: J(-2), k: 'add', n: 'Steak haché 100 g', q: 200, v: 190, f: 20, l: 1 }, { d: J(-6), k: 'jet', n: 'Salade émincée (bac)', q: 1, v: 2.6, r: 'date', l: 1 }, { d: J(-3), k: 'jet', n: 'Wrap poulet', q: 2, v: 3, r: 'invendu', l: 1 }); hist.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
    const mois = [D.slice(0, 7), plus(D.slice(0, 7) + '-01', -1).slice(0, 7)], l = (n, m, q) => ({ m, n: SNACK[n][0], q });
    return debut(D, { v: 2, day: D, nid: 900, step: 4, done: 1, note: D, sauve: D, a: { nom: 'Alex', shop: 'Le snack d’Alex', type: 'ff', need: 'tout' }, hist, rec, tk, pv: {}, rep: [], buy: [], codes: {},
      dep: mois.flatMap((m, k) => [['05', 1350, 'loyer'], ['07', 310, 'energie'], ['10', 95, 'assur'], ['25', 4900, 'salaire']].map(([j, x, c], i) => ({ id: 300 + k * 10 + i, d: m + '-' + j, m: x, c, n: '' }))).filter(x => x.d <= D),
      fou: [{ id: 20, n: 'Boucherie du port', tel: '', j: 'mardi et vendredi' }, { id: 21, n: 'Grossiste du matin', tel: '', j: 'jeudi' }],
      ach: [[2, 612.4, 20, 'B-218', 'viande'], [4, 486.9, 21, 'F-771', 'epicerie'], [7, 318.2, 21, 'F-764', 'boisson'], [9, 574, 20, 'B-211', 'viande'], [11, 205.6, 21, 'F-759', 'emballage'], [16, 598.3, 20, 'B-204', 'viande'], [18, 522.7, 21, 'F-748', 'epicerie'], [23, 561.1, 20, 'B-197', 'viande'], [26, 497.5, 21, 'F-739', 'epicerie'], [33, 1180, 20, 'B-188', 'viande'], [40, 990, 21, 'F-722', 'epicerie'], [47, 1235, 20, 'B-176', 'viande'], [54, 870, 21, 'F-705', 'boisson']].map(([k, m, f, num, cat], i) => ({ id: 100 + i, d: J(-k), m, f, paye: J(-k), num, cat })),
      fic: [{ id: 801, k: 'p', n: 'Cheeseburger', v: 6.9, parts: 1, L: [l(2, 'u', 1), l(5, 'p', 1), l(4, 'p', 2), l(1, 'f', 20), l(0, 'f', 18), l(7, 'f', 45)] }, { id: 802, k: 'p', n: 'Double cheese', v: 7.9, parts: 1, L: [l(2, 'u', 2), l(5, 'p', 1), l(4, 'p', 4), l(1, 'f', 20), l(7, 'f', 40)] }, { id: 803, k: 'p', n: 'Wrap poulet', v: 6.5, parts: 1, L: [l(6, 'p', 1), l(3, 'g', 120), l(1, 'f', 20), l(7, 'f', 45)] }, { id: 804, k: 'p', n: 'Frites', v: 3, parts: 1, L: [l(8, 'g', 200)] }],
      lots: SNACK.map(([n, t, e, q, p], i) => ({ id: i + 1, n, t, e: J(e), q, p })) }, 620, 214.8, 20);
  };

  /* Les huit autres métiers : leurs produits sont les exemples de metiers.js, avec leurs fiches à eux (fiches.js).
     r : recette d'un jour moyen. L : [numéro du produit dans ses exemples, façon de compter, nombre]. D : une découpe [morceau, kilos, prix au kilo]. iv : ses invendus d'une semaine. pv : revend, donc un prix de vente */
  const PLUS = {
    resto: { s: 'La table d’Alex', r: 840, P: [['Poulet à la crème', 15.5, 1, [[0, 'u', 1], [1, 'ml', 120], [7, 'g', 80]]], ['Saumon, riz et crème', 18.5, 1, [[3, 'u', 1], [1, 'ml', 60], [7, 'g', 80]]], ['Steak à la moutarde', 14.5, 1, [[4, 'u', 1], [6, 'g', 25], [7, 'g', 80]]], ['Steak tomate mozzarella', 16, 1, [[4, 'u', 1], [5, 'u', 1], [2, 'f', 12]]]] },
    boul: { s: 'Boulangerie Alex', r: 760, P: [['Baguette tradition', 1.3, 100, [[7, 'g', 25000]]], ['Croissant', 1.35, 40, [[7, 'g', 1500], [4, 'g', 750], [2, 'ml', 500]]], ['Pain au chocolat', 1.5, 40, [[7, 'g', 1500], [4, 'g', 750], [6, 'g', 600]]], ['Quiche au jambon', 4.2, 12, [[3, 'p', 8], [0, 'ml', 800], [1, 'u', 1], [5, 'g', 300]]]], iv: [[0, [6, 4, 7, 5, 6]], [1, [3, 2, 4, 3, 2]], [3, [1, 0, 2, 0, 1]]] },
    cafe: { s: 'Café Alex', r: 410, P: [['Cappuccino', 3.9, 1, [[0, 'ml', 150], [6, 'g', 8]]], ['Latte avoine', 4.6, 1, [[3, 'ml', 200], [6, 'g', 8]]], ['Latte caramel', 4.8, 1, [[0, 'ml', 200], [5, 'f', 40], [6, 'g', 8]]], ['Part de cheesecake', 5.2, 1, [[1, 'u', 1]]]] },
    bouch: { s: 'Boucherie Alex', r: 1120, pv: 1.45, D: [['Épaule d’agneau', 5, 55, [['Rôti', 1.8, 24.9], ['Sauté', 2.2, 17.5]]], ['Cuisse de bœuf', 22, 242, [['Rumsteck', 6.5, 29.9], ['Bourguignon', 7, 17.9], ['Viande à hacher', 4.5, 13.9]]], ['Longe de porc', 9, 47, [['Côtes', 4.2, 12.9], ['Rôti', 3.9, 13.5]]]] },
    prim: { s: 'Primeur Alex', r: 520, pv: 1.6 },
    from: { s: 'Fromagerie Alex', r: 640, pv: 1.55, D: [['Meule de comté', 38, 475, [['À la coupe', 35.5, 22.9]]], ['Roue de brie', 3, 34, [['À la coupe', 2.8, 21.9]]]] },
    trai: { s: 'Alex Traiteur', r: 690, P: [['Salade de riz', 4.5, 20, [[7, 'g', 1500], [5, 'u', 1]]], ['Quiche lorraine', 4.9, 6, [[4, 'ml', 400], [5, 'u', 1]]], ['Verrine de saumon', 3.9, 15, [[2, 'u', 2], [4, 'ml', 500]]], ['Veau sauce moutarde', 12.5, 8, [[3, 'u', 1], [6, 'g', 120], [4, 'ml', 400]]]] },
    aut: { s: 'La boutique d’Alex', r: 380, pv: 1.5 },
  };
  const metier = (D, t) => {
    const J = k => plus(D, k), M = typeof Metiers != 'undefined' ? Metiers : require('./metiers.js'), { ex } = M.de(t), x = PLUS[t], rec = {}, hist = [], jour = [.7, 0, .9, .95, 1, 1.25, 1.35]; // fermé le lundi
    for (let i = 1; i <= 75; i++) { const d = J(-i), w = new Date(d + 'T12:00').getDay(); rec[d] = Math.round(x.r * jour[w] * (.93 + ((i * 7) % 11) / 70) * (i < 12 ? 1.1 : 1)); }
    const vend = ex.filter(l => l[2] >= 0);
    for (let i = 28; i >= 1; i--) if (rec[J(-i)]) { vend.forEach(([n, , , , p], k) => { if ((i + k) % 3) { const q = 1 + (i * (k + 2)) % 3; hist.push({ d: J(-i), k: 'ok', n, q, v: +(p * q).toFixed(2), l: 1 }); } }); }
    hist.push({ d: J(-6), k: 'jet', n: ex[1][0], q: 1, v: ex[1][4], r: 'date', l: 1 }); let j = 0; const ouverts = [...Array(7).keys()].map(k => J(-k - 1)).filter(d => rec[d]).slice(0, 5);
    for (const [k, Q] of x.iv || []) Q.forEach((q, i) => { if (q) hist.push({ d: ouverts[i], k: 'jet', n: x.P[k][0], q, v: null, r: 'invendu', l: 1 }); }); hist.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
    const mois = [D.slice(0, 7), plus(D.slice(0, 7) + '-01', -1).slice(0, 7)], mar = k => +(x.r * k).toFixed(2);
    return debut(D, { v: 2, day: D, nid: 900, step: 4, done: 1, note: D, sauve: D, a: { nom: 'Alex', shop: x.s, type: t, need: 'tout' }, hist, rec, rep: [], buy: [], codes: {}, pv: x.pv ? Object.fromEntries(ex.map(l => [net(l[0]), Math.ceil(l[4] * x.pv * 10) / 10])) : {},
      dep: mois.flatMap((m, k) => [['05', 920, 'loyer'], ['07', 240, 'energie'], ['10', 78, 'assur']].map(([jj, v, c], i) => ({ id: 300 + k * 10 + i, d: m + '-' + jj, m: v, c, n: '' }))).filter(y => y.d <= D),
      fou: [{ id: 20, n: 'Grossiste du matin', tel: '', j: 'mardi et vendredi' }], ach: [2, 6, 9, 13, 16, 20, 23, 27, 34, 41, 48, 55].map((k, i) => ({ id: 100 + i, d: J(-k), m: mar(1.05 + (i % 4) * .12), f: 20, paye: J(-k), num: 'F-' + (790 - i * 9) })),
      fic: [...(x.P || []).map(([n, v, parts, L]) => ({ id: 801 + j++, k: 'p', n, v, parts, L: L.map(([i, m, q]) => ({ m, n: ex[i][0], q })) })), ...(x.D || []).map(([n, b, a, L]) => ({ id: 801 + j++, k: 'd', n, b, a, L: L.map(([n, q, v]) => ({ n, q, v })) }))],
      lots: ex.map(([n, m, e, q, p], i) => ({ id: i + 1, n, t: m, e: J(e), q, p })) }, mar(.72), mar(.3), 20);
  };
  const SORTES = { epi: epicerie, ff: fastfood, ...Object.fromEntries(Object.keys(PLUS).map(t => [t, D => metier(D, t)])) };
  return { LOTS, SNACK, PLUS, SORTES, etat: (D, t) => (SORTES[t] || epicerie)(D) };
})();
if (typeof module != 'undefined') module.exports = Exemple;

// aucune base en ligne : ni compte, ni envoi
const SERVEUR = { url: '', cle: '' };
if (typeof window != 'undefined') (() => {
  // une mémoire à part, celle de l'onglet
  const boite = {}, P = 'demo:', lit = k => { try { return sessionStorage.getItem(P + k); } catch { return boite[k] ?? null; } }, ecrit = (k, v) => { boite[k] = v; try { sessionStorage.setItem(P + k, v); } catch {} }, ote = k => { delete boite[k]; try { sessionStorage.removeItem(P + k); } catch {} };
  const memoire = Object.freeze({ getItem: k => lit(k), setItem: (k, v) => ecrit(k, String(v)), removeItem: ote }), vraie = window.indexedDB, met = (o, n, v) => { try { Object.defineProperty(o, n, { value: v, configurable: true }); } catch {} return o[n] === v; };
  const photos = Object.freeze({ open: (n, v) => vraie.open('demo-' + n, v) }), seul = Object.freeze({ controller: null, addEventListener() {}, register: () => new Promise(() => {}) }); // ni installation, ni mise à jour : c'est une page, pas l'appli du commerçant
  // si le navigateur refuse, on n'ouvre rien plutôt que de risquer la vraie mémoire
  if (!met(window, 'localStorage', memoire) || !met(window, 'indexedDB', photos) || ('serviceWorker' in navigator && !met(navigator, 'serviceWorker', seul))) { location.replace('./decouvrir'); throw Error('démonstration impossible ici'); }
  // sans les mots des métiers, pas d'exemple : la page le dit tout de suite
  if (typeof Metiers == 'undefined') { document.getElementById('panne').classList.add('vu'); throw Error('démonstration impossible ici'); }
  const d = new Date(), D = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  // « Recommencer » : ?exemple=epi ou ?exemple=ff efface ce qui a été fait dans l'onglet et repart de cet exemple
  const veut = new URLSearchParams(location.search).get('exemple'), neuf = Object.hasOwn(Exemple.SORTES, veut || '');
  if (neuf) { try { for (const k of Object.keys(sessionStorage)) if (k.startsWith(P)) sessionStorage.removeItem(k); vraie?.deleteDatabase('demo-nivo-photos'); } catch {} history.replaceState(null, '', location.pathname); }
  memoire.setItem('nivo-installe', 'vu'); if (neuf || !memoire.getItem('nivo-apercu-1')) memoire.setItem('nivo-apercu-1', JSON.stringify(Exemple.etat(D, veut)));
  // le petit menu de la ligne du haut se referme quand on touche ailleurs
  const menu = document.getElementById('dm'); document.addEventListener('pointerdown', e => { if (menu.open && !menu.contains(e.target)) menu.open = false; }); document.addEventListener('keydown', e => { if (e.key == 'Escape' && menu.open) { menu.open = false; menu.firstElementChild.focus(); e.stopPropagation(); } }, true);
  // tout est à part : l'appli peut se charger, dans le même ordre que index.html
  const panne = document.getElementById('panne'), suite = document.currentScript.dataset.suite.split(' '); let reste = suite.length;
  for (const f of suite) { const s = document.createElement('script'); s.async = false; s.src = f + '?demo'; s.onload = () => { if (!--reste) panne.remove(); }; s.onerror = () => panne.classList.add('vu'); document.body.append(s); }
})();
