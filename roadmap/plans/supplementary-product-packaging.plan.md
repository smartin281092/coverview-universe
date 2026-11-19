# Packs des complémentaires santé — 19 novembre 2026

Mandat utilisateur explicite : créer les images de tous les produits LCA, dans le style des packs de base, avec accessoires adaptés aux prestations. Autorisation d’exécution acquise par la demande et PROG-23. Branche `codex/supplementary-product-packs` ; aucun push ni déploiement.

## Périmètre et méthode

- Catalogue source : `data/supplementary-insurance/2027/products.json`, 190 clés produits, 12 assureurs, 15 catégories. Les variantes tarifaires ne créent pas de nouveaux produits.
- Un pack généré avec imagegen intégré par clé, nom commercial traçable, identité et palette des actifs existants. Même coffret en perspective, facettes ton sur ton, fond blanc et ombres studio que la base.
- Choisir deux ou trois objets selon les tags réels et la catégorie ; traiter explicitement options futures, capitaux, assistance domestique, PMA et protections enfant. Ne pas suggérer une prestation exclue, un prix, un rendement ou une disponibilité commerciale.
- Conserver PNG générés et provenance dans le workspace ; WebP 768 px prêts à consommer dans `packages/ui/src/supplementary-products/` avec manifeste, prompts, nom complet et accessoires. Ne pas modifier les données consolidées ni inventer une interface LCA.
- Audit indépendant borné permis par CDX-05 ; une seule exécution propriétaire des actifs et du code.

## Critères de livraison

- 190/190 clés associées à un WebP distinct ; noms, assureurs et catégories rapprochés exactement du catalogue (V2).
- Décodage, dimensions et SHA-256 contrôlés sur tous les fichiers ; aucune dépendance ajoutée (V2).
- Revue visuelle de toutes les images par planches, correction des erreurs de marque, de texte ou d’accessoires ; observations secondaires consignées (V3).
- Aperçu HTML local du catalogue, filtrable par marque/catégorie ; manifeste et prompts reproductibles. Aucune publication ni intégration commerciale implicite.

## Journal

- Inventaire vérifié : 190 produits. Audit des objets et des 12 logos terminé ; exceptions reportées dans les spécifications de génération.
- Premier visuel : Assura Natura généré et inspecté, composition et texte conformes.
- Sous-titres précisés selon la nature de la couverture : 39 candidats corrigés, 46 médicaux conservés et 105 produits restants créés. Erreur transitoire HOSPITAL EXTRA récupérée par nouvelle génération, inspectée individuellement.
- Terminé et vérifié : 190/190 WebP distincts, 12 assureurs, 15 catégories, 7 271 920 octets. Toutes les images revues : six planches de 46 conservés, dix-huit planches de 143 nouveaux/corrigés, puis HOSPITAL EXTRA en grand.
- Manifeste et validation complète passés : correspondance catalogue, dimensions, poids, SHA-256, décodage et contenu distinct. Galerie et filtres testés en navigateur, bureau et mobile 390 × 844 ; 190 URL WebP servies correctement. Scripts contrôlés avec Node, ESLint et Prettier.
- Actifs, prompts et aperçu dans `packages/ui/src/supplementary-products/` ; [preuves et limites](../evidence/supplementary-product-packaging.md). Aucun consommateur applicatif modifié, aucune dépendance, aucun push/déploiement.

Session : Codex, famille GPT-6 ; variante et effort non observables.
