// Irbah en anglais, fabriqué par outils/anglais.js : ne pas modifier ici
/* Le site d’Irbah, pour ses deux pages (la présentation et l’histoire) : la démonstration à toucher, les pages à faire glisser, le nom qui se retourne, le menu, les apparitions au défilement.
   Sans ce fichier, tout reste lisible : la classe « js » ne fait qu'ajouter. Rien n'est envoyé nulle part. */
document.documentElement.classList.add('js');
// l'ancienne adresse, au nom de NIVO : la même page, à la nouvelle
if(location.hostname=='nivo-stock.nivocorporation.workers.dev')location.hostname='irbah.pages.dev';

// la démonstration : les vraies couches de l'appli (l'accueil, la feuille d'un produit, le message), à leur vraie place, en % de leur couche.
// refaite par outils/vitrine/images.js, qui donne aussi ces places
const COUCHES = {
  accueil: [
    ['accueil', 'The Irbah home screen: £23.82, 4 products to sell soon.', 'Start', [9.49, 33.49, 22.02, 5.92]],
    ['demo2', 'Home screen: £15.72, 3 products to sell soon, 1 already checked.', 'Continue', [9.49, 39.41, 30.34, 5.92]],
    ['demo3', 'Home screen: £15.72, 3 products to sell soon, 2 already checked.', 'Continue', [9.49, 39.41, 30.34, 5.92]],
    ['demo4', 'Home screen: £10.22, 2 products to sell soon, 3 already checked.', 'Continue', [9.49, 39.41, 30.34, 5.92]],
    ['demo5', 'All 4 products are done. The marked-down ham is left to sell.'],
  ],
  feuille: [
    ['dates', '1 of 4. Plain yoghurt x4, last day. Sold, marked down or thrown away?', 'Sold: 6', [5.13, 60.1, 89.74, 11.57]],
    ['dates2', '2 of 4. Sliced ham, tomorrow.', 'Mark down 30%', [5.13, 74.07, 43.33, 9.97]],
    ['dates3', '3 of 4. Bagged salad, tomorrow.', 'Sold: 5', [5.13, 60.1, 89.74, 11.57]],
    ['dates4', '4 of 4. Double cream, in 2 days.', 'Sold: 4', [5.13, 60.1, 89.74, 11.57]],
  ],
  mot: [, ['mot1', '£8.10 saved.'], ['mot2', 'Marked down 30%.'], ['mot3', '£5.50 saved.'], ['mot4', '£3.92 saved.']],
};

addEventListener('DOMContentLoaded', () => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], calme = matchMedia('(prefers-reduced-motion:reduce)'), nuit = matchMedia('(prefers-color-scheme:dark)'), barre = $('.barre'), VITE = 'cubic-bezier(.2,.8,.2,1)';
  // sur iPhone, un bouton ne réagit dès qu'on le touche que si la page écoute le toucher
  addEventListener('touchstart', () => {}, { passive: true });

  // apparitions, une seule fois
  const vus = new IntersectionObserver(L => L.forEach(x => { if (x.isIntersecting) { x.target.classList.add('vu'); vus.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  $$('[data-r]').forEach(e => vus.observe(e));

  // l'en-tête prend un fond quand on défile, devient sombre au-dessus des parties sombres, et son bouton ne se dore que si aucun autre n'est à l'écran
  const nuits = $$('body>.nuit,main>.nuit'), teintes = $$('meta[name=theme-color]'), jour = teintes.map(m => m.content); let noire;
  const pose = () => {
    barre.classList.toggle('pose', scrollY > 8); const h = barre.offsetHeight / 2, n = nuits.some(e => { const r = e.getBoundingClientRect(); return r.top <= h && r.bottom > h; });
    if (n != noire) { noire = n; barre.classList.toggle('nuit', n); teintes.forEach((m, i) => m.content = n ? '#1c0d07' : jour[i]); }
  };
  addEventListener('scroll', pose, { passive: true }); addEventListener('resize', pose); pose();
  const dores = new Map(), or = new IntersectionObserver(L => { L.forEach(x => dores.set(x.target, x.isIntersecting)); barre.classList.toggle('loin', ![...dores.values()].some(Boolean)); });
  $$('main .p, .fin .p').forEach(b => or.observe(b));

  // un ressort, réglé comme dans l'appli : il part de là où on est, garde la vitesse du doigt, et se rattrape en plein mouvement
  const ressort = (fin, dessine, arrive = () => {}, duree = .36) => {
    let r = 0, t = 0; const w = 2 * Math.PI / duree, o = {
      x: 0, v: 0, but: 0, tient() { cancelAnimationFrame(r); r = 0; },
      va(but, v = o.v) {
        o.tient(); o.but = but; o.v = v; if (calme.matches) { o.x = but; o.v = 0; dessine(); arrive(); return; } t = performance.now();
        const f = n => { let dt = Math.min(.04, Math.max(0, (n - t) / 1000)); t = n; for (; dt > 0; dt -= .004) { const h = Math.min(dt, .004); o.v += (-w * w * (o.x - o.but) - 2 * w * o.v) * h; o.x += o.v * h; }
          if (Math.abs(o.x - o.but) < fin && Math.abs(o.v) < fin * 16) { o.x = o.but; o.v = r = 0; dessine(); arrive(); } else { dessine(); r = requestAnimationFrame(f); } };
        r = requestAnimationFrame(f);
      },
    }; return o;
  };
  // le doigt : ses derniers points donnent sa vitesse (px/s), l'élan dit où il allait, et au bout ça résiste
  const vitesse = (H, fin) => { const b = H[H.length - 1], a = H.find(x => b[0] - x[0] < 100) || b; return fin - b[0] > 80 || b[0] == a[0] ? 0 : (b[1] - a[1]) / (b[0] - a[0]) * 1000; }, elan = (v, d) => v / 1000 * d / (1 - d), mou = (x, d) => x * .55 * d / (d + .55 * x);
  const glisse = (e, { ressort: o, axe, peut, prend, suit, lache }) => {
    let g = null, tenu = 0; const repart = () => { g = null; if (tenu) o.va(o.but); tenu = 0; }; const P = v => axe == 'x' ? v.clientX : v.clientY, Q = v => axe == 'x' ? v.clientY : v.clientX;
    e.addEventListener('pointerdown', v => { if (!v.isPrimary || v.button || !peut(v)) return; g = { id: v.pointerId, p: P(v), q: Q(v), H: [[v.timeStamp, P(v)]] }; if (o.x != o.but && !v.target.closest('button')) { o.tient(); tenu = 1; } });
    e.addEventListener('pointermove', v => {
      if (!g || v.pointerId != g.id) return; const d = P(v) - g.p; g.H.push([v.timeStamp, P(v)]); g.H = g.H.slice(-8);
      if (!g.va) { if (Math.abs(Q(v) - g.q) > Math.abs(d) + 4) { repart(); return; } if (Math.abs(d) < 8) return; g.va = 1; g.p += Math.sign(d) * 8; e.setPointerCapture(g.id); e.classList.add('tenu'); prend(); } suit(P(v) - g.p);
    });
    const fini = v => { if (!g || v.pointerId != g.id) return; const { va, H } = g; if (!va) { repart(); return; } g = null; tenu = 0; e.classList.remove('tenu'); e.addEventListener('click', stop, true); setTimeout(() => e.removeEventListener('click', stop, true)); lache(v.type == 'pointerup' ? vitesse(H, v.timeStamp) : 0); }, stop = v => { v.stopPropagation(); v.preventDefault(); };
    e.addEventListener('pointerup', fini); e.addEventListener('pointercancel', fini); e.addEventListener('dragstart', v => v.preventDefault());
  };
  const image = (nom, alt) => { const p = document.createElement('picture'), s = document.createElement('source'), i = document.createElement('img'); s.media = '(prefers-color-scheme:dark)'; s.srcset = `vitrine/en/${nom}-sombre.webp`; i.alt = alt; p.append(s, i); i.src = `vitrine/en/${nom}-clair.webp`; return p; };
  const neuf = (c, tag = 'div') => { const e = document.createElement(tag); e.className = c; if (tag == 'button') e.type = 'button'; return e; };

  // la démonstration : comme dans l'appli, la feuille monte du bas, s'attrape par le haut, et passe d'un produit au suivant sans se fermer
  if ($('.demo')) {
  const demo = $('.demo'), tel = demo.querySelector('.tel'), ici = demo.querySelector('.la'), aide = demo.querySelector('.aide'), dit = demo.querySelector('.cache'), consigne = aide.innerHTML, voile = neuf('noir'), feuille = neuf('feuille-d'), mot = neuf('mot'); let pas = 0;
  feuille.innerHTML = '<div class="prise"></div><div class="grip"></div>'; feuille.hidden = mot.hidden = true; tel.append(voile, feuille, mot);
  const H = () => feuille.offsetHeight * .84, leve = () => { const y = monte.x; feuille.style.transform = `translate3d(0,${y < 0 ? -mou(-y, 260) : y}px,0)`; voile.style.opacity = Math.max(0, Math.min(1, 1 - y / H())) * .6; }, monte = ressort(.5, leve, () => { if (monte.but > 0) feuille.hidden = true; });
  const garde = {}, tire = nom => nom && (garde[nom] ||= new Image(), garde[nom].src = `vitrine/en/${nom}-${nuit.matches ? 'sombre' : 'clair'}.webp`), prepare = n => [COUCHES.feuille[n], COUCHES.accueil[n + 1], COUCHES.mot[n + 1]].forEach(x => tire(x?.[0]));
  const place = (b, [nom, , bouton, p]) => { if (!(b.hidden = !bouton)) { ['--x', '--y', '--w', '--k'].forEach((v, k) => b.style.setProperty(v, p[k])); b.setAttribute('aria-label', bouton); } };
  // le bouton suivant peut être plus bas que l'écran : on y va doucement
  const montre = (b, y = 0) => { b.focus({ preventScroll: true }); const trop = b.getBoundingClientRect().bottom - y + 28 - innerHeight; if (trop > 0) scrollBy({ top: trop, behavior: calme.matches ? 'auto' : 'smooth' }); };
  const fond = async () => { const n = pas, [nom, alt] = COUCHES.accueil[n], p = image(nom, alt), i = p.querySelector('img'); await i.decode().catch(() => {}); if (n != pas) return; tel.querySelectorAll('.tel>picture').forEach((x, k, L) => { if (k < L.length - 1) x.remove(); }); const vieux = tel.querySelector('.tel>picture'); if (feuille.hidden) p.className = 'neuf'; vieux.after(p); setTimeout(() => vieux.remove(), 300); };
  const parle = haut => { const m = COUCHES.mot[pas]; mot.hidden = true; if (!m) return; mot.replaceChildren(image(...m)); const a = neuf('', 'button'); a.setAttribute('aria-label', 'Undo'); a.onclick = annule; mot.append(a); mot.classList.toggle('haut', haut); mot.hidden = false; };
  const remplit = suite => { const c = COUCHES.feuille[pas], d = neuf('dedans'), b = neuf('la', 'button'); d.append(image(c[0], c[1]), b); place(b, c); b.onclick = agit; feuille.querySelector('.dedans')?.remove(); feuille.append(d); if (suite && !calme.matches) d.animate([{ opacity: 0, transform: 'translateX(26px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: VITE }); return b; };
  const ouvre = () => { if (monte.but > 0 || feuille.hidden) { const la = remplit(); if (feuille.hidden) { feuille.hidden = false; monte.x = H(); monte.v = 0; leve(); } ici.hidden = true; mot.hidden = true; tel.classList.add('ouverte'); monte.va(0); montre(la, monte.x); } dit.textContent = COUCHES.feuille[pas][1]; prepare(pas); };
  const ferme = v => { tel.classList.remove('ouverte'); monte.va(H(), v); place(ici, COUCHES.accueil[pas]); if (!ici.hidden) ici.focus({ preventScroll: true }); };
  const range = v => { mot.hidden = true; ferme(v); dit.textContent = COUCHES.accueil[pas][1]; };
  const agit = () => { pas++; fond(); const fini = !COUCHES.feuille[pas]; parle(!fini); dit.textContent = COUCHES.mot[pas][1] + ' ' + (fini ? COUCHES.accueil : COUCHES.feuille)[pas][1]; if (fini) { ferme(); termine(); } else { montre(remplit(1), monte.x); prepare(pas); } };
  const annule = () => { pas--; mot.hidden = true; aide.innerHTML = consigne; fond(); dit.textContent = COUCHES.accueil[pas][1]; ferme(); };
  const termine = () => { aide.innerHTML = '<button type="button">Start again</button>'; const b = aide.firstElementChild; b.onclick = () => { pas = 0; mot.hidden = true; aide.innerHTML = consigne; fond(); place(ici, COUCHES.accueil[0]); ici.focus({ preventScroll: true }); dit.textContent = COUCHES.accueil[0][1]; }; b.focus({ preventScroll: true }); };
  let y0 = 0; glisse(feuille, { ressort: monte, axe: 'y', peut: v => v.pointerType == 'mouse' || v.target.closest('.prise'), prend() { monte.tient(); y0 = monte.x; }, suit(d) { monte.x = y0 + d; leve(); }, lache(v) { if (monte.x + elan(v, .99) > Math.min(H() / 2, 106)) range(v); else monte.va(0, v); } });
  voile.addEventListener('click', () => range()); addEventListener('keydown', e => { if (e.key == 'Escape' && tel.classList.contains('ouverte')) range(); });
  ici.addEventListener('click', ouvre); addEventListener('load', () => prepare(0));
  }

  // des pages côte à côte, avec leurs noms : on touche un nom, ou on fait glisser. Le trait doré suit le doigt.
  const pages = (boite, noms, ecrit) => {
    const E = [boite.querySelector('picture')], cases = new Map([[0, 0]]); let x0 = 0, de = 0;
    const page = k => { if (!E[k]) { const p = E[k] = E[0].cloneNode(true), i = p.querySelector('img'); i.removeAttribute('loading'); ecrit(noms[k], p.querySelector('source'), i); i.decode().catch(() => {}); } return E[k]; };
    const large = () => getComputedStyle(boite).overflowX == 'hidden' ? boite.clientWidth : (document.documentElement.clientWidth + boite.clientWidth) / 2;
    const range = s => { const k = cases.get(s); cases.delete(s); if (![...cases.values()].includes(k)) E[k].remove(); }, met = (s, k) => { cases.forEach((v, t) => { if (v == k || t == s) range(t); }); cases.set(s, k); const p = page(k); p.style.transform = 'translate3d(100vw,0,0)'; boite.append(p); };
    const voisin = s => { if (cases.has(s)) return true; const k = cases.has(s - 1) ? cases.get(s - 1) + 1 : cases.has(s + 1) ? cases.get(s + 1) - 1 : -1; if (!noms[k] || [...cases.values()].includes(k)) return false; met(s, k); return true; };
    const dessine = () => { const L = large(), V = noms.map(() => [0, 0]); cases.forEach((k, s) => { const d = s - rail.x; E[k].style.transform = d ? `translate3d(${d * L}px,0,0)` : ''; V[k] = [Math.max(0, 1 - Math.abs(d)), d]; }); noms.forEach((b, k) => { b.style.setProperty('--v', V[k][0].toFixed(3)); b.style.setProperty('--o', V[k][1] > 0 ? '0' : '100%'); }); };
    const rail = ressort(.001, dessine, () => { const k = cases.get(rail.but); [...cases.keys()].forEach(s => s != rail.but && range(s)); cases.clear(); cases.set(0, k); rail.x = rail.but = 0; dessine(); });
    const vers = (s, v) => { const k = cases.get(s); noms.forEach((b, i) => b.setAttribute('aria-pressed', i == k)); if (calme.matches) E[k].className = 'neuf'; rail.va(s, v); };
    noms.forEach((b, k) => b.addEventListener('click', () => { const ou = cases.get(rail.but); if (k == ou) return; let s = [...cases].find(x => x[1] == k)?.[0]; if (s === undefined) { s = k > ou ? Math.ceil(rail.x) + 1 : Math.floor(rail.x) - 1; met(s, k); } vers(s); }));
    glisse(boite, { ressort: rail, axe: 'x', peut: v => v.pointerType == 'mouse' || v.clientX > 24, prend() { rail.tient(); x0 = rail.x; de = Math.round(x0); },
      suit(d) { const x = x0 - d / large(), a = de - voisin(de - 1), z = de + voisin(de + 1); rail.x = x < a ? a - mou(a - x, 1) : x > z ? z + mou(x - z, 1) : x; dessine(); },
      lache(v) { const w = -v / large(), s = Math.round(Math.max(de - 1, Math.min(de + 1, rail.x + elan(w, .998)))); vers(cases.has(s) ? s : de, w); } });
    // les autres pages se chargent quand on approche, pour ne jamais glisser vers du vide
    const pret = new IntersectionObserver(L => { if (L.some(x => x.isIntersecting)) { pret.disconnect(); noms.forEach((_, k) => page(k)); } }, { rootMargin: '300px' }); pret.observe(boite); dessine();
  };
  // l'argent (téléphone ou ordinateur, toujours en sombre), les métiers
  if ($('.fin-vue')) pages($('.fin-vue'), $$('.pages button'), (b, s, i) => { const p = b.dataset.p, g = `vitrine/en/grand${p}-sombre`; i.alt = `The “${b.textContent}” page in Irbah.`; s.srcset = `vitrine/en/${p}-sombre.webp`; i.srcset = `${g}-petit.webp 1240w,${g}.webp 2240w`; i.src = g + '.webp'; });
  if ($('.met-vue')) pages($('.met-vue'), $$('.met button'), (b, s, i) => { const g = 'vitrine/en/metier-' + b.dataset.m; i.alt = `Stock in Irbah, set up for: ${b.textContent}.`; s.srcset = g + '-sombre.webp'; i.src = g + '-clair.webp'; });

  // le nom du fondateur, à l'envers : HABRI tourne sur lui-même et devient IRBAH. Un demi-tour tout seul quand on y arrive, puis au doigt, autant qu'on veut.
  // o.x compte les demi-tours ; chaque lettre va à sa place dans le mot retourné, celles qui vont vers la gauche passent devant
  $$('.nom').forEach(nom => {
    const L = [...nom.children]; let va = [], loin = 1, x0 = 0, glissee = -1e3, seul = 0;
    const dessine = () => { const a = Math.PI * o.x, c = (1 - Math.cos(a)) / 2, s = Math.sin(a); L.forEach((e, i) => { const z = -va[i] / loin * s; e.style.transform = `translate3d(${va[i] * c}px,0,0) scale(${1 + .14 * z})`; e.style.opacity = 1 - .62 * Math.max(0, -z); e.style.zIndex = z > .01 ? 1 : 0; }); };
    const o = ressort(.0005, dessine, undefined, .95), mesure = () => { const w = L.map(e => e.offsetWidth), x = L.map(e => e.offsetLeft); va = L.map((_, i) => x[0] + w.slice(i + 1).reduce((a, b) => a + b, 0) - x[i]); loin = Math.max(...va.map(Math.abs)) || 1; dessine(); };
    const tourne = (but, v) => { clearTimeout(seul); if (calme.matches) nom.animate([{ opacity: 0 }, { opacity: 1 }], 260); o.va(but, v); };
    mesure(); document.fonts?.ready.then(mesure); addEventListener('resize', mesure);
    nom.addEventListener('click', () => { if (performance.now() - glissee > 350) tourne(Math.round(o.but) + 1); });
    glisse(nom, { ressort: o, axe: 'x', peut: v => v.pointerType == 'mouse' || v.clientX > 24, prend() { clearTimeout(seul); o.tient(); x0 = o.x; }, suit(d) { o.x = x0 - d / loin; dessine(); }, lache(v) { glissee = performance.now(); const w = -v / loin; tourne(Math.round(o.x + Math.max(-.49, Math.min(.49, elan(w, .998)))), w); /* lancé, un demi-tour de plus au maximum */ } });
    const la = new IntersectionObserver(E => { if (E.some(x => x.isIntersecting)) { la.disconnect(); seul = setTimeout(() => tourne(1), 900); } }, { threshold: .9 }); la.observe(nom);
  });

  // le menu du téléphone
  const bouton = $('.ouvre'), nav = $('#menu'), ouvert = () => bouton.getAttribute('aria-expanded') == 'true';
  const menu = o => { bouton.setAttribute('aria-expanded', o); document.documentElement.classList.toggle('menu', o); };
  bouton.addEventListener('click', () => menu(!ouvert()));
  nav.addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
  addEventListener('click', e => { if (ouvert() && !e.target.closest('.barre')) menu(false); });
  addEventListener('keydown', e => { if (e.key == 'Escape' && ouvert()) { menu(false); bouton.focus(); } });
  matchMedia('(min-width:960px)').addEventListener('change', () => menu(false));
});
