import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as S from './regles.mjs';
const mens = (deb, vals) => vals.map((v, i) => ({d: new Date(Date.UTC(+deb.slice(0, 4), +deb.slice(5, 7) - 1 + i, 1)).toISOString().slice(0, 10), v})).filter(x => x.v !== null);
const jours = (fin, vals) => vals.map((v, i) => ({d: S.plus(fin, i - vals.length + 1), v}));
const plat = (n, v) => Array(n).fill(v);
// Indice réel CPILFESL (FRED), juin 2025 à novembre 2026 ; octobre 2025 n'a jamais été publié.
const CPI = mens('2025-06', [327.658, 328.682, 329.7, 330.418, null, 331.043, 331.814, 332.793, 333.512, 334.165, 335.423, 336.121, 336.065, 336.789, 337.765, 338.896, 339.9, 340.732]);

test('inflation : 2,9 % en novembre 2026, contre 2,4 % en août : bear', () => assert.deepEqual(S.inflation(CPI), {avis: -1, d: '2026-11-01', an: 2.9, avant: 2.4, vers: null}));
test('inflation : octobre 2026 incalculable, on garde septembre', () => assert.equal(S.inflation(CPI.slice(0, -1)).d, '2026-09-01'));
test('inflation : sous 2,5 % et en baisse : bull', () => assert.equal(S.inflation(mens('2024-01', [...Array.from({length: 15}, (_, i) => 100 * 1.0024 ** i), ...Array.from({length: 6}, (_, i) => 100 * 1.0024 ** 14 * 1.001 ** (i + 1))])).avis, 1));
test('emploi', () => {
  const bas = mens('2025-11', [4.5, 4.4, 4.3, 4.3, 4.2, 4.2, 4.2, 4.1, 4.1, 4.1, 4.1, 4.0, 4.0]);
  assert.equal(S.emploi(mens('2026-10', [1144, 1138]), bas).avis, 0);
  assert.equal(S.emploi(mens('2026-10', [1144, 1244]), bas).avis, 1);
  assert.equal(S.emploi(mens('2026-10', [1144, 1244]), mens('2025-11', [...plat(12, 4), 4.5])).avis, -1);
});
test('fed : hausse récente bear, baisse récente bull, sinon neutre', () => {
  const s = (a, b, n) => jours('2026-12-23', [...plat(300 - n, a), ...plat(n, b)]);
  assert.equal(S.fed(s(4, 4.25, 14)).avis, -1); assert.equal(S.fed(s(4.25, 4, 14)).avis, 1); assert.equal(S.fed(s(4, 4.25, 200)).avis, 0); assert.equal(S.fed(jours('2026-12-23', plat(300, 4))).avis, 0);
});
test('taux', () => {
  const w = jours('2026-12-16', Array.from({length: 120}, (_, i) => 6700 + i));
  assert.equal(S.taux(jours('2026-12-23', plat(40, 5.02)), w).avis, -1);
  assert.equal(S.taux(jours('2026-12-23', [...plat(20, 5), ...plat(20, 4.6)]), w).avis, 1);
  assert.equal(S.taux(jours('2026-12-23', plat(40, 3)), w).avis, 0);
});
test('tech : -9,3 % du plus haut : neutre', () => assert.equal(S.tech([{d: '2026-10-06', v: 27599.89}, {d: '2026-12-23', v: 25029}]).avis, 0));
test('stablecoins : seuil à 1 %', () => { const s = k => jours('2026-12-23', [...plat(35, 100), 100 + k]); assert.deepEqual([0.9, 1.1, -0.9, -1.1].map(k => S.adoption(s(k)).avis), [0, 1, 0, -1]); });
test('ETF : 30 jours glissants, chiffres réels de novembre et décembre 2026', () => {
  const v = {'2026-11-16': 7.9, '2026-11-17': -239.9, '2026-11-18': -306.5, '2026-11-19': -582.3, '2026-11-20': -669.2, '2026-11-23': -569.7, '2026-11-24': -231.4, '2026-11-25': -453, '2026-11-27': -389, '2026-11-30': -423.5, '2026-12-01': -314.4, '2026-12-02': 190.2, '2026-12-03': -715.6, '2026-12-04': -535.7, '2026-12-07': 214, '2026-12-08': 418.2, '2026-12-09': 177.1, '2026-12-10': -40.8, '2026-12-11': -197.2, '2026-12-14': -293.2, '2026-12-15': -250.8, '2026-12-16': -281.6, '2026-12-17': -89.4, '2026-12-18': 12.6, '2026-12-21': -216.6, '2026-12-22': -77.3, '2026-12-23': 19.8};
  const f = Object.entries(v).map(([d, x]) => ({d, v: x}));
  const r = S.etf(f, '2026-12-24'); assert.equal(r.avis, -1); assert.equal(r.somme, -3246.2);
  assert.equal(S.etf(f, '2027-01-02').avis, -1, 'le 1er janvier ne remet pas le compteur à zéro');
  assert.equal(S.etf(f, '2027-01-10'), null, 'une donnée trop vieille ne compte plus');
});
test('contexte : un compte, sans total, et un thème absent est dit absent', () => {
  assert.deepEqual(S.contexte({inflation: -1, emploi: 0, fed: -1, taux: -1, tech: 0, etf: null, adoption: 1}), {freins: 3, neutres: 2, appuis: 1, absents: ['etf']});
  assert.deepEqual(S.contexte({}).absents, S.CONTEXTE);
});
test('ETF en panne : les stablecoins ne parlent pas à leur place', () => {
  const e = S.etat({stables: jours('2026-12-23', [...plat(35, 100), 102])}, '2026-12-24', {delais: {}});
  assert.equal(e.themes.adoption.avis, 1); assert.equal(e.themes.etf, null); assert.ok(e.contexte.absents.includes('etf')); assert.equal(e.contexte.appuis, 1);
});
test('taux : sans le bilan de la Fed, pas de « favorable », et le bilan est dit absent', () => { const t = S.taux(jours('2026-12-23', [...plat(20, 5), ...plat(20, 4.6)]), []); assert.equal(t.avis, 0); assert.equal(t.bilan, null); });
test('tendance : lue le dimanche seulement', () => {
  // Le 20 décembre 2026 est un dimanche. Le prix passe au-dessus de sa moyenne le lundi 21 : la lecture attend le dimanche 27.
  const s = fin => jours('2026-12-27', [...plat(253, 100), ...plat(7, 200)]).filter(x => x.d <= fin);
  const mer = S.tendance(s('2026-12-23')); assert.equal(mer.d, '2026-12-20'); assert.equal(mer.avis, -1); assert.equal(mer.jour.avis, 1); assert.equal(mer.jour.d, '2026-12-23');
  const dim = S.tendance(s('2026-12-27')); assert.equal(dim.d, '2026-12-27'); assert.equal(dim.avis, 1); assert.equal(dim.depuis, '2026-12-27');
});
test('tendance : moyenne des 200 dernières clôtures, exacte', () => {
  const s = jours('2026-12-20', Array.from({length: 260}, (_, i) => i + 1)), t = S.tendance(s); assert.equal(t.d, '2026-12-20'); assert.equal(t.moyenne, (61 + 260) / 2); assert.equal(t.avis, 1); assert.equal(t.jour.moyenne, t.moyenne);
});
test('tendance : pas de lecture sans 200 jours', () => assert.equal(S.tendance(jours('2026-12-20', plat(150, 1))), null));
test('valorisation : trois mots, limites à 1 et 2,07', () => assert.deepEqual([0.9987, 1, 2.0699, 2.07].map(v => S.valorisation([{d: '2026-12-23', v}]).etat), ['basse', 'intermediaire', 'intermediaire', 'elevee']));
test('version : toute modification des règles demande une nouvelle version', () => {
  const l = JSON.parse(readFileSync(new URL('./versions.json', import.meta.url), 'utf8')), v = l.find(x => x.version === S.VERSION);
  assert.equal(l[l.length - 1].version, S.VERSION); assert.equal(v.empreinte, createHash('sha256').update(readFileSync(new URL('./regles.mjs', import.meta.url))).digest('hex').slice(0, 12), 'regles.mjs a changé : ajouter une version dans versions.json');
});
test('test sur le passé : une donnée publiée plus tard ne change pas le passé', () => {
  const S0 = {btc: jours('2026-12-24', Array.from({length: 400}, (_, i) => 100 + i)), coeur: CPI, stables: jours('2026-12-24', plat(400, 5)), nasdaq: jours('2026-12-24', plat(400, 7)), dix: jours('2026-12-24', plat(400, 4)), bilan: jours('2026-12-24', plat(400, 1)), fed: jours('2026-12-24', plat(400, 4)), postes: [], chomage: [], etf: [], mvrv: jours('2026-12-24', plat(400, 2))};
  const futur = {...S0, btc: S0.btc.map(x => x.d > '2026-10-01' ? {...x, v: 1} : x), stables: S0.stables.map(x => x.d >= '2026-10-01' ? {...x, v: 1} : x)};
  assert.deepEqual(S.etat(futur, '2026-10-01'), S.etat(S0, '2026-10-01'));
  assert.equal(S.etat(S0, '2026-12-10').themes.inflation.d, '2026-09-01', 'inflation de novembre inconnue à cette date dans le test');
});
test('retournement de tendance : en cours si la clôture a franchi la moyenne depuis dimanche, proche à moins de 5 %, sinon non', () => {
  const t = (avis, prix) => S.basculeTendance({avis, jour: {avis: prix > 100 ? 1 : -1, prix, moyenne: 100, ecart: prix - 100}});
  assert.deepEqual([t(-1, 72).etat, t(-1, 96).etat, t(-1, 102).etat, t(1, 98).etat, t(1, 104).etat, t(1, 130).etat], ['non', 'proche', 'cours', 'cours', 'proche', 'non']);
  assert.deepEqual([t(-1, 80).vers, t(-1, 80).prix, t(-1, 80).effort], [1, 100, 25]);
});
test('changement de valorisation : la limite la plus proche, et le prix qui y mène', () => {
  const v = (mvrv, etat) => S.basculeValeur({mvrv, etat}, 1000 * mvrv);
  assert.deepEqual(v(.995, 'basse'), {etat: 'proche', limite: 1, vers: 'intermediaire', prix: 1000});
  assert.deepEqual([v(.7, 'basse').etat, v(1.4, 'intermediaire').etat, v(2.05, 'intermediaire').etat, v(2.05, 'intermediaire').vers, v(1.02, 'intermediaire').vers, v(2.3, 'elevee').vers], ['non', 'non', 'proche', 'elevee', 'basse', 'intermediaire']);
});
test('thèmes : « proche » ne change jamais un avis, et ne désigne jamais l\'avis en cours', () => {
  for (const [haut, bas] of [[100, 95.5], [100, 94], [100, 91], [100, 89], [100, 80]]) { const r = S.tech([{d: '2026-06-01', v: haut}, {d: '2026-12-01', v: bas}]); assert.notEqual(r.vers, r.avis); assert.equal(r.avis, bas >= 95 ? 1 : bas > 90 ? 0 : -1); }
  assert.equal(S.tech([{d: '2026-06-01', v: 100}, {d: '2026-12-01', v: 91}]).vers, -1); assert.equal(S.tech([{d: '2026-06-01', v: 100}, {d: '2026-12-01', v: 80}]).vers, null);
});
