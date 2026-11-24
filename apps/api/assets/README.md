# Source LSA 45

`lsa45.pdf` est l’original fourni par l’utilisateur, retrouvé le 24 novembre 2026 dans
`G:/Documents/COVERVIEW Documents/lsa45-coverview.pdf`. Son empreinte et sa version font
autorité dans le contrat `public-lsa45`. Deux pages A4, aucun champ AcroForm. Ne pas
remplacer ce fichier sous la même version lorsqu’une signature existe.

`lsa45-font.ttf` est une décompression de la police Lausanne 400 déjà fournie au projet,
sans changement des glyphes. Elle est intégrée entièrement dans le PDF : le sous-ensemble
WOFF2 essayé ne rendait pas ses glyphes dans Poppler. Provenance/licence de la police :
[UI](../../../packages/ui/README.md). Aucun téléchargement de fonte supplémentaire.

`python scripts/prepare-lsa45-assets.py` régénère les images publiques, le texte accessible,
la copie publique du PDF et la police. Les dépendances Python/Poppler servent uniquement
à cette préparation ; les fichiers résultants sont versionnés. `build.mjs` copie les
assets dans le bundle de production. La génération signée revérifie l’empreinte source.
