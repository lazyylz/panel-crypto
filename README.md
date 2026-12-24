# Panel crypto : bear ou bull ?

Page statique pour GitHub Pages : https://lazyylz.github.io/panel-crypto/. Aucune clé, aucune donnée personnelle.

## Comment ça marche
- `scripts/score.mjs` : toutes les règles (thèmes, score, signes de retournement). La page, le relevé et le test utilisent ce même fichier.
- `scripts/update.mjs` : relève les sources toutes les 3 heures environ et écrit `data/live.json`, `data/historique.json` et `data/test.json`.
- `scripts/sources.mjs` lit les sources, `scripts/textes.mjs` écrit les phrases, `scripts/passe.mjs` fait le test sur le passé.
- `index.html` : la page.
- `polices/` : Sofia Sans Condensed et Instrument Sans, licence SIL OFL 1.1 (textes joints). `icones/` : icône du site.
- `TEST.md` : protocole fixé avant le test, puis résultats.

## Le score
4 familles d'une voix (−1, 0 ou +1) : prix du bitcoin, économie américaine, Bourse tech, argent qui entre. À partir de −2 : plutôt baissier. À partir de +2 : plutôt haussier. Il décrit le climat, il ne prévoit pas la suite.

## À la main
Dans `data/base.json`, seuls `unlocks` (nouveaux jetons) et `regulation` sont tenus à la main, hors score. Corriger la valeur, le texte, `date` et `expire`. Passé `expire`, le thème est affiché comme périmé.

## Sources
- Prix et MVRV du bitcoin : [Coin Metrics](https://coinmetrics.io/community-network-data/), licence CC BY-NC 4.0.
- Inflation, emploi, Fed, taux, Nasdaq : [FRED](https://fred.stlouisfed.org/), Fed de Saint-Louis.
- Flux des ETF : [Bitcoin News Office](https://bitcoinnewsoffice.com/etf-flows/), données Farside.
- Stablecoins et piratages : [DefiLlama](https://defillama.com/). Adresses : [Blockchain.com](https://www.blockchain.com/explorer/charts).
- Prix en direct : [CoinGecko](https://www.coingecko.com/).

## Essais
`node --test`, sans dépendance.
