/* Le site de NIVO : apparitions au défilement, la journée qui avance, le choix du métier, le menu.
   Sans ce fichier, tout reste lisible : la classe « js » ne fait qu'ajouter le mouvement. Rien n'est envoyé nulle part. */
document.documentElement.classList.add('js');
addEventListener('DOMContentLoaded', () => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], calme = matchMedia('(prefers-reduced-motion:reduce)'), barre = $('.barre');

  // apparitions, une seule fois
  const vus = new IntersectionObserver(L => L.forEach(x => { if (x.isIntersecting) { x.target.classList.add('vu'); vus.unobserve(x.target); } }), { rootMargin: '0px 0px -10% 0px', threshold: .1 });
  $$('[data-r]').forEach(e => vus.observe(e));

  // un seul bouton doré à l'écran : celui de l'en-tête ne se dore que quand les autres sont hors de vue
  const dores = new Map(); const or = new IntersectionObserver(L => { L.forEach(x => dores.set(x.target, x.isIntersecting)); barre.classList.toggle('loin', ![...dores.values()].some(Boolean)); });
  $$('main .p, .fin .p').forEach(b => or.observe(b));

  // la journée : l'écran change avec le moment qu'on lit, et le niveau monte
  const jour = $('.journee'), moments = $$('.moment'), ecrans = $$('.fixe img'), niveau = $('.niveau');
  const montre = i => { moments.forEach((m, k) => m.classList.toggle('la', k == i)); ecrans.forEach((e, k) => e.classList.toggle('la', k == i)); };
  let attend = 0;
  const avance = () => {
    attend = 0; barre.classList.toggle('pose', scrollY > 8);
    const r = jour.getBoundingClientRect(), h = innerHeight; if (r.bottom < 0 || r.top > h) return;
    let i = 0; moments.forEach((m, k) => { if (m.getBoundingClientRect().top < h * .5) i = k; }); montre(i);
    niveau.style.setProperty('--n', Math.max(0, Math.min(1, (h * .55 - r.top) / r.height)).toFixed(4));
  };
  addEventListener('scroll', () => { attend = attend || requestAnimationFrame(avance); }, { passive: true }); addEventListener('resize', avance); montre(0); avance();

  // les métiers : un bouton, son écran
  const choix = $$('.met button'), vue = $('.met-vue');
  choix.forEach(b => b.addEventListener('click', () => {
    if (b.getAttribute('aria-pressed') == 'true') return;
    choix.forEach(x => x.setAttribute('aria-pressed', x == b));
    const neuf = vue.lastElementChild.cloneNode(true), i = neuf.querySelector('img'), k = b.dataset.m;
    i.removeAttribute('loading'); neuf.querySelector('source').srcset = `vitrine/metier-${k}-sombre.webp`; i.src = `vitrine/metier-${k}-clair.webp`; i.alt = `Le stock dans NIVO, réglé pour : ${b.textContent}.`;
    const pose = () => { if (b.getAttribute('aria-pressed') != 'true') return; neuf.className = calme.matches ? '' : 'neuf'; vue.append(neuf); while (vue.children.length > (calme.matches ? 1 : 2)) vue.firstElementChild.remove(); };
    i.decode().then(pose, pose);
  }));

  // le menu du téléphone
  const bouton = $('.ouvre'), ouvert = () => bouton.getAttribute('aria-expanded') == 'true';
  const menu = o => { bouton.setAttribute('aria-expanded', o); bouton.textContent = o ? 'Fermer' : 'Menu'; document.documentElement.classList.toggle('menu', o); };
  bouton.addEventListener('click', () => menu(!ouvert()));
  $('#menu').addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
  addEventListener('keydown', e => { if (e.key == 'Escape' && ouvert()) { menu(false); bouton.focus(); } });
  matchMedia('(min-width:960px)').addEventListener('change', () => menu(false));
});
