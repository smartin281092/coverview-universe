# Lettre de résiliation LAMal

Route publique `/resiliation-assurance-maladie`, formulaire progressif pour une personne
majeure agissant pour elle-même. Identité, coordonnées, adresse de l’assureur et numéro
d’assuré, échéance, relecture et signature. Modèle de base uniquement ; complémentaires
expressément inchangées. L’adresse de l’assureur est recopiée par le client, pas devinée.

`health-termination` dans contracts définit les bornes et la cohérence de la lettre.
`letter.ts` compose le même texte pour l’aperçu HTML accessible et le PDF. Les dates
affichées utilisent `Intl`, la date du jour suit Europe/Zurich. Pas de géolocalisation.

La validation est chargée au premier contrôle ; le pad au passage à la signature.
La génération PDF charge `pdf.ts` et la police à la demande. `@cantoo/pdf-lib` et `fontkit`
sont les mêmes dépendances MIT déjà utilisées par le LSA 45 côté API ; aucune famille de
dépendances supplémentaire. `assets/termination-font.ttf` est une copie de la Lausanne
existante (`apps/api/assets/lsa45-font.ttf`), provenance/licence dans `packages/ui/README.md`.
Elle est embarquée entière pour conserver les tracés. Les ligatures optionnelles sont
désactivées : le mapping fi/fl de la fonte provoquait des espaces et une extraction incorrects. Signature vectorielle, texte borné,
retours à la ligne mesurés, erreur explicite en cas de glyphe absent ou dépassement A4.

Le parcours porte `ph-no-capture`, classe de blocage du SDK PostHog installé pour
l’autocapture et le replay : elle protège aussi les tracés SVG, même après consentement.
Les données et la signature restent uniquement en mémoire React ; aucun endpoint, email,
objet stocké, analytics de champs, localStorage/sessionStorage ou paramètre d’URL.
Le seul fetch du générateur charge la police statique locale avec un timeout de 15 secondes.
Le lien Blob permet le téléchargement sur une action explicite, y compris sur mobile.
L’édition invalide PDF et signature ; les URL Blob sont révoquées. Une relecture ouverte
la veille est datée à nouveau et doit être resignée.

La génération d’une lettre n’accomplit aucune résiliation : le client vérifie le canal
accepté et l’échéance de réception, transmet lui-même le fichier, demande confirmation,
et organise la nouvelle affiliation. Une échéance de juin impose la confirmation du
modèle standard et franchise ordinaire CHF 300. Pas de promesse de signature qualifiée.

[Plan et sources](../../../../../roadmap/plans/health-termination-2026-11-24.plan.md) ·
[Vérifications](../../../../../roadmap/evidence/health-termination-2026-11-24.md).
