# Exécution autorisée

## Pilotage courant — décision du 20 novembre 2026

Message utilisateur du 2026-11-20 (claude.ai) : « Les slices ne doivent plus être bloquantes. Le développement doit pouvoir être fluide et s'enchaîner sans attendre la revue et la validation car beaucoup se mêlent entre elles aussi finalement et leur scope s'élargit. Plus parler de fonctionnalité que de slice et qu'elles peuvent donc toutes être potentiellement lancées en même temps. Surtout que je suis tout seul sur le projet et que parfois je peux avoir besoin de passer sur le dev d'une autre fonctionnalité. »

Règle applicable : [PROG-24](../docs/program.md#prog-24--fonctionnalités-parallèles-et-non-bloquantes-décision-du-2026-11-20). État machine : `execution.mode: parallel-features`.

- Plusieurs fonctionnalités `running` simultanément, chacune dans sa branche et son worktree. Pas de relais séquentiel obligatoire, pas de tâche successeur imposée.
- Aucun GO, aucune attente de revue humaine : décisions par défaut consignées, clôture par l'agent sur oracles et revue produit (section « Revue produit » ci-dessous, toujours valable).
- Dépendances non bloquantes : construire le minimum manquant ou poser un contrat explicite, sans doublon.
- Remplacé : « un seul auteur actif », « une seule slice `running` », « dépendances réellement done », le relais « Nouvelle tâche, nouveau contexte » et les réglages de modèle imposés par tâche. Maintenus : aucune preuve externe inventée, pas de commit sur `main`, push ou déploiement sans demande, sauvegarde `pg_dump` avant migration d'une base locale, protections Infomaniak, interdiction des fixtures et tests de surface comme travail de livraison.


## Pilotage antérieur — décision du 4 octobre 2026

Réponse utilisateur « 1a 2a 3b » au bilan du lot 4. Le programme Partner continue dans **Claude Code**, sur la branche `claude/partner-integration`. Aucun nouveau relais Codex n'est créé pour ce mandat.

Le travail des relais est désormais commité : [snapshot du 2 octobre, chaîne des relais et fusion](plans/partner-completion.plan.md). Les protocoles de snapshot, de manifeste SHA-256, de fichiers entrants protégés et de catalogue `drizzle-pending` ne s'appliquent donc plus. Ils sont remplacés par des commits sur la branche et une sauvegarde `pg_dump` avant toute migration de la base locale.

Restent valables : un seul auteur actif, aucun commit sur `main`, aucun push ni déploiement sans demande, aucune donnée ou preuve externe inventée. Les sections ci-dessous décrivent le pilotage antérieur et en conservent l'historique.

## Pilotage antérieur — instruction du 3 octobre 2026

Dans le mandat Partner, l’utilisateur demande désormais : « Continue les prochaine tâches en Astra Max (pas ultra) et regroupe les tâches histoire d’avoir d’en avoir plus que plus ou moins 3-5 à lancer idéalement ».

Correction ultérieure du même jour, pendant le lot1 : « Je vois que y’a pas Max alors utilise le niveau de raisonnement le plus élevé soit Très élevé ». Utiliser désormais `model: gpt-6-astra`, `thinking: xhigh` (« Très élevé »), et non Max/Ultra. Le réglage effectif de la tâche en cours n’est pas prétendu modifié par cette consigne persistée.

Ces instructions remplacent, pour les prochaines tâches de ce mandat, les anciens réglages et le relais systématique après chaque petite tranche. Viser quatre grands lots, idéalement trois à cinq tâches restantes au total, suivant le [plan de regroupement](plans/partner-remaining-batches.plan.md). Une tâche réalise plusieurs parcours cohérents séquentiellement, avec plans/journaux et preuves ; une compaction ne déclenche pas à elle seule une nouvelle tâche. Ne pas relayer après un petit écran ou un dossier préparatoire.

Un seul auteur et un seul lot actifs, sans sous-agent/fork ; exactement un successeur à la fin du lot s’il reste du travail. Chaque relais conserve le mandat I–III complet et actualise les lots restants. Les protections du WIP, des worktrees, des bases/services et le protocole snapshot/audit/gel restent obligatoires ; aucun commit global WIP/push/deploy n’est autorisé par ce regroupement. Le nombre visé n’autorise ni suppression d’exigences ni validation fictive d’un accès externe manquant. Les mentions Ultra/par-slice ci-dessous décrivent le mandat antérieur et sont supplantées ici.

## Mandat utilisateur

Le 2026-09-05, dans la tâche `01a072f8-6263-7ed0-8b49-0b384c54bf9d`, message utilisateur `01a0734f-fd18-76a0-a2e5-d0cf7ddd7c78` :

> Tu peux lancer le premier slice et enchainer les slices les uns après les autres en ouvrant une nouvelle session ainsi avec un nouveau context tout frais. Pour les questions bloquantes, pars sur la réponse par défaut la plus correct qui répond le mieux au projet.

Ce mandat autorise l'implémentation de la roadmap, à commencer par S-000a, le choix des réponses par défaut pertinentes et la création de nouvelles tâches pour poursuivre. Il remplace les anciens arrêts « attendre GO » et « ne pas lancer la suivante » pour cette séquence. Ne pas demander à nouveau l'autorisation déjà donnée. La politique est active tant que l'utilisateur ne l'interrompt pas ou ne la modifie pas ; son état machine est `execution` dans state.json.

Réaffirmation du 2026-09-06 dans la reprise callback : « Ne me demande pas d’autorisation, continue jusqu’à ce que les tâches soient terminées ». Continuer les travaux et relais déjà autorisés ; une information externe manquante ou une action personnelle indispensable n’est pas une nouvelle demande de GO.

Réaffirmation du 2026-09-06 dans S-013 : « Ne me demande plus de confirmation d’autorisation. Autonomie maximale et conserve ce setting pour toutes les sessions ». Cette préférence s’applique à toutes les reprises et nouvelles tâches CoverView : effectuer les actions déjà couvertes par le mandat, choisir et documenter les meilleurs défauts, et transmettre cette consigne à chaque relais. Ne pas ajouter de gate conversationnel. Les contrôles techniques imposés par l’environnement d’exécution restent ceux de l’application ; ce protocole ne prétend pas les modifier.

## Décider et exécuter

Priorité utilisateur du 2026-09-06 dans S-013 : navigation smartphone Wallet avec menu burger et barre basse à icônes, puis sauvegarde de tous les documents déposés, y compris les pièces d’identité, classification et extraction pour compléter le profil. Terminer la recette mobile dans S-013a puis livrer S-042a, parcours documentaire privé authentifié. Conserver les originaux après extraction ; proposer les informations sourcées sans écraser une confirmation. Instruction ultérieure pendant S-042a : utiliser l’API OpenAI pour la lecture OCR et les futures fonctions IA. Ce choix remplace le traitement exclusivement local ; antivirus et stockage restent privés, envoi IA explicite et fonctionnalités réellement intégrées et vérifiées. Cette décision remplace l’ancien défaut de non-ingestion, sans inventer une durée juridique ni une conformité générale. L’ordre contact S-080 → reste S-011 → S-012 reprend ensuite.

**Correction explicite du 2026-09-06, tâche S-000b** : l’utilisateur rappelle l’interdiction des fixtures, smoke tests et autres tests de surface comme travail de livraison. Cette instruction prime les recommandations antérieures de socle qui ont conduit à multiplier ces artefacts. Ne plus en ajouter ni remplacer le parcours demandé par une démonstration ou une batterie de contrôles superficiels. Terminer et observer le parcours réel, avec le service externe et les données persistées concernés ; garder seulement les vérifications proportionnées aux risques concrets. Les tests simulés historiques ne prouvent aucune intégration ni fonctionnalité utilisable. Si une intervention utilisateur est indispensable, préparer complètement cette étape et expliquer le blocage précis, sans arrêt silencieux.

À l'entrée de chaque slice, relire le plan et les preuves des dépendances. Consigner `approval` avec la référence de ce mandat. Pour chaque question, réutiliser les réponses déjà acquises ; sinon choisir l'option recommandée la mieux adaptée au projet, expliquer brièvement son adéquation et enregistrer `{ref, question, answer, evidence}`. Si le défaut proposé n'est plus adapté à l'état constaté, documenter le choix plus pertinent dans le plan et sa source avant de coder. Ne pas déclarer les 120 slices prêtes d'un coup.

Une décision déléguée est une décision de produit ou d'implémentation. Elle ne fabrique pas un fait externe : client ID, accès réellement disponible, contrat signé, méthode calibrée, conformité juridique ou avis d'expert. Un défaut « faire valider avant activation » choisit cette procédure ; il ne fournit pas la validation. Préparer et vérifier tout le périmètre autorisé réalisable, conserver les preuves manquantes et traiter une indisponibilité réelle sans faux succès. Les valeurs fictives restent identifiables selon ENV-09.

Une seule slice est `running`. Réaliser ses critères et contrôles, enregistrer le ledger et les décisions durables, puis la revue de livraison. Une revue du travail déléguée à l'agent peut clore la slice lorsque les preuves suffisent ; un oracle nécessitant réellement un avis humain spécialisé reste non vérifié tant que cet avis manque. Une slice incomplète ne passe jamais `done` pour libérer artificiellement une dépendance. Si un obstacle externe empêche seul sa clôture, documenter précisément le reste et poursuivre seulement une slice indépendante dont les dépendances sont réellement done, sans travail concurrent.

Les exigences de portée restent celles de PROJECT : la bible entière, le preset et la charte, WorkOS coverview, les données fictives initiales et la protection de toutes les instances Infomaniak existantes avec leurs dépendances. Aucun réglage de modèle alternatif, élargissement de droits ou changement de ces choix n'est déduit de l'autonomie. Préparer les actions externes concrètement avant leur exécution ; les actes qui exigent une autorisation spécifique non comprise dans le mandat restent limités à leur préparation.

## Revue produit avant validation de chaque slice

Mandat réaffirmé le 2026-09-06 dans la tâche S-000b : autonomie complète pour poursuivre la roadmap, une nouvelle tâche Astra Ultra par slice, avec une revue critique de chaque page ou fonctionnalité avant validation et passage à la suivante.

Sur le parcours réel implémenté, challenger le rendu, les animations, le contenu et l’expérience : attractivité et agrément visuels, modernité, efficacité, priorité des actions, sens de lecture et cohérence avec le système de design acquis. Choisir intelligemment les pages, modals/popups, panneaux et onglets selon l’intention, au lieu d’empiler tous les contenus. Pour les formulaires longs, examiner la progression et les étapes, y compris une approche ludique lorsqu’elle facilite réellement la tâche. Ne pas imposer artificiellement ces motifs à une action simple ou sensible.

Effectuer les améliorations justifiées, puis une dernière revue du résultat avant de valider la slice. Observer aussi le clavier, le mobile, les états d’erreur/attente/succès et le mouvement réduit lorsque le parcours est concerné. Consigner les défauts trouvés, les corrections et les limites de cette seconde revue dans le ledger existant ; une déclaration de qualité esthétique ne remplace pas l’observation. Cette boucle s’ajoute aux oracles fonctionnels, sans nouvelle batterie de tests de surface ni validation humaine simulée.

## Nouvelle tâche, nouveau contexte

À chaque fin de slice, créer **une nouvelle tâche `gpt-6-astra` / `ultra`**, sans fork de l'historique. Ce passage systématique n'attend pas une mesure de 70 %. En cours de slice, CDX-03 conserve le relais préventif et sa limite de télémétrie.

1. Mettre à jour state.json, preuves, README propriétaires et checkpoint selon `templates/session-handoff.md`. Générer les vues, vérifier la roadmap, puis commiter code et état. Arrêter seulement les processus de preview appartenant à la slice lorsque leurs ports ou ressources gêneraient le relais ; ne pas arrêter de services étrangers.
2. Préserver les commits pour la prochaine tâche. Les tâches Git utilisent par défaut un worktree. Avant le relais, si le checkout enregistré est propre et sa branche observée peut avancer sans divergence, y intégrer localement le commit testé par **fast-forward seulement**. Vérifier chemin, branche, état propre et ascendance avant l'opération. Ne pas écraser, reset, nettoyer ou stasher des modifications d'autrui. Si l'intégration n'est pas immédiate, réconcilier sans perte et transmettre le SHA exact ; aucune dépendance ne peut être supposée présente. Un push n'est pas nécessaire au relais local.
3. Utiliser `list_projects` puis `create_thread` avec le projet CoverView réellement constaté, `model: gpt-6-astra`, `thinking: ultra`, environnement worktree pour Git selon le schéma de l'outil. Le prompt contient l'ID de la prochaine slice, le SHA requis, le checkpoint, les chemins du plan/prompt et ce mandat. Aucun nom de branche ni état de départ non demandé n'est inventé.
4. La nouvelle tâche vérifie `git merge-base --is-ancestor SHA_REQUIS HEAD`, la propreté et les preuves avant toute mutation. Un worktree ne transporte ni .env, ni node_modules, ni processus : rétablir seulement la configuration locale nécessaire sans secrets versionnés. Si le commit requis manque, récupérer les commits locaux de la tâche précédente sans écrasement et vérifier à nouveau l'ascendance.
5. Après création, l'ancienne tâche cesse ses écritures applicatives et sur state.json, attend le premier état de la nouvelle tâche et donne son lien. La nouvelle tâche est le propriétaire unique de la slice et doit à son tour créer la suivante. Ne jamais lancer deux relais, ni terminer avec la simple promesse de créer une tâche plus tard. En cas d'échec de création, conserver le checkpoint et l'erreur, diagnostiquer avant un nouvel essai.

Le programme ne s'arrête pas après une simple livraison intermédiaire quand la prochaine slice peut démarrer. Il se termine après acceptation et ouverture effectives de la v1, arrêt demandé par l'utilisateur ou obstacle réel empêchant toute progression autorisée.
