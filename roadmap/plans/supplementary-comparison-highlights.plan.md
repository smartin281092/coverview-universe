# Mise en évidence par prestation — 22 novembre 2026

Demande utilisateur : montrer dans chaque ligne de la comparaison quel produit est le mieux. Mandat d’exécution courant ; changement borné à cette comparaison, sans note globale ni modification des garanties.

- Ajouter un résultat serveur par tag et sélection de variantes (G-11, BACK-01), via une route publique de lecture POST bornée à quatre produits, contrats Zod et client typé. Réutiliser le catalogue, les erreurs et les protections existantes ; aucune migration.
- Comparaison conservatrice des chiffres : taux plus élevé et/ou plafond plus élevé sans dégradation d’un autre chiffre, période identique, libellé/périmètre, délai et conditions identiques. Ne pas annualiser un plafond pluriannuel, additionner des sous-prestations, deviner un taux/plafond manquant ou mélanger les variantes. En cas d’inconnue ou d’arbitrage taux/plafond : indiquer « À comparer ». Les indicateurs de taux seul ou plafond seul nomment précisément ce chiffre, sans prétendre une supériorité générale.
- Signaler les ex æquo, et distinguer le seul produit avec une prestation relevée d’une meilleure garantie chiffrée. Prix : mettre en évidence le prix de départ le plus bas déjà utilisé par le classement affiché, avec libellé explicite.
- Cellule gagnante vert léger et badge lisible sans couleur seule ; conserver zébrage, sémantique de table, navigation et défilement mobile. Légende courte accessible. Aucun ancien résultat affiché pendant un changement de sélection/variante ; échec explicite avec nouvel essai.
- Oracles : tests métier purs (dominance, égalité, arbitrages, périodes/conditions/données manquantes, variantes, produits inconnus), contrats/transport, contrôles ciblés des types/lint, build/budget WWW, recette réelle bureau/mobile et variantes avec l’API de lecture en mémoire. Limite : nouvelle règle relue et testée dans ce passage (TEST-10), pas d’oracle indépendant ni de validation métier humaine.
- Aucune dépendance, écriture de données, commande/email, LLM, migration ou publication. Les modifications du checkout principal restent intactes.

Terminé : API/contrats/client, indicateurs et légende, tests métier/transport et recette bureau/mobile. [Preuves et limites](../evidence/supplementary-comparison-highlights.md).
