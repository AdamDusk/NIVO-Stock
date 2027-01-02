/* Les fiches : ce que coûte vraiment un plat, et ce que rend une pièce découpée.

   S.fic = [{ id, k, n, … }]
   k = 'p', un plat (ou une fabrication) : v = prix de vente d'un plat, parts = combien la recette en fait, L = ce qu'on met dedans :
       { n, m, q, p } n = le produit du stock, m = comment on compte, q = le nombre, p = son prix d'achat seulement s'il n'est pas dans le stock
       m : 'g' grammes, 'ml' millilitres, 'p' pièces d'un paquet, 'u' unités achetées (ces quatre-là pour toute la recette), 'f' = combien de plats on fait avec une unité achetée
   k = 'd', une découpe : b = poids acheté en kg, a = prix payé, L = les morceaux { n, q = kg, v = prix de vente au kilo }

   Règles : le prix d'achat est toujours le dernier noté dans le stock, donc le coût suit les hausses tout seul. Un prix manque ? On le dit, le coût reste incomplet, rien n'est inventé.
   Ni le personnel, ni le loyer, ni l'énergie ne sont comptés : l'écran le dit aussi. */
const Fiches = (() => {
  const A = typeof Argent != 'undefined' ? Argent : require('./argent.js'), M = typeof Metiers != 'undefined' ? Metiers : require('./metiers.js'), net = A.net;
  const c2 = v => Math.round(v * 100) / 100;

  /* ce que dit le nom du produit : « Mozzarella 1 kg » → 1000 g, « Œufs x6 » → 6 pièces. Rien d'écrit → null */
  const UN = { kg: ['g', 1000], g: ['g', 1], l: ['ml', 1000], cl: ['ml', 10], ml: ['ml', 1], oz: ['g', 28.35], lb: ['g', 453.6], 'fl oz': ['ml', 29.57], pint: ['ml', 568] };
  const PU = { g: 1, ml: 1 }; // ce que pèse une unité tapée à l'écran : le gramme et le millilitre ici, l'once aux États-Unis
  const format = n => {
    const t = net(n).replace(/(\d),(\d)/g, '$1.$2'), w = t.match(/(?:\b(\d{1,3})\s?[x×*]\s?)?(\d+(?:\.\d+)?)\s?(kg|g|ml|cl|l|fl oz|oz|lbs?|pints?)\b(?:\s?[x×*]\s?(\d{1,3})\b)?/);
    if (w) { const u = UN[w[3].replace(/s$/, '')], q = (w[1] || 1) * w[2] * u[1] * (w[4] || 1); return q > 0 ? { m: u[0], q } : null; }
    const p = t.match(/(?:^|[\s(])[x×*]\s?(\d{1,3})\b/) || t.match(/\b(?:lot|plateau|paquet|sachet|boite|carton|barquette|pack|tray|box|bag) (?:de|of) (\d{1,3})\b(?! ?%)/) || t.match(/\b(\d{1,3}) (?:tranches|pieces|oeufs|steaks|pains|parts|portions|buns|galettes|slices|eggs|wraps)\b/);
    return p && +p[1] > 1 ? { m: 'p', q: +p[1] } : null;
  };
  // (le français et l'anglais sont lus par la même règle : les deux versions partagent ce fichier)
  // un contenant sans contenance (« bac », « sachet ») : le plus simple est de dire combien de plats il fait
  const VRAC = [[/\b(bacs?|tubs?)\b/, 'un bac'], [/\b(sachets?|sacs?|bags?)\b/, 'un sachet'], [/\b(bouteilles?|bottles?)\b/, 'une bouteille'], [/\b(pots?|jars?)\b/, 'un pot'], [/\b(seaux?|bidons?|buckets?)\b/, 'un seau'], [/\b(barquettes?|plateaux?|trays?)\b/, 'une barquette'], [/\b(boites?|cans?|tins?)\b/, 'une boîte'], [/\b(cartons?|box(?:es)?)\b/, 'un carton'], [/\b(cagettes?|crates?)\b/, 'une cagette'], [/\b(paquets?|packs?)\b/, 'un paquet']];
  const contenant = n => VRAC.find(x => x[0].test(net(n)))?.[1];
  const propose = (S, n) => { const f = format(n); return f?.m == 'ml' && A.rayon(S, n) == 'Boissons' ? 'u' : f ? f.m : contenant(n) ? 'f' : 'u'; };
  const facons = n => { const f = format(n); return [...(f ? [f.m] : []), 'u', 'f']; };

  /* dernier prix d'achat connu d'une unité */
  const prix = (S, l) => { const k = net(l.n); return S.cat?.[k]?.p ?? S.lots.filter(x => x.p != null && net(x.n) == k).at(-1)?.p ?? l.p ?? null; };
  /* part d'une unité achetée qui va dans UN plat ; null si la façon de compter ne veut plus rien dire (le produit a changé de nom) */
  const part = (l, parts) => { if (!(l.q > 0)) return null; if (l.m == 'f') return 1 / l.q; if (l.m == 'u') return l.q / parts; const f = format(l.n); return f && f.m == l.m ? l.q / f.q / parts : null; };
  const cout = (S, f) => { const parts = f.parts > 0 ? f.parts : 1, sans = []; let c = 0; const L = f.L.map(l => { const p = prix(S, l), x = part(l, parts), y = p == null || x == null ? null : p * x; if (y == null) sans.push(l.n); else c += y; return { ...l, prix: p, c: y }; }); return { c: L.length && !sans.length ? c2(c) : null, brut: c, sans, L }; };

  /* un plat : coût, ce qu'il rapporte, part du coût dans le prix. Hors TVA si les taux sont connus, comme dans le Bilan */
  const plat = (S, f) => {
    const k = cout(S, f), v = f.v > 0 ? f.v : null, h = v == null ? null : v / (1 + (S.tva?.v || 0) / 100), ok = k.c != null && h != null, ch = ok ? k.brut / (1 + (S.tva?.a || 0) / 100) : null, cible = M.de(S.a.type).cible;
    return { id: f.id, n: f.n, v, ...k, gain: ok ? c2(h - ch) : null, pct: ok ? Math.round(ch / h * 100) : null,
      // le prix de vente qui ramène le coût au repère du métier, arrondi aux 10 centimes du dessus ; seulement quand le plat est au-dessus
      mini: ok && cible && ch / h * 100 > cible ? Math.ceil(+(ch / cible * 100 * (1 + (S.tva?.v || 0) / 100) * 10).toFixed(4)) / 10 : null };
  };
  const plats = S => (S.fic || []).filter(f => f.k != 'd').map(f => plat(S, f)).sort((x, y) => (y.pct ?? -1) - (x.pct ?? -1) || x.n.localeCompare(y.n));
  /* ce que les dernières hausses de prix ont changé dans un plat (en euros, pour un plat) */
  const hausse = (S, f) => { const H = new Map(A.prix(S).filter(x => x.av != null && x.pct).map(x => [net(x.n), x])), parts = f.parts > 0 ? f.parts : 1, L = f.L.map(l => { const h = H.get(net(l.n)), x = part(l, parts); return h && x != null && h.p == prix(S, l) ? { n: l.n, m: (h.p - h.av) * x, pct: h.pct } : null; }).filter(Boolean), m = c2(L.reduce((s, x) => s + x.m, 0)); return m > 0 ? { m, n: L.sort((a, b) => b.m - a.m)[0].n } : null; };

  /* une découpe : rendement, prix réel au kilo, et ce qu'elle rapporte si tout est vendu */
  const decoupe = f => {
    const q = f.L.reduce((s, x) => s + (x.q || 0), 0), ok = f.b > 0 && f.a > 0 && q > 0, trop = f.b > 0 && q > f.b + 1e-9, sans = f.L.filter(x => !(x.v > 0)).map(x => x.n), vente = ok && !sans.length ? c2(f.L.reduce((s, x) => s + x.q * x.v, 0)) : null;
    return { id: f.id, n: f.n, kg: Math.round(q * 1000) / 1000, trop, rend: ok && !trop ? Math.round(q / f.b * 100) : null, perte: ok && !trop ? Math.round((f.b - q) * 1000) / 1000 : null, kilo: ok && !trop ? c2(f.a / q) : null, vente: trop ? null : vente, gain: vente == null || trop ? null : c2(vente - f.a), taux: vente && !trop ? Math.round((vente - f.a) / vente * 100) : null, sans };
  };
  const decoupes = S => (S.fic || []).filter(f => f.k == 'd').map(decoupe).sort((x, y) => (x.taux ?? 999) - (y.taux ?? 999) || x.n.localeCompare(y.n));

  /* relit ce qui vient d'une sauvegarde ou de la base : tout ce qui n'a pas la bonne forme est laissé de côté */
  const propre = L => (Array.isArray(L) ? L : []).slice(0, 500).map(f => {
    const nb = (v, max = 1e6) => typeof v == 'number' && v > 0 && v < max ? v : null, T = (v, n) => typeof v == 'string' ? v.trim().slice(0, n) : '', n = T(f?.n, 60);
    if (!n || !Number.isInteger(f.id) || f.id < 1) return null; const I = (Array.isArray(f.L) ? f.L : []).slice(0, 40);
    if (f.k == 'd') return { id: f.id, k: 'd', n, b: nb(f.b), a: nb(f.a), L: I.map(x => ({ n: T(x?.n, 60), q: nb(x?.q), v: nb(x?.v) })).filter(x => x.n && x.q) };
    return { id: f.id, k: 'p', n, v: nb(f.v), parts: Math.max(1, Math.min(9999, Math.round(nb(f.parts) || 1))), L: I.map(x => ({ m: ['g', 'ml', 'p', 'u', 'f'].includes(x?.m) ? x.m : 'u', n: T(x?.n, 80), ...(nb(x?.p) ? { p: nb(x.p) } : {}), q: nb(x?.q) })).filter(x => x.n && x.q) };
  }).filter(Boolean);

  /* un produit change de nom : il reste dans les plats */
  const renomme = (S, a, b) => { for (const f of S.fic || []) if (f.k != 'd') for (const l of f.L) if (net(l.n) == net(a)) l.n = b; };

  const MOTS = {
    plat: { t: 'Mes plats', un: 'Un plat', iv: 'Un plat invendu', aj: 'Ajouter un plat', s: 'Ce que chaque plat te coûte et te rapporte.', c: 'Ce que ça coûte, ce que ça rapporte', v: ['Combien te coûte ton meilleur plat ?', 'Choisis les produits que tu mets dedans. Je calcule son coût et ce qu’il te rapporte.'], ph: 'Ex. : burger classique', x: 'plat' },
    fab: { t: 'Mes fabrications', un: 'Une fabrication', iv: 'Une fabrication invendue', aj: 'Ajouter une fabrication', s: 'Ce que chaque fabrication te coûte et te rapporte.', c: 'Ce que ça coûte, ce que ça rapporte', v: ['Combien te coûte une baguette ?', 'Choisis les produits que tu mets dedans. Je calcule son coût et ce qu’elle te rapporte.'], ph: 'Ex. : baguette tradition', x: 'pièce' },
    dec: { t: 'Mes découpes', un: 'Une découpe', aj: 'Ajouter une découpe', s: 'Ce que chaque pièce te donne, et ce qu’elle te rapporte.', c: 'Ce que tu peux vendre, et le vrai prix au kilo', v: ['Une pièce achetée, combien tu peux en vendre ?', 'Note ce que tu as payé et les morceaux que tu en tires. Je calcule le vrai prix au kilo.'], ph: 'Ex. : épaule d’agneau' },
  };
  const genre = S => M.de(S.a.type).fiche || '', mots = S => MOTS[genre(S)] || null;

  /* ---------- Écrans ---------- */
  const ecrans = e => {
    const { $, esc, eur, pl, ic, I, uid, toast } = e, S = () => e.S(), W = () => mots(S()), cur = () => e.cur().x, N = v => (v || v === 0 ? String(v).replace('.', ',') : ''), E2 = v => !v ? '' : Number.isInteger(v) ? String(v) : v.toFixed(2).replace('.', ','), pc = v => v + '\u00a0%';
    const maj = t => t[0].toUpperCase() + t.slice(1), boite = n => contenant(n) || 'un paquet';
    const lis = (v, max = 1e5) => { const t = String(v ?? '').replace(/[\s\u00a0\u202f]/g, '').replace(',', '.'); return /^\d{1,6}(\.\d{1,3})?$/.test(t) && +t > 0 && +t < max ? +t : null; }, mt = v => A.montant(v);
    const gramme = (m, q) => m == 'g' ? (q >= 1000 ? N(q / 1000) + ' kg' : N(q) + ' g') : q >= 1000 ? N(q / 1000) + ' L' : N(q) + ' ml';
    const dose = l => l.m == 'f' ? `${maj(boite(l.n))} pour ${pl(l.q, W().x)}` : l.m == 'p' ? pl(l.q, 'pièce') : l.m == 'u' ? `${N(l.q)} unité${l.q >= 2 ? 's' : ''}` : gramme(l.m, l.q);
    const h2 = (t, p = '') => `<h2 id="st" tabindex="-1">${esc(t)}</h2>${p ? `<p class="s">${p}</p>` : ''}`;
    const tab = L => `<ul class="fic">${L.map(([t, m, g]) => `<li><span>${t}</span><b${g ? ` class="${g}"` : ''}>${m}</b></li>`).join('')}</ul>`;
    const cible = () => M.de(S().a.type).cible, teinte = p => !cible() ? '' : p < 35 ? 'g' : p <= 40 ? 'o' : 'r';
    const un = v => v < 0 ? '−\u00a0' + eur(-v) : '+\u00a0' + eur(v);

    const liste = () => {
      const s = S(), w = W(); e.titre(w.t, w.s, 'Bilan');
      const L = (s.fic || []).filter(f => (f.k == 'd') == (genre(s) == 'dec')); if (!L.length) return `<div class="centre">${e.vide('thinking', w.v[0], w.v[1], '')}<button class="p large" data-g="fic">${w.aj}</button></div>`;
      const cta = `<button class="p large" data-g="fic">${w.aj}</button>`, li = (x, t, m, cl) => `<li><button data-g="fic" data-i="${x.id}"><span><strong>${esc(x.n)}</strong><span class="s">${t}</span></span><em class="${cl}">${m}</em>${ic(I.go)}</button></li>`;
      if (genre(s) == 'dec') { const D = decoupes(s), O = D.filter(x => x.taux != null), R = D.filter(x => x.taux == null);
        return (O.length ? `<h3>De la plus faible à la plus forte</h3><ul>${O.map(x => li(x, `<span class="nw">${pc(x.rend)} à vendre,</span> <span class="nw">${eur(x.kilo)} le kilo</span>`, `${un(x.gain)}${x.gain < 0 ? '' : `<span class="s">${pc(x.taux)} de marge</span>`}`, x.gain < 0 ? 'r' : 'g')).join('')}</ul>` : '') + (R.length ? `<h3>À compléter</h3><ul>${R.map(x => li(x, x.kilo == null ? 'Il manque un poids ou un prix' : `Vrai prix : ${eur(x.kilo)} le kilo`, 'Compléter', '')).join('')}</ul>` : '') + cta; }
      const P = plats(s), O = P.filter(x => x.pct != null), R = P.filter(x => x.pct == null);
      return (O.length ? `<h3>De celui qui rapporte le moins au meilleur</h3><ul>${O.map(x => li(x, `<span class="nw">Coûte ${eur(x.c)},</span> <span class="nw">vendu ${eur(x.v)}</span>`, `${un(x.gain)}<span class="s">${pc(x.pct)} du prix</span>`, teinte(x.pct) || (x.gain < 0 ? 'r' : ''))).join('')}</ul>` : '')
        + (R.length ? `<h3>À compléter</h3><ul>${R.map(x => li(x, x.sans.length ? 'Il manque le prix de : ' + esc(x.sans[0]) : x.c == null ? 'Aucun produit dedans' : `Te coûte ${eur(x.c)}, sans prix de vente`, 'Compléter', '')).join('')}</ul>` : '')
        + cta + `<p class="s cmp">${cible() ? 'En restauration, on vise souvent moins de 35 % du prix. ' : ''}Seuls les produits sont comptés, pas le personnel, le loyer ni l’énergie.</p>`;
    };

    /* --- Le panneau : une page principale, et trois petites pages qui reviennent à elle --- */
    const lu = x => ({ id: x.id, k: x.k, n: String(x.n || '').trim(), L: x.L, ...(x.k == 'd' ? { b: lis(x.b), a: mt(x.a) } : { v: mt(x.v), parts: lis(x.parts) || 1 }) });
    const somme = x => {
      if (!x.L.length) return '';
      if (x.k == 'd') { const d = decoupe(lu(x)); return d.trop ? '<p class="o">Les morceaux pèsent plus que la pièce achetée. Vérifie les poids.</p>' : d.kilo == null ? '<p class="s">Il manque le poids ou le prix de la pièce.</p>' : tab([['Tu peux en vendre', pc(d.rend)], ...(d.perte ? [['Perdu à la découpe', N(d.perte) + ' kg']] : []), ['Vrai prix au kilo', eur(d.kilo)], ...(d.gain != null ? [['Si tu vends tout', eur(d.vente)], ['Tu gagnes', un(d.gain) + (d.gain < 0 ? '' : `<span class="s">${pc(d.taux)} de marge</span>`), d.gain < 0 ? 'r' : 'g']] : [])]) + (d.sans.length ? '<p class="s">Mets un prix au kilo sur chaque morceau pour voir ce que tu gagnes.</p>' : d.rend < 50 ? `<p class="o">${N(d.perte)} kg ne sont pas encore notés. Il manque des morceaux ?</p>` : ''); }
      const f = lu(x), p = plat(S(), f), h = hausse(S(), f);
      if (p.sans.length) return `<p class="o">Il manque le prix de : ${esc(p.sans.join(', '))}.</p>`;
      return tab([['Il te coûte', eur(p.c)], ...(p.gain != null ? [['Il te rapporte', un(p.gain), p.gain < 0 ? 'r' : 'g'], ['Part des produits dans le prix', pc(p.pct), teinte(p.pct)]] : [])])
        + (p.v == null ? '<p class="s">Mets son prix de vente pour voir ce qu’il te rapporte.</p>' : '') + (p.mini ? `<p>Pour repasser sous ${cible()} %, vends-le au moins <b>${eur(p.mini)}</b>.</p>` : '') + (h ? `<p class="s">Depuis la dernière hausse de ${esc(h.n)}, il te coûte ${eur(h.m)} de plus.</p>` : '') + (S().tva ? '<p class="s">TVA retirée, avec tes taux.</p>' : '');
    };
    const pied = (x, t) => `<p class="e" role="alert">${esc(e.cur().err || '')}</p>${t}<div class="bas">${x.id ? '<button type="button" class="t x" data-fi="sup">Supprimer</button>' : ''}<button type="button" class="t" data-z="non">Annuler</button></div>`;
    const rangs = x => x.L.length ? `<ul class="menu ing">${x.L.map((l, i) => { const c = x.k == 'd' ? null : cout(S(), { ...lu(x), L: [l] }).L[0].c; return `<li><button type="button" data-fi="l" data-k="${i}"><span><strong>${esc(l.n)}</strong><span class="s">${x.k == 'd' ? N(l.q) + ' kg' + (l.v ? `, vendu ${eur(l.v)} le kilo` : '') : dose(l)}</span></span><em>${x.k == 'd' ? '' : c == null ? '<span class="o">Prix ?</span>' : eur(c2(c))}</em>${ic(I.go)}</button></li>`; }).join('')}</ul>` : '';
    const page = x => {
      const w = W(), d = x.k == 'd', vide = !x.L.length, plus = `<button type="button" class="large${vide ? ' p' : ''}" data-fi="plus">${d ? 'Ajouter un morceau' : vide ? 'Choisir les produits' : 'Ajouter un produit'}</button>`;
      return h2(x.id ? x.n0 : w.un) + `<div id="fis">${somme(x)}</div><form class="form" id="gf"><label for="gn">${d ? 'La pièce' : 'Son nom'}</label><input id="gn" data-x="n" maxlength="60" autocomplete="off" autocapitalize="sentences" placeholder="${w.ph}" value="${esc(x.n)}">`
        + (d ? `<div class="fg2"><div><label for="gb">Poids acheté (kg)</label><input id="gb" data-x="b" inputmode="decimal" maxlength="9" autocomplete="off" placeholder="Ex. : 5" value="${esc(x.b)}"></div><div><label for="ga">Prix payé (€)</label><input id="ga" data-x="a" inputmode="decimal" maxlength="9" autocomplete="off" placeholder="Ex. : 55" value="${esc(x.a)}"></div></div>`
          : `<label for="gv">Prix de vente <span class="s">(ce que paie le client)</span></label><input id="gv" data-x="v" inputmode="decimal" maxlength="9" autocomplete="off" placeholder="Ex. : 8,50 €" value="${esc(x.v)}">`)
        + (vide ? '' : `<h3>${d ? 'Ce que tu en tires' : 'Ce que tu mets dedans'}</h3>`) + rangs(x) + (vide ? '' : plus)
        + (d ? '' : `<details ${x.parts && x.parts != '1' || genre(S()) == 'fab' ? 'open' : ''}><summary>La recette en fait plusieurs</summary><label for="gr2">Combien en tout ?</label><input id="gr2" data-x="parts" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="1" value="${esc(x.parts)}"><p class="s">Les quantités des produits sont alors pour toute la recette.</p></details>`)
        + (x.id && !d && !vide ? `<button type="button" class="large" data-fi="inv">Noter des invendus</button>` : '') + pied(x, vide ? plus : '<button class="p large">Enregistrer</button>') + '</form>';
    };
    /* les produits déjà connus, ceux du stock d'abord ; un nom tapé qui n'existe pas encore peut servir quand même */
    const connus = q => { const s = S(), C = new Map(); for (const l of s.lots) C.set(net(l.n), l.n); for (const c of Object.values(s.cat)) if (!C.has(net(c.n))) C.set(net(c.n), c.n); return [...C.values()].filter(n => !q || e.dans(n, q)).sort((a, b) => a.localeCompare(b)); };
    const trouves = x => { const q = net(x.q0 || ''), L = connus(q).filter(n => !x.L.some(l => net(l.n) == net(n))), exact = L.some(n => net(n) == q) || x.L.some(l => net(l.n) == q);
      return (L.length ? `<ul class="menu ing">${L.slice(0, 40).map(n => { const p = prix(S(), { n }); return `<li><button type="button" data-fi="n" data-n="${esc(n)}"><span><strong>${esc(n)}</strong></span><em>${p == null ? '' : eur(p)}</em>${ic(I.go)}</button></li>`; }).join('')}</ul>` : q ? '' : '<p class="s">Ton stock est vide. Écris le nom du produit au-dessus.</p>') + (q && !exact ? `<button type="button" class="large" data-fi="n" data-n="${esc((x.q0 || '').trim())}">Ajouter « ${esc((x.q0 || '').trim())} »</button>` : ''); };
    const choix = x => h2('Que mets-tu dedans ?', 'Touche un produit, ou écris son nom.') + `<div class="form"><input id="gq" data-x="q0" type="search" maxlength="80" autocomplete="off" placeholder="Chercher un produit" aria-label="Chercher un produit" value="${esc(x.q0 || '')}"></div><div id="fit">${trouves(x)}</div><button type="button" class="t large" data-fi="page">Retour</button>`;
    const QT = { g: 'Combien de grammes ?', ml: 'Combien de millilitres ?', p: 'Combien de pièces ?', u: 'Combien d’unités ?' }, FA = { g: 'En grammes', ml: 'En millilitres', p: 'À la pièce', u: 'À l’unité' };
    const soit = x => { const l = x.l, q = lis(l.q) * (PU[l.m] || 1), p = mt(l.p), y = q && p != null ? part({ ...l, q }, lis(x.parts) || 1) : null; return y == null ? '' : `Soit ${eur(c2(p * y))} par ${W().x}.`; };
    const quantite = x => { const l = x.l, w = W(), plusieurs = lis(x.parts) > 1;
      return h2(l.n) + `<form class="form" id="gf"><label>Tu comptes comment ?</label><div class="sug">${facons(l.n).map(m => `<button type="button" data-fi="m" data-m2="${m}" aria-pressed="${l.m == m}">${m == 'f' ? `${maj(boite(l.n))} fait plusieurs ${w.x}s` : FA[m]}</button>`).join('')}</div>
        <label for="gk2">${l.m == 'f' ? `${maj(boite(l.n))} fait combien de ${w.x}s ?` : QT[l.m]}${plusieurs && l.m != 'f' ? ' <span class="s">(pour toute la recette)</span>' : ''}</label><input id="gk2" data-l="q" inputmode="decimal" maxlength="8" autocomplete="off" placeholder="${{ g: 'Ex. : 80', ml: 'Ex. : 30', f: 'Ex. : 20' }[l.m] || 'Ex. : 1'}" value="${esc(l.q)}">
        <label for="gp2">${contenant(l.n) ? `Prix d’achat <span class="s">(${contenant(l.n)})</span>` : 'Prix d’achat à l’unité'}</label><input id="gp2" data-l="p" inputmode="decimal" maxlength="9" autocomplete="off" placeholder="Ex. : 2,80 €" value="${esc(l.p)}"><p class="s" id="fiq" aria-live="polite">${soit(x)}</p><p class="e" role="alert">${esc(e.cur().err || '')}</p><button class="p large">${x.li == null ? 'Ajouter' : 'Enregistrer'}</button><div class="bas">${x.li == null ? '' : '<button type="button" class="t x" data-fi="ote">Enlever</button>'}<button type="button" class="t" data-fi="page">Retour</button></div></form>`; };
    const morceau = x => { const l = x.l; return h2(x.li == null ? 'Un morceau' : l.n) + `<form class="form" id="gf"><label for="gk2">Son nom</label><input id="gk2" data-l="n" maxlength="60" autocomplete="off" autocapitalize="sentences" placeholder="Ex. : rôti" value="${esc(l.n)}"><div class="fg2"><div><label for="gq2">Poids (kg)</label><input id="gq2" data-l="q" inputmode="decimal" maxlength="9" autocomplete="off" placeholder="Ex. : 1,8" value="${esc(l.q)}"></div><div><label for="gv2">Prix de vente au kilo</label><input id="gv2" data-l="v" inputmode="decimal" maxlength="9" autocomplete="off" placeholder="Ex. : 24,90" value="${esc(l.v)}"></div></div><p class="s">Os, gras et parures ne se vendent pas ? Ne les mets pas : c’est ta perte.</p><p class="e" role="alert">${esc(e.cur().err || '')}</p><button class="p large">${x.li == null ? 'Ajouter' : 'Enregistrer'}</button><div class="bas">${x.li == null ? '' : '<button type="button" class="t x" data-fi="ote">Enlever</button>'}<button type="button" class="t" data-fi="page">Retour</button></div></form>`; };
    const perdu = x => { const c = cout(S(), lu(x)).c, q = lis(x.iq) || 0; return c == null ? 'Sans le prix de tous les produits, je note seulement le nombre.' : `Soit ${eur(c2(c * q))} de produits.`; };
    const invendus = x => h2('Combien d’invendus ?', esc(x.n0)) + `<form class="form" id="gf"><input id="gm" class="mont" data-x="iq" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="Nombre d’invendus" placeholder="0" value="${esc(x.iq || '')}"><p class="s" id="fip" aria-live="polite">${perdu(x)}</p><p class="e" role="alert"></p><button class="p large">Noter comme jetés</button><div class="bas"><button type="button" class="t" data-fi="page">Retour</button></div></form>`;
    /* les fabrications connues, puis ce qu'il a déjà noté à la main : un nom et un nombre suffisent, même sans fiche */
    const libres = () => { const s = S(), V = new Map(); for (const h of s.hist) if (h.k == 'jet' && h.r == 'invendu' && h.n && !s.fic.some(f => f.k != 'd' && net(f.n) == net(h.n))) V.set(net(h.n), h.n); return [...V.values()].slice(-12).sort((a, b) => a.localeCompare(b)); };
    const ligneV = (a, n, m) => `<li><button type="button" ${a}><span><strong>${esc(n)}</strong></span><em>${m}</em>${ic(I.go)}</button></li>`;
    const libre = x => h2('Un invendu', 'Son nom et le nombre, c’est tout.') + `<form class="form" id="gf"><label for="gn">C’est quoi ?</label><input id="gn" data-x="n" maxlength="60" autocomplete="off" autocapitalize="sentences" placeholder="${W()?.ph || ''}" value="${esc(x.n || '')}"><label for="gm">Combien ?</label><input id="gm" class="mont" data-x="iq" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="0" value="${esc(x.iq || '')}"><p class="e" role="alert"></p><button class="p large">Noter comme jetés</button><div class="bas">${invendables() ? '<button type="button" class="t" data-fi="page">Retour</button>' : '<button type="button" class="t" data-z="non">Annuler</button>'}</div></form>`;
    const invendables = () => S().fic.some(f => f.k != 'd') || libres().length > 0;
    const qui = () => h2('Lequel est invendu ?') + `<ul class="menu ing">${plats(S()).sort((a, b) => a.n.localeCompare(b.n)).map(p => ligneV(`data-fi="qui" data-k="${p.id}"`, p.n, p.c == null ? '' : eur(p.c))).join('')}${libres().map(n => ligneV(`data-fi="lib" data-n="${esc(n)}"`, n, '')).join('')}</ul><button type="button" class="large" data-fi="lib" data-n="">Autre chose</button><button type="button" class="t large" data-z="non">Annuler</button>`;
    const panneau = x => ({ choix, quantite, morceau, invendus, qui, libre }[x.vue] || page)(x);

    const ouvre = (i, o = {}) => { if (o.qui) return { vue: invendables() ? 'qui' : 'libre', direct: 1, k: 'p', L: [] }; const f = (S().fic || []).find(y => y.id == i); if (!f) return { k: genre(S()) == 'dec' ? 'd' : 'p', n: o.n || '', v: '', parts: '', b: '', a: '', L: [] }; return { ...f, n0: f.n, v: E2(f.v), parts: f.parts > 1 ? String(f.parts) : '', b: N(f.b), a: E2(f.a), L: f.L.map(l => ({ ...l })) }; };
    const faux = t => { const p = e.sh.querySelector('.e'); p.textContent = t; p.scrollIntoView({ block: 'nearest' }); };
    // d'une petite page à l'autre, le panneau reste ouvert ; on repart en haut, et le champ à remplir est prêt
    const va = (vue, champ) => { cur().vue = vue; e.cur().err = ''; e.fill(); const c = champ && $(champ); if (c) c.focus({ preventScroll: true }); else $('st')?.focus({ preventScroll: true }); };
    const entre = (x, n, i) => { const l = i == null ? { n, m: propose(S(), n), q: '', p: '' } : { ...x.L[i] }; x.li = i; x.l = { ...l, q: i == null ? (l.m == 'u' ? '1' : '') : N(Math.round(l.q / (PU[l.m] || 1) * 100) / 100), p: E2(prix(S(), l)) }; va('quantite', 'gk2'); };
    const clic = b => {
      const d = b.dataset, x = cur(); if (d.z == 'non') return e.close(); const f = d.fi; if (!f) return;
      if (f == 'qui') { Object.assign(x, ouvre(+d.k), { direct: 1 }); x.iq = ''; return va('invendus', 'gm'); }
      if (f == 'lib') { x.id = null; x.n = d.n || ''; x.iq = ''; return va('libre', d.n ? 'gm' : 'gn'); }
      if (f == 'page') return x.direct ? va('qui') : va(''); if (f == 'plus') { if (x.k == 'd') { x.li = null; x.l = { n: '', q: '', v: '' }; return va('morceau', 'gk2'); } x.q0 = ''; return va('choix'); }
      if (f == 'n') return entre(x, connus('').find(n => net(n) == net(d.n)) || d.n[0].toUpperCase() + d.n.slice(1)); if (f == 'l') { const i = +d.k; if (x.k != 'd') return entre(x, '', i); x.li = i; x.l = { ...x.L[i], q: N(x.L[i].q), v: E2(x.L[i].v) }; return va('morceau', 'gq2'); }
      if (f == 'm') { if (x.l.m != d.m2) { x.l.m = d.m2; x.l.q = d.m2 == 'u' ? '1' : ''; } return va('quantite', 'gk2'); }
      if (f == 'ote') { x.L.splice(x.li, 1); return va(''); } if (f == 'inv') { x.iq = ''; return va('invendus', 'gm'); }
      if (f == 'sup') { const u = e.snap(), s = S(); s.fic = s.fic.filter(y => y.id != x.id); e.close(); e.draw(); toast('Supprimé', u); }
    };
    const saisie = t => { const x = cur(), k = t.dataset.x, l = t.dataset.l; if (l) { x.l[l] = t.value; if ($('fiq')) $('fiq').textContent = soit(x); return; } if (!k) return; x[k] = t.value; if (k == 'q0') $('fit').innerHTML = trouves(x); else if (k == 'iq') { if ($('fip')) $('fip').textContent = perdu(x); } else if (k != 'n') { $('fis').innerHTML = somme(x); } };
    /* le prix tapé ici est le vrai prix du produit : il vaut aussi pour le stock */
    const valider = () => {
      const x = cur(), s = S();
      if (x.vue == 'quantite') { const l = x.l, q = lis(l.q) * (PU[l.m] || 1), brut = String(l.p).trim(), p = brut ? mt(l.p) : null; if (!q) return faux('Écris un nombre, par exemple ' + ({ g: '80', ml: '30', f: '20' }[l.m] || '1') + '.'); if (brut && p == null) return faux('Le prix n’est pas clair. Écris par exemple 2,80.'); const k = net(l.n), su = s.cat[k] || s.lots.some(y => net(y.n) == k), y = { m: l.m, n: l.n, ...(!su && p ? { p } : {}), q };
        if (su && p != null && p !== prix(s, y)) { const u = e.snap(); for (const z of s.lots) if (net(z.n) == k) z.p = p; if (s.cat[k]) s.cat[k].p = p; e.save(); toast('Prix changé aussi dans ton stock', u); }
        if (x.li == null) x.L.push(y); else x.L[x.li] = y; return va(''); }
      if (x.vue == 'morceau') { const l = x.l, n = l.n.trim(), q = lis(l.q), v = String(l.v).trim() ? mt(l.v) : null; if (!n) return faux('Il manque son nom.'); if (!q) return faux('Écris son poids en kilos, par exemple 1,8.'); if (String(l.v).trim() && v == null) return faux('Le prix n’est pas clair. Écris par exemple 24,90.'); const y = { n, q, v }; if (x.li == null) x.L.push(y); else x.L[x.li] = y; return va(''); }
      if (x.vue == 'libre') { const n = String(x.n || '').trim(), q = lis(x.iq); if (!n) return faux('Écris son nom, par exemple baguette.'); if (!q || q % 1) return faux('Écris un nombre, par exemple 3.'); const u = e.snap(), j = n[0].toUpperCase() + n.slice(1); e.note('jet', j, q, null, 0, { r: 'invendu' }); e.close(); e.draw(); return toast(pl(q, 'invendu') + ' : ' + j, u); }
      if (x.vue == 'invendus') { const q = lis(x.iq); if (!q || q % 1) return faux('Écris un nombre, par exemple 3.'); const u = e.snap(), f = s.fic.find(y => y.id == x.id); e.note('jet', f.n, q, cout(s, f).c, 0, { r: 'invendu' }); e.close(); e.draw(); return toast(pl(q, 'invendu') + ' : ' + f.n, u); }
      if (x.vue) return; const f = lu(x); if (!f.L.length) { x.q0 = ''; return clic({ dataset: { fi: 'plus' } }); }
      if (!f.n) return faux(x.k == 'd' ? 'Il manque le nom de la pièce.' : 'Il manque son nom.'); if (s.fic.some(y => y.id != f.id && y.k == f.k && net(y.n) == net(f.n))) return faux('Ce nom existe déjà. Choisis-en un autre.');
      if (x.k == 'd') { if (!f.b) return faux('Écris le poids acheté en kilos, par exemple 5.'); if (!f.a) return faux('Écris le prix payé, par exemple 55.'); if (decoupe(f).trop) return faux('Les morceaux pèsent plus que la pièce achetée. Vérifie les poids.'); } else if (String(x.v).trim() && f.v == null) return faux('Le prix de vente n’est pas clair. Écris par exemple 8,50.');
      const u = e.snap(), y = { ...f, id: f.id || uid() }; if (f.id) s.fic = s.fic.map(z => z.id == f.id ? y : z); else s.fic.push(y);
      document.activeElement?.blur(); e.close(); e.draw(); const p = x.k == 'd' ? null : plat(s, y); toast(p?.gain != null ? `${y.n} : ${un(p.gain)} par vente` : 'C’est enregistré', u);
    };
    return { liste, panneau, ouvre, clic, saisie, valider };
  };

  return { format, part, propose, facons, prix, cout, plat, plats, hausse, decoupe, decoupes, propre, renomme, genre, mots, ecrans };
})();
if (typeof module != 'undefined') module.exports = Fiches;
