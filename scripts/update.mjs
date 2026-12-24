// Relève les données publiques (sans clé), applique les règles et écrit :
//   data/live.json        l'état d'aujourd'hui
//   data/historique.json  le prix et le score, jour par jour depuis fin 2017
//   data/test.json        les résultats du test sur le passé (voir TEST.md)
// Une source en panne garde sa dernière valeur connue, avec sa date.
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {etat, plus} from './score.mjs';
import {toutes} from './sources.mjs';
import {TEXTES, hacks, signesTextes} from './textes.mjs';
import {test, compact} from './passe.mjs';

const ici = p => new URL('../data/' + p, import.meta.url), lire = p => JSON.parse(readFileSync(ici(p), 'utf8'));
const ecrire = (p, x, n) => writeFileSync(ici(p), JSON.stringify(x, null, n) + '\n');
const maintenant = new Date().toISOString(), auj = maintenant.slice(0, 10), min = (a, b) => a < b ? a : b;
const alerte = m => console.log('::warning::' + m);

const {S, erreurs} = await toutes();
for (const [k, m] of Object.entries(erreurs)) alerte(`${k} : ${m}`);
const e = etat(S, auj, {delais: {}});   // en direct : tout ce qui est publié est connu

// Âge maximal de la donnée elle-même, en jours, avant qu'elle ne compte plus.
const AGE = {prix: 5, inflation: 85, emploi: 80, fed: 14, taux: 14, tech: 14, etf: 10, adoption: 5, valorisation: 5, hacks: 45};
const BIAIS = {'-1': 'bear', 0: 'neutre', 1: 'bull'};
const prec = existsSync(ici('live.json')) ? lire('live.json') : {themes: []};
const themes = lire('base.json').map(b => {
  if (b.mode === 'manuel') return b;
  try {
    const t = b.id === 'hacks' ? (S.vols ? hacks(S.vols, auj) : null) : e.themes[b.id];
    if (!t) throw Error('donnée absente');
    const texte = b.id === 'hacks' ? {valeur: t.valeur, libelle: t.libelle, pourquoi: t.pourquoi, bascule: t.bascule} : TEXTES[b.id](t, S);
    return {...b, ...texte, biais: BIAIS[t.avis], avis: t.avis, date: t.d, verifie: maintenant, expire: min(plus(auj, 10), plus(t.d, AGE[b.id]))};
  } catch (x) { alerte(`${b.id} : ${x.message}`); return prec.themes.find(t => t.id === b.id && t.verifie) ?? {...b, biais: 'neutre', avis: null, valeur: 'indisponible', libelle: '', pourquoi: '', bascule: '', date: auj, expire: '2000-01-01'}; }
});
const expire = id => id === 'valorisation' ? (e.themes.valorisation ? plus(e.themes.valorisation.d, AGE.valorisation) : '2000-01-01') : themes.find(t => t.id === id).expire;
const signes = signesTextes(e).map(({themes: l, ...s}) => ({...s, expire: l.map(expire).reduce(min)}));
const etf = S.etf ? S.etf.filter(x => x.d > plus(auj, -45)).map(x => ({date: x.d, flux_musd: x.v})) : prec.etf ?? [];
ecrire('live.json', {genere: maintenant, themes, signes, etf}, 1);

const manque = ['btc', 'mvrv', 'coeur', 'postes', 'chomage', 'fed', 'dix', 'bilan', 'nasdaq', 'stables', 'etf'].filter(k => !S[k]);
if (manque.length) alerte('historique non recalculé, il manque : ' + manque.join(', '));
else try { ecrire('historique.json', compact(S)); ecrire('test.json', test(S).resultats, 1); } catch (x) { alerte('historique non recalculé : ' + x.message); }

const ok = themes.filter(t => t.verifie === maintenant).length, total = themes.filter(t => t.mode === 'auto').length;
console.log(`${ok} thèmes automatiques à jour sur ${total}`);
if (!ok) process.exit(1);
