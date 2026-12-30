// Fabrique le dossier « dist » pour Cloudflare Pages (irbah.pages.dev) : le site, sans ce que .assetsignore écarte.
// Réglages du projet Pages : commande « node outils/pages.js », dossier de sortie « dist ». Le relais est dans functions/, Cloudflare le trouve tout seul.
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), D = path.join(R, 'dist'), lu = f => fs.readFileSync(path.join(R, f), 'utf8');
const hors = new Set([...lu('.assetsignore').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')), '.assetsignore']);
const s = lu('serveur.js'), val = k => RegExp(k + ":'([^']*)'").exec(s)[1], f = lu('functions/relais/[[chemin]].js');
for (const v of [val('url'), val('cle')]) if (!f.includes(`'${v}'`)) { console.log('RATÉ : functions/relais ne va pas avec serveur.js'); process.exit(1); }
fs.rmSync(D, { recursive: true, force: true }); let n = 0;
for (const x of fs.readdirSync(R)) if (!hors.has(x)) { fs.cpSync(path.join(R, x), path.join(D, x), { recursive: true }); n++; }
const compte = d => fs.readdirSync(d, { withFileTypes: true }).reduce((t, e) => { const p = path.join(d, e.name); if (e.isDirectory()) return t + compte(p); const o = fs.statSync(p).size; if (o > 25 * 2 ** 20) { console.log('RATÉ : trop lourd pour Pages (25 Mo)', p); process.exit(1); } return t + 1; }, 0);
console.log(`dist : ${n} entrées, ${compte(D)} fichiers`);
