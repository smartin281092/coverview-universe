# Image sociale CoverView — 2 décembre 2026

Plan : [social-share](../plans/social-share-2026-12-02.plan.md). Source et prompt final : [ImageGen](../../assets/social/README.md).

## Vérifié avant publication

- Image créée avec l’outil intégré ImageGen, à partir du favicon utilisateur. Inspection du résultat et du JPEG final : logo blanc, texte exact « coverview » et « Advanced Insurance Solutions », fond discret bleu nuit/violet, pas d’élément parasite.
- Source PNG 1733×908 conservée ; JPEG de diffusion 1200×630, 35 839 octets. Encodage web uniquement via Sharp déjà présent dans le dépôt ; aucune dépendance ajoutée. Second passage ImageGen : réduction du groupe central pour conserver le logo et le nom dans un recadrage carré centré.
- Layout commun : nouvelle URL absolue HTTPS versionnée ; Open Graph et Twitter, type MIME, dimensions, alternatives textuelles. Aucun changement visuel des pages ou du header.
- Build Astro réussi ; vérification Astro : zéro erreur, cinq hints historiques. `check-www.mjs` réussi : 50 pages HTML, 18 miroirs, zéro orphelin, budgets conservés.

## Publication et limites

Vérification HTTPS et publication encore à exécuter. Les contrôles user-agent vérifieront l’accès des robots et les métadonnées, pas le rendu réel de WhatsApp ni l’invalidation de son cache. Aucun message réseau social envoyé.
