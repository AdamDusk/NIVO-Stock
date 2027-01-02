// Irbah en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* La carte du jour, différente pour chaque métier : l'épicier voit ses promos, le fast-food combien de burgers il peut faire, le primeur son tri…
   Geste.du(S, jour, employé) → { k, i, t, p, s, L, b, b2, file, puces }
   t = le titre, p = la phrase, s = la précision, L = jusqu'à 4 lignes { n, s, m, l (un produit du stock), f (une fiche) }, b et b2 = les boutons [texte, action de app.js],
   r = la réponse de Léo quand la carte pose une question. file = les produits à passer en revue un par un, puces = des noms à toucher pour les ajouter au stock.
   Tout vient du stock et des fiches. Un nombre ne sort que si Irbah connaît ce qu'il faut pour le calculer, et un produit dont la date limite est passée n'est jamais proposé. */
const Geste = (() => {
  const A = typeof Argent != 'undefined' ? Argent : require('./argent.js'), M = typeof Metiers != 'undefined' ? Metiers : require('./metiers.js'), F = typeof Fiches != 'undefined' ? Fiches : require('./fiches.js'), net = A.net;
  const eur = n => Region.eur(n), pl = (n, w) => Region.pl(n, w);
  const mort = (l, J) => l.t == 'DLC' && l.e < J, reste = (l, J) => A.ecart(J, l.e), tri = (a, b) => a.e.localeCompare(b.e) || a.id - b.id;
  const presse = (S, J, k) => S.lots.filter(l => reste(l, J) >= 0 && reste(l, J) <= k).sort(tri);
  const court = n => n.replace(/ *\([^)]*\)$/, '').replace(/ x?\d[\d,.]*( ?(g|kg|ml|cl|l|oz|lb|fl oz|pt))?$/i, '') || n; // « Steak haché 100 g » → « Steak haché »
  const ligne = l => ({ n: l.n, l: l.id }), uniques = L => [...new Map(L.map(l => [net(l.n), l])).values()];

  /* combien de fois on peut faire ce plat avec le stock. Un produit qu'Irbah n'a jamais vu en stock ne compte pas, et on le dit */
  const faisable = (S, f, J) => {
    let n = null, manque = ''; const sans = [], parts = f.parts > 0 ? f.parts : 1;
    for (const l of f.L) {
      const k = net(l.n), x = F.part(l, parts), vu = S.lots.some(y => net(y.n) == k) || (S.out || []).some(y => net(y) == k) || S.hist.some(h => h.n && net(h.n) == k);
      if (x == null || !vu) { sans.push(l.n); continue; }
      const q = S.lots.reduce((s, y) => net(y.n) == k && !mort(y, J) ? s + y.q : s, 0), m = Math.floor(q / x + 1e-6); if (n == null || m < n) { n = m; manque = l.n; }
    }
    return n == null ? null : { n, manque, sans };
  };
  const plats = S => (S.fic || []).filter(f => f.k != 'd' && f.L.length);

  /* ce que chaque fabrication laisse : aujourd'hui, hier, et en 7 jours */
  const invendus = (S, J) => {
    const d0 = A.plus(J, -6), T = {}, r = { auj: 0, hier: 0, L: [] };
    for (const h of S.hist) { if (h.k != 'jet' || h.r != 'invendu' || !h.n || h.d > J) continue; if (h.d == J) r.auj += h.q; if (h.d == A.plus(J, -1)) r.hier += h.q; if (h.d >= d0) { const x = T[net(h.n)] ??= { n: h.n, q: 0, D: new Set() }; x.q += h.q; x.D.add(h.d); } }
    r.L = Object.values(T).sort((a, b) => b.q - a.q).map(x => ({ n: x.n, q: x.q, j: x.D.size })); return r;
  };

  // les desserts du frais : un café les vend, il ne les cuisine pas
  const DOUX = /cheesecake|tiramisu|flan|panna cotta|mousse|fondant|eclair|brulee|pudding|pastr|tart|dessert/;

  const C = {
    // épicerie : ce qui arrive à sa date part à −30 %, et les étiquettes s'impriment
    promo(S, J) {
      const P = presse(S, J, 2), L = P.filter(l => !l.r), d = S.lots.filter(l => l.r && !mort(l, J)).length, r = { i: 'etiq', t: 'Today’s deals' };
      if (L.length) return { ...r, p: pl(L.length, 'product') + ' to mark down by 30%', s: d ? `${d} already at 30% off` : '', L: L.slice(0, 3).map(ligne), file: L, b: L.length > 1 ? ['Mark all down by 30%', 'promo'] : ['Mark down by 30%', 'promo'], b2: ['Choose one by one', 'geste'] };
      return d ? { ...r, p: pl(d, 'product') + ' at 30% off', s: 'Now stick the labels on.', L: [], b: ['Print the labels', 'etiq'] } : { ...r, p: 'No markdowns needed today', s: 'I look at what reaches its date within 2 days.', L: [] };
    },
    // fast-food : combien de burgers avec ce qu'il y a au frigo
    combien(S, J, emp) {
      const P = plats(S).map(f => ({ f, x: faisable(S, f, J) })).filter(y => y.x).sort((a, b) => a.x.n - b.x.n || a.f.n.localeCompare(b.f.n)), r = { i: 'burger', t: 'What you can make' };
      if (!P.length) return { ...r, p: emp ? 'Nothing to count yet' : 'How many dishes can you make?', s: emp ? 'Dishes are set up on the owner’s device.' : 'Tell me what goes into a dish: I’ll count with your stock.', L: [], r: emp ? '' : 'I need your dishes to count.', ...(emp ? {} : { b: ['Add a dish', 'plat'] }) };
      return { ...r, p: 'With your estimated stock, you can make:', s: 'Each dish is counted on its own.', L: P.slice(0, 4).map(({ f, x }) => ({ n: f.n, f: f.id, m: x.n.toLocaleString(Region.loc), c: x.n < 10 ? 'o' : '', s: (x.n ? 'First to run out: ' : 'Missing: ') + court(x.manque) })), ...(emp ? {} : { b: ['See my dishes', 'fiches'] }) };
    },
    // restaurant : le plat du jour qui finit les frigos
    plat(S, J, emp) {
      const V = presse(S, J, 3), r = { i: 'toque', t: 'Your dish of the day' }, P = plats(S).map(f => { const L = V.filter(l => f.L.some(y => net(y.n) == net(l.n))); return { f, L: uniques(L), s: L.reduce((s, l) => s + 4 - reste(l, J), 0), x: faisable(S, f, J) }; }).filter(y => y.L.length && y.x?.n > 0).sort((a, b) => b.s - a.s || a.f.n.localeCompare(b.f.n));
      if (P.length) return { ...r, p: 'Offer these to use up products in time', s: '', L: P.slice(0, 3).map(({ f, L, x }) => ({ n: f.n, f: f.id, m: pl(x.n, 'possible'), s: `Uses: ${L.slice(0, 2).map(l => court(l.n)).join(', ')}` })), file: V, b: ['See what’s urgent', 'geste'] };
      if (V.length) return { ...r, p: 'Cook these first', s: plats(S).length || emp ? '' : 'Add your dishes and I’ll tell you which ones use them.', L: uniques(V).slice(0, 3).map(ligne), file: V, b: ['See what’s urgent', 'geste'], ...(plats(S).length || emp ? {} : { b2: ['Add a dish', 'plat'] }) };
      return { ...r, p: 'Nothing urgent in the kitchen', s: 'When a product reaches its date, I’ll suggest a dish to use it up.', L: [] };
    },
    // boulangerie : ce qui reste le soir, pour en faire moins demain
    invendus(S, J) {
      const v = invendus(S, J), h = v.L[0], r = { i: 'croissant', t: 'Your unsold items' };
      return { ...r, p: v.auj ? `Today: ${pl(v.auj, 'unsold')}` : v.hier ? `Yesterday: ${pl(v.hier, 'unsold')}` : 'Log what’s unsold before you close', s: h && h.j >= 3 && h.q / h.j >= 1 ? `${h.n}: about ${Math.round(h.q / h.j)} too many per day logged.` : v.L.length ? '' : 'After 3 days, I’ll tell you what you make too much of.', L: v.L.slice(0, 3).map(x => ({ n: x.n, m: String(x.q), s: 'In 7 days' })), tl: 'In 7 days: ', r: v.L.length ? '' : 'Nothing unsold logged in the last 7 days.', b: ['Log what’s unsold', 'invendu'] };
    },
    // café : le gâteau ou le plat à proposer avec la boisson
    offre(S, J) {
      const V = presse(S, J, 2), g = M.de('cafe').rayons[3], g2 = M.de('trai').rayons[0], bon = l => DOUX.test(net(l.n)) || A.rayon(S, l.n) == g || A.rayon({ a: { type: 'trai' }, ray: {} }, l.n) == g2, L = uniques(V.filter(bon)), r = { i: 'tasse', t: 'Today’s offer' };
      if (L.length) return { ...r, p: 'Offer with a coffee', s: '', L: L.slice(0, 3).map(ligne), file: V.filter(bon), b: ['See one by one', 'geste'] };
      return V.length ? { ...r, p: 'Use these first', s: '', L: uniques(V).slice(0, 3).map(ligne), file: V, b: ['See one by one', 'geste'] } : { ...r, p: 'Nothing urgent today', s: 'A cake close to its date will show here, to offer with a coffee.', L: [] };
    },
    // boucherie : la pièce qu'on découpe
    decoupe(S, J, emp) {
      if (emp) { const V = presse(S, J, 1); return { i: 'viande', t: 'To put up front', p: V.length ? 'Sell these first' : 'Nothing urgent on the counter', s: '', L: uniques(V).slice(0, 3).map(ligne), ...(V.length ? { file: V, b: ['See one by one', 'geste'] } : {}) }; }
      const D = (S.fic || []).filter(f => f.k == 'd').sort((a, b) => b.id - a.id).map(F.decoupe).filter(d => d.kilo != null);
      return { i: 'viande', t: 'Your cuts', r: D.length ? '' : 'No cuts logged yet.', p: D.length ? 'The true price once it’s cut' : 'Got a piece to cut?', s: D.length ? '' : `Log what you paid and your cuts: I’ll give you the true price per ${Region.KILO}.`, L: D.slice(0, 3).map(d => ({ n: d.n, f: d.id, m: eur(d.kilo), s: `Per ${Region.KILO}` })), b: ['Log a cut', 'plat'] };
    },
    // primeur : pas d'emballage, donc on regarde et on trie
    tri(S, J) {
      const L = S.lots.filter(l => l.t == 'DDM' && !l.ok && reste(l, J) <= 0).sort(tri), r = { i: 'carotte', t: 'Your morning sort' };
      return L.length ? { ...r, p: pl(L.length, 'product') + ' to check', s: 'Still good, keep it. Spoiled, throw it away.', L: uniques(L).slice(0, 3).map(ligne), file: L, b: ['Start sorting', 'geste'] } : { ...r, p: 'Nothing to sort today', s: 'I’ll tell you tomorrow what to check.', L: [] };
    },
    // fromagerie : ce qui est à point va sur le plateau
    plateau(S, J) {
      const g = M.de('from').rayons[0], L = presse(S, J, 5).filter(l => A.rayon(S, l.n) == g), r = { i: 'fromage', t: 'Today’s cheeseboard' };
      return L.length ? { ...r, p: 'Offer a taste, or put on a board', s: '', L: uniques(L).slice(0, 4).map(ligne), file: L, b: ['See one by one', 'geste'] } : { ...r, p: 'No cheese is urgent', s: 'Those reaching their date will show here, for your board.', L: [] };
    },
    // traiteur : ce qu'il a préparé ce matin entre dans le stock d'un geste
    matin(S, J) {
      const g = M.de('trai').rayons[0], N = new Map(), met = n => { const k = net(n); if (!N.has(k)) N.set(k, n); };
      for (const h of S.hist.slice(-3000).reverse()) if (h.k == 'add' && h.n && !h.ex && A.rayon(S, h.n) == g) met(h.n); for (const f of plats(S)) met(f.n); for (const l of S.lots) if (!l.ex && A.rayon(S, l.n) == g) met(l.n);
      const fait = S.hist.filter(h => h.k == 'add' && h.d == J && h.n && N.has(net(h.n))).reduce((s, h) => s + h.q, 0);
      return { i: 'marmite', t: 'What you made today', r: fait ? '' : 'Nothing logged today.', p: fait > 1 ? `${fait} dishes added today` : fait ? '1 dish added today' : 'What did you make today?', s: N.size ? 'Tap a dish, then enter the number and the date.' : 'Add your first dish: I’ll remember it for the next days.', L: [], puces: [...N.values()].slice(0, 6), b: [N.size ? 'Another dish' : 'Add a dish you made', 'prepare'] };
    },
    // les autres : un stock juste
    compter(S, J) {
      const d = S.hist.filter(h => h.k == 'inv').at(-1)?.d, i = (S.inv || []).at(-1)?.d, der = [d, i].filter(Boolean).sort().at(-1), n = der ? A.ecart(der, J) : null;
      return { i: 'liste', t: 'Your stock count', r: n == null ? 'You haven’t counted it yet.' : '', p: n == null ? 'Is your stock right?' : n == 0 ? 'Stock counted today' : `Last counted ${pl(n, 'day')} ago`, s: 'Count once a month: the numbers stay right.', L: [], b: ['Count my stock', 'inventaire'] };
    },
  };

  /* ce que le commerçant demande à Léo avec ses mots, et la question toute prête de la discussion */
  const Q = {
    promo: ['What should I mark down?', /\bpromos?\b.*\btoday\b|\b(what|which)\b.*\b(mark(?:ed)? down|markdown|reduce|deals?|promos?|promotion|30 ?%)\b/], combien: ['How many can I make?', /\bhow many\b.*\b(can|could)\b.*\b(make|prepare|serve|do)\b|\bhow many\b.*\b(make|prepare|serve)\b.*\b(with|stock|fridge)\b/],
    plat: ['What dish of the day?', /\bdish(?:es)? of the day\b|\btoday's special\b|\bwhat\b.*\b(cook|on the menu|special)\b/], invendus: ['How many are unsold?', /\bunsold\b|\bleftovers?\b/], offre: ['What’s today’s offer?', /\btoday's offer\b|\boffer of the day\b|\bwhat\b.*\b(offer|with (?:a )?coffees?)\b/],
    decoupe: ['What do my cuts cost me?', /\bcuts?\b|\bcutting\b/], tri: ['What should I sort this morning?', /\bsort(?:ing)?\b/], plateau: ['What goes on the board?', /\b(?:cheese ?)?boards?\b/], matin: ['What did I make?', /\b(?:what|how many)\b.*\b(?:i|we) (?:make|made|prepare|prepared|cook|cooked)\b|\bproduction\b/], compter: ['When should I count my stock?', /\bwhen\b.*\bcount\b|\blast (?:stock )?count\b/],
  };
  const du = (S, J, emp) => { let k = M.de(S.a.type).geste; if (!C[k] || emp && k == 'invendus') k = 'compter'; return { k, ...C[k](S, J, emp) }; };
  /* la même chose, dite par Léo */
  const leo = (S, J, emp) => { const g = du(S, J, emp), fin = t => /[.?!:]$/.test(t) ? t : t + '.', plus = g.L[0]?.l ? uniques(g.file || []).length - g.L.length : 0, L = g.L.map(x => x.n + (x.m ? ` (${x.m})` : '')).join(', ') + (plus > 0 ? ' and ' + pl(plus, 'other') : ''); return { q: Q[g.k][0], re: Q[g.k][1], texte: [L && !g.tl ? g.p.replace(/\s?:$/, '') + ': ' + L + '.' : g.r || fin(g.p), L && g.tl && g.tl + L + '.', g.s && fin(g.s)].filter(Boolean).join(' '), boutons: [g.b, g.b2].filter(x => x && x[1] != 'promo').map(([t, va]) => ({ t, va })) }; };
  return { du, leo, faisable, invendus };
})();
if (typeof module != 'undefined') module.exports = Geste;
