/* Le site de NIVO : la démonstration à toucher, le choix du métier, le menu, les apparitions au défilement.
   Sans ce fichier, tout reste lisible : la classe « js » ne fait qu'ajouter. Rien n'est envoyé nulle part. */
document.documentElement.classList.add('js');

// la démonstration : de vrais écrans de l'appli, dans l'ordre où elle les montre. [écran, ce qu'on y voit, bouton à toucher, place du bouton en %]
// refaite par outils/vitrine/images.js, qui donne aussi la place des boutons
const SUITE = [
  ['accueil', 'L’accueil de NIVO : 23,82 € à récupérer sur 4 produits.', 'Commencer', [9.5, 33.4, 36.5, 5.9]],
  ['dates', '1 sur 4. Yaourt nature x4, dernier jour. Vendu, remisé ou jeté ?', 'Vendu : 6', [5.1, 76.3, 89.7, 6.9]],
  ['demo2', '8,10 € sauvés. 2 sur 4. Jambon blanc, demain.', 'Remiser −30 %', [5.1, 84.6, 43.3, 5.9]],
  ['demo3', 'Jambon remisé. 3 sur 4. Salade en sachet, demain.', 'Vendu : 5', [5.1, 76.3, 89.7, 6.9]],
  ['demo4', '5,50 € sauvés. 4 sur 4. Crème fraîche, dans 2 jours.', 'Vendu : 4', [5.1, 76.3, 89.7, 6.9]],
  ['demo5', 'Les 4 produits sont traités. Il reste le jambon remisé à vendre.'],
];

addEventListener('DOMContentLoaded', () => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], calme = matchMedia('(prefers-reduced-motion:reduce)'), barre = $('.barre');

  // apparitions, une seule fois
  const vus = new IntersectionObserver(L => L.forEach(x => { if (x.isIntersecting) { x.target.classList.add('vu'); vus.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  $$('[data-r]').forEach(e => vus.observe(e));

  // l'en-tête prend un fond quand on défile, et son bouton ne se dore que si aucun autre n'est à l'écran
  const pose = () => barre.classList.toggle('pose', scrollY > 8); addEventListener('scroll', pose, { passive: true }); pose();
  const dores = new Map(), or = new IntersectionObserver(L => { L.forEach(x => dores.set(x.target, x.isIntersecting)); barre.classList.toggle('loin', ![...dores.values()].some(Boolean)); });
  $$('main .p, .fin .p').forEach(b => or.observe(b));

  // passer d'un écran à l'autre, une fois l'image prête
  const change = (boite, nom, alt, encore, ecrit) => {
    const L = boite.querySelectorAll('picture'), neuf = L[L.length - 1].cloneNode(true), i = neuf.querySelector('img');
    i.removeAttribute('loading'); i.alt = alt;
    if (ecrit) ecrit(neuf.querySelector('source'), i); else { neuf.querySelector('source').srcset = `vitrine/${nom}-sombre.webp`; i.src = `vitrine/${nom}-clair.webp`; }
    const met = () => { if (!encore()) return; neuf.className = 'neuf'; const P = boite.querySelectorAll('picture'); P[P.length - 1].after(neuf); [...P].slice(0, calme.matches ? P.length : -1).forEach(x => x.remove()); };
    return i.decode().then(met, met);
  };

  // la démonstration
  const demo = $('.demo'), tel = demo.querySelector('.tel'), la = demo.querySelector('.la'), aide = demo.querySelector('.aide'), dit = demo.querySelector('.cache'), consigne = aide.innerHTML; let pas = 0;
  const avance = nb => i => { new Image().src = `vitrine/${SUITE[i][0]}-${nb ? 'sombre' : 'clair'}.webp`; }, prepare = i => SUITE[i] && avance(matchMedia('(prefers-color-scheme:dark)').matches)(i);
  const va = async n => {
    pas = n; const [nom, alt, bouton, place] = SUITE[n]; la.hidden = true; await change(tel, nom, alt, () => pas == n); if (pas != n) return; dit.textContent = alt; prepare(n + 1);
    if (!bouton) { aide.innerHTML = '<button type="button">Recommencer</button>'; aide.firstElementChild.onclick = () => { aide.innerHTML = consigne; va(0); }; aide.firstElementChild.focus({ preventScroll: true }); return; }
    ['--x', '--y', '--w', '--k'].forEach((v, k) => la.style.setProperty(v, place[k])); la.setAttribute('aria-label', bouton); la.hidden = false; la.focus({ preventScroll: true });
    // le bouton suivant peut être plus bas que l'écran : on y va doucement
    const r = la.getBoundingClientRect(), trop = r.bottom + 28 - innerHeight; if (trop > 0) scrollBy({ top: trop, behavior: calme.matches ? 'auto' : 'smooth' });
  };
  la.addEventListener('click', () => va(pas + 1)); prepare(1);

  // un choix, son écran : les pages de l'argent (téléphone ou ordinateur, toujours en sombre), les métiers
  const choix = (L, f) => L.forEach(b => b.addEventListener('click', () => { if (b.getAttribute('aria-pressed') == 'true') return; L.forEach(x => x.setAttribute('aria-pressed', x == b)); f(b, () => b.getAttribute('aria-pressed') == 'true'); }));
  choix($$('.pages button'), (b, encore) => { const p = b.dataset.p; change($('.fin-vue'), '', `La page « ${b.textContent} » de NIVO.`, encore, (s, i) => { const g = `vitrine/grand${p || 'bilan'}-sombre`; s.srcset = `vitrine/${p || 'argent'}-sombre.webp`; i.srcset = `${g}-petit.webp 1240w,${g}.webp 2240w`; i.src = g + '.webp'; }); });
  choix($$('.met button'), (b, encore) => change($('.met-vue'), 'metier-' + b.dataset.m, `Le stock dans NIVO, réglé pour : ${b.textContent}.`, encore));

  // le menu du téléphone
  const bouton = $('.ouvre'), nav = $('#menu'), ouvert = () => bouton.getAttribute('aria-expanded') == 'true';
  const menu = o => { bouton.setAttribute('aria-expanded', o); document.documentElement.classList.toggle('menu', o); };
  bouton.addEventListener('click', () => menu(!ouvert()));
  nav.addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
  addEventListener('click', e => { if (ouvert() && !e.target.closest('.barre')) menu(false); });
  addEventListener('keydown', e => { if (e.key == 'Escape' && ouvert()) { menu(false); bouton.focus(); } });
  matchMedia('(min-width:960px)').addEventListener('change', () => menu(false));
});
