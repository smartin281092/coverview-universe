# Illustrations dans le comparateur des complémentaires — 21 novembre 2026

Demande : ajouter les packs existants aux fiches et cards du catalogue, aux listes de produits et en petite taille à gauche dans le tableau. Exécution autorisée par la demande ; présentation seulement, aucun contrat ni prix modifié.

Branche et worktree isolés `codex/supplementary-product-images`, depuis `492d6dd`, avec intégration locale de `origin/claude/optimistic-curie-vwu9j6` (`f87fdba`) : les écrans du comparateur n’étaient pas encore dans le checkout des images. Les modifications documentaires en cours dans le checkout principal restent intactes.

- Réutiliser les 190 WebP par clé produit via un export additif de `@coverview/ui`, selon le motif des packs de base.
- Composant d’image commun : grand dans la fiche, moyen dans la card, miniature à gauche du tableau et du sélecteur de comparaison. Image absente : aucun pack d’un autre produit ; logo existant en secours dans les listes.
- Images entières, ratio carré, chargement différé des listes, dimensions réservées ; miniatures décoratives quand le nom est déjà annoncé dans le bouton.
- Oracles : typecheck WWW/UI et lint ciblé, build WWW, couverture des 190 clés, parcours réel cards/fiche/table/sélecteur, bureau/mobile et navigation clavier. Toute limite de backend ou de données de recette sera explicitée.
- Aucune génération supplémentaire, dépendance, migration ou publication. Ports propres au worktree.

## Journal

- Terminé le 22 novembre : pixels scintillants partagés de Wallet/Hyperion dans les deux bandeaux des complémentaires (titre statique et outils), depuis l’îlot existant. Décor non interactif, arrêt hors écran/onglet masqué, nettoyage au démontage et rendu fixe avec mouvement réduit. Types/lint, build et budget WWW (77 008 octets gzip), recette bureau/mobile des deux routes et variation entre captures passés ; limites et captures dans les preuves.

- Sources et composants inspectés : `ProductCard`, `ProductPanel`, `ProductTable`, `ProductPicker`, styles du comparateur et précédent `HealthProductImage`.
- Terminé : export commun par clé, composant `ProductImage`, quatre consommateurs et styles (208 px dans les cards, 300 px dans la fiche, 64 px en miniature).
- Vérifié : typecheck UI et WWW, lint ciblé, build 49 pages, 190/190 images dans la sortie, validation du manifeste et `check-www` (îlot : 69 463 octets gzip).
- Recette bureau/mobile des cards, fiches, tableau et sélecteur, avec le catalogue et les primes réels servis localement en mémoire. Serveurs propres : 4322/4323 ; aucune base ni envoi réel. [Preuves et limites](../evidence/supplementary-product-images.md).
- Suivi du signalement de recherche assistée : route absente du helper local (404), raccordée aux fonctions de production en mode règles ; quatre exemples, validation d’entrée, devis et parcours navigateur passés. Aucun changement du backend applicatif ni appel LLM. Preuves et commande de reprise ajoutées au même journal de recette.
- Suivi visuel demandé : tableau et profil dans une card blanche assortie au classement par prix. CSS uniquement ; build, formatage, `check-www` et recette de deux/quatre produits sur bureau/mobile passés. Captures et dimensions consignées dans les preuves.
- 22 novembre : lignes de prestations zébrées en continu, hors titres de familles et prix ; pictogrammes Lucide pour les 65 types de prestations, avec libellés conservés et SVG décoratifs. Vérifications ciblées, budget de l’îlot, rendu bureau/mobile et alternance après filtrage passés ; journal de preuves complété.
- Terminé : les listes ouvertes des complémentaires utilisent `SelectField` du design system Wallet (profil, tri, variantes et filtres du sélecteur). Valeurs vides/defaults, profil partagé et libellés conservés ; portail au corps de page ou à la racine du dialogue natif. Types/lint, build/budget WWW, sélection/defaults, clavier/Échap/focus et rendu bureau/mobile passés, avec accès au profil depuis l’assistant.
- Ajustement mesuré : les imports immédiats du composant partagé dépassent les 100 KiB (107 185 octets ; 106 690 après un essai de fenêtres différées, abandonné). Le graphe identifie 31 530 octets dans le module interactif ajouté. Conserver le contrôle fermé natif, puis charger et ouvrir le vrai champ Wallet à la première activation, au pointeur comme au clavier. Retour au chargement existant des fenêtres ; contrôle de budget inchangé. Prop additive `defaultOpen` du champ partagé, sans effet sur ses consommateurs actuels.
