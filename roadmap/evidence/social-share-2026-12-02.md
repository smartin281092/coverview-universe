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
