// Irbah en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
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
  const UN = { kg: ['g', 1000], g: ['g', 1], l: ['ml', 1000], cl: ['ml', 10], ml: ['ml', 1], oz: ['g', 28.35], lb: ['g', 453.6], 'fl oz': ['ml', 29.57], get pint() { return ['ml', Region.us ? 473 : 568]; } };
  const PU = { get g() { return Region.us ? 28.35 : 1; }, get ml() { return Region.us ? 29.57 : 1; } }; // ce que pèse une unité tapée à l'écran : le gramme et le millilitre ici, l'once aux États-Unis
  const format = n => {
    const t = net(n).replace(/(\d),(\d)/g, '$1.$2'), w = t.match(/(?:\b(\d{1,3})\s?[x×*]\s?)?(\d+(?:\.\d+)?)\s?(kg|g|ml|cl|l|fl oz|oz|lbs?|pints?)\b(?:\s?[x×*]\s?(\d{1,3})\b)?/);
    if (w) { const u = UN[w[3].replace(/s$/, '')], q = (w[1] || 1) * w[2] * u[1] * (w[4] || 1); return q > 0 ? { m: u[0], q } : null; }
    const p = t.match(/(?:^|[\s(])[x×*]\s?(\d{1,3})\b/) || t.match(/\b(?:lot|plateau|paquet|sachet|boite|carton|barquette|pack|tray|box|bag) (?:de|of) (\d{1,3})\b(?! ?%)/) || t.match(/\b(\d{1,3}) (?:tranches|pieces|oeufs|steaks|pains|parts|portions|buns|galettes|slices|eggs|wraps)\b/);
    return p && +p[1] > 1 ? { m: 'p', q: +p[1] } : null;
  };
  // (le français et l'anglais sont lus par la même règle : les deux versions partagent ce fichier)
  // un contenant sans contenance (« bac », « sachet ») : le plus simple est de dire combien de plats il fait
  const VRAC = [[/\b(bacs?|tubs?)\b/, 'a tub'], [/\b(sachets?|sacs?|bags?)\b/, 'a bag'], [/\b(bouteilles?|bottles?)\b/, 'a bottle'], [/\b(pots?|jars?)\b/, 'a jar'], [/\b(seaux?|bidons?|buckets?)\b/, 'a bucket'], [/\b(barquettes?|plateaux?|trays?)\b/, 'a tray'], [/\b(boites?|cans?|tins?)\b/, 'a tin'], [/\b(cartons?|box(?:es)?)\b/, 'a box'], [/\b(cagettes?|crates?)\b/, 'a crate'], [/\b(paquets?|packs?)\b/, 'a pack']];
  const contenant = n => VRAC.find(x => x[0].test(net(n)))?.[1];
  const propose = (S, n) => { const f = format(n); return f?.m == 'ml' && A.rayon(S, n) == 'Drinks' ? 'u' : f ? f.m : contenant(n) ? 'f' : 'u'; };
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
    plat: { t: 'My dishes', un: 'A dish', iv: 'An unsold dish', aj: 'Add a dish', s: 'What each dish costs you and makes you.', c: 'What it costs, what it brings in', v: ['What does your best dish cost you?', 'Pick the products that go into it. I work out its cost and what it makes you.'], ph: 'e.g. classic burger', x: 'dish' },
    fab: { t: 'My bakes', un: 'A bake', iv: 'An unsold bake', aj: 'Add a bake', s: 'What each bake costs you and makes you.', c: 'What it costs, what it brings in', v: ['What does a loaf cost you?', 'Pick the products that go into it. I work out its cost and what it makes you.'], ph: 'e.g. sourdough loaf', x: 'piece' },
    dec: { t: 'My cuts', un: 'A joint', aj: 'Add a joint', s: 'What you get from each piece, and what it brings in.', c: `What you can sell, and the true price per ${Region.KILO}`, v: ['You bought a piece: how much of it can you sell?', `Log what you paid and the cuts you get from it. I’ll work out the true price per ${Region.KILO}.`], ph: 'e.g. lamb shoulder' },
  };
  const genre = S => M.de(S.a.type).fiche || '', mots = S => MOTS[genre(S)] || null;

  /* ---------- Écrans ---------- */
  const ecrans = e => {
    const { $, esc, eur, pl, ic, I, uid, toast } = e, S = () => e.S(), W = () => mots(S()), cur = () => e.cur().x, N = v => (v || v === 0 ? String(v) : ''), E2 = v => !v ? '' : Number.isInteger(v) ? String(v) : v.toFixed(2), pc = v => v + '%';
    const maj = t => t[0].toUpperCase() + t.slice(1), boite = n => contenant(n) || 'a pack';
    const lis = (v, max = 1e5) => { const t = String(v ?? '').replace(/[\s\u00a0\u202f]/g, '').replace(',', '.'); return /^\d{1,6}(\.\d{1,3})?$/.test(t) && +t > 0 && +t < max ? +t : null; }, mt = v => A.montant(v);
    const gramme = (m, q) => Region.us ? N(Math.round(q / PU[m] * 10) / 10) + (m == 'g' ? ' oz' : ' fl oz') : m == 'g' ? (q >= 1000 ? N(q / 1000) + ' kg' : N(q) + ' g') : q >= 1000 ? N(q / 1000) + ' L' : N(q) + ' ml';
    const dose = l => l.m == 'f' ? `${maj(boite(l.n))} for ${pl(l.q, W().x)}` : l.m == 'p' ? pl(l.q, 'piece') : l.m == 'u' ? `${N(l.q)} unit${l.q >= 2 ? 's' : ''}` : gramme(l.m, l.q);
    const h2 = (t, p = '') => `<h2 id="st" tabindex="-1">${esc(t)}</h2>${p ? `<p class="s">${p}</p>` : ''}`;
    const tab = L => `<ul class="fic">${L.map(([t, m, g]) => `<li><span>${t}</span><b${g ? ` class="${g}"` : ''}>${m}</b></li>`).join('')}</ul>`;
    const cible = () => M.de(S().a.type).cible, teinte = p => !cible() ? '' : p < 35 ? 'g' : p <= 40 ? 'o' : 'r';
    const un = v => v < 0 ? '−\u00a0' + eur(-v) : '+\u00a0' + eur(v);

    const liste = () => {
      const s = S(), w = W(); e.titre(w.t, w.s, 'Report');
      const L = (s.fic || []).filter(f => (f.k == 'd') == (genre(s) == 'dec')); if (!L.length) return `<div class="centre">${e.vide('thinking', w.v[0], w.v[1], '')}<button class="p large" data-g="fic">${w.aj}</button></div>`;
      const cta = `<button class="p large" data-g="fic">${w.aj}</button>`, li = (x, t, m, cl) => `<li><button data-g="fic" data-i="${x.id}"><span><strong>${esc(x.n)}</strong><span class="s">${t}</span></span><em class="${cl}">${m}</em>${ic(I.go)}</button></li>`;
      if (genre(s) == 'dec') { const D = decoupes(s), O = D.filter(x => x.taux != null), R = D.filter(x => x.taux == null);
        return (O.length ? `<h3>From lowest to highest</h3><ul>${O.map(x => li(x, `<span class="nw">${pc(x.rend)} to sell,</span> <span class="nw">${eur(x.kilo)} per ${Region.KILO}</span>`, `${un(x.gain)}${x.gain < 0 ? '' : `<span class="s">${pc(x.taux)} margin</span>`}`, x.gain < 0 ? 'r' : 'g')).join('')}</ul>` : '') + (R.length ? `<h3>To fill in</h3><ul>${R.map(x => li(x, x.kilo == null ? 'A weight or a price is missing' : `True price: ${eur(x.kilo)} per ${Region.KILO}`, 'Fill in', '')).join('')}</ul>` : '') + cta; }
      const P = plats(s), O = P.filter(x => x.pct != null), R = P.filter(x => x.pct == null);
      return (O.length ? `<h3>From the one that brings in least to the best</h3><ul>${O.map(x => li(x, `<span class="nw">Costs ${eur(x.c)},</span> <span class="nw">sold at ${eur(x.v)}</span>`, `${un(x.gain)}<span class="s">${pc(x.pct)} of the price</span>`, teinte(x.pct) || (x.gain < 0 ? 'r' : ''))).join('')}</ul>` : '')
        + (R.length ? `<h3>To fill in</h3><ul>${R.map(x => li(x, x.sans.length ? 'Price missing: ' + esc(x.sans[0]) : x.c == null ? 'Nothing in it yet' : `Costs you ${eur(x.c)}, no selling price`, 'Fill in', '')).join('')}</ul>` : '')
        + cta + `<p class="s cmp">${cible() ? 'In food service, people often aim for under 35% of the price. ' : ''}Only products are counted, not staff, rent or energy.</p>`;
    };

    /* --- Le panneau : une page principale, et trois petites pages qui reviennent à elle --- */
    const lu = x => ({ id: x.id, k: x.k, n: String(x.n || '').trim(), L: x.L, ...(x.k == 'd' ? { b: lis(x.b), a: mt(x.a) } : { v: mt(x.v), parts: lis(x.parts) || 1 }) });
    const somme = x => {
      if (!x.L.length) return '';
      if (x.k == 'd') { const d = decoupe(lu(x)); return d.trop ? '<p class="o">The cuts weigh more than the joint you bought. Check the weights.</p>' : d.kilo == null ? '<p class="s">The joint’s weight or price is missing.</p>' : tab([['You can sell', pc(d.rend)], ...(d.perte ? [['Lost in cutting', N(d.perte) + ` ${Region.KG}`]] : []), [`True price per ${Region.KILO}`, eur(d.kilo)], ...(d.gain != null ? [['If you sell it all', eur(d.vente)], ['You make', un(d.gain) + (d.gain < 0 ? '' : `<span class="s">${pc(d.taux)} margin</span>`), d.gain < 0 ? 'r' : 'g']] : [])]) + (d.sans.length ? `<p class="s">Add a price per ${Region.KILO} to each cut to see what you make.</p>` : d.rend < 50 ? `<p class="o">${N(d.perte)} ${Region.KG} not accounted for yet. Any cuts missing?</p>` : ''); }
      const f = lu(x), p = plat(S(), f), h = hausse(S(), f);
      if (p.sans.length) return `<p class="o">Price missing: ${esc(p.sans.join(', '))}.</p>`;
      return tab([['It costs you', eur(p.c)], ...(p.gain != null ? [['It makes you', un(p.gain), p.gain < 0 ? 'r' : 'g'], ['Products’ share of the price', pc(p.pct), teinte(p.pct)]] : [])])
        + (p.v == null ? '<p class="s">Add its selling price to see what it makes you.</p>' : '') + (p.mini ? `<p>To get back under ${cible()}%, sell it for at least <b>${eur(p.mini)}</b>.</p>` : '') + (h ? `<p class="s">Since the last price rise on ${esc(h.n)}, it costs you ${eur(h.m)} more.</p>` : '') + (S().tva ? `<p class="s">${Region.Taxe} taken out, at your rates.</p>` : '');
    };
    const pied = (x, t) => `<p class="e" role="alert">${esc(e.cur().err || '')}</p>${t}<div class="bas">${x.id ? '<button type="button" class="t x" data-fi="sup">Delete</button>' : ''}<button type="button" class="t" data-z="non">Cancel</button></div>`;
    const rangs = x => x.L.length ? `<ul class="menu ing">${x.L.map((l, i) => { const c = x.k == 'd' ? null : cout(S(), { ...lu(x), L: [l] }).L[0].c; return `<li><button type="button" data-fi="l" data-k="${i}"><span><strong>${esc(l.n)}</strong><span class="s">${x.k == 'd' ? N(l.q) + ` ${Region.KG}` + (l.v ? `, sold at ${eur(l.v)} per ${Region.KILO}` : '') : dose(l)}</span></span><em>${x.k == 'd' ? '' : c == null ? '<span class="o">Price?</span>' : eur(c2(c))}</em>${ic(I.go)}</button></li>`; }).join('')}</ul>` : '';
    const page = x => {
      const w = W(), d = x.k == 'd', vide = !x.L.length, plus = `<button type="button" class="large${vide ? ' p' : ''}" data-fi="plus">${d ? 'Add a cut' : vide ? 'Pick the products' : 'Add a product'}</button>`;
      return h2(x.id ? x.n0 : w.un) + `<div id="fis">${somme(x)}</div><form class="form" id="gf"><label for="gn">${d ? 'The joint' : 'Its name'}</label><input id="gn" data-x="n" maxlength="60" autocomplete="off" autocapitalize="sentences" placeholder="${w.ph}" value="${esc(x.n)}">`
        + (d ? `<div class="fg2"><div><label for="gb">Weight bought (${Region.KG})</label><input id="gb" data-x="b" inputmode="decimal" maxlength="9" autocomplete="off" placeholder="e.g. 5" value="${esc(x.b)}"></div><div><label for="ga">Price paid (${Region.sym})</label><input id="ga" data-x="a" inputmode="decimal" maxlength="9" autocomplete="off" placeholder="e.g. 55" value="${esc(x.a)}"></div></div>`
          : `<label for="gv">Selling price <span class="s">(what the customer pays)</span></label><input id="gv" data-x="v" inputmode="decimal" maxlength="9" autocomplete="off" placeholder="e.g. ${Region.px('8.50')}" value="${esc(x.v)}">`)
        + (vide ? '' : `<h3>${d ? 'What you get from it' : 'What goes into it'}</h3>`) + rangs(x) + (vide ? '' : plus)
        + (d ? '' : `<details ${x.parts && x.parts != '1' || genre(S()) == 'fab' ? 'open' : ''}><summary>The recipe makes several</summary><label for="gr2">How many in total?</label><input id="gr2" data-x="parts" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="1" value="${esc(x.parts)}"><p class="s">Product amounts are then for the whole batch.</p></details>`)
        + (x.id && !d && !vide ? `<button type="button" class="large" data-fi="inv">Log unsold ones</button>` : '') + pied(x, vide ? plus : '<button class="p large">Save</button>') + '</form>';
    };
    /* les produits déjà connus, ceux du stock d'abord ; un nom tapé qui n'existe pas encore peut servir quand même */
    const connus = q => { const s = S(), C = new Map(); for (const l of s.lots) C.set(net(l.n), l.n); for (const c of Object.values(s.cat)) if (!C.has(net(c.n))) C.set(net(c.n), c.n); return [...C.values()].filter(n => !q || e.dans(n, q)).sort((a, b) => a.localeCompare(b)); };
    const trouves = x => { const q = net(x.q0 || ''), L = connus(q).filter(n => !x.L.some(l => net(l.n) == net(n))), exact = L.some(n => net(n) == q) || x.L.some(l => net(l.n) == q);
      return (L.length ? `<ul class="menu ing">${L.slice(0, 40).map(n => { const p = prix(S(), { n }); return `<li><button type="button" data-fi="n" data-n="${esc(n)}"><span><strong>${esc(n)}</strong></span><em>${p == null ? '' : eur(p)}</em>${ic(I.go)}</button></li>`; }).join('')}</ul>` : q ? '' : '<p class="s">Your stock is empty. Type the product’s name above.</p>') + (q && !exact ? `<button type="button" class="large" data-fi="n" data-n="${esc((x.q0 || '').trim())}">Add “${esc((x.q0 || '').trim())}”</button>` : ''); };
    const choix = x => h2('What goes into it?', 'Tap a product, or type its name.') + `<div class="form"><input id="gq" data-x="q0" type="search" maxlength="80" autocomplete="off" placeholder="Search for a product" aria-label="Search for a product" value="${esc(x.q0 || '')}"></div><div id="fit">${trouves(x)}</div><button type="button" class="t large" data-fi="page">Back</button>`;
    const QT = { get g() { return Region.us ? 'How many ounces?' : 'How many grams?'; }, get ml() { return Region.us ? 'How many fluid ounces?' : 'How many millilitres?'; }, p: 'How many pieces?', u: 'How many units?' }, FA = { get g() { return Region.us ? 'In ounces' : 'In grams'; }, get ml() { return Region.us ? 'In fluid ounces' : 'In millilitres'; }, p: 'By the piece', u: 'By the unit' };
    const soit = x => { const l = x.l, q = lis(l.q) * (PU[l.m] || 1), p = mt(l.p), y = q && p != null ? part({ ...l, q }, lis(x.parts) || 1) : null; return y == null ? '' : `That’s ${eur(c2(p * y))} per ${W().x}.`; };
    const quantite = x => { const l = x.l, w = W(), plusieurs = lis(x.parts) > 1;
      return h2(l.n) + `<form class="form" id="gf"><label>How do you count it?</label><div class="sug">${facons(l.n).map(m => `<button type="button" data-fi="m" data-m2="${m}" aria-pressed="${l.m == m}">${m == 'f' ? `${maj(boite(l.n))} makes more than one` : FA[m]}</button>`).join('')}</div>
        <label for="gk2">${l.m == 'f' ? `${maj(boite(l.n))} makes how many?` : QT[l.m]}${plusieurs && l.m != 'f' ? ' <span class="s">(for the whole batch)</span>' : ''}</label><input id="gk2" data-l="q" inputmode="decimal" maxlength="8" autocomplete="off" placeholder="${{ g: 'e.g. ' + (Region.us ? 3 : 80), ml: 'e.g. ' + (Region.us ? 1 : 30), f: 'e.g. 20' }[l.m] || 'e.g. 1'}" value="${esc(l.q)}">
        <label for="gp2">${contenant(l.n) ? `Cost price <span class="s">(${contenant(l.n)})</span>` : 'Cost price per item'}</label><input id="gp2" data-l="p" inputmode="decimal" maxlength="9" autocomplete="off" placeholder="e.g. ${Region.px('2.80')}" value="${esc(l.p)}"><p class="s" id="fiq" aria-live="polite">${soit(x)}</p><p class="e" role="alert">${esc(e.cur().err || '')}</p><button class="p large">${x.li == null ? 'Add' : 'Save'}</button><div class="bas">${x.li == null ? '' : '<button type="button" class="t x" data-fi="ote">Remove</button>'}<button type="button" class="t" data-fi="page">Back</button></div></form>`; };
    const morceau = x => { const l = x.l; return h2(x.li == null ? 'A cut' : l.n) + `<form class="form" id="gf"><label for="gk2">Its name</label><input id="gk2" data-l="n" maxlength="60" autocomplete="off" autocapitalize="sentences" placeholder="e.g. roasting joint" value="${esc(l.n)}"><div class="fg2"><div><label for="gq2">Weight (${Region.KG})</label><input id="gq2" data-l="q" inputmode="decimal" maxlength="9" autocomplete="off" placeholder="e.g. 1.8" value="${esc(l.q)}"></div><div><label for="gv2">Selling price per ${Region.KILO}</label><input id="gv2" data-l="v" inputmode="decimal" maxlength="9" autocomplete="off" placeholder="e.g. 24.90" value="${esc(l.v)}"></div></div><p class="s">Bones, fat and trimmings don’t sell? Leave them out: that’s your loss.</p><p class="e" role="alert">${esc(e.cur().err || '')}</p><button class="p large">${x.li == null ? 'Add' : 'Save'}</button><div class="bas">${x.li == null ? '' : '<button type="button" class="t x" data-fi="ote">Remove</button>'}<button type="button" class="t" data-fi="page">Back</button></div></form>`; };
    const perdu = x => { const c = cout(S(), lu(x)).c, q = lis(x.iq) || 0; return c == null ? 'Without a price for every product, I only log the number.' : `That’s ${eur(c2(c * q))} of products.`; };
    const invendus = x => h2('How many unsold?', esc(x.n0)) + `<form class="form" id="gf"><input id="gm" class="mont" data-x="iq" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="Number unsold" placeholder="0" value="${esc(x.iq || '')}"><p class="s" id="fip" aria-live="polite">${perdu(x)}</p><p class="e" role="alert"></p><button class="p large">Log as thrown away</button><div class="bas"><button type="button" class="t" data-fi="page">Back</button></div></form>`;
    /* les fabrications connues, puis ce qu'il a déjà noté à la main : un nom et un nombre suffisent, même sans fiche */
    const libres = () => { const s = S(), V = new Map(); for (const h of s.hist) if (h.k == 'jet' && h.r == 'invendu' && h.n && !s.fic.some(f => f.k != 'd' && net(f.n) == net(h.n))) V.set(net(h.n), h.n); return [...V.values()].slice(-12).sort((a, b) => a.localeCompare(b)); };
    const ligneV = (a, n, m) => `<li><button type="button" ${a}><span><strong>${esc(n)}</strong></span><em>${m}</em>${ic(I.go)}</button></li>`;
    const libre = x => h2('One unsold item', 'Its name and how many, that’s all.') + `<form class="form" id="gf"><label for="gn">What is it?</label><input id="gn" data-x="n" maxlength="60" autocomplete="off" autocapitalize="sentences" placeholder="${W()?.ph || ''}" value="${esc(x.n || '')}"><label for="gm">How many?</label><input id="gm" class="mont" data-x="iq" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="0" value="${esc(x.iq || '')}"><p class="e" role="alert"></p><button class="p large">Log as thrown away</button><div class="bas">${invendables() ? '<button type="button" class="t" data-fi="page">Back</button>' : '<button type="button" class="t" data-z="non">Cancel</button>'}</div></form>`;
    const invendables = () => S().fic.some(f => f.k != 'd') || libres().length > 0;
    const qui = () => h2('Which one is unsold?') + `<ul class="menu ing">${plats(S()).sort((a, b) => a.n.localeCompare(b.n)).map(p => ligneV(`data-fi="qui" data-k="${p.id}"`, p.n, p.c == null ? '' : eur(p.c))).join('')}${libres().map(n => ligneV(`data-fi="lib" data-n="${esc(n)}"`, n, '')).join('')}</ul><button type="button" class="large" data-fi="lib" data-n="">Something else</button><button type="button" class="t large" data-z="non">Cancel</button>`;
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
      if (f == 'sup') { const u = e.snap(), s = S(); s.fic = s.fic.filter(y => y.id != x.id); e.close(); e.draw(); toast('Deleted', u); }
    };
    const saisie = t => { const x = cur(), k = t.dataset.x, l = t.dataset.l; if (l) { x.l[l] = t.value; if ($('fiq')) $('fiq').textContent = soit(x); return; } if (!k) return; x[k] = t.value; if (k == 'q0') $('fit').innerHTML = trouves(x); else if (k == 'iq') { if ($('fip')) $('fip').textContent = perdu(x); } else if (k != 'n') { $('fis').innerHTML = somme(x); } };
    /* le prix tapé ici est le vrai prix du produit : il vaut aussi pour le stock */
    const valider = () => {
      const x = cur(), s = S();
      if (x.vue == 'quantite') { const l = x.l, q = lis(l.q) * (PU[l.m] || 1), brut = String(l.p).trim(), p = brut ? mt(l.p) : null; if (!q) return faux('Type a number, for example ' + ({ g: Region.us ? '3' : '80', ml: Region.us ? '1' : '30', f: '20' }[l.m] || '1') + '.'); if (brut && p == null) return faux('That price isn’t clear. Type 2.80, for example.'); const k = net(l.n), su = s.cat[k] || s.lots.some(y => net(y.n) == k), y = { m: l.m, n: l.n, ...(!su && p ? { p } : {}), q };
        if (su && p != null && p !== prix(s, y)) { const u = e.snap(); for (const z of s.lots) if (net(z.n) == k) z.p = p; if (s.cat[k]) s.cat[k].p = p; e.save(); toast('Price changed in your stock too', u); }
        if (x.li == null) x.L.push(y); else x.L[x.li] = y; return va(''); }
      if (x.vue == 'morceau') { const l = x.l, n = l.n.trim(), q = lis(l.q), v = String(l.v).trim() ? mt(l.v) : null; if (!n) return faux('The name is missing.'); if (!q) return faux(`Type its weight in ${Region.KILO}s, 1.8 for example.`); if (String(l.v).trim() && v == null) return faux('That price isn’t clear. Type 24.90, for example.'); const y = { n, q, v }; if (x.li == null) x.L.push(y); else x.L[x.li] = y; return va(''); }
      if (x.vue == 'libre') { const n = String(x.n || '').trim(), q = lis(x.iq); if (!n) return faux('Type its name, for example baguette.'); if (!q || q % 1) return faux('Type a number, 3 for example.'); const u = e.snap(), j = n[0].toUpperCase() + n.slice(1); e.note('jet', j, q, null, 0, { r: 'invendu' }); e.close(); e.draw(); return toast(pl(q, 'unsold') + ': ' + j, u); }
      if (x.vue == 'invendus') { const q = lis(x.iq); if (!q || q % 1) return faux('Type a number, 3 for example.'); const u = e.snap(), f = s.fic.find(y => y.id == x.id); e.note('jet', f.n, q, cout(s, f).c, 0, { r: 'invendu' }); e.close(); e.draw(); return toast(pl(q, 'unsold') + ': ' + f.n, u); }
      if (x.vue) return; const f = lu(x); if (!f.L.length) { x.q0 = ''; return clic({ dataset: { fi: 'plus' } }); }
      if (!f.n) return faux(x.k == 'd' ? 'The joint’s name is missing.' : 'The name is missing.'); if (s.fic.some(y => y.id != f.id && y.k == f.k && net(y.n) == net(f.n))) return faux('That name is already taken. Choose another one.');
      if (x.k == 'd') { if (!f.b) return faux(`Type the weight you bought in ${Region.KILO}s, 5 for example.`); if (!f.a) return faux('Type what you paid, 55 for example.'); if (decoupe(f).trop) return faux('The cuts weigh more than the joint you bought. Check the weights.'); } else if (String(x.v).trim() && f.v == null) return faux('That selling price isn’t clear. Type 8.50, for example.');
      const u = e.snap(), y = { ...f, id: f.id || uid() }; if (f.id) s.fic = s.fic.map(z => z.id == f.id ? y : z); else s.fic.push(y);
      document.activeElement?.blur(); e.close(); e.draw(); const p = x.k == 'd' ? null : plat(s, y); toast(p?.gain != null ? `${y.n}: ${un(p.gain)} per sale` : 'Saved', u);
    };
    return { liste, panneau, ouvre, clic, saisie, valider };
  };

  return { format, part, propose, facons, prix, cout, plat, plats, hausse, decoupe, decoupes, propre, renomme, genre, mots, ecrans };
})();
if (typeof module != 'undefined') module.exports = Fiches;
