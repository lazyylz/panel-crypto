# Panel crypto : où en est le marché ?

Page statique pour GitHub Pages. Aucune clé, aucune donnée personnelle.
- Bitcoin et marché : https://lazyylz.github.io/panel-crypto/
- XRP : https://lazyylz.github.io/panel-crypto/xrp.html
- Solana : https://lazyylz.github.io/panel-crypto/solana.html

## Le cycle et le contexte, sans note globale
Tendance et valorisation sont regroupées sur la page sous « Où en est le cycle ? », car elles se répètent en grande partie (corrélation de 0,75). Leurs calculs n'ont pas changé.
- **Tendance** : clôture du dimanche comparée à la moyenne des 200 derniers jours. Indicateur en retard : il constate, il ne prédit pas.
- **Valorisation** : MVRV, le prix divisé par le prix moyen auquel les bitcoins ont bougé pour la dernière fois. Il dit si le prix est bas ou élevé, pas quand acheter.
- **Contexte** : 7 thèmes de macro et de liquidité américaines, chacun bear (il pèse sur les prix), neutre ou bull (il les soutient). Ils sont comptés, jamais additionnés en verdict.

Sous chaque ligne, **Retournement** dit si un changement est en cours, proche ou non, et ce qu'il faudrait. C'est un constat, pas une prévision : voir la version 3.1 dans `TEST.md`.

L'historique commence en 2011 pour le bitcoin, en août 2014 pour XRP et en août 2020 pour SOL. Les thèmes qui n'existaient pas encore, comme les ETF avant 2024, y sont comptés comme absents.

## Ce que le panel ne sait pas faire
Audit du 26 décembre 2026, détaillé en tête de `TEST.md` :
- Rien ne montre que suivre ses lectures rapporte plus que garder.
- Tendance et valorisation se répètent en grande partie (corrélation de 0,75) : leur accord n'est pas une double confirmation.
- Le contexte n'a montré aucun lien avec la suite du prix.
- Sur XRP, la tendance a fait moins bien que garder.
- Aucune lecture ne mesure le risque de perte.

## Offre de jetons
Deux constats, sans avis bear ou bull, car leur effet sur le prix n'a pas été testé :
- **Poids de Ripple** : ce que contiennent ses comptes connus, bloqué ou libre, relu sur le registre XRP à chaque relevé. C'est un minimum : certains comptes peuvent ne pas être identifiés.
- **Nouveaux SOL** : le rythme de création annoncé par le réseau Solana.

Une donnée manquante est affichée comme absente. Aucune autre ne parle à sa place.

## Fichiers
- `scripts/regles.mjs` : toutes les règles. Les pages, le relevé et le test utilisent ce même fichier.
- `scripts/versions.json` : versions des règles, avec l'empreinte du fichier de règles. Un essai échoue si les règles changent sans nouvelle version.
- `scripts/update.mjs` : relève les sources toutes les 3 heures environ et écrit `data/`.
- `scripts/sources.mjs` lit les sources, `scripts/textes.mjs` écrit les phrases, `scripts/passe.mjs` fait le test sur le passé, `scripts/journal.mjs` tient le journal.
- `scripts/offre.mjs` : calcul du poids de Ripple. `scripts/prix.mjs` : relais et contrôle entre les trois sources de prix.
- `index.html`, `xrp.html`, `solana.html`, `style.css`, `commun.js` : les pages. `jeton.js` : ce que XRP et Solana partagent.
- `polices/` : Atkinson Hyperlegible Next, dessinée pour les personnes malvoyantes, licence SIL OFL 1.1 (texte joint). `icones/` : icône du site.
- `TEST.md` : questions fixées avant chaque test, puis résultats, du plus récent au plus ancien.

## Le journal
`data/journal.jsonl` garde ce que le site a réellement publié depuis le 25 décembre 2026 : une ligne par changement, avec toutes les données, leur date, leur état, et la version des règles. Il n'est pas affiché sur les pages, sauf une alerte s'il a été retouché.
- Le relevé automatique est le seul à écrire dedans. **Ne jamais modifier ni supprimer une ligne.** Une erreur se corrige par une nouvelle ligne au relevé suivant.
- Chaque ligne contient l'empreinte SHA-256 de la précédente, et chaque relevé vérifie que l'historique git du fichier ne contient que des ajouts. Une retouche est signalée sur la page.
- L'enregistrement passe avant la publication. S'il échoue, la page précédente reste en ligne.
- `data/historique.json`, `data/xrp.json` et `data/sol.json` sont différents : c'est le passé recalculé avec les règles d'aujourd'hui.

## Changer une règle
Écrire d'abord le problème, les preuves et les questions dans `TEST.md`. Ajouter ensuite une version dans `scripts/versions.json`. Les anciennes lignes du journal gardent leur version.

## À la main
Aucun thème n'est tenu à la main. Hors contexte, `unlocks` (nouveaux jetons) vient du fichier public de DefiLlama, lu une fois par jour, et `regulation` de l'API du Federal Register (titres des règles et propositions crypto des 60 derniers jours, sans avis). Le texte « Maintenant » de `index.html` porte sa date.

`data/ripple.json` garde les déclarations trimestrielles de Ripple (`detenus` comprend les XRP bloqués). Une déclaration plus récente est lue sur [ripple.com](https://ripple.com/xrp/). Si le site bloque la lecture, l'ajouter à la main : au bout de 150 jours, la dernière n'est plus affichée.

## Sources
- Prix de SOL : [Binance](https://data.binance.vision/), en USDT. Nouveaux SOL : [réseau Solana](https://solana.com/docs/rpc/http/getinflationrate).
- Comptes de Ripple : annuaire de [XRPSCAN](https://xrpscan.com/). Leurs soldes : registre XRP, lu par [XRPL Cluster](https://xrplcluster.com/).
- Prix du bitcoin et de XRP, MVRV : [Coin Metrics](https://coinmetrics.io/community-network-data/), licence CC BY-NC 4.0.
- Inflation, emploi, Fed, taux, Nasdaq : [FRED](https://fred.stlouisfed.org/), Fed de Saint-Louis.
- Flux des ETF : [Bitcoin News Office](https://bitcoinnewsoffice.com/etf-flows/), données Farside. Contrôle de copie avec [Farside](https://farside.co.uk/btc/) quand le site répond.
- Stablecoins et piratages : [DefiLlama](https://defillama.com/). Adresses : [Blockchain.com](https://www.blockchain.com/explorer/charts).
- Prix en direct : [CoinGecko](https://www.coingecko.com/), puis Coinbase et Kraken s'il ne répond pas.
- Contrôle et relais des prix de clôture : [Kraken](https://docs.kraken.com/api/docs/rest-api/get-ohlc-data) (720 jours) et [Coinbase](https://docs.cdp.coinbase.com/exchange/reference/exchangerestapi_getproductcandles) (300 jours). Si la source principale est muette ou en retard de plus de 2 jours, Kraken prend le relais, puis Coinbase. Un écart de plus de 1 % sur les 7 dernières clôtures est signalé sur la page, sans changer de source.

## Essais
`node --test`, sans dépendance.
