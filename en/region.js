// Irbah en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* Ce qui change d'un pays anglophone à l'autre : la monnaie, l'ordre jour/mois, le nom de la taxe. Rien n'est envoyé : tout reste sur l'appareil.
   Au départ, Irbah regarde le fuseau horaire du téléphone (Londres → £, Dublin → €, New York → $). Le commerçant peut changer dans « My business ». */
const Region = (() => {
  const lit = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, note = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const fuseau = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { return ''; } })();
  const USA = /^(US\/|Pacific\/Honolulu|America\/(New_York|Detroit|Chicago|Denver|Boise|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Nome|Adak|Metlakatla|Yakutat|Menominee|Indianapolis|Louisville|Indiana\/|Kentucky\/|North_Dakota\/))/;
  const CANADA = /^(Canada\/|America\/(Toronto|Vancouver|Montreal|Edmonton|Winnipeg|Halifax|Regina|St_Johns|Moncton|Whitehorse|Yellowknife|Iqaluit|Glace_Bay|Goose_Bay))/;
  const usa = USA.test(fuseau), gst = CANADA.test(fuseau) || /^(Australia|Pacific\/Auckland|NZ|Asia\/(Singapore|Kolkata|Calcutta))/.test(fuseau);
  const DEVISES = { GBP: '£', USD: '$', EUR: '€' };
  const defaut = usa || gst && !/^Asia/.test(fuseau) ? 'USD' : /^(Europe\/(?!London|Jersey|Guernsey|Isle_of_Man|Belfast)|Africa\/Ceuta|Atlantic\/(Canary|Madeira|Azores))/.test(fuseau) ? 'EUR' : 'GBP';
  const R = {
    DEVISES, get cur() { const c = lit('nivo-monnaie'); return Object.hasOwn(DEVISES, c) ? c : defaut; }, get sym() { return DEVISES[R.cur]; },
    get us() { const v = lit('nivo-dates'); return v ? v == 'mdy' : usa; }, get loc() { return R.us ? 'en-US' : 'en-GB'; },
    monnaie(c) { if (Object.hasOwn(DEVISES, c)) note('nivo-monnaie', c); }, dates(v) { note('nivo-dates', v == 'mdy' ? 'mdy' : 'dmy'); },
    eur: n => n.toLocaleString(R.loc, { style: 'currency', currency: R.cur, currencyDisplay: 'narrowSymbol' }),
    px: v => R.sym + v,
    // « 1,250.50 », « £1250.5 » et même « 0,95 » → « 1250.50 », « 1250.5 », « 0.95 » ; le reste est rendu tel quel, et sera refusé
    nb: v => { const t = String(v ?? '').replace(/[\s\u00a0\u202f€£$]/g, ''); return /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t) ? t.replace(/,/g, '') : /^\d+,\d{1,2}$/.test(t) ? t.replace(',', '.') : t; },
    // « 3 products », « 1 product », « 2 sold » : en anglais, zéro est au pluriel, et ces mots-ci ne changent pas
    pl: (n, w) => n.toLocaleString(R.loc) + ' ' + (n == 1 || /^(sold|used|thrown away|past the date|logged|saved|unsold|possible)$/.test(w) ? w : /^day of /.test(w) ? 'days' + w.slice(3) : /(s|x|ch|sh)$/.test(w) ? w + 'es' : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's'),
    ord: n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'),
    taxe: usa ? 'sales tax' : gst ? 'GST' : 'VAT', get Taxe() { return R.taxe[0].toUpperCase() + R.taxe.slice(1); },
    get tauxEx() { return usa ? '8.25' : gst ? '10' : /Dublin/.test(fuseau) ? '23' : '20'; },
    get JJ() { return R.us ? 'MM/DD/YY' : 'DD/MM/YY'; }, get J1() { return R.us ? '12/27/26' : '27/12/26'; },
    // un poids écrit à la française : la virgule devient un point, et les centilitres des millilitres
    poids: (v, u) => { v = String(v || '').replace(',', '.'); u = String(u || ''); return u == 'cl' && +v ? +v < 100 ? { v: String(+(v * 10).toFixed(1)), u: 'ml' } : { v: String(+(v / 100).toFixed(3)), u: 'L' } : { v, u }; },
    // les découpes se pèsent en kilos, en livres aux États-Unis
    get KG() { return R.us ? 'lb' : 'kg'; }, get KILO() { return R.us ? 'pound' : 'kilo'; },
    jm: (j, m, a) => (R.us ? [m, j, a] : [j, m, a]).filter(x => x != null && x !== '').map(x => String(x).padStart(2, '0')).join('/'),
    jma: d => R.jm(d.slice(8), d.slice(5, 7), d.slice(0, 4)),
  };
  return R;
})();
if (typeof module != 'undefined') module.exports = Region;
