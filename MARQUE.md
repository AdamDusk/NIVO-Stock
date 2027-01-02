# De NIVO à IRBAH

Le produit est le même. Seule la marque change : nom, logo, couleurs, textes, site. Décision du 30 décembre 2026 : le nom NIVO est déjà déposé à l'INPI.

Revenir en arrière : la branche `avant-irbah` est la dernière version NIVO, intacte.

## Ce qui se voit, et qui a changé

| Quoi | Où |
|---|---|
| Nom, avec les élisions (« d’IRBAH », « qu’IRBAH », « an IRBAH account ») | `index.html`, les `.js` de l'appli, `donnees.html`, `404.html`, `decouvrir.html`, `vitrine/site.js`, `outils/anglais/textes.txt` |
| Nom des fichiers exportés | `irbah-….csv`, `irbah-sauvegarde-….json` (une ancienne sauvegarde NIVO se relit toujours) |
| Logo | un seul dessin fait foi : `outils/marque/logo.svg`, tracé le 31 décembre 2026 d'après l'image choisie par Adam. Le même jour, il a validé la tuile en dégradé terre cuite ; le nom reste d'une seule couleur. `node outils/marque/logo.js` en tire tout le reste : `icones/` et les images 4K (`node outils/marque/logo.js un-dossier`). L'appli, le site et la fiche affichent `icones/irbah.svg` et `icones/mot.svg` |
| Badge « Retail » | à côté du nom, dans l'appli (`.rt` dans `index.html`, `bureau.js` et `compte.js`) et en haut du site (`decouvrir.html`, `histoire.html`). Discret : le fond et le contour d'un bouton secondaire |
| Couleurs | en haut de `index.html`, `decouvrir.html` et `donnees.html` |
| Lumière | en bas du style de `index.html`, « La lumière » : deux dégradés seulement, très léger sur un bouton plein, et la lumière derrière Léo. Tout le reste est uni. `outils/degrades.js` mesure chaque texte au pixel, et vérifie que « Commencer » porte au moins la moitié de la couleur vive de l'accueil |
| Captures, image de partage, fiche A4 | `vitrine/`, `outils/vitrine/`, `outils/fiche/` |

## D'IRBAH à Irbah Retail

Décision du 31 décembre 2026 : deux applications. Irbah Retail, celle-ci, pour les commerces alimentaires. IRBAH Business, à part, pour les PME (noir et blanc, les deux barres penchées).

Précisé par Adam le 2 janvier 2027 : ce ne sont pas les mêmes clients, donc pas la même expérience.

- Irbah Retail parle au commerçant alimentaire, sur son téléphone, entre deux clients : dates, stock, ventes, pertes, commandes, prix de ses produits et de ses plats. Avant d'ajouter quelque chose, une seule question : est-ce que ça sert à un épicier, un boucher ou un snack dans sa journée ?
- Ce qui est financier (rentabilité, prévisions, pilotage) est pour Irbah Business. Le Bilan de Retail reste comme il est, on n'y ajoute rien.
- Des mots que tout le monde comprend, même à 60 ans : « Ce qu'il te reste » et pas « résultat », « Coût des produits » et pas « food cost », « Un client dépense » et pas « ticket moyen ». Quand il faut un mot précis, c'est celui du métier : fournil, étal, arrivage, découpe, invendus.
- Chaque métier a son accueil : ses raccourcis, le nom de son stock (rayon, frigo, fournil, vitrine, étal…), ses questions au premier jour et sa carte du jour. Un fast-food ne voit jamais l'écran d'une épicerie. Tout est dans `metiers.js` (les mots) et `geste.js` (la carte), vérifié par `outils/geste.js` et `outils/commerces.js`.
- Irbah Business n'est pas commencé. On n'y touche pas tant qu'Adam ne le demande pas.

## Les règles de la marque

- Nom affiché : « Irbah », une seule majuscule. Nom complet : « Irbah Retail ». Sous l'icône du téléphone : « Irbah Retail », pour la distinguer d'« Irbah Business » (`apple-mobile-web-app-title` dans `index.html`, `short_name` dans les deux `.webmanifest`).
- Slogan, toujours en entier, une phrase par ligne : « Votre ambition. Notre technologie. Votre réussite. » (« Your ambition. Our technology. Your success. ») Sur le site et les images de partage, pas dans les écrans de travail. Il ne dit pas ce que fait l'appli : toujours une ligne simple dessous (« L'application de gestion des commerces alimentaires, du stock aux finances. »).
- L'histoire du nom : le nom du fondateur, Habri, à l'envers. Cinq lettres. En arabe, « irbaḥ » (اِرْبَحْ) est un ordre : « gagne ». La page `/histoire` (`/story`) la raconte, à la première personne. Ne pas y citer l'ancien nom. Irbah Business y est annoncé « en projet, pas encore disponible », sans lien, tant que l'application n'existe pas.
- Logo : la tuile terre cuite en dégradé et son store crème (`icones/irbah.svg`), puis le nom dessiné (`icones/mot.svg`), jamais retapé avec une police.
- Dans l'appli, un fond calme : crème très pâle `#fbf6f0` en clair, presque noir à peine tiédi `#16110f` en sombre (validé par Adam le 31 décembre 2026 : trop d'orange fatiguait les yeux et cachait les boutons). Pas de grand aplat brun ni orange. Le site garde sa crème `#fdf1e5` et son brun `#1c0d07` ; ses captures sans cadre prennent son fond.
- `--plein` : le fond de l'action principale (terre cuite en clair, orange en sombre), `--sur` : son texte. Une seule action pleine par écran.
- L'orange veut dire « touche ici » : le bouton plein, un lien (`--vif`), l'icône d'une ligne à ouvrir. Les raccourcis, l'onglet actif et les compteurs sont à l'encre (`--ink`). `--soft` : le reste.
- Le rouge framboise, le miel et le vert feuille ne servent qu'à prévenir : urgent, bientôt, bon. L'orange de la marque n'est jamais une alerte.
- Police : Nunito pour les titres et les grands montants, Inter pour tout le reste.
- Décor (store rayé, feuillage) : en haut du site et sur les visuels seulement. Jamais dans les écrans de travail.
- Léo garde son dessin, ses poses et ses mots. Sa casquette et son tablier sont en terre cuite `#7e2912`, l'emblème est le store. Sur le tablier, le store est celui du grand Léo de la planche d'origine, et il reste visible à chaque pose (`outils/degrades.js` le vérifie) ; seuls les panneaux « alerte » et « bilan » passent devant. Il n'a pas d'IA : ne pas l'écrire.

## Ce qui garde l'ancien nom, exprès

Personne ne les voit. Les changer ferait perdre des données ou couperait un service.

| Nom technique | Pourquoi il reste |
|---|---|
| `nivo-apercu-1`, `nivo-compte`, `nivo-photos`, `nivo-ligne`, `nivo-caisse`… | le stock, la connexion et les photos déjà gardés dans les appareils |
| `{"nivo":1}` dans une sauvegarde | les anciennes sauvegardes doivent se relire |
| « nivo photos patron » (base), cookie `nivo_caisse`, cache du programme hors connexion | rien à y gagner, un risque à les toucher |
| `nivo-stock.nivocorporation.workers.dev`, projet Cloudflare `nivo-stock` | l'ancienne adresse reste en ligne pour les appareils déjà installés ; elle prévient et envoie vers `irbah.pages.dev` |
| `nivocorporation@gmail.com` | l'adresse que les clients ont déjà |
| `NIVO_ESSAIS`, `NIVO_LANGUE` | réglages des outils |

Léo comprend toujours une question qui dit « NIVO ».

## À faire hors du code (Adam)

0. Au passage à Irbah Retail : coller à nouveau `serveur/mail-code.html` dans Supabase (nouvelles couleurs), et mettre « Irbah » en nom d'expéditeur dans Supabase, Brevo et Google.

1. Vérifier IRBAH dans la base de l'INPI, classes 9, 35 et 42, noms proches compris.
2. (fait et vérifié le 30 décembre 2026) Supabase, modèles de mail : coller `serveur/mail-code.html`, objet « IRBAH : ton code / your code ».
3. (fait et vérifié le 30 décembre 2026) Nom d'expéditeur des mails : Supabase, Authentication, Emails, SMTP Settings, « Sender name » : IRBAH (c'est lui que les clients voient). Puis le même nom dans Brevo, Senders. Ne pas toucher à l'adresse, à l'hôte ni au mot de passe.
4. Google Auth Platform, Branding : nom Irbah. Le logo attend le nom de domaine : le changer lance une vérification de Google.
5. (fait et vérifié le 30 décembre 2026) Gmail : nom affiché, signature et réponse automatique.
6. Nom de domaine : une fois le nom sûr. Il faudra changer ensemble Cloudflare, Supabase (URL Configuration), Google (origines), Brevo, le QR code de la fiche et `installe.js` (`ADRESSE`).
