# Revue visuelle de l’accueil — 24 novembre 2026

Mandat : rechallenger les alignements, espaces et lisibilité de l’aperçu local. Suite du travail demandé dans codex/contact-lsa45, base 26bceaf. Aucun déploiement.

## Constat et décisions

- Captures desktop 1440, tablette 820, mobiles 390/320 ; inspection des douze sections.
- Le gris Lab des titres clairs écrase la variante du hero : seconde ligne sombre. Variante claire opaque locale, voile renforcé et trame atténuée ; conserver le fond animé.
- La règle globale centre les actions malgré le texte aligné à gauche. Groupe d’actions vertical aligné, deux boutons égaux sur mobile, lien alternatif dessous.
- Une ancienne grille 1.4fr/1fr conserve une colonne vide à 820 px. Supprimer cette règle sur le hero.
- Notes, labels et assurances à 8–11 px trop petits ; agrandir les textes utiles. Espacement de sections commun, gouttières cohérentes, header desktop aligné au contenu. Rapport retraite droit pour une lecture stable.
- Harmoniser aussi les boutons principaux Wallet, stratégie et pied de page avec le style apprécié par l’utilisateur.

## Périmètre et oracles

CSS landing/landing-proof, présentation Landing/TitleText, ponctuation insécable des contenus FR, README et ledger. Aucun changement de contenu métier, contrat, donnée, événement, permissions, API, dépendance ou infrastructure.
Règles : G-13, G-17, G-18, MKT-03/06/07, FRONT-12/14, BRD-02, DEL-01. Gouvernance courante du checkout principal, PROG-24 ; changements préexistants préservés.

- [x] Revue visuelle après correction, quatre largeurs, aucun débordement ou chevauchement de contrôles.
- [x] H1/CTA alignés, contraste du hero, notes lisibles, interactions simulateurs/FAQ/dialogues et navigation clavier conservées.
- [x] Build www et check:www, diff sans erreur, commit de cette retouche.

État : livré et vérifié localement ; [preuves](../evidence/home-visual-review-2026-11-24.md). Captures locales dans D:/Projects/coverview-astra/.preview/home-review. Session principale, aucun sous-agent, modèle/effort non observables.

## Fonds en nuances de gris — ajustement demandé

Remplacer les surfaces teintées de l’accueil par une échelle de gris clair et anthracite, y compris les halos, l’encadré et le fond animé du hero. Conserver les accents graphiques, les boutons, le trait de 3 px et les animations. Variables locales à l’accueil ; les composants de preuve partagés gardent leur fond de repli sur les autres pages. CSS uniquement, aucun contenu ni comportement modifié.

Oracles : captures des sections sur ordinateur/mobile, neutralité des fonds rendus, contraste du hero et de l’encadré, absence de débordement et build www. Aucun nouveau test unitaire pour cette retouche de présentation.

Suite demandée : [direction artistique claire d’après capture, avec retour du bandeau bleu](home-light-art-direction-2026-11-24.plan.md).
