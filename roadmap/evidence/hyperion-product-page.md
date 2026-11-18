# Page produit Hyperion — livraison du 4 novembre 2026

Mandat : demande de l’utilisateur du 4 novembre 2026 (page produit « à la Décathlon » pour Hyperion, 3e pilier à stratégie CoverView porté par Liechtenstein Life). [Plan et décisions H-1 à H-12](../plans/hyperion-product-page.plan.md). Session réelle : Claude Code, Claude Fable 5.1, effort max.

## Ledger

| Élément | Statut | Oracle et portée |
| --- | --- | --- |
| Page `/hyperion-3e-pilier` : galerie, bloc d’achat, avantages, fiche technique, performances, simulateur, captures, avis, FAQ, commande | Vérifié | Astro Check (121 fichiers, 0 erreur, 0 avertissement), build (46 pages), `check-www` réussi : 45 pages, 0 orpheline, FAQ HTML = JSON-LD, liens et ancres contrôlés |
| Moteur Hyperion : rendements nets, taux annualisé, projection, retenues, Monte Carlo reproductible | Vérifié | 10 tests Vitest (`hyperion-model.test.ts`) : 19,04 % brut 2016 – 2025 et 18,00 % net 2016 – 2026 retrouvés (valeurs horizon3), récurrence mensuelle indépendante, quantiles, masse de probabilité = 1, graine reproductible |
| Données Hyperion (série 2016 – 2026, frais, prime de risque, retenues) | Fait non vérifié indépendamment | Copiées de horizon3 `b96fad6` ; statut d’origine conservé : 2016 – 2025 « données initiales du comparateur, non revérifiées », 2026 « communiqué » ; aucune vérification auprès de Liechtenstein Life |
| « Top 1 % des 3e piliers sur plus de 140’000 contrats, 4e année consécutive », classement 2026 (bmpartners) | Fait non vérifié | Déclarations de l’utilisateur et du dépôt bmpartners `bba0848`, affichées avec attribution ; aucun document de Liechtenstein Life consulté |
| Commande : dialogue, validation, envoi, reprise idempotente, succès, erreurs | Vérifié (transport simulé, contrat réel) | Playwright bureau et mobile : erreurs de champs affichées, puis commande acceptée par un serveur local de substitution qui valide le corps avec `horizon3ContactSchema` du paquet contracts (`source: "coverview"`, `productId: 0`, `strategyId: "prosperity"`, `company: "Liechtenstein Life"`, 500 CHF par mois, 1992, capital initial `null`) et répond comme la route ; référence affichée. **L’API réelle n’a pas été exercée** : pas de Docker dans la session, donc ni Postgres ni Testcontainers |
| API : `source` élargi à `coverview`, CORS de la route étendu à `AUTH_WWW_ORIGIN`, textes du Lead et de l’avis par site d’origine, gabarit `horizon3-request-v3` | Vérifié V0 · fait non vérifié V2 | `tsc` contracts, api-client et api sans erreur ; ESLint sans erreur. Le test d’intégration `partner-intake.test.ts` (nouveau cas coverview, version v3) n’a pas pu tourner : Testcontainers exige Docker, absent ici — à exécuter en CI ou en local |
| Simulateur : paramètres partagés entre le bloc d’achat et le simulateur, projection et Monte Carlo recalculés | Vérifié | Playwright : 300 → 500 CHF dans le bloc d’achat change le capital du simulateur (2’172’620 → 3’621’284 CHF à 31 ans) ; bascule mensuel/annuel convertit 500 → 6’000 ; distribution calculée dans le worker (médiane 4’013’204 CHF, projection au 54,3e percentile à 500 CHF/mois) |
| Dialogues : détail des performances, avis, hypothèses, captures ; Échap ferme et rend le focus | Vérifié | Playwright : les quatre dialogues s’ouvrent et se ferment à Échap ; dialogue de commande fermé par Échap |
| Avis Google : marquee, pause au survol, au focus et au bouton, lecture complète en dialogue | Vérifié | Playwright : `data-paused` bascule ; dix avis à sujets prévoyance / 3e pilier / investissement / assurance-vie, verbatim ; dates relatives périmées retirées |
| Rendu bureau 1440 px et mobile 390 px, sans débordement horizontal | Vérifié | Captures des sections après défilement réel ; `scrollWidth` = `innerWidth` sur les deux largeurs ; console sans erreur ni avertissement après chargement complet |
| Budget JavaScript, LCP, CLS | Vérifié | `check-www` : 99’479 octets gzip chargés (plafond 102’400), LCP synthétique local 280 ms, CLS 0,0002 ; marge faible sur le budget, le worker Monte Carlo n’est chargé qu’à la visibilité du simulateur |
| Illustration : coffret SVG dans le concept des packagings maladie, liasse, pièces, chandeliers | Vérifié visuellement (revue de l’agent) | Captures bureau et mobile ; logo d’abord absent des trois dépôts (emplacement réservé, nom en texte brut, aucun logo inventé), puis **fourni par l’utilisateur le jour même** et posé sur le coffret, dans le héros et à la clôture |
| Logo Hyperion : original conservé, vectorisation | Vérifié | PNG 1254 × 1254 copié sans retouche (SHA-256 `00438d0c…`), `logo.svg` reconstruit depuis la géométrie mesurée dans les pixels ; recouvrement avec l’original 95,2 % (Jaccard), écarts limités à des bandes de 1 à 3 px sur les bords (anticrénelage, original 568 × 560 px non carré) ; paramètres dans `provenance.json` |
| Maillage : à la une du menu Comparateur, Explorer, section stratégie de l’accueil | Vérifié | `check-www` : page atteinte depuis l’accueil ; lint ciblé |
| Préférence de réduction des mouvements | Fait non vérifié sur un OS réglé ainsi | Branches CSS et `data-motion="paused"` relues ; marquee et dégradé du CTA immobiles sous `prefers-reduced-motion` |

## Premier retour du 4 novembre 2026 (H-13 à H-16)

| Élément | Statut | Oracle et portée |
| --- | --- | --- |
| CTA « Découvrir Hyperion » dans le héros de l’accueil, vers la page produit | Vérifié | Build et `check-www` (lien local compté, page atteinte) ; capture du héros de l’accueil |
| Bouton shader du comparateur sur les quatre CTA de la page (achat, simulateur, envoi de commande, clôture) | Vérifié V1 · rendu WebGL fait non vérifié en headless | `HealthGradient` dans chaque bouton, îlot `HyperionOrderCta` déclaré dans l’oracle ; le dialogue de commande s’ouvre depuis la clôture. La scène WebGL ne s’est pas chargée dans Chromium headless (serveur de développement : dépendance en cours d’optimisation ; oracle : `deferredDecorationGzipBytes` à 0), le fond statique du bouton s’affiche alors, comme sur le comparateur |
| Budget JavaScript du gabarit | Vérifié | `check-www` : 100’803 octets gzip chargés hors décoration différée (plafond 102’400), LCP 244 ms, CLS 0 ; les chunks `HealthShaderScene` et `three.module` sont déclarés décoration différée de cette seule page (G-08, H-14) |
| Card « 2026, année en cours » en tête, fond sombre BM Partners, chevrons verts montants, pixels scintillants ; alternance dark / clair sur les indicateurs, les résultats clients et la tuile médiane du Monte Carlo ; chevrons sur la tuile du héros | Vérifié visuellement | Captures bureau après défilement. Les pixels sont ceux de la page d’offre du Wallet (`PixelField`), d’abord remplacés à tort par des carrés CSS puis repris à l’identique après la précision de l’utilisateur : composant déplacé dans `@coverview/ui/pixel-field`, importé par Wallet et par le site ; immobile sous `prefers-reduced-motion`, en pause hors écran |
| « Composez votre Hyperion » en 18 px ; logo en exposant du titre (0,36 em) | Vérifié visuellement | Capture du héros |
| Types, lint, build | Vérifié | Astro Check (0 erreur), ESLint, build (46 pages) |
| Pixels du Wallet partagés : `PixelField` déplacé dans `@coverview/ui/pixel-field` (fonction `mountPixelField` + élément React), Wallet et site l’importent ; canvas peints sur les cards sombres et la tuile médiane | Vérifié | `tsc` packages/ui et apps/client, Astro Check, ESLint, `boundaries` (seuls les sept fichiers et l’export dupliqué antérieurs restent) ; sur le build servi : quatre canvas `data-pixel-field` dimensionnés, un canvas dans la tuile médiane, console sans erreur ; captures `px-kpi` et `px-mc` |
| Budget JavaScript après ce retour | Vérifié | Avec le canvas et le troisième îlot, la page atteignait 102’232 octets gzip (plafond 102’400). Trois réductions, sans changement visible : textes des îlots sortis de la page (`hyperion-ui.ts`), dialogue de commande et ses textes (`hyperion-order.ts`) chargés à la première ouverture puis gardés montés, Monte Carlo (`hyperion-monte-carlo.ts`) chargé avec le simulateur seulement. `check-www` mesure désormais 99’724 octets gzip (plafond 102’400) octets gzip hors décoration différée |

## Observations de la revue navigateur

- Le serveur de développement affiche « Invalid hook call » au rendu serveur de **toutes** les pages (accueil compris), avant cette livraison : non introduit ici, à examiner à part (G-07). Aucun avertissement dans le navigateur.
- Les captures d’éléments Playwright montrent parfois le lien « Aller au contenu » : artefact de capture des éléments fixes (sonde : le lien reste à −100 px et n’a pas le focus).
- Les plages centrales de la distribution portent par construction 15 % et 10 % (déciles) : la lecture utile est dans les bornes en francs, comme sur horizon3.
- Contrôles de dépôt : `lint:docs` et `test:tooling` (51 tests) passent ; `check:roadmap` échoue déjà à HEAD (`roadmap/backlog.yaml` périmé par rapport aux sources, inchangé ici) et `knip` signale sept fichiers inutilisés et un export dupliqué antérieurs à cette livraison (G-07, non corrigés) ; les exports inutilisés des nouveaux modules ont été retirés. dependency-cruiser émet pour `hyperion-reviews.ts` le même avertissement d’orphelin que pour les autres contenus importés seulement par des fichiers Astro.

## Outillage et adaptations (G-08)

`scripts/check-www.mjs` déclare la nouvelle route parmi les gabarits mesurés et ses scripts attendus (`HyperionBuy@load`, `HyperionSimulator@visible`, module `HyperionPage`). Aucun seuil modifié. Le JSON-LD de la page se limite à `WebPage`, `BreadcrumbList` et `FAQPage`, l’oracle refusant `Product`, `Offer`, `Review` et `AggregateRating`.

Dérogation déclarée : le CTA n’emprunte pas le shader WebGL des CTA du comparateur (préférence du 24 octobre) mais un dégradé CSS animé aux mêmes couleurs, parce que la page est mesurée par `check-www` et que three.js dépasserait le budget JavaScript du gabarit (MKT-06, DOIT).

## Périmètre et limites

Applications modifiées : `www` (page, contenu, composants, styles, navigation, oracle), `api` et `contracts` (source `coverview`, CORS, textes par origine, gabarit v3, test), documentation (README www, règles de la commande, plan, ledger, mémoire). Aucune dépendance ajoutée, aucune migration, aucune table, permission, room, job ni variable d’environnement nouvelle ; `AUTH_WWW_ORIGIN` existante doit porter l’origine publique du site (compose de production : `SITE_ORIGIN`). Aucun déploiement ; aucune commande réelle envoyée.

Reste à faire : exécuter `partner-intake.test.ts` avec Docker ; après déploiement, passer une commande de test depuis la page et vérifier le Lead et l’avis interne. L’illustration photoréaliste a été choisie et intégrée le 18 novembre 2026, ci-dessous.

## Pack noir et platine — 18 novembre 2026

Mandat explicite : intégrer le dernier visuel validé et proposer une direction plus proche d’Awesomic. Voie rapide PROG-19 : remplacement de présentation dans WWW, sans nouvelle slice ni modification des calculs ou du parcours de commande. Session : Codex, famille GPT-6 ; variante et effort non observables.

| Élément | Statut | Oracle et portée |
| --- | --- | --- |
| Pack principal et miniature | Vérifié | `HyperionIllustration.astro` sert la variante noire/platine via `astro:assets` en WebP responsive. Source PNG 1254 × 1254 ; variantes optimisées de 54 à 1254 px, de 1 à 83 Ko. Image principale prioritaire, miniature différée et décorative ; texte alternatif éditorial externalisé. |
| Types, lint et build | Vérifié | Astro Check : 175 fichiers, 0 erreur, 0 avertissement, 3 hints existants ; ESLint ciblé réussi ; build de production de 47 pages réussi. Avertissement Vite existant sur la taille de certains chunks. |
| Contrôles WWW | Vérifié | `node scripts/check-www.mjs` : statut `passed`, 46 pages HTML, 0 orpheline. Hyperion : JS chargé 100745 octets gzip / budget 102400, LCP synthétique 144 ms, CLS 0, lien d’évitement valide. Mesure locale sans throttling, aucune affirmation de performance terrain. |
| Rendu et galerie | Vérifié | Navigateur sur build de production, bureau 1280 × 720 et mobile 390 × 844 : image et miniature chargées, proportions carrées, aucun débordement horizontal ; changement coffret → rendements → coffret fonctionnel. Captures locales `.preview/hyperion-pack/desktop.jpg` et `mobile.jpg`. |
| Publication et commande | Fait non vérifié | Aucun déploiement ni envoi de commande. Recette visuelle anonyme locale seulement. |

Le lanceur global `pnpm` local échoue avant exécution (cible interne introuvable). Les mêmes commandes Astro et ESLint ont été exécutées avec Node depuis les paquets déjà installés, sans changement d’environnement persistant ni de dépendance. Le serveur de développement a également produit des erreurs React (`Invalid hook call`, `_jsxDEV is not a function`) ; le premier message était déjà signalé dans ce ledger. Recette effectuée sur la prévisualisation du build de production, où le bloc d’achat est présent. Aucune correction React hors périmètre.

### Analyse de design et propositions

Référence consultée le 18 novembre 2026 : [accueil Awesomic](https://www.awesomic.com/), observé dans le navigateur. Grandes scènes arrondies, titre ample, grands espaces, panneaux illustrés où une idée domine à la fois. Analyse de la page Hyperion actuelle : structure de fiche produit avec galerie à gauche et résumé/configurateur à droite, six cartes d’avantages homogènes, fiche technique puis cartes de performances et simulateur. Sur mobile à 390 px, titre à environ 635 px du haut et premier bouton « Commander Hyperion » vers 1868 px : le parcours commence longtemps par le visuel puis les paramètres.

Propositions, non implémentées :

- Direction recommandée : grandes surfaces claires et arrondies, pack noir/platine comme point d’ancrage ; palette graphite et gris perle, couleurs naturelles des accessoires préservées.
- Hero plus éditorial : promesse ample et courte, pack sans double cadre, action primaire immédiatement visible ; conserver le configurateur complet sur sa surface dédiée ou dans la section simulateur.
- Mobile : titre, promesse et action avant le pack ; galerie secondaire plus discrète.
- Avantages : regrouper la présentation dans trois grandes scènes illustrées (gestion active, horizon long terme, accompagnement), à contenu constant et avec détails en dialogue selon FRONT-14.
- Performances : donner la priorité à un vrai graphique historique, accompagné d’un indicateur principal ; conserver année, frais, sources et limites visibles, avec détail accessible dans le dialogue existant.
- Preuves : un témoignage principal et quelques avis lisibles, captures conservées dans leur dialogue ; animations plus calmes et respect du mouvement réduit.

Aucun ajout de dépendance, test unitaire, migration, permission, donnée métier, événement, room, job ou variable d’environnement. Aucun changement des montants, des rendements ou des règles de simulation.
