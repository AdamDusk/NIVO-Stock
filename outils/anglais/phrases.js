/* Les phrases d'un fichier JavaScript, entières : `D’après ${n} factures` devient « D’après {0} factures », pour pouvoir changer l'ordre des mots.
   phrases(source) → [{d,f,cle,trous:[[d,f],…],q}] : place dans le fichier, texte à traduire, place de chaque ${ }, guillemet. */
const { jetons } = require('./lecture.js');
const net = t => t.replace(/\u00a0|\u202f|\\u00a0/g, ' ');
const lettres = t => /\p{L}/u.test(t.replace(/\{\d+\}|\\u[\da-f]{4}|\\[ntr]|&\w+;/g, ''));
const DIT = /(?:aria-label|placeholder|title|alt|aria-description|label)="$/;
const ICONE = /^\s*(?:I|PI|B\.PI|G\.PI|e\.I|Icones)\.\w+\s*$|^\s*(?:I|PI|e\.I)\[/;
function phrases(s, L = jetons(s)) {
  const M = [], G = new Map();
  for (const j of L) if (j.g) { if (!G.has(j.g)) G.set(j.g, []); G.get(j.g).push(j); }
  // suite = [{d,t}] morceaux fixes, ou {trou:[d,f]}
  const lire = (suite, q, debut) => {
    let run = null, etat = debut, val = null; // etat : '' texte, '<' balise ; val : attribut dit en cours
    const ajoute = (r, x) => { if (x.trou || x.t) r.push(x); };
    const finir = r => { if (!r) return; r = r.slice(); // blancs et icônes des bords
      for (;;) { const a = r[0]; if (!a) return; if (a.trou) { if (ICONE.test(s.slice(...a.trou))) { r.shift(); continue; } break; } const n = a.t.match(/^\s*/)[0].length; if (n == a.t.length) { r.shift(); continue; } if (n) r[0] = { d: a.d + n, t: a.t.slice(n) }; break; }
      for (;;) { const a = r.at(-1); if (!a) return; if (a.trou) { if (ICONE.test(s.slice(...a.trou))) { r.pop(); continue; } break; } const t = a.t.replace(/\s+$/, ''); if (!t) { r.pop(); continue; } r[r.length - 1] = { d: a.d, t }; break; }
      let n = 0; const trous = [], cle = net(r.map(x => x.trou ? (trous.push(x.trou), `{${n++}}`) : x.t).join('')); if (!lettres(cle)) return;
      const a = r[0], z = r.at(-1); M.push({ d: a.trou ? a.trou[0] - 2 : a.d, f: z.trou ? z.trou[1] + 1 : z.d + z.t.length, cle, trous, q }); };
    run = etat == '' ? [] : null; let vu = '';
    for (const x of suite) {
      if (x.trou) { if (etat == '') run.push(x); else if (val) val.push(x); vu += '\u0001'; continue; }
      let k = 0; const t = x.t;
      while (k < t.length) {
        if (etat == '') { const y = t.slice(k).search(/<[a-z\/!]/i), f = y < 0 ? t.length : k + y; ajoute(run, { d: x.d + k, t: t.slice(k, f) }); k = f; if (y >= 0) { finir(run); run = null; etat = '<'; vu = ''; } }
        else if (etat == '<') { const c = t[k]; vu += c; k++; if (c == '"') { etat = '"'; val = DIT.test(vu) ? [] : null; vu = ''; } else if (c == '>') { etat = ''; run = []; } }
        else { const y = t.indexOf('"', k), f = y < 0 ? t.length : y; if (val) ajoute(val, { d: x.d + k, t: t.slice(k, f) }); k = f; if (y >= 0) { finir(val); val = null; etat = '<'; vu = '"'; k++; } }
      }
    }
    if (etat == '') finir(run); if (val) finir(val);
  };
  for (const j of L) {
    if (j.q == '/' || j.g) continue;
    // une chaîne qui commence au milieu d'une balise : « " aria-label="Fermer">X »
    const a = j.t.split('>')[0], milieu = !/</.test(a) && />/.test(j.t) && /="|"/.test(a); lire([{ d: j.d, t: j.t }], j.q, milieu ? (/^[^"=<>]*"/.test(j.t) && !/^\s*[\w-]+="/.test(j.t) ? '"' : '<') : '');
  }
  for (const Q of G.values()) { const suite = []; Q.forEach((j, i) => { suite.push({ d: j.d, t: j.t }); if (j.suite) suite.push({ trou: [j.f + 2, Q[i + 1].d - 1] }); }); lire(suite, '`', ''); }
  return M.sort((a, b) => a.d - b.d || b.f - a.f);
}
module.exports = { phrases, net };
