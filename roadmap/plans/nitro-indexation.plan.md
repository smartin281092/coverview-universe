# Ouvrir coverview.ch à la recherche · 31 décembre 2026

Demande explicite du propriétaire. Session Codex GPT-6, effort non communiqué. Une session pour mettre en ligne le référencement du site existant et conserver les critères de recette du futur accueil Nitro.

## Objectif et décisions

| Réf. | Question | Décision | Preuve |
|---|---|---|---|
| SEO-04 | Quelle version publier ? | Isoler www sur la branche de livraison de la version 39e63f6, sans fusion du chantier graphique. Réutiliser le correctif sur la branche de travail. | Inventaire SSH et Git. |
| SEO-06 | Quels contenus ouvrir ? | Liste positive commune au HTML, au sitemap et à la découverte IA. Exclure les parcours privés, variantes, brouillons, contenus annoncés et exemples non validés. Construction locale fermée par défaut. | Demande d’indexation du domaine public et politique de préversion. |
| GEO-02 | Quels robots ? | Autoriser la découverte Google, Bing et la recherche IA. Conserver le refus des agents d’entraînement distincts. | Demande SEO et GEO. |
| SEO-09 | Comment notifier ? | Annoncer le sitemap, utiliser les accès vérifiés disponibles et notifier Bing par IndexNow. Aucun changement DNS, aucune identité tierce. | L’acceptation d’une soumission ne prouve pas l’indexation. |

## Vérifications et risques

- [x] V0–V2 · Contrôler le build fermé puis le build public, les directives, les liens entrants, les canoniques, la cohérence JSON-LD, les images de partage et le sitemap.
- [x] V3 · Vérifier le conteneur, les URL publiques et refusées sur HTTPS, les sept services et la possibilité de repli. Relever séparément les soumissions aux moteurs.
- [x] Conserver les critères SEO et GEO à la finalisation des textes, illustrations et avis. Aucun changement du contenu visible dans cette livraison.

Périmètre www, CI et exploitation du seul service statique, sans nouveau droit applicatif, donnée privée, migration, événement, salle ou job. Références G-04/13/17/18, MKT-01/03, SEO-01–09, GEO-01–06, TEST-07, DEL-07, HOST-03, ENV-05. Aucune reprise des serveurs retirés. Sauvegarder la configuration effective et conserver l’image précédente. Si la version du serveur a évolué, comparer avant d’intervenir.

## Journal

- [Livraison vérifiée et suivi des moteurs](../evidence/nitro-indexation.md). Avant le prochain déploiement, conserver les deux routes du comparateur complémentaire et de la lettre de résiliation présentes en production et absentes de la branche de conception.

- Le routage actif, les images et la santé des sept services ont été vérifiés par le chemin opérateur du runbook. L’accès sans privilège au répertoire protégé a été refusé comme prévu.

## Recette de l’accueil Nitro à la fin du chantier éditorial

À exécuter **avant la publication de la nouvelle page**. Conserver les deux premières sections validées et les trois ancres d’entrée. La version en ligne reste la référence tant que le chantier n’est pas publié.

1. Vérifier l’intention principale « courtier en assurances à Genève ». Répartir les recherches spécialisées entre services, bilan, audit, comparateur et recherche LPP. Relier le profil, la méthode et les preuves depuis le paragraphe concerné. Conserver un H1, une hiérarchie H2/H3 logique, des liens descriptifs et un contenu utile sans JavaScript. Donner à chaque ancre une réponse autonome, même si le visiteur a sauté la présentation du courtier.
2. Publier en HTML le tableau des offres, les hypothèses, les limites et les actions. Légender les cas fictifs. Distinguer couverture, prix et franchise. Vérifier les engagements, le registre et les sources avant publication. Identifier les résumés éditoriaux des neuf avis, leur attribution et leur provenance. Vérifier la lecture au clavier et sur écran tactile. Aucun avis inventé, aucune moyenne tirée de la sélection.
3. Vérifier les entités Organization, WebSite, WebPage et Person, les identifiants stables, les coordonnées et la FAQ avec le texte réellement visible. Garder JSON-LD comme représentation unique. Contrôler aussi le RDFa et les microdonnées si des composants en émettent. Éviter doublons, note autoréférentielle et promesse de résultat enrichi. Passer le validateur Schema.org et le test des résultats enrichis Google.
4. Contrôler titre, description, langue fr-CH, canonical absolue sans paramètres, indexabilité, partage Open Graph et cartes X. Vérifier texte, alt, type MIME, dimensions réelles 1200 × 630 et aperçu de partage sur LinkedIn, Facebook, WhatsApp et X. Les requêtes doivent apparaître naturellement dans les réponses. Aucune liste meta keywords.
5. Pour chaque capture du Wallet, utiliser uniquement des données de démonstration, recadrer le point utile, comparer WebP et AVIF à lisibilité égale, définir width, height, srcset et sizes. Texte alternatif utile ou vide pour le décor. Différer les images hors écran. Mesurer l’élément LCP et le charger sans attente. Relever poids transféré, polices et JavaScript par écran.
6. Tester sur téléphone et ordinateur. Comparer la médiane de trois audits Lighthouse dans les mêmes conditions, corriger d’abord les régressions SEO, contraste, accessibilité, LCP, CLS et temps de blocage. Après ouverture, contrôler les données terrain au 75e percentile si disponibles. Viser LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1. Ne pas présenter une mesure de laboratoire comme une mesure terrain.
7. Vérifier les deux builds et la réponse HTTPS avec et sans paramètres. Recontrôler les URL du sitemap, les exclusions, les liens internes et les accès des agents de recherche IA. Inspecter l’accueil dans Search Console après publication et signaler à IndexNow les pages modifiées. Contrôler les résultats et erreurs de couverture, puis mesurer les rendez-vous honorés et les requêtes hors marque. Vérifier les sources citées sur les questions prix, mandat et sinistre.

Références [Google sur les formats structurés](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data?hl=fr), [Google sur la recherche IA](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide?hl=fr), [IndexNow](https://www.indexnow.org/documentation), [Lighthouse](https://developer.chrome.com/docs/lighthouse/overview) et [Web Vitals](https://web.dev/articles/vitals?hl=fr).
