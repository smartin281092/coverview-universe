# Publication des parcours — 26 novembre 2026

Mandat utilisateur explicite de mise en ligne, y compris navigation des formulaires. Branche isolée codex/contact-lsa45 ; checkout principal inchangé. Plan : [publication](../plans/publication-forms-2026-11-26.plan.md).

## Vérifié avant publication

- Serveur autorisé cv-staging-01, pile /opt/coverview-astra : version 18a678a, sept services sains, 85 migrations et 35 Go disponibles. Aucun changement DNS ni autre pile.
- Navigation Démarches commune bureau/mobile ; check-www réussi : 50 HTML, 18 miroirs, aucun orphelin, budgets respectés (accueil 99 336 octets gzip, lettre 100 807).
- Types API et Astro : zéro erreur ; lint ciblé réussi ; dependency-cruiser zéro erreur, six avertissements Astro historiques. Knip conserve dix fichiers inutilisés et un double export historiques ; nouvel export inutilisé retiré.
- 21 tests réussis : LSA45, mailer, intake et recherches LPP, avec PostgreSQL et contrôles d’autorisations.
- Parcours PDF local précédent : antivirus, quatre rotations, signature tactile, rechargement, archive SHA-256 identique à la pièce jointe Mailpit ; rejets d’origine, jeton invalide/révoqué, accès privé anonyme et signature conflictuelle. Preuve locale .preview/shared-verification.log. Aucun double d’email présenté comme livraison externe.

## Contrôle de dépendances

Audit initial : 86 avis, dont un critique proxy-addr 2.0.7 dans le CLI shadcn (non servi par Caddy). La publication attend sa correction outillée et un nouvel audit ; aucune exception critique créée. Autres avis préexistants à distinguer de la surface réellement exécutée. Sources : https://github.com/advisories/GHSA-jqcg-44mw-7w3h et https://github.com/advisories/GHSA-mrhx-c7xc-m3w5.

## Non vérifié à ce stade

Déploiement, migration de production, livraison Resend et session réelle du créateur encore à exécuter. Node local 24.13.1 inférieur à la contrainte 24.20+ ; les images utilisent Node 24. Aucun sous-agent ; réglage exact modèle/effort non observable.

## Correctifs de dépendances — vérifiés

Correctif ciblé séparé : proxy-addr 2.0.8 (override) supprime l’avis critique ; Zod 4.6.6 est aligné sur les six consommateurs directs, sans migration majeure ni modification manuelle du lockfile. Audit après correction : zéro critique, 27 élevés, 44 modérés et 14 faibles préexistants (dont Zod transitif du CLI shadcn). Ces avis ne sont pas déclarés résolus ; leur traitement global reste séparé. Types API, 21 tests et build/check-www repassent avec les versions corrigées. Aucun nouvel outil ou fournisseur.
