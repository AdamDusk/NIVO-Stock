/* Irbah en anglais, fabriqué à partir d’Irbah en français : un seul code, deux langues.
   node outils/anglais.js          → fabrique en/*.js, en.html, try.html, discover.html, story.html, en-privacy.html
   Appelé par outils/version.js. Rien n'est traduit automatiquement : tout vient de outils/anglais/.
     textes.txt    une phrase par ligne : le français, une tabulation, l'anglais ({0}, {1}… : ce que l'appli met à cet endroit ; « = » : ne pas traduire)
     garde.txt     les mots techniques, jamais montrés
     retouches.js  les endroits où il ne suffit pas de traduire (dates, montants, pluriels)
     ecrits/       les fichiers écrits directement en anglais (la conversation avec Leo, les métiers)
   Une phrase française ajoutée dans l'appli et oubliée ici fait échouer la fabrication : l'anglais ne prend jamais de retard en silence.
   Dans l'anglais : {TAX} = VAT, GST ou sales tax ; {C} = £, $ ou € ; {C0.95} = £0.95 ; {JJ} = DD/MM/YY ; {J1} = 27/12/26 ; {KG} et {KILO} = lb et pound aux États-Unis. « ' » et « " » deviennent les bons signes. */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), A = path.join(__dirname, 'anglais');
const { jetons } = require('./anglais/lecture.js'), { phrases, net } = require('./anglais/phrases.js');
const lu = f => fs.readFileSync(f, 'utf8');
const joli = t => t.replace(/'/g, '’').replace(/(^|[\s(])"(?=[^=\s])/g, '$1“').replace(/(?<=[^\s=])"(?=[\s.,:;?!)]|$)/g, '”');
function dictionnaire() {
  const D = new Map(); for (const l of lu(path.join(A, 'textes.txt')).split('\n')) { if (!l || l[0] == '#') continue; const [f, e] = l.split('\t'); if (e == null) throw Error('textes.txt, ligne sans traduction : ' + l); if (D.has(f) && D.get(f) != e) throw Error('textes.txt, deux traductions : ' + f); D.set(f, e == '=' ? f.replace(/^(?:[a-z-]+:(?=[^\s\/]))?!?/, '') : e); }
  return D;
}
const GARDE = () => new Set(lu(path.join(A, 'garde.txt')).split('\n').filter(l => l && !l.startsWith('# ')));
// les signes d'un pays : {TAX}, {C}… deviennent du code. Au début d'une phrase, la taxe prend une majuscule
const signes = t => t.replace(/(^|[.!?] )\{TAX\}/g, '$1${Region.Taxe}').replace(/\{TAX\}/g, '${Region.taxe}').replace(/\{C\}/g, '${Region.sym}').replace(/\{C([\d.]+)\}/g, "${Region.px('$1')}").replace(/\{(JJ|J1|KG|KILO)\}/g, '${Region.$1}');
const code = c => /\\\\|\|.*\|.*\||^#version|^[#.\w\[{} ,:="'-]+\]$/.test(c) || c.length < 2 && !/\p{L}/u.test(c); // une liste de mots, un bout d'expression, un sélecteur : jamais montré
const bref = c => /^[^\s\u00c0-\u017f’«»{}A-Z]*$/.test(c);
// ce qui reste d'un gabarit ou d'une chaîne sans texte : les espaces d'avant « : ; ! ? % » n'existent pas en anglais
const nettoie = t => t.replace(/(?:\\u00a0|\u00a0|\u202f)(?=[:;!?%»])/g, '').replace(/(\d) %/g, '$1%').replace(/^( ?)%$/, '%').replace(/^ (?=[:;](?: |\\n))/, '').replace(/^ %/, '%');
function traduire(nom, s, { D, garde, retouches, manque, sert }) {
  const P = []; // retouches : [français exact, anglais, combien de fois] ; le nombre est vérifié
  for (const [f, a, n = 1] of retouches) { let i = -1, k = 0; while ((i = s.indexOf(f, i + 1)) >= 0) { P.push({ d: i, f: i + f.length, r: () => a }); k++; } if (n == '*' ? !k : k != n) manque.push([nom, `retouche trouvée ${k} fois au lieu de ${n}`, f.slice(0, 160)]); }
  P.sort((a, b) => a.d - b.d); for (let i = 1; i < P.length; i++) if (P[i].d < P[i - 1].f) { if (P[i].f <= P[i - 1].f || P[i].d == P[i - 1].d) { P.splice(i--, 1); continue; } throw Error(nom + ' : deux retouches se chevauchent : ' + s.slice(P[i].d, P[i].f).slice(0, 80)); }
  const pris = (d, f) => P.some(p => p.d <= d && p.f >= f), coupe = (d, f) => P.find(p => p.d < f && p.f > d && !(p.d >= d && p.f <= f));
  const L = jetons(s), Ph = phrases(s, L).filter(p => !pris(p.d, p.f) && !code(p.cle)), E = [...P];
  const anglais = p => { // le texte anglais d'une phrase, ou null s'il ne faut pas y toucher
    const pl = p.q != '`' && /\bpl\((?:[^()`]|\([^()]*\))*,\s*$/.test(s.slice(Math.max(0, p.d - 90), p.d - 1));
    if (bref(p.cle) && !pl) { // un mot collé à d'autres (« ' et ' ») est du texte : il doit être traduit, même s'il est dans garde.txt
      const colle = p.q != '`' && /[\s\u00a0]/.test(s[p.d - 1] + s[p.f]), k = [nom + ':!' + p.cle, '!' + p.cle].find(k => D.has(k)); if (k) { sert.add(k); return D.get(k) == p.cle ? null : D.get(k); } if (!garde.has(p.cle) || colle) manque.push([nom, colle ? 'mot collé' : 'mot à trier', p.cle, s.slice(p.d - 40, p.f + 30).replace(/\n/g, ' ')]); return null; }
    const k = D.has(nom + ':' + p.cle) ? nom + ':' + p.cle : p.cle; if (!D.has(k)) { manque.push([nom, 'à traduire', p.cle]); return null; } sert.add(k); const e = D.get(k); return e == p.cle ? null : joli(e); };
  const mis = (p, e) => { const z = signes(e).replace(/`/g, '\\`'); return z.replace(/(?<!\$)\{(\d+)\}/g, (_, i) => { if (!p.trous[i]) throw Error(`${nom} : {${i}} n'existe pas dans « ${p.cle} »`); return '${' + rendre(...p.trous[i]) + '}'; }); };
  const traites = [];
  for (const j of L) {
    if (j.q == '/') continue;
    if (!j.g) { // chaîne : on la refait en entier
      const M = Ph.filter(p => p.q != '`' && p.d >= j.d && p.f <= j.f), serre = x => /^[:;?!%]/.test(x.e) && x.d > j.d && /[ \u00a0]/.test(s[x.d - 1]) ? { ...x, d: x.d - 1 } : x; // pas d'espace devant « : »
      if (pris(j.d - 1, j.f + 1)) continue; if (coupe(j.d - 1, j.f + 1)) { if (M.some(p => !pris(p.d, p.f))) manque.push([nom, 'retouche qui coupe une chaîne', j.t.slice(0, 160)]); continue; }
      const dedans = P.filter(p => p.d >= j.d && p.f <= j.f); let o = '', k = j.d, code = false, b = [...M.map(p => ({ d: p.d, f: p.f, e: anglais(p), p })).filter(x => x.e != null).map(serre), ...dedans.map(p => ({ d: p.d, f: p.f, brut: p.r() }))].sort((x, y) => x.d - y.d);
      if (!b.length) { const n = nettoie(j.t); if (n != j.t) E.push({ d: j.d, f: j.f, r: () => n }); continue; }
      for (const x of b) { o += nettoie(s.slice(k, x.d)); if (x.brut != null) o += x.brut; else { const z = signes(x.e); if (z.includes('${')) code = true; o += z; } k = x.f; } o += nettoie(s.slice(k, j.f));
      E.push(code ? { d: j.d - 1, f: j.f + 1, r: () => '`' + o.replace(/`/g, '\\`').replace(/\\'/g, "'") + '`' } : { d: j.d, f: j.f, r: () => o }); continue; }
    traites.push(j);
  }
  for (const p of Ph) if (p.q == '`') { const x = coupe(p.d, p.f); if (x) { manque.push([nom, 'retouche qui coupe une phrase', p.cle.slice(0, 160), s.slice(x.d, x.f).slice(0, 80)]); continue; } const e = anglais(p); if (e == null) continue; if (P.some(y => y.d >= p.d && y.f <= p.f && !p.trous.some(t => t[0] <= y.d && t[1] >= y.f))) { manque.push([nom, 'retouche dans une phrase', p.cle.slice(0, 160), P.filter(y => y.d >= p.d && y.f <= p.f).map(y => s.slice(y.d, y.f).slice(0, 60)).join(' // ')]); continue; } E.push({ d: p.d - (/^[:;?!%]/.test(e) && /[ \u00a0]/.test(s[p.d - 1])), f: p.f, r: () => mis(p, e) }); }
  // les morceaux de gabarit sans texte : seulement les espaces à la française
  for (const j of traites) { let k = j.d; const B = E.filter(x => x.f > j.d && x.d < j.f).sort((a, b) => a.d - b.d); const pose = (d, f) => { if (f <= d) return; const t = s.slice(d, f), n = nettoie(t); if (n != t) E.push({ d, f, r: () => n }); }; for (const x of B) { if (x.d > k) pose(k, x.d); k = Math.max(k, x.f); } pose(k, j.f); }
  E.sort((a, b) => a.d - b.d || b.f - a.f);
  function rendre(d, f) { let o = '', k = d; for (const x of E) { if (x.d < k || x.d < d) continue; if (x.f > f) { if (x.d >= f) break; continue; } o += s.slice(k, x.d) + x.r(); k = x.f; } return o + s.slice(k, f); }
  return rendre(0, s.length);
}
/* une page : les textes entre les balises et dans les attributs lus à voix haute */
function page(nom, s, { D, retouches, manque, sert }) {
  for (const [f, a, n = 1] of retouches) { if (f instanceof RegExp) { if (!s.match(f)) throw Error(nom + ' : rien pour ' + f); s = s.replace(f, a); continue; } const k = s.split(f).length - 1; if (n == '*' ? !k : k != n) throw Error(`${nom} : ${k} fois au lieu de ${n} : ${f.slice(0, 110)}`); s = s.split(f).join(a); }
  const dit = t => { const c = net(t).trim().replace(/\s+/g, ' '); if (!/\p{L}/u.test(c.replace(/&\w+;/g, '')) || /^[a-z-]+:|^https?:/.test(c)) return t; const k = D.has(nom + ':' + c) ? nom + ':' + c : c; if (!D.has(k)) { manque.push([nom, 'à traduire', c]); return t; } sert.add(k); return t.match(/^\s*/)[0] + joli(D.get(k)) + t.match(/\s*$/)[0]; };
  const garde = []; s = s.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<!--[\s\S]*?-->/g, x => { garde.push(x); return `<\u0000${garde.length - 1}>`; });
  s = s.replace(/>([^<]+)</g, (_, t) => '>' + dit(t) + '<').replace(/\b(aria-label|placeholder|title|alt|content|data-\w*dit)="([^"]*)"/g, (x, a, t) => a == 'content' && !/[ ’]/.test(t) || /^(width=|default-src|telephone=)/.test(t) ? x : `${a}="${dit(t)}"`);
  return s.replace(/<\u0000(\d+)>/g, (_, i) => garde[i]);
}
function fabrique(demo) {
  const D = dictionnaire(), garde = GARDE(), T = require('./anglais/retouches.js'), manque = [], sert = new Set(), S = {}, o = { D, garde, manque, sert };
  const ecrits = fs.existsSync(path.join(A, 'ecrits')) ? fs.readdirSync(path.join(A, 'ecrits')) : [], tete = t => '// Irbah en anglais, fabriqué par outils/anglais.js : ne pas modifier ici\n' + t;
  for (const f of fs.readdirSync(R).filter(f => /\.js$/.test(f) && !/^sw/.test(f))) { if (T.copie.includes(f.slice(0, -3))) { let s = lu(path.join(R, f)); for (const [a, b] of T[f.slice(0, -3)] || []) { if (!s.includes(a)) manque.push([f, 'retouche introuvable', a]); s = s.split(a).join(b); } S['en/' + f] = tete(s); continue; } if (ecrits.includes(f)) { S['en/' + f] = tete(lu(path.join(A, 'ecrits', f))); continue; } S['en/' + f] = tete(traduire(f.slice(0, -3), lu(path.join(R, f)), { ...o, retouches: [...(T[f.slice(0, -3)] || []), ...T.partout.filter(x => lu(path.join(R, f)).includes(x[0]))] })); }
  S['vitrine/site-en.js'] = tete(traduire('site', lu(path.join(R, 'vitrine/site.js')).replace(/vitrine\/(?=\$|grand|metier)/g, 'vitrine/en/'), { ...o, retouches: T.site }));
  S['en/region.js'] = tete(lu(path.join(A, 'region.js')));
  for (const [de, vers, r] of T.pages) S[vers] = page(vers.replace('.html', ''), de == 'demo.html' ? demo : lu(path.join(R, de)), { ...o, retouches: r });
  return { S, manque, inutile: [...D.keys()].filter(k => !sert.has(k)) };
}
module.exports = { fabrique, traduire, page };
if (require.main === module) {
  const { S, manque, inutile } = fabrique(lu(path.join(R, 'demo.html')));
  if (manque.length) { const v = new Set(); for (const m of manque) { const k = m.join(' | '); if (v.has(k)) continue; v.add(k); console.log(k); } console.log('RATÉ :', v.size, 'textes sans anglais'); if (!process.argv.includes('force')) process.exit(1); }
  if (inutile.length && process.argv.includes('inutile')) console.log('jamais utilisés :\n' + inutile.join('\n'));
  fs.mkdirSync(path.join(R, 'en'), { recursive: true }); for (const f in S) fs.writeFileSync(path.join(R, f), S[f]); console.log('anglais :', Object.keys(S).length, 'fichiers');
}
