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

## Production — 1 décembre

Frontends www/apps eec5f4a construits sur serveur, sept services sains ; API reste 7823f27, aucune migration. RELEASE=eec5f4a, ancienne configuration conservée dans /var/backups/coverview-astra/20261201-before-eec5f4a/release.env. Tag apps:69c81eb manquant détecté avant mutation, recréé depuis l’image active 7823f27 pour rendre le retour arrière cohérent.

Premier contrôle navigateur : ancienne page encore en cache heuristique (ancien SVG et CSS CoVzvGF0). Le serveur sert bien le nouveau HTML et CSS BNq6Ikl4, confirmé par GET neuf avec paramètre de version. Correction complémentaire : Cache-Control:no-cache sur les documents non versionnés du site ; Wallet possède déjà ce réglage. Cette modification Caddy est déployée séparément comme configuration montée, sans nouvelle version applicative.

Sur le nouveau site public : oracle tactile Chromium réussi (303 touchmove trusted), envoi réel du LSA45 lsa_4e11b067-d8d2-41e0-9a1f-0db026f5eb0e marqué TEST TECHNIQUE SIGNATURE MOBILE - SANS VALEUR CLIENT ; état terminé conservé après rechargement. Email et métadonnées d’archive à confirmer ci-dessous.

## Livraison confirmée

- Configuration Caddy 56aee1a validée avant activation. HTTPS /lsa-45 renvoie Cache-Control:no-cache ; chunk SignaturePad.DamosxM6.js conserve public,max-age=31536000,immutable. Ancien Caddyfile sauvegardé avec release.env. Aucun changement du proxy partagé, du DNS, de l’API ou des données existantes.
- Reçu technique unique lsa_4e11b067-d8d2-41e0-9a1f-0db026f5eb0e : completed, email_state=sent vers sebastien@coverview.ch, un trait de 21 points ; archive 146 836 octets, SHA-256 d0e11cbb33e3ab4bee5038015cb74a1c944604291d0c4dee85007cd55ea73601. L’état sent prouve l’acceptation par le fournisseur, pas la lecture dans la boîte mail.
- Session WebKit neuve sur l’URL publique sans paramètre : oracle conservé réussi, 304 mouvements DOM, effacement/reprise, seconde touche, annulation, capture réelle souris et clavier. Console : zéro erreur, zéro avertissement. Oracle Chromium tactile réel CDP également réussi sur le site publié avant l’envoi.
- Frontières dependency-cruiser : zéro erreur, six avertissements historiques Astro. Aucun package ajouté. Checkout principal non modifié ; artefacts techniques non versionnés dans son output/playwright et .preview.

Limites : pas d’iPhone physique connecté, gestes WebKit injectés explicitement distingués du tactile Chromium piloté par le moteur. Pas de nouvelle validation de connexion WorkOS du propriétaire ni de parcours Wallet authentifié ; le composant commun est inclus dans l’image apps eec5f4a, compilée et saine. Aucun envoi à un assureur. Un seul email technique vers le propriétaire.

Retour arrière : restaurer release.env et www.Caddyfile de /var/backups/coverview-astra/20261201-before-eec5f4a dans /opt/coverview-astra, puis recréer seulement www/apps avec docker compose up -d --no-deps --wait. Les anciens tags sont conservés ; aucune restauration de base requise.
