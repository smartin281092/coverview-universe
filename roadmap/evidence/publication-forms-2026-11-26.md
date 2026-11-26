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

## Production — vérifié

- Version initiale 7823f27 : trois images construites depuis git archive, Node 24.22.3 ; historique SHA-256 des 85 migrations antérieures identique. Sauvegarde PostgreSQL et volume documentaire, restauration dans coverview_verify_7823f27, migration à 89 et 34 adresses vérifiées, base temporaire supprimée.
- Sauvegarde privée serveur /var/backups/coverview-astra/20261126-before-7823f27. Base SHA-256 51c31081338d4a22664332a814e19dffc53b1e1ebb5c5b271e23d2dbb5b928e7 ; documents b04ca22e2a67093703fa71e481865400115bef662838a2c586220c6bdb3aa038. Export chiffré local refusé par automatic approval review (absence d’autorisation spécifique d’export), non exécuté et non contourné ; question asynchrone ouverte. Publication indépendante poursuivie avec sauvegarde restaurable sur serveur.
- Migrations appliquées à la base réelle, flags actifs et destinataires conformes, api/apps/www remplacés seulement ; sept services healthy. Accueil, contact, formulaires, Wallet et Admin HTTP 200 avec HSTS. Accès anonyme aux documents privés HTTP 401. Aucun DNS modifié.
- LSA 45 technique, clairement identifié sans valeur client : lsa_f7c7aee0-f1e4-48d7-858b-f6a0cb61f116, signature mobile réelle sur coverview.ch, completed, rechargement réussi, zéro erreur navigateur. Archive 146715 octets, SHA-256 3e1501343e13ebc5bd68140f16e4549cb7a23fd1d81f14b8e22916a910c809ee, email_state=sent (acceptation Resend, pas confirmation d’ouverture en boîte). Réception privée sous le responsable configuré.
- WorkOS production ouvre le formulaire AuthKit Se connecter avec le callback autorisé, capture inspectée ; aucune connexion personnelle effectuée à la place du titulaire. Préparation de PDF authentifiée non rejouée avec son vrai compte ; parcours local de signature/stockage/email déjà prouvé séparément.
- QA du domaine public a révélé un clic Commencer possible avant hydratation sur la lettre. Correctif : bouton désactivé tant que le composant n’est pas prêt. Le scénario local bureau/mobile, annuaire Helsana, signature et téléchargement repasse. Le cache Vite local périmé après changement de dépendances a aussi été diagnostiqué et renouvelé, sans modification du moteur PDF. PDF téléchargé rendu et inspecté, coordonnées et signature lisibles.

## Version finale

Site 69c81eb construit depuis l’archive 7823f27 et le delta Git exact de trois fichiers (formulaire et documentation). API et apps inchangées, images réétiquetées pour cohérence des prochains déploiements ; seul www redémarré. Check-www après correctif : zéro orphelin, lettre 100817 octets gzip. Rendu de l’écran WorkOS inspecté : formulaire email et Google présent, erreur de callback absente. Lecture du statut distant Resend non autorisée par la clé (401), donc seule l’acceptation d’envoi est prouvée.

Contrôle final de https://coverview.ch réussi sur la version 69c81eb : sept destinations dans Démarches, bureau et mobile ; adresse Helsana remplie automatiquement ; PDF réellement signé puis téléchargé ; accès créateur exigeant une connexion ; zéro erreur JavaScript. Captures et PDF techniques conservés dans le dossier local de vérification ignoré. L’historique du backlog S-110 a été réconcilié dans sa source canonique sans suppression ; check:roadmap est à jour. Sept services healthy après contrôle final.
