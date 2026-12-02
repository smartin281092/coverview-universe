# Guides fiscaux 2027 — 23 novembre 2026

Mandat utilisateur : deux articles pratiques 3B Genève / 3A 2027, sources officielles, présentation inspirée des articles efficient.app, entrée Guides dans le menu. Exécution autonome autorisée dans la session ; aucune nouvelle demande de GO (préférence utilisateur prioritaire sur G-17).

## Périmètre

- Deux MDX statiques et leurs miroirs dans le corpus existant, sans API ni dépendance ajoutée (MKT-03/05, GEO-05).
- Gabarit de guide, sommaire natif, tableaux accessibles, cartes dans l'index Articles et menu Guides. Conserver les anciennes URLs et la pagination.
- Enregistrer les pièces fiscales vérifiées pour autoriser précisément les montants et leur périmètre dans le garde éditorial ; conserver le refus des chiffres non justifiés.
- RCEPF du 14 octobre 2026, art. 8/20 : montants 3B ICC ; LIPP art. 31 d et 39 : conditions. Tableau officiel ge.ch mis à jour le 9 novembre 2026 : 3A 2027, 7’373 CHF / 20 % maximum 36’864 CHF. OFAS et AFC : règles générales, rachats et plafonds de versement.
- Images sociales propres aux deux articles, générées localement sans illustration tierce.

## Vérification

Garde éditorial, Astro Check, build, oracle www (contenu HTML/Markdown, liens, metadata, absence d'indexation), puis inspection réelle bureau/mobile, navigation et sommaire. Préversion locale seulement ; les faits vérifiés ne valent pas ouverture aux moteurs ni validation externe. G-13/G-18 : reporter les résultats observés dans ce fichier.

## Résultats

- **Vérifié — contenu fiscal.** RCEPF officiel fourni par l'utilisateur, art. 8 et 20, et LIPP consultés ; montants majorés recalculés. Supplément légal de 1’450 CHF conservé explicitement (ne pas arrondir soi-même 966 × 1,5). Tableau ge.ch 2027 vérifié, ainsi que les règles OFAS/AFC et le communiqué genevois sur les rachats. Pas d'extrapolation des exemples 2026 à un rachat personnel 2027.
- **Vérifié — implémentation.** Deux MDX, menu Guides bureau/mobile, cartes de l'index, sommaire issu des titres MDX, tableaux qui tiennent sur un écran de 390 px, sources au bas des articles et liens croisés. Aperçus PNG 1200 × 630 générés au build. Aucun asset tiers, dépendance ou îlot ajouté.
- **Vérifié — garde financier.** 6 tests éditoriaux passent : refus d'un montant modifié ou partiel, d'une source modifiée, d'une pièce réutilisée hors article et d'une source absente du Markdown. Lint et `git diff --check` passent.
- **Vérifié — compilation.** Astro Check : 210 fichiers, 0 erreur, 0 warning, 3 hints préexistants (Cell Recharts et import Arrow). Build : 52 pages ; avertissement préexistant de gros chunks applicatifs.
- **Vérifié — oracle www.** 51 pages HTML, 20 miroirs, 3’771 liens locaux et 119 ancres ; aucun orphelin. Corps HTML/Markdown équivalents ; indexation toujours vide. Les pages éditoriales n'ajoutent aucun script de contenu.
- **Vérifié — parcours.** Inspection réelle bureau et mobile, ouverture du menu Guides, passage du 3B au 3A, sommaire et sources, retour à la bonne carte. Aucun visuel cassé dans l'index. Capture locale : `.preview/fiscal-guides-3b-desktop.png`.
- **Vérifié avec condition — test de pagination sans JS.** Le scénario existant vérifie maintenant l'ancre de la carte réellement sélectionnée, car l'ajout d'articles déplace la FAQ sur la troisième page. Son passage clavier et sa restauration du focus réussissaient déjà, mais le dernier clic attendait la stabilité du défilement animé jusqu'au timeout. Le scénario utilise désormais la préférence native `reducedMotion: reduce` pour isoler destinations/focus ; il passe en 2,4 s. Le défilement animé n'est pas couvert par cet oracle.
- **Limite — diffusion.** Disponible sur la préversion locale 4323 seulement ; aucun déploiement public ni ouverture aux moteurs. La vérification des sources ne remplace pas une revue éditoriale avant publication externe.
