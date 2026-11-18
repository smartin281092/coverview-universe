# Logo Hyperion

## Pack produit

`hyperion-product-pack.png` : première variante conceptuelle générée le 18 novembre 2026 avec l’outil intégré imagegen, dans le style photographique des packs d’assurance maladie de base. Coffret indigo, logo Hyperion blanc, pièces, billets et graphique de portefeuille. Prompt, références et contrôle visuel dans `hyperion-product-pack.prompt.json` ; variante de référence conservée.

La variante `hyperion-product-pack-platinum.png` reprend cette composition avec une finition argent platine brossé et un marquage graphite, inspirés de la palette Revolut Ultra. Générée le 18 novembre 2026 ; prompt et références dans `hyperion-product-pack-platinum.prompt.json`. La version indigo est conservée.

La variante `hyperion-product-pack-black-platinum.png` utilise un coffret noir/graphite et un marquage platine. Les pièces dorées et les billets colorés reprennent la V1 ; la plaque présente des chandelles vertes et rouges. Générée le 18 novembre 2026 ; prompt et références dans `hyperion-product-pack-black-platinum.prompt.json`. Variante choisie par l’utilisateur et intégrée le même jour à la galerie principale et à sa miniature via `HyperionIllustration.astro` : WebP responsive généré par Astro, dimensions réservées, chargement prioritaire du visuel principal et différé de la miniature.

## Logo

- `hyperion-logo-original.png` : le logo fourni par l’utilisateur le 4 novembre 2026 (PNG 1254 × 1254, noir sur blanc), copié sans retouche ; empreinte et pièce jointe d’origine dans `provenance.json`.
- `logo.svg` : sa vectorisation, dessinée à partir de la géométrie mesurée pixel par pixel dans l’original : quatre crochets à pans coupés à 45° (demi-côté 282, trait 57, pan coupé 117, demi-ouverture 69) et un astérisque de quatre barres de 300 × 50 à 45° les unes des autres, dans un repère centré ; idéalisation symétrique (l’original mesure 568 × 560 px). Recouvrement avec l’original : 95,2 % (indice de Jaccard), les écarts se limitant à des bandes de 1 à 3 px sur les bords, dues à l’anticrénelage et à l’asymétrie de l’original. Un seul `path` sans attribut de remplissage : la couleur vient de la CSS quand il est inliné.

`components/hyperion/hyperion-logo.ts` lit ce SVG au build ; `HyperionLogo.astro` l’inline (héros, clôture). Le pack raster reprend ce symbole dans son marquage platine. Ne pas modifier `logo.svg` à la main : remesurer depuis l’original et consigner les nouveaux paramètres ici.
