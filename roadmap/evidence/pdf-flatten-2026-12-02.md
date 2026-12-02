# Preuves — aplatissement automatique des PDF à faire signer — 2 décembre 2026

Plan : [pdf-flatten-2026-12-02](../plans/pdf-flatten-2026-12-02.plan.md). Branche `codex/contact-lsa45`, non commitée, non déployée.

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
