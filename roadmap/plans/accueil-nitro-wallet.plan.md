# Accueil Nitro et entrée Wallet

Demande de Sébastien, développement local uniquement. Le périmètre s’étend des explorations à l’accueil du site Astro. L’identité et le contenu des autres pages migreront progressivement. Aucune publication, modification de compte distant ou collecte de données personnelles.

## Décisions et limites

- G-13, G-17, PROG-24. Intégrer le contenu, la navigation, les animations, les partenaires et les dialogues dans la vraie route Astro. Conserver le parcours 3e pilier antérieur comme page dédiée, avec ses outils et son test de pause. Ne pas remplacer les autres parcours.
- MKT-03/04/07/09, SEO-06, GEO-01. Rendre le contenu en HTML statique avec les métadonnées partagées, le consentement, le texte français, la FAQ et ses données structurées. Isoler le style Nitro. Vérifier les droits des ressources de la maquette avant toute diffusion publique.
- L’éditeur et la bibliothèque des maquettes sont réservés au serveur de développement local. Préserver le brouillon par chemin, les tailles d’écran, l’import et l’annulation. Aucun panneau ni archive de travail dans le site construit.
- AUTH-01/02/11. Le lien commun du bandeau et du pied de page ouvre l’accueil Wallet pour une session valide, ou l’authentification hébergée pour un visiteur anonyme. Préserver les retours enregistrés, la réauthentification explicite et les autres surfaces. Ne jamais accepter une URL de retour fournie par le navigateur.
- DEL-01. Recalibrer les 14 logos selon les proportions du bloc partenaires d’ElevenLabs sur la maquette et la page Astro. Conserver les deux rangées sur ordinateur et la couleur au survol. Sauvegarder sur une branche Git distincte, sans fusion ni déploiement. Écarter les ressources de travail privées et les copies du site de référence.

## Vérifications G-18

1. Rejouer la session active, absente et périmée et vérifier le retour fixe avec les fixtures locales d’identité. S’arrêter au formulaire WorkOS pour le contrôle en ligne sans identifiants.
2. Vérifier dans Chrome la page officielle sur mobile et ordinateur, les liens internes, le calculateur, le mouvement réduit et l’édition, y compris après rechargement.
3. Vérifier le build statique, l’absence des outils d’édition, les liens et la page 3e pilier. Laisser le serveur de développement disponible. Aucun déploiement.

## Journal de vérification locale

- Vérifié, AUTH-01/02/11. Les deux nouveaux tests de l’entrée Wallet échouaient avant le contrôle de session. Après modification, les 21 tests de `identity.routes.test.ts` passent sur PostgreSQL isolé avec un double WorkOS. Les cas couvrent sessions active, absente, invalide, expirée ou révoquée, panne du fournisseur, parcours explicites et destination fixe du callback. L’API locale amène effectivement un navigateur sans session au formulaire hébergé WorkOS. La vérification s’est arrêtée avant saisie d’identifiants.
- Vérifié, MKT-03/04/07/09 et SEO-06. Le premier contrôle a signalé le nom de l’organisation absent du texte visible. Le texte du conseiller le précise désormais. La construction Astro réussit et `node scripts/check-www.mjs` passe sur les 47 routes, 2 856 liens locaux et 111 ancres, avec zéro page orpheline. Les simulateurs et les liens éditoriaux ont été déplacés vers `/bilan-3e-pilier`. Aucun script d’édition dans le build.
- Vérifié, G-18. Le script `node scripts/check-www-editor.mjs` contrôle l’accès au Wallet, la mise en page de 320 à 1 479 px, la modification du titre, Ctrl+Z, la bibliothèque, l’aperçu à 390 px, la persistance et l’isolement des essais entre trois pages. L’éditeur attend l’hydratation des composants React de l’ancien site. Les trois profils, le calculateur, les cinq dialogues, la FAQ et le bouton de pause ont aussi été exercés dans Chrome. Le nouvel accueil a été ouvert dans le navigateur intégré.
- Vérifié. Les contrôles TypeScript de l’API et d’Astro, le lint ciblé et `git diff --check` passent. Astro signale trois suggestions préexistantes dans CompareTab et HyperionPage. Le journal du serveur de développement signale encore un avertissement React « Invalid hook call » déjà observé avant l’intégration, sans échec dans les contrôles navigateur.
- Fait non vérifié avec un compte réel. La réutilisation et la création de session après connexion ont été testées avec le double WorkOS. Les ressources des explorations, notamment les droits de diffusion, restent à valider avant une publication. Aucun déploiement.
- Vérifié avant sauvegarde. La maquette et Astro affichent les 14 logos redimensionnés à 1 479, 390 et 320 px, sans défilement horizontal. Le survol du logo CSS restaure les couleurs. Le build et les contrôles du site passent à nouveau.
- Vérifié sur une copie des ressources sélectionnées pour Git. Un premier essai a révélé que le panneau réclamait Waldenburg en son absence. Le serveur local écarte maintenant les déclarations de fontes manquantes des feuilles de composition. Le contrôle de l’éditeur passe avec et sans les polices privées.
