/* L'écran « Ventes de ta caisse » : choisir le fichier, vérifier, noter d'un coup. Les calculs sont dans caisse.js.
   Quand une caisse est reliée (liaison.js), ses ventes arrivent ici de la même façon, sans fichier.
   Le fichier ne quitte pas l'appareil et n'est pas gardé. Rien n'est noté avant le bouton du bas, et tout s'annule.
   Ventes(env) reçoit les outils d'app.js. */
const Ventes = e => {
const { esc, uni, pl, ic, I, net, toast, fd } = e, S = () => e.S(), now = () => e.now();
const mot = () => e.ff() ? 'utilisé' : 'vendu', s_ = n => n > 1 ? 's' : '';

/* le fichier ouvert, seulement en mémoire : { nom, lignes, col, per: {a,b,k}, mal } */
let F = null;
/* ce que le commerçant a répondu : S.imp = { n: { nom de la caisse: nom du stock ou '' }, c: { en-tête: [nom, quantité, jour] } } */
const memo = () => { const i = S().imp ??= {}; i.n ??= {}; i.c ??= {}; return i; };
const entete = f => f.lignes[f.col.ligne].map(Caisse.simple).join('|').slice(0, 300);

const RATE = {
  vieux: 'C’est un ancien fichier Excel (.xls). Dans ta caisse, choisis plutôt CSV ou Excel (.xlsx).',
  pdf: 'C’est un PDF : je ne peux pas le lire. Dans ta caisse, choisis CSV ou Excel.',
  gros: 'Ce fichier est trop gros. Exporte une période plus courte.',
  vide: 'Je ne trouve pas de tableau dans ce fichier. Exporte les ventes par article, en CSV ou en Excel.',
  illisible: 'Je n’arrive pas à lire ce fichier. Essaie avec un export CSV.',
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
    F = L.length ? { nom, relie: 1, lignes: [['Article', 'Format', 'Code', 'Quantité', 'Jour'], ...L.map(x => [x.n, x.v || '', x.c || '', String(x.q), d])], col: { ligne: 0, nom: 0, plus: 1, code: 2, qte: 3, jour: 4 }, per: { a: d, b: d, k: 'j' } }
      : { nom, mal: `${nom} n’a donné aucun produit pour ce jour. Si tu tapes seulement le montant sur ta caisse, elle ne sait pas ce qui est vendu.` };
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
 ${n ? `<h3>${esc(n)}</h3><button class="p large" data-vl="0">Reprendre les ventes du jour</button><button class="large" data-vl="1">Celles d’hier</button><h3>Ou avec un fichier</h3>` : ''}
 <ol class="pas3"><li>Dans ta caisse, ou sur son site, ouvre les ventes <b>par article</b>.</li><li>Choisis la journée, puis « Exporter », en CSV ou en Excel.</li><li>Ouvre ce fichier ici. Je te montre tout avant de noter.</li></ol>
 ${choisir('Choisir le fichier', !n)}
 <p class="s note">Le fichier reste sur ton appareil : il n’est ni envoyé, ni gardé.${n ? '' : ' Ta caisse n’est pas reliée à Irbah.'}</p>${n || !Compte.actif ? '' : '<button class="large" data-do="relie">Relier ma caisse</button>'}`; };

const exemple = c => { const l = F.lignes.slice(F.col.ligne + 1).find(l => l[c]); return l ? ' : ' + String(l[c]).slice(0, 24) : ''; };
const colonne = (k, t, vide) => `<label for="vc-${k}">${t}</label><select id="vc-${k}" data-vc="${k}"><option value="">${vide}</option>${F.lignes[F.col.ligne].map((h, i) => `<option value="${i}" ${F.col[k] === i ? 'selected' : ''}>${esc((h || 'Colonne ' + (i + 1)) + exemple(i))}</option>`).join('')}</select>`;
const demande = () => `<div class="form"><p>Je ne reconnais pas les colonnes de ce fichier. Montre-les-moi une fois, je m’en souviendrai.</p>
 ${colonne('nom', 'Le nom du produit', 'Choisir')}${colonne('qte', 'La quantité vendue', 'Choisir')}${colonne('jour', 'Le jour (facultatif)', 'Pas dans le fichier')}</div>${choisir('Choisir un autre fichier')}`;

const jours = V => {
  if (!V.date) {
    const k = F.per.k, b = (x, t) => `<button data-vj="${x}" aria-pressed="${k == x}">${t}</button>`;
    return `<h3>Ces ventes sont de quand ?</h3><div class="seg" role="group" aria-label="Le jour des ventes">${b('j', 'Aujourd’hui')}${b('h', 'Hier')}${b('p', 'Autre')}</div>
 ${k == 'p' ? `<div class="duo form"><div><label for="va">Du</label><input id="va" type="date" data-vd="a" max="${now()}" value="${F.per.a}"></div><div><label for="vb">Au</label><input id="vb" type="date" data-vd="b" max="${now()}" value="${F.per.b}"></div></div>` : ''}`;
  }
  return '';
};
const periode = V => {
  const D = V.L.map(v => v.b).sort(), a = D[0], b = D.at(-1);
  return !V.date || !a ? '' : a == b ? 'Ventes du ' + fd(a) : `Ventes du ${fd(a)} au ${fd(b)}`;
};
const ligne = g => {
  const T = [`${pl(g.vendu, 'vendu')} en caisse`];
  if (g.deja) T.push(`${g.deja} déjà noté${s_(g.deja)}`);
  if (g.apres) T.push(`<span class="o">${g.apres} arrivé${s_(g.apres)} ou compté${s_(g.apres)} depuis</span>`);
  if (g.manque) T.push(`<span class="o">${g.manque} de plus que ton stock</span>`);
  return `<li class="d"><div><strong>${uni(g.n)}</strong><span class="s">${T.join(' · ')}</span></div><b class="pct">${g.note ? '−' + g.note : '0'}</b></li>`;
};
const noms = () => [...new Map(S().lots.filter(l => !l.ex).map(l => [net(l.n), l.n])).values()].sort((a, b) => a.localeCompare(b));
const quoi = (x, choix, L, doute) => `<select data-vt="${esc(x.n)}" aria-label="${esc(x.n)}, dans ton stock"><option value="">${doute ? 'Non, c’est un autre' : 'Choisir le produit'}</option>${choix.length ? `<optgroup label="Ça ressemble">${choix.map(n => `<option>${esc(n)}</option>`).join('')}</optgroup>` : ''}<option value="-">Pas dans mon stock</option><optgroup label="Tout ton stock">${L.map(n => `<option>${esc(n)}</option>`).join('')}</optgroup></select>`;
const question = (x, L) => `<li class="vq"><div><strong>${uni(x.n)}</strong><span class="s">${pl(x.q, 'vendu')} en caisse</span></div>
 <button class="oui" data-vo="${esc(x.n)}" data-vn="${esc(x.choix[0])}">C’est « ${uni(x.choix[0])} »</button>${quoi(x, x.choix.slice(1), L, 1)}</li>`;
let tous = 0;

const apercu = () => {
  const { V, R } = calcule(), n = aNoter(R), L = noms(), deja = R.sur.length && !n, inc = R.inconnu.slice(0, tous ? 1e3 : 30);
  e.titre('Vérifie avant de noter', [periode(V), F.nom].filter(Boolean).join(' · '), 'Stock');
  if (!V.L.length && !V.poids.length) return `<div class="ex"><p>${V.futur ? 'Toutes les ventes de ce fichier sont dans le futur. Vérifie la date de ta caisse.' : F.relie ? 'Aucune vente ce jour-là.' : 'Aucune vente dans ce fichier.'}</p></div>${choisir('Choisir un autre fichier', 1)}`;
  return `${jours(V)}
 ${R.doute.length ? `<h3>C’est bien le même produit ?</h3><ul class="vqs">${R.doute.slice(0, 40).map(x => question(x, L)).join('')}</ul>` : ''}
 ${R.sur.length ? `<h3>Dans ton stock</h3><ul>${R.sur.map(ligne).join('')}</ul>` : ''}
 ${R.inconnu.length ? `<details ${R.sur.length || R.doute.length ? '' : 'open'}><summary>${pl(R.inconnu.length, 'article')} pas dans ton stock</summary><p class="s">Pas noté${s_(R.inconnu.length)}. Si l’un d’eux est dans ton stock sous un autre nom, choisis-le : je m’en souviendrai.</p>
 <ul class="vqs">${inc.map(x => `<li class="vq"><div><strong>${uni(x.n)}</strong><span class="s">${pl(x.q, 'vendu')} en caisse</span></div>${quoi(x, [], L)}</li>`).join('')}</ul>${inc.length < R.inconnu.length ? '<button data-vp>Tout voir</button>' : ''}</details>` : ''}
 ${R.jamais.length ? `<details><summary>${pl(new Set(R.jamais.map(v => v.n)).size, 'article')} mis de côté</summary><p class="s">Tu m’as dit qu’ils ne sont pas dans ton stock.</p><button data-vr>Me les redemander</button></details>` : ''}
 ${V.poids.length ? `<details><summary>${pl(V.poids.length, 'produit')} au poids</summary><p class="s">Irbah compte en unités. Ce qui est vendu au kilo n’est pas noté : ${esc(V.poids.slice(0, 8).map(v => v.n).join(', '))}${V.poids.length > 8 ? '…' : ''}</p></details>` : ''}
 ${V.futur && V.L.length ? '<p class="s">Des ventes datées dans le futur ont été laissées de côté.</p>' : ''}
 ${n ? `<button class="p large colle plein" data-vok>Noter : ${pl(n, mot())}</button>` : deja ? `<div class="ex"><p>Rien de plus à noter${R.doute.length ? ' pour l’instant' : ' : tout y est déjà'}.</p></div>` : ''}
 ${choisir('Choisir un autre fichier')}`;
};

const ecran = () => {
  if (F?.attente) { e.titre('Ventes de ta caisse', F.relie ? `Je lis les ventes de ${F.nom}…` : 'Je lis le fichier…', 'Stock'); return '<p class="s rien">Un instant…</p>'; }
  if (pret()) return apercu();
  e.titre('Ventes de ta caisse', F?.lignes ? F.nom : Liaison.nom() ? 'Tu vérifies, puis tout est noté d’un coup.' : 'Un fichier, et toutes les ventes du jour sont notées.', 'Stock');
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
  toast(`${pl(n, mot())}, d’après ta caisse`, () => { annule(); F = avant; e.va('2', { s: 'ventes' }); });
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
    if (F.col.nom != null && F.col.nom === F.col.qte) { F.col[d.vc] = null; toast('Le nom et la quantité sont dans deux colonnes différentes.'); }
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
