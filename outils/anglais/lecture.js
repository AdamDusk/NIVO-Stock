/* Trouver les textes d'un fichier JavaScript, sans rien exécuter ni installer.
   jetons(source) → [{d,f,q,t}] : chaque chaîne ('…', "…") et chaque morceau fixe de gabarit (`…${ }…`), avec sa place (d à f, sans les guillemets).
   q : le guillemet ; g : numéro du gabarit (les morceaux d'un même gabarit se suivent), t : le texte tel qu'il est écrit dans le fichier.
   morceaux(jetons) → les textes lisibles : hors des balises, plus aria-label, placeholder, title et alt. */
const AVANT = /(^|[=(,:;!&|?{}[+\-*%~^<>\n]|\b(?:return|typeof|case|in|of|delete|void|throw|new|else|do))\s*$/;
function jetons(s) {
  const L = []; let i = 0, num = 0;
  const code = fin => { // lit du code jusqu'à fin ('}' d'un ${ }) ou la fin du fichier
    let prof = 0, vu = '';
    while (i < s.length) {
      const c = s[i];
      if (c == '/' && s[i + 1] == '/') { i = s.indexOf('\n', i); if (i < 0) i = s.length; continue; }
      if (c == '/' && s[i + 1] == '*') { i = s.indexOf('*/', i) + 2; continue; }
      if (c == '/' && AVANT.test(vu.slice(-12))) { // expression régulière
        const d = i++; let k = false; for (; s[i] != '/' || k; i++) { if (s[i] == '\\') i++; else if (s[i] == '[') k = true; else if (s[i] == ']') k = false; if (s[i] == '\n' || i >= s.length) throw Error('expression régulière mal lue à ' + d + ' : ' + s.slice(d, d + 60)); }
        i++; while (/[a-z]/.test(s[i] || '')) i++; L.push({ d, f: i, q: '/', t: s.slice(d, i) }); vu += 'x'; continue;
      }
      if (c == "'" || c == '"') { const d = ++i; while (s[i] != c) { if (s[i] == '\\') i++; i++; if (i >= s.length) throw Error('chaîne sans fin à ' + d); } L.push({ d, f: i, q: c, t: s.slice(d, i) }); i++; vu += 'x'; continue; }
      if (c == '`') { gabarit(); vu += 'x'; continue; }
      if (c == '{') prof++;
      if (c == '}') { if (fin && !prof) return; prof--; }
      vu = (vu + c).slice(-40); i++;
    }
    if (fin) throw Error('${ } sans fin');
  };
  const gabarit = () => { const g = ++num; let d = ++i; for (;;) { if (i >= s.length) throw Error('gabarit sans fin à ' + d); if (s[i] == '\\') { i += 2; continue; } if (s[i] == '`') { L.push({ d, f: i, q: '`', g, t: s.slice(d, i) }); i++; return; } if (s[i] == '$' && s[i + 1] == '{') { L.push({ d, f: i, q: '`', g, t: s.slice(d, i), suite: 1 }); i += 2; code(true); i++; d = i; continue; } i++; } };
  code(false); return L.sort((a, b) => a.d - b.d);
}
const DIT = /(?:aria-label|placeholder|title|alt|aria-description)="([^"]*)$/;
// etats : où en est chaque gabarit ('' dans le texte, sinon la balise en cours)
function morceaux(L) {
  const M = [], etats = {};
  const pose = (j, a, b) => { const t = j.t.slice(a, b), av = t.match(/^\s*/)[0].length, ap = t.match(/\s*$/)[0].length; if (/\p{L}/u.test(t.replace(/\\u[\da-f]{4}|\\n|\\t|&\w+;/g, ''))) M.push({ d: j.d + a + av, f: j.d + b - ap, t: t.slice(av, t.length - ap), q: j.q }); };
  for (const j of L) {
    if (j.q == '/') continue; let e = j.g ? etats[j.g] ?? '' : '', k = 0; const t = j.t;
    // une chaîne qui commence au milieu d'une balise : « " aria-label="Fermer">X »
    if (!j.g && !/</.test(t.split('>')[0]) && />/.test(t) && /="|"/.test(t.split('>')[0])) e = '<';
    while (k < t.length) {
      if (e == '') { const x = t.slice(k).search(/<[a-z\/!]/i); const f = x < 0 ? t.length : k + x; pose(j, k, f); k = f; if (x >= 0) { e = '<'; } }
      else { // dans une balise : jusqu'à son > hors des guillemets
        let f = k, gu = /="[^"]*$/.test(e); while (f < t.length && (gu || t[f] != '>')) { if (t[f] == '"') gu = !gu; f++; }
        const m = /(aria-label|placeholder|title|alt|aria-description)="([^"]*)(?="|$)/g, z = t.slice(k, f); let y; while (y = m.exec(z)) pose(j, k + y.index + y[1].length + 2, k + y.index + y[0].length);
        const o = DIT.exec(e); if (o) { const w = z.indexOf('"'); pose(j, k, k + (w < 0 ? z.length : w)); }
        e += z; if (f < t.length) { e = ''; f++; } k = f;
      }
    }
    if (j.g) etats[j.g] = j.suite ? e : '';
  }
  return M;
}
module.exports = { jetons, morceaux };
