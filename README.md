# Panel crypto : bear ou bull ?

Page statique pour GitHub Pages. Aucune clé, aucune donnée personnelle.

- `scripts/update.mjs` relève FRED, DefiLlama et Blockchain.com toutes les 3 heures environ, et écrit `data/live.json`.
- `scripts/regles.mjs` contient les règles bear / neutre / bull.
- `data/base.json` et `data/etf.json` contiennent les thèmes tenus à la main (ETF, déblocages, réglementation) : corriger la valeur, `date` et `expire`. Passé `expire`, le thème ne compte plus.

Mise en route : Settings > Pages > Source : « GitHub Actions », puis Actions > « Mettre à jour le panel » > Run workflow.
