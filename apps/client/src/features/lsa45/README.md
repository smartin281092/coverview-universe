# Archives LSA 45

## Résumé

Réceptions des signatures publiques dans la page Documents du Wallet du responsable.

## Périmètre

Liste privée, état d’archivage/email, PDF téléchargeable et pagination.

## Règles métier et invariants

Le [module propriétaire](../../../../api/src/modules/public-lsa45/README.md) fournit la projection ; aucun rattachement à un compte client par son email déclaré.

## Permissions

Session Wallet et propriétaire contrôlés côté serveur, cache lié à la session ; aucun événement WebSocket.

## État réel

Implémenté, typé et compilé. Réception SQL et autorisations testées ; le ledger canonique précise les limites de recette.
