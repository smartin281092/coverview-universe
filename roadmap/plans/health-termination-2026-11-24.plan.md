# Lettre de résiliation de l’assurance maladie de base

Mandat utilisateur du 24 novembre 2026 : reprendre le parcours LSA 45, recueillir les
informations de la lettre et la signature, fournir un PDF que le client peut envoyer.
Autorisation : demande directe et autonomie persistante ; PROG-24 du checkout principal.
Branche `codex/contact-lsa45`, worktree dédié ; conserver le WIP du checkout principal.

## Décisions

- `/resiliation-assurance-maladie`, îlot React rendu par Astro, accessible depuis le menu Comparateur.
- Introduction, nom complet, coordonnées, assureur et adresse de destination, numéro d’assuré,
  échéance, relecture et signature. Un assuré adulte par lettre ; champs regroupés par intention.
- Résiliation ordinaire au 31 décembre ; option au 30 juin avec confirmation du modèle standard
  et de la franchise ordinaire. Aucune garantie d’acceptation du délai ou du canal email.
- Lieu de signature renseigné, prérempli avec la ville du client, sans géolocalisation.
  Date du jour en Suisse ; toutes les données restent en mémoire dans le navigateur.
- PDF local, une page A4, texte et signature vectoriels ; aucun envoi, archivage Wallet ou
  notification serveur demandé ici. Aucun compte, stockage navigateur ou donnée en URL.
- Réutiliser `SignaturePad` et les boutons / trois points animés du LSA 45, respecter le
  mouvement réduit. Toute modification après signature impose une nouvelle signature.
- PDF différé après action : réutiliser `@cantoo/pdf-lib` et `fontkit`, déjà dépendances de l’API
  (MIT, mêmes versions verrouillées et transitives). Police Lausanne existante intégrée complète.
  Pas de nouvelle famille de dépendances, pas de changement du header ou du hero bleu.

## Sources métier

Consultées le 24 novembre 2026 :
- [OFSP, changement d’assureur 2027](https://www.bag.admin.ch/dam/fr/sd-web/92VbSMPCd--v/PG27-FB-Versichererwechsel_FR.pdf) : réception avant fin novembre, maintien des complémentaires,
  affiliation auprès du nouvel assureur, éventuels arriérés.
- [Priminfo, modèles officiels](https://www.priminfo.admin.ch/fr/downloads/musterbriefe) : identité,
  coordonnées, destinataire, numéro d’assuré, échéance, lieu/date, signature et confirmation écrite.
- [Helsana, résiliation](https://www.helsana.ch/fr/prives/services/assurance/resilier.html) : cas au
  30 juin, réception avant fin mars ; PDF signé par email accepté chez cet assureur seulement.
  Les coordonnées du destinataire sont saisies depuis la police, aucune adresse inventée.

## Exécution / oracles

- [x] Contrats exécutables bornés, contenu externe français, génération et aperçu cohérents (CTR-02, INTL-01).
- [x] Parcours mobile / clavier, erreurs et correction, effacement et nouvelle signature (FRONT-12/13).
- [x] Téléchargement réel puis extraction et rendu du PDF : identité, dates, assurance de base seule,
  compléments inchangés, signature bien placée, absence de débordement et d’envoi réseau personnel.
- [x] Cas limites : échéance passée, juin non confirmé, signature vide, noms/adresses longs et accents.
- [x] Build, typecheck, lint ciblé, contrôle www et frontières proportionnés (MKT-04/06, G-08).
- [x] README, ledger G-18, commit local ; aucun push ou déploiement.

## Clôture

Fonctionnalité livrée et vérifiée localement le 24 novembre 2026.
[Ledger, oracles et limites](../evidence/health-termination-2026-11-24.md).
