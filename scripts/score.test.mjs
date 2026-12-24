import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from './score.mjs';
const mens = (deb, vals) => vals.map((v, i) => ({d: new Date(Date.UTC(+deb.slice(0, 4), +deb.slice(5, 7) - 1 + i, 1)).toISOString().slice(0, 10), v})).filter(x => x.v !== null);
const jours = (fin, vals) => vals.map((v, i) => ({d: S.plus(fin, i - vals.length + 1), v}));
const plat = (n, v) => Array(n).fill(v);
// Indice réel CPILFESL (FRED), juin 2025 à novembre 2026 ; octobre 2025 n'a jamais été publié.
const CPI = mens('2025-06', [327.658, 328.682, 329.7, 330.418, null, 331.043, 331.814, 332.793, 333.512, 334.165, 335.423, 336.121, 336.065, 336.789, 337.765, 338.896, 339.9, 340.732]);

test('inflation : 2,9 % en novembre 2026, contre 2,4 % en août : bear', () => assert.deepEqual(S.inflation(CPI), {avis: -1, d: '2026-11-01', an: 2.9, avant: 2.4}));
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
test('score : une voix par famille, seuil à 2 sur 4', () => {
  const r = S.score({prix: -1, inflation: -1, emploi: 0, fed: -1, taux: -1, tech: 0, etf: -1, adoption: -1});
  assert.deepEqual(r, {familles: {prix: -1, economie: -1, tech: 0, argent: -1}, total: -3, sur: 4, verdict: -1});
  assert.equal(S.score({prix: 1, inflation: -1, emploi: 0, fed: 0, taux: 0, tech: 1, etf: -1, adoption: 1}).total, 2);
  assert.equal(S.score({prix: 1, tech: 1}).verdict, null, 'moins de 3 familles : pas de verdict');
});
test('test sur le passé : une donnée publiée plus tard ne change pas le passé', () => {
  const S0 = {btc: jours('2026-12-24', Array.from({length: 400}, (_, i) => 100 + i)), coeur: CPI, stables: jours('2026-12-24', plat(400, 5)), nasdaq: jours('2026-12-24', plat(400, 7)), dix: jours('2026-12-24', plat(400, 4)), bilan: jours('2026-12-24', plat(400, 1)), fed: jours('2026-12-24', plat(400, 4)), postes: [], chomage: [], etf: [], mvrv: jours('2026-12-24', plat(400, 2))};
  const futur = {...S0, btc: S0.btc.map(x => x.d > '2026-10-01' ? {...x, v: 1} : x), stables: S0.stables.map(x => x.d >= '2026-10-01' ? {...x, v: 1} : x)};
  assert.deepEqual(S.etat(futur, '2026-10-01'), S.etat(S0, '2026-10-01'));
  assert.equal(S.etat(S0, '2026-12-10').themes.inflation.d, '2026-09-01', 'inflation de novembre inconnue à cette date dans le test');
});
