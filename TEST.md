# Affichage : tendance et valorisation regroupées (26 décembre 2026)

- **Problème.** Deux lignes séparées passaient pour deux confirmations. Leur corrélation est de 0,75 (phase 2, partie G).
- **Changement.** La page les montre ensemble, sous « Où en est le cycle ? », avec une explication et la part des jours passés dans chaque combinaison depuis 2018. Affichage seulement : aucune règle ne change, la version reste la 3.1.

---

# Phase 2 : audit de robustesse (26 décembre 2026)

Protocole écrit le 26 décembre 2026, avant les calculs de cette partie. Aucune règle du panel ne change : la version reste la 3.1, et le site n'est pas modifié. Les scripts sont hors du dépôt.

**Ce que j'avais déjà vu.** Tous les résultats ci-dessous dans ce fichier. Le passé du bitcoin et de XRP n'est donc plus une donnée neuve : ce test peut écarter une idée, il ne peut pas en valider une à lui seul. Les autres cryptos de Binance (partie E) n'ont jamais été regardées dans ce projet.

**Conventions.** Décision à la clôture, ordre à la clôture suivante, 0,5 % par ordre sauf mention. Mesure principale : écart annuel de rendement logarithmique et ratio de Sharpe, avec une fourchette à 90 % par tirages de blocs de 90 jours, les deux stratégies étant tirées aux mêmes dates. La liquidité hors marché rapporte 0, puis le taux américain à 3 mois en variante.

## Affichage : actualités lues par API (26 décembre 2026)

Demandé par Loulou. Les deux thèmes tenus à la main, hors contexte, sont maintenant lus automatiquement. Aucune règle comptée ne change.

- **Déblocages.** Même règle (bear au-dessus de 2 Md$ sur 30 jours). Source : le fichier public que lit la page de DefiLlama, paliers à venir plus rythme quotidien sur 30 jours. Le premier calcul donne environ 0,86 Md$, contre 834 M$ relevés à la main le 23 décembre. Ce fichier n'est pas une API documentée : il peut disparaître, et le thème sera alors signalé.
- **Réglementation.** Plus d'avis bear, neutre ou bull : un programme ne sait pas dire si un texte aide ou freine. La page liste les derniers textes du Federal Register dont le titre parle de crypto. Les lois votées par le Congrès n'y figurent pas.

## A. Contester ×4,35 contre ×3,74
1. Refaire les chiffres de la version 2 avec le code d'origine, arrêté au 23 décembre 2026.
2. Écart entre les deux stratégies : fourchette avec des blocs de 30, 90 et 180 jours, contribution des plus gros épisodes, années nécessaires pour que cet écart soit détectable.
3. Part des dates de départ et des fenêtres de 3 ans où l'une bat l'autre.
4. Même comparaison en retardant l'ordre de 0 à 7 jours, et avec 0 à 2 % de coût par ordre.
5. Test de hasard : tous les décalages au lieu de 1 000 tirages, nombre de décalages vraiment indépendants, puis deux autres tests. (a) Des signaux au hasard de même persistance. (b) Des prix recomposés par blocs de 20 jours, qui gardent la volatilité par paquets mais cassent les longues tendances, avec la moyenne 200 jours recalculée dessus.
6. Essais multiples : « Reality Check » de White sur toutes les variantes comparées au fait de garder, puis à la moyenne 200 jours, et probabilité de suroptimisation (CSCV) sur une grille de moyennes.
7. Pire chute : distribution par tirages de blocs, et perte par rapport à la mise selon la date d'entrée.

## B. Biais cachés
Test de troncature (recalculer un jour passé en effaçant tout le futur), dates réelles de publication pendant la fermeture de l'administration américaine fin 2025, effet du retrait du thème révisé (emploi), dépendance à chaque cycle.

## C. Architectures candidates sur le bitcoin
Réglages habituels, fixés ici, sans en essayer d'autres :
1. **Référence.** Moyenne 200 jours lue le dimanche.
2. **Ensemble de tendances.** Part investie = part des 4 moyennes (50, 100, 200, 300 jours) sous le prix, lue le dimanche.
3. **Momentum.** Investi si le prix est plus haut qu'il y a 365 jours, lu le dimanche.
4. **Volatilité.** Part investie = 40 % divisé par la volatilité annualisée des 30 derniers jours, 100 % au plus, lue le dimanche.
5. **Tendance et volatilité.** Produit de 1 et 4.
6. **Régimes de marché.** Modèle à deux états cachés (rendements hebdomadaires gaussiens), réestimé chaque année sur le seul passé, investi si la probabilité filtrée de l'état au meilleur rendement moyen dépasse 50 %.
7. **Tendance et liquidité.** Investi si 1 est investi et si la liquidité nette américaine (bilan de la Fed moins compte du Trésor moins prises en pension) monte sur 13 semaines.

Un candidat est retenu seulement si, face à la référence : la fourchette à 90 % de l'écart de Sharpe exclut zéro ; l'écart a le même signe sur 2011-2017, 2018-2021 et 2022-2026 ; il reste du même signe sur XRP ; et il tient avec 1 % de coût et une semaine de retard.

**Pouvoir de prévision.** Neuf variables, une par idée : écart à la moyenne 200 jours, momentum 90 jours, MVRV, volatilité 30 jours, flux des plateformes sur 30 jours, adresses actives, liquidité nette américaine, bilans Fed + BCE + Banque du Japon en dollars, dollar. Deux cibles à 13 semaines : le rendement, et le risque (volatilité réalisée). Corrélation de rang, valeur p par décalages circulaires, correction de Holm sur les 18 tests.

## D. XRP, protocole indépendant
1. Historique depuis août 2014. Régimes datés après coup avec la règle des cycles, performance par régime, part du gain total due aux meilleures semaines.
2. Réglages choisis sur XRP seul : au 1er janvier de chaque année depuis 2018, on retient la moyenne (50, 75, 100, 150, 200, 250, 300 ou 400 jours) au meilleur Sharpe sur tout le passé, et on l'applique à l'année suivante.
3. Comparé à : garder, moyennes fixes de 50, 100 et 200 jours, tendance du bitcoin appliquée à XRP, et force relative (XRP/BTC au-dessus de sa moyenne 200 jours).
4. Même critère que la partie C, mais face au fait de garder.

## E. Autres cryptos
Toutes les paires USDT de Binance cotées avant 2023 avec au moins 400 jours, y compris celles retirées de la cote, hors stablecoins, monnaies classiques et jetons à levier. Moyenne 200 jours du dimanche contre garder. But : mesurer le biais du survivant, et tester la règle sur des données jamais regardées ici.

## F. Un investisseur qui accumule
100 € par mois, sans revente, pendant tout l'historique, sur BTC et XRP. Comparés au même budget : achat constant ; suspendre quand le prix est élevé ; doubler quand il est bas ; n'acheter qu'en tendance haussière ; n'acheter qu'en tendance baissière. Élevé et bas : quart supérieur et inférieur du MVRV dans tout son passé connu (2 ans au moins). L'argent non dépensé est gardé et investi au premier mois permis. Mesure : quantité obtenue par euro versé et valeur finale, liquidités comprises. Contrôle : la même règle décalée dans le temps.

## G. Un score ou trois dimensions
Corrélation entre tendance, valorisation, risque et contexte. Deux dimensions sont dites distinctes si leur corrélation de rang reste sous 0,5 en valeur absolue.

## Résultats de la phase 2, relevés le 26 décembre 2026
Données jusqu'au 25 décembre 2026, sauf la partie A, arrêtée au 23 pour retrouver les chiffres d'origine.

**Conclusion : rien ne montre que le score, la moyenne 200 jours ou l'une des 6 autres architectures fasse mieux que garder. Aucune règle n'est changée.**

**A. ×4,35 contre ×3,74.** Chiffres d'origine retrouvés à l'identique.
- Écart de 1,7 point par an, fourchette à 90 % de −17 à +20 (blocs de 30 ou 180 jours : même conclusion). Sharpe 0,58 contre 0,55. Le score est investi 84 % du temps, la moyenne 200 jours 53 %.
- Ordre retardé de 0 à 7 jours : de ×1,50 à ×4,31 pour la moyenne, de ×3,15 à ×4,35 pour le score. Coût de 1 % : ×2,65 et ×3,12.
- Test de hasard : 19 % avec tous les décalages, mais une dizaine seulement sont indépendants. Ce test ne pouvait donc pas donner un résultat net. Signaux au hasard de même persistance : 14 %. Prix recomposés par blocs de 20 jours : la moyenne 200 jours y garde un avantage au moins égal dans 29 % des cas.
- Essais multiples : 42 variantes, valeur p de 0,56 face au fait de garder et de 0,74 face à la moyenne 200 jours. Suroptimisation : 41 % sur 84 moyennes.
- Pire chute par tirages de blocs, un cas sur vingt : −98 % en gardant, −97 % avec le score, −94 % avec la moyenne 200 jours.

**B. Biais.**
- Troncature : 62 dates recalculées sans le futur, aucune différence.
- Calendrier : l'emploi de septembre 2025 est [sorti le 20 novembre](https://www.bls.gov/bls/2025-lapse-revised-release-dates.htm), le test l'utilisait dès le 11 octobre. Novembre était en avance de 5 jours pour l'emploi et de 2 pour l'inflation.
- Avec 80 jours de délai pour l'inflation et l'emploi, le score fait ×5,66 au lieu de ×4,35 : des données plus vieilles font « mieux », signe de bruit. Sans l'emploi : ×4,05.
- L'avantage de la règle actuelle sur le fait de garder disparaît si on retire 2018, 2022 ou 2026. En euros : ×3,92 contre ×3,79.
- Non vérifiable ici : les corrections après coup de Coin Metrics, de DefiLlama, des ETF et de l'emploi.

**C. Architectures, bitcoin depuis 2018.**

| | Multiple | Pire chute | Sharpe | Écart de Sharpe avec 1 (90 %) | 2011-2017, 2018-2021, 2022-2026 |
|---|---|---|---|---|---|
| 1. Moyenne 200 jours | ×4,03 | −60 % | 0,57 | | |
| 2. Ensemble | ×4,80 | −65 % | 0,62 | −0,17 à +0,26 | +0,17, +0,12, −0,02 |
| 3. Momentum 1 an | ×5,73 | −79 % | 0,64 | −0,30 à +0,45 | −0,25, −0,12, +0,40 |
| 4. Volatilité | ×2,92 | −66 % | 0,49 | −0,58 à +0,42 | +0,19, +0,03, −0,13 |
| 5. Tendance et volatilité | ×3,38 | −41 % | 0,59 | −0,19 à +0,22 | +0,26, +0,12, −0,04 |
| 6. Régimes | ×0,86 | −40 % | 0,06 | −1,18 à +0,13 | −0,39, −0,54, −0,76 |
| 7. Tendance et liquidité | ×3,23 | −56 % | 0,56 | −0,45 à +0,39 | −0,37, −0,06, +0,08 |
| Garder | ×3,36 | −81 % | 0,53 | −0,44 à +0,36 | −0,10, +0,05, −0,13 |

Aucun candidat ne remplit les conditions. La volatilité fait mieux que garder sur XRP depuis 2018 (+0,27, de +0,04 à +0,49), mais moins bien en 2015-2017 (−0,76) : non retenue.

Pouvoir de prévision depuis 2012, après correction de Holm : seuls les flux des plateformes passent, pour le risque (0,02), et plus depuis 2018 (0,36). Volatilité récente vers le risque : 0,09. Rendement : rien sous 0,30.

**D. XRP depuis 2018.** Garder ×0,37. Moyenne choisie sur XRP seul (50 jours chaque année) ×0,63, mais ×0,07 avec 1 % de coût et une semaine de retard. Moyenne 100 jours ×0,10, 200 jours ×0,11. Tendance du bitcoin ×0,82. Force relative ×0,03. Aucune ne remplit le critère. Sans ses 5 meilleures semaines, XRP passe de ×0,39 à ×0,02.

**E. Autres cryptos.** 332 hors bitcoin, XRP et SOL, dont 151 retirées de la cote. Garder : médiane ×0,10, et 13 % seulement finissent au-dessus de la mise. Suivre finit devant garder dans 83 % des cas en multiple, mais 46 % en Sharpe. Portefeuille à parts égales : écart de Sharpe de +0,08, de −0,40 à +0,56. Neuf séries ont été coupées à un changement de jeton (LUNA par exemple).

**F. Accumuler 100 € par mois.** Écart de valeur finale avec l'achat constant :

| | BTC depuis 2012 | BTC depuis 2018 | XRP depuis 2016 | XRP depuis 2018 |
|---|---|---|---|---|
| Suspendre si élevé | −0,3 % | +0,6 % | jamais déclenché | jamais déclenché |
| Doubler si bas | −16,9 % | +1,9 % | −1,2 % | +0,3 % |
| Tendance haussière | +0,8 % | −2,0 % | −31,2 % | −7,9 % |
| Tendance baissière | −85,7 % | −2,7 % | +3,2 % | +7,9 % |

Aucune règle n'est meilleure partout. Précision ajoutée au protocole avant de voir les résultats : « doubler » est financé par une réserve de 20 % des versements.

**G. Dimensions.** Tendance et MVRV : corrélation de 0,75, donc pas distinctes. **La formule « trois lectures indépendantes » de la version 3, plus bas, est fausse.** Risque (volatilité 90 jours) : −0,11 avec la tendance, 0,00 avec le MVRV. Contexte : 0,36 et 0,48, et aucun lien mesurable avec le rendement (p = 0,73) ou le risque (p = 0,80) des 13 semaines suivantes.

---

# Version 3 : trois lectures séparées, sans note globale

Protocole écrit le 25 décembre 2026, avant de programmer la version 3 et avant de calculer ses résultats. La version 2 (le score) et ses résultats sont conservés plus bas, sans retouche.

## Pourquoi changer
- **Problème.** Le score de la version 2 suivait moins bien les cycles que sa seule composante « prix ».
- **Preuves.** Pendant les 5 grandes baisses depuis 2018, il disait « plutôt baissier » 23 % des jours. Le prix était sous sa moyenne 200 jours 73 % des jours. Il changeait d'avis 16 fois par an. Les 3 confirmations répétaient ses familles.
- **Changement.** Trois lectures indépendantes : tendance, valorisation, contexte. Plus de total, plus de confirmations.
- **Bénéfice attendu.** Moins d'éléments, aucun doublon, moins de changements d'avis.
- **Nouveaux risques.** La moyenne 200 jours est en retard. Deux lectures peuvent se contredire, et c'est voulu.

## Les règles
- **Tendance.** Clôture du dernier dimanche (heure UTC) comparée à la moyenne des 200 clôtures qui finissent ce jour-là. Au-dessus : haussière. En dessous : baissière. La lecture ne change qu'une fois par semaine au plus.
- **Valorisation.** MVRV sous 1 : basse. À partir de 2,07 : élevée. Entre les deux : intermédiaire. 2,07 est la limite du quart des jours les plus chers du 1er janvier 2018 au 24 décembre 2026. C'est un repère de description, figé ici, pas un seuil testé.
- **Contexte.** Les 7 thèmes de la version 2, avec les mêmes seuils : inflation, emploi, Fed, taux, Bourse tech, ETF, stablecoins. Chacun est favorable, neutre ou défavorable au risque. Ils sont comptés, jamais additionnés en verdict.
- **Donnée absente ou trop vieille.** Elle est affichée comme absente. Aucune autre donnée ne parle à sa place.

## Ce que j'avais déjà vu
Le passé depuis 2018 n'est pas une donnée neuve. L'audit du 25 décembre avait déjà mesuré la moyenne 200 jours lue le dimanche : 3,7 changements par an depuis 2018 et 2,5 de 2011 à 2017. La moyenne 200 jours et le MVRV sont connus parce qu'ils ont bien marqué les anciens cycles. Le vrai test commence le jour de la mise en ligne de cette version, dans `data/journal.jsonl`.

## Questions, fixées avant le calcul
1. **Retard.** À chaque sommet et à chaque creux, combien de jours avant que la tendance change, et quelle part du mouvement est déjà passée ?
2. **Faux départs.** Un faux départ est un passage à « haussière » qui repasse à « baissière » à un prix plus bas. Combien sur combien ?
3. **Suivre la tendance ou garder.** Décision à la clôture du dimanche, ordre à la clôture du lundi, 0,5 % par ordre. Multiple et pire chute, en partant de 2018, 2020, 2022, 2023 et 2025, et à part de 2011 à 2017.
4. **Hasard.** Écart annuel entre suivre et garder, avec une fourchette à 90 % : 2 000 tirages par blocs de 90 jours consécutifs. Si la fourchette contient zéro, la conclusion est « le test ne permet pas de conclure ».
5. **Sensibilité.** Lecture un autre jour de la semaine, moyenne sur 150 ou 250 jours, coût de 0 ou 1 % par ordre.
6. **MVRV sous 1.** Résultat par entrée dans la zone (deux entrées sont séparées d'au moins 60 jours), et non par jour passé dedans.
7. **XRP.** Mêmes règles de tendance, sans réglage propre. Comparaison avec le bitcoin entre les mêmes dates.

Le contexte n'est pas testé comme signal. Les règles ne seront pas retouchées après avoir vu les réponses.

## Résultats, relevés le 25 décembre 2026
Données jusqu'au 24 décembre 2026. Les chiffres sont recalculés à chaque relevé dans `data/test.json` et `data/xrp.json` : ils peuvent bouger un peu. Aucune règle n'a été changée après le calcul.

**Conclusion : la tendance décrit bien les grandes phases, avec du retard. Rien ne montre que la suivre rapporte plus que garder.**

1. **Retard.** Après les 4 sommets, la tendance est devenue baissière 34 à 95 jours plus tard, quand le prix avait déjà perdu 16 à 45 %. Après les 4 creux, elle est devenue haussière 26 à 113 jours plus tard, à 32 à 79 % au-dessus du plus bas. Elle était baissière 72 % des jours de grande baisse et haussière 75 % des jours de grande hausse.
2. **Faux départs.** 10 sur 16 depuis 2018, 6 sur 7 de 2011 à 2017. 3,7 changements par an depuis 2018.
3. **Suivre ou garder.** 0,5 % par ordre, hors impôts.

| Départ | Garder | Pire chute | Suivre | Pire chute | Ordres |
|---|---|---|---|---|---|
| 2018 | ×3,32 | −81 % | ×4,03 | −60 % | 34 |
| 2020 | ×7,05 | −77 % | ×4,90 | −55 % | 28 |
| 2022 | ×1,03 | −67 % | ×1,49 | −44 % | 20 |
| 2023 | ×2,93 | −66 % | ×1,53 | −44 % | 18 |
| 2025 | ×0,51 | −66 % | ×0,68 | −38 % | 8 |
| 2011 à 2017 | ×15 574 | −93 % | ×15 102 | −84 % | 17 |

4. **Hasard.** Écart moyen de +3 points par an depuis 2018, avec une fourchette à 90 % de −28 à +27. De 2011 à 2017 : −2 points, de −162 à +116. Le test ne permet pas de conclure.
5. **Sensibilité depuis 2018.** De ×2,37 (lecture le vendredi) à ×5,59 (le lundi), contre ×4,03 pour la règle. Moyenne 150 jours : ×3,35. Moyenne 250 jours : ×2,99. Coût nul : ×4,78. Coût de 1 % : ×3,40. Le résultat est instable. Le dimanche n'est pas remplacé par le lundi : ce serait choisir après coup.
6. **MVRV sous 1.** 5 entrées terminées. À 180 jours : +4 % (2011), −21 % (2014), +90 % (2018), +82 % (2020), −23 % (2022). 3 hausses sur 5, médiane +4 %. À un an : 4 hausses sur 5, médiane +87 %. Entre les deux, le prix a encore perdu 11 à 56 %. 5 cas ne font pas une règle. L'entrée du 5 décembre 2026 est trop récente.
7. **XRP.** 22 faux départs sur 26, et 5,9 changements par an. Depuis 2018, suivre donne ×0,11, garder ×0,37. Écart de −11 points par an, fourchette de −48 à +14 : pas de conclusion non plus. Le MVRV de XRP est sous 1 pendant 60 % des jours : ce seuil n'y veut rien dire, donc la page XRP ne donne pas de valorisation. De décembre 2018 à juin 2019, le bitcoin a pris 304 % et XRP 64 %.

Le contexte n'a pas été testé comme signal, et la page le dit.

---

# Version 3.1 : « retournement » non, proche ou en cours

Ajoutée le 26 décembre 2026, à la demande de l'utilisateur du site. Les avis sont ceux de la 3.0 : les deux versions ont donné la même réponse sur 140 000 cas tirés au hasard.

- **Problème.** Le site disait où en est chaque ligne, sans dire si un changement était en train de se faire, ni ce qu'il faudrait.
- **Changement.** Un mot sous chaque ligne, calculé avec les limites déjà en place. Aucun nouvel indicateur.
- **En cours** (tendance seulement). La dernière clôture est de l'autre côté de la moyenne 200 jours, mais pas encore celle d'un dimanche.
- **Proche.** La donnée est tout près de sa limite. Ces marges sont des choix d'affichage, elles n'ont pas été testées : 5 % pour la tendance, 3 % pour le MVRV, 0,1 point pour l'inflation, le chômage et le taux à 10 ans, 30 jours pour la Fed, 2 points pour le Nasdaq, 250 M$ pour les ETF, 0,25 point pour les stablecoins.
- **Risque.** Prendre « en cours » pour une prévision. Le résultat ci-dessous est donc affiché avec le mot.

**Un franchissement en semaine tient-il ?** Compté une fois par semaine au plus, avec les données jusqu'au 24 décembre 2026. « Tenu » veut dire confirmé le dimanche, puis lu dans le même sens pendant 8 semaines.

| | Franchissements | Confirmés le dimanche | Tenus 8 semaines |
|---|---|---|---|
| Bitcoin depuis 2018 | 44 | 32 | 15 sur 43 |
| Bitcoin depuis 2011 | 65 | 47 | 20 sur 64 |
| XRP depuis 2018 | 69 | 49 | 14 sur 67 |

Les cas trop récents pour être jugés sont laissés de côté. Conclusion : un retournement en cours échoue plus souvent qu'il ne tient.

---

# Solana et poids de Ripple

Protocole écrit le 26 décembre 2026, avant de calculer la moindre tendance sur SOL. Aucune règle ne change : la version reste la 3.1.

- **Solana.** Mêmes règles de tendance, sans réglage propre, et mêmes questions que pour XRP : faux départs, suivre ou garder avec sa fourchette, franchissements en semaine, comparaison avec le bitcoin entre les mêmes dates. Le calcul commence à la première lecture possible, 200 jours après la première clôture disponible (août 2020). Je savais déjà que SOL a eu une envolée en 2021, une chute en 2022 et une reprise ensuite.
- **Poids de Ripple.** Ce que ses comptes connus contiennent, lu sur le registre, et ce qui en est sorti entre deux déclarations de l'entreprise. Pas d'avis bear ou bull : deux déclarations ne permettent aucun test.
- **Nouveaux SOL.** Le rythme de création annoncé par le réseau. Pas d'avis non plus.

## Résultats, relevés le 26 décembre 2026
Données de SOL du 28 février 2021 au 25 décembre 2026. Recalculés à chaque relevé dans `data/sol.json`.

**Conclusion : comme pour le bitcoin et XRP, le test ne permet pas de conclure que suivre la tendance rapporte plus que garder.**

- **Faux départs.** 9 sur 11, et 3,9 changements par an.
- **Suivre ou garder.** 0,5 % par ordre. Depuis février 2021 : suivre ×7,17, garder ×4,08. Depuis 2022 : ×0,61 contre ×0,35. Depuis 2023 : ×1,18 contre ×5,41. Depuis 2025 : ×0,48 contre ×0,29.
- **Hasard.** Écart de +13 points par an, fourchette à 90 % de −63 à +71 : pas de conclusion.
- **Franchissements en semaine.** 27, dont 21 confirmés le dimanche et 7 tenus 8 semaines.
- **Face au bitcoin.** Deux grandes hausses, SOL a fait mieux les deux fois. Dans les deux grandes baisses terminées, il a perdu 14 puis 94 %.

**Comptes de Ripple.** Les 88 comptes connus contiennent 34,9 milliards de XRP, dont 30,8 bloqués. L'entreprise en déclarait 36,8 au 30 septembre, dont 31,7 bloqués. XRPSCAN affichait 34,8 milliards bloqués : il compte encore des blocages qui ne sont plus sur le registre. Il ne sert donc qu'à reconnaître les comptes, et les montants viennent du registre.

# XRP et SOL : le prix est-il bas ou élevé ?

Protocole écrit le 26 décembre 2026, avant tout calcul de cette partie.

- **Problème.** La ligne « bas ou élevé » de XRP et de SOL n'a pas de réponse. Le MVRV de XRP est sous 1 la plupart du temps, et celui de SOL n'existe pas gratuitement.
- **Candidats.** Trois, avec un seul réglage chacun, le même pour tous les jetons, et seulement des données connues ce jour-là :
  - A. MVRV du jeton, classé parmi ses 4 dernières années (XRP et bitcoin seulement).
  - B. Prix divisé par sa moyenne de 4 ans : bas sous 1, élevé dès 2.
  - C. Prix classé parmi ses 4 dernières années.
  - Pour A et C : bas dans le quart le plus bas, élevé dans le quart le plus haut. Pour les trois, il faut au moins 2 ans de passé.
- **Contrôle.** Les mêmes calculs sont faits sur le bitcoin. Une mesure qui ne marche que sur un jeton est écartée.
- **Conditions pour être affiché**, sur chaque jeton où la mesure existe :
  1. Aux creux, la mesure dit « bas », et aux sommets, « élevé », au moins 2 fois sur 3.
  2. Chaque mot reste rare : 35 % des jours au plus.
  3. Elle ne répète pas la tendance : moins de 80 % des jours où « bas » tombe en bear et « élevé » en bull.
- **La suite du prix** est mesurée à part, par entrée dans la zone (60 jours d'écart au moins), 365 jours plus tard. Elle ne sert pas à choisir, mais décide de ce que la page a le droit de dire.
- **Sensibilité.** Fenêtre de 3 ou 5 ans, et limites à 20 ou 30 %.
- **Écarté sans calcul.** Le prix comparé à la moyenne 200 jours répète la tendance. Les transactions de XRP coûtent presque rien et peuvent être gonflées. Les frais du réseau Solana n'ont qu'un cycle de passé.

Si aucun candidat ne remplit les conditions, la ligne reste sans réponse.

## Résultats, relevés le 26 décembre 2026
**Conclusion : aucun candidat ne remplit les conditions sur tous les jetons. La ligne reste sans réponse, et aucun réglage n'a été changé pour en sauver un.**

Bitcoin et XRP depuis le 1er janvier 2018, SOL depuis le 10 août 2022 (2 ans après sa première clôture). Le creux de décembre 2026, encore provisoire, est compté.

| Mesure | Jeton | Creux reconnus | Sommets reconnus | Jours « bas » | Jours « élevé » | Répète la tendance |
|---|---|---|---|---|---|---|
| A. MVRV classé sur 4 ans | Bitcoin | 4 sur 5 | 4 sur 4 | 22 % | 21 % | **94 %** |
| | XRP | 4 sur 6 | **3 sur 6** | 34 % | 22 % | 78 % |
| B. Prix sur moyenne de 4 ans | Bitcoin | **3 sur 5** | 4 sur 4 | 10 % | **41 %** | 72 % |
| | XRP | 4 sur 6 | 6 sur 6 | **37 %** | 25 % | 71 % |
| | SOL | 2 sur 3 | 2 sur 2 | **47 %** | 26 % | 78 % |
| C. Prix classé sur 4 ans | Bitcoin | **0 sur 5** | 4 sur 4 | 0 % | **64 %** | 65 % |
| | XRP | **0 sur 6** | 6 sur 6 | 0 % | **41 %** | 58 % |
| | SOL | 2 sur 3 | 2 sur 2 | 4 % | **40 %** | 79 % |

En gras, ce qui ne remplit pas une condition.

- **Sensibilité.** Avec 3 ou 5 ans, ou des limites à 20 et 30 %, aucune mesure ne passe non plus sur tous les jetons.
- **La suite du prix.** Trop peu de cas pour dire quoi que ce soit. Un an après une entrée en « bas » avec la mesure B, XRP a fait +12, −13 et +501 %, et SOL −42 %.
- **Ce que la page montre.** L'écart du prix avec son record et avec sa moyenne de 4 ans, comme des faits, sans le mot « bas » ni « élevé ».

# Version 2 (retirée le 25 décembre 2026)

> **Lecture corrigée le 25 décembre 2026.** Le texte ci-dessous est celui d'origine. Trois formules étaient trompeuses :
> - « Le score ne prévoit pas la suite » : la bonne formule est « le test ne permet pas de conclure ». L'écart de 11 points entre verdict baissier et haussier a une fourchette à 90 % de −37 à +69 points.
> - « +72 % en 180 jours » en zone basse compte chaque jour passé dans la zone, donc surtout quelques longs séjours. Par entrée (2011, 2014, 2018, 2020, 2022), c'est +4, −21, +90, +82 et −23 % : 3 hausses sur 5, médiane +4 %.
> - « Protocole fixé avant » : vrai, mais les règles ont été choisies en 2026, en connaissant le passé et des indicateurs déjà célèbres.

## Protocole de la version 2, fixé avant de regarder les résultats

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
