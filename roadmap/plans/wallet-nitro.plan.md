# Wallet Nitro · intégration dans apps/client

Demande directe du propriétaire le 23 décembre 2026, branche codex/accueil-nitro-wallet. La production, les notifications vers des tiers et les données de clients réels restent hors du mandat de développement. Référence visuelle conservée hors du produit, SHA256 b1fea1f4edad091273cc32f231cb15d3805e28052e47dbcc611eaa641ea1fc07.

## Parcours et dépendances

1. Accueil par profil, liste et grille, création de proches et d’entités, saisie et import, détail. Garder les URL d’activation, les autorisations et le périmètre des sessions existantes.
2. Dossiers durables Wallet ↔ Admin par compte et par profil, motif, police, pièce et historique. Le conseiller peut attribuer, répondre et clôturer. Le client peut lire et relancer.
3. Profil par section, documents, mandat, notice LSA 45, offres et suivi, avec les contrats réels. Une ouverture de notice ne vaut jamais signature.
4. Afficher les garanties et projections uniquement depuis des données identifiées. Éviter toute valeur de démonstration dans les composants livrés.
5. Comparer la surface utile du Wallet et les captures, tester les interactions sur base locale et vérifier les applications hôtes.

## Contrôles

- G-02, G-03, G-09, G-10, DATA-07. Migration additive, clés étrangères, validation Zod, accès par session, désaccord de révision et rejeu. Refuser une demande avec le profil ou la pièce d’un autre compte.
- G-06, G-18. Distinguer les oracles locaux des services réels. Les demandes de conseil ne sont pas des attestations de transmission à une compagnie.
- G-12, G-13. Reprendre les pages historiques lorsque les services restent nécessaires et conserver un retour de configuration jusqu’à la recette de production.
- G-17, PROG-23. Périmètre confirmé dans la demande de finalisation directe. Aucun changement sur main. Vérifier le diff et la tête distante avant écriture sans forçage.

## Critères de livraison

Tester le profil actif et l’isolation, la soumission concurrente, la réponse via une seconde session, le rechargement, les signatures obsolètes, les états sans données et les variantes étroites. Relever séparément les différences visuelles, les parcours incomplets, la provenance des données et les vérifications externes nécessaires.
