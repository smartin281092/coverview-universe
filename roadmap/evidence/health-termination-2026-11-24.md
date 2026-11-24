# Lettre LAMal — ledger du 24 novembre 2026

Mandat direct : créer un parcours similaire au LSA 45, avec renseignements de la lettre,
signature et téléchargement par le client. [Plan et sources](../plans/health-termination-2026-11-24.plan.md).
Branche `codex/contact-lsa45`, worktree `D:/Projects/coverview-contact-lsa45`.
Le checkout principal et son WIP préexistant sont préservés. Aucun push ou déploiement.

## Livraison

| Élément                                                                                                     | Statut  | Preuve / portée                                                                                                                                                                                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Page `/resiliation-assurance-maladie` et accès dans Comparateur                                             | vérifié | Build Astro : 49 pages ; contrôle HTML : 48 pages hors 404, aucun orphelin ni lien local cassé.                                                                                                                                                      |
| Introduction, nom complet, coordonnées, assureur/adresse, numéro d’assuré, échéance, relecture et signature | vérifié | Parcours complet du build compilé dans Chrome, 1440×1000, 390×844 tactile, 768×1024 au clavier.                                                                                                                                                      |
| Validation des champs et de l’échéance                                                                      | vérifié | Trois tests de contrat : contrôles et longueur, date future / juin conditionnel, signature bornée et consentement ; erreurs réellement déclenchées dans le formulaire.                                                                               |
| Signature souris, tactile et clavier ; effacement                                                           | vérifié | Tracés réellement saisis via souris, événements tactiles Chrome et touches ; effacement observé dans le SVG puis nouvelle signature.                                                                                                                 |
| Correction après génération                                                                                 | vérifié | Retour aux informations, nom modifié, nouvelle lettre ; pad vide et relecture décochée, ancien PDF invalidé.                                                                                                                                         |
| Traitement, erreurs et reprise                                                                              | vérifié | Échec du chargement de la police provoqué : données et tracé conservés, retry réussi ; animation CSS `lsa-orbit` observée pendant la préparation.                                                                                                    |
| PDF téléchargeable sans API                                                                                 | vérifié | Trois téléchargements effectifs via lien Blob du build, fichiers d’environ 48 ko ; aucun POST ni URL contenant les valeurs de test dans les requêtes observées.                                                                                      |
| Document, dates et signature                                                                                | vérifié | pypdf : une page A4, identité accentuée, numéro d’assuré, lieu/date, 31 décembre 2027 et 30 juin 2027 selon parcours, complémentaires inchangées. Poppler puis inspection visuelle du PDF réellement téléchargé.                                     |
| Champs longs et glyphes                                                                                     | vérifié | PDF généré avec limites maximales de nom, adresses, email, numéro et lieu : une page, pas de collision/clipping. Caractères absents de la fonte : erreur explicite.                                                                                  |
| Petits écrans / paysage                                                                                     | vérifié | 320×568 et 844×390 : absence de débordement horizontal, bouton accessible ; pad dans le flux sous 600 px de hauteur. Padding de lecture ajusté à la hauteur réelle de l’îlot aux autres formats.                                                     |
| Confidentialité                                                                                             | vérifié | Données uniquement en état React, pas de persistance ou transmission ajoutée. `ph-no-capture` sur tout le parcours, classe de blocage constatée dans le SDK PostHog installé pour autocapture et replay, protégeant aussi le SVG après consentement. |
| Accessibilité / contenu statique                                                                            | vérifié | Labels, focus au changement d’étape, erreurs annoncées, signature clavier, contexte de test avec mouvement réduit ; introduction rendue dans le HTML et lien officiel sans JS.                                                                       |
| Performance                                                                                                 | vérifié | Page ajoutée aux représentants de `check:www` : 100 413 octets gzip initiaux / limite 102 400, LCP synthétique 80 ms, CLS 0,001, skip-link passé. Mesures locales, pas de RUM ni garantie sur appareil réel.                                         |

## Contrôles et corrections

- **Vérifié** : `astro build --root apps/www`, `tsc --noEmit` pour www, contracts et api-client,
  ESLint ciblé, Prettier ciblé, trois tests Vitest et `node scripts/check-www.mjs` passent.
- **Vérifié** : dependency-cruiser, zéro erreur / six avertissements préexistants. Knip garde
  dix fichiers inutilisés et le double export de `partner.ts`, tous préexistants et hors
  périmètre ; l’export superflu ajouté à `letter.ts` a été retiré. Le contrôle global Knip
  n’est donc pas annoncé vert.
- **Vérifié** : dépendances `@cantoo/pdf-lib`, `fontkit` et types associés réutilisées pour www.
  Même versions verrouillées, licence MIT, aucune nouvelle version ou transitive ; installation
  offline, lockfile modifié par pnpm sur les seuls importers www. Génération PDF et police
  chargées à la demande, validation et pad différés jusqu’à leurs étapes. DEP-01/G-16.
- **Vérifié** : fonte Lausanne déjà fournie au projet, copie destinée au bundle public,
  empreinte identique à `apps/api/assets/lsa45-font.ttf`. Les ligatures fi/fl produisaient
  une mauvaise extraction et des espaces ; ligatures optionnelles désactivées puis nouveau
  rendu et extraction contrôlés. Texte identique entre aperçu et PDF via `letterContent`.
- **Vérifié** : serveur de développement du seul port 4153 relancé après cache Vite périmé
  (504) lié aux imports ajoutés. Le formulaire s’hydrate et répond ; compilation et parcours
  final vérifiés séparément sur serveur HTTP statique du build.
- **Vérifié** : page d’accueil, couleur du header et grand bandeau bleu préservés ; seul
  ajout au contenu du menu Comparateur. Aucun changement au LSA 45 ou aux services API.

Artefacts locaux non versionnés : `.preview/termination-{build,www-check,boundaries,knip}.log`
dans le worktree ; captures, PDF ordinaires et cas longs dans
`D:/Projects/coverview-astra/.preview/termination-qa/`. Scripts de vérification locaux
`verify-termination.mjs`, `verify-termination-pdf.mjs`, `measure-termination.mjs` dans le
répertoire `.preview` du checkout principal. Les identités utilisées sont fictives et
aucune lettre n’a été transmise à un assureur.

## Limites produit explicites

- **Vérifié — périmètre** : modèle pour une personne majeure agissant pour elle-même,
  adresse suisse, assurance de base uniquement ; résiliation ordinaire annuelle ou en juin
  sous les conditions affichées. Pas de cas exceptionnel, mineur ou lettre familiale.
- **Fait non vérifié à l’extérieur** : l’acceptation par l’assureur du PDF signé ou du canal
  email n’est pas garantie. Le client choisit le destinataire exact, respecte la réception
  dans les délais, envoie lui-même et demande confirmation ; ces étapes sont affichées.
- **Vérifié — périmètre** : aucun archivage Wallet, notification administrative ou envoi
  automatique ajouté ; le mandat de cette lettre demande le téléchargement par le client.
- **Non vérifié** : Safari/iOS réel, téléphone physique, réception d’un assureur, déploiement.
  Les contrôles tactiles reposent sur Chrome avec viewport et événements tactiles.
