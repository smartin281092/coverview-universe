# Accueil — direction artistique claire, référence utilisateur

Mandat : traduire la capture fournie en version light, avec les angles, nuances rapprochées, flous localisés, précision des alignements et accents BMPartners. Suite explicite : conserver la navigation actuelle et rétablir le grand bandeau bleu (appelé « header » par l’utilisateur). Worktree codex/contact-lsa45, base cabc382. G-13, G-17/18, MKT-03/06/07, FRONT-12/14, BRD-02 ; PROG-24 courant, aucun sous-agent.

## Analyse et choix

- Référence : cartes presque rectangulaires, contour fin, faible écart de luminance entre fond et carte, trois niveaux typographiques, superpositions translucides et espaces réguliers. Interprétation claire, sans copier son contenu.
- Rayons de 6 px ; contour gris léger ; grille de 16 px et padding de 24 px, 20 px sur petits écrans. Ombres réduites. Titres de certaines sections ramenés à la même échelle.
- Flou de fond sur infobulles et panneaux superposés ; données et documents financiers nets. Fonds des calculateurs et illustrations en clair. Traits graphiques affinés, relief de l’illustration de stratégie atténué.
- Dégradé BMPartners retrouvé dans styles/hyperion.css : #0f172a → #172554 → #312e81 → #1e1b4b. Accents de courbe issus de la palette déjà partagée du shader (#3b82f6/#6366f1). Aucune invention de nouvelle identité.
- Bandeau : restaurer la palette bleue du shader et du fond de secours, conserver les espacements et le voile garantissant sa lecture. Navigation et boutons du header inchangés. La direction claire vise les sections en dessous.

## Périmètre et vérification

Feuille dédiée landing-light.css, isolée par data-landing ; SVG de l’épargne pour la couleur de courbe ; restauration couleur du bandeau. Aucun contenu, calcul, contrat, API, donnée, dépendance ou parcours modifié.

- [x] Captures ordinateur/tablette/mobile, contrôle de toutes les cartes et du rythme des sections.
- [x] Couleurs de navigation identiques ; bandeau bleu ; aucun débordement de 320 à 1920 px.
- [x] Calculs réels, dialogues, clavier, infobulle et pause des animations conservés.
- [x] Build www, check:www et formatage ciblé ; ledger et commit local.

Session principale, modèle et effort non observables. Aucun déploiement.

Livré et vérifié localement ; [preuves et limites](../evidence/home-visual-review-2026-11-24.md). Captures dans le dossier .preview/home-review du checkout principal.
