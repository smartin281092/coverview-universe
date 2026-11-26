# Annuaire de résiliation et PDF à faire signer — 25 novembre 2026

Mandat : demande utilisateur du 25 novembre ; autonomie PROG-24. Travail isolé dans `codex/contact-lsa45`, sans push ni déploiement.

## Livrables

1. Annuaire postal des assureurs de base, persisté en PostgreSQL, sourcé OFSP et consignes des assureurs. Recherche par nom/alias, choix explicite en cas de groupe ambigu, adresse préremplie et modifiable dans le parcours existant.
2. Préparation privée d'un PDF : dépôt, aperçu paginé, rectangle de signature déplaçable/redessinable, publication d'un lien public. Destinataire sans compte : document, signature fixe, envoi, confirmation après archivage. PDF signé archivé et envoyé au propriétaire.

## Défauts retenus

- Créateur authentifié et limité au compte propriétaire configuré ; réutiliser l'identité existante. Adresse de notification `sebastien@coverview.ch`, configurable côté serveur ; Mailpit en vérification locale.
- Un document, une zone sur une page, un signataire par lien ; lien valable trente jours et révocable. Cette expiration ne constitue pas une politique de conservation des documents.
- PDF borné (10 Mo / 30 pages), stockage privé, analyse antivirus avant partage, contrôle des contenus actifs et des PDF déjà signés. Pas d'envoi à un service IA.
- Jeton de partage dans le fragment du lien, jamais dans les logs ni dans un referer. Le serveur vérifie la capacité à chaque lecture/écriture ; l'identité du propriétaire à chaque accès privé.
- Outbox SQL et worker BullMQ pour produire puis notifier, reprise idempotente, archivage distinct de la livraison email. Signature vectorielle et coordonnées calculées sur le PDF réel, y compris rotations.
- Aucun changement au bleu du header ni au style des parcours précédents. Formulaires accessibles, mobile et mouvement réduit.

## Exécution et preuves

- Sources officielles et données vérifiables, contrats Zod et migrations Drizzle versionnées. Sauvegarde locale avant migration.
- Parcours réel sur PostgreSQL, Redis, MinIO, antivirus et Mailpit ; PDF téléchargé rendu puis inspecté. Contrôles ciblés de permissions, jetons, reprise et placement de signature.
- Typecheck, lint, build et budgets www ; revue desktop/mobile. Ledger distinguant vérifié, fait non vérifié et supposé, puis commit local.

Règles : G-02/03/04/09/10/14/17/18, STOR-07, CTR-02, PROG-24. Le WIP du checkout principal reste protégé.
