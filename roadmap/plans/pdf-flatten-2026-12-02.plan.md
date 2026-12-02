# PDF à faire signer — aplatissement automatique — 2 décembre 2026

Mandat : demande utilisateur du 2 décembre ; autonomie PROG-24. Suite de `pdf-sharing-2026-11-25.plan.md`, dans `codex/contact-lsa45`, sans push ni déploiement.

## Questions tranchées

| Réf. | Question | Réponse | Source |
|---|---|---|---|
| Q1 | Un PDF déjà signé numériquement est-il refusé ? | Non. Il est aplati : l'apparence de la signature reste visible, la signature cryptographique n'est plus vérifiable. Le texte d'aide l'annonce. | Utilisateur, 2 décembre |
| Q2 | Un formulaire interactif est-il refusé ? | Non. Les réponses sont figées dans la page avant la préparation. | Utilisateur, 2 décembre |

## Objectif

Un questionnaire rempli, fusionné ou signé se dépose tel quel. La copie préparée contient exactement ce qu'un lecteur voit à l'écran, sans formulaire, script, action automatique ni signature numérique.

## Défauts retenus

- Annotations visibles et dessinées (champs, texte libre, tampons, encre, formes, surlignage) intégrées à la page avec leur apparence, selon PDF 32000-1 §12.5.5. Notes, liens, popups, médias et pièces jointes retirés, comme avant.
- Champ sans apparence enregistrée (`NeedAppearances` ou apparence absente) : apparence régénérée par pdf-lib. Échec de régénération ou annotation visible impossible à dessiner : refus, jamais de perte silencieuse.
- XFA dynamique (`NeedsRendering`, ou XFA sans champ AcroForm) : toujours refusé. XFA hybride : partie XFA ignorée, champs AcroForm aplatis.
- Actions automatiques, JavaScript, pièces jointes : retirés par construction (pages seules recopiées, annotations supprimées avant la copie). La copie finale est relue : la moindre clé active restante entraîne un refus.
- Motif du refus ajouté au log `SHARED_PDF_REJECTED`. Pas de migration, pas de changement de contrat.

## DoD et oracles

- V2 : tests Vitest de `prepareSharedPdf` — formulaire rempli, case cochée, PDF signé, actions JavaScript, champ masqué, apparence décalée, XFA dynamique.
- V3 : texte et positions de la copie préparée relus par pdf.js ; rendu visuel contrôlé.
- V0/V1 : typecheck et lint de l'API ; build www et `scripts/check-www.mjs` pour les textes.

Règles : G-01, G-06, G-13, G-17, G-18, SEC-08, PROG-24.

## État final

Livré le 2 décembre 2026 : API `1177035` en production, textes www inclus dans `1177035` puis dans la publication sociale `1f8681d`. Preuves et retour arrière : [ledger](../evidence/pdf-flatten-2026-12-02.md#production--2-décembre-2026). Reste à rejouer : dépôt d'un vrai questionnaire par le responsable connecté.
