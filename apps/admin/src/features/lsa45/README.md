# Réceptions LSA 45

## Résumé

Notifications persistées de complétion des LSA 45 publics dans `/notifications`.

## Périmètre

Identité déclarée, date, état du document et de l’email, téléchargement du PDF et pagination.

## Règles métier et invariants

Projection du [module propriétaire](../../../../api/src/modules/public-lsa45/README.md), sans copie de preuve ni état de validation local. Actualisation toutes les 15 secondes.

## Permissions

Session Admin, permission et MFA existantes ; seule l’adresse responsable configurée voit les réceptions. Cache privé lié à la session, aucun événement WebSocket.

## État réel

Implémenté, typé et compilé. Oracles détaillés dans le ledger du module ; aucune preuve de connexion WorkOS distante revendiquée.
