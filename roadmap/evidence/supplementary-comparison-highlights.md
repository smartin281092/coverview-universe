# Points forts dans la matrice — 22 novembre 2026

[Plan et périmètre](../plans/supplementary-comparison-highlights.plan.md). Demande : mettre en évidence le meilleur produit par ligne. Branche isolée `codex/supplementary-product-images`, après `12aa2e8` ; checkout principal non modifié.

## Livraison vérifiée

- Route publique additive `POST /supplementary-insurance/comparison`, contrats Zod stricts et client typé. Deux à quatre clés distinctes, variante contrôlée contre le catalogue ; 2 KiB, 60/min, `no-store`, erreurs produit/variante existantes. Aucun profil ni donnée personnelle dans cette requête. Catalogue courant chargé par le repository existant.
- Règle conservatrice côté API, canonique dans `supplementary.comparison.1` du README du module : chiffres comparables, égalités conservées, périodes et périmètres identiques ; pas de score global. Les inconnues, sous-prestations multiples, variantes non choisies ou compromis restent « À comparer ». Le seul produit avec une prestation relevée est distingué d’un meilleur taux/plafond.
- Cellules vert clair, bord gauche et badge avec coche décorative et texte ; zébrage et survol conservés ailleurs. Le prix minimum de départ reprend le critère du classement déjà affiché ; aucun changement de prix ou de garantie. Légende associée à la région de table par `aria-describedby`. Texte de méthode clarifié : absence de note **globale**.
- Changements de sélection/variante : clé de requête, annulation et masquage immédiat des résultats précédents ; id du catalogue contrôlé avant affichage. Échec explicite avec nouvel essai, sans évaluation de secours dans le navigateur. Ces garanties de concurrence ont été relues dans le hook ; pas de simulation réseau de réponses désordonnées.

## Oracles

- **V0 vérifié** : types contrats, API client, API et WWW ; `astro check` : 204 fichiers, zéro erreur/avertissement, trois hints préexistants. ESLint et Prettier ciblés, `git diff --check`. Vérification des frontières sur les points d’entrée modifiés : 68 modules / 161 dépendances, aucune violation.
- **V1 vérifié** : 20 tests passés dans les deux fichiers ciblés (`supplementary.comparison.test.ts`, `supplementary.rules.test.ts`) : dominance et ex æquo avec quatre produits, illimité, zéro réel, taux seul/plafond seul, arbitrages, périodes différentes/absentes, données partielles, conditions/délai/libellé différents, tags secondaires, sous-prestations, variantes et prérequis. Route de production exercée avec Fastify `inject` : succès conforme, `no-store`, strict/doublons/taille de sélection 400, produit inconnu 422, corps excessif 413 et limite de débit 429. Tests ajoutés et relus dans ce passage, **pas un oracle indépendant ni une validation métier humaine** (TEST-10).
- **V2 vérifié** : builds API et WWW (49 pages), `check-www` passé. Après le dernier ajustement du texte de méthode, build et `check-www` finaux passés : îlot commun **78 149 octets gzip**, sous 100 KiB ; aucun contrôle désactivé. Avertissement de gros chunks préexistant.
- **V3 vérifié** : Premium / COMPLETA PLUS : 29 lignes, 19 cellules « Seul produit renseigné », 10 lignes « À comparer », et prix de départ Helsana à 52 CHF mis en évidence. Balance / Intense : psychothérapie, 60 % / 1’000 CHF contre 75 % / 2’000 CHF par an ; Intense en vert, y compris après activation du filtre des différences. Optima Varia / Optima Plus Varia : deux cellules ex æquo pour l’indemnité hospitalière et pour recherche/sauvetage. Hospita : sélection « Capital CHF 500 » depuis le vrai menu du design system, chargement de comparaison terminé. Aucune erreur console observée sur les pages testées.
- **V3 mobile vérifié** : 390 × 844, document de 375 px hors barre verticale ; matrice de 468 px dans sa région de 301 px, badges contenus dans leurs cellules et libellés lisibles. Navigation horizontale par Flèche droite : `scrollLeft` atteint 167 px, sans débordement du document. Les captures sont statiques ; aucun test tactile matériel. Viewport temporaire réinitialisé à la fin de la recette.

Captures dans le workspace principal : `.preview/supplementary-packaging/comparison-highlights-desktop.jpg`, `comparison-highlights-mobile.jpg` et `comparison-highlights-mobile-right.jpg`.

## Conditions et limites

Recette WWW avec les données réelles (190 produits / 363 760 primes) servies localement en mémoire sur 4322, site compilé sur 4323. Le helper ignoré `.preview/product-images-preview.ts` utilise la fonction de comparaison de production et les contrats ; le transport de production a aussi été testé par Fastify `inject`. Aucune nouvelle requête SQL ni table ; raccord au catalogue existant relu et typé, sans relancer les tests PostgreSQL complets de l’import/commande. Aucun nouveau test de persistance : aucune persistance modifiée.

Le comparateur ne déduit pas des exclusions à partir d’une absence au relevé, ne compare pas des couvertures soumises à des conditions différentes et ne remplace pas l’offre de l’assureur. La mise en évidence porte sur les chiffres ou la présence de prestations **relevées**, avec les limites visibles dans la légende. Pas de calcul de remboursement personnalisé selon une dépense ou un diagnostic.

Aucune dépendance ajoutée, migration ou modification de données persistées, de permissions ou de configuration de production. Aucun envoi de commande ou d’email, appel LLM, push ou déploiement.
