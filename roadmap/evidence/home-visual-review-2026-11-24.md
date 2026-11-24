# Accueil — revue visuelle du 24 novembre 2026

Mandat utilisateur : améliorer les alignements, espaces et lisibilité de l’accueil. [Plan](../plans/home-visual-review-2026-11-24.plan.md). Worktree existant codex/contact-lsa45, base 26bceaf ; checkout principal et autres travaux préservés. Session principale, aucun sous-agent, modèle/effort non observables.

## Vérifié

- **Présentation V3** : seconde ligne du hero désormais claire ; voile renforcé et pixels atténués. Texte, boutons, lien alternatif et assurances alignés ; header sur la même grille dès 390 px. À 320 px, marge de header de 14 px pour conserver ses contrôles, contenu de 16 px. Suppression de la colonne vide du hero tablette. Boutons principaux de stratégie, Wallet et fin de page harmonisés avec le style arrondi choisi.
- **Lecture V3** : rythme de sections de 96/80/64 px, gouttières régularisées, introductions alignées au début des titres. Légendes et notes utiles à 12 px, textes de listes à 15 px, FAQ à 17 px. Rapport retraite redressé ; titres équilibrés et espaces insécables avant la ponctuation française. Le contenu et les hypothèses métier restent identiques.
- **Deuxième passe V3** : les captures ont révélé une ponctuation isolée et des champs décalés lorsque leur label occupe deux lignes. Ponctuation corrigée et hauteur de labels harmonisée dans les deux simulateurs mobiles. Captures des douze sections relues ; aucune prétention de validation utilisateur.
- **Responsive V3** : Chrome à 320, 390, 680, 768, 820, 960, 1024, 1440 et 1920 px : aucun débordement horizontal, tous les contrôles du header dans le viewport, abscisse identique du H1 et du bouton principal. Alignement des curseurs d’épargne et champs d’inflation contrôlé à 390 px.
- **Interactions V3** : modifier 300 en 500 CHF/mois actualise le total investi à 180 000 CHF ; dialogues hypothèses et résultats accessibles et fermables par Échap ; focus restauré, FAQ ouvrable, pause/reprise et préférence de mouvement réduit conservées. Zéro erreur navigateur. Aucun appel aux parcours de soumission ou à une API externe.
- **Contraste V3 borné** : texte masqué uniquement pour capturer son fond, trois images du fond en mouvement à 1440 px, luminance calculée sur les rectangles de texte. Minimum observé 5,28:1 pour le titre, 6,32:1 pour le paragraphe, 5,34:1 pour l’intitulé et 6,70:1 pour les assurances. Échantillonnage local, pas une certification de toute la page ni de toutes les images possibles de l’animation.
- **V0/V1** : lint du contenu modifié, typecheck www, build Astro et check:www passent. 47 pages HTML, 18 miroirs, zéro page orpheline, budget initial de l’accueil 99 070 octets gzip. Mesures synthétiques locales ; pas de RUM ni promesse de performance terrain. Diff sans erreur.

## Reproduction et limites

Aperçu : http://127.0.0.1:4153/. Scripts de recette locale et captures before/after/final : D:/Projects/coverview-astra/.preview/home-review, capture-home-review.mjs et verify-home-review.mjs dans le dossier .preview parent. Les captures par section masquent uniquement le header sticky pour éviter qu’il se superpose au cliché complet ; les captures hero conservent le header réel. Rapports build/check dans .preview/home-visual-build.log et home-visual-check.json du worktree.

Changement limité à www et documentation ; aucun contrat/API, droit, événement, job, room, donnée stockée, migration, variable d’environnement ou nouvelle dépendance. Aucun test unitaire ajouté pour ces retouches CSS ; contrôle par le navigateur réel. Aucune mise en ligne, aucun push. Les gates globaux préexistants du [ledger Contact/LSA45](contact-lsa45-2026-11-24.md) ne sont pas présentés comme résolus. Pas de nouveau candidat mémoire métier ; backlog lié à cette preuve sans clôturer S-011.

Suite préparée : intégration et mise en ligne avec le reste de la branche sur demande, après résolution des gates existants. Réglages de session courants, aucune autre tâche lancée.

## Retouche de l’encadré demandée sur capture

- **Vérifié V3** : trait violet remplacé par un bleu ardoise `#7c8ea6`, avec extrémités arrondies et retrait vertical. Fond bleu-gris discret, angles de 12 px, espaces intérieurs de 16/20/24 px et largeur alignée sur celle du paragraphe voisin. Texte à 14 px, interligne 1,75, contenu identique. Une seule occurrence de ce traitement à trait vertical dans les styles de l’accueil ; pas de changement des autres notes.
- **Vérifié V3** : Chrome aux largeurs 320, 390, 820 et 1440 px, aucun débordement de page ou d’encadré. Contraste calculé du texte sur son fond opaque : 6,09:1. Captures de l’encadré et de la section sur ordinateur/mobile relues ; `.preview/verify-callout.mjs`, `home-review/callout-*.png` et `callout-verification.json` dans le checkout principal.
- **Vérifié V0/V1** : Prettier CSS et build Astro passent (48 pages). Journal `.preview/callout-build.log` dans le worktree. Retouche limitée à la présentation, aucune dépendance, aucun nouveau test unitaire ; aperçu local, sans déploiement.

- **Ajustement vérifié V3** : trait épaissi de 2 à 3 px à la demande de l’utilisateur ; largeur calculée de 3 px confirmée dans Chrome à 390 et 1440 px. Diff sans erreur.

## Fonds neutres — nuances de gris

- **Vérifié V3** : surfaces de l’accueil regroupées en gris clair `#f7f7f7`, gris doux `#f1f1f1`, fond en retrait `#ebebeb` et anthracite `#232323`. Halos, voile animé du hero et fond de secours CSS neutralisés. Boutons, couleurs des données, carte Wallet et trait ardoise de 3 px conservés. Les styles de preuve partagés utilisent des valeurs de repli pour les autres pages.
- **Vérifié V3** : couleurs de fond et dégradés calculés neutres dans Chrome à 390/1440 px ; captures de sections produites sur ordinateur/mobile, vues hero à 320/390/820/1440 px, aucun débordement. Relecture visuelle des surfaces principales. Pause/reprise des animations fonctionnelles, aucun changement de comportement.
- **Correction de contraste vérifiée V3** : la première mesure a trouvé 3,91:1 dans une zone claire du petit intitulé sur mobile. Voile gris renforcé ; après correction, minimum observé de 5,79:1 sur les rectangles des textes du hero, trois images de l’animation à 390 et 1440 px. Encadré : 6,12:1. Échantillonnage local conservateur, aucune certification globale. Scripts `.preview/verify-gray-backgrounds.mjs` et `.preview/measure-gray-contrast.py` ; captures/mesures `home-review/gray-*` dans le checkout principal.
- **Vérifié V0/V1** : formatage des styles et plan, build Astro (48 pages), diff sans erreur. Journal `.preview/gray-backgrounds-build.log` du worktree. CSS et documentation uniquement, aucune dépendance, aucun test unitaire ajouté, aucune donnée modifiée ni mise en ligne.
