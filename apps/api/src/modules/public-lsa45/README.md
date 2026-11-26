# Signature publique LSA 45

## Résumé

Propriétaire du parcours demandé le 24 novembre 2026 : coordonnées, lecture de l’original,
signature tactile sans compte, archive privée, réception dans Wallet/Admin et email interne.
Les pages publiques sont `/contact` et `/lsa-45`. La décision utilisateur est
`sebastien@coverview.ch`, sans accent, pour l’affichage et la réception.

## Périmètre

Le module conserve la soumission puis produit un PDF à partir de l’original fourni. Il
alimente les notifications Admin et la section Documents du Wallet du responsable. Ce
parcours ne crée aucun compte et n’attache aucun document au compte du signataire sur
la seule base de son email déclaré. Aucun événement/room Socket.IO : la réception SQL
constitue la notification durable, actualisée toutes les 15 secondes.

## Règles métier et invariants

Nom complet, email déclaré, consentement, tracé borné, version et empreinte de l’original
sont validés par le contrat partagé. La date vient de PostgreSQL, affichée en Europe/Zurich,
et le lieu vaut toujours Genève. Ni géolocalisation ni IP dans la preuve. Le nom et la
signature sont placés dans leurs zones originales ; date/référence dessous. Le reçu JSON
embarqué conserve aussi les métadonnées exactes.

Le champ unique `fullName` conserve la saisie sans deviner la frontière nom/prénom. Le
contrat accepte également les anciens champs `firstName`/`lastName` ensemble, exclusivement.
Les listes exposent `fullName` ; les anciens champs restent présents (vides si non récoltés).
Les commandes historiques conservent leur template email v1 ; les noms complets utilisent
le template v2, afin de préserver les reprises idempotentes. Aucun changement SQL.

Une clé de commande par navigateur et une empreinte de contenu empêchent le double
envoi ; un rejeu altéré est refusé. Seule cette clé opaque est gardée en sessionStorage
pour retrouver le statut après un rechargement. Le PDF est déterministe pour une même
soumission. Le job BullMQ prend un bail SQL, écrit l’objet immuable dans le stockage S3
privé chiffré existant, puis relit son empreinte avant l’état `completed`. L’email est repris
séparément : huit tentatives bornées, aucune seconde écriture après archivage. Après
20 heures depuis le premier essai d’email, un envoi incertain reste à examiner, afin de
ne pas dépasser la fenêtre d’idempotence Resend. Garder le template email versionné
stable pour les commandes en attente. Mailpit ne garantit pas la déduplication fournisseur
après un crash entre son acceptation et l’acquittement SQL ; Resend utilise sa clé stable.

Catégorie privée `public_lsa45_receipts` : identité déclarée, signature, preuve et PDF,
propriétaire `owner_email` figé lors de la soumission. Export : PDF avec reçu JSON embarqué.
Aucune suppression automatique ni durée légale inventée ; intégrer cette catégorie aux
campagnes S-130/S-131 avant leur clôture. L’email est une copie externe de cette archive.

## Permissions

Routes publiques limitées : Host/origine exacte, cookie opaque HttpOnly/SameSite, CSRF,
limite de corps, quota IP et quota global d’admission. Le statut ne retourne aucune
identité et exige le cookie d’origine. Aucun lien de lecture publique du PDF signé.
Le destinataire de notification est configuré côté serveur ; un visiteur ne peut le choisir.

Wallet : session courante + email authentifié du responsable configuré + propriété SQL.
Admin : mêmes contrôles, `administration.access`, MFA récente et audit d’accès. Les
droits sont relus après le chargement S3 avant le téléchargement. Les listes sont bornées
à 20, sans tracé. Un autre compte, même administrateur, n’obtient pas cette archive.

## État réel

Implémenté et vérifié localement ; [preuves, limites et activation](../../../../../roadmap/evidence/contact-lsa45-2026-11-24.md).
PostgreSQL, Redis, S3/MinIO et Mailpit réels ; aucune soumission cliente réelle effectuée.
L’identité WorkOS est un double explicite dans les tests HTTP, pas une connexion réelle.
Publié le 26 novembre 2026 : signature publique et archivage vérifiés sur coverview.ch, email technique accepté par Resend. La session réelle du responsable reste non vérifiée ; [preuves de production](../../../../../roadmap/evidence/publication-forms-2026-11-26.md).

Activation : migration additive `0086`, `PUBLIC_LSA45_ENABLED=true`, `LSA45_OWNER_EMAIL`
et `LSA45_NOTIFY_EMAIL`, stockage documentaire et adaptateur d’email opérationnels. Le
démarrage refuse l’activation sans mailer ou clé de stockage persistante. Le flag vaut
false par défaut. Sauvegarder avant migration ; rollback applicatif en désactivant le
flag, sans effacer la table ni les objets déjà signés.

DEP-01 : `fontkit` officiel (foliojs, MIT, bibliothèque maintenue utilisée par les outils
PDF) permet à `@cantoo/pdf-lib` déjà présent d’intégrer les noms accentués. La bibliothèque
PDF requiert un moteur de fontes pour une police personnalisée ; la stdlib ne le fournit
pas et le réimplémenter serait disproportionné. `@types/fontkit` ne sert qu’au typage.
L’audit et ses vulnérabilités préexistantes sont détaillés dans le ledger ; aucun nouveau
fournisseur. Les fontes et PDF sont des assets internes immuables, jamais des uploads.
