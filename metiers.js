/* Les commerces qu’Irbah connaît. Pour en ajouter un : une fiche ici, rien d'autre à changer.

   Deux façons de travailler, c'est tout ce qui change dans les écrans (« cuisine ») :
   - il revend : le produit repart comme il est arrivé. « Vendu », prix de vente, remise, étiquettes.
   - il cuisine : le produit est transformé. « Utilisé », pas de prix de vente par produit, coût matière.

   rayons : ceux qu'on propose, dans l'ordre. range : où va un produit dont le genre n'est pas un rayon du métier.
   frais  : le nom de la case « produits frais » dans les achats. compte : en quoi on compte, pour le métier.
   main   : ce qu'on dit d'un produit sans emballage. Irbah ne propose jamais de durée : c'est le commerçant qui fixe la date.
   fiche  : « plat » et « fab » (ce qu'il cuisine ou fabrique : coût, marge, invendus), « dec » (ce qu'il découpe : rendement). Voir fiches.js. Rien pour qui revend tel quel.
   cible  : part de marchandises à ne pas dépasser, en %. Seulement là où le repère est connu de tous (restauration), sinon rien.
   Ce qui rend chaque métier différent à l'écran :
   ic     : son dessin (icones.js). lieu : le nom qu'il donne à son stock, en tête de ses alertes. vide : quand il n'y a rien encore.
   vite   : ce qu'il fait d'un produit qui presse. rac : ses quatre raccourcis à l'accueil, dans l'ordre. qte : les nombres qu'il reçoit souvent.
   voix   : peu de codes-barres chez lui, alors « Parler » passe avant « Scanner » pour ajouter.
   geste  : sa carte du jour, propre à son métier (geste.js). jeter, reste, debut : ses mots pendant la rencontre avec Léo.
   ex     : exemples [nom, date, jours restants, nombre, prix d'achat], toujours signalés à l'écran et retirables d'un geste. */
const Metiers = (() => {
  const EPI = 'Épicerie', FL = 'Fruits et légumes';
  const PRIMEUR = { 'Légumes': FL, Fruits: FL };
  const EPICERIE = ['Boissons', 'Frais', FL, EPI, 'Surgelés', 'Hygiène et maison', 'Autre'];
  const EPICERIE_RANGE = { Viandes: 'Frais', Sauces: EPI, Pain: EPI, ...PRIMEUR };

  const M = {
    epi: {
      ic: 'shop', lieu: 'Ton rayon', vide: 'Ton rayon est vide', vite: 'à vendre vite', geste: 'promo', rac: ['scan', 'vente', 'perte', 'rachat'], qte: [6, 12, 24],
      jeter: 'Moins jeter', reste: 'Savoir ce qu’il reste en rayon', debut: 'On commence par un produit de ton rayon ?',
      nom: EPI, rayons: EPICERIE, range: EPICERIE_RANGE, frais: 'Frais', mot: 'laits', ph: 'lait frais 1 L',
      ex: [['Jambon blanc 4 tranches', 'DLC', -1, 2, 2.1], ['Yaourt nature x4', 'DLC', 0, 6, 1.35], ['Salade en sachet', 'DLC', 1, 5, 1.1], ['Lait frais 1 L', 'DLC', 2, 8, .95],
        ['Pain de mie', 'DDM', 2, 4, 1.2], ['Crème fraîche 20 cl', 'DLC', 3, 4, .98], ['Chips nature 150 g', 'DDM', -2, 7, .99], ['Coca-Cola 1,5 L', 'DDM', 140, 2, 1.05]],
    },
    ff: {
      ic: 'burger', lieu: 'Ton frigo', vide: 'Ton frigo est vide', vite: 'à finir vite', geste: 'combien', rac: ['vente', 'perte', 'reste', 'fiches'], qte: [1, 2, 4],
      jeter: 'Moins jeter le soir', reste: 'Savoir ce qu’il reste au frigo', debut: 'On commence par un bac de ton frigo ?',
      nom: 'Fast-food', cuisine: 1, fiche: 'plat', cible: 35, frais: 'Viandes', mot: 'steaks', ph: 'sauce blanche (bac)', main: 'Bac préparé ou produit ouvert ? C’est toi qui fixes la date.',
      rayons: ['Viandes', 'Frais', 'Légumes', 'Sauces', 'Pain', 'Surgelés', 'Boissons', 'Autre'], range: { Fruits: 'Légumes' },
      ex: [['Tomates coupées (bac)', 'DLC', -1, 1, 3.1], ['Sauce blanche (bac)', 'DLC', 0, 1, 4.2], ['Poulet mariné (bac)', 'DLC', 0, 2, 9.5], ['Salade émincée (bac)', 'DLC', 1, 2, 2.8],
        ['Steaks décongelés', 'DLC', 1, 14, .9], ['Fromage râpé (sachet)', 'DLC', 3, 2, 6.4], ['Pains burger (sachet)', 'DDM', 12, 1, 2.6]],
    },
    resto: {
      ic: 'toque', lieu: 'Ta cuisine', vide: 'Rien en cuisine pour l’instant', vite: 'à cuisiner', geste: 'plat', rac: ['fiches', 'vente', 'perte', 'commandes'], qte: [2, 5, 10],
      jeter: 'Moins jeter en cuisine', reste: 'Savoir ce qu’il reste en cuisine', debut: 'On commence par un produit de ta cuisine ?',
      nom: 'Restaurant', cuisine: 1, fiche: 'plat', cible: 35, frais: 'Frais', mot: 'steaks', ph: 'filets de poulet', main: 'Préparé chez toi ? C’est toi qui fixes la date.',
      rayons: ['Viandes', 'Poissons', 'Frais', FL, EPI, 'Pain', 'Surgelés', 'Boissons', 'Autre'], range: { Sauces: EPI, ...PRIMEUR },
      ex: [['Filets de poulet', 'DLC', -1, 4, 2.3], ['Crème liquide 1 L', 'DLC', 0, 3, 3.4], ['Sauce tomate maison (bac)', 'DLC', 0, 1, 4.5], ['Pavés de saumon', 'DLC', 1, 6, 4.2],
        ['Steaks hachés', 'DLC', 1, 14, 1.3], ['Mozzarella', 'DLC', 3, 5, 1.1], ['Moutarde 1 kg', 'DDM', -2, 1, 3.2], ['Riz basmati 5 kg', 'DDM', 160, 1, 11.5]],
    },
    boul: {
      ic: 'croissant', lieu: 'Ton fournil', vide: 'Ton fournil est vide', vite: 'à finir vite', geste: 'invendus', rac: ['invendu', 'vente', 'perte', 'rachat'], qte: [1, 5, 10],
      jeter: 'Avoir moins d’invendus', reste: 'Savoir ce qu’il reste au fournil', debut: 'On commence par un produit de ton fournil ?',
      nom: 'Boulangerie', cuisine: 1, fiche: 'fab', frais: 'Frais', mot: 'litres de lait', ph: 'beurre doux 1 kg', main: 'Préparé chez toi ? C’est toi qui fixes la date.', jour: 'l’offre',
      rayons: ['Crèmerie', 'Farine et épicerie', FL, 'Garnitures', 'Pain et gâteaux', 'Surgelés', 'Boissons', 'Autre'],
      range: { Frais: 'Crèmerie', [EPI]: 'Farine et épicerie', Pain: 'Pain et gâteaux', 'Gâteaux': 'Pain et gâteaux', Viandes: 'Garnitures', Fromages: 'Garnitures', Charcuterie: 'Garnitures', Poissons: 'Garnitures', Plats: 'Garnitures', Sauces: 'Garnitures', ...PRIMEUR },
      ex: [['Crème liquide 1 L', 'DLC', -1, 2, 3.4], ['Jambon blanc (barquette)', 'DLC', 0, 1, 7.9], ['Lait entier 1 L', 'DLC', 1, 8, 1], ['Œufs (plateau de 30)', 'DDM', 2, 3, 5.6],
        ['Beurre doux 1 kg', 'DDM', 3, 4, 8.9], ['Emmental râpé 1 kg', 'DLC', 3, 2, 7.2], ['Chocolat noir 1 kg', 'DDM', -2, 2, 12.5], ['Farine T65 25 kg', 'DDM', 120, 1, 19]],
    },
    cafe: {
      ic: 'tasse', lieu: 'Ton comptoir', vide: 'Ton comptoir est vide', vite: 'à servir vite', geste: 'offre', rac: ['scan', 'vente', 'perte', 'reste'], qte: [2, 6, 12],
      jeter: 'Moins jeter', reste: 'Savoir ce qu’il reste derrière le comptoir', debut: 'On commence par un produit de ton comptoir ?',
      nom: 'Café', cuisine: 1, fiche: 'plat', frais: 'Frais', mot: 'laits', ph: 'lait entier 1 L', main: 'Préparé chez toi ? C’est toi qui fixes la date.', jour: 'l’offre',
      rayons: ['Café et thé', 'Boissons', 'Frais', 'Pain et gâteaux', FL, EPI, 'Surgelés', 'Autre'], range: { 'Gâteaux': 'Pain et gâteaux', Pain: 'Pain et gâteaux', Viandes: 'Frais', Sauces: EPI, ...PRIMEUR },
      ex: [['Lait entier 1 L', 'DLC', -1, 3, 1.05], ['Cheesecakes', 'DLC', 0, 5, 1.9], ['Saumon fumé 200 g', 'DLC', 1, 2, 5.4], ['Boisson avoine 1 L', 'DDM', 2, 6, 1.8],
        ['Crème liquide 1 L', 'DLC', 3, 2, 3.4], ['Sirop de caramel', 'DDM', -2, 1, 6.5], ['Café en grains 1 kg', 'DDM', 140, 1, 14]],
    },
    bouch: {
      ic: 'viande', voix: 1, lieu: 'Ta vitrine', vide: 'Ta vitrine est vide', vite: 'à vendre vite', geste: 'decoupe', rac: ['fiches', 'vente', 'perte', 'commandes'], qte: [2, 5, 10],
      jeter: 'Perdre moins de viande', reste: 'Savoir ce qu’il reste en vitrine', debut: 'On commence par un produit de ta vitrine ?',
      nom: 'Boucherie', fiche: 'dec', frais: 'Viandes', mot: 'poulets', ph: 'merguez (barquette)', compte: 'pièces, barquettes', main: 'Découpé ou préparé chez toi ? C’est toi qui fixes la date.',
      rayons: ['Bœuf et veau', 'Agneau', 'Volaille', 'Porc', 'Préparations', 'Charcuterie', 'Frais', EPI, 'Boissons', 'Surgelés', 'Autre'], range: { Sauces: EPI, Pain: EPI },
      ex: [['Merguez (barquette)', 'DLC', -1, 3, 4.2], ['Poulet fermier', 'DLC', 0, 4, 6.8], ['Brochettes de bœuf', 'DLC', 0, 6, 2.9], ['Entrecôtes', 'DLC', 1, 5, 6.5],
        ['Gigot d’agneau', 'DLC', 2, 2, 21], ['Jambon blanc (barquette)', 'DLC', 3, 4, 2.2], ['Épices à grillade', 'DDM', -3, 3, 1.9], ['Moutarde 200 g', 'DDM', 180, 2, 1.1]],
    },
    prim: {
      ic: 'carotte', voix: 1, lieu: 'Ton étal', vide: 'Ton étal est vide', vite: 'à vendre vite', geste: 'tri', rac: ['arrivage', 'vente', 'perte', 'reste'], qte: [1, 5, 10],
      jeter: 'Perdre moins de fruits et légumes', reste: 'Savoir ce qu’il reste sur l’étal', debut: 'On commence par ton arrivage du jour ?',
      nom: 'Primeur', frais: FL, mot: 'melons', ph: 'fraises (barquette)', compte: 'cagettes, barquettes, pièces', main: 'Pas d’emballage ? Choisis toi-même la date. Passé ce jour, je te dirai de vérifier le produit.', vrac: 1,
      rayons: ['Fruits', 'Légumes', 'Fruits secs', 'Frais', EPI, 'Boissons', 'Autre'], range: { Viandes: 'Frais', Sauces: EPI, Pain: EPI },
      ex: [['Champignons (barquette)', 'DDM', -1, 4, 1.2], ['Fraises (barquette)', 'DDM', 0, 8, 1.6], ['Jus d’orange frais 1 L', 'DLC', 0, 3, 2.4], ['Salades', 'DDM', 1, 9, .7],
        ['Bananes (cagette)', 'DDM', 2, 2, 17], ['Tomates (cagette)', 'DDM', 3, 3, 9.5], ['Soupe de légumes fraîche 1 L', 'DLC', -1, 2, 2.6], ['Noix (sachet)', 'DDM', 90, 2, 3.2]],
    },
    from: {
      ic: 'fromage', voix: 1, lieu: 'Tes fromages', vide: 'Aucun fromage pour l’instant', vite: 'à vendre vite', geste: 'plateau', rac: ['fiches', 'vente', 'perte', 'rachat'], qte: [1, 3, 6],
      jeter: 'Perdre moins de fromages', reste: 'Savoir ce qu’il reste en cave', debut: 'On commence par un de tes fromages ?',
      nom: 'Fromagerie', fiche: 'dec', frais: 'Fromages', mot: 'camemberts', ph: 'camembert', compte: 'pièces, meules', main: 'Coupé chez toi ? C’est toi qui fixes la date.',
      rayons: ['Fromages', 'Crèmerie', 'Charcuterie', EPI, 'Pain', 'Boissons', 'Autre'], range: { Frais: 'Crèmerie', Plats: 'Autre', Poissons: 'Autre', Sauces: EPI },
      ex: [['Faisselle', 'DLC', -1, 3, 1.3], ['Yaourts fermiers x4', 'DLC', 0, 5, 1.9], ['Camembert', 'DLC', 1, 6, 2.6], ['Chèvre frais', 'DLC', 1, 4, 1.8],
        ['Beurre 250 g', 'DDM', 2, 6, 2.3], ['Crème crue 25 cl', 'DLC', 3, 3, 1.9], ['Confiture de figues', 'DDM', -2, 4, 2.4], ['Comté (quart de meule)', 'DDM', 40, 1, 118]],
    },
    trai: {
      ic: 'marmite', voix: 1, lieu: 'Ton labo', vide: 'Ton labo est vide', vite: 'à sortir vite', geste: 'matin', rac: ['prepare', 'vente', 'perte', 'fiches'], qte: [2, 5, 10],
      jeter: 'Jeter moins de plats', reste: 'Savoir ce qu’il reste au labo', debut: 'On commence par un plat que tu as préparé ?',
      nom: 'Traiteur', cuisine: 1, fiche: 'plat', frais: 'Frais', mot: 'quiches', ph: 'quiche lorraine', main: 'Préparé chez toi ? C’est toi qui fixes la date.',
      rayons: ['Plats préparés', 'Viandes', 'Poissons', 'Frais', FL, EPI, 'Pain', 'Surgelés', 'Boissons', 'Autre'], range: { Plats: 'Plats préparés', Sauces: EPI, ...PRIMEUR },
      ex: [['Taboulé (bac)', 'DLC', -1, 1, 5.2], ['Quiche lorraine', 'DLC', 0, 4, 3.1], ['Saumon fumé 200 g', 'DLC', 0, 3, 5.4], ['Rôti de veau', 'DLC', 1, 2, 14.5],
        ['Crème liquide 1 L', 'DLC', 2, 4, 3.4], ['Jambon blanc (barquette)', 'DLC', 3, 2, 7.9], ['Moutarde 1 kg', 'DDM', -2, 1, 3.2], ['Riz basmati 5 kg', 'DDM', 160, 1, 11.5]],
    },
    aut: {
      ic: 'boites', lieu: 'Ton stock', vide: 'Ton stock est vide', vite: 'à sortir vite', geste: 'compter', rac: ['scan', 'vente', 'perte', 'inventaire'], qte: [6, 12, 24],
      jeter: 'Moins jeter', reste: 'Savoir ce qu’il me reste', debut: 'On commence par un de tes produits ?',
      nom: 'Autre commerce', rayons: EPICERIE, range: EPICERIE_RANGE, frais: 'Frais', mot: 'produits', ph: 'lait frais 1 L', main: 'Pas d’emballage ? C’est toi qui fixes la date.',
      ex: [['Yaourt nature x4', 'DLC', -1, 2, 1.35], ['Salade en sachet', 'DLC', 0, 5, 1.1], ['Lait frais 1 L', 'DLC', 1, 8, .95], ['Jus d’orange 1 L', 'DDM', 3, 6, 1.7],
        ['Biscuits au beurre', 'DDM', -2, 4, 1.4], ['Coca-Cola 1,5 L', 'DDM', 140, 2, 1.05]],
    },
  };

  /* Genres plus fins, pour les métiers qui en ont besoin (un boucher ne range pas l'agneau avec le poulet).
     Le premier mot reconnu dans le nom gagne : « pizza au jambon » est un plat, pas de la charcuterie. */
  const mots = L => new RegExp('\\b(?:' + L.map(x => '(' + x[1].replace(/\s*\n\s*/g, '|') + ')').join('|') + ')\\b');
  const FIN = {
    // l'ordre compte, pas la place dans le nom : « merguez de bœuf » est une préparation
    Viandes: [
      ['Préparations', 'merguez|chipolatas?|saucisses?|brochettes?|boulettes?|keftas?|koftas?|cordons? bleus?|nuggets?|tenders?|paupiettes?|knacks?|andouillettes?|boudins?|kebabs?|farcis?|panes?|panees?|viandes? hachees?'],
      ['Agneau', 'agneaux?|gigots?|moutons?'],
      ['Volaille', 'poulets?|poules?|poulardes?|coquelets?|dindes?|dindons?|volailles?|canards?|magrets?|pintades?|cailles?|chapons?|gesiers?|aiguillettes?|pilons?|wings|lapins?'],
      ['Porc', 'porcs?|filets? mignons?|echines?|travers'],
      ['Bœuf et veau', 'b(?:oe|e)ufs?|veaux?|steaks?|bifteck|entrecotes?|bavettes?|onglets?|hampes?|rumste\\w*|faux filets?|palerons?|macreuses?|joues?|jarrets?|gites?|tournedos|basses? cotes?|plats? de cotes?|araignees?|osso buco|tripes?'],
    ],
    Frais: [
      ['Plats', `pizzas?|quiches?|sandwich\\w*|croques?|crepes?|sushis?|nems?|samoussas?|gratins?|parmentier|hachis|moussaka|blanquette|bourguignon|paella|brandade|salades?|taboules?|coleslaw|piemontaise|celeri remoulade|carottes rapees|macedoine|houmous|hoummous|hummus
        guacamole|tzatziki|tarama|caviar d aubergines?|falafels?|gaspachos?|gazpachos?|soupes?|gnocchis?|raviolis?|lasagnes?|veloutes?(?! fruix)`],
      ['Fromages', `fromages?(?! blancs?)|bries?|camemberts?|comtes?|emmental\\w*|mozza\\w*|cheddars?|raclettes?|roqueforts?|chevres?|buches? de chevre|crottins?|feta|ricotta|parmesan\\w*|parmigiano|goudas?|edam|maasdam|mimolette|reblochons?|cantal|munster|bleus?|fourmes?|beaufort|boursin|kiri
        vache qui rit|babybel|philadelphia|(?:saint|st) (?:moret|nectaire|agur|marcellin|felicien)|cancoillotte|mascarpone|burrata|halloumi|grana padano|gruyere|gorgonzola|tommes?|morbier|coulommiers|epoisses|livarot|pont l eveque|ossau iraty|caprice des dieux|leerdammer|cream cheese|cheese`],
      ['Charcuterie', 'jambons?|jambonneaux?|lardons?|allumettes?|bacons?|saucissons?|chorizos?|salamis?|mortadelle|coppa|rosette|pastrami|rillettes?|terrines?|cachir|serrano|foies? gras|charcuterie'],
      ['Poissons', 'saumons?|truites?|crevettes?|poissons?|cabillauds?|colins?|morues?|moules|calamars?|crabes?|dorades?|daurades?|soles?|haddock|gambas|bars?|lieus?|(?:noix de )?(?:saint|st) jacques|thons?|sardines?|maquereaux?|surimis?'],
      ['Frais', 'fromages? blancs?|pates?|laits?|yaourts?|beurres?|cremes?|oeufs?|faisselle|skyr|lben|leben|desserts?|flans?|mousses?'],
    ],
    [EPI]: [
      ['Gâteaux', 'gateaux?|cookies?|muffins?|brownies?|cakes?|tartes?|tartelettes?|donuts?|beignets?|madeleines?|macarons?|financiers?|gaufres?|patisseries?|baklavas?|makrouts?|chouquettes?|chaussons?|crepes?'],
      ['Fruits secs', 'noix(?! (?:de muscade|de coco))|noisettes?|amandes?|cacahu\\w*|pistaches?|cajou|raisins? secs?|abricots? secs?|figues? sech\\w*|pruneaux?|cranberr\\w*|fruits? secs?'],
    ],
    Boissons: [['Café et thé', 'cafes?|thes?|the|matcha|infusions?|tisanes?|rooibos|espresso|expresso|cappuccino|nescafe|nespresso|dosettes?|capsules?|chicorees?']],
  };
  const FINS = Object.fromEntries(Object.entries(FIN).map(([k, L]) => [k, mots(L)]));
  const VIANDES = FIN.Viandes.map(x => [x[0], mots([x])]);
  const GLACE = /\bglaces?\b|\bfrappe\b/;
  const fin = (genre, texte) => {
    if (genre === 'Viandes' || !genre) return VIANDES.find(x => x[1].test(texte))?.[0] || '';
    if (!FINS[genre] || genre === 'Boissons' && GLACE.test(texte)) return '';
    const m = FINS[genre].exec(texte);
    return m ? FIN[genre][m.findIndex((x, i) => i && x != null) - 1][0] : '';
  };
  // plats et fromages sont dans le genre « Frais », viandes fines dans « Viandes » : si le métier ne connaît pas le genre fin, on retombe sur le genre
  const rayon = (type, genre, texte) => {
    const { rayons, range } = de(type), va = g => !g ? '' : rayons.includes(g) ? g : range[g] || '', f = fin(genre, texte);
    // un morceau que seuls les métiers de bouche notent (« onglet », « gigot ») : c'est de la viande
    return va(f) || va(genre || (f && !ancien(type) ? 'Viandes' : '')) || 'Autre';
  };

  const est = t => Object.hasOwn(M, t);
  const de = t => est(t) ? M[t] : M.epi;
  const cuisine = t => !!de(t).cuisine;
  /* La base en ligne a d'abord connu deux commerces seulement. Tant que serveur/05-commerces.sql n'y est pas collé,
     on lui envoie le plus proche ; le vrai métier reste sur l'appareil et part dès qu'elle l'accepte. */
  const ancien = t => t === 'epi' || t === 'ff';
  const proche = t => ancien(t) ? t : cuisine(t) ? 'ff' : 'epi';
  const noms = Object.fromEntries(Object.entries(M).map(([k, m]) => [k, m.nom]));

  return { de, est, cuisine, ancien, proche, noms, rayon, fin };
})();
if (typeof module != 'undefined') module.exports = Metiers;
