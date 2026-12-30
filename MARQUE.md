# De NIVO à IRBAH

Le produit est le même. Seule la marque change : nom, logo, couleurs, textes, site. Décision du 30 décembre 2026 : le nom NIVO est déjà déposé à l'INPI.

Revenir en arrière : la branche `avant-irbah` est la dernière version NIVO, intacte.

## Ce qui se voit, et qui a changé

| Quoi | Où |
|---|---|
| Nom, avec les élisions (« d’IRBAH », « qu’IRBAH », « an IRBAH account ») | `index.html`, les `.js` de l'appli, `donnees.html`, `404.html`, `decouvrir.html`, `vitrine/site.js`, `outils/anglais/textes.txt` |
| Nom des fichiers exportés | `irbah-….csv`, `irbah-sauvegarde-….json` (une ancienne sauvegarde NIVO se relit toujours) |
| Symbole | dessiné une fois dans `index.html` (`#sym`), repris avec `<use>` ; à part dans `decouvrir.html` et `icones/irbah.svg` |
| Icônes de l'appli | `icones/`, fabriquées par `python3 outils/marque/icones.py` à partir du visuel d'origine `outils/marque/irbah.png`, refait en 4096 px dans `outils/marque/irbah-4k.png` |
| Couleurs | en haut de `index.html`, `decouvrir.html` et `donnees.html` |
| Captures, image de partage, fiche A4 | `vitrine/`, `outils/vitrine/`, `outils/fiche/` |

## Les règles de la marque

- Noir, blanc et gris. Le rouge, l'orange et le vert ne servent qu'à prévenir : urgent, bientôt, bon. Jamais pour décorer.
- `--plein` : le fond de l'action principale (noir en clair, blanc en sombre), `--sur` : son texte. Une seule action pleine par écran.
- `--vif` : un texte ou une icône qui compte. `--soft` : le reste.
- Le symbole est d'une seule couleur, celle du texte. L'horizon lumineux est réservé à l'icône de l'appli.
- Police : Inter. Bordures fines, ombres discrètes.
- Léo ne change pas : ni son nom, ni son dessin, ni ses mots. Son doré est à lui. Il n'a pas d'IA : ne pas l'écrire.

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

1. Vérifier IRBAH dans la base de l'INPI, classes 9, 35 et 42, noms proches compris.
2. (fait et vérifié le 30 décembre 2026) Supabase, modèles de mail : coller `serveur/mail-code.html`, objet « IRBAH : ton code / your code ».
3. (fait et vérifié le 30 décembre 2026) Nom d'expéditeur des mails : Supabase, Authentication, Emails, SMTP Settings, « Sender name » : IRBAH (c'est lui que les clients voient). Puis le même nom dans Brevo, Senders. Ne pas toucher à l'adresse, à l'hôte ni au mot de passe.
4. Google Auth Platform, Branding : nom IRBAH. Le logo attend le nom de domaine : le changer lance une vérification de Google.
5. (fait et vérifié le 30 décembre 2026) Gmail : nom affiché, signature et réponse automatique.
6. Nom de domaine : une fois le nom sûr. Il faudra changer ensemble Cloudflare, Supabase (URL Configuration), Google (origines), Brevo, le QR code de la fiche et `installe.js` (`ADRESSE`).
