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

## État du lot du 23 décembre

Le client connecté démarre sur le portefeuille. La fiche d’un contrat accepte les données de la police et les compléments publiés par un conseiller. Les liens spécialisés vers une pièce, une offre détaillée, les actions et les réglages de sécurité conservent leurs écrans métier existants. Les demandes d’offre et de sinistre créent des dossiers chez CoverView. Un envoi à une compagnie demande encore l’intervention du conseiller.

Les profils, les contrats et les échanges restent séparés par compte et par personne. Les écritures du Wallet utilisent la clé de commande et les révisions ou l’empreinte de la fiche. Les compléments d’assurance et de prévoyance sont saisis sur la fiche Admin du profil concerné, avec une source. Aucun rendement, frais ou numéro de dépannage n’est prérempli à partir de la maquette. L’évaluation des doublons signale les libellés communs à vérifier.

## Intégration dans un environnement de recette

1. Sauvegarder la base, vérifier le journal Drizzle de la cible et les dépendances du monorepo. Partir d’une base migrée jusqu’à 0085 ou vérifier les migrations déjà appliquées. Utiliser la procédure de migration du dépôt, avec les migrations 0086_wallet_nitro et 0087_wallet_records dans cet ordre. La seconde étend aussi la contrainte sur les signatures. Préserver les reçus existants.
2. Déployer d’abord l’API avec l’authentification active et les origines Wallet et Admin de la cible. Activer le service documentaire si les imports sont attendus. Lorsque celui-ci est désactivé, les contrats manuels et les échanges restent accessibles. Les trois réglages WALLET_NITRO_API, VITE_WALLET_INBOX et VITE_WALLET_NITRO sont actifs par défaut. Les deux derniers se définissent à la compilation.
3. Déployer l’Admin puis le client ensemble sur la même révision. Dans l’Admin, vérifier la file des demandes, les droits du conseiller, l’accès à une pièce autorisée et les notifications de signature. Les fils ouverts se mettent à jour par interrogation périodique. Aucun envoi externe automatique par courriel ou notification mobile n’est ajouté.
4. Ouvrir deux sessions de test avec deux titulaires distincts et une troisième session conseiller. Créer un proche, changer de profil puis recharger. Vérifier la saisie et la modification de police, le refus d’une modification obsolète, une offre et un sinistre avec photo. Attendre la validation documentaire, répondre dans l’Admin et contrôler la lecture, les pièces et la clôture dans le bon profil.
5. Lire puis signer indépendamment le mandat et la LSA 45. Vérifier que l’ouverture seule laisse l’action en attente. Vérifier les deux PDF et le statut dans les notifications. Sur une solution 3a et une 3b, saisir des relevés en CHF, frais et rendements annuels sourcés, modifier l’horizon et l’inflation, puis vérifier le cumul. Répéter avec des données absentes. Contrôler le cas de plusieurs devises sans les additionner.
6. Pour un retour à l’interface précédente, reconstruire le client et l’Admin avec leurs options à false. Désactiver l’API Nitro seulement après retrait de ses consommateurs. Garder les migrations et les données écrites. Éviter de réinstaller un lecteur qui ne connaît pas les reçus information.

## Contrôles réalisés sur données synthétiques

Les essais locaux utilisent les applications du dépôt, Chromium, Fastify et PostgreSQL 17. Les sessions de test et l’entrée des polices extraites sont contrôlées localement. L’environnement ne valide ni le fournisseur d’identité distant, ni le stockage distant, ni les services de compagnies.

- Tests réutilisables dans le dépôt avec la commande ci-dessous. Le test d’intégration standard utilise Testcontainers. La recette locale a exécuté les mêmes assertions avec une instance dédiée et un schéma 0085 reconstruit, puis les deux migrations SQL réelles du lot.
- Contrôles complémentaires par injection HTTP et dans deux contextes Chromium. Création et changement de profil, ajout et modification d’un contrat, question liée à une police, réponse Admin, relance, clôture, sinistre, demande d’offre, reprise des données du signataire, signature et téléchargement du PDF LSA 45, simulation, bilan et échéances.
- Comparaison stricte de cinq états sur trois largeurs. Même viewport utile, police et profil de test, barre d’outils de la démo masquée. Nombre de pixels différents sur le rendu complet, sans seuil de tolérance.

```sh
pnpm --filter api exec vitest run src/modules/document-intelligence/wallet-projection.test.ts src/platform/wallet-nitro.test.ts
```

| État | 320 × 652 | 390 × 796 | 430 × 884 |
| --- | ---: | ---: | ---: |
| Contrats en liste | 0 | 38 | 0 |
| Contrats en grille | 2 | 3 | 3 |
| Nouveau | 0 | 0 | 0 |
| Profil et compte | 0 | 0 | 0 |
| Créer un profil | 1 083 | 1 083 | 1 083 |

Sur la création de profil, le pied de page a changé volontairement. L’avertissement de suppression au rechargement de la démo serait faux pour la version persistante. Les autres écrans et les appareils physiques restent à comparer en recette. Toute validation de mise en production doit tenir compte de ces limites.
