// Irbah en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* Le fichier des ventes de la caisse : lu ici, dans l'appareil, sans rien envoyer.
   Aucune caisse n'est « connectée » : on lit le tableau que n'importe quelle caisse sait exporter (CSV ou Excel).

   Caisse.lire(octets)            -> des lignes de cases (CSV, tabulations ou .xlsx)
   Caisse.colonnes(lignes)        -> où sont le nom, la quantité, le jour, le code-barres ; null pour ce qui n'est pas trouvé
   Caisse.ventes(lignes, col, …)  -> ce qui a été vendu, produit par produit et jour par jour
   Caisse.rapproche(S, ventes, …) -> ce qu'il faut noter, ce qui est à confirmer, ce qui n'est pas dans le stock

   Trois règles : on ne note que la différence avec ce qui est déjà noté (le même fichier deux fois ne compte pas double) ;
   un nom qui ressemble est toujours confirmé par le commerçant ; une DLC dépassée ne sort jamais comme vendue. */
const Caisse = (() => {
const A = typeof Argent != 'undefined' ? Argent : require('./argent.js');

const simple = s => String(s ?? '').toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9%]+/g, ' ').trim();

/* --- 1. Lire le fichier --- */
const texte = octets => {
  if (octets[0] == 0xFF && octets[1] == 0xFE) return new TextDecoder('utf-16le').decode(octets);
  if (octets[0] == 0xFE && octets[1] == 0xFF) return new TextDecoder('utf-16be').decode(octets);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(octets); }
  catch { return new TextDecoder('windows-1252').decode(octets); } // vieux Excel
};

const decoupe = (t, sep) => {
  const lignes = [];
  let ligne = [], c = '', cite = false;
  for (let i = 0; i < t.length; i++) {
    const x = t[i];
    if (cite) {
      if (x != '"') c += x;
      else if (t[i + 1] == '"') { c += '"'; i++; }
      else cite = false;
    }
    else if (x == '"' && !c.trim()) { c = ''; cite = true; }
    else if (x == sep) { ligne.push(c.trim()); c = ''; }
    else if (x == '\n' || x == '\r') {
      if (x == '\r' && t[i + 1] == '\n') i++;
      ligne.push(c.trim()); c = '';
      if (ligne.some(Boolean)) lignes.push(ligne);
      ligne = [];
    }
    else c += x;
  }
  ligne.push(c.trim());
  if (ligne.some(Boolean)) lignes.push(ligne);
  return lignes;
};

/* le bon séparateur est celui qui donne le plus de lignes de même largeur */
const csv = t => {
  t = t.replace(/^\ufeff/, '');
  const dit = /^sep=(.)\r?\n/i.exec(t);
  if (dit) return decoupe(t.slice(dit[0].length), dit[1]);
  let bon = null, mieux = -1;
  for (const sep of [';', ',', '\t', '|']) {
    const L = decoupe(t.slice(0, 2e4), sep), n = {};
    for (const l of L) if (l.length > 1) n[l.length] = (n[l.length] || 0) + 1;
    const note = Math.max(0, ...Object.values(n)) / (L.length || 1);
    if (note > mieux + .01) { mieux = note; bon = sep; }
  }
  return decoupe(t, bon);
};

const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const clair = s => s.replace(/&(#x?[\da-f]+|\w+);/gi, (m, e) => e[0] == '#'
  ? String.fromCodePoint(e[1].toLowerCase() == 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENTITES[e] ?? m);
const textes = xml => [...xml.matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([^<]*)<\/(?:\w+:)?t>/g)].map(m => clair(m[1])).join('');

/* un .xlsx est un zip de fichiers XML ; seule la première feuille est lue */
const xlsx = octets => {
  const gros = [];
  const Z = fflate.unzipSync(octets, { filter: f => {
    if (f.originalSize > 6e7) gros.push(f.name);
    return f.originalSize <= 6e7 && /^xl\/(sharedStrings|worksheets\/sheet\d+)\.xml$/i.test(f.name);
  } });
  if (gros.length) throw Error('gros');
  const lit = n => { const k = Object.keys(Z).find(x => x.toLowerCase() == n.toLowerCase()); return k ? new TextDecoder().decode(Z[k]) : ''; };
  const S = [...lit('xl/sharedStrings.xml').matchAll(/<(?:\w+:)?si>([^]*?)<\/(?:\w+:)?si>/g)].map(m => textes(m[1]));
  const feuille = Object.keys(Z).filter(k => /sheet\d+\.xml$/i.test(k)).sort((a, b) => a.match(/\d+/g).at(-1) - b.match(/\d+/g).at(-1))[0];
  if (!feuille) throw Error('illisible');
  const lignes = [];
  for (const r of lit(feuille).matchAll(/<(?:\w+:)?row\b[^>]*>([^]*?)<\/(?:\w+:)?row>/g)) {
    const ligne = [];
    for (const m of r[1].matchAll(/<(?:\w+:)?c\b([^>]*?)(?:\/>|>([^]*?)<\/(?:\w+:)?c>)/g)) {
      const ou = /\br="([A-Z]+)/.exec(m[1])?.[1], type = /\bt="(\w+)"/.exec(m[1])?.[1], dans = m[2] || '';
      const i = ou ? [...ou].reduce((n, x) => n * 26 + x.charCodeAt(0) - 64, 0) - 1 : ligne.length;
      const v = clair(/<(?:\w+:)?v>([^<]*)</.exec(dans)?.[1] ?? '');
      if (i < 200) ligne[i] = (type == 's' ? S[+v] ?? '' : type == 'inlineStr' ? textes(dans) : v).trim();
    }
    const L = Array.from(ligne, x => x ?? '');
    if (L.some(Boolean)) lignes.push(L);
  }
  return lignes;
};

const lire = octets => {
  if (octets[0] == 0x50 && octets[1] == 0x4B) return xlsx(octets);
  if (octets[0] == 0xD0 && octets[1] == 0xCF) throw Error('vieux'); // ancien Excel .xls
  if (octets[0] == 0x25 && octets[1] == 0x50) throw Error('pdf');
  return csv(texte(octets));
};

/* --- 2. Trouver les colonnes. Les noms courants en français, anglais, espagnol, allemand, italien, néerlandais, portugais ---
   Du plus sûr au moins sûr : « Article » l'emporte sur « Description ». */
const MOTS = {
  nom: ['nom de l article', 'nom du produit', 'nom article', 'nom produit', 'product name', 'product title', 'item name', 'lineitem name',
    'nombre del producto', 'nombre del articulo', 'artikelname', 'artikelbezeichnung', 'produktname', 'nome prodotto', 'nome do produto', 'productnaam', 'artikelnaam',
    'article', 'articles', 'produit', 'produits', 'item', 'items', 'product', 'products', 'producto', 'articulo', 'artikel', 'produkt', 'prodotto', 'articolo', 'produto',
    'designation', 'libelle', 'intitule', 'bezeichnung', 'description', 'descripcion', 'descrizione', 'omschrijving', 'descricao', 'nom', 'name', 'nombre', 'plu name'],
  qte: ['quantite vendue', 'quantites vendues', 'qte vendue', 'quantity sold', 'qty sold', 'units sold', 'items sold', 'net items sold', 'net quantity', 'lineitem quantity',
    'unidades vendidas', 'cantidad vendida', 'verkaufte menge', 'verkaufte artikel', 'quantita venduta', 'aantal verkocht', 'quantidade vendida',
    'quantite', 'quantites', 'qte', 'qty', 'quantity', 'units', 'cantidad', 'unidades', 'menge', 'anzahl', 'stuck', 'quantita', 'pezzi', 'aantal', 'quantidade',
    'nb vendus', 'nombre vendu', 'nombre de ventes', 'nb ventes', 'nb', 'ventes', 'vendus', 'sold', 'count'],
  jour: ['date de vente', 'date vente', 'sale date', 'transaction date', 'order date', 'date et heure', 'date time', 'datetime', 'created at', 'date', 'jour', 'day', 'fecha', 'datum', 'data', 'dia', 'tag'],
  code: ['code barres', 'code barre', 'codes barres', 'barcode', 'gtin', 'ean', 'ean13', 'ean 13', 'upc', 'gencod', 'gencode', 'codigo de barras', 'strichcode', 'codice a barre', 'streepjescode', 'lineitem sku', 'sku', 'plu', 'reference'],
  plus: ['price point name', 'variation', 'variation name', 'variant', 'variant title', 'variant name', 'variante', 'declinaison', 'format', 'taille', 'size', 'tamano', 'grosse'],
};
const BANAL = /^(regular|default title|default|standard|normal|unique|regulier|n a|aucune?|none)$/;
const nombre = t => { // la forme seulement : « 1 234,50 », « -2 », « 3.000 »
  const s = String(t ?? '').replace(/[\s\u00a0\u202f']/g, '').replace(/^\((.*)\)$/, '-$1');
  return /^[-+−]?\d[\d.,]*$/.test(s) ? s.replace('−', '-') : null;
};

const colonnes = lignes => {
  let mieux = null;
  // l'en-tête n'est pas toujours la première ligne : beaucoup de caisses écrivent d'abord un titre et une période
  for (let i = 0; i < Math.min(lignes.length, 25); i++) {
    const T = lignes[i].map(simple), col = { ligne: i };
    let note = 0;
    for (const [k, mots] of Object.entries(MOTS)) {
      const rang = T.map((t, c) => [mots.indexOf(t), c]).filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0])[0];
      col[k] = rang ? rang[1] : null;
      if (rang) note += k == 'nom' || k == 'qte' ? 3 : 1;
    }
    if (col.nom != null && col.nom === col.qte) col.qte = null;
    if (note && (!mieux || note > mieux.note)) mieux = { ...col, note };
  }
  if (mieux && mieux.nom != null && mieux.qte != null) return mieux;
  // pas de mots connus : la première ligne assez large sert d'en-tête, et le commerçant choisira
  const large = Math.max(0, ...lignes.slice(0, 200).map(l => l.length)), i = lignes.findIndex(l => l.filter(Boolean).length >= Math.min(2, large));
  return { nom: null, qte: null, jour: null, code: null, plus: null, ...mieux, ligne: mieux?.ligne ?? Math.max(0, i) };
};

/* --- 3. Quantités et jours --- */
/* « 1,350 » : mille trois cent cinquante, ou 1 kg 350 ? Dans un petit commerce, presque toujours un poids. On lit donc une décimale :
   au pire le produit est mis de côté, alors que l'inverse viderait le stock. « 3.000 » vaut 3. */
const lisQte = t => {
  let s = nombre(t);
  if (s == null) return null;
  const p = s.lastIndexOf('.'), v = s.lastIndexOf(',');
  if (p >= 0 && v >= 0) s = p > v ? s.replace(/,/g, '') : s.replace(/\./g, '').replace(',', '.');
  else {
    const bouts = s.split(/[.,]/);
    s = bouts.length > 2 || /^[-+]?\d{1,3},\d{3}$/.test(s) ? bouts.join('') : bouts.join('.');
  }
  const n = +s;
  return Number.isFinite(n) ? n : null;
};

const MOIS = { jan: 1, fev: 2, feb: 2, mar: 3, avr: 4, apr: 4, abr: 4, mai: 5, may: 5, mag: 5, jui: 0, jun: 6, jul: 7, aou: 8, aug: 8, ago: 8, sep: 9, oct: 10, okt: 10, ott: 10, nov: 11, dec: 12, dez: 12, dic: 12, ene: 1, gen: 1, giu: 6, lug: 7, set: 9, mrt: 3 };
const mois = m => { m = simple(m); return m.startsWith('juil') ? 7 : m.startsWith('juin') ? 6 : MOIS[m.slice(0, 3)] || 0; };
const iso = (a, m, j) => {
  a = +a; m = +m; j = +j;
  if (a < 100) a += 2000;
  const d = new Date(Date.UTC(a, m - 1, j));
  return a > 2000 && a < 2100 && d.getUTCMonth() == m - 1 && d.getUTCDate() == j ? d.toISOString().slice(0, 10) : null;
};
const morceaux = t => {
  t = String(t ?? '').trim();
  let m;
  if (m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(t)) return { a: m[1], m: m[2], j: m[3] };
  if (m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})\b/.exec(t)) return { a: m[3], x: m[1], y: m[2] };
  if (m = /^(?:[^\d\s,]+[,.]?\s+)?(\d{1,2})(?:er|st|nd|rd|th|\.)?[\s-]+([^\d\s,.-]{3,})[.,]?[\s-]+(\d{4})/.exec(t)) return { a: m[3], m: mois(m[2]), j: m[1] };
  if (m = /^(?:[^\d\s,]+,\s+)?([^\d\s,.]{3,})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/.exec(t)) return { a: m[3], m: mois(m[1]), j: m[2] };
  if (/^\d{5}(\.\d+)?$/.test(t) && +t > 36526 && +t < 73050) { // Excel compte les jours depuis 1900
    const [a, mm, j] = new Date(Date.UTC(1899, 11, 30) + Math.floor(+t) * 864e5).toISOString().slice(0, 10).split('-');
    return { a, m: mm, j };
  }
  return null;
};
/* 03/04 : mars ou avril ? On regarde toute la colonne. Si rien ne tranche, jour/mois, sauf si cela donne des ventes dans le futur */
const calendrier = (valeurs, auj) => {
  const P = valeurs.map(morceaux).filter(Boolean), F = P.filter(p => p.x);
  const jm = F.map(p => iso(p.a, p.y, p.x)), mj = F.map(p => iso(p.a, p.x, p.y));
  const bon = L => L.every(d => d && d <= auj), possible = L => L.every(Boolean);
  const mdy = Region.us ? !(!possible(mj) && possible(jm) || !bon(mj) && bon(jm)) : !possible(jm) && possible(mj) || !bon(jm) && bon(mj);
  const doute = F.length > 0 && mdy == Region.us && bon(jm) && bon(mj) && jm.some((d, i) => d != mj[i]);
  return { doute, jour: t => { const p = morceaux(t); return p ? p.x ? mdy ? iso(p.a, p.x, p.y) : iso(p.a, p.y, p.x) : iso(p.a, p.m, p.j) : null; } };
};

const TOTAL = /^(sous |sub ?|grand )?(total|totaux|totals?|gesamt|summe|somme|totaal|totale)\b/;
/* un code écrit par Excel comme 3,01762E+12 est perdu : on ne s'en sert pas */
const codeNet = t => { const c = String(t ?? '').replace(/^'|[\s-]/g, '').replace(/\.0+$/, ''); return /^\d{4,16}$/.test(c) ? c : ''; };

/* periode : { a, b } choisie par le commerçant, quand le fichier ne dit pas le jour */
const ventes = (lignes, col, auj, periode) => {
  const L = lignes.slice(col.ligne + 1), G = new Map(), futur = new Set();
  const cal = col.jour == null ? null : calendrier(L.map(l => l[col.jour]), auj);
  const datees = cal ? L.filter(l => cal.jour(l[col.jour])).length : 0, date = datees > 0;
  let ignorees = 0;
  for (const l of L) {
    let n = String(l[col.nom] ?? '').replace(/\s+/g, ' ').trim();
    const x = lisQte(l[col.qte]), v = col.plus == null ? '' : String(l[col.plus] ?? '').trim();
    if (!n || x == null || TOTAL.test(simple(n))) { if (n && !TOTAL.test(simple(n))) ignorees++; continue; }
    if (v && !BANAL.test(simple(v)) && !(' ' + simple(n) + ' ').includes(' ' + simple(v) + ' ')) n += ' ' + v;
    const d = date ? cal.jour(l[col.jour]) : periode?.b;
    if (!d) { ignorees++; continue; }
    if (d > auj) { futur.add(d); continue; }
    n = n.slice(0, 80);
    const c = col.code == null ? '' : codeNet(l[col.code]), k = (c || simple(n)) + '|' + d, g = G.get(k);
    if (g) g.q += x;
    else G.set(k, { n, c, q: x, a: date ? d : periode?.a, b: d });
  }
  const T = [...G.values()].map(g => ({ ...g, q: Math.round(g.q * 1000) / 1000 })).filter(g => g.q > 0);
  // vendu au poids (0,350 kg) : le stock se compte en unités, on ne devine pas
  return { L: T.filter(g => Number.isInteger(g.q)), poids: T.filter(g => !Number.isInteger(g.q)), date, doute: !!cal?.doute, ignorees, futur: futur.size };
};

/* --- 4. Retrouver le produit du stock --- */
const VIDE = /^(de|du|la|le|les|des|un|une|au|aux|et|of|the|and|x)$/;
const FORMAT = /^\d+(?:v\d+)?(?:l|cl|ml|g|kg|oz|lb)$/;
const enMl = t => { const m = /^(\d+)(?:v(\d+))?(l|cl|ml|g|kg|oz|lb)$/.exec(t); return Math.round((+(m[1] + '.' + (m[2] || 0))) * { l: 1000, cl: 10, ml: 1, g: 1, kg: 1000, oz: 28.35, lb: 453.6 }[m[3]]) + (/g|oz|lb/.test(m[3]) ? 'g' : 'ml'); };
const mots = n => simple(String(n).replace(/(\d+)[.,](\d+)(?=\s*(?:l|cl|ml|g|kg|oz|lb)\b)/gi, '$1v$2'))
  .replace(/(\d+(?:v\d+)?) (l|cl|ml|g|kg|oz|lb)\b/g, '$1$2').split(' ').filter(w => w && !VIDE.test(w)).map(w => w.length > 3 && !FORMAT.test(w) ? w.replace(/[sx]$/, '') : w);
const ressemble = (a, b) => {
  const f = L => L.filter(w => FORMAT.test(w)).map(enMl), fa = f(a), fb = f(b);
  if (fa.length && fb.length && !fa.some(x => fb.includes(x))) return 0; // 33 cl n'est pas 1,5 L
  const A_ = a.filter(w => !FORMAT.test(w)), B_ = b.filter(w => !FORMAT.test(w));
  if (!A_.length || !B_.length) return 0;
  const pareil = (x, y) => x == y || x.length > 3 && y.startsWith(x) || y.length > 3 && x.startsWith(y);
  const n = A_.filter(x => B_.some(y => pareil(x, y))).length;
  return 2 * n / (A_.length + B_.length);
};

/* même code écrit avec ou sans zéro devant (UPC américain, EAN européen) */
const court = c => c.replace(/^0+/, '');

/* memo : ce que le commerçant a déjà répondu, { nom de la caisse: nom du stock, ou '' pour « jamais » } */
const rapproche = (S, L, memo = {}, auj) => {
  const mort = l => l.t == 'DLC' && l.e < auj, P = new Map(), codes = new Map(Object.entries(S.codes || {}).map(([c, n]) => [court(c), A.net(n)]));
  for (const l of S.lots) {
    if (l.ex) continue;
    const k = A.net(l.n), p = P.get(k) || { k, n: l.n, q: 0, m: mots(l.n) };
    if (!mort(l)) p.q += l.q;
    P.set(k, p);
  }
  const vus = new Map(), R = { sur: [], doute: [], inconnu: [], jamais: [] };
  for (const v of L) {
    const k = simple(v.n), exact = [...P.values()].find(p => simple(p.n) == k);
    const su = Object.hasOwn(memo, k) ? memo[k] : null, parCode = v.c && codes.get(court(v.c));
    if (su === '') { R.jamais.push(v); continue; }
    const p = su && P.get(A.net(su)) || parCode && P.get(parCode) || exact;
    if (!p) {
      const m = mots(v.n), C = [...P.values()].map(x => [ressemble(m, x.m), x]).filter(x => x[0] >= .6).sort((a, b) => b[0] - a[0]);
      const y = R[C.length ? 'doute' : 'inconnu'], deja = y.find(x => simple(x.n) == k);
      if (deja) { deja.q += v.q; deja.L.push(v); }
      else y.push({ n: v.n, q: v.q, L: [v], choix: C.slice(0, 3).map(x => x[1].n) });
      continue;
    }
    const g = vus.get(p.k) || { k: p.k, n: p.n, stock: p.q, jours: [] };
    vus.set(p.k, g);
    const j = g.jours.find(x => x.b == v.b && x.a == v.a);
    if (j) { j.vendu += v.q; j.noms.add(v.n); } else g.jours.push({ a: v.a, b: v.b, vendu: v.q, noms: new Set([v.n]) });
  }
  for (const g of vus.values()) {
    g.jours.sort((x, y) => x.b.localeCompare(y.b));
    const H = S.hist.filter(h => !h.ex && h.n && A.net(h.n) == g.k), compte = d => S.inv.some(i => i.d > d) || H.some(h => h.k == 'inv' && h.d > d);
    let reste = g.stock;
    g.vendu = g.deja = g.note = g.manque = g.apres = 0;
    for (const j of g.jours) {
      j.deja = Math.min(j.vendu, H.filter(h => h.k == 'ok' && h.d >= j.a && h.d <= j.b).reduce((t, h) => t + h.q, 0));
      const faut = j.vendu - j.deja;
      // arrivé, ou recompté, après ces ventes : le stock d'aujourd'hui les a déjà en moins
      const libre = compte(j.b) ? 0 : Math.max(0, reste - H.filter(h => h.k == 'add' && h.d > j.b).reduce((t, h) => t + h.q, 0));
      j.note = Math.min(faut, libre);
      reste -= j.note;
      g.vendu += j.vendu; g.deja += j.deja; g.note += j.note;
      const trop = faut - j.note, plus = Math.min(trop, reste);
      g.apres += plus; g.manque += trop - plus;
    }
    R.sur.push(g);
  }
  R.sur.sort((a, b) => b.note - a.note || a.n.localeCompare(b.n));
  for (const x of [R.doute, R.inconnu]) x.sort((a, b) => b.q - a.q);
  return R;
};

return { lire, csv, colonnes, ventes, rapproche, simple, outils: { lisQte, calendrier, mots, ressemble, codeNet } };
})();
if (typeof module != 'undefined') module.exports = Caisse;
