# PDF à faire signer — zone déplaçable après le lien, signature en direct — 3 décembre 2026

Plan : [pdf-zone-live](../plans/pdf-zone-live-2026-12-03.plan.md). Module : [README](../../apps/api/src/modules/shared-pdf/README.md).

## Ce qui change

- /faire-signer : l’aperçu se charge dès que le document a une copie préparée, quel que soit le chemin qui y mène ; la zone reste modifiable après la création du lien (clic, glisser, coins, clavier, autre page) avec « Enregistrer le nouvel emplacement » ; un document signé affiche ses pages signées ; un avis propose de recharger quand une nouvelle version de la page est en ligne.
- /signer-document : le tracé du pad se dessine en même temps dans la zone du document ; la page de la zone s’affiche et se place au-dessus du pad dès le premier trait.
- API : `POST /wallet/shared-pdfs/:id/zone` ; la soumission de signature porte la zone affichée et est refusée si la zone a bougé entre-temps.
- Aucune migration, aucune dépendance, aucune variable d’environnement.

## Vérifié avant publication

- Placement partagé : `placeSignature` donne les valeurs attendues (zone 240 × 80 pt, marge de 8 %, tracé centré) ; un trait inachevé reste fini et dans la zone ; les segments écrits dans le PDF signé sont ceux du placement attendu pour les quatre rotations. Avant retrait de la comparaison : PDF signés identiques à l’octet près avec l’ancien code sur 32 cas (4 rotations × 4 zones × 2 tracés).
- Dépôt SQL sur PostgreSQL réel (Testcontainers, 90 migrations) : déplacement avec même lien et même échéance ; refus pour une page absente, une autre empreinte, un autre compte, un brouillon, un lien désactivé, une signature reçue ou en échec ; signature acceptée pour la zone affichée, refusée pour une zone déplacée depuis puis acceptée pour la nouvelle, acceptée sans zone (page antérieure), rejouée avec la même clé, refusée une seconde fois. Une valeur non ronde (0,1 + 0,2) revient identique de la base.
- Vitest : 16 fichiers, 108 tests (module PDF, site, client d’API). Typecheck contrats, client, API ; `astro check` 0 erreur, 5 hints historiques ; ESLint sans remarque sur les fichiers modifiés ; Prettier conforme.
- Build du site et `check-www` réussis : 55 pages, 0 orphelin, budgets conservés.
- Parcours navigateur sur le site construit, avec une API locale de substitution qui valide les requêtes par les schémas du contrat et prépare/signe les PDF par les fonctions du module (document fictif de trois pages : portrait, paysage recadré, page pivotée de 90°) :
  - dépôt → vérification → « Où faut-il signer ? » avec l’aperçu affiché ;
  - clic en page 2 : la zone s’y pose à l’endroit cliqué ; glisser : elle suit ; clic en page 3 : elle y passe ; nouveau clic : elle se replace ;
  - création du lien : l’aperçu reste, la zone reste modifiable ; glisser → « Emplacement modifié, pas encore enregistré » ; « Annuler » rétablit ; « Enregistrer » appelle `/zone` avec jeton CSRF et clé d’idempotence, le lien est inchangé ;
  - document déjà partagé rouvert depuis la liste : ouvert sur la page de sa zone, modifiable ; brouillon rouvert : aperçu affiché ;
  - destinataire : au premier trait, la page de la zone s’affiche, la zone se place au-dessus du pad et le tracé s’y dessine ; sur la page pivotée, les points affichés sont ceux que `signSharedPdf` écrit (écart 0 pt, même épaisseur) ; sur la page recadrée, l’aperçu a les proportions du recadrage utilisé par le serveur ;
  - zone déplacée pendant que la page du destinataire est ouverte : signature refusée, message, nouvel emplacement affiché, confirmation à refaire, tracé conservé ; seconde confirmation acceptée ; « C’est signé » ;
  - responsable après signature : déplacement refusé (« déjà signé »), document affiché signé avec ses pages signées ;
  - téléchargement de l’aperçu en échec : message et « Réessayer », puis aperçu ;
  - fichier de la page modifié côté serveur : au retour de l’onglet, avis « nouvelle version » ;
  - 375 × 812 : même comportement, zone visible entre l’en-tête et le pad ; 800 × 560 (pad dans la page) : aucun changement de page ni défilement pendant le tracé, « Afficher cette page » montre le tracé.

## Fait, non vérifié

- Route `/zone` et soumission avec zone sur l’API réelle, session WorkOS du responsable, stockage et antivirus réels : non rejouées en local (connexion WorkOS et antivirus indisponibles hors production). Couvert par parties : SQL réel, schémas du contrat, fonctions PDF réelles, route calquée sur la publication.
- Toucher réel sur téléphone : le parcours mobile a été rejoué à la souris dans une fenêtre de 375 × 812.

## Supposé

- Cause du constat du 3 décembre (étape « Où faut-il signer ? » sans aperçu en production) : page chargée avant f76518d et restée ouverte, ou restaurée depuis le cache du navigateur. Le code alors en ligne ne produit pas cet écran ; celui d’avant le produit, avec la même suite de requêtes que celle du journal de l’API. Aucun journal d’accès du site ne permet de le prouver. Rayon d’impact si c’est faux : l’aperçu dépend désormais du seul état du document, donc une autre cause côté navigateur (téléchargement interrompu, erreur de rendu) afficherait le message d’erreur et « Réessayer » au lieu d’un écran sans aperçu ; il faudrait alors repartir de ce message.

## Interprétations à signaler

- `placeSignature` vit dans `packages/contracts` : c’est la définition de l’endroit où tombent les coordonnées normalisées du pad, sans entrée-sortie, appelée par l’API et par l’aperçu (G-11). CTR-04 ne cite pas ce type de contenu ; le paquet contient déjà sept fonctions pures de cette nature.
- L’avis de nouvelle version compare l’ETag de la page, qui change à chaque publication du site, que cette page ait changé ou non.

## Publication

À exécuter : API puis site, vérifications en ligne. Le parcours connecté du responsable en production reste à rejouer par lui.
