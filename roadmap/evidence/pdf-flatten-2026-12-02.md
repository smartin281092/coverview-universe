# Preuves — aplatissement automatique des PDF à faire signer — 2 décembre 2026

Plan : [pdf-flatten-2026-12-02](../plans/pdf-flatten-2026-12-02.plan.md). Branche `codex/contact-lsa45`, commit `1177035`, déployé le 2 décembre 2026 (voir Production).

| Élément | Statut | Oracle |
|---|---|---|
| Formulaire rempli (texte, case cochée, liste) figé dans la page | vérifié | Vitest `shared-pdf.pdf.test.ts` ; pdf.js relit les réponses comme texte de page, dans leurs cases, sans annotation restante |
| Champs sans apparence (`NeedAppearances`) dessinés | vérifié | Vitest |
| PDF déjà signé accepté, apparence conservée, `ByteRange` et certificat absents | vérifié | Vitest ; rendu pdf.js original/préparé identique |
| Apparences décalées ou tournées placées dans leur rectangle (§12.5.5) | vérifié | Vitest, matrices attendues |
| JavaScript, `OpenAction`, `AA`, pièces jointes, liens, notes, champs masqués retirés | vérifié | Vitest, octets de sortie relus |
| XFA dynamique et annotation visible sans apparence refusés | vérifié | Vitest |
| Motif du refus dans le log `SHARED_PDF_REJECTED` | fait non vérifié | typecheck seulement, aucun refus rejoué sur la pile locale |
| Textes `/faire-signer` | vérifié | build www et `scripts/check-www.mjs` |
| Dépôt du questionnaire AXA réel | non fait | fichier client non utilisé ; à rejouer après déploiement |

Limites : régénération d'apparence limitée aux caractères WinAnsi (Helvetica) ; au-delà, refus avec conseil d'impression. Les calques optionnels (OCG) restent traités comme avant.

## Production — 2 décembre 2026

Mandat utilisateur explicite (« Oui, déploie »). Serveur `cv-staging-01`, pile `/opt/coverview-astra`. Aucune migration, aucun changement de DNS, de secrets ou de données.

- Avant : API `eec5f4a` (code `7823f27`), www/apps `eec5f4a`, sept services sains. Seuls la préparation PDF (API) et les textes de signature (www) changent depuis ces versions ; `packages/ui` concerne apps, inchangé.
- Archive `git archive 1177035`, SHA-256 `491091f7…f3bf2` identique local/serveur. Configuration sauvegardée dans `/var/backups/coverview-astra/20261202-before-1177035` (`.env`, `compose.yml`, `www.Caddyfile`).
- Images construites sur le serveur : API `5641e68f20f8`, www `dfe4551f303a` (mêmes options que la version en ligne), apps `eec5f4a` réétiquetée. Les 7 tests rejoués sur le serveur (Node 24.23, sources de l'archive montées dans l'étape de build, les tests étant exclus du contexte Docker) : réussis. Le bundle API contient les nouveaux codes, l'ancien non.
- Diff du site construit contre la version en ligne : 524 fichiers de part et d'autre, seuls `/faire-signer`, `/signer-document` et leurs trois scripts diffèrent.
- `RELEASE=1177035`, `docker compose up -d --no-deps --wait api www` : sains. `api.coverview.ch/health` prêt ; accueil, `/faire-signer`, `/signer-document` en 200 avec HSTS ; nouveaux textes servis ; `GET /wallet/shared-pdfs` anonyme en 401 ; worker PDF actif (tâche planifiée terminée toutes les ~10 s) ; aucun avertissement hors la sonde anonyme.
- Image de build intermédiaire supprimée ; dossiers temporaires laissés dans `/tmp` du serveur.

**Déploiement concurrent.** Juste après, la session `codex/social-share-image` a fusionné `1177035` (4b7ed36) puis publié www `1f8681d` (image de partage social). Son site contient le même script de textes (`shared-pdf.CKNOtFsb.js`) ; l'API `1177035` est réétiquetée `api:1f8681d`, sans redémarrage. État final constaté : `RELEASE=1f8681d`, API `5641e68f20f8`, www `1f8681d`, apps `eec5f4a`, sept services sains, nouveaux textes toujours servis.

Non vérifié en production : préparation d'un vrai PDF, qui exige la connexion WorkOS du responsable. À faire par le titulaire en déposant de nouveau le questionnaire ; l'ancien dépôt refusé reste refusé.

Retour arrière de l'aplatissement seul : retaguer `api:eec5f4a` sous la release en cours (ou une nouvelle), puis `docker compose up -d --no-deps --wait api` ; les textes www peuvent rester. Retour complet avant ces deux livraisons : `.env` de `20261202-before-1177035` (`RELEASE=eec5f4a`), puis `docker compose up -d --no-deps --wait api www` — ce qui retire aussi l'image sociale.
