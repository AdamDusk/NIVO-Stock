/* La carte du jour, différente pour chaque métier : l'épicier voit ses promos, le fast-food combien de burgers il peut faire, le primeur son tri…
   Geste.du(S, jour, employé) → { k, i, t, p, s, L, b, b2, file, puces }
   t = le titre, p = la phrase, s = la précision, L = jusqu'à 4 lignes { n, s, m, l (un produit du stock), f (une fiche) }, b et b2 = les boutons [texte, action de app.js],
   r = la réponse de Léo quand la carte pose une question. file = les produits à passer en revue un par un, puces = des noms à toucher pour les ajouter au stock.
   Tout vient du stock et des fiches. Un nombre ne sort que si Irbah connaît ce qu'il faut pour le calculer, et un produit dont la date limite est passée n'est jamais proposé. */
const Geste = (() => {
  const A = typeof Argent != 'undefined' ? Argent : require('./argent.js'), M = typeof Metiers != 'undefined' ? Metiers : require('./metiers.js'), F = typeof Fiches != 'undefined' ? Fiches : require('./fiches.js'), net = A.net;
  const eur = n => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }), pl = (n, w) => n.toLocaleString('fr-FR') + ' ' + w + (n > 1 ? 's' : '');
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
  const DOUX = /cheesecake|tiramisu|flan|panna cotta|mousse|fondant|eclair|brulee|pudding|patisserie|dessert/;

  const C = {
    // épicerie : ce qui arrive à sa date part à −30 %, et les étiquettes s'impriment
    promo(S, J) {
      const P = presse(S, J, 2), L = P.filter(l => !l.r), d = S.lots.filter(l => l.r && !mort(l, J)).length, r = { i: 'etiq', t: 'Tes promos du jour' };
      if (L.length) return { ...r, p: pl(L.length, 'produit') + ' à passer à −30 %', s: d ? `${d} déjà à −30 %` : '', L: L.slice(0, 3).map(ligne), file: L, b: L.length > 1 ? ['Tout passer à −30 %', 'promo'] : ['Passer à −30 %', 'promo'], b2: ['Choisir un par un', 'geste'] };
      return d ? { ...r, p: pl(d, 'produit') + ' à −30 %', s: 'Il reste à coller les étiquettes.', L: [], b: ['Imprimer les étiquettes', 'etiq'] } : { ...r, p: 'Aucune promo à faire aujourd’hui', s: 'Je regarde ce qui arrive à sa date dans les 2 jours.', L: [] };
    },
    // fast-food : combien de burgers avec ce qu'il y a au frigo
    combien(S, J, emp) {
      const P = plats(S).map(f => ({ f, x: faisable(S, f, J) })).filter(y => y.x).sort((a, b) => a.x.n - b.x.n || a.f.n.localeCompare(b.f.n)), r = { i: 'burger', t: 'Ce que tu peux faire' };
      if (!P.length) return { ...r, p: emp ? 'Rien à compter pour l’instant' : 'Combien de plats peux-tu sortir ?', s: emp ? 'Les plats se préparent sur l’appareil du patron.' : 'Dis-moi ce que tu mets dans un plat : je compte avec ton stock.', L: [], r: emp ? '' : 'Il me faut tes plats pour compter.', ...(emp ? {} : { b: ['Ajouter un plat', 'plat'] }) };
      return { ...r, p: 'Avec ton stock estimé, tu peux faire :', s: 'Chaque plat est compté séparément.', L: P.slice(0, 4).map(({ f, x }) => ({ n: f.n, f: f.id, m: x.n.toLocaleString('fr-FR'), c: x.n < 10 ? 'o' : '', s: (x.n ? 'Premier à manquer : ' : 'Il manque : ') + court(x.manque) })), ...(emp ? {} : { b: ['Voir mes plats', 'fiches'] }) };
    },
    // restaurant : le plat du jour qui finit les frigos
    plat(S, J, emp) {
      const V = presse(S, J, 3), r = { i: 'toque', t: 'Ton plat du jour' }, P = plats(S).map(f => { const L = V.filter(l => f.L.some(y => net(y.n) == net(l.n))); return { f, L: uniques(L), s: L.reduce((s, l) => s + 4 - reste(l, J), 0), x: faisable(S, f, J) }; }).filter(y => y.L.length && y.x?.n > 0).sort((a, b) => b.s - a.s || a.f.n.localeCompare(b.f.n));
      if (P.length) return { ...r, p: 'À proposer pour finir tes produits à temps', s: '', L: P.slice(0, 3).map(({ f, L, x }) => ({ n: f.n, f: f.id, m: pl(x.n, 'possible'), s: `Avec : ${L.slice(0, 2).map(l => court(l.n)).join(', ')}` })), file: V, b: ['Voir ce qui presse', 'geste'] };
      if (V.length) return { ...r, p: 'À cuisiner en premier', s: plats(S).length || emp ? '' : 'Ajoute tes plats, et je te dis lesquels les utilisent.', L: uniques(V).slice(0, 3).map(ligne), file: V, b: ['Voir ce qui presse', 'geste'], ...(plats(S).length || emp ? {} : { b2: ['Ajouter un plat', 'plat'] }) };
      return { ...r, p: 'Rien ne presse en cuisine', s: 'Dès qu’un produit arrive à sa date, je te propose un plat pour le finir.', L: [] };
    },
    // boulangerie : ce qui reste le soir, pour en faire moins demain
    invendus(S, J) {
      const v = invendus(S, J), h = v.L[0], r = { i: 'croissant', t: 'Tes invendus' };
      return { ...r, p: v.auj ? `Aujourd’hui : ${pl(v.auj, 'invendu')}` : v.hier ? `Hier : ${pl(v.hier, 'invendu')}` : 'Note tes invendus avant de fermer', s: h && h.j >= 3 && h.q / h.j >= 1 ? `${h.n} : environ ${Math.round(h.q / h.j)} de trop par jour noté.` : v.L.length ? '' : 'Au bout de 3 jours, je te dis ce que tu fais en trop.', L: v.L.slice(0, 3).map(x => ({ n: x.n, m: String(x.q), s: 'En 7 jours' })), tl: 'En 7 jours : ', r: v.L.length ? '' : 'Aucun invendu noté ces 7 jours.', b: ['Noter mes invendus', 'invendu'] };
    },
    // café : le gâteau ou le plat à proposer avec la boisson
    offre(S, J) {
      const V = presse(S, J, 2), g = M.de('cafe').rayons[3], g2 = M.de('trai').rayons[0], bon = l => DOUX.test(net(l.n)) || A.rayon(S, l.n) == g || A.rayon({ a: { type: 'trai' }, ray: {} }, l.n) == g2, L = uniques(V.filter(bon)), r = { i: 'tasse', t: 'Ton offre du jour' };
      if (L.length) return { ...r, p: 'À proposer avec un café', s: '', L: L.slice(0, 3).map(ligne), file: V.filter(bon), b: ['Voir un par un', 'geste'] };
      return V.length ? { ...r, p: 'À utiliser en premier', s: '', L: uniques(V).slice(0, 3).map(ligne), file: V, b: ['Voir un par un', 'geste'] } : { ...r, p: 'Rien ne presse aujourd’hui', s: 'Un gâteau proche de sa date s’affichera ici, pour le proposer avec un café.', L: [] };
    },
    // boucherie : la pièce qu'on découpe
    decoupe(S, J, emp) {
      if (emp) { const V = presse(S, J, 1); return { i: 'viande', t: 'À mettre devant', p: V.length ? 'À vendre en premier' : 'Rien ne presse en vitrine', s: '', L: uniques(V).slice(0, 3).map(ligne), ...(V.length ? { file: V, b: ['Voir un par un', 'geste'] } : {}) }; }
      const D = (S.fic || []).filter(f => f.k == 'd').sort((a, b) => b.id - a.id).map(F.decoupe).filter(d => d.kilo != null);
      return { i: 'viande', t: 'Tes découpes', r: D.length ? '' : 'Aucune découpe notée pour l’instant.', p: D.length ? 'Le vrai prix, une fois découpé' : 'Tu as une pièce à découper ?', s: D.length ? '' : 'Note ce que tu l’as payée et tes morceaux : je te donne le vrai prix au kilo.', L: D.slice(0, 3).map(d => ({ n: d.n, f: d.id, m: eur(d.kilo), s: 'Le kilo' })), b: ['Noter une découpe', 'plat'] };
    },
    // primeur : pas d'emballage, donc on regarde et on trie
    tri(S, J) {
      const L = S.lots.filter(l => l.t == 'DDM' && !l.ok && reste(l, J) <= 0).sort(tri), r = { i: 'carotte', t: 'Ton tri du matin' };
      return L.length ? { ...r, p: pl(L.length, 'produit') + ' à regarder', s: 'Encore beau, tu le gardes. Abîmé, tu le jettes.', L: uniques(L).slice(0, 3).map(ligne), file: L, b: ['Commencer le tri', 'geste'] } : { ...r, p: 'Rien à trier aujourd’hui', s: 'Je te redirai demain ce qu’il faut regarder.', L: [] };
    },
    // fromagerie : ce qui est à point va sur le plateau
    plateau(S, J) {
      const g = M.de('from').rayons[0], L = presse(S, J, 5).filter(l => A.rayon(S, l.n) == g), r = { i: 'fromage', t: 'Ton plateau du jour' };
      return L.length ? { ...r, p: 'À faire goûter, ou à mettre en plateau', s: '', L: uniques(L).slice(0, 4).map(ligne), file: L, b: ['Voir un par un', 'geste'] } : { ...r, p: 'Aucun fromage ne presse', s: 'Ceux qui arrivent à leur date s’afficheront ici, pour ton plateau.', L: [] };
    },
    // traiteur : ce qu'il a préparé ce matin entre dans le stock d'un geste
    matin(S, J) {
      const g = M.de('trai').rayons[0], N = new Map(), met = n => { const k = net(n); if (!N.has(k)) N.set(k, n); };
      for (const h of S.hist.slice(-3000).reverse()) if (h.k == 'add' && h.n && !h.ex && A.rayon(S, h.n) == g) met(h.n); for (const f of plats(S)) met(f.n); for (const l of S.lots) if (!l.ex && A.rayon(S, l.n) == g) met(l.n);
      const fait = S.hist.filter(h => h.k == 'add' && h.d == J && h.n && N.has(net(h.n))).reduce((s, h) => s + h.q, 0);
      return { i: 'marmite', t: 'Ta production du jour', r: fait ? '' : 'Rien de noté aujourd’hui.', p: fait > 1 ? `${fait} plats ajoutés aujourd’hui` : fait ? '1 plat ajouté aujourd’hui' : 'Qu’as-tu préparé aujourd’hui ?', s: N.size ? 'Touche un plat, puis mets le nombre et la date.' : 'Ajoute ton premier plat : je le retiens pour les prochains jours.', L: [], puces: [...N.values()].slice(0, 6), b: [N.size ? 'Un autre plat' : 'Ajouter un plat préparé', 'prepare'] };
    },
    // les autres : un stock juste
    compter(S, J) {
      const d = S.hist.filter(h => h.k == 'inv').at(-1)?.d, i = (S.inv || []).at(-1)?.d, der = [d, i].filter(Boolean).sort().at(-1), n = der ? A.ecart(der, J) : null;
      return { i: 'liste', t: 'Ton comptage', r: n == null ? 'Tu ne l’as pas encore compté.' : '', p: n == null ? 'Ton stock est-il juste ?' : n == 0 ? 'Stock compté aujourd’hui' : `Dernier comptage il y a ${pl(n, 'jour')}`, s: 'Compte une fois par mois : les nombres restent justes.', L: [], b: ['Compter mon stock', 'inventaire'] };
    },
  };

  /* ce que le commerçant demande à Léo avec ses mots, et la question toute prête de la discussion */
  const Q = {
    promo: ['Que mettre en promo ?', /\bpromos?\b.*\b(aujourd'hui|jour)\b|\b(quoi|que|quels?|qu'est-ce)\b.*\b(promos?|promotion|remis\w*|moins 30|30 ?%)\b/], combien: ['Combien je peux en faire ?', /\bcombien\b.*\b(peux|puis|pourrai\w*|possible)\b.*\b(faire|preparer|servir|sortir)\b|\bcombien\b.*\b(faire|preparer|servir)\b.*\b(avec|stock|frigo)\b/],
    plat: ['Quel plat du jour ?', /\bplats? du jour\b|\b(quoi|que|qu'est-ce)\b.*\b(cuisiner|au menu)\b/], invendus: ['Combien j’ai d’invendus ?', /\binvendus?\b/], offre: ['Quelle offre du jour ?', /\boffres? du jour\b|\b(quoi|que|qu'est-ce)\b.*\b(proposer|avec (?:un|le|les) cafes?)\b/],
    decoupe: ['Combien me coûtent mes découpes ?', /\bdecoup\w*\b/], tri: ['Que trier ce matin ?', /\b(trier|tri)\b/], plateau: ['Que mettre sur le plateau ?', /\bplateaux?\b/], matin: ['Qu’est-ce que j’ai préparé ?', /\bj'ai prepare\b|\bprepare (?:ce matin|aujourd'hui)\b|\bproduction\b/], compter: ['Quand compter mon stock ?', /\bquand\b.*\bcompter\b|\bdernier comptage\b/],
  };
  const du = (S, J, emp) => { let k = M.de(S.a.type).geste; if (!C[k] || emp && k == 'invendus') k = 'compter'; return { k, ...C[k](S, J, emp) }; };
  /* la même chose, dite par Léo */
  const leo = (S, J, emp) => { const g = du(S, J, emp), fin = t => /[.?!:]$/.test(t) ? t : t + '.', plus = g.L[0]?.l ? uniques(g.file || []).length - g.L.length : 0, L = g.L.map(x => x.n + (x.m ? ` (${x.m})` : '')).join(', ') + (plus > 0 ? ' et ' + pl(plus, 'autre') : ''); return { q: Q[g.k][0], re: Q[g.k][1], texte: [L && !g.tl ? g.p.replace(/\s?:$/, '') + ' : ' + L + '.' : g.r || fin(g.p), L && g.tl && g.tl + L + '.', g.s && fin(g.s)].filter(Boolean).join(' '), boutons: [g.b, g.b2].filter(x => x && x[1] != 'promo').map(([t, va]) => ({ t, va })) }; };
  return { du, leo, faisable, invendus };
})();
if (typeof module != 'undefined') module.exports = Geste;
