# Wallet Nitro · intégration dans apps/client

Demande directe du propriétaire le 23 décembre 2026, branche codex/accueil-nitro-wallet. La production, les notifications vers des tiers et les données de clients réels restent hors du mandat de développement. Référence visuelle conservée hors du produit, SHA256 b1fea1f4edad091273cc32f231cb15d3805e28052e47dbcc611eaa641ea1fc07.

## Parcours et dépendances

1. Accueil par profil, liste et grille, création de proches et d’entités, saisie et import, détail. Garder les URL d’activation, les autorisations et le périmètre des sessions existantes.
2. Dossiers durables Wallet ↔ Admin par compte et par profil, motif, police, pièce et historique. Le conseiller peut attribuer, répondre et clôturer. Le client peut lire et relancer.
3. Profil par section, documents, mandat, notice LSA 45, offres et suivi, avec les contrats réels. Une ouverture de notice ne vaut jamais signature.
4. Afficher les garanties et projections uniquement depuis des données identifiées. Éviter toute valeur de démonstration dans les composants livrés.
5. Comparer la surface utile du Wallet et les captures, tester les interactions sur base locale et vérifier les applications hôtes.

## Contrôles

- G-02, G-03, G-09, G-10, DATA-07. Migration additive, clés étrangères, validation Zod, accès par session, désaccord de révision et rejeu. Refuser une demande avec le profil ou la pièce d’un autre compte.
- G-06, G-18. Distinguer les oracles locaux des services réels. Les demandes de conseil ne sont pas des attestations de transmission à une compagnie.
- G-12, G-13. Reprendre les pages historiques lorsque les services restent nécessaires et conserver un retour de configuration jusqu’à la recette de production.
- G-17, PROG-23. Périmètre confirmé dans la demande de finalisation directe. Aucun changement sur main. Vérifier le diff et la tête distante avant écriture sans forçage.

## Critères de livraison

Tester le profil actif et l’isolation, la soumission concurrente, la réponse via une seconde session, le rechargement, les signatures obsolètes, les états sans données et les variantes étroites. Relever séparément les différences visuelles, les parcours incomplets, la provenance des données et les vérifications externes nécessaires.

## État du lot du 23 décembre

Le client connecté démarre sur le portefeuille. La fiche d’un contrat accepte les données de la police et les compléments publiés par un conseiller. Les liens spécialisés vers une pièce, une offre détaillée, les actions et les réglages de sécurité conservent leurs écrans métier existants. Les demandes d’offre et de sinistre créent des dossiers chez CoverView. Un envoi à une compagnie demande encore l’intervention du conseiller.

Les profils, les contrats et les échanges restent séparés par compte et par personne. Les écritures du Wallet utilisent la clé de commande et les révisions ou l’empreinte de la fiche. Les compléments d’assurance et de prévoyance sont saisis sur la fiche Admin du profil concerné, avec une source. Aucun rendement, frais ou numéro de dépannage n’est prérempli à partir de la maquette. L’évaluation des doublons signale les libellés communs à vérifier.

## Intégration dans un environnement de recette

1. Sauvegarder la base, vérifier le journal Drizzle de la cible et les dépendances du monorepo. Partir d’une base migrée jusqu’à 0085 ou vérifier les migrations déjà appliquées. Utiliser la procédure de migration du dépôt, avec les migrations 0086_wallet_nitro et 0087_wallet_records dans cet ordre. La seconde étend aussi la contrainte sur les signatures. Préserver les reçus existants.
2. Déployer d’abord l’API avec l’authentification active et les origines Wallet et Admin de la cible. Activer le service documentaire si les imports sont attendus. Lorsque celui-ci est désactivé, les contrats manuels et les échanges restent accessibles. Les trois réglages WALLET_NITRO_API, VITE_WALLET_INBOX et VITE_WALLET_NITRO sont actifs par défaut. Les deux derniers se définissent à la compilation.
3. Déployer l’Admin puis le client ensemble sur la même révision. Dans l’Admin, vérifier la file des demandes, les droits du conseiller, l’accès à une pièce autorisée et les notifications de signature. Les fils ouverts se mettent à jour par interrogation périodique. Aucun envoi externe automatique par courriel ou notification mobile n’est ajouté.
4. Ouvrir deux sessions de test avec deux titulaires distincts et une troisième session conseiller. Créer un proche, changer de profil puis recharger. Vérifier la saisie et la modification de police, le refus d’une modification obsolète, une offre et un sinistre avec photo. Attendre la validation documentaire, répondre dans l’Admin et contrôler la lecture, les pièces et la clôture dans le bon profil.
5. Lire puis signer indépendamment le mandat et la LSA 45. Vérifier que l’ouverture seule laisse l’action en attente. Vérifier les deux PDF et le statut dans les notifications. Sur une solution 3a et une 3b, saisir des relevés en CHF, frais et rendements annuels sourcés, modifier l’horizon et l’inflation, puis vérifier le cumul. Répéter avec des données absentes. Contrôler le cas de plusieurs devises sans les additionner.
6. Pour un retour à l’interface précédente, reconstruire le client et l’Admin avec leurs options à false. Désactiver l’API Nitro seulement après retrait de ses consommateurs. Garder les migrations et les données écrites. Éviter de réinstaller un lecteur qui ne connaît pas les reçus information.

## Contrôles réalisés sur données synthétiques

Les essais locaux utilisent les applications du dépôt, Chromium, Fastify et PostgreSQL 17. Les sessions de test et l’entrée des polices extraites sont contrôlées localement. L’environnement ne valide ni le fournisseur d’identité distant, ni le stockage distant, ni les services de compagnies.

- Tests réutilisables dans le dépôt avec la commande ci-dessous. Le test d’intégration standard utilise Testcontainers. La recette locale a exécuté les mêmes assertions avec une instance dédiée et un schéma 0085 reconstruit, puis les deux migrations SQL réelles du lot.
- Contrôles complémentaires par injection HTTP et dans deux contextes Chromium. Création et changement de profil, ajout et modification d’un contrat, question liée à une police, réponse Admin, relance, clôture, sinistre, demande d’offre, reprise des données du signataire, signature et téléchargement du PDF LSA 45, simulation, bilan et échéances.
- Comparaison stricte de cinq états sur trois largeurs. Même viewport utile, police et profil de test, barre d’outils de la démo masquée. Nombre de pixels différents sur le rendu complet, sans seuil de tolérance.

```sh
pnpm --filter api exec vitest run src/modules/document-intelligence/wallet-projection.test.ts src/platform/wallet-nitro.test.ts
```

| État | 320 × 652 | 390 × 796 | 430 × 884 |
| --- | ---: | ---: | ---: |
| Contrats en liste | 0 | 38 | 0 |
| Contrats en grille | 2 | 3 | 3 |
| Nouveau | 0 | 0 | 0 |
| Profil et compte | 0 | 0 | 0 |
| Créer un profil | 1 083 | 1 083 | 1 083 |

Sur la création de profil, le pied de page a changé volontairement. L’avertissement de suppression au rechargement de la démo serait faux pour la version persistante. Les autres écrans et les appareils physiques restent à comparer en recette. Toute validation de mise en production doit tenir compte de ces limites.

## Suite locale · connexion, sélecteurs et fiches

1. Reprendre l’identité visuelle Nitro pour l’état déconnecté en conservant l’URL de connexion et la reprise des parcours spécialisés.
2. Unifier les sélecteurs du Wallet dans un panneau bas inspiré de « Que souhaitez-vous faire ? ». Garder les valeurs de formulaire, les choix indisponibles, la navigation au clavier et le retour du focus.
3. Étendre Nitro aux liens directs document et offre et à la comparaison. Conserver les contrôles d’accès, les actions métier, les états de chargement et la sélection de profil. La démo guide la présentation, les informations viennent des services du Wallet.
4. Vérifier les types et le rendu local sur données synthétiques, y compris les écrans étroits et le retour aux listes. Aucun changement en production.

### Journal de livraison locale

**Vérifié en navigateur sur données synthétiques.** La référence HTML partagée correspond à l’empreinte du plan. Dans `apps/client`, la page de connexion présente l’identité Nitro et conserve la destination de connexion du Wallet. Vérification sur ordinateur et en vue mobile, jusqu’à 320 × 652. Le panneau de choix accepte le clic, les flèches, Début, Fin et Entrée. Échap ferme le sélecteur imbriqué et rend le focus sans fermer la correction de catégorie. Le formulaire de contrat affiche les nouvelles valeurs de thème, devise et périodicité.

**Vérifié en navigateur sur données synthétiques.** Documents ouvre la fiche avec accès à l’original, aux informations et aux corrections. Suivi → Offres permet de comparer deux offres admissibles de la même demande, de changer de proposition quand il y en a trois, d’ouvrir A ou B puis de retrouver la paire. Le tableau étendu avec conditions, exclusions et pages sources occupe 294 px sur 320 px, sans débordement. Une fiche ouverte à froid attend désormais la bonne route. Le retour vers Suivi rétablit la liste des offres.

**Vérifié par les contrôles du dépôt.** TypeScript, compilation Vite et 29 tests Vitest du client passent, dont trois nouveaux tests de routage dans `features/nitro/routes.test.ts`. Vite signale des fichiers de plus de 500 ko. ESLint relève 182 erreurs sur des lignes préexistantes de Wallet, Pension et Profile. Aucune erreur sur les nouvelles lignes. La vérification des écarts Git passe.

**Vérifié sur le périmètre du changement.** Le client conserve les droits du profil, les règles métier des offres et la configuration existante. La paire de comparaison figure dans l’URL. Aucun changement de serveur, de rôle, d’évènement, de canal temps réel ou de tâche asynchrone. Aucune migration, variable, dépendance ou dérogation ajoutée. Les données temporaires de contrôle ne font pas partie du produit. Aucun dossier réel modifié, aucune demande envoyée, aucune publication.

**Fait, non vérifié en conditions réelles.** Restent la connexion WorkOS complète, la lecture d’un véritable PDF, l’enregistrement d’une correction, la transmission d’un choix et les appareils physiques. Pour une prochaine recette distincte, prévoir un compte de test avec deux offres revues, une police PDF et un profil géré, puis contrôler ces parcours sur iOS et Android.

### Illustrations des offres

Réutiliser l’objet et le disque coloré des contrats du Wallet selon la catégorie de la demande. Remplacer le fichier générique dans Suivi → Offres, la fiche et les panneaux de choix du comparatif. Vérifier les sept catégories, le cadrage mobile et les liens de navigation sans modifier de dossier.

**Vérifié.** Dans le Wallet local, les lignes véhicule, ménage et santé affichent l’illustration du contrat avec son fond. Contrôle à 390 et 320 px avec ouverture des fiches véhicule et ménage, du sélecteur des offres véhicule et retour aux contrats. Les sept associations de catégorie disposent de leurs deux fichiers WebP. TypeScript, Vite et les 29 tests existants du client passent. Les alertes de taille de Vite et les erreurs ESLint de Wallet et components sur des lignes inchangées subsistent. Changement visuel uniquement dans le client, sans dépendance, configuration, droit, migration ou écriture métier supplémentaire.

**Fait, non vérifié visuellement.** Les quatre autres catégories et le sélecteur du comparatif utilisent le même composant. Les offres locales observées ne proposaient pas de comparaison.

### Garanties par contrat dans Nitro

Pas de question bloquante. Espacer les actions de la fiche, classer les prestations, afficher le détail et préparer les demandes d’ajout ou de modification dans le parcours existant.

- GAR-01. Que vaut une omission de lecture ? Une information inconnue. Conserver les trois rubriques et distinguer les clauses conditionnelles. N’afficher un graphique de répartition que si plusieurs catégories sont renseignées. Motif retenu au point 4 du plan.
- GAR-02. Qui corrige la lecture ? L’Admin seul, par contrat et profil, via le registre versionné existant et son contrôle d’accès. La correction prévaut sur les extraits documentés de la police. Prévoir des intitulés par famille et une saisie libre. Aucun ajout automatique de garanties à partir du type de produit.
- GAR-03. Le client prépare un message lié au contrat et à la prestation. Seule sa validation déclenche la demande de suivi. Une exclusion ne propose aucune action.
- GAR-04. Précisions du propriétaire en cours de réalisation. Afficher les valeurs en retrait sous chaque prestation dans l’aperçu et les garanties, aligner un cercle barré gris sur le libellé de chaque exclusion. Distinguer les champs de valeur du texte intégral, conserver la source et rendre chaque valeur rectifiable dans l’Admin. Vérifier les montants textuels, les tableaux, la suppression volontaire, le rendu étroit et le respect des catégories.
- GAR-05. Les dossiers longs dépassent la limite globale de 16 Kio. Encadrer la publication des clauses et du relevé uniquement sur la route Admin, porter à 200 le nombre de prestations et conserver la validation du contrat partagé.
- GAR-06. Sur l’aperçu, positionner les dates sous « Détails » avant les garanties. Retirer la phrase sur la lecture automatique, conserver la page et la source consultables. Garder l’aperçu sur le port 4111 avec des données fictives pour les essais du propriétaire.

Périmètre de contrôle avec les règles client, API, contrats, LLM, droits et tests du dépôt. Vérifier les sources et la priorité des corrections, les familles, les états sans données, les fiches et les demandes sur données fictives, puis les types et builds. Hors périmètre, tout envoi à un tiers, la relance payante des lectures passées, la publication et les modifications de contrats réels.

### Livraison locale GAR-01 à GAR-06

**Vérifié en navigateur (V3).** Dans le Wallet, ouvrir Véhicule test sur le port 4111. Sous Question et Sinistre, Détails précède les couvertures incluses. La phrase sur la lecture automatique a disparu. Les valeurs figurent en retrait sous leur prestation et dans le panneau de détail avec la page source. Vérification à 1084 × 1261 et 320 × 780, notamment la franchise de 0 CHF. L’onglet Garanties offre le détail et les demandes, compte quatre prestations incluses dont une sous conditions, deux non incluses et deux exclusions avec cercle barré gris sans bouton. La fiche Ménage test ne contient pas de clauses. Le contrat Honda sur le port 4101 n’avait pas de garanties renseignées lors de la vérification. Aucune donnée réelle ajoutée.

**Vérifié en local (V2 et V3).** Dans l’Admin, ouvrir Utilisateurs, puis un profil et Wallet · Garanties et prévoyance. Ajout et retrait de valeurs vérifiés dans l’interface simulée sur le port 4112. Les deux aperçus fictifs sont indépendants. Les tests PostgreSQL isolés vérifient la persistance dans `wallet_records`, la priorité de la correction Admin même vide, la répétition de la même commande, le rejet des versions périmées et l’isolation des profils. Aucun envoi réel. Le client ne peut pas éditer une prestation publiée.

**Vérifié par les contrôles du dépôt.** 87 tests réussis dans 16 fichiers. Les ajouts couvrent les 29 familles, les statuts contradictoires, les tableaux, les unités, la prévoyance, l’accès aux documents et les corrections. Types de l’API, du client, de l’Admin et des contrats partagés validés. Compilations des trois apps réussies. Vite signale des paquets dépassant 500 ko. ESLint signale 217 erreurs dans Wallet, WalletTerms et wallet-nitro.repository sur des lignes déjà présentes avant ces modifications. Vérification des écarts Git passée. Aucun nouvel événement, canal temps réel, traitement, rôle, secret, paramètre, dépendance, dérogation ou migration. Pas de publication.

**Fait, non vérifié sur de vraies polices.** Les formes de texte explicites reconnues dans les transcriptions existantes sont prises en charge. L’exhaustivité sur scans et conditions en mise en page complexe reste à évaluer. L’absence d’un montant ou d’un statut exploitable ne justifie pas de conclure à une absence de couverture.

**Suivi local.** GAR-01 à GAR-06 livrés localement. Artefacts dans Coverage, CoverageValuesEditor, les deux modules wallet-coverage et le README de document-intelligence. La tranche documentaire globale reste ouverte. Session Codex GPT-6, effort non exposé. Aucun candidat mémoire issu d’une question bloquante.

**Brouillon de recette suivante, non exécuté.** Prévoir GPT-6 avec effort élevé. Comparer des polices anonymisées multilingues sur iOS et Android aux clauses affichées, corriger depuis l’Admin de test, puis vérifier la restitution dans un profil géré après rechargement.

### GAR-07 · Présentation des garanties

**Vérifié en local (G-18, V3).** Sur Véhicule test, avec données fictives à 1084 et 320 px, les options non incluses ont un cercle gris avec un moins, leur nom et le bouton Ajouter. Les conditions restent dans la fiche de détail. Chaque exclusion conserve le cercle barré et son bouton d’information ouvre le panneau du bas avec le texte, la source et la page. Les deux exclusions ont été ouvertes, puis fermées par la croix et par Échap. Cette consultation précise GAR-03, sans action d’ajout ou de modification.

**Vérifié sur le client.** Coverage, sa feuille de style et les traductions françaises ont changé. Les 29 tests existants du Wallet, TypeScript, ESLint et Prettier ciblés et la compilation passent. Avertissement Vite de taille de fichiers déjà connu. Aucun changement de données, de rôles, d’événements, de canaux, de tâches, de migrations, de configuration ou de dépendances. Aucune dérogation, aucun test automatisé ajouté. Livraison locale, sans publication. Session Codex GPT-6, effort non exposé. Aucun nouveau candidat mémoire. La prochaine recette prévue reste la vérification sur appareils physiques.

### Livraison Nitro demandée par le propriétaire

- REL-01 (DEL-01, G-13). Versionner le travail Nitro, y compris les pages, le suivi de la carte survolée et les corrections de garanties. Laisser les travaux indépendants de planification et les fichiers de démonstration locaux hors de la livraison. Pousser la branche de fonctionnalité.
- REL-02 (DEL-06). Intégrer la dernière version de main dans un espace isolé. Conserver les migrations de production 0086 à 0089 et placer celles de Nitro à leur suite. Contrôler la chaîne de migrations, les tests de l’API, les builds client, Admin et site, les liens publics et l’absence des fonctions d’édition en production.
- REL-03 (HOST-04 à HOST-06, DEL-07). Confirmer l’identité du serveur désigné, les versions actives et la procédure de retour arrière. Avant migration, sauvegarder et contrôler la restauration. Déployer la version validée, vérifier la santé et les routes publiques, puis noter le résultat réel. Aucune modification DNS, aucun accès à un hôte non identifié.

**REL-01 vérifié.** Les commits 84cd9ba et ce9b49f ont été poussés sur codex/accueil-nitro-wallet. Les maquettes locales de test et les modifications de planification indépendantes sont restées dans leur espace de travail.

**REL-02 vérifié en local.** La branche codex/nitro-release réunit e37cdca et ce9b49f. Les 90 premières migrations de main sont intactes. Les migrations du Wallet deviennent 0090 et 0091. Sur PostgreSQL 18 jetable, le passage de 90 à 92 conserve les 157 tables existantes et la donnée témoin. Une deuxième exécution laisse le journal à 92. Drizzle ne propose aucune migration supplémentaire. Réserver une base distincte pour les anciennes branches ayant déjà appliqué les numéros 0086 et 0087 de Nitro.

Les contrôles de types, les compilations de l’API, de Wallet, d’Admin, de Partner et du site et les 201 tests ciblés passent. Le contrôle du site compte 56 pages et 4 972 liens locaux, sans éditeur livré en production. Les avertissements Vite de taille de fichiers et les erreurs ESLint antérieures restent à traiter. Cette intégration ne change ni les droits, ni les événements, ni les tâches, ni les dépendances. Aucun nouveau test permanent dans le commit de réunion des branches.

**REL-03 déployé le 24 décembre 2026.** Le propriétaire a confirmé la migration. Le guide de récupération de Runiq et la clé d’hôte épinglée ont permis de vérifier la cible. Les trois images du commit ac992df sont actives. Les 92 migrations, les sept services, les 15 contrôles HTTPS et le parcours du comparateur ont été vérifiés. La sauvegarde testée reste sur le VPS après refus de l’export hors serveur. Les versions de repli et les limites de la recette figurent dans le [journal de livraison](../evidence/nitro-2026-12-24.md). La prochaine recette proposée porte sur le retour authentifié de WorkOS dans le Wallet avec un compte de test. Session Codex GPT-6, effort non exposé.

### GAR-08 · Catalogue de garanties du Wallet

Aucune question bloquante. La demande du propriétaire complète GAR-01 à GAR-03. Pour chaque contrat existant ou à venir, compléter la rubrique des couvertures non incluses et expliquer chaque prestation avant de demander son ajout.

- GAR-08a (G-09, G-11). Partager un référentiel français par famille entre le Wallet et l’Admin. Vérifier le vocabulaire auprès d’assureurs suisses. Distinguer les risques, leurs variantes et les garanties regroupées. Les conditions de la police restent prioritaires.
- GAR-08b (G-02, G-03). Calculer les options manquantes à la consultation, même sans relevé. Préserver les termes, montants, pages, exclusions et révisions Admin. Distinguer les suggestions à vérifier des absences confirmées. Ne pas introduire les suggestions dans les analyses de risque ni dans les clauses persistées.
- GAR-08c (FRONT-14, INTL-01). Donner une explication accessible dans le panneau de détail. Le bouton prépare une demande auprès du conseiller pour le bon contrat. Ne jamais envoyer la demande avant confirmation ni modifier une police.
- Vérifications prévues (G-18). Catalogue complet pour chaque thème, variantes de libellés et garanties combinées, prévoyance, cas sans clauses et exclusions. Vérifier les tests ciblés, les types, la compilation et le parcours sur données fictives. Aucune évolution prévue des permissions, des données persistées ou des services tiers.

### Journal de vérification GAR-08 · 28 décembre 2026

**Vérifié localement (V3).** Les 29 familles du Wallet disposent d’un catalogue de 195 intitulés distincts. Les 347 entrées par famille réutilisent certaines prestations. La lecture à l’ouverture de la fiche vaut aussi pour les contrats existants. Aucun retraitement de documents. Les suggestions sont isolées sous « Options à vérifier ». La modification des clauses et la saisie libre restent réservées à l’Admin. Une demande client prépare un brouillon dans le suivi existant. Aucun contrat modifié ni message transmis lors des essais.

**Recette.** Sur les données fictives du port 4111, ouvrir les garanties du véhicule. Vérifier les quatre inclusions, les deux absences renseignées et les deux exclusions. Chercher « objets emportes », lire le détail des effets personnels et vérifier le contrat sélectionné dans le brouillon. Sur le ménage sans relevé, ouvrir les éléments naturels et les comparer aux dégâts d’eau. Sur la fiche temporaire de prévoyance, vérifier que l’exonération et le capital déjà renseignés ne reviennent pas dans la liste, que le décès accidentel reste exclu et que la rente d’invalidité ouvre la demande du bon contrat. Contrôles Playwright en 320, 375 et 390 px. Sur le port 4112, vérifier qu’un ajout dans l’Admin ne sélectionne aucun statut automatiquement.

**Références.** Exemples de risques et d’options de véhicules chez [Helvetia](https://www.helvetia.com/ch/web/fr/personnes-privees/assurance/assurance-voiture.html) et [AXA](https://www.axa.ch/fr/particuliers/offres/vehicules-voyages/assurance-auto.html). Distinction des causes d’un dommage au ménage chez [la Mobilière](https://www.mobiliere.ch/particuliers/habitat-et-propriete/assurance-inventaire-du-menage). Prévoyance et incapacité de gain chez [Swiss Life](https://www.swisslife.ch/fr/particuliers/prevoyance/optimiser-ses-impots/pilier-3a/protection.html) et dans les [conditions AXA](https://www.axa.ch/doc/akfjb#page=4). Autres exemples dans les prestations de [la Suva](https://www.suva.ch/fr-ch/accident/prestations-de-la-suva/prestations-en-especes) et les formules [voyages de Zurich](https://www.zurich.ch/fr/clientele-privee/mobilite-voyages/assurance-voyages). Aucun devis nominatif.

**Vérifié (V0 à V2).** Les 51 tests ciblés passent, dont six nouveaux cas, avec les contrôles étendus à tous les noms et synonymes par famille. Types des contrats partagés, du client, de l’Admin et de l’API, compilation des trois applications, format TS et CSS et comparaison du JSON hors rubrique des garanties validés. ESLint ne signale aucune erreur supplémentaire par rapport à la version de départ. Les 145 diagnostics existants du Wallet et les 27 de WalletTerms persistent. Vite signale toujours des fichiers volumineux. Dans la démo isolée, le favicon et le résumé des actions sont absents. La projection fictive sans année produit un avertissement dans l’aperçu de prévoyance. L’année est obligatoire dans le contrat de l’API.

**Périmètre et limites.** Aucun changement de schéma, migration, dépendance, variable d’environnement, droit, tâche, événement ou canal temps réel. Aucune dérogation nouvelle. L’offre effective dépend de la compagnie, de l’édition et du contrat. Les intitulés libres, notamment dans d’autres langues, ne sont pas tous reconnaissables. Les polices réelles, l’envoi au conseiller et les appareils physiques restent hors de cette vérification. Aucune publication.

**Suivi de la fonctionnalité.** GAR-08a à GAR-08c livrés en local dans le catalogue partagé, Coverage, WalletTerms, la projection des prestations et les tests du module document-intelligence. La recette sur appareils physiques reste ouverte. Session Codex GPT-6, effort non exposé. Aucun nouveau candidat mémoire. Brouillon de la suite pour GPT-6 avec effort élevé, à planifier séparément. Comparer un échantillon anonymisé de polices de plusieurs compagnies et langues, puis relever les formulations non reconnues et les variantes de garanties groupées.

### ENT-01 · Entrée sur les contrats Nitro et édition locale

**Livré le 28 décembre 2026.** GAR-08 et ENT-01a/b en production dans `39e63f6`. Les contrôles avec les sessions actives ont confirmé « Mes contrats » localement et en ligne. Voir [résultats et retour arrière](../evidence/nitro-2026-12-28.md). ENT-01c reste réservé au développement.

- ENT-01a (AUTH-11, G-12). Une entrée Wallet simple avec session active ou après WorkOS doit mener à la liste des contrats du profil personnel. Récupérer les favoris /account et le profil global historique. Conserver les continuations spécialisées, les erreurs de connexion et les surfaces Admin, partenaires et site.
- ENT-01b (FRONT-14). Désactiver l’ancien accueil du compte. Conserver les fonctionnalités de préférences, appareils, données et autorisations derrière des destinations explicites. Vérifier la navigation depuis Nitro.
- ENT-01c (G-04, G-13). Charger les outils de maquette sur le site et sur le Wallet en développement local seulement. Protéger les données personnelles du Wallet et ses actions métier. Prévoir la conservation et l’export des réglages de design. Exclure les outils et brouillons des compilations de production.
- Vérifier les entrées API, les favoris, les réglages, les interactions dans le DOM isolé et la persistance locale, puis compiler et inspecter les fichiers livrables. Accord du propriétaire pour mettre en ligne ENT-01a/b et GAR-08 ensemble. L’édition et les brouillons restent locaux.
- ENT-01a/b · 28 décembre 2026. Remplacement des deux destinations historiques après connexion, reprise des favoris et réglages séparés. Passage de 21 tests HTTP sur PostgreSQL éphémère avec doublure WorkOS, de 57 tests Nitro, périmètre de profil et projection des contrats, puis de 5 scénarios Chromium avec transport simulé (favoris, expiration, appareils et reprise de déconnexion). Sur mobile simulé, le lien /account?profile=all mène à Mes contrats pour le profil personnel. Aucun compte réel utilisé.
