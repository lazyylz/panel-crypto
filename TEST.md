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

---

# Résultats, relevés le 24 décembre 2026

Données du 1er janvier 2018 au 23 décembre 2026. Les chiffres sont recalculés à chaque relevé dans `data/test.json` : ils peuvent bouger un peu.

**Conclusion : le score décrit le climat, il ne prévoit pas la suite. Aucune règle n'a été changée après le test.**

1. **Aux creux.** Score de −1 (décembre 2018), −1 (mars 2020), +1 (juillet 2021), −4 (novembre 2022). 2 signes sur 3 allumés 94, 48, 0 et 90 jours après, avec un prix remonté de 25, 77, 0 et 48 %.
2. **180 jours après** (médiane, part de hausses) : verdict baissier +18 % et 59 %, mitigé +16 % et 57 %, haussier +7 % et 54 %, jour quelconque +11 % et 56 %. Après 90 jours : +4 %, +6 %, −1 % et +2 %.
3. **Alertes.** 2 signes sur 3 : 12 allumages, prix plus haut 180 jours après dans 8 cas sur 11. 3 signes sur 3 : 9 cas sur 13. Les 4 allumages de 2 signes depuis le sommet d'octobre 2025 sont tous sous leur prix de départ.
4. **Suivre le score** (0,5 % par ordre). Garder : ×3,17, pire chute −81 %. Moyenne 200 jours seule : ×3,74, −60 %. Investi sauf baissier : ×4,35, −80 %. Investi seulement si haussier : ×3,30, −60 %.
5. **Par période**, dans le même ordre. 2018-2021 : ×3,13, ×2,02, ×2,86, ×2,07. 2022-2026 : ×0,99, ×1,85, ×1,48, ×1,60. L'avantage n'existe que sur la seconde.
6. **Sensibilité.** Investi sauf baissier va de ×3,25 à ×7,56 selon la variante, investi seulement si haussier de ×1,16 à ×5,81. Résultat instable. Des variantes font mieux que les règles du panel : les adopter après coup serait de la suroptimisation.
7. **Chance.** Les mêmes décisions décalées au hasard font aussi bien dans 18 % des tirages (sauf baissier), 19 % (si haussier), 14 % (moyenne 200 jours). Rien ne se distingue nettement du hasard.

## Ajouté ou corrigé après les premiers résultats
- Ajouté, pour décrire seulement : le comportement aux sommets, les entrées en zone basse depuis 2010, le test de chance sur la zone basse, la durée passée en zone basse, le temps mis pour doubler.
- Corrigé : le 1er janvier 2018 était compté comme un allumage de 2 signes sur 3, alors qu'ils étaient déjà allumés en décembre 2017. C'était contraire à la question 3. Le résultat passe de 8 cas sur 12 à 8 sur 11.

## Zone basse
Dans cette zone, le prix a fait +72 % en 180 jours (médiane, 89 % de hausses) contre +5 % en dehors. Placée au hasard dans le temps, elle fait aussi bien dans 0,7 % des cas. À lire avec prudence : 3 baisses seulement depuis 2018, un indicateur connu parce qu'il a bien marqué les anciens creux, et des pertes de 11 à 56 % après l'entrée lors des 5 épisodes de 2011 à 2022.

## Limites
- Peu de cycles, donc peu de cas indépendants.
- La famille « argent » était bull 81 % du temps en 2018-2021, et les taux neutres 95 % du temps : ils apprennent peu sur cette période.
- Un seul cycle avec les flux des ETF.
- Bitcoin seulement. Rien n'a été testé sur d'autres jetons.
- Un backtest ne garantit rien.

---

# Deuxième question : existe-t-il des signes qui tournent plus tôt ?

Protocole écrit le 24 décembre 2026, avant tout calcul sur ces indicateurs. Demande : des signes plus précoces, dont ceux qu'affichent CryptoQuant et CoinGlass.

## Candidats, avec leurs réglages habituels, sans en essayer d'autres
| Indicateur | Allumé quand | Historique |
|---|---|---|
| Moyenne 50 jours | clôture au-dessus | 2010 |
| Moyenne 100 jours (proche du prix d'achat des détenteurs récents) | clôture au-dessus | 2010 |
| RSI 14 jours | repasse au-dessus de 30 | 2010 |
| MACD hebdomadaire (12, 26, 9) | au-dessus de son signal | 2010 |
| Rebond de 20 % | 20 % au-dessus du plus bas de 90 jours | 2010 |
| MVRV | repasse au-dessus de 1 | 2010 |
| Rubans de hachage (mineurs) | moyenne 30 jours repasse au-dessus de la moyenne 60 jours | 2010 |
| Multiple de Puell (revenus des mineurs) | repasse au-dessus de 0,5 | 2011 |
| Solde des plateformes | plus de bitcoins sortis qu'entrés sur 30 jours | 2011 |
| Adresses actives | moyenne 30 jours au-dessus de la moyenne 365 jours | 2010 |
| Taux de financement Binance | moyenne 7 jours redevient positive | 2020 |
| AHR999 | repasse au-dessus de 0,45 | 2011 |

Un signe « repasse » reste allumé 30 jours. Les données de la chaîne servent avec un jour de retard.

Non testables ici, faute d'historique gratuit : SOPR, prix d'achat exact des détenteurs récents, prime Coinbase, liquidations, intérêt ouvert.

## Comment les juger
- **Avance** : nombre de jours entre chaque creux confirmé (2018, 2020, 2021, 2022) et le premier jour allumé, comparé à « 2 signes sur 3 » du panel. Un signe déjà allumé le jour du creux n'apprend rien.
- **Réussite** : part des allumages (après 30 jours éteints) où le prix est plus haut 180 jours après.
- **Faux départ** : allumage suivi, dans les 180 jours, d'une clôture au moins 20 % plus bas.

Un candidat est retenu s'il remplit les quatre conditions :
1. plus tôt que « 2 signes sur 3 » sur au moins 3 creux sur 4 (2 sur 3 si l'historique commence en 2020) ;
2. réussite au moins égale à celle de « 2 signes sur 3 » ;
3. pas plus de faux départs, en proportion ;
4. réussite supérieure à celle d'un jour quelconque aussi avant 2018, quand les données existent.

Avec 12 candidats, un ou deux peuvent réussir par chance. Un candidat retenu serait affiché pour information, sans entrer dans le score.

## Résultats de la deuxième question, 24 décembre 2026

**Aucun candidat ne remplit les quatre conditions. Rien n'est ajouté au score ni aux signes.** Plus un signe tourne tôt, plus il se trompe.

Retard en jours après chaque creux, puis fiabilité depuis 2018. « Déjà » : allumé avant le creux, donc sans information.

| Indicateur | 2018 | 2020 | 2021 | 2022 | Réussite | Faux départs | Réussite avant 2018 |
|---|---|---|---|---|---|---|---|
| **2 signes sur 3 (panel)** | 94 | 48 | déjà | 90 | 8/11 (73 %) | 3/12 (25 %) | pas de données |
| Moyenne 200 jours (dans le panel) | 108 | 48 | 20 | 65 | 5/7 (71 %) | 4/8 (50 %) | 2/4 |
| Moyenne 50 jours | 22 | 35 | 5 | 56 | 12/20 (60 %) | 10/21 (48 %) | 9/11 |
| Moyenne 100 jours | 66 | 48 | 10 | 64 | 9/14 (64 %) | 8/15 (53 %) | 6/8 |
| RSI 14 jours au-dessus de 30 | déjà | 7 | 175 | 1 | 8/15 (53 %) | 8/15 (53 %) | 9/13 |
| MACD hebdomadaire | 64 | déjà | 33 | déjà | 6/11 (55 %) | 6/11 (55 %) | 5/7 |
| Rebond de 20 % | 5 | 7 | 6 | 65 | 10/15 (67 %) | 9/16 (56 %) | 7/8 |
| MVRV au-dessus de 1 | 109 | 2 | 364 | déjà | 3/4 (75 %) | 1/4 (25 %) | 3/5 |
| Rubans de hachage | 27 | 44 | 19 | 67 | 11/15 (73 %) | 7/15 (47 %) | 5/6 |
| Puell au-dessus de 0,5 | 8 | 6 | déjà | déjà | 4/5 (80 %) | 1/5 (20 %) | 2/3 |
| Sorties des plateformes | 40 | déjà | 10 | déjà | 12/19 (63 %) | 10/19 (53 %) | 10/14 |
| Adresses actives | 67 | déjà | 260 | 7 | 7/9 (78 %) | 3/9 (33 %) | pas de données |
| Financement positif | pas de données | 15 | déjà | 15 | 7/11 (64 %) | 3/11 (27 %) | pas de données |
| AHR999 au-dessus de 0,45 | déjà | 12 | 373 | déjà | 7/8 (88 %) | 7/10 (70 %) | 4/4 |

Un jour quelconque : 56 % de hausses à 180 jours depuis 2018, 75 % avant 2018.

- **Les plus proches.** Les rubans de hachage passent les conditions 1, 2 et 4, mais avec presque deux fois plus de faux départs. Le financement passe la condition 1 et rate de peu les conditions 2 et 3, sur deux creux seulement.
- **Le piège des signes rapides.** Pendant les baisses de 2018, 2021-2022 et 2025-2026, la moyenne 50 jours s'est allumée 9 fois avant le plus bas, et le prix a ensuite perdu 20 à 57 %.
- **Seuil de faux départ.** Avec 10 ou 15 % au lieu de 20 %, le classement change un peu et l'avantage de « 2 signes sur 3 » se réduit (58 et 50 % de faux départs). Peu de cas, donc ces écarts sont fragiles.
- **Non testés.** SOPR, prime Coinbase et liquidations : pas d'historique long gratuit. Seul repère trouvé : au creux de 2022, [Glassnode](https://research.glassnode.com/the-week-onchain-week-06-2023/) ne voyait le SOPR des détenteurs récents durablement au-dessus de 1 que début février 2023, soit au même moment que « 2 signes sur 3 ».

Données : [Coin Metrics](https://github.com/coinmetrics/data) jusqu'au 23 mai 2026 pour les mineurs, les adresses et les plateformes, et jusqu'au 23 décembre 2026 pour le prix et le MVRV ; [Binance](https://data.binance.vision/) de janvier 2020 à novembre 2026 pour le financement. Les retards et la fiabilité de la moyenne 50 jours, des rubans et du financement ont été recalculés par un second programme, avec le même résultat.
