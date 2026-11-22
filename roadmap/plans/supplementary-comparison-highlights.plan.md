# Mise en évidence par prestation — 22 novembre 2026

Demande utilisateur : montrer dans chaque ligne de la comparaison quel produit est le mieux. Mandat d’exécution courant ; changement borné à cette comparaison, sans note globale ni modification des garanties.

- Ajouter un résultat serveur par tag et sélection de variantes (G-11, BACK-01), via une route publique de lecture POST bornée à quatre produits, contrats Zod et client typé. Réutiliser le catalogue, les erreurs et les protections existantes ; aucune migration.
- Comparaison conservatrice des chiffres : taux plus élevé et/ou plafond plus élevé sans dégradation d’un autre chiffre, période identique, libellé/périmètre, délai et conditions identiques. Ne pas annualiser un plafond pluriannuel, additionner des sous-prestations, deviner un taux/plafond manquant ou mélanger les variantes. En cas d’inconnue ou d’arbitrage taux/plafond : indiquer « À comparer ». Les indicateurs de taux seul ou plafond seul nomment précisément ce chiffre, sans prétendre une supériorité générale.
- Signaler les ex æquo, et distinguer le seul produit avec une prestation relevée d’une meilleure garantie chiffrée. Prix : mettre en évidence le prix de départ le plus bas déjà utilisé par le classement affiché, avec libellé explicite.
- Cellule gagnante vert léger et badge lisible sans couleur seule ; conserver zébrage, sémantique de table, navigation et défilement mobile. Légende courte accessible. Aucun ancien résultat affiché pendant un changement de sélection/variante ; échec explicite avec nouvel essai.
- Oracles : tests métier purs (dominance, égalité, arbitrages, périodes/conditions/données manquantes, variantes, produits inconnus), contrats/transport, contrôles ciblés des types/lint, build/budget WWW, recette réelle bureau/mobile et variantes avec l’API de lecture en mémoire. Limite : nouvelle règle relue et testée dans ce passage (TEST-10), pas d’oracle indépendant ni de validation métier humaine.
- Aucune dépendance, écriture de données, commande/email, LLM, migration ou publication. Les modifications du checkout principal restent intactes.

Livraison initiale terminée : API/contrats/client, indicateurs et légende, tests métier/transport et recette bureau/mobile. [Preuves et limites](../evidence/supplementary-comparison-highlights.md).

## Ajustement demandé : cellules seules et prestations partagées

Demande suivante : retirer les tags des cellules gagnantes et appliquer la même surbrillance lorsque plusieurs produits ont des prestations. Elle remplace le filtre initial exigeant des libellés/conditions identiques.

- Retirer les badges visibles par cellule, prix compris ; conserver une description pour lecteur d’écran et une infobulle précisant le chiffre retenu. Garder la légende globale et le bord vert.
- Comparer les chiffres disponibles dans tous les produits présents : taux et plafonds si leurs périodes sont identiques ; sinon le taux seul, ou le plafond seul si c’est la dimension commune. Conditions/libellés différents ne bloquent plus cet avantage **chiffré indicatif**, sans prétendre comparer les garanties complètes.
- Pour plusieurs sous-prestations, comparer leurs ensembles : chaque chiffre concurrent doit être égalé ou dépassé par une vraie sous-prestation du produit gagnant. Ne jamais fabriquer un couple taux/plafond à partir de deux garanties différentes. Variantes mélangées, aucune dimension commune ou compromis entre chiffres comparables : pas de vainqueur forcé.
- Actualiser les tests métier à cette règle demandée, vérifier les lignes partagées du couple affiché, le retrait des tags et le rendu bureau/mobile, puis build et contrôles WWW. Aucune nouvelle dépendance, route ou migration.

Ajustement terminé : tags de cellules retirés ; 9 des 10 lignes partagées du couple affiché mises en évidence (dont une égalité), cas sans base commune laissé neutre. Tests, types, lint, builds et contrôle WWW passés ; recette bureau/mobile consignée dans les preuves.
