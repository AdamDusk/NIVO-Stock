// la carte du jour : chaque métier a la sienne, tout vient du stock et des fiches, et un produit dont la date limite est passée n'est jamais proposé
const G = require('../geste.js'), M = require('../metiers.js'), E = require('../demo.js'), A = require('../argent.js');
let n = 0, bad = 0;
const ok = (c, m, x) => { n++; if (!c) { bad++; console.log('RATÉ', m, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } };
const J = '2026-12-27', d = k => A.plus(J, k), tous = Object.keys(M.noms);
const S = (type, o = {}) => ({ a: { type }, lots: [], hist: [], out: [], fic: [], ray: {}, inv: [], ...o, ...(o.lots ? { lots: o.lots.map(([n, t, e, q, x], i) => ({ id: i + 1, n, t, e: d(e), q, p: 1, ...x })) } : {}) });
const noms = g => g.L.map(x => x.n), file = g => (g.file || []).map(l => l.n);

// 1. chaque métier a son accueil
const cartes = tous.map(t => G.du(S(t), J).t); ok(new Set(cartes).size == tous.length, 'dix cartes différentes', cartes);
ok(new Set(tous.map(t => M.de(t).lieu)).size == tous.length, 'dix titres différents pour le stock'); ok(new Set(tous.map(t => M.de(t).ic)).size == tous.length, 'dix dessins différents');
ok(new Set(tous.map(t => [M.de(t).lieu, M.de(t).vite, M.de(t).rac, M.de(t).debut].join())).size == tous.length, 'dix accueils différents');
const faits = ['scan', 'vente', 'perte', 'rachat', 'reste', 'inventaire', 'fiches', 'commandes', 'invendu', 'arrivage', 'prepare'];
for (const t of tous) {
  const m = M.de(t); ok(m.rac.length == 4 && new Set(m.rac).size == 4 && m.rac.every(x => faits.includes(x)) && m.rac.includes('vente') && m.rac.includes('perte'), t + ' : quatre raccourcis, vendre et jeter toujours là', m.rac);
  ok(m.qte.length == 3 && m.qte.every((x, i) => x > (m.qte[i - 1] || 0)), t + ' : trois nombres proposés'); ok(!m.rac.includes('fiches') || m.fiche, t + ' : « Mes plats » seulement s’il en a'); ok(!m.voix == m.rac.concat(m.geste).some(x => ['scan', 'combien', 'plat', 'invendus'].includes(x)), t + ' : parler d’abord, seulement s’il a peu de codes-barres');
  // vide : une phrase, jamais un chiffre inventé
  const v = G.du(S(t), J); ok(v.p && !v.L.length && !/\d/.test(v.p + v.s.replace(/2 jours|3 jours/, '')), t + ' : stock vide, aucun nombre', v); ok(!/undefined|NaN|null/.test(JSON.stringify(v)), t + ' : rien de cassé', v);
  // la démonstration : la carte montre quelque chose de vrai, et jamais un produit dépassé
  for (const j of [J, '2027-01-02', '2027-02-28', '2028-02-29']) for (const emp of [false, true]) {
    const s = { ray: {}, out: [], inv: [], fic: [], ...E.etat(j, t) }, g = G.du(s, j, emp), mort = s.lots.filter(l => l.t == 'DLC' && l.e < j); ok(![...file(g)].some(x => mort.some(l => l.n == x)) && !g.L.some(x => x.l && mort.some(l => l.id == x.l)), `${t}, ${j} : aucun produit dont la date limite est passée`, g);
    ok(!/undefined|NaN|null|Infinity/.test(JSON.stringify(g)), `${t}, ${j} : rien de cassé`); if (emp) ok(!/€/.test(JSON.stringify({ ...g, file: 0 })) && ![g.b, g.b2].some(x => x && ['fiches', 'plat', 'invendu'].includes(x[1])), t + ' : l’employé ne voit ni montant ni fiche', g);
    const l = G.leo(s, j, emp); ok(l.re.test(l.q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'")) && l.texte.length > 10 && !/undefined|\. \./.test(l.texte), `${t} : Léo reconnaît sa propre question`, [l.q, l.texte]);
  }
}

// 2. épicerie : les promos
{ const s = S('epi', { lots: [['Yaourt', 'DLC', 0, 3], ['Jambon', 'DLC', 2, 2], ['Brie', 'DLC', -1, 2], ['Lait', 'DLC', 3, 4], ['Salade', 'DLC', 1, 2, { r: 1 }]] }), g = G.du(s, J); ok(file(g).join() == 'Yaourt,Jambon' && /^2 produits/.test(g.p) && /1 déjà/.test(g.s), 'promos : de ce soir à 2 jours, sans le dépassé ni ce qui est déjà remisé', g);
  s.lots.forEach(l => l.r = 1); ok(G.du(s, J).b[1] == 'etiq' && /^4 produits/.test(G.du(s, J).p), 'tout est remisé : il reste les étiquettes, sans compter le dépassé', G.du(s, J)); }
// 3. fast-food : combien de burgers
{ const fic = [{ id: 1, k: 'p', n: 'Burger', v: 8, parts: 1, L: [{ m: 'u', n: 'Steak haché 100 g', q: 2 }, { m: 'f', n: 'Sauce (bac)', q: 20 }, { m: 'u', n: 'Pain', q: 1 }] }], s = S('ff', { fic, lots: [['Steak haché 100 g', 'DLC', 3, 11], ['Steak haché 100 g', 'DLC', -1, 50], ['Sauce (bac)', 'DLC', 1, 1], ['Pain', 'DDM', 9, 30]] });
  let x = G.faisable(s, fic[0], J); ok(x.n == 5 && x.manque == 'Steak haché 100 g' && !x.sans.length, '11 steaks, 2 par burger : 5, et les steaks dépassés ne comptent pas', x); ok(G.du(s, J).L[0].m == '5' && /Steak haché$/.test(G.du(s, J).L[0].s), 'le nombre, et ce qui manque en premier', G.du(s, J).L);
  s.lots = s.lots.filter(l => l.n != 'Pain'); x = G.faisable(s, fic[0], J); ok(x.n == 5 && x.sans.join() == 'Pain', 'un produit jamais vu en stock : on ne devine pas, on ne bloque pas', x); s.out = ['Pain']; ok(G.faisable(s, fic[0], J).n == 0, 'fini, et Irbah le sait : zéro'); ok(G.du(s, J).L[0].s.startsWith('Il manque'), 'zéro : il manque quelque chose'); 
  ok(G.faisable(S('ff'), fic[0], J) == null && !G.du(S('ff', { fic }), J).L.length, 'aucun produit connu : aucun nombre'); }
// 4. restaurant : le plat qui finit ce qui presse
{ const fic = [{ id: 1, k: 'p', n: 'Saumon crème', v: 18, parts: 1, L: [{ m: 'u', n: 'Saumon', q: 1 }, { m: 'u', n: 'Crème', q: 1 }] }, { id: 2, k: 'p', n: 'Steak', v: 15, parts: 1, L: [{ m: 'u', n: 'Steaks', q: 1 }] }], s = S('resto', { fic, lots: [['Saumon', 'DLC', 1, 4], ['Crème', 'DLC', 0, 9], ['Steaks', 'DLC', 9, 9], ['Moules', 'DLC', -1, 2]] }), g = G.du(s, J); ok(noms(g).join() == 'Saumon crème' && g.L[0].m == '4 possibles' && /Crème, Saumon/.test(g.L[0].s) && !file(g).includes('Moules'), 'plat du jour : celui qui utilise ce qui presse', g);
  s.fic = []; ok(noms(G.du(s, J)).join() == 'Crème,Saumon', 'sans plat noté : les produits à cuisiner en premier', G.du(s, J)); }
// 5. boulangerie : les invendus
{ const i = (k, q, n = 'Baguette') => ({ d: d(-k), k: 'jet', n, q, r: 'invendu' }), s = S('boul', { hist: [i(9, 50), i(3, 6), i(2, 7), i(1, 5), i(1, 2, 'Croissant'), { d: d(-1), k: 'jet', n: 'Lait', q: 9, r: 'date' }] }), g = G.du(s, J); ok(/Hier\D*7 invendus/.test(g.p) && g.L[0].m == '18' && /Baguette\D*6 de trop par jour noté/.test(g.s), 'hier, les 7 jours, et la moyenne par jour noté', g);
  s.hist.push(i(0, 1)); ok(/Aujourd’hui\D*1 invendu$/.test(G.du(s, J).p), 'dès que c’est noté : aujourd’hui', G.du(s, J).p); ok(!/de trop/.test(G.du(S('boul', { hist: [i(1, 6), i(2, 6)] }), J).s), 'deux jours notés : pas encore de conclusion'); }
// 6. café, boucherie, primeur, fromagerie, traiteur, autre
{ let g = G.du(S('cafe', { lots: [['Lait entier', 'DLC', 1, 4], ['Tiramisu', 'DLC', 1, 2], ['Cookies', 'DDM', 2, 5]] }), J); ok(noms(g).join() == 'Tiramisu,Cookies', 'café : le gâteau avec le café, pas le lait', g); g = G.du(S('cafe', { lots: [['Lait entier', 'DLC', 1, 4]] }), J); ok(noms(g).join() == 'Lait entier' && /premier/.test(g.p), 'café : sinon, ce qu’il faut utiliser'); }
{ const fic = [{ id: 3, k: 'd', n: 'Épaule', b: 5, a: 55, L: [{ n: 'Rôti', q: 4, v: 20 }] }], g = G.du(S('bouch', { fic }), J); ok(noms(g).join() == 'Épaule' && /13,75/.test(g.L[0].m), 'boucherie : 55 € pour 4 kg vendables, 13,75 € le kilo', g); ok(!/€|Épaule/.test(JSON.stringify(G.du(S('bouch', { fic, lots: [['Gigot', 'DLC', 1, 1]] }), J, true).L)), 'boucherie, employé : pas de prix'); }
{ const s = S('prim', { lots: [['Fraises', 'DDM', -1, 4], ['Salades', 'DDM', 0, 4], ['Noix', 'DDM', -3, 1, { ok: 1 }], ['Soupe', 'DLC', -1, 2], ['Bananes', 'DDM', 1, 3]] }), g = G.du(s, J); ok(file(g).join() == 'Fraises,Salades', 'primeur : on trie ce qui a fait son temps, pas ce qu’on a déjà regardé, et jamais une date limite passée', g); }
{ const g = G.du(S('from', { lots: [['Camembert', 'DLC', 4, 3], ['Comté', 'DDM', 40, 1], ['Beurre', 'DLC', 1, 3], ['Chèvre', 'DLC', -1, 3]] }), J); ok(noms(g).join() == 'Camembert', 'fromagerie : les fromages qui arrivent à leur date', g); }
{ const s = S('trai', { hist: [{ d: d(-2), k: 'add', n: 'Quiche lorraine', q: 4 }, { d: d(-1), k: 'add', n: 'Moutarde', q: 1 }, { d: J, k: 'add', n: 'Taboulé', q: 3 }] }), g = G.du(s, J); ok(g.puces.join() == 'Taboulé,Quiche lorraine' && /^3 plats/.test(g.p), 'traiteur : ses plats à toucher, et ce qui est déjà fait ce matin', g); }
{ const g = k => G.du(S('aut', { hist: k == null ? [] : [{ d: d(-k), k: 'inv', n: 'Lait', q: 1 }] }), J).p; ok(/\?$/.test(g()) && /aujourd’hui/.test(g(0)) && /12 jours/.test(g(12)) && /1 jour$/.test(g(1)), 'autre commerce : le dernier comptage', [g(), g(0), g(12), g(1)]); }
console.log(`${n} vérifications, ${bad} problème(s)`); process.exit(bad ? 1 : 0);
