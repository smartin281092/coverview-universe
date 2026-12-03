# Image sociale CoverView — 2 décembre 2026

Plan : [social-share](../plans/social-share-2026-12-02.plan.md). Source et prompt final : [ImageGen](../../assets/social/README.md).

## Vérifié avant publication

- Image créée avec l’outil intégré ImageGen, à partir du favicon utilisateur. Inspection du résultat et du JPEG final : logo blanc, texte exact « coverview » et « Advanced Insurance Solutions », fond discret bleu nuit/violet, pas d’élément parasite.
- Source PNG 1733×908 conservée ; JPEG de diffusion 1200×630, 35 839 octets. Encodage web uniquement via Sharp déjà présent dans le dépôt ; aucune dépendance ajoutée. Second passage ImageGen : réduction du groupe central pour conserver le logo et le nom dans un recadrage carré centré.
- Layout commun : nouvelle URL absolue HTTPS versionnée ; Open Graph et Twitter, type MIME, dimensions, alternatives textuelles. Aucun changement visuel des pages ou du header.
- Build Astro réussi ; vérification Astro : zéro erreur, cinq hints historiques. `check-www.mjs` réussi : 50 pages HTML, 18 miroirs, zéro orphelin, budgets conservés.

## Publication et limites

Vérification HTTPS et publication encore à exécuter. Les contrôles user-agent vérifieront l’accès des robots et les métadonnées, pas le rendu réel de WhatsApp ni l’invalidation de son cache. Aucun message réseau social envoyé.

## Actualisation de la base avant activation

Le site est passé de eec5f4a à 1177035 pendant la construction. L’assertion de version de la procédure d’activation a refusé la publication avant toute mutation. Intégration de 1177035 dans la branche de livraison pour conserver le changement PDF déjà actif ; API non reconstruite. Le diff final par rapport au site actif reste limité aux sept fichiers de l’aperçu social. Aucun des deux premiers candidats construits n’a été activé.

Contrôle du cadrage final : groupe blanc principal entre les colonnes 351 et 854 du JPEG ; le carré centré couvre 285 à 915, donc logo et nom restent à l’intérieur. Le fichier final mesure 35 839 octets, SHA-256 c3a4804e6551b44fe98a39399ccb53c147fef3e10fc933cca8f2eb0730c88492. Les 51 fichiers HTML générés, dont la 404, déclarent la même URL, le même format et les alternatives textuelles.

## Livraison vérifiée

- Site public activé en version 1f8681d ; sept services sains. API 1177035 et apps eec5f4a conservées : identités des images et des conteneurs identiques avant/après, aucun redémarrage applicatif. Aucun changement de base, de DNS ou du proxy partagé.
- Build et check-www repassés après intégration de la version PDF active. Source d’image seule ajoutée aux assets ; aucune dépendance ni JavaScript de page supplémentaire.
- URL publique : https://coverview.ch/og/coverview-social-nebula-2026-12.jpg. GET HTTPS anonyme réussi avec WhatsApp/2.0, facebookexternalhit/1.1 et Twitterbot/1.0 : page 200 avec nouvelle og:image, image 200 image/jpeg, 35 839 octets et SHA-256 strictement identique au build local.
- Sauvegarde de configuration /var/backups/coverview-astra/20261202-before-social-1f8681d/release.env. Ancienne image www:1177035 conservée ; retour arrière limité à www, sans restauration de données.
- Limite : pas d’envoi dans une conversation WhatsApp, pas de contrôle du cache distant ni de promesse de rafraîchissement des anciens messages. Les user-agents prouvent l’accessibilité du contenu, pas l’exécution des applications tierces.

## 3 décembre 2026 — retour à la première version

Choix de l’utilisateur : garder la première version ImageGen (logo plus grand) plutôt que la version réduite. Source remplacée par cette première version (1733 × 908, SHA-256 `5e526816…6d32`).

- Réglage d’encodage retrouvé et vérifié : Sharp `resize(1200, 630)` puis `jpeg({ quality: 94, mozjpeg: true })` redonne exactement le JPEG du 2 décembre (SHA-256 `c3a4804e…8492`) depuis sa source.
- Nouveau JPEG 1200 × 630, 44 490 octets, SHA-256 `083883440cbbea3894154cff208d5271f0456df7571927aa07a0635de18d94a0`, publié sous une nouvelle URL versionnée `/og/coverview-social-nebula-2026-12-03.jpg`. Un réseau qui a mis en cache l’ancienne image ne la réutilise donc pas pour la nouvelle URL. L’ancien JPEG est retiré du site.
- Cadrage : groupe blanc entre les colonnes 258 et 948 (contre 349 à 856 pour la version réduite). Le carré centré couvre 285 à 915 : environ 27 px rognés à gauche (emblème) et 33 px à droite (fin du mot et de la signature) dans un aperçu carré. Conséquence acceptée par l’utilisateur.
- Build et `check-www` réussis avant publication : 55 pages, 0 orphelin, budgets conservés ; 54 pages HTML déclarent la nouvelle URL, aucune l’ancienne.
- Publication du site seul en `9669c2d`, construit sur le serveur depuis `git archive` (SHA-256 `07796939…a6e9`, identique en local et sur le serveur), avec les mêmes paramètres de build que la version en ligne. Seuls changent l’image de partage et les balises `og:image`/`twitter:image` de 54 pages ; les 733 autres fichiers servis sont identiques à ceux de `f76518d`. API et apps réétiquetées `9669c2d` sans redémarrage (identifiants des conteneurs inchangés), `RELEASE=9669c2d`, sept services sains.
- Vérifié en ligne : WhatsApp, facebookexternalhit, LinkedInBot et Twitterbot reçoivent la nouvelle `og:image`, puis l’image en 200 `image/jpeg`, 44 490 octets, SHA-256 identique au fichier du dépôt. L’ancienne URL répond 404. Accueil, `/faire-signer`, `/signer-document` et le comparateur en 200 ; `/health` prêt.
- Retour arrière : `release-f76518d.env` dans `/var/backups/coverview-astra/20261203-before-9669c2d`, puis `docker compose up -d --no-deps --wait www`.
- Non vérifié : l’aperçu réel dans les applications. Un lien déjà partagé garde l’ancienne vignette ; LinkedIn et Facebook peuvent garder la page en cache jusqu’à une nouvelle lecture (Post Inspector, outil de débogage du partage).
