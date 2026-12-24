import test from 'node:test';
import assert from 'node:assert/strict';
import {plus} from './score.mjs';
import * as P from './passe.mjs';
import {lireFred, lireEtf, lireCoinMetrics} from './sources.mjs';
import {hacks} from './textes.mjs';
const jours = (deb, vals) => vals.map((v, i) => ({d: plus(deb, i), v}));

test('cycles : -50 % confirme un sommet, x2 confirme un creux', () => {
  const C = P.cycles(jours('2020-01-01', [10, 20, 15, 9, 5, 8, 11, 30, 16, 14, 13]));
  assert.deepEqual(C.map(c => [c.type, c.v, !!c.confirme]), [['sommet', 20, true], ['creux', 5, true], ['sommet', 30, true], ['creux', 13, false]]);
});
test('simulation : ordre au prix du lendemain, coût à chaque ordre', () => {
  // Décision le jour 0, achat au prix du jour 1 (100), vente décidée le jour 2, faite au prix du jour 3 (150).
  const r = P.simule([90, 100, 120, 150, 75], [true, true, false, false, false], 0.01);
  assert.equal(r.ordres, 2); assert.equal(r.multiple, Math.round(0.99 * 1.5 * 0.99 * 100) / 100); assert.equal(r.investi, 50);
});
test('simulation : garder suit le prix, moins un ordre', () => assert.equal(P.simule([100, 100, 200], [true, true, true], 0.005).multiple, 1.99));
test('alertes : un seul événement si les signes clignotent', () => {
  const J = Array.from({length: 300}, (_, i) => ({d: plus('2020-01-01', i), p: 100 + i, n: [50, 55, 70, 150].includes(i) ? 3 : 0}));
  const a = P.alertes(J, 3); assert.deepEqual(a.map(x => x.d), [plus('2020-01-01', 50), plus('2020-01-01', 150)]);
  assert.equal(a[0].a180, 120); assert.equal(a[1].a180, null, 'moins de 180 jours de recul : pas de résultat');
});
test('alertes : des signes déjà allumés au début de la période ne comptent pas', () => {
  const J = Array.from({length: 300}, (_, i) => ({d: plus('2020-01-01', i), p: 100, n: i < 70 || i > 120 ? 2 : 0}));
  assert.deepEqual(P.alertes(J, 2, plus('2020-01-01', 60)).map(x => x.d), [plus('2020-01-01', 121)]);
});
test('lecture FRED : les trous sont ignorés, une valeur illisible arrête tout', () => {
  const l = Array.from({length: 30}, (_, i) => `${plus('2026-01-01', i)},${i === 4 ? '' : i === 5 ? '.' : i}`);
  assert.equal(lireFred('observation_date,X\n' + l.join('\n'), 'X').length, 28);
  assert.throws(() => lireFred('<html>\n' + l.map(() => 'a,b').join('\n'), 'X'));
});
test('lecture ETF : jours fériés vides ignorés, colonnes trouvées par leur nom', () => {
  const l = Array.from({length: 450}, (_, i) => `${plus('2024-01-11', i)},1,${i % 9 ? 10.5 : ''},reconciled,A;B`);
  const s = lireEtf('date,IBIT,total,coverage,missing_funds\n' + l.join('\n')); assert.equal(s.length, 400); assert.equal(s[0].v, 10.5);
  assert.throws(() => lireEtf('<!doctype html>'));
});
test('lecture Coin Metrics : triée par date', () => {
  const d = Array.from({length: 3100}, (_, i) => ({asset: 'btc', time: plus('2015-01-01', i) + 'T00:00:00.000000000Z', PriceUSD: String(i + 1), CapMVRVCur: '1.5'})).reverse();
  const r = lireCoinMetrics(JSON.stringify({data: d})); assert.equal(r.btc[0].v, 1); assert.equal(r.mvrv.length, 3100);
});
test('hacks : hausse = bear ; liste en retard = erreur', () => {
  const l = [{d: '2025-02-21', v: 1.5e9, nom: 'A'}, {d: '2025-12-01', v: 1e8, nom: 'B'}, {d: '2026-10-29', v: 6.4e9, nom: 'C'}, {d: '2026-12-20', v: 2e7, nom: 'D'}];
  assert.equal(hacks(l, '2026-12-24').avis, -1); assert.throws(() => hacks(l, '2027-03-01'));
});
test('entrées en zone basse : une seule entrée si la zone clignote moins de 60 jours', () => {
  const J = Array.from({length: 500}, (_, i) => ({d: plus('2020-01-01', i), p: i < 60 ? 100 - i : 41 + i, signes: {zone: [10, 40, 200].includes(i)}}));
  const e = P.entreesZone(J); assert.deepEqual(e.map(x => x.d), [plus('2020-01-01', 10), plus('2020-01-01', 200)]);
  assert.equal(e[0].pire, Math.round((41 / 90 - 1) * 100)); assert.equal(e[1].a365, null);
});
