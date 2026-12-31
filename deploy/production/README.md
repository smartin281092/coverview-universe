# Production CoverView — runbook

Mise en ligne du comparateur : [deploy-comparator](../../roadmap/plans/deploy-comparator.plan.md). Mise en production complète du 16 octobre 2026 (commandes horizon3, comptes, emails, Wallet, Partner et Admin) : [deploy-full](../../roadmap/plans/deploy-full-2026-10-16.plan.md). Hébergement : [hosting.md](../../docs/hosting.md).

## Cible

La [livraison Wallet du 28 décembre 2026](../../roadmap/evidence/nitro-2026-12-28.md) couvre l’entrée sur les contrats et le catalogue de garanties, avec la procédure de retour à la version précédente.

Depuis le 18 décembre 2026, la production tourne sur le VPS Lite Infomaniak dédié à CoverView. L’ancienne instance Horizon a été retirée. Ne plus utiliser ses adresses ni ses clés, même pour un test.

- Sur le poste opérateur, consulter `G:\Sauvegardes\Horizon-20261218\RECOVERY.md` pour l’adresse, le nom de machine et les clés publiques enregistrées. Utiliser la section CoverView et la fonction `Get-VpsOptions` de `Outils/stage.ps1` avec la vérification stricte des clés SSH. Contrôler le nom d’hôte avant toute modification. Conserver le même contrôle pour les transferts.
- Dans `/opt/coverview-astra`, vérifier `sudo docker compose ps` et `sudo docker compose config --images`. Garder ensemble `compose.yml`, **`compose.override.yml`**, les deux fichiers Caddy et les fichiers privés `.env`, `api.env` et `minio.env` en mode 0600.
- Le fichier de surcharge fixe les images de chaque service et les volumes externes. Le proxy Traefik existant gère HTTPS séparément. Le fichier `www.Caddyfile` est monté sur le site public.
- La [livraison Nitro](../../roadmap/evidence/nitro-2026-12-24.md) décrit les contrôles et la restauration de la version précédente.

| Adresse | Service |
|---|---|
| `coverview.ch` | `www` : accueil complet à `/` ; comparateur et démarches accessibles depuis le menu |
| `api.coverview.ch` | `api` : routes publiques santé et commandes horizon3 ; comptes si `AUTH_ENABLED=true` ; emails dès que `RESEND_API_KEY` est dans `api.env` ; documents si `DOCUMENTS_ENABLED=true` |
| `wallet.`, `partner.`, `admin.coverview.ch` | `apps` si `COMPOSE_PROFILES=apps`, sinon `www` → 302 vers `https://coverview.ch/` |
| anciens sous-domaines (`intelligence.`, préproduction) | `www` → 302 vers `https://coverview.ch/` |

## Construire une version

Pour le site public de production uniquement, ajouter `--build-arg PUBLIC_SEARCH_INDEXING=true` à chaque reconstruction de www. Le build par défaut est fermé. Publier aussi la version correspondante du fichier `www.Caddyfile` monté par Compose. Vérifier [les contrôles SEO](../../apps/www/README.md#indexation-et-bots) avant et après la bascule.

Produire une archive du commit de livraison avec `git archive`. Sur un moteur Linux amd64, extraire les sources dans un dossier vide et y construire les images suivantes. Remplacer `<sha>` par le commit court et renseigner les paramètres publics indiqués ci-dessous avant la construction.

```bash
sudo docker build -f deploy/docker/api.Dockerfile -t ghcr.io/smartin281092/coverview-astra-api:<sha> .
sudo docker build -f deploy/docker/apps.Dockerfile --build-arg VITE_API_URL=https://api.coverview.ch -t ghcr.io/smartin281092/coverview-astra-apps:<sha> .
sudo docker build -f deploy/docker/www.Dockerfile --build-arg PUBLIC_API_URL=https://api.coverview.ch -t ghcr.io/smartin281092/coverview-astra-www:<sha> .
```

Comptes ouverts, le site est construit avec les demandes et les liens de Wallet : ajouter `--build-arg PUBLIC_REQUESTS_ENABLED=true --build-arg PUBLIC_WALLET_URL=https://wallet.coverview.ch`.

Exporter les images testées avec `docker image save --platform=linux/amd64`. Comparer les sommes SHA-256 avant et après le transfert SSH authentifié, puis charger les images avec `sudo docker load`. Vérifier les identifiants et les étiquettes. Conserver les images précédentes.

## Secrets

La configuration de production reste sur le VPS. Le titulaire gère les secrets via une session SSH authentifiée. Ne jamais les afficher, les versionner ni les inclure dans les images. Conserver les valeurs actives lors d’une livraison. Pour une première installation, générer le secret de session sur le serveur avec 32 octets aléatoires encodés en base64.

Clés attendues : `WORKOS_API_KEY`, `WORKOS_CLIENT_ID`, `RESEND_API_KEY`. Une clé modifiée se remplace en éditant `api.env` ; `docker compose up -d` relance l’API avec les nouvelles valeurs.

## Base de données

- **Migrations** : `sudo docker compose run --rm -e MIGRATIONS_APPROVED=<nombre> api node dist/migrate.js`.
  - `<nombre>` est le nombre exact de fichiers `apps/api/drizzle/*.sql` de la version ; toute autre valeur est refusée.
  - Commande réservée aux runtimes déployés ; la maintenance locale garde sa garde de boucle locale.
- **Données santé (publiques)** : tables `health_*`, importées et vérifiées par la voie officielle sur une base locale, transférées en données seules :

```bash
pg_dump --data-only -Fc -t 'health_*' -T health_recommendation_commands -T health_recommendation_reviews -T health_recommendation_versions
sudo docker compose exec -T postgres pg_restore -U coverview -d coverview --data-only --disable-triggers --single-transaction < health.dump
```

- **Sauvegarde avant migration.** Dans un répertoire réservé à root sous `/var/backups/coverview-astra` (0700, fichiers 0600), sauvegarder la base avec `pg_dump -Fc`, Redis, les documents, la configuration privée et les références exactes des images. Vérifier les sommes de contrôle. Tester la restauration et les migrations sur une instance PostgreSQL éphémère sans réseau. Prévoir la copie chiffrée hors fournisseur selon les autorisations d’export. Consigner séparément les copies réellement faites.

## Mettre en ligne et vérifier

1. Comparer le journal Drizzle actif avec le préfixe des migrations de la livraison, dates et empreintes comprises. Vérifier les trois étiquettes dans une copie de `compose.override.yml` et `RELEASE` dans une copie de `.env`. La valeur de `RELEASE` seule ne change pas les images fixées. Comparer la configuration effective sans afficher les secrets.
2. Exécuter les migrations avec l’image API candidate. Vérifier le journal final et installer les deux fichiers validés. Conserver les volumes externes, les services de stockage et les réseaux.
3. Depuis `/opt/coverview-astra`, utiliser `sudo docker compose up -d --no-build --no-deps --pull never --wait --wait-timeout 145 api`, puis la même commande pour `apps www`. Contrôler les images et l’état des sept services.

- `https://coverview.ch/` répond 200 et sert l’accueil complet. Le comparateur reste accessible depuis le pied de page.

- `https://api.coverview.ch/health` répond `{"status":"ready"}`.
- Pré-vol de `https://api.coverview.ch/api/public/h3/contact` depuis `https://horizon3.finance` : 204 avec cette origine.
- Un ancien sous-domaine répond 302 vers `https://coverview.ch/`.
- HSTS présent ; parcours du comparateur dans un navigateur : localité, comparaison, fiche d’un modèle.

## Ouvrir les comptes et les surfaces

Quand `WORKOS_API_KEY`, `WORKOS_CLIENT_ID` et `AUTH_SESSION_SECRET` sont dans `api.env` :

1. WorkOS (environnement Production) : redirection `https://api.coverview.ch/auth/callback` ; Authenticator actif ; emails Magic Auth envoyés par WorkOS.
2. `.env` : `AUTH_ENABLED=true` et `COMPOSE_PROFILES=apps` ; site reconstruit avec les demandes ; `sudo docker compose up -d`.
3. Contrôles : connexion depuis Wallet, Partner et Admin ; retour sur chaque surface ; `https://api.coverview.ch/health` prêt.
4. Premier administrateur : après sa première connexion, attribution explicite et tracée de `administration.access` ([procédure](../../apps/api/src/modules/identity/README.md#procédure-opérateur-dhabilitation-administrative)), puis Authenticator inscrit par le titulaire depuis `/authenticator`.

## Documents

Depuis le 21 octobre 2026 ([plan](../../roadmap/plans/documents-production-2026-10-21.plan.md)), le profil `documents` ajoute `minio` (réseau interne seul, ni console ni port publié) et `clamav` (réseau interne et `egress` pour ses signatures). L’API chiffre chaque original (AES-256-GCM) avant de l’écrire dans MinIO.

1. **Secrets**, générés sur le serveur et jamais affichés : `minio.env` (racine MinIO, [exemple](minio.env.example)), puis dans `api.env` `DOCUMENT_S3_ACCESS_KEY`, `DOCUMENT_S3_SECRET_KEY` et `DOCUMENT_STORAGE_KEY` (`openssl rand -base64 32`), en 0600.
2. **Copie de secours de `DOCUMENT_STORAGE_KEY`**, chiffrée `age` pour le titulaire, hors serveur. Sans elle, les originaux sont illisibles.
3. `.env` : `COMPOSE_PROFILES=apps,documents`, puis `sudo docker compose up -d`. `clamav` devient sain une fois ses signatures téléchargées (quelques minutes).
4. **Bucket et utilisateur** dans MinIO, avec le `mc` de son image (build Chainguard, MinIO ne publiant plus d’image ; mise à jour = nouveau digest) : `mc mb root/coverview-documents`, politique `coverview-api` limitée à ce bucket (`ListBucket`, `GetBucketLocation`, `GetBucketPolicy`, `GetBucketVersioning`, puis `GetObject`, `PutObject` et `DeleteObject` sur ses objets), utilisateur de l’API rattaché. Contrôles : aucun accès anonyme, aucun versioning ; écriture, lecture et suppression permises dans le bucket ; liste des buckets et création refusées.
5. **Clé OpenAI** : saisie par le titulaire ; la lecture automatique exige le DPA d’OpenAI (LLM-06).
6. `.env` : `DOCUMENTS_ENABLED=true`, puis `sudo docker compose up -d`. Contrôles : `GET /documents/identity-attachment` répond 401 sans session ; dépôt réel depuis Wallet.

**Sauvegarde des originaux.** Vérifier les montages réels avant toute copie. Depuis la migration du VPS, les volumes externes utilisés pour MinIO et Redis sont `coverview-astra_minio-live-01` et `coverview-astra_redis-live-01`. La clé de chiffrement doit rester séparée de l’archive des originaux.

## Retour arrière

Restaurer les versions précédentes de `.env` et `compose.override.yml` protégées avant la bascule. Vérifier les images effectives et relancer uniquement les services applicatifs avec `sudo docker compose up -d --no-deps --no-build --pull never --wait --wait-timeout 145 api apps www`. Refaire les contrôles publics. Conserver le schéma compatible et les données. Voir les [versions exactes de repli pour Nitro](../../roadmap/evidence/nitro-2026-12-24.md).

## Formulaires publics — 26 novembre 2026

Accueil, contact, LSA45, résiliation LAMal avec annuaire et PDF à faire signer publiés. Migrations 0085–0088 additives (89 au total), PUBLIC_LSA45_ENABLED et SHARED_PDF_ENABLED actifs dans api.env ; propriétaire et destinataire sebastien@coverview.ch. Rubrique Démarches commune bureau/mobile. La préparation de PDF exige le compte responsable ; la signature du lien partagé ne demande pas de compte.

Sauvegarde avant publication : /var/backups/coverview-astra/20261126-before-7823f27, base et documents, configuration privée. Restauration isolée et migration à 89 vérifiées. Copie chiffrée hors serveur NON exécutée : validation automatique refuse cette exportation sans autorisation spécifique ; question utilisateur en attente. Les sauvegardes historiques hors serveur ne remplacent pas cette copie actuelle.

Retour arrière prépublication : restaurer .env, api.env et www.Caddyfile depuis ce dossier, puis docker compose up -d --no-deps --wait api apps www. Ne pas effacer les tables additives ni les archives reçues. [Preuves](../../roadmap/evidence/publication-forms-2026-11-26.md).

## Comparateur des complémentaires et zone de signature — 2 décembre 2026

Release b528c54 (API, apps, www) puis www 13eade9. Migration 0089 additive (90 au total). Les tables `supplementary_catalogs` et `supplementary_premiums` se chargent comme les données santé : import CLI sur une base locale migrée (`supplementary.import.ts`), `pg_dump --data-only -Fc -t supplementary_catalogs -t supplementary_premiums`, puis `pg_restore --data-only --single-transaction` dans le conteneur `postgres`. Un nouveau relevé crée un nouveau catalogue servi automatiquement (relu toutes les 30 s), sans purge des anciens.

Sauvegarde : /var/backups/coverview-astra/20261202T1720Z-before-b528c54 (base, documents, configuration). Retour arrière et preuves : [release-2026-12-02](../../roadmap/evidence/release-2026-12-02.md).
