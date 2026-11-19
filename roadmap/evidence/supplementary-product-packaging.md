# Packs des complémentaires — livraison du 19 novembre 2026

Demande utilisateur : créer les images de tous les produits complémentaires, dans le style de la base, avec objets adaptés aux prestations. [Plan et journal](../plans/supplementary-product-packaging.plan.md). Branche `codex/supplementary-product-packs`. Tâche de création d’actifs hors backlog, sans modification d’un contrat public (PROG-19) ; plan de travail conservé pour la reprise du lot long. Session Codex, famille GPT-6 ; variante et effort non observables.

## Résultat — vérifié

[190 WebP](../../packages/ui/src/supplementary-products/README.md), 768 × 768 px, un par clé des 190 produits du catalogue consolidé 2027. Aucun fichier manquant, aucun doublon de contenu. 12 assureurs et 15 catégories. Total des images : **7 271 920 octets** ; entre 29 616 et 46 986 octets par image. [Galerie filtrable](../../packages/ui/src/supplementary-products/index.html), [vue d’ensemble](../../packages/ui/src/supplementary-products/overview.jpg), [manifeste nominatif et empreintes](../../packages/ui/src/supplementary-products/manifest.json), [prompts](../../packages/ui/src/supplementary-products/prompts.json).

| Assureur      | Images / produits |
| ------------- | ----------------: |
| Assura        |           21 / 21 |
| Atupri        |           12 / 12 |
| AXA           |           13 / 13 |
| CONCORDIA     |             9 / 9 |
| CSS           |           20 / 20 |
| Groupe Mutuel |           22 / 22 |
| Helsana       |           18 / 18 |
| KPT           |           14 / 14 |
| Sanitas       |           17 / 17 |
| SWICA         |           11 / 11 |
| Sympany       |           12 / 12 |
| Visana        |           21 / 21 |

## Génération et revue — vérifiées

Outil intégré `image_gen`, un appel distinct par visuel. Références : coffret Assura de base et logo de l’assureur issu des actifs existants. Les sources PNG sont copiées dans le workspace, sous `.preview/supplementary-packaging/sources/`, et les WebP prêts à consommer sont versionnés. Sharp n’effectue que compression et redimensionnement. Aucune dépendance ajoutée.

Les catégories et tags documentés déterminent les objets ; les exceptions contrôlées couvrent notamment Sicuranta/Hospital Upgrade (option future), KidsProtect/Teddy (protection financière enfant), Acrobat (accident enfant), Désir d’enfant (PMA), ProVista light (décès accident), assistance Visana (aide domestique), médecine alternative et soins dentaires avec ou sans orthodontie.

La première passe employait un sous-titre médical uniforme. 39 candidats ont été régénérés pour distinguer voyage, juridique, capital, indemnités, contrats combinés et autres protections. Les 46 visuels médicaux déjà conformes ont été conservés ; les 105 produits restants ont été créés avec les spécifications corrigées. Une erreur transitoire pour Helsana HOSPITAL EXTRA a été résolue par une nouvelle génération avec le même outil, puis une inspection individuelle.

Revue finale complète de **190/190 images** : 46 images sur six planches `kept-*`, 143 sur dix-huit planches `phase2-*`, puis HOSPITAL EXTRA en grand. Toutes les planches et leur liste de clés sont conservées dans `.preview/supplementary-packaging/`. Contrôles : titre principal, identité, palette, composition, cadrage, objets et sous-titre de couverture. Aucun rejet final. La forme de certains petits boucliers et modèles anatomiques varie ; les images restent conceptuelles. Les logos générés ne sont pas certifiés identiques au pixel près aux logos vectoriels sources.

## Oracles passés

- **V2, actifs** : `node scripts/supplementary-packaging-assets.mjs manifest`, puis `validate`. Le validateur utilise les fichiers versionnés, sans dépendre des fiches de travail ignorées : catalogue et SHA source, clé/assureur/nom/catégorie/titre/sous-titre/accessoires, revue passée, dimensions, poids, SHA-256, décodage complet de chaque WebP, absence de fichiers supplémentaires et de contenus dupliqués. Résultat : 190 attendus, 190 présents, zéro manquant.
- **V0, scripts** : vérification syntaxique Node et ESLint ciblé sur les deux scripts ; formatage Prettier des scripts et de la documentation ajoutée.
- **V2, livraison locale** : les 190 URL WebP du serveur de galerie retournent HTTP 200, le type `image/webp` et le nombre d’octets attendu.
- **V3, aperçu réel** : navigateur local à `http://127.0.0.1:4319`. 190 cartes ; filtre KPT : 14 ; KPT + catégorie Autre : 3 ; recherche Teddy : 1 ; recherche absente : 0 ; effacement : 190. Correction du singulier du compteur et nouveau contrôle. Aucune erreur console observée. Rendu bureau et mobile 390 × 844 inspectés, sans débordement horizontal ; focus clavier visible. Captures : `.preview/supplementary-packaging/gallery-desktop.png` et `gallery-mobile.png`. Viewport temporaire réinitialisé.

Pas de build global ni de nouveau test unitaire : aucun consommateur applicatif, module métier ou dépendance n’a changé ; les oracles ciblent les fichiers livrés et leur consultation réelle.

## Limites et périmètre

Le catalogue inclut des produits connexes à la maladie complémentaire (voyage, juridique, capitaux, indemnités). Les noms complets et les catégories d’origine restent traçables ; certains titres très longs sont abrégés sur les coffrets. Les objets ne constituent pas une preuve de couverture et les données métier ne sont pas modifiées. Les prompts ne garantissent pas une reproduction déterministe.

Actifs prêts à importer ; aucune intégration à une interface LCA ni publication effectuée. Aucun changement serveur, migration, permission, rôle, événement, room, job, configuration ou variable d’environnement. Aucun push ni déploiement. Le fichier préexistant `.claude/launch.json` reste hors du commit.
