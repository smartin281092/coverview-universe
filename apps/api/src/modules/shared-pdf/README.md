# PDF à faire signer

Parcours du 25 novembre 2026 : /faire-signer permet au responsable authentifié de déposer un PDF, choisir une page et une zone, puis partager un lien valable trente jours. /signer-document reçoit la capacité dans le fragment ; le destinataire lit et signe sans compte. Aucun jeton dans les URL de requêtes, referers ou logs applicatifs.

## Données et permissions

Table shared_pdfs, migrations additives 0087/0088. Propriétaire configuré par SHARED_PDF_OWNER_EMAIL, contrôle de session et propriété SQL à chaque lecture, CSRF/origine et clé UUID pour les mutations. Les destinataires ne peuvent ni lister les documents ni choisir le destinataire email. Le lien est révocable avant signature. Le document signé reste privé.

PDF de 10 Mo et trente pages maximum. Le dépôt reste checking jusqu’à l’analyse ClamAV et la préparation des pages statiques. Depuis le 2 décembre 2026, formulaires, annotations visibles et signatures numériques existantes sont aplatis dans la page (apparence conservée, signature cryptographique non vérifiable) ; scripts, actions, pièces jointes, liens et notes sont retirés, et la copie est relue avant acceptation. Restent refusés : PDF chiffrés, XFA dynamique, apparence impossible à dessiner. Le motif figure dans le log `SHARED_PDF_REJECTED`. Stockage privé chiffré par le service documentaire existant, vérification SHA-256 avant toute transition. Le pad utilise des coordonnées normalisées ; recadrage et rotations 0/90/180/270 conservés.

## Traitement et reprise

BullMQ déclenche une relève SQL toutes les cinq secondes. Baux SQL de deux minutes et commandes idempotentes ; une seule signature acceptée. Après archivage, completed décrit le stockage, pas la livraison email. Outbox email distincte, destinataire serveur figé à la création, huit tentatives et fenêtre de vingt heures pour l’idempotence Resend. Un échec persistant reste enregistré pour intervention. Aucun événement Socket.IO ; statut relu par HTTP.

Catégorie de données : original, copie préparée, tracé, empreintes, dates, propriétaire et PDF signé. Export privé par le responsable. Aucune durée de conservation juridique inventée ; intégrer cette catégorie aux campagnes de rétention/export existantes. Signature manuscrite simple, aucune revendication de signature qualifiée.

## Activation et preuves

SHARED_PDF_ENABLED=true après migrations, configuration documentaire persistante, ClamAV, Redis et mailer disponibles. SHARED_PDF_OWNER_EMAIL et SHARED_PDF_NOTIFY_EMAIL valent sebastien@coverview.ch par défaut, selon la décision utilisateur. Rollback : flag false sans effacement des archives.

Parcours local réel vérifié : dépôt service, antivirus, partage, signature mobile, archivage, pièce jointe Mailpit identique, quatre rotations, rejeu, conflit, révocation et refus d’accès. Connexion WorkOS réelle du créateur non prouvée par ce contrôle. Publication et preuves complémentaires : [ledger](../../../../../roadmap/evidence/publication-forms-2026-11-26.md).
