# Recherche Google et Bing sur CoverView · 31 décembre 2026

[Plan et recette du futur accueil](../plans/nitro-indexation.plan.md) · [Exploitation](../../deploy/production/README.md) · [Décision d’indexation](../../apps/www/README.md#indexation-et-bots)

## Vérifié

- Le site public utilise www `1984b94` de la branche `codex/nitro-release`, construit sur la base de production `39e63f6`. La livraison ne modifie aucun texte ou visuel visible de l’accueil. Les six autres conteneurs ont conservé leurs identifiants. Les sept services sont sains.
- Astro check et ESLint ciblés sans erreur. Vitest a passé les six tests du schéma éditorial. L’oracle Chromium a vérifié les deux builds, 56 routes HTML et le vrai 404, aucune page orpheline. Zéro URL annoncée en préversion et 14 dans le build ouvert. L’image amd64 testée sans réseau a passé les contrôles Caddy. Après transfert, les sept couches et les empreintes de l’archive et du fichier Caddy ont été comparées.
- En HTTPS, les 14 pages du [sitemap](https://coverview.ch/sitemap.xml) répondent 200 avec un H1, la canonical attendue, une directive indexable, les textes alternatifs sociaux et du JSON-LD. Même sélection dans [llms.txt](https://coverview.ch/llms.txt). Le visuel de partage JPEG de 44 490 octets est servi. Les dix URL contrôlées hors sélection conservent noindex. Le miroir Markdown testé le reçoit de Caddy. La preuve publique IndexNow est accessible.
- [Google Search Console](https://search.google.com/search-console/sitemaps?resource_id=https%3A%2F%2Fcoverview.ch%2F) a validé le préfixe HTTPS via le DNS existant, traité le sitemap et découvert 14 pages. L’inspection signalait l’accueil déjà indexé malgré le blocage antérieur. Google a accepté la demande de réexploration de cette page. La notification IndexNow des 14 adresses a reçu HTTP 202. Aucune modification DNS, aucun partage du profil Google avec Microsoft.
- Les trois passages de Lighthouse sur chaque profil ont donné 100 en SEO, 97 en accessibilité et 100 en bonnes pratiques. Médianes mobile puis ordinateur pour la performance 56 et 86, pour le LCP 4,7 s et 0,9 s, pour le temps de blocage 1 800 et 300 ms. Sur mobile, l’élément LCP est le visuel d’ouverture v4.png de 563 ko. Mesurer en priorité sa découverte et son redimensionnement, le script NitroHome et les douze contrastes signalés.
- Le contrôle reporté sur la branche de conception passe sur ses 48 pages et sa 404, avec 12 URL si l’on active la publication et zéro par défaut. Cette branche ne contient ni /comparateur-complementaires-2027 ni /resiliation-assurance-maladie. **Avant sa livraison, la réconcilier avec la branche de production pour conserver ces deux URL**, le routage de la racine et le visuel social. Elle n’a pas été déployée.

## Non vérifié et suivi

L’indexation finale de toutes les URL, leur classement, la reprise par les IA et les performances terrain restent à mesurer. L’autorisation automatique a refusé le partage du nom, de la photo et de l’adresse e-mail Google avec Bing. La console privée Bing Webmaster Tools n’a pas été reliée. La réponse 202 de l’interface publique IndexNow confirme la réception pour traitement. Contrôler la couverture réelle après exploration. La CI distante n’a pas été utilisée comme preuve.

## Retour arrière

Sauvegarde privée de `compose.override.yml`, `www.Caddyfile`, des références d’images et des identifiants des services dans `/var/backups/coverview-astra/20261231-www-before-1984b94`. Contrôler l’état courant et les empreintes SHA256SUMS avant toute restauration. Après avoir confirmé que la configuration n’a pas évolué, remettre les deux fichiers avec leurs propriétaires et modes d’origine. Vérifier la configuration Compose puis recréer uniquement www sur `39e63f6` en suivant le runbook. La configuration de retour ferme de nouveau l’indexation. Aucun retour arrière exécuté.

## Périmètre

G-18, MKT-03, SEO-01/04/06/08/09, GEO-02/03/05, DEL-07. Session Codex GPT-6, effort non communiqué. Aucune dépendance ajoutée au projet. Lighthouse a été utilisé hors du projet. Aucun changement de données applicatives, de permissions, de migration, de job, d’événement ou de salle. La propriété et la soumission du sitemap persistent chez Google. L’option publique du build et les vérifications facultatives des consoles figurent dans le README de www. Aucune dérogation technique supplémentaire.
