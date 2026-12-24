# NIVO

Dates, stock et argent d'un petit commerce, avec Léo. L'appli s'installe depuis le navigateur du téléphone, sans App Store, et marche sans internet.

- **Données** : elles restent dans le téléphone. Rien n'est envoyé, il n'y a ni compte ni serveur. Ce dépôt ne contient que le code.
- **Chiffres** : ce sont des estimations faites avec ce que le commerçant note. Ce n'est pas une comptabilité.

## Mettre une nouvelle version en ligne
1. `node outils/version.js` : obligatoire après chaque changement, sinon les téléphones gardent l'ancienne version.
2. Envoyer sur la branche `main`. GitHub Pages met le site à jour.

## Vérifier
`node outils/calculs.js`, `pilotage.js`, `savoir.js`, `leo_argent.js`, `oral.js` (sans navigateur), puis `appli.js`, `bureau.js` (iPad et ordinateur), `t5.js` à `t9.js` (avec Playwright), deux à la fois au plus. `t7.js` a besoin de photos d'essai, dans le dossier donné par `NIVO_ESSAIS`.

## Fichiers
| Fichier | Rôle |
|---|---|
| `app.js` | écrans, stock, dates |
| `gestion.js`, `argent.js` | recettes, dépenses, achats, marge, sauvegarde |
| `cerveau.js`, `comprendre.js`, `savoir.js` | réponses de Léo, sans IA |
| `scanner.js`, `produits.js`, `produits/` | codes-barres et noms des produits |
| `installe.js`, `sw.src.js`, `manifest.webmanifest` | installation, hors connexion, mises à jour |
| `leo.js`, `img/` | la mascotte |

## Licences des éléments repris
- `produits/` : Open Food Facts, licence ODbL (voir `produits/LISEZMOI.txt`).
- `lecteur/` : voir `lecteur/LICENCE.txt`.

## Comptes en ligne

- `serveur.js` : adresse de la base et clé publiable (pas un secret). Vide : NIVO marche seul sur l'appareil.
- `serveur/01-base.sql` : tables et règles d'accès, à coller dans l'éditeur SQL de Supabase, une seule fois.
- `serveur/essais.js` (accès entre commerces, employés, DLC) et `outils/compte.js` (écran) : seulement sur un Supabase d'essai local, lancé avec `supabase start`.
