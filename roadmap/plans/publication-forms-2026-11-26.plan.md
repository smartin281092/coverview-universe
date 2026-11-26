# Publication des parcours CoverView — 26 novembre 2026

Mandat explicite : « Publie tout ça sur le site internet » et accès aux questionnaires depuis la navigation. Autorisation de publication et de déploiement acquise ; aucun GO supplémentaire. Travail dans codex/contact-lsa45, sans modification du WIP du checkout principal.

## Périmètre

Publier le site préparé (accueil bleu conservé, contact, LSA 45, lettre LAMal avec annuaire, préparation et signature de PDF), ses API et les réceptions Wallet/Admin. Ajouter Démarches au menu commun bureau/mobile. Le lien destinataire signé reste une capacité privée partagée, jamais un lien de menu générique. La recherche personnalisée pour un ami et ses informations personnelles ne deviennent pas du contenu public.

## Séquence et oracles

1. Inspecter version, configuration non secrète et migrations de la pile existante autorisée HOST-04/06.
2. Achever navigation et documentation ; types, lint, build, frontières, contrôle du site et parcours réel local.
3. Commit isolé, archive du commit, construction des trois images ; aucune mutation des autres ressources serveur.
4. Sauvegarde PostgreSQL et fichiers de configuration en mode privé ; vérifier une restauration isolée, puis migrations additives 0085–0088 selon historique constaté.
5. Activer les deux flags avec destinataire sebastien@coverview.ch, mettre à jour seulement api/www/apps ; servir l’accueil sans l’ancienne redirection.
6. Vérifier HTTPS, navigation bureau/mobile, annuaire, lettres et parcours de signature ; consigner séparément preuve de stockage, acceptation fournisseur email et connexion réelle WorkOS.

## Retour arrière

Conserver images et configuration antérieures (version observée 18a678a). Remettre leur RELEASE et leur Caddyfile, désactiver nouveaux flags, relancer api/www/apps seulement. Conserver les tables additives et documents reçus ; aucune migration destructive. Sauvegardes dans le répertoire privé de la pile.

Preuves : roadmap/evidence/publication-forms-2026-11-26.md. Session Codex principale, aucun sous-agent ; réglage exact du modèle/effort non observable.

## État de livraison

Publié le 26 novembre : api/apps 7823f27, site 69c81eb. Retour arrière préparé et sauvegarde restaurée. Preuves et limites du compte propriétaire et de la copie hors serveur dans le ledger ; aucune clôture globale de roadmap déduite de cette publication.
