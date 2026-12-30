// IRBAH en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* La démonstration (/demo) : la vraie appli, sans compte, avec un commerce d'exemple. Rien n'est envoyé.
   Tout reste dans l'onglet et s'efface quand on le ferme : la mémoire de la vraie appli, sur le même appareil, n'est jamais ni lue ni touchée.
   demo.html est fabriqué par outils/version.js à partir de index.html : même appli, ce fichier à la place de serveur.js. */
const Exemple = (() => {
  const plus = (d, k) => { const [a, m, j] = d.split('-').map(Number); return new Date(Date.UTC(a, m - 1, j) + k * 864e5).toISOString().slice(0, 10); }, net = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u00a0/g, ' ').trim(); // comme Argent.net
  // un petit commerce plausible, sans aucune marque : nom, type, jours restants, nombre, prix d'achat, prix de vente
  const LOTS = [['Plain yoghurt x4', 'DLC', 0, 6, 1.35, 2.1], ['Sliced ham 4 slices', 'DLC', 1, 3, 2.1, 3.4], ['Bagged salad', 'DLC', 1, 5, 1.1, 1.9], ['Double cream 200 ml', 'DLC', 2, 4, .98, 1.6], ['Fresh milk 1 L', 'DLC', 5, 18, .95, 1.35], ['Grated cheddar 200 g', 'DLC', 9, 12, 1.6, 2.7], ['Butter 250 g', 'DLC', 16, 14, 1.9, 2.95],
    ['Sliced bread', 'DDM', 4, 8, 1.2, 1.99], ['Eggs x6', 'DDM', 11, 15, 1.45, 2.45], ['Apple puree x4', 'DDM', 60, 10, 1.3, 2.2], ['Salted crisps 150 g', 'DDM', 75, 22, .99, 1.89], ['Spring water 1.5 L', 'DDM', 210, 36, .28, 0.65], ['Orange juice 1 L', 'DDM', 95, 16, 1.25, 2.3], ['Pasta 500 g', 'DDM', 320, 30, .7, 1.3], ['Long grain rice 1 kg', 'DDM', 400, 17, 1.4, 2.6], ['Ground coffee 250 g', 'DDM', 260, 11, 2.6, 4.5]];
  // l'état de l'appli pour ce commerce, à la date D
  const etat = D => {
    const J = k => plus(D, k), rec = {}, jour = [310, 0, 420, 455, 470, 640, 710]; // par jour de semaine, dimanche = 0
    for (let i = 1; i <= 75; i++) { const d = J(-i), w = new Date(d + 'T12:00').getDay(); rec[d] = w == 0 ? 0 : Math.round(jour[w == 6 ? 6 : w] * (.93 + ((i * 7) % 11) / 70) * (i < 12 ? 1.3 : 1)) || 310; }
    const hist = [], vend = ['Fresh milk 1 L', 'Sliced bread', 'Plain yoghurt x4', 'Eggs x6', 'Salted crisps 150 g', 'Orange juice 1 L'], prix = Object.fromEntries(LOTS.map(l => [l[0], l[4]]));
    for (let i = 28; i >= 1; i--) vend.forEach((n, k) => { if ((i + k) % 3) hist.push({ d: J(-i), k: 'ok', n, q: 1 + (i * (k + 2)) % 5, v: +(prix[n] * (1 + (i * (k + 2)) % 5)).toFixed(2), l: 1, ...((i + k) % 4 == 1 ? { r: 1 } : {}) }); });
    hist.push({ d: J(-8), k: 'jet', n: 'Bagged salad', q: 2, v: 2.2, l: 1 });
    const mois = [D.slice(0, 7), plus(D.slice(0, 7) + '-01', -1).slice(0, 7)];
    return { v: 2, day: D, nid: 900, step: 4, done: 1, note: D, sauve: D, a: { nom: 'Alex', shop: 'Alex’s Corner Shop', type: 'epi', need: 'tout' }, hist, rec,
      pv: Object.fromEntries(LOTS.map(l => [net(l[0]), l[5]])),
      // les charges du mois passé, et celles de ce mois-ci qui sont déjà tombées
      dep: mois.flatMap((m, k) => [['05', 780, 'loyer'], ['07', 142, 'energie'], ['10', 58, 'assur']].map(([j, x, c], i) => ({ id: 300 + k * 10 + i, d: m + '-' + j, m: x, c, n: '' }))).filter(x => x.d <= D), rep: [], buy: [], codes: { '3000000000014': 'Fresh milk 1 L' },
      fou: [{ id: 10, n: 'Morning Wholesale', tel: '', j: 'Tuesday' }, { id: 11, n: 'Central Dairy', tel: '', j: 'Thursday' }],
      ach: [[2, 1412.3, 10, 'F-1042'], [5, 986.4, 11, '887'], [9, 1965, 10, 'F-1031'], [16, 1240.5, 11, '871'], [20, 2140, 10, 'F-1019'], [25, 1685, 10, 'F-1008']].map(([k, m, f, num], i) => ({ id: 100 + i, d: J(-k), m, f, paye: J(-k), num })),
      lots: LOTS.map(([n, t, e, q, p], i) => ({ id: i + 1, n, t, e: J(e), q, p })) };
  };
  return { LOTS, etat };
})();
if (typeof module != 'undefined') module.exports = Exemple;

// aucune base en ligne : ni compte, ni envoi
const SERVEUR = { url: '', cle: '' };
if (typeof window != 'undefined') (() => {
  // une mémoire à part, celle de l'onglet
  const boite = {}, P = 'demo-en:', lit = k => { try { return sessionStorage.getItem(P + k); } catch { return boite[k] ?? null; } }, ecrit = (k, v) => { boite[k] = v; try { sessionStorage.setItem(P + k, v); } catch {} }, ote = k => { delete boite[k]; try { sessionStorage.removeItem(P + k); } catch {} };
  const memoire = Object.freeze({ getItem: k => lit(k), setItem: (k, v) => ecrit(k, String(v)), removeItem: ote }), vraie = window.indexedDB, met = (o, n, v) => { try { Object.defineProperty(o, n, { value: v, configurable: true }); } catch {} return o[n] === v; };
  const photos = Object.freeze({ open: (n, v) => vraie.open('demo-en-' + n, v) }), seul = Object.freeze({ controller: null, addEventListener() {}, register: () => new Promise(() => {}) }); // ni installation, ni mise à jour : c'est une page, pas l'appli du commerçant
  // si le navigateur refuse, on n'ouvre rien plutôt que de risquer la vraie mémoire
  if (!met(window, 'localStorage', memoire) || !met(window, 'indexedDB', photos) || ('serviceWorker' in navigator && !met(navigator, 'serviceWorker', seul))) { location.replace('./discover'); throw Error('démonstration impossible ici'); }
  const d = new Date(), D = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  memoire.setItem('nivo-installe', 'vu'); if (!memoire.getItem('nivo-apercu-1')) memoire.setItem('nivo-apercu-1', JSON.stringify(Exemple.etat(D)));
  // tout est à part : l'appli peut se charger, dans le même ordre que index.html
  const panne = document.getElementById('panne'), suite = document.currentScript.dataset.suite.split(' '); let reste = suite.length;
  for (const f of suite) { const s = document.createElement('script'); s.async = false; s.src = f + '?demo'; s.onload = () => { if (!--reste) panne.remove(); }; s.onerror = () => panne.classList.add('vu'); document.body.append(s); }
})();
