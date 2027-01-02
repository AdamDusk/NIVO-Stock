// les commerces qu’Irbah connaît : chaque fiche est complète, les rayons tombent juste, et l'épicerie et le fast-food n'ont pas bougé
const M = require('../metiers.js'), A = require('../argent.js'), L = require('../ligne.js'), Savoir = require('../savoir.js'), Reponses = require('../reponses.js');
let n = 0, bad = 0;
const ok = (c, m, x) => { n++; if (!c) { bad++; console.log('RATÉ', m, x === undefined ? '' : JSON.stringify(x).slice(0, 300)); } };
const S = t => ({ a: { type: t }, ray: {} }), rayon = (t, p) => A.rayon(S(t), p), tous = Object.keys(M.noms);

ok(tous.length >= 10 && tous[0] == 'epi' && tous[1] == 'ff', 'dix commerces, les deux premiers en tête', tous);
ok(tous.every(t => /^[a-z]{2,10}$/.test(t)), 'des noms que la base accepte');
ok(new Set(Object.values(M.noms)).size == tous.length, 'pas deux fois le même nom');
ok(M.de('nimporte') === M.de('epi') && M.de(undefined) === M.de('epi') && M.de('constructor') === M.de('epi'), 'commerce inconnu : comme une épicerie, sans planter');
ok(A.rayons(S('epi')).join() == 'Boissons,Frais,Fruits et légumes,Épicerie,Surgelés,Hygiène et maison,Autre', 'épicerie : rayons inchangés');
ok(A.rayons(S('ff')).join() == 'Viandes,Frais,Légumes,Sauces,Pain,Surgelés,Boissons,Autre', 'fast-food : rayons inchangés');
ok(A.nomCat(S('epi'), 'viande') == 'Frais' && A.nomCat(S('ff'), 'viande') == 'Viandes' && A.nomCat(S('from'), 'viande') == 'Fromages', 'la case des produits frais porte le nom du métier');

for (const t of tous) {
  const m = M.de(t), R = m.rayons;
  ok(R.at(-1) == 'Autre' && new Set(R).size == R.length && R.length <= 11 && R.every(r => r.length <= 20), t + ' : rayons', R);
  ok(Object.values(m.range).every(r => R.includes(r)), t + ' : tout est rangé dans un rayon qui existe', m.range);
  ok(m.frais.length <= 18 && m.mot && m.ph && m.ph.length <= 22, t + ' : mots du métier');
  ok(m.cible === undefined || m.cuisine, t + ' : pas de repère de coût pour qui revend');
  // aucune durée de conservation écrite quelque part : c'est le commerçant qui fixe la date
  ok(!/\d+\s*(?:jour|heure|h\b|semaine)/i.test([m.main, m.compte, m.ph].join(' ')), t + ' : aucune durée inventée', m.main);
  const X = m.ex, j = X.map(x => x[2]);
  ok(X.length >= 6 && X.length <= 8 && new Set(X.map(x => x[0])).size == X.length, t + ' : exemples');
  ok(X.every(x => x[0].length <= 40 && ['DLC', 'DDM'].includes(x[1]) && Number.isInteger(x[2]) && x[3] > 0 && x[4] > 0), t + ' : exemples bien écrits', X);
  ok(X.some(x => x[1] == 'DLC' && x[2] < 0) && j.includes(0) && j.some(k => k > 0 && k <= 3) && j.some(k => k > 10), t + ' : les exemples montrent les quatre cas', j);
  ok(X.every(x => rayon(t, x[0]) != 'Autre'), t + ' : aucun exemple dans « Autre »', X.map(x => x[0]).filter(x => rayon(t, x) == 'Autre'));
  ok(new Set(X.map(x => rayon(t, x[0]))).size >= 3, t + ' : les exemples montrent plusieurs rayons');
}

// la version anglaise a les mêmes métiers, avec les mêmes réglages : seuls les mots changent
{ const V = require('vm'), X = { module: {} }; V.runInNewContext(require('fs').readFileSync(require('path').join(__dirname, 'anglais/ecrits/metiers.js'), 'utf8'), X); const N = X.module.exports; ok(Object.keys(N.noms).join() == tous.join(), 'anglais : les mêmes métiers');
  for (const t of tous) { const a = M.de(t), b = N.de(t); ok(Object.keys(a).sort().join() == Object.keys(b).sort().join(), t + ', anglais : rien d’oublié', [Object.keys(a).filter(k => !(k in b)), Object.keys(b).filter(k => !(k in a))]); ok(['ic', 'geste', 'rac', 'qte', 'voix', 'cuisine', 'fiche', 'vrac', 'cible'].every(k => JSON.stringify(a[k]) == JSON.stringify(b[k])), t + ', anglais : mêmes raccourcis, même carte'); ok(['lieu', 'vide', 'vite', 'jeter', 'reste', 'debut'].every(k => a[k] && b[k] && a[k] != b[k]), t + ', anglais : ses mots sont traduits'); } }

for (const [t, r, L] of [
  ['bouch', 'Bœuf et veau', 'Entrecôte|Steak haché 5%|Onglet|Osso buco|Escalope de veau|Bavette d’aloyau'], ['bouch', 'Volaille', 'Poulet fermier|Blanc de poulet|Magret de canard|Lapin'],
  ['bouch', 'Agneau', 'Gigot|Côtelettes d’agneau|Épaule d’agneau'], ['bouch', 'Porc', 'Rôti de porc|Échine|Filet mignon'], ['bouch', 'Préparations', 'Merguez|Brochettes de poulet|Saucisses de volaille|Viande hachée|Cordons bleus'],
  ['bouch', 'Charcuterie', 'Jambon cru|Pâté en croûte|Saucisson sec|Rillettes'], ['from', 'Fromages', 'Comté 18 mois|Brie de Meaux|Bûche de chèvre|Mozzarella|Bleu d’Auvergne'], ['from', 'Crèmerie', 'Fromage blanc|Beurre demi-sel|Yaourt nature|Œufs x12|Crème fraîche'],
  ['prim', 'Fruits', 'Pommes Golden|Bananes|Clémentines|Dattes'], ['prim', 'Légumes', 'Tomates grappe|Persil|Champignons|Pommes de terre'], ['prim', 'Fruits secs', 'Noix|Amandes grillées|Raisins secs|Pruneaux'],
  ['boul', 'Farine et épicerie', 'Farine T55|Levure|Sucre glace|Chocolat noir'], ['boul', 'Crèmerie', 'Beurre doux|Œufs x30|Lait entier'], ['boul', 'Garnitures', 'Jambon blanc|Mayonnaise|Emmental râpé'], ['boul', 'Pain et gâteaux', 'Croissants|Cookies|Tarte aux pommes'],
  ['cafe', 'Café et thé', 'Café en grains|Thé vert|Infusion verveine'], ['cafe', 'Boissons', 'Coca-Cola|Café glacé|Sirop de menthe|Jus de pomme'], ['cafe', 'Pain et gâteaux', 'Cookies|Muffins|Croissants'],
  ['resto', 'Poissons', 'Pavés de saumon|Filet de cabillaud|Crevettes'], ['resto', 'Viandes', 'Entrecôte|Magret|Gigot|Filets de poulet'], ['resto', 'Épicerie', 'Moutarde|Riz basmati|Huile d’olive'],
  ['trai', 'Plats préparés', 'Quiche lorraine|Taboulé|Pizza jambon|Salade de riz'], ['trai', 'Frais', 'Pâte à pizza|Mozzarella|Crème liquide'], ['aut', 'Frais', 'Yaourt|Poulet|Comté'], ['aut', 'Épicerie', 'Pâtes|Moutarde']])
  for (const p of L.split('|')) ok(rayon(t, p) == r, `${M.noms[t]} : ${p} → ${r}`, rayon(t, p));
{ const s = S('bouch'); s.ray[A.net('Merguez')] = 'Agneau'; ok(A.rayon(s, 'Merguez') == 'Agneau', 'le rayon choisi à la main gagne'); s.a.type = 'ff'; ok(A.rayon(s, 'Merguez') == 'Viandes', 'on change de commerce : un rayon qui n’existe plus est oublié, pas perdu'); s.a.type = 'bouch'; ok(A.rayon(s, 'Merguez') == 'Agneau', 'et il revient'); }

// la base en ligne : avant 05-commerces.sql elle ne reçoit jamais un mot qu'elle refuserait
const vide = t => ({ nid: 1000, done: 1, a: { nom: '', shop: 'Test', type: t, need: 'tout' }, lots: [], hist: [], out: [], buy: [], min: {}, cat: {}, codes: {}, rec: {}, dep: [], rep: [], fou: [], ach: [], cde: [], inv: [], ray: {}, pv: {}, tva: null, tk: {} });
for (const t of tous) {
  const s = L.prepare(vide(t)), a = L.aPartir(s, '2026-12-28').a; ok(['epi', 'ff'].includes(a.type) && (a.type == 'ff') == M.cuisine(t), t + ' : la base reçoit le plus proche', a);
  L.recu(s, { haut: {}, bas: {}, mv: [], a }); ok(!L.aPartir(s, '2026-12-28').a && L.metierAttend(s) == !['epi', 'ff'].includes(t), t + ' : rien ne tourne en rond');
  s.b5 = 1; const b = L.aPartir(s, '2026-12-28').a; ok(['epi', 'ff'].includes(t) ? !b : b.type == t, t + ' : la base accepte, le vrai métier part', b);
}
// sauvegarde relue
const lue = t => A.propre({ a: { type: t }, lots: [], hist: [] }, vide('epi')).a.type;
ok(tous.every(t => lue(t) == t) && lue('<b>') == 'epi' && lue('__proto__') == 'epi', 'une sauvegarde garde le métier, et rien d’autre');

// Léo parle le métier
const c = t => ({ type: M.noms[t], metier: M.de(t), produits: [{ id: 1, nom: 'Lait', mention: 'DLC', jours: 1, quantite: 4 }], racheter: [], bas: [] });
ok(/utilisée/.test(Savoir('comment noter ce qu’il reste', c('boul')).texte) && /litres de lait/.test(Savoir('comment noter ce qu’il reste', c('boul')).texte), 'Léo, boulangerie', Savoir('comment noter ce qu’il reste', c('boul')));
ok(/vendue/.test(Savoir('comment noter ce qu’il reste', c('bouch')).texte) && /poulets/.test(Savoir('comment noter ce qu’il reste', c('bouch')).texte), 'Léo, boucherie');
ok(/l’offre du jour/.test(Savoir('je veux faire une promo', c('cafe')).texte) && /le plat du jour/.test(Savoir('je veux faire une promo', c('resto')).texte) && /lot de deux/.test(Savoir('je veux faire une promo', c('prim')).texte), 'Léo, conseils de promo');
console.log(`${n} vérifications, ${bad} problème(s)`); process.exit(bad ? 1 : 0);
