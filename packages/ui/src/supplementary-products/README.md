# Packs des assurances complémentaires

190 visuels conceptuels pour les 190 clés du [catalogue consolidé 2027](../../../../data/supplementary-insurance/2027/README.md), couvrant 12 assureurs et 15 catégories. Le périmètre inclut les assurances connexes présentes dans ce catalogue : voyage, protection juridique, capitaux et indemnités. Aucun produit supplémentaire n’est inventé.

## Consultation et utilisation

Ouvrir [la galerie](index.html) ou [la vue d’ensemble des 12 assureurs](overview.jpg), ou lancer depuis la racine :

```powershell
node scripts/supplementary-packaging-gallery.mjs --serve
```

Puis consulter `http://127.0.0.1:4319`. Recherche par nom, assureur ou clé ; filtres assureur et catégorie ; clic sur une image pour le WebP complet.

Chaque image porte le nom `<product.key>.webp` et mesure 768 × 768 px. Le [manifeste](manifest.json) associe la clé, le nom source complet, le titre affiché, le sous-titre, les accessoires, les dimensions, le poids et le SHA-256. Certains noms très longs sont abrégés sur le coffret ; leur nom complet reste dans le manifeste et la galerie. Les images sont importables depuis Astro ou une application, sans nouvelle dépendance.

Depuis le 21 novembre 2026, `@coverview/ui/supplementary-product-images` fournit `supplementaryProductImage(productKey)`. Le comparateur WWW utilise le composant commun `ProductImage` dans les cards du catalogue, les fiches, les lignes du tableau et le sélecteur de comparaison. Les miniatures de 64 px sont à gauche des noms ; les listes chargent les images à la demande. Sans actif correspondant, aucun pack d’un autre produit n’est attribué. [Vérifications de l’intégration](../../../../roadmap/evidence/supplementary-product-images.md).

## Direction visuelle et provenance

Génération avec l’outil intégré `image_gen`, un appel par image, selon les [prompts conservés](prompts.json). Référence de composition : [pack Assura de base](../health-products/hfm_2027_1542.webp). Logos et palettes : actifs existants dans `apps/www/src/assets/`. Coffret debout en perspective, facettes ton sur ton, fond blanc, ombres studio et petits objets à droite, dans leurs couleurs naturelles.

Les accessoires découlent des catégories et tags documentés : lit et bracelet pour l’hospitalisation, dent et miroir pour le dentaire, globe et avion pour le voyage, balance pour le juridique, calendrier et pièces pour les indemnités. Les exceptions sont explicites dans les prompts : dossier/calendrier pour les options futures, maison et repas pour l’assistance à domicile, cœur/dossier pour le désir d’enfant, casque pour l’accident enfant. Les sous-titres distinguent les couvertures médicales des protections financières, juridiques et de voyage.

Ce sont des illustrations de présentation, pas des emballages officiels ni une représentation contractuelle des prestations. Les objets ne prouvent pas une couverture. Aucun prix, montant de prestation ou rendement n’est ajouté. Les marques appartiennent à leurs titulaires.

Les PNG générés et les fiches de travail sont conservés localement sous `.preview/supplementary-packaging/` (ignoré par Git). Sharp assure uniquement le redimensionnement et la compression WebP qualité 88 ; il ne dessine ni ne remplace le contenu généré. Les sources de référence et les prompts versionnés permettent de relancer la création, sans garantir un résultat pixel pour pixel identique.

## Vérification

Les [preuves de livraison](../../../../roadmap/evidence/supplementary-product-packaging.md) consignent la couverture, la revue visuelle et les contrôles. Le générateur de manifeste exige une revue passée par image, les métadonnées conformes au catalogue, 190 fichiers distincts et décodables, ainsi que des dimensions et empreintes valides :

```powershell
node scripts/supplementary-packaging-assets.mjs validate
node scripts/supplementary-packaging-gallery.mjs
```

`validate` contrôle les actifs versionnés et ne dépend pas des fichiers de travail ignorés. `prepare` reconstruit les spécifications depuis les données et les logos ; il ne génère aucune image. `record <key> <png>` enregistre un résultat de l’outil intégré dans le workspace et crée le WebP. Une régénération exige une nouvelle revue visuelle avant de reconstruire le manifeste avec `manifest`.
