# PDF à faire signer — zone déplaçable après le lien, signature en direct — 3 décembre 2026

Mandat : demande utilisateur du 3 décembre (« ça ne marche toujours pas en prod », zone à déplacer une fois le lien créé, signature dessinée en temps réel sur le document, choix de la page par clic) ; autonomie PROG-24. Suite de `pdf-sharing-2026-11-25.plan.md` et de la zone sur l'aperçu (3fa7296).

## Constat de départ

- Le 3 décembre à 12:02 UTC, le responsable dépose un PDF : le journal de l'API montre trois relectures de l'état puis le téléchargement du PDF préparé (200). Son écran affiche pourtant « Où faut-il signer ? » sans aperçu.
- Le code en ligne (f76518d puis 9669c2d, fichier `PdfSharingEngine.z8VKGoqv.js` relu) charge l'aperçu avant de changer d'état : il ne peut pas produire cet écran. Le code d'avant f76518d le produit exactement, avec la même suite de requêtes. Cause retenue (supposée, non prouvable sans journal d'accès du site) : onglet ouvert avant la publication de f76518d et jamais rechargé.
- Sur la page du destinataire, la signature tracée dans le pad n'apparaît pas sur le document.
- Une fois le lien créé, la zone ne peut plus bouger : l'API n'accepte une zone qu'à la publication.

## Questions tranchées

| Réf. | Question | Réponse | Source |
|---|---|---|---|
| Q1 | Jusqu'à quand la zone peut-elle bouger ? | Tant que le document attend sa signature (état `shared`). Jamais après une signature reçue, ni après désactivation du lien. | Défaut : la signature engage sur l'emplacement montré |
| Q2 | Déplacer la zone change-t-il le lien ? | Non : même lien, même échéance. | Défaut : le lien a peut-être déjà été envoyé |
| Q3 | Le destinataire a la page ouverte pendant le déplacement ? | Sa signature est refusée (`PDF_REVISION_CHANGED`) : la page affiche le nouvel emplacement et redemande la confirmation. Une page qui n'envoie pas la zone vue (ancienne version) reste acceptée. | Défaut : le consentement porte sur « l'emplacement indiqué » ; expand-contract (G-12) |
| Q4 | Enregistrement du déplacement | Bouton explicite « Enregistrer le nouvel emplacement », pas d'enregistrement à chaque geste : le lien est actif. | Défaut réversible |
| Q5 | Où la signature en direct est-elle placée ? | Exactement là où le PDF signé la placera : une seule fonction de placement, partagée par l'API et l'aperçu (G-11). | Défaut |
| Q6 | Document de plusieurs pages | Une page affichée à la fois (navigation existante) ; un clic pose la zone sur la page affichée. Côté destinataire, la page de la zone s'affiche dès le premier trait. | Demande utilisateur |
| Q7 | Onglet resté sur une ancienne version, ou page reconstruite depuis le cache du navigateur | L'outil du responsable signale qu'une nouvelle version de la page est en ligne et propose de recharger, dès le chargement et à chaque retour sur l'onglet. Pas de rechargement automatique : il effacerait un travail en cours. | Défaut, lié au constat |
| Q8 | Le pad n'est pas fixé en bas de l'écran (hauteur de 600 px ou moins) | Aucun changement de page ni défilement automatique pendant le tracé : le pad ne doit jamais bouger sous le stylet. Le lien « Afficher cette page » reste disponible. | Défaut, ajouté pendant la vérification |
| Q9 | Que montre l'aperçu d'un document signé ? | Ses pages signées, sans le cadre de la zone : la signature se voit sur le document. | Défaut, ajouté pendant la vérification |

## Changements

- Contrats : `placeSignature` (placement du tracé dans la zone) ; `zone` facultative dans la soumission de signature.
- API : `POST /wallet/shared-pdfs/:id/zone` (responsable, CSRF, état `shared` seulement, audit `pdf-zone`) ; la soumission compare la zone vue à la zone enregistrée dans la même requête SQL ; `signSharedPdf` utilise `placeSignature` (sortie identique à l'octet près).
- Site : l'aperçu se charge dès que le document a une copie préparée, quel que soit le chemin (dépôt, liste, reprise) ; zone modifiable en état `shared` avec enregistrement ; tracé en direct dans la zone côté destinataire ; avis de nouvelle version.
- Pas de migration, pas de dépendance.

## DoD et oracles

- V2 : Vitest — placement (valeurs attendues), PDF signé identique avant/après la factorisation, dépôt SQL réel (Testcontainers) pour le déplacement et le garde-fou de soumission.
- V3 : parcours navigateur sur le site construit, API simulée (dépôt → vérification → aperçu ; clic sur la page 2 ; lien ; déplacement enregistré ; signature en direct ; zone déplacée pendant la signature).
- V0/V1 : typecheck, ESLint, build, `check-www`.
- Production : diff du site construit, routes, journal de l'API. Le parcours connecté du responsable reste à rejouer par lui.

Règles : G-01, G-02, G-11, G-12, G-13, G-17, G-18, API-03, API-04, FRONT-14, PROG-24.

## Journal de vérification

- 3 décembre : factorisation du placement comparée à l'ancien code sur 32 cas (4 rotations × 4 zones × 2 tracés), PDF signés identiques à l'octet près ; comparaison retirée ensuite, restent les tests de placement et de rotation.
- 3 décembre : un test de rotation échouait pour une raison étrangère au code (expression régulière abîmée à l'écriture du fichier) ; réécrit, il lit les segments tracés dans le PDF signé et les compare au placement attendu.
- 3 décembre : Q8 et Q9 ajoutées pendant le parcours navigateur. Résultats : [preuves](../evidence/pdf-zone-live-2026-12-03.md).
- 3 décembre, après la publication de 1e2f1da : l'avis de nouvelle version prenait pour référence la première réponse du site. Il ne voyait donc pas une page que le navigateur reconstruit depuis son cache, cas reproduit ensuite (retour arrière : page servie en `no-cache`, reprise du cache sans requête). Élargissement consigné : l'avis compare désormais les scripts d'îlot nommés par la page à ceux que le site sert (`page-version.ts`), dès le chargement. Q7 complétée.
- 3 décembre : publication de 1e2f1da (API puis site) puis de 4b3a435 (site seul). Contrôles en ligne, dont une lecture seule dans le navigateur du responsable, consignés dans les preuves. Restent à rejouer par lui : l'enregistrement d'un déplacement et une signature réelle.
