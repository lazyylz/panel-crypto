# Test sur le passé : protocole fixé avant de regarder les résultats

Écrit le 24 décembre 2026. Les règles et réglages sont ceux de `scripts/score.mjs`, enregistrés dans le dépôt avant le premier calcul sur l'historique.

## Ce qui est testé
- Le score (4 familles d'une voix : prix, économie, Bourse tech, argent), chaque jour depuis janvier 2018.
- Les signes de retournement : zone basse (MVRV sous 1), argent, contexte, prix.

## Pas de triche avec le futur
- Chaque donnée ne sert qu'après son délai de publication : 45 jours pour l'inflation, 40 pour l'emploi, 1 à 2 jours pour le reste.
- Les achats et ventes simulés se font au prix de clôture du lendemain.
- Limite connue : les chiffres d'emploi sont les chiffres révisés, pas ceux publiés à l'époque.

## Questions
1. Que disaient le score et les signes à chaque creux, et combien de temps après ont-ils changé ?
2. Que devient le bitcoin 90 et 180 jours après chaque verdict, comparé à un jour quelconque ?
3. Fausses alertes : quand 2 ou 3 signes sur 3 s'allument après au moins 30 jours éteints, le prix est-il plus haut ou plus bas 180 jours plus tard ?
4. Le score fait-il mieux que garder du bitcoin, ou que suivre la seule moyenne sur 200 jours ? Deux façons de l'utiliser : investi sauf verdict baissier, investi seulement si haussier. Coût de 0,5 % par ordre (frais, écart achat-vente, glissement).
5. Le résultat tient-il sur 2018-2021 et sur 2022-2026 pris séparément ?
6. Tient-il quand on bouge les réglages un par un (seuil du verdict, moyenne sur 150 ou 250 jours, seuils des stablecoins, de la Bourse et de l'économie) ou quand on retire une famille ?
7. Est-ce de la chance ? On décale le score au hasard dans le temps (1 000 tirages : mêmes durées, mauvais moments) et on regarde combien de fois il fait aussi bien.

## Creux et sommets
Un sommet est retenu si le prix perd ensuite au moins 50 %. Un creux est retenu si le prix double ensuite. Ces dates ne se connaissent qu'après coup : elles servent à raconter le passé, pas à décider.

## Engagement
Si le score n'apporte rien, c'est écrit. Les réglages ne sont pas retouchés pour embellir le résultat.

## Hors test
Piratages, nouveaux jetons et réglementation : ils sortent du score. Les flux des ETF n'existent que depuis janvier 2024, donc un seul cycle.
