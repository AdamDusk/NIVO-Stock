// IRBAH en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* L'écran « Ventes de ta caisse » : choisir le fichier, vérifier, noter d'un coup. Les calculs sont dans caisse.js.
   Quand une caisse est reliée (liaison.js), ses ventes arrivent ici de la même façon, sans fichier.
   Le fichier ne quitte pas l'appareil et n'est pas gardé. Rien n'est noté avant le bouton du bas, et tout s'annule.
   Ventes(env) reçoit les outils d'app.js. */
const Ventes = e => {
const { esc, uni, pl, ic, I, net, toast, fd } = e, S = () => e.S(), now = () => e.now();
const mot = () => e.ff() ? 'used' : 'sold', s_ = () => '';

/* le fichier ouvert, seulement en mémoire : { nom, lignes, col, per: {a,b,k}, mal } */
let F = null;
/* ce que le commerçant a répondu : S.imp = { n: { nom de la caisse: nom du stock ou '' }, c: { en-tête: [nom, quantité, jour] } } */
const memo = () => { const i = S().imp ??= {}; i.n ??= {}; i.c ??= {}; return i; };
const entete = f => f.lignes[f.col.ligne].map(Caisse.simple).join('|').slice(0, 300);

const RATE = {
  vieux: 'This is an old Excel file (.xls). In your till, choose CSV or Excel (.xlsx) instead.',
  pdf: 'This is a PDF: I can’t read it. In your till, choose CSV or Excel.',
  gros: 'This file is too big. Export a shorter period.',
  vide: 'I can’t find a table in this file. Export sales by item, as CSV or Excel.',
  illisible: 'I can’t read this file. Try a CSV export.',
};
const zip = () => globalThis.fflate ? Promise.resolve() : new Promise((oui, non) => {
  const s = document.createElement('script');
  s.src = 'lecteur/fflate.js'; s.onload = oui; s.onerror = () => { s.remove(); non(Error('illisible')); };
  document.head.append(s);
});
const ouvre = async f => {
  F = { nom: f.name, attente: true }; e.draw();
  try {
    if (f.size > 25e6) throw Error('gros');
    const o = new Uint8Array(await f.arrayBuffer());
    if (o[0] == 0x50 && o[1] == 0x4B) await zip();
    const lignes = Caisse.lire(o);
    if (!lignes.some(l => l.length > 1)) throw Error('vide');
    F = { nom: f.name, lignes, col: Caisse.colonnes(lignes), per: { a: now(), b: now(), k: 'j' } };
    const su = memo().c[entete(F)];
    if (su) [F.col.nom, F.col.qte, F.col.jour] = su;
  } catch (x) { F = { nom: f.name, mal: RATE[x.message] || RATE.illisible }; }
  e.draw(); scrollTo(0, 0);
};

/* les ventes d'une caisse reliée deviennent un tableau, comme un fichier : la suite est exactement la même */
const relie = async d => {
  const nom = Liaison.nom(), moi = F = { nom, attente: 1, relie: 1 }; e.draw();
  try {
    const L = await Liaison.produits(d);
    if (F !== moi) return;
    F = L.length ? { nom, relie: 1, lignes: [['Item', 'Format', 'Code', 'Quantity', 'Day'], ...L.map(x => [x.n, x.v || '', x.c || '', String(x.q), d])], col: { ligne: 0, nom: 0, plus: 1, code: 2, qte: 3, jour: 4 }, per: { a: d, b: d, k: 'j' } }
      : { nom, mal: `${nom} gave no products for this day. If you only type the amount on your till, it doesn’t know what was sold.` };
  } catch (x) { if (F !== moi) return; F = { nom, mal: Liaison.dit(x.k) }; }
  e.draw(); scrollTo(0, 0);
};

const pret = () => F?.lignes && F.col.nom != null && F.col.qte != null;
const calcule = () => {
  const V = Caisse.ventes(F.lignes, F.col, now(), F.per);
  return { V, R: Caisse.rapproche(S(), V.L, memo().n, now()) };
};
const aNoter = R => R.sur.reduce((t, g) => t + g.note, 0);

/* --- L'écran --- */
const choisir = (t, p) => `<label class="bt ${p ? 'plein' : 'gris'}" for="vf">${t}</label><input id="vf" type="file" accept=".csv,.txt,.tsv,.xlsx,text/csv,text/plain,text/tab-separated-values,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" class="cache">`;
const accueil = () => { const n = Liaison.nom(); return `${F?.mal ? `<div class="ex"><p>${esc(F.mal)}</p></div>` : ''}
 ${n ? `<h3>${esc(n)}</h3><button class="p large" data-vl="0">Import today’s sales</button><button class="large" data-vl="1">Yesterday’s</button><h3>Or with a file</h3>` : ''}
 <ol class="pas3"><li>In your till, or on its website, open sales <b>by item</b>.</li><li>Choose the day, then “Export”, as CSV or Excel.</li><li>Open that file here. I’ll show you everything before logging.</li></ol>
 ${choisir('Choose the file', !n)}
 <p class="s note">The file stays on your device: it isn’t sent or kept.${n ? '' : ' Your till isn’t connected to IRBAH.'}</p>${n || !Compte.actif ? '' : '<button class="large" data-do="relie">Connect my till</button>'}`; };

const exemple = c => { const l = F.lignes.slice(F.col.ligne + 1).find(l => l[c]); return l ? ': ' + String(l[c]).slice(0, 24) : ''; };
const colonne = (k, t, vide) => `<label for="vc-${k}">${t}</label><select id="vc-${k}" data-vc="${k}"><option value="">${vide}</option>${F.lignes[F.col.ligne].map((h, i) => `<option value="${i}" ${F.col[k] === i ? 'selected' : ''}>${esc((h || 'Column ' + (i + 1)) + exemple(i))}</option>`).join('')}</select>`;
const demande = () => `<div class="form"><p>I don’t recognise this file’s columns. Show me once and I’ll remember.</p>
 ${colonne('nom', 'The product name', 'Choose')}${colonne('qte', 'The quantity sold', 'Choose')}${colonne('jour', 'The day (optional)', 'Not in the file')}</div>${choisir('Choose another file')}`;

const jours = V => {
  if (!V.date) {
    const k = F.per.k, b = (x, t) => `<button data-vj="${x}" aria-pressed="${k == x}">${t}</button>`;
    return `<h3>When are these sales from?</h3><div class="seg" role="group" aria-label="The day of the sales">${b('j', 'Today')}${b('h', 'Yesterday')}${b('p', 'Other')}</div>
 ${k == 'p' ? `<div class="duo form"><div><label for="va">From</label><input id="va" type="date" data-vd="a" max="${now()}" value="${F.per.a}"></div><div><label for="vb">To</label><input id="vb" type="date" data-vd="b" max="${now()}" value="${F.per.b}"></div></div>` : ''}`;
  }
  return '';
};
const periode = V => {
  const D = V.L.map(v => v.b).sort(), a = D[0], b = D.at(-1);
  return !V.date || !a ? '' : a == b ? 'Sales on ' + fd(a) : `Sales from ${fd(a)} to ${fd(b)}`;
};
const ligne = g => {
  const T = [`${pl(g.vendu, 'sold')} at the till`];
  if (g.deja) T.push(`${g.deja} already logged`);
  if (g.apres) T.push(`<span class="o">${g.apres} arrived or counted since</span>`);
  if (g.manque) T.push(`<span class="o">${g.manque} more than your stock</span>`);
  return `<li class="d"><div><strong>${uni(g.n)}</strong><span class="s">${T.join(' · ')}</span></div><b class="pct">${g.note ? '−' + g.note : '0'}</b></li>`;
};
const noms = () => [...new Map(S().lots.filter(l => !l.ex).map(l => [net(l.n), l.n])).values()].sort((a, b) => a.localeCompare(b));
const quoi = (x, choix, L, doute) => `<select data-vt="${esc(x.n)}" aria-label="${esc(x.n)}, in your stock"><option value="">${doute ? 'No, it’s another one' : 'Choose the product'}</option>${choix.length ? `<optgroup label="Looks like">${choix.map(n => `<option>${esc(n)}</option>`).join('')}</optgroup>` : ''}<option value="-">Not in my stock</option><optgroup label="All your stock">${L.map(n => `<option>${esc(n)}</option>`).join('')}</optgroup></select>`;
const question = (x, L) => `<li class="vq"><div><strong>${uni(x.n)}</strong><span class="s">${pl(x.q, 'sold')} at the till</span></div>
 <button class="oui" data-vo="${esc(x.n)}" data-vn="${esc(x.choix[0])}">It’s “${uni(x.choix[0])}”</button>${quoi(x, x.choix.slice(1), L, 1)}</li>`;
let tous = 0;

const apercu = () => {
  const { V, R } = calcule(), n = aNoter(R), L = noms(), deja = R.sur.length && !n, inc = R.inconnu.slice(0, tous ? 1e3 : 30);
  e.titre('Check before logging', [periode(V), F.nom].filter(Boolean).join(' · '), 'Stock');
  if (!V.L.length && !V.poids.length) return `<div class="ex"><p>${V.futur ? 'All the sales in this file are in the future. Check your till’s date.' : F.relie ? 'No sales that day.' : 'No sales in this file.'}</p></div>${choisir('Choose another file', 1)}`;
  return `${jours(V)}
 ${R.doute.length ? `<h3>Is it the same product?</h3><ul class="vqs">${R.doute.slice(0, 40).map(x => question(x, L)).join('')}</ul>` : ''}
 ${R.sur.length ? `<h3>In your stock</h3><ul>${R.sur.map(ligne).join('')}</ul>` : ''}
 ${R.inconnu.length ? `<details ${R.sur.length || R.doute.length ? '' : 'open'}><summary>${pl(R.inconnu.length, 'item')} not in your stock</summary><p class="s">Not logged. If one of them is in your stock under another name, choose it: I’ll remember.</p>
 <ul class="vqs">${inc.map(x => `<li class="vq"><div><strong>${uni(x.n)}</strong><span class="s">${pl(x.q, 'sold')} at the till</span></div>${quoi(x, [], L)}</li>`).join('')}</ul>${inc.length < R.inconnu.length ? '<button data-vp>See all</button>' : ''}</details>` : ''}
 ${R.jamais.length ? `<details><summary>${pl(new Set(R.jamais.map(v => v.n)).size, 'article')} set aside</summary><p class="s">You told me they’re not in your stock.</p><button data-vr>Ask me again</button></details>` : ''}
 ${V.poids.length ? `<details><summary>${pl(V.poids.length, 'product')} sold by weight</summary><p class="s">IRBAH counts in items. What’s sold by weight isn’t logged: ${esc(V.poids.slice(0, 8).map(v => v.n).join(', '))}${V.poids.length > 8 ? '…' : ''}</p></details>` : ''}
 ${V.futur && V.L.length ? '<p class="s">Sales dated in the future were left out.</p>' : ''}
 ${n ? `<button class="p large colle plein" data-vok>Log: ${pl(n, mot())}</button>` : deja ? `<div class="ex"><p>Nothing more to log${R.doute.length ? ' yet' : ': it’s all there already'}.</p></div>` : ''}
 ${choisir('Choose another file')}`;
};

const ecran = () => {
  if (F?.attente) { e.titre('Sales from your till', F.relie ? `Reading sales from ${F.nom}…` : 'Reading the file…', 'Stock'); return '<p class="s rien">One moment…</p>'; }
  if (pret()) return apercu();
  e.titre('Sales from your till', F?.lignes ? F.nom : Liaison.nom() ? 'You check, then everything is logged at once.' : 'One file, and all the day’s sales are logged.', 'Stock');
  return F?.lignes ? demande() : accueil();
};

/* --- Noter --- */
const valide = () => {
  const { R } = calcule(), n = aNoter(R);
  if (!n) return;
  const s = S(), annule = e.snap(), avant = F;
  for (const g of R.sur) for (const j of g.jours) {
    let x = j.note;
    const L = s.lots.filter(l => net(l.n) == g.k && !l.ex && !e.dead(l)).sort((a, b) => a.e.localeCompare(b.e));
    for (const l of L) { if (x < 1) break; const m = Math.min(x, l.q); e.agir(l, 'ok', m, '', j.b); x -= m; }
  }
  // des ventes d'hier peuvent arriver après celles d'aujourd'hui : l'historique reste rangé par jour
  s.hist.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
  F = null; tous = 0; e.va('2');
  toast(`${pl(n, mot())}, according to your till`, () => { annule(); F = avant; e.va('2', { s: 'ventes' }); });
};
const repond = (n, v) => { memo().n[Caisse.simple(n)] = v == '-' ? '' : v; e.save(); e.draw(); };

const clic = d => {
  if (d.vl) relie(Liaison.recule(Liaison.auj(), +d.vl));
  else if ('vok' in d) valide();
  else if (d.vo) repond(d.vo, d.vn);
  else if ('vp' in d) { tous = 1; e.draw(); }
  else if ('vr' in d) { const m = memo().n; for (const k in m) if (m[k] === '') delete m[k]; e.save(); e.draw(); }
  else if (d.vj) { const h = Argent.plus(now(), -1); F.per = d.vj == 'j' ? { a: now(), b: now(), k: 'j' } : d.vj == 'h' ? { a: h, b: h, k: 'h' } : { a: h, b: h, k: 'p' }; e.draw(); }
  else return false;
  return true;
};
const change = x => {
  const d = x.dataset;
  if (x.id == 'vf') { if (x.files[0]) ouvre(x.files[0]); }
  else if (d.vt) { if (x.value) repond(d.vt, x.value); }
  else if (d.vc) {
    F.col[d.vc] = x.value === '' ? null : +x.value;
    if (F.col.nom != null && F.col.nom === F.col.qte) { F.col[d.vc] = null; toast('The name and the quantity are in two different columns.'); }
    if (pret()) { memo().c[entete(F)] = [F.col.nom, F.col.qte, F.col.jour]; e.save(); }
    e.draw();
  }
  else if (d.vd) {
    if (!x.value || x.value > now()) return e.draw();
    F.per[d.vd] = x.value;
    if (F.per.a > F.per.b) F.per[d.vd == 'a' ? 'b' : 'a'] = x.value;
    e.draw();
  }
  else return false;
  return true;
};
const oublie = () => { F = null; tous = 0; };
return { ecran, clic, change, oublie };
};
