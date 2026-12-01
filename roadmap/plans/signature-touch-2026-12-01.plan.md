# Fiabilité de la signature tactile — 1 décembre 2026

Mandat : corriger la saisie intermittente sur Chrome iPhone ; publication déjà autorisée. Branche codex/contact-lsa45, checkout principal protégé. Aucun changement API, contrat, données ou authentification.

1. Reproduire une interruption et inspecter la surface mobile.
2. Corriger le composant commun Wallet/www : surface HTML, voie tactile native non passive, pointeur souris/stylet, interruptions, clavier et effacement séparé. Conserver les limites et coordonnées normalisées 3:1.
3. Vérifier par gestes navigateur réels Chromium, événements tactiles WebKit (limite explicite), perte de capture réelle, PDF téléchargé, types/lint/build.
4. Construire depuis commit et remplacer seulement www/apps sur la pile autorisée ; aucune migration. Images précédentes conservées et retour arrière préparé sur serveur.

Oracle conservé : scripts/browser/verify-signature-pad.js, à exécuter via playwright-cli run-code --filename après affichage du pad. Ce script ne transmet aucune signature. Preuves : ../evidence/signature-touch-2026-12-01.md.

G-18 : aucun iPhone physique disponible ; ne pas assimiler WebKit Windows ou Chromium mobile à une validation matérielle iOS. Session principale seule, modèle/effort exact non observable.

## État final

Livré le 1 décembre 2026 : www/apps eec5f4a, configuration de cache 56aee1a. Gestes et reprise vérifiés sur la publication ; document technique archivé et email accepté. Limite de validation matérielle iPhone conservée dans le ledger.
