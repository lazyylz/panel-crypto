// Relève les données publiques (sans clé), applique les règles et écrit :
//   data/live.json         ce que la page affiche aujourd'hui
//   data/journal.jsonl     une ligne ajoutée à chaque fois que l'affichage change (voir journal.mjs)
//   data/historique.json   le bitcoin jour par jour depuis 2011, recalculé avec les règles d'aujourd'hui
//   data/xrp.json          la même chose pour XRP, depuis août 2014
//   data/sol.json          la même chose pour SOL, depuis août 2020
//   data/test.json         les résultats du test sur le passé (voir TEST.md)
// Une source en panne garde sa dernière valeur connue, avec sa date, et la page le signale.
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {etat, tendance, contexte, basculeTendance, basculeValeur, plus, VERSION, CONTEXTE} from './regles.mjs';
import {toutes, controleEtf} from './sources.mjs';
import {TEXTES, hacks, deblocages, reglementation} from './textes.mjs';
import {test, testJeton, compact, compactJeton} from './passe.mjs';
import {declarationRipple} from './offre.mjs';
import {croise} from './prix.mjs';
import * as J from './journal.mjs';

const ici = p => new URL('../data/' + p, import.meta.url), lire = p => JSON.parse(readFileSync(ici(p), 'utf8'));
const ecrire = (p, x, n) => writeFileSync(ici(p), JSON.stringify(x, null, n) + '\n');
const maintenant = new Date().toISOString(), auj = maintenant.slice(0, 10), min = (a, b) => a < b ? a : b, r4 = v => v === null ? null : Number(v.toPrecision(6));
const alerte = m => console.log('::warning::' + m);

const {S, erreurs} = await toutes();
for (const [k, m] of Object.entries(erreurs)) alerte(`${k} : ${m}`);
// Prix : trois sources par jeton (voir prix.mjs). Une source principale en retard est complétée dans S ; muette, elle est remplacée pour la tendance seulement.
const PRIX = Object.fromEntries([['btc', 'Coin Metrics', S.btc], ['xrp', 'Coin Metrics', S.xrp?.prix], ['sol', 'Binance', S.sol?.prix]].map(([k, nom, serie]) => [k, croise({nom, serie}, [{nom: 'Kraken', serie: S[k + 'Kraken']}, {nom: 'Coinbase', serie: S[k + 'Coinbase']}], auj)]));
for (const [k, {serie, sources: s}] of Object.entries(PRIX)) {
  if (s.relais) alerte(`prix ${k} : ${s.relais} prend le relais de ${s.principale}`); if (s.ok === false) alerte(`prix ${k} : écart entre les sources, ${s.controle.map(c => `${c.nom} ${c.ecart} %`).join(', ')}`);
  if (k === 'btc') { if (S.btc) S.btc = serie; } else if (S[k]) S[k].prix = serie;
}
const e = etat(S, auj, {delais: {}});   // en direct : tout ce qui est publié est connu

// Âge maximal de la donnée elle-même, en jours, avant qu'elle ne soit déclarée absente.
const AGE = {inflation: 85, emploi: 80, fed: 14, taux: 14, tech: 14, etf: 10, adoption: 5, hacks: 45, unlocks: 5, regulation: 120, prix: 5, mvrv: 5, inflationSol: 10, ripple: 10};
const prec = existsSync(ici('live.json')) ? lire('live.json') : {};

/* ---------- Tendance et valorisation, pour le bitcoin, XRP et SOL ---------- */

// Nouvelle lecture si la source répond. Sinon, l'ancienne, marquée « panne ». Sinon rien.
const garde = (neuf, ancien, d, age) => neuf ? {...neuf, statut: 'ok', verifie: maintenant, expire: plus(d, age)} : ancien ? {...ancien, statut: 'panne'} : null;
const lecture = ({serie, sources}, ancien) => {
  const t = serie ? tendance(serie) : null; if (!t) return garde(null, ancien);
  // Le relais n'a pas tout le passé : la date du dernier changement est alors reprise de la lecture précédente.
  return {...garde({...t, depuis: t.depuis ?? (ancien?.avis === t.avis ? ancien.depuis : null), sources}, ancien, t.jour.d, AGE.prix), ...(sources.ok === false ? {statut: 'douteux'} : {})};
};
const btc = {tendance: lecture(PRIX.btc, prec.tendance), valorisation: garde(e.valorisation, prec.valorisation, e.valorisation?.d, AGE.mvrv)};
const mx = S.xrp?.mvrv.at(-1), xrp = {tendance: lecture(PRIX.xrp, prec.xrp?.tendance), mvrv: garde(mx ? {d: mx.d, mvrv: mx.v} : null, prec.xrp?.mvrv, mx?.d, AGE.mvrv), ripple: garde(S.ripple, prec.xrp?.ripple, S.ripple?.d, AGE.ripple), declaration: {...declarationRipple(lire('ripple.json'), S.declaration ?? prec.xrp?.declaration), statut: 'ok'}};
const sol = {tendance: lecture(PRIX.sol, prec.sol?.tendance), inflation: garde(S.inflationSol, prec.sol?.inflation, S.inflationSol?.d, AGE.inflationSol)};
if (xrp.declaration.expire < auj) alerte('ripple : déclaration trop vieille, à ajouter à la main dans data/ripple.json');

/* ---------- Contexte et thèmes à surveiller ---------- */

const absent = b => ({...b, avis: null, vers: null, valeur: '', libelle: '', pourquoi: '', bascule: '', date: null, statut: 'absent', expire: '2000-01-01'});
const themes = lire('base.json').map(b => {
  if (b.mode === 'manuel') return {...b, statut: 'ok'};
  const veille = (prec.themes ?? []).find(t => t.id === b.id);
  // Les déblocages suivent le prix des jetons : une lecture par jour suffit, sinon le journal gagne une ligne à chaque passage.
  if (b.id === 'unlocks' && veille?.date === auj && veille.mode === 'auto' && veille.statut === 'ok') return {...veille, verifie: maintenant};
  try {
    const hors = b.famille === 'hors', t = !hors ? e.themes[b.id] : b.id === 'hacks' ? S.vols && hacks(S.vols, auj) : b.id === 'unlocks' ? S.deblocages && deblocages(S.deblocages) : S.textes && reglementation(S.textes, auj);
    if (!t) throw Error('donnée absente');
    const texte = hors ? {valeur: t.valeur, libelle: t.libelle, pourquoi: t.pourquoi, bascule: t.bascule, ...(t.liens ? {liens: t.liens} : {})} : TEXTES[b.id](t, S);
    return {...b, ...texte, avis: t.avis, vers: t.vers ?? null, date: t.d, statut: b.id === 'etf' && controleEtf(S.etf, S.farside).ok === false ? 'douteux' : 'ok', verifie: maintenant, expire: min(plus(auj, 10), plus(t.d, AGE[b.id]))};
  } catch (x) {
    alerte(`${b.id} : ${x.message}`);
    const p = (prec.themes ?? []).find(t => t.id === b.id && t.verifie); return p ? {...p, regle: b.regle, statut: 'panne'} : absent(b);
  }
}).map(t => t.expire < auj && t.statut !== 'absent' ? {...t, statut: 'absent'} : t);
const parId = Object.fromEntries(themes.map(t => [t.id, t])), compte = contexte(Object.fromEntries(CONTEXTE.map(k => [k, parId[k].statut === 'absent' ? null : parId[k].avis])));
const etf = S.etf ? S.etf.filter(x => x.d > plus(auj, -45)).map(x => ({date: x.d, flux_musd: x.v})) : prec.etf ?? [];

/* ---------- Journal ---------- */

const perime = x => !x || x.expire < auj, etatDe = x => perime(x) ? 'absent' : x.statut, dit = x => etatDe(x) === 'ok' ? {} : {statut: etatDe(x)};
const lit = t => perime(t) ? {statut: 'absent'} : {avis: t.avis, lue: t.d, cloture: r4(t.prix), moyenne: r4(t.moyenne), depuis: t.depuis, jour: {d: t.jour.d, cloture: r4(t.jour.prix), moyenne: r4(t.jour.moyenne)}, bascule: basculeTendance(t).etat, ...(t.sources?.relais ? {source: t.sources.relais} : {}), ...dit(t)};
const releve = {
  tendance: lit(btc.tendance), valorisation: perime(btc.valorisation) ? {statut: 'absent'} : {etat: btc.valorisation.etat, mvrv: r4(btc.valorisation.mvrv), d: btc.valorisation.d, bascule: basculeValeur(btc.valorisation).etat, ...dit(btc.valorisation)},
  contexte: compte, themes: Object.fromEntries(themes.map(t => [t.id, t.statut === 'absent' ? {statut: 'absent'} : {avis: t.avis, valeur: t.valeur, d: t.date, ...(t.vers === null || t.vers === undefined ? {} : {vers: t.vers}), ...dit(t)}])),
  xrp: {tendance: lit(xrp.tendance), mvrv: perime(xrp.mvrv) ? null : r4(xrp.mvrv.mvrv), ripple: perime(xrp.ripple) ? null : {part: Number(xrp.ripple.part.toFixed(1)), bloques: Math.round(xrp.ripple.bloques / 1e6) * 1e6}},
  sol: {tendance: lit(sol.tendance), inflation: perime(sol.inflation) ? null : sol.inflation.parAn},
};
const fichier = fileURLToPath(ici('journal.jsonl')), avant = existsSync(fichier) ? readFileSync(fichier, 'utf8') : '';
const chaine = J.verifie(avant), ajouts = J.ajoutsSeulement('data/journal.jsonl', fileURLToPath(new URL('..', import.meta.url)));
if (!chaine.intact) alerte('journal : ' + chaine.raison); else if (ajouts === false) alerte("journal : une ligne a été retirée ou changée dans l'historique du dépôt");
const regles = J.empreinte(readFileSync(new URL('./regles.mjs', import.meta.url), 'utf8')).slice(0, 12), texte = J.ajoute(avant, {publie: maintenant, version: VERSION, regles, releve});
if (texte !== avant) writeFileSync(fichier, texte);
const L = J.lignes(texte), court = ({n, publie, version, releve: r}) => ({n, publie, version, tendance: r.tendance, valorisation: r.valorisation, contexte: r.contexte});
const journal = {lignes: L.length, debut: JSON.parse(L[0]).publie, intact: chaine.intact && ajouts !== false, raison: chaine.raison || (ajouts === false ? "une ligne a été retirée ou changée dans l'historique du dépôt" : ''), dernieres: L.slice(-12).map(x => court(JSON.parse(x))).reverse()};

ecrire('live.json', {version: VERSION, genere: maintenant, ...btc, contexte: compte, themes, etf, xrp, sol, journal}, 1);

/* ---------- Passé recalculé ---------- */

const recalcule = (nom, series, fait) => { const m = series.filter(k => !S[k]); if (m.length) return alerte(`${nom} non recalculé, il manque : ${m.join(', ')}`); try { fait(); } catch (x) { alerte(`${nom} non recalculé : ${x.message}`); } };
recalcule('historique', ['btc', 'mvrv', 'coeur', 'postes', 'chomage', 'fed', 'dix', 'bilan', 'nasdaq', 'stables', 'etf'], () => ecrire('historique.json', compact(S)));
recalcule('test', ['btc', 'mvrv'], () => ecrire('test.json', test(S), 1));
recalcule('XRP', ['btc', 'xrp'], () => ecrire('xrp.json', {...compactJeton(S, 'xrp'), test: testJeton(S, 'xrp')}));
recalcule('SOL', ['btc', 'sol'], () => ecrire('sol.json', {...compactJeton(S, 'sol'), test: testJeton(S, 'sol')}));

const auto = themes.filter(t => t.mode === 'auto'), ok = auto.filter(t => t.verifie === maintenant).length;
console.log(`${ok} thèmes automatiques à jour sur ${auto.length}, journal : ${L.length} lignes${texte === avant ? ', rien de nouveau' : ', une ajoutée'}`);
if (!ok) process.exit(1);
