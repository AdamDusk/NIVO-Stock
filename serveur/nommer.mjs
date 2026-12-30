// Le nom d'un produit d'Open Food Facts, comme on le dit en France. Mêmes règles que outils/produits.py (vérifié par outils/relais.mjs).
const U = { g: 'g', gr: 'g', gramme: 'g', grammes: 'g', kg: 'kg', ml: 'ml', cl: 'cl', l: 'L', litre: 'L', litres: 'L' };
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', eacute: 'é', egrave: 'è', agrave: 'à', ccedil: 'ç', ecirc: 'ê', ocirc: 'ô', icirc: 'î', oelig: 'œ', reg: '®', trade: '™', deg: '°' };
const clair = s => String(s ?? '').replace(/&(?:#x([\da-f]{1,6})|#(\d{1,7})|([a-z]{2,8}));/gi, (t, h, d, n) => {
  const c = h ? parseInt(h, 16) : d ? +d : 0;
  return n ? ENT[n.toLowerCase()] ?? t : c > 0 && c < 0x110000 ? String.fromCodePoint(c) : '';
});
const num = x => String(+(+x).toFixed(3)).replace('.', ',');
const usuel = (f, u) => u == 'kg' && f < 1 ? [num(f * 1000), 'g'] : u == 'L' && f < 1 ? [num(f * 100), 'cl'] : u == 'ml' && f >= 100 && f % 10 == 0 ? [num(f / 10), 'cl'] : [num(f), u];

// fin et début de mot, accents compris : « 7 légumes » n'est pas 7 litres
const F = '(?![\\p{L}\\p{N}_])', D = '(^|[^\\p{L}\\p{N}_])', R = (t, f = 'u') => new RegExp(t.replaceAll('«', D).replaceAll('»', F), f);
const UN_L = R('«(\\d)\\s*l(?:itres?)?\\s*(\\d{1,2})»(?!\\s*(?:g|cl|ml|kg|x|%))', 'gu'), INV = R('«(\\d+(?:[.,]\\d+)?\\s*(?:kg|gr?|ml|cl|l))\\s*[x×*]\\s*(\\d{1,2})»', 'gu');
const LOT = R('(\\d+)\\s*[x×*]\\s*(\\d+(?:[.,]\\d+)?)\\s*(kg|gr?|ml|cl|l)»'), UN = R('(\\d+(?:[.,]\\d+)?)\\s*(kg|grammes?|gr?|ml|cl|litres?|l)»');
const QUEUE = R('[\\s,(\\-]*(?:\\d+\\s*[x×]\\s*)?«\\d+(?:[.,]\\d+)?\\s?(?:kg|gr?|ml|cl|l|litres?)»\\.?\\)?\\s*$', 'iu');

export const poids = brut => {
  let q = clair(brut).toLowerCase().trim();
  q = q.replace(UN_L, '$1$2.$3 l'); // 1L5
  q = q.replace(INV, '$1$3 x $2'); // 33 cl x 6
  let m = LOT.exec(q);
  if (m && +m[1] > 1 && +m[1] <= 100) return { lot: +m[1], vu: usuel(+m[2].replace(',', '.'), U[m[3]]) };
  m = UN.exec(q);
  const f = m ? +m[1].replace(',', '.') : 0;
  if (!m || !(f > 0 && f < 1e5)) return { lot: 1, vu: ['', ''] };
  const u = U[m[2]];
  return { lot: 1, vu: u == 'ml' && f >= 1000 ? usuel(f / 1000, 'L') : u == 'cl' && f >= 100 ? usuel(f / 100, 'L') : u == 'g' && f >= 1000 ? usuel(f / 1000, 'kg') : usuel(f, u) };
};

const plat = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
const net = s => clair(clair(s)).replace(/[<>\t\\"]/g, ' ').replace(/\s+/g, ' ');
const bords = (s, c) => { let a = 0, b = s.length; while (a < b && c.includes(s[a])) a++; while (b > a && c.includes(s[b - 1])) b--; return s.slice(a, b); };
const criant = s => s.length > 3 && s == s.toUpperCase() && s != s.toLowerCase();

// l = 'en' : le nom anglais d'abord, pour la version anglaise de l'appli
export const nommer = (p, l = 'fr') => {
  const en = l == 'en', autre = en ? p.generic_name_en : p.generic_name_fr;
  let brut = (en ? p.product_name_en : p.product_name_fr) || p.product_name || autre || '', lot = 1, v = '', u = '';
  if (/^\s*(chargement|loading|unknown|inconnu|produit inconnu|sans nom|undefined|null|test|xxx+)\b[\s.…]*$/i.test(brut)) brut = '';
  for (const q of [p.quantity, brut, autre]) { ({ lot, vu: [v, u] } = poids(q)); if (v) break; } // le poids : la case prévue, sinon dans le nom
  if (v.length > 7) v = u = '';
  let n = bords(net(brut), ' -,.;:*');
  if (v) n = bords(n.replace(QUEUE, ''), ' -,') || n;
  let b = net(String(p.brands || '').split(',')[0]).trim();
  if (criant(n)) n = n[0].toUpperCase() + n.slice(1).toLowerCase();
  if (criant(b)) b = b.toLowerCase().replace(/(^|[^\p{L}\p{M}])(\p{L})/gu, (t, a, c) => a + c.toUpperCase());
  if (b && (plat(n).length < 3 || /mineraa?l[ -]?wa(?:ter|sser)|agua mineral|acqua minerale|^(?:spring |natural |still )*water$/i.test(n))) n = plat(n).length < 3 ? b : en ? b + ' water' : 'Eau ' + b;
  if (n) n = n[0].toUpperCase() + n.slice(1);
  if (b && plat(b) && !plat(n).includes(plat(b.split(/[ -]/)[0])) && !/\b(sas|sarl|s\.?a\.?\/?n\.?v|gmbh|services|ltd|bv|inc)\b/i.test(b) && n.length + b.length < 52) n += ' ' + b;
  if (lot > 1) n = n.slice(0, 46) + (en ? ' x' : ' lot de ') + lot;
  n = n.slice(0, 60).replace(/[\ud800-\udbff]$/, '').trim(); // jamais un symbole coupé en deux
  return n ? { n, v, u } : null;
};
