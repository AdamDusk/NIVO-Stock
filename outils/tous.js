// Lance des essais à la suite et dit la vérité : node outils/tous.js calculs t5 …
// Un essai est bon seulement s'il finit, annonce « 0 problème » et n'a écrit aucune ligne RATÉ ou ARRÊT.
const { spawnSync } = require('child_process'), path = require('path');
const LOTS = { calculs: ['calculs', 'pilotage', 'savoir', 'oral', 'memoire', 'ligne', 'dateur', 'leo_argent', 'reponses', 'resultat', 'caisse', 'metiers', 'geste', 'fiches', 'relais', 'mots_anglais'] };
const L = process.argv.slice(2).flatMap(x => x == 'sans-ecran' ? LOTS.calculs : x);
let rates = [];
for (const f of L) {
  const t0 = Date.now(), r = spawnSync(process.execPath, [path.join(__dirname, f + (f == 'relais' ? '.mjs' : '.js'))], { encoding: 'utf8', timeout: 24e4, maxBuffer: 1e8 });
  const T = (r.stdout + r.stderr).trim().split('\n'), fin = T.at(-1) || '', mal = T.filter(l => /^(RATÉ|ARRÊT)/.test(l)), err = T.filter(l => /^ERREUR/.test(l)); // err : certains essais en provoquent exprès, on ne les montre que si l'essai a raté
  const bon = r.status === 0 && !mal.length && /(^|\D)0 (problème|raté|erreur)/.test(fin);
  console.log(`${bon ? 'ok  ' : 'RATÉ'} ${f} (${Math.round((Date.now() - t0) / 1000)} s) : ${fin.slice(0, 160)}`);
  if (!bon) { rates.push(f); (mal.length || err.length ? [...mal, ...err] : T.slice(-15)).slice(0, 20).forEach(l => console.log('     ' + l.slice(0, 300))); }
}
console.log(rates.length ? 'À corriger : ' + rates.join(', ') : 'Tout est bon');
process.exit(rates.length ? 1 : 0);
