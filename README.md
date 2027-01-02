# Irbah Retail

Avant : NIVO. Ce qui a changé, ce qui garde l'ancien nom exprès, et les règles de la marque : `MARQUE.md`.

Dates, stock et argent d'un petit commerce, avec Léo. L'appli s'installe depuis le navigateur du téléphone, sans App Store, et marche sans internet.

- **Données** : écrites d'abord sur l'appareil, puis gardées en ligne dans le compte du commerçant (Supabase, Paris). L'appli marche sans réseau et envoie tout au retour. Ce dépôt ne contient que le code.
- **Chiffres** : ce sont des estimations faites avec ce que le commerçant note. Ce n'est pas une comptabilité.

## Mettre une nouvelle version en ligne
1. `node outils/version.js` : obligatoire après chaque changement, sinon les téléphones gardent l'ancienne version.
2. Envoyer sur la branche `main`. Cloudflare met le site à jour (https://irbah.pages.dev). Le même envoi met aussi à jour l'ancienne adresse (projet Workers `nivo-stock`, `wrangler.jsonc`) : elle reste en ligne le temps que chacun change, et envoie vers la nouvelle (`Installe.ancienne`). Le projet Pages : commande `node outils/pages.js`, sortie `dist`, relais dans `functions/`.

## Vérifier
`node outils/calculs.js`, `memoire.js`, `pilotage.js`, `savoir.js`, `leo_argent.js`, `reponses.js`, `oral.js`, `relais.mjs` (sans navigateur), puis `appli.js`, `bureau.js` (iPad et ordinateur), `serie.js`, `clavier.js`, `accueil.js`, `clair.js`, `flash.js`, `gros.js` (gros stock, rentrée de marchandise au scanner), `commerces.js` (les dix commerces), `liaison.js` (relier une caisse), `decouvrir.js` (le site qui présente IRBAH), `demo.js` (la démonstration sans compte), `t5.js` à `t9.js` (avec Playwright), deux à la fois au plus. `t7.js` a besoin de photos d'essai, dans le dossier donné par `NIVO_ESSAIS`.

À chaque envoi sur `main`, GitHub relance tout seul ces essais (`.github/workflows/essais.yml`, onglet « Actions »). À la main : `node outils/tous.js sans-ecran`, puis `node outils/tous.js t5 t7 ventes`…

## Fichiers
| Fichier | Rôle |
|---|---|
| `app.js` | écrans, stock, dates |
| `gestion.js`, `argent.js` | recettes, dépenses, achats, marge, sauvegarde |
| `fiches.js` | ce que coûte et rapporte un plat ou une fabrication, ce que rend une pièce découpée. Essais : `outils/fiches.js` (calculs) et `outils/plats.js` (écrans) |
| `geste.js` | la carte du jour de l'accueil, différente pour chaque métier : promos, plats possibles, invendus, tri du matin, découpes… Essais : `outils/geste.js` |
| `metiers.js` | les dix commerces (épicerie, fast-food, restaurant, boulangerie, café, boucherie, primeur, fromagerie, traiteur, autre) : rayons, mots, exemples. En ajouter un : une fiche ici, rien d'autre |
| `cerveau.js`, `reponses.js`, `comprendre.js`, `savoir.js` | réponses de Léo, sans IA |
| `serie.js` | plusieurs ventes ou pertes d'un coup, en scannant à la suite |
| `caisse.js`, `ventes.js` | lire le fichier des ventes de la caisse (CSV, Excel) : la lecture et les calculs, puis l'écran |
| `liaison.js`, `serveur/relais.mjs` | relier la caisse ou le TPE (SumUp, Square, Zettle), en lecture seule : l'écran, puis le petit programme chez Cloudflare |
| `resultat.js` | « sauvé à temps » : ce qui compte, et ce qui ne compte pas |
| `reste.js` | compter ce qu'il reste : la différence est notée vendue ou utilisée |
| `memoire.js` | l'historique rangé serré dans l'appareil, sans rien perdre |
| `wrangler.jsonc`, `.assetsignore`, `_headers`, `404.html` | réglages de sécurité et page introuvable, pour Cloudflare |
| `decouvrir.html`, `vitrine/` | le site qui présente IRBAH (`/decouvrir`) : une page, son petit programme (`vitrine/site.js`, le mouvement seulement) et ses images, à part de l'appli. Images refaites par `outils/vitrine/images.js`, `webp.py` puis `partage.js`, à relancer si l'appli change de visage |
| `demo.html`, `demo.js` | la démonstration en libre accès (`/demo`) : la même appli sans compte, avec un commerce d'exemple (épicerie, ou fast-food avec `/demo?exemple=ff`), dans une mémoire à part qui s'efface avec l'onglet. `demo.html` est fabriqué par `outils/version.js`, ne pas le modifier à la main |
| `en.html`, `try.html`, `discover.html`, `en-privacy.html`, `en/`, `sw-en.js`, `vitrine/site-en.js` | la version anglaise (`/en`, `/try`, `/discover`) : **fabriquée** à partir de la française par `outils/version.js`, ne jamais la modifier à la main. Voir « La version anglaise » |
| `aide.js`, `donnees.html` | « Un souci ? », et la page sur les données personnelles (à relire dès qu'une donnée nouvelle est gardée) |
| `scanner.js`, `produits.js`, `base/` | codes-barres et noms des produits |
| `installe.js`, `sw.src.js`, `manifest.webmanifest` | installation, hors connexion, mises à jour |
| `leo.js`, `img/` | la mascotte |

## La version anglaise

Elle est fabriquée à partir des fichiers français, à chaque `node outils/version.js`. Les deux versions partagent le même compte et les mêmes données sur l'appareil.

- `outils/anglais/textes.txt` : le dictionnaire, « français, tabulation, anglais ». Un texte français ajouté ou changé sans son anglais arrête la fabrication et donne la liste de ce qui manque.
- `outils/anglais/garde.txt` : les petits mots techniques qui ne se traduisent pas.
- `outils/anglais/questions.txt` et `outils/anglais/ecrits/` : ce que Leo comprend en anglais.
- `outils/anglais/retouches.js` : les endroits où traduire ne suffit pas (pluriels, dates, montants).
- `outils/anglais/region.js` : £, $ ou €, 27/12/26 ou 12/27/26, VAT, GST ou sales tax. Choisi d'après le fuseau horaire de l'appareil, réglable dans « My business ».
- Images du site : `NIVO_LANGUE=en node outils/vitrine/images.js <dossier>`, puis `NIVO_LANGUE=en python3 outils/vitrine/webp.py <dossier>` et `NIVO_LANGUE=en node outils/vitrine/partage.js`.
- Essais : `outils/mots_anglais.js` (sans navigateur) et `outils/essai_anglais.js` (à l'écran, Londres et New York).

## Licences des éléments repris
- `base/` : Open Food Facts et ses bases sœurs, licence ODbL (voir `base/LISEZMOI.txt`). Fabriqué par `outils/produits.py` puis `outils/mots.js`.
- `lecteur/` : voir `lecteur/LICENCE.txt`.

## Relier une caisse

`serveur/relais.mjs` tourne chez Cloudflare, seulement pour les adresses `/relais/…` (gratuit jusqu'à 100 000 demandes par jour). Il n'enregistre rien. Il sert aussi à chercher dans Open Food Facts un code-barres absent de `base/`.

Une caisse n'apparaît dans l'appli que si ses deux réglages existent. Pour en ouvrir une :
1. Créer une application chez la caisse, avec l'adresse de retour `https://irbah.pages.dev/` (barre oblique comprise), et seulement ces droits : SumUp `transactions.history` et `user.profile_readonly`, Square `ORDERS_READ` et `MERCHANT_PROFILE_READ`, Zettle `READ:PURCHASE`.
2. Dans Cloudflare : projet Pages `irbah`, Settings, Variables and Secrets, type « Secret » : `SUMUP_ID` et `SUMUP_SECRET` (ou `SQUARE_…`, `ZETTLE_…`). Jamais dans ce dépôt.

Essais : `node outils/relais.mjs` (sans navigateur) et `node outils/liaison.js` (à l'écran), avec de fausses caisses faites d'après les documentations officielles.

## Comptes en ligne

- `serveur.js` : adresse de la base et clé publiable (pas un secret). Vide : IRBAH marche seul sur l'appareil.
- `serveur/01-base.sql` : tables et règles d'accès, à coller dans l'éditeur SQL de Supabase, une seule fois.
- `serveur/02-en-ligne.sql` : la suite, à coller une fois après la première (lecture des nouveautés, envoi des mouvements, photos privées). Sans elle, IRBAH garde tout sur l'appareil et le dit.
- `compte.js` : porte d'entrée et compte (code par e-mail, Google, Apple, Facebook ; un bouton n'apparaît que si le service est activé dans Supabase). `ligne.js` : envoi et réception. Les ventes partent comme des mouvements, jamais comme un stock final : deux ventes au même moment comptent toutes les deux.
- `outils/ligne.js` : trois appareils au hasard, avec coupures, sans base ni navigateur.
- `serveur/03-equipe.sql` : l'équipe, à coller une fois après la deuxième (codes d'invitation, retrait d'un employé, prix posés par la base sur ce que note un employé). Sans elle, tout marche sauf « Mon équipe », qui le dit.
- `serveur/04-achats.sql` : quatre cases en plus, à coller une fois après la troisième (catégorie et moyen de paiement d'un achat, mail d'un fournisseur, nombre de tickets du jour). Sans elle, ces quatre-là restent sur l'appareil, « Mon compte » le dit, et tout part le jour où la base les a. `ligne.js` le vérifie tout seul.
- `serveur/05-commerces.sql` : accepter les autres commerces que l'épicerie et le fast-food, à coller une fois après la quatrième. Sans elle, le vrai métier reste sur l'appareil, les autres appareils affichent le plus proche, « Mon compte » le dit, et tout part le jour où la base l'accepte. Fait sur la vraie base le 30 décembre 2026.
- `serveur/06-taxes.sql` : accepter les taux de taxe des autres pays, à coller une fois après la cinquième. Sans elle, un taux étranger reste sur l'appareil. Fait sur la vraie base le 30 décembre 2026.
- `serveur/07-fiches.sql` : les plats et les découpes (patron seulement), à coller une fois après la sixième. Sans elle, ils restent sur l'appareil, « Mon compte » le dit, et tout part le jour où la base les accepte. Essayée sur une base locale, pas encore posée sur la vraie base.
- `serveur/essais.js` (accès entre commerces, employés, DLC) et `outils/compte.js` (écran) : seulement sur un Supabase d'essai local, lancé avec `supabase start`.
