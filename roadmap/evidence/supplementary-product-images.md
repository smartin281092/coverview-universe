# Illustrations des complémentaires dans WWW — 21 novembre 2026

Demande utilisateur : ajouter les packs de chaque produit aux fiches, cards du catalogue, listes et à gauche en petit dans la vue tableau. [Plan](../plans/supplementary-product-images.plan.md). Branche `codex/supplementary-product-images`, worktree isolé sous `.preview/worktrees/supplementary-product-images`. Les écrans viennent de `origin/claude/optimistic-curie-vwu9j6` (`f87fdba`), intégré localement à la branche contenant les 190 packs (`492d6dd`). Les modifications documentaires préexistantes du checkout principal sont préservées. Session Codex, famille GPT-6 ; variante et effort non exposés.

## Livraison — vérifiée

- Export additif `@coverview/ui/supplementary-product-images`, URL par clé stable, suivant le motif des images de base.
- Composant WWW commun `ProductImage` : pack dans `ProductCard` et `ProductPanel`, miniature de 64 × 64 px à gauche du nom dans `ProductTable` et `ProductPicker`.
- Image entière avec `object-fit: contain`, dimensions intrinsèques explicites ; chargement différé des listes et immédiat de la fiche. Texte alternatif dans le contenu français ; miniatures décoratives pour ne pas répéter le nom du bouton. Clé sans image : logo de secours dans les lignes, aucune illustration attribuée à tort.

## Oracles passés

- **V0** : ESLint ciblé et Prettier des fichiers modifiés ; typecheck de `packages/ui` ; `astro check` sur WWW : 199 fichiers, zéro erreur, zéro avertissement, trois hints préexistants (Cell déprécié dans l’audit et import Arrow inutilisé dans Hyperion).
- **V1** : build WWW terminé, 49 pages. Avertissement de chunks de plus de 500 kB déjà présent ; aucune règle désactivée. Les 190 WebP attendus ont tous été retrouvés par clé dans `dist/_astro`.
- **V2** : validation du manifeste : 190/190 clés, aucune image manquante ou dupliquée, dimensions/poids/SHA et décodage conformes. `check-www` passé : liens, HTML, contenus, métadonnées et budgets ; îlot SupplementaryComparator : 69 463 octets gzip sur chacune des deux routes, sous son plafond de 100 KiB.
- **V3** : navigateur sur le site compilé à `http://127.0.0.1:4323/comparateur-complementaires-2027`. 24 cards pour 24 illustrations ; ouverture de Complementa Extra et image correspondante, entière, de 300 px ; tableau de 50 lignes avec 50 miniatures de 64 px ; ouverture de la fiche par Entrée, fermeture par Échap, sélection pour comparer et ouverture du sélecteur. Le sélecteur affiche 60 entrées avec 60 miniatures ; recherche Teddy : une entrée avec `kpt-teddy`.
- **V3 mobile, 390 × 844** : cards sur une colonne (24 images), fiche entière dans son panneau de 356 px, miniatures du tableau dans sa zone de défilement horizontal (333 px, contenu 974 px), aucun débordement horizontal de la page du catalogue ou de sa fiche. Sélecteur inspecté visuellement avec sa miniature Teddy. Bascule des vues au clavier passée ; aucun test tactile matériel. Le viewport temporaire a été réinitialisé. Aucune erreur console observée sur la version compilée pendant la recette.

Captures dans le workspace principal : `.preview/supplementary-packaging/integration-{cards,detail,table,picker}.png` et variantes `*-mobile.png`. La capture du sélecteur mobile montre le résultat Teddy. Revue visuelle : objets entiers, texte et prix lisibles, miniature subordonnée au nom, focus clavier visible.

## Conditions de recette et limites

Le backend de recette est un lecteur HTTP **local et en mémoire** : catalogue et 363 760 primes réels chargés par `buildSupplementaryData`, devis par la fonction de production `quotePrices`, réponses validées par les contrats. Ce serveur de lecture, ignoré par Git sous `.preview/`, sert uniquement catalogue/devis sur `127.0.0.1:4322`. Aucune base migrée ni connexion, aucun assistant, commande ou email exécuté. Cette recette prouve le rendu et les interactions de présentation ; elle ne revalide pas la persistance ou l’envoi des commandes du comparateur.

Le bac à sable refusait les connexions locales et les junctions de dépendances : serveurs et contrôle navigateur ont été relancés avec l’accès technique approuvé. Le mode développement présentait des échecs d’import dynamique avec les dépendances reliées du worktree ; la recette a donc utilisé un build propre et `astro preview` avec son marqueur `ASTRO_PREVIEW_BACKGROUND=1`, sans modifier Astro ni les contrôles du projet. La version compilée ne présente pas ces erreurs. La comparaison en arrière-plan du sélecteur présentait une largeur de document supérieure au viewport mobile ; aucune modification de sa matrice n’est incluse dans cette tâche.

Aucune nouvelle image, dépendance, modification métier, migration, variable d’environnement de production, permission, rôle, événement, room ou job. Aucun nouveau test unitaire pour cette évolution de présentation réversible : contrôles complets des actifs et recette des consommateurs réels. Aucun push ni déploiement.

## Suivi — recherche assistée de l’aperçu local

Après la recette des illustrations, l’utilisateur a signalé « L’assistant n’a pas pu répondre ». **Cause vérifiée** : l’API locale de recette répondait HTTP 404 à `POST /supplementary-insurance/assistant`, car le lecteur initial ne raccordait que catalogue/devis. La route existe déjà dans le backend de production ; aucun défaut de celui-ci n’a été établi par ce diagnostic.

**Correction locale vérifiée** : `.preview/product-images-preview.ts` raccorde désormais `runAssistant`, `buildCatalogIndex` et `interpretWithRules`, avec les données réelles en mémoire et les schémas d’entrée/sortie partagés. Les primes sont sélectionnées par couples année de naissance/code postal comme dans le dépôt de production. Corps borné à 8 KiB. Moteur déclaré `rules` : aucun appel à un fournisseur IA, aucune base, commande ou email. Le helper de recette reste ignoré par Git ; le code applicatif livré n’a pas changé.

**Oracles passés** : les quatre exemples de l’interface donnent HTTP 200 avec huit résultats chacun ; requête vide rejetée en 400 ; catalogue de 190 produits toujours accessible, devis 2027 valide avec 702 lignes de prix. Dans le navigateur compilé, « Lunettes et médecines douces » affiche les résultats, puis une réponse à la question d’âge actualise les prix et la précision suivante. « Voyage hors d’Europe » affiche son résumé, huit cards et huit illustrations, sans le message d’échec ni erreur console observée. Capture : `.preview/supplementary-packaging/assistant-fixed.png` dans le workspace principal. Les attentes automatisées initiales supposaient à tort l’ordre des questions ; l’état DOM réel a confirmé le parcours et sa prise en compte du profil.

La recherche de cet aperçu fonctionne donc avec le moteur à règles existant. Cette vérification ne constitue pas une recette du fournisseur LLM ou de l’environnement de production. Pour reprendre localement, lancer depuis le worktree `node --import ./apps/api/node_modules/tsx/dist/loader.mjs .preview/product-images-preview.ts`, sur le port 4322 associé à l’aperçu WWW 4323.

## Suivi — card blanche du tableau comparatif

**Vérifié** : à la demande de l’utilisateur, le tableau et son profil sont réunis dans une card blanche, avec la même bordure `#e7e7e7` et le même rayon de 16 px que le classement par prix. Cellules blanches et survol gris léger. Le profil est borné à la largeur de la card ; la matrice suit sa largeur sur ordinateur et conserve son défilement horizontal sur téléphone.

Prettier, `git diff --check`, build WWW (49 pages) et `check-www` passés. Recette navigateur avec deux et quatre produits : à 1265 px, la matrice de quatre produits reste dans la card sans recouvrir le classement ; à 390 px, le document mesure 375 px (barre verticale exclue), et seule la matrice défile horizontalement (468/804 px de contenu dans 301 px). Défilement au clavier observé. Les prix réels sont affichés et aucune erreur console observée sur l’écran bureau. Viewport temporaire réinitialisé. Captures dans le workspace principal : `.preview/supplementary-packaging/comparison-card-{desktop,mobile}.png`.

Changement limité au CSS de WWW, sans dépendance ni logique métier nouvelle. Aucun test unitaire ajouté pour ce style réversible ; recette visuelle du site compilé. Avertissement de chunk de plus de 500 kB préexistant, budgets contrôlés toujours passés. Aucun push ni déploiement.

## Suivi — zébrage et pictogrammes, 22 novembre 2026

**Vérifié** : alternance blanc/gris clair sur les seules lignes de prestations, continue entre familles et recalculée par CSS après filtrage. Survol plus contrasté ; les cellules de libellé restent opaques pendant le défilement horizontal. `BenefitIcon` associe les 65 clés de la taxonomie aux icônes de `lucide-react`, déjà installé, sans modifier les données. SVG de 16 px, trait de 1,5, décoratifs (`aria-hidden`, non focalisables) ; les libellés et les en-têtes de lignes sémantiques sont conservés. Icône générique pour les autres prestations.

ESLint et Prettier ciblés, `git diff --check`, `astro check` (200 fichiers, zéro erreur/avertissement, trois hints préexistants), build WWW (49 pages) et `check-www` passés. Comparaison des clés : 65/65 types associés. Îlot : 75 407 octets gzip, sous le budget de 100 KiB. Aucun contrôle désactivé ; avertissement de chunk de plus de 500 kB préexistant.

Dans le navigateur compilé, Premium / COMPLETA PLUS : 29 lignes avec 29 icônes, alternance de toutes les cellules conforme. COMPLETA / COMPLETA PLUS : le filtre des différences réduit 31 lignes à 30, avec 30 icônes et une alternance toujours conforme. À 390 × 844, les icônes gardent 16 px, le document mesure 375 px hors barre verticale et la matrice défile dans ses 301 px de largeur. Revue visuelle bureau/mobile et absence d’erreur console sur la page livrée ; viewport réinitialisé. Captures : `.preview/supplementary-packaging/comparison-readability-{desktop,mobile}.png` dans le workspace principal.

Présentation WWW uniquement, aucune dépendance ajoutée, règle métier, migration ou donnée persistée modifiée. Les conditions de l’API locale en mémoire décrites plus haut restent applicables. Aucun test unitaire ajouté pour ce changement de présentation réversible. Aucun push ni déploiement.

## Suivi — menus du design system Wallet, 22 novembre 2026

**Vérifié** : les listes ouvertes du profil, du tri, des variantes et des filtres du sélecteur utilisent le vrai `SelectField` partagé de Wallet : panneau sombre translucide, blur, arrondis, survol, sélection et coche communs. `ScSelect` conserve le contrôle natif fermé, puis charge `ScSelectField` à la première activation au pointeur ou au clavier. La prop additive `defaultOpen`, fausse par défaut, ouvre le champ partagé à son montage ; les autres consommateurs ne changent pas. Les valeurs vides restent traitées par l’adaptateur existant de `SelectField`, sans réimplémentation.

Portails : corps de page pour dépasser l’isolation du comparateur et son en-tête ; racine du `<dialog>` pour rester dans sa couche modale sans être coupé par les champs défilants. La recette mobile a révélé puis corrigé ce clipping. Le test de hit testing confirme que l’option sélectionnée d’une longue liste passe au-dessus de l’en-tête ; sur téléphone, la dernière des sept options cantonales est effectivement visible. Largeur bornée au viewport, sans restyler le panneau Wallet.

**Oracles passés** : ESLint/Prettier ciblés, typecheck UI, `astro check` (202 fichiers, zéro erreur/avertissement, trois hints préexistants), build WWW (49 pages) et `check-www`. Import immédiat refusé par le budget (107 185 octets gzip) ; l’essai de fenêtres différées ne suffisait pas (106 690) et a été retiré. Le diagnostic du graphe a conduit au chargement du champ interactif à la première ouverture : **75 918 octets gzip initiaux**, sous les 100 KiB, contrôle inchangé. Les dépendances du menu sont différées avec lui, pas seulement son petit module d’entrée.

**V3** : première ouverture des 101 options d’année par Flèche bas, choix de 1985 puis retour à « 1990 (par défaut) » ; Femme puis Non précisé ; fermeture de Canton par Échap avec focus rendu au déclencheur. Filtre de catégorie : 38 hospitalisations, puis retour aux 190 produits ; ajout de Hospita et sélection d’une variante dans la matrice. Dans la fiche : changement de formule parmi 17 choix, variante de prestations puis retour à toutes ; Échap ferme le menu et garde la fiche ouverte. Dans le formulaire de commande, menu conservé dans le dialogue ; aucun formulaire soumis. Depuis la recherche assistée, le bouton d’hypothèse d’âge ouvre bien la liste de profil ; tri Prix croissant fonctionnel.

**Mobile 390 × 844** : menu cantonal complet dans le formulaire, dernière option cliquable par hit testing, 316 px de hauteur ; menu de page compris entre x = 153 et x = 380, document de 390 px sans débordement. Viewport réinitialisé ; aucun essai tactile matériel. Captures : `.preview/supplementary-packaging/wallet-select-{desktop,mobile}.png` dans le workspace principal. Aucune erreur de menu observée ; avertissement `THREE.Clock` observé dans l’animation existante, hors de ce changement. Avertissement de chunk de plus de 500 kB toujours présent ; budgets de page passés.

Aucune dépendance ajoutée, règle de prix, migration, permission ou traitement serveur modifié. Les valeurs de profil restent dans la session d’onglet existante. Recette avec l’API locale réelle en mémoire décrite plus haut, sans appel LLM ni envoi de commande. Pas de nouveau test unitaire de présentation ; interaction clavier et dialogues réellement exécutés. Aucun push ni déploiement.

## Suivi — pixels des en-têtes, 22 novembre 2026

**Vérifié** : le catalogue et la comparaison reprennent `mountPixelField` de `@coverview/ui/pixel-field`, déjà utilisé par Wallet et Hyperion. Les deux parties du bandeau (titre Astro statique et outils React) ont chacune un canvas décoratif, animé par `HeaderPixels` dans l’îlot existant, sans nouveau script de page ni îlot. La trame CSS statique est remplacée ; les dégradés, titres, textes et contrôles restent en place. Canvas absolus dimensionnés au bandeau, `aria-hidden`, sans interception du pointeur ; le contenu se peint au-dessus.

**Vérifié par lecture du cycle de vie** : le moteur partagé gère le redimensionnement, le rendu fixe avec mouvement réduit et l’arrêt hors écran. Le composant nettoie les deux moteurs et leurs observateurs au démontage ou à la mise en arrière-plan de l’onglet ; au retour ou après changement de préférence de mouvement, il les remonte avec la préférence courante. Ces changements de préférence et de visibilité n’ont pas été émulés dans le navigateur.

**Oracles passés** : ESLint et Prettier ciblés, `git diff --check`, `astro check` (203 fichiers, zéro erreur/avertissement, trois hints préexistants), build WWW (49 pages) et `check-www`. Îlot sur chaque route : **77 008 octets gzip**, soit 1 090 octets supplémentaires, sous le plafond de 100 KiB. Avertissement de gros chunks préexistant, aucun contrôle désactivé.

**Recette navigateur** : titres et pixels visibles sur les deux routes, canevas ajustés aux dimensions de leurs sections ; saisie puis effacement dans la barre de recherche du catalogue, sans lancer de requête. Deux captures successives de la comparaison à 1280 px montrent une variation dans la même zone de fond sans texte (comparaison des images décodées). À 390 × 844, les deux pages gardent leurs titres lisibles et des canevas de 375 px, sans débordement du document hors barre verticale. Aucune erreur console observée sur les deux pages. Overrides de viewport réinitialisés ; comparaison laissée ouverte en largeur normale (1465 px).

Captures dans le workspace principal : `.preview/supplementary-packaging/header-pixels-comparison-desktop.jpg`, `header-pixels-catalogue-desktop.jpg`, `header-pixels-catalogue-mobile.jpg` et `header-pixels-comparison-mobile.png`. Les deux captures de fond pour la variation sont `header-pixels-frame-{a,b}.png` (octets JPEG natifs du navigateur malgré l’extension). Pas de test tactile matériel. Le mouvement réduit a été contrôlé dans le code partagé, pas dans une préférence système modifiée.

Présentation WWW uniquement ; aucune dépendance ou donnée métier modifiée. API de recette locale en mémoire inchangée, aucun LLM, commande ou email. Aucun nouveau test unitaire pour cette évolution de présentation réversible. Aucun push ni déploiement.
