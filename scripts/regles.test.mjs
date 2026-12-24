import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from './regles.mjs';
const mens = (deb, vals) => vals.map((v, i) => ({d: new Date(Date.UTC(+deb.slice(0, 4), +deb.slice(5, 7) - 1 + i, 1)).toISOString().slice(0, 10), v})).filter(x => x.v !== null);
const jours = (fin, vals) => vals.map((v, i) => ({d: R.plus(fin, i - vals.length + 1), v}));
// Indice réel CPILFESL (FRED), juin 2025 à novembre 2026 ; octobre 2025 n'a jamais été publié.
const CPI = mens('2025-06', [327.658, 328.682, 329.7, 330.418, null, 331.043, 331.814, 332.793, 333.512, 334.165, 335.423, 336.121, 336.065, 336.789, 337.765, 338.896, 339.9, 340.732]);
test('inflation : 2,9 % en novembre 2026, en hausse, donc bear', () => { const r = R.inflation(CPI, CPI); assert.equal(r.valeur, '2,9 %'); assert.equal(r.biais, 'bear'); });
test('inflation : mois sans comparaison possible = erreur, pas un faux chiffre', () => assert.throws(() => R.inflation(CPI.slice(0, -1), CPI)));
test('emploi : -6 000 et chômage stable = neutre', () => { const r = R.emploi(mens('2026-09', [1000, 1144, 1138]), mens('2025-11', [4.5, 4.4, 4.3, 4.3, 4.2, 4.2, 4.2, 4.1, 4.1, 4.1, 4.1, 4.0, 4.0])); assert.equal(r.valeur, '−6\u202f000'); assert.equal(r.biais, 'neutre'); });
test('emploi : chômage +0,5 = bear', () => assert.equal(R.emploi(mens('2026-01', [1, 101]), mens('2026-01', [4.0, 4.5])).biais, 'bear'));
test('fed : hausse récente = bear, baisse = bull, vieille = neutre', () => {
  const s = (a, b, n) => jours('2026-12-23', [...Array(300 - n).fill(a), ...Array(n).fill(b)]);
  assert.equal(R.fed(s(4, 4.25, 14)).biais, 'bear'); assert.equal(R.fed(s(4, 4.25, 14)).valeur, '4,00-4,25 %');
  assert.equal(R.fed(s(4.25, 4, 14)).biais, 'bull'); assert.equal(R.fed(s(4, 4.25, 200)).biais, 'neutre');
});
test('taux : 5 % stable = bear, forte baisse = bull', () => {
  const w = jours('2026-12-16', Array.from({length: 120}, (_, i) => 6700 + i));
  assert.equal(R.taux(jours('2026-12-23', Array(40).fill(5.02)), w).biais, 'bear');
  assert.equal(R.taux(jours('2026-12-23', [...Array(20).fill(5), ...Array(20).fill(4.6)]), w).biais, 'bull');
});
test('tech : -9,3 % du plus haut = neutre', () => { const r = R.tech([{d: '2026-10-06', v: 27599.89}, {d: '2026-12-23', v: 25029}]); assert.equal(r.valeur, '−9,3 %'); assert.equal(r.biais, 'neutre'); });
test('adoption : -0,95 % = neutre, -1,1 % = bear', () => {
  const s = k => jours('2026-12-23', [...Array(35).fill(277e9 / k), 277e9]);
  assert.equal(R.adoption(s(.9905)).biais, 'neutre'); assert.equal(R.adoption(s(.989)).biais, 'bear');
});
test('hacks : hausse = bear ; liste en retard = erreur', () => {
  const l = [{d: '2025-02-21', v: 1.5e9, nom: 'A'}, {d: '2025-12-01', v: 1e8, nom: 'B'}, {d: '2026-10-29', v: 6.4e9, nom: 'C'}, {d: '2026-12-20', v: 2e7, nom: 'D'}];
  assert.equal(R.hacks(l, '2026-12-24').biais, 'bear'); assert.throws(() => R.hacks(l, '2027-03-01'));
});
