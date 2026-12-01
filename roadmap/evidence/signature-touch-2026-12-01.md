# Signature tactile — vérification du 1 décembre 2026

## Reproduit

Production www 69c81eb : SVG avec touch-action:none ; Effacer chevauche le quart supérieur droit du dessin. Dans WebKit 27.2, libération réelle de la capture pendant un geste puis relâchement hors du cadre : le geste suivant ne crée pas de nouveau trait (1 trait au lieu de 2). Ce défaut démontre un blocage ; il ne prouve pas à lui seul la cause exacte de chaque geste manqué sur l’iPhone de l’utilisateur.

## Correction et preuves locales

Surface HTML, SVG décoratif sans hit testing, voie Touch native non passive distincte de la voie souris/stylet, identifiant unique, fin sur lostpointercapture/cancel/blur/visibility/disabled, suppression des points isolés. Effacer séparé (44px) ; ratio 3:1 conservé, panneau LSA mesuré et placé dans le flux en faible hauteur.

Oracle navigateur scripts/browser/verify-signature-pad.js : Chromium tactile CDP, 12 traits répétés (dont sortie du cadre), 303 touchmove trusted, absence de défilement, effacement/redessin, second doigt, annulation/reprise, perte réelle de capture/reprise, clavier, limites géométriques. Réussi. WebKit Windows : mêmes contrôles via événements DOM TouchEvent pour les gestes et vrai pointeur pour la capture ; réussi. Ces gestes WebKit synthétiques ne valident pas l’arbitrage natif d’un iPhone physique.

UI tsc et lint ciblé réussis. Vérification Wallet/Astro, téléchargement PDF et déploiement encore en cours ; ne pas les considérer acquis avant mise à jour ci-dessous. Captures locales dans output/playwright, données techniques uniquement.

## Contrôles avant publication

- Types UI/Wallet et Astro réussis, zéro erreur, cinq hints historiques ; lint ciblé réussi.
- Build Astro réussi ; check-www réussi : 50 pages HTML, 18 miroirs, zéro orphelin, budgets JS respectés (accueil 99 336, lettre 100 817 octets gzip).
- Lettre LAMal du build final : gestes tactiles CDP, effacement et reprise, téléchargement réel d’un PDF A4 d’une page, 48 086 octets. Rendu Poppler inspecté : tracé correctement placé et proportions conservées. Données TEST TECHNIQUE - NE PAS ENVOYER, aucune lettre transmise à un assureur. L’annuaire production refuse l’origine locale par CORS ; la saisie manuelle existante a été utilisée pour ce test.
- Panneau LSA dans WebKit : 320×568, 390×844, 844×390 ; aucun débordement horizontal, dessin visible, ratio 3:1 ; panneau dans le flux sous 600px de hauteur. Hauteur réservée mise à jour par ResizeObserver.
- Incident outillage : l’installation du WebKit du CLI a nettoyé l’ancien cache Chromium ; navigateur attendu par le dépôt réinstallé avec PLAYWRIGHT_SKIP_BROWSER_GC=1, check-www ensuite réussi. Aucun changement de dépendances.

Publication encore à exécuter, images de retour arrière www:69c81eb / apps:7823f27 ; API et base inchangées.
