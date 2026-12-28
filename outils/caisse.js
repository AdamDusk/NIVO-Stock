// Lire le fichier des ventes d'une caisse : formats, colonnes, dates, quantités, rapprochement avec le stock. Sans navigateur.
globalThis.fflate = require('../lecteur/fflate.js');
const C = require('../caisse.js'), A = require('../argent.js');
let n = 0, bad = 0;
const ok = (c, m, x) => { n++; if (!c) { bad++; console.log('RATÉ', m, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } };
const oct = (t, enc) => new Uint8Array(Buffer.from(t, enc || 'utf8')), AUJ = '2026-12-28';
const tout = (o, per = { a: AUJ, b: AUJ }) => { const l = C.lire(o), c = C.colonnes(l); return { l, c, ...(c.nom != null && c.qte != null ? C.ventes(l, c, AUJ, per) : { L: null }) }; };
const court = r => r.L.map(v => `${v.b} ${v.q} ${v.n}${v.c ? ' ' + v.c : ''}`).join(' | ');
const est = (o, attendu, m, per) => { const r = tout(o, per); ok(court(r) == attendu, m, [court(r), r.c]); return r; };

/* formats */
est(oct('Article;Quantité\nLait 1 L;4\nPain;2'), '2026-12-28 4 Lait 1 L | 2026-12-28 2 Pain', 'français, point-virgule');
est(oct('\ufeffDésignation;Qté vendue;CA TTC\r\n"Œufs ""bio"" ; x6";3;"12,50"\r\nTotal;3;12,50\r\n'), '2026-12-28 3 Œufs "bio" ; x6', 'BOM, guillemets, ligne total ignorée');
est(oct('Libell\xe9;Quantit\xe9\nCr\xe8me;2', 'latin1'), '2026-12-28 2 Crème', 'vieux Excel (Windows)');
est(new Uint8Array([0xFF, 0xFE, ...Buffer.from('Produit\tQté\nThé\t2', 'utf16le')]), '2026-12-28 2 Thé', 'UTF-16 à tabulations');
est(oct('sep=,\nProduct,Quantity\nMilk,4'), '2026-12-28 4 Milk', 'ligne « sep= »');
est(oct('Rapport des ventes\nDu 27/12/2026 au 27/12/2026\n\nCatégorie;Article;Quantité;Total TTC\nBoissons;Coca-Cola 33 cl;12;18,00\nBoissons;Eau 50 cl;6;6,00'), '2026-12-28 12 Coca-Cola 33 cl | 2026-12-28 6 Eau 50 cl', 'titre avant l’en-tête');
est(oct('Date,Time,Time Zone,Category,Item,Qty,Price Point Name,SKU,Modifiers Applied,Gross Sales,Discounts,Net Sales,Tax,Transaction ID\n2026-12-27,14:03:11,Paris,Drinks,Coca-Cola,2,33 cl,,,$3.00,$0.00,$3.00,$0.25,abc\n2026-12-27,14:09:11,Paris,Drinks,Coca-Cola,1,33 cl,,,$1.50,$0.00,$1.50,$0.12,abd\n2026-12-26,10:00:00,Paris,Drinks,Water,1,Regular,,,$1.00,$0.00,$1.00,$0.1,abe\n2026-12-27,15:00:00,Paris,Drinks,Coca-Cola,-1,33 cl,,,-$1.50,$0,-$1.50,-$0.12,abf'), '2026-12-27 2 Coca-Cola 33 cl | 2026-12-26 1 Water', 'détail par article, remboursement déduit, format du produit ajouté');
est(oct('Name,Created at,Lineitem quantity,Lineitem name,Lineitem sku\n#1001,2026-12-27 10:22:01 +0100,3,Chips,3017620422003\n#1001,,1,Water,'), '2026-12-27 3 Chips 3017620422003', 'commandes en ligne : le nom de l’article, pas le numéro');
est(oct('Artikel;Anzahl;Datum\nMilch 1 L;3;27.12.2026\nGesamt;3;'), '2026-12-27 3 Milch 1 L', 'allemand');
est(oct('Fecha;Producto;Cantidad\n27/12/2026;Leche;3'), '2026-12-27 3 Leche', 'espagnol');
est(oct('Omschrijving;Aantal\nMelk;3'), '2026-12-28 3 Melk', 'néerlandais');

/* Excel */
const xl = (feuille, chaines) => fflate.zipSync({ 'xl/worksheets/sheet1.xml': oct(`<?xml version="1.0"?><worksheet><sheetData>${feuille}</sheetData></worksheet>`), ...(chaines ? { 'xl/sharedStrings.xml': oct(`<sst>${chaines}</sst>`) } : {}) });
est(xl('<row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c><c r="D1" t="s"><v>2</v></c></row><row r="2"><c r="A2" t="s"><v>3</v></c><c r="B2"/><c r="C2"><v>7</v></c><c r="D2"><v>46383.6</v></c></row>', '<si><t>Produit</t></si><si><t>Quantité</t></si><si><t>Date</t></si><si><r><t xml:space="preserve">Riz &amp; </t></r><r><t>lait</t></r></si>'), '2026-12-27 7 Riz & lait', 'Excel : cases vides, texte en morceaux, date en nombre');
est(xl('<row><c t="inlineStr"><is><t>Item</t></is></c><c t="inlineStr"><is><t>Qty</t></is></c></row><row><c t="inlineStr"><is><t>Milk</t></is></c><c><v>2</v></c></row>'), '2026-12-28 2 Milk', 'Excel fabriqué par un logiciel (texte dans la case)');
for (const [o, e] of [[[0xD0, 0xCF, 0x11, 0xE0], 'vieux'], [[0x25, 0x50, 0x44, 0x46], 'pdf']]) { let r = ''; try { C.lire(new Uint8Array(o)); } catch (x) { r = x.message; } ok(r == e, 'refusé clairement : ' + e, r); }
{ let r = ''; try { C.lire(fflate.zipSync({ 'a.txt': oct('x') })); } catch (x) { r = x.message; } ok(r == 'illisible', 'un zip qui n’est pas un Excel', r); }

/* quantités */
const Q = C.outils.lisQte;
for (const [t, v] of [['2', 2], ['3,000', 3], ['1,234', 1.234], ['1.234,5', 1234.5], ['1,234.50', 1234.5], ['0.350', .35], ['1 200', 1200], ['1\u202f200', 1200], ['(2)', -2], ['3 kg', null], ['-1.00', -1], ['1.234.567', 1234567], ['', null]]) ok(Q(t) === v, 'quantité ' + t, Q(t));
{ const r = tout(oct('Article;Quantité\nTomates vrac;1,350\nLait;2')); ok(court(r) == '2026-12-28 2 Lait' && r.poids.length == 1, 'vendu au poids : mis de côté, pas arrondi', r); }

/* jours */
const D = (L, i = 0) => C.outils.calendrier(L, AUJ).jour(L[i]);
for (const [L, v] of [[['27/12/2026'], '2026-12-27'], [['12/27/2026'], '2026-12-27'], [['03/04/2026', '04/25/2026'], '2026-03-04'], [['03/04/2026'], '2026-04-03'], [['12/11/2026', '10/12/2026'], '2026-11-12'], [['1/2/26'], '2026-02-01'], [['2026-12-27T23:30:00Z'], '2026-12-27'], [['27 déc. 2026'], '2026-12-27'], [['Dec 27, 2026'], '2026-12-27'], [['dimanche 27 décembre 2026'], '2026-12-27'], [['Sunday, December 27, 2026'], '2026-12-27'], [['4 juillet 2026'], '2026-07-04'], [['4 juin 2026'], '2026-06-04'], [['31/02/2026'], null], [['46383'], '2026-12-27'], [['bonjour'], null]]) ok(D(L) === v, 'jour ' + L, D(L));
ok(C.outils.calendrier(['03/04/2026'], AUJ).doute && !C.outils.calendrier(['27/12/2026'], AUJ).doute, 'jour ou mois : le doute est signalé');
{ const r = tout(oct('Article;Quantité;Date\nLait;2;29/12/2026\nLait;1;27/12/2026')); ok(court(r) == '2026-12-27 1 Lait' && r.futur == 1, 'ventes dans le futur : refusées', r); }
{ const l = C.lire(oct('truc;machin\nLait;2')), c = C.colonnes(l); ok(c.nom == null && c.qte == null && c.ligne == 0, 'colonnes inconnues : on demande', c); }
ok(court(tout(oct('Article;Quantité;SKU\nA;1;3,01762E+12\nB;1;="5449000000996"'))) .startsWith('2026-12-28 1 A |'), 'code abîmé par Excel : pas utilisé');

/* rapprochement */
const J = d => A.plus(AUJ, d);
const S = (o = {}) => ({ lots: [{ id: 1, n: 'Coca-Cola 33 cl', t: 'DDM', e: J(90), q: 10, p: .5 }, { id: 2, n: 'Coca-Cola 1,5 L', t: 'DDM', e: J(90), q: 5, p: 1 }, { id: 3, n: 'Lait Lactel 1 L', t: 'DLC', e: J(5), q: 6, p: 1 }, { id: 4, n: 'Jambon', t: 'DLC', e: J(-1), q: 3, p: 2 }, { id: 5, n: 'Exemple', t: 'DDM', e: J(9), q: 3, ex: 1 }], hist: [], inv: [], codes: { '5449000000996': 'Coca-Cola 33 cl', '049000000443': 'Coca-Cola 1,5 L' }, ...o });
const v = (n, q, b = AUJ, c = '', a = b) => ({ n, q, a, b, c }), R = (s, L, m) => C.rapproche(s, L, m, AUJ), g1 = r => r.sur.map(g => `${g.n}:${g.note}/${g.vendu}`).join();
ok(g1(R(S(), [v('COCA COLA 33CL', 4)])) == '' && R(S(), [v('COCA COLA 33CL', 4)]).doute[0].choix[0] == 'Coca-Cola 33 cl', 'nom qui ressemble : à confirmer, le bon format proposé', R(S(), [v('COCA COLA 33CL', 4)]));
ok(!R(S(), [v('Coca 33 cl', 4)]).doute[0]?.choix.includes('Coca-Cola 1,5 L'), '33 cl n’est jamais proposé pour 1,5 L');
ok(R(S(), [v('Coca 1.5L', 4)]).doute[0]?.choix[0] == 'Coca-Cola 1,5 L', '1.5L = 1,5 L');
ok(R(S(), [v('Coca 330 ml', 4)]).doute[0]?.choix[0] == 'Coca-Cola 33 cl', '330 ml = 33 cl');
ok(g1(R(S(), [v('coca-cola 33 CL', 4)])) == 'Coca-Cola 33 cl:4/4', 'même nom, autre écriture : reconnu');
ok(g1(R(S(), [v('XYZ', 4, AUJ, '5449000000996')])) == 'Coca-Cola 33 cl:4/4', 'reconnu par le code-barres');
ok(g1(R(S(), [v('XYZ', 4, AUJ, '0049000000443')])) == 'Coca-Cola 1,5 L:4/4', 'code américain, zéro devant');
ok(g1(R(S(), [v('Lait UHT', 2)], { 'lait uht': 'Lait Lactel 1 L' })) == 'Lait Lactel 1 L:2/2', 'réponse déjà donnée : retenue');
{ const r = R(S(), [v('Sac', 9)], { sac: '' }); ok(!r.sur.length && !r.inconnu.length && r.jamais.length == 1, '« pas dans mon stock » : plus jamais demandé'); }
ok(R(S(), [v('Baguette', 9)]).inconnu[0]?.q == 9, 'inconnu : listé');
ok(R(S(), [v('Exemple', 1)]).inconnu.length == 1, 'les produits d’exemple ne comptent pas');
{ const g = R(S(), [v('Coca-Cola 33 cl', 14)]).sur[0]; ok(g.note == 10 && g.manque == 4, 'plus vendu que noté en stock : on ne descend pas sous zéro', g); }
{ const g = R(S(), [v('Jambon', 2)]).sur[0]; ok(g.note == 0 && g.manque == 2, 'DLC dépassée : jamais notée vendue', g); }
const H = (k, q, d = AUJ, n = 'Coca-Cola 33 cl') => ({ d, k, n, q, v: 1 });
{ const g = R(S({ hist: [H('ok', 3)] }), [v('Coca-Cola 33 cl', 4)]).sur[0]; ok(g.deja == 3 && g.note == 1, 'déjà noté à la main : seulement la différence', g); }
{ const g = R(S({ hist: [H('ok', 3, J(-1))] }), [v('Coca-Cola 33 cl', 4)]).sur[0]; ok(g.note == 4, 'noté un autre jour : ne compte pas', g); }
{ const g = R(S({ hist: [H('ok', 3, J(-3))] }), [v('Coca-Cola 33 cl', 9, AUJ, '', J(-6))]).sur[0]; ok(g.note == 6, 'fichier de la semaine : ce qui est noté dans la semaine est déduit', g); }
{ const g = R(S({ hist: [H('add', 6, AUJ)] }), [v('Coca-Cola 33 cl', 9, J(-1))]).sur[0]; ok(g.note == 4 && g.apres == 5, 'livré après ces ventes : ne sort pas du stock', g); }
{ const g = R(S({ inv: [{ d: AUJ }] }), [v('Coca-Cola 33 cl', 9, J(-1))]).sur[0]; ok(g.note == 0 && g.apres == 9, 'inventaire fait depuis : le stock est déjà juste', g); }
{ const r = R(S(), [v('Coca-Cola 33 cl', 6, J(-1)), v('Coca-Cola 33 cl', 6, AUJ), v('COCA COLA 33 CL', 1, AUJ, '5449000000996')]).sur; ok(r.length == 1 && r[0].note == 10 && r[0].jours.map(j => j.note).join() == '6,4', 'deux jours, deux écritures : une seule ligne', r); }

/* au hasard : jamais plus que le stock, jamais plus que vendu, et une deuxième fois ne note rien de plus */
let s = 7; const h = k => (s = s * 1103515245 + 12345 & 0x7fffffff) % k;
for (let t = 0; t < 3000; t++) {
  const st = S({ hist: Array.from({ length: h(6) }, () => H(['ok', 'add', 'jet', 'inv'][h(4)], 1 + h(5), J(-h(4)))) }), L = Array.from({ length: 1 + h(4) }, (_, i) => v('Coca-Cola 33 cl', 1 + h(8), J(-i))), g = R(st, L).sur[0];
  if (g.note > 10 || g.note + g.deja > g.vendu || g.note < 0 || g.note + g.deja + g.manque + g.apres != g.vendu) { ok(false, 'hasard ' + t, [g, st.hist, L]); break; }
  for (const j of g.jours) if (j.note) { st.hist.push(H('ok', j.note, j.b)); st.lots[0].q -= j.note; }
  if (st.lots[0].q > 0 && !g.manque && !g.apres) { const g2 = R(st, L).sur[0]; if (g2.note) { ok(false, 'même fichier deux fois ' + t, [g, g2]); break; } }
  n++;
}
/* un gros fichier reste rapide */
{ const t0 = Date.now(), r = tout(oct('Article;Quantité;Date\n' + Array.from({ length: 60000 }, (_, i) => `Produit ${i % 900};1;${27 - i % 20}/12/2026`).join('\n'))); ok(r.L.length == 900 && r.L.reduce((t, v) => t + v.q, 0) == 60000 && Date.now() - t0 < 3000, '60 000 lignes', [r.L.length, Date.now() - t0]); }
/* rien de bizarre ne fait tomber la lecture */
for (const t of ['', '\n\n', ';;;', '"', 'a', 'Article;Quantité', '<html><table><tr><td>x</td></tr></table></html>', '\0\0\0', 'Article;Quantité\n__proto__;2\nconstructor;1']) try { const r = tout(oct(t)); if (r.L) R(S(), r.L); n++; } catch (x) { ok(false, 'fichier étrange ' + JSON.stringify(t), x.message); }
console.log(`${n} calculs, ${bad} problème(s)`); process.exit(bad ? 1 : 0);
