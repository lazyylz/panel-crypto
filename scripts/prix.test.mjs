import test from 'node:test';
import assert from 'node:assert/strict';
import {croise} from './prix.mjs';
import {lireKraken, lireCoinbase} from './sources.mjs';
import {plus, tendance} from './regles.mjs';

const AUJ = '2026-12-26', s = (fin, n, f = () => 100) => Array.from({length: n}, (_, i) => ({d: plus(fin, i - n + 1), v: f(i)})), P = serie => ({nom: 'Coin Metrics', serie}), K = serie => ({nom: 'Kraken', serie}), C = serie => ({nom: 'Coinbase', serie});
test('prix : tout répond, la source principale sert et les deux autres contrôlent', () => {
  const p = s('2026-12-25', 300), {serie, sources} = croise(P(p), [K(s('2026-12-25', 300, () => 100.2)), C(s('2026-12-25', 300, () => 99.9))], AUJ);
  assert.equal(serie, p); assert.deepEqual(sources, {principale: 'Coin Metrics', relais: null, controle: [{nom: 'Kraken', jours: 7, ecart: .2}, {nom: 'Coinbase', jours: 7, ecart: .1}], ok: true});
});
test('prix : un écart de plus de 1 % est signalé, sans changer de source', () => {
  const {serie, sources} = croise(P(s('2026-12-25', 300)), [K(s('2026-12-25', 300, i => i === 297 ? 103 : 100)), C(s('2026-12-25', 300))], AUJ); assert.equal(sources.ok, false); assert.equal(sources.controle[0].ecart, 3); assert.equal(serie.at(-1).v, 100);
});
test('prix : source principale muette, Kraken prend le relais, puis Coinbase', () => {
  const k = s('2026-12-25', 720, i => 100 + i), a = croise(P(undefined), [K(k), C(s('2026-12-25', 300))], AUJ); assert.equal(a.serie, k); assert.equal(a.sources.relais, 'Kraken'); assert.ok(tendance(a.serie));
  const b = croise(P(undefined), [K(undefined), C(s('2026-12-25', 300))], AUJ); assert.equal(b.sources.relais, 'Coinbase'); assert.deepEqual(b.sources.controle, []); assert.equal(b.sources.ok, null); assert.ok(tendance(b.serie));
});
test('prix : source principale en retard, le relais ajoute seulement les jours qui manquent', () => {
  const {serie, sources} = croise(P(s('2026-12-20', 1000)), [K(s('2026-12-25', 720, () => 101))], AUJ); assert.equal(serie.length, 1005); assert.deepEqual([serie.at(-6), serie.at(-1)], [{d: '2026-12-20', v: 100}, {d: '2026-12-25', v: 101}]); assert.equal(sources.relais, 'Kraken'); assert.equal(sources.controle[0].nom, 'Coin Metrics');
  const seule = croise(P(s('2026-12-20', 1000)), [K(undefined), C(undefined)], AUJ); assert.equal(seule.sources.relais, null); assert.equal(seule.serie.at(-1).d, '2026-12-20'); assert.equal(croise(P(undefined), [K(undefined)], AUJ).serie, null);
});
test('prix : clôtures de Kraken et de Coinbase, jour en cours laissé de côté', () => {
  const t = d => Date.parse(d) / 1000, attendu = [{d: '2026-12-24', v: 61.18}, {d: '2026-12-25', v: 61.33}];
  assert.deepEqual(lireKraken(JSON.stringify({error: [], result: {SOLUSD: [[t('2026-12-24'), '1', '1', '1', '61.18', '1', '1', 5], [t('2026-12-25'), '1', '1', '1', '61.33', '1', '1', 5], [t(AUJ), '1', '1', '1', '61.2', '1', '1', 5]], last: 1}}), AUJ, 2), attendu);
  assert.deepEqual(lireCoinbase(JSON.stringify([[t(AUJ), 61, 61.5, 61.3, 61.2, 1], [t('2026-12-25'), 60, 62, 61, 61.33, 1], [t('2026-12-24'), 58, 62, 59, 61.18, 1]]), AUJ, 2), attendu);
  assert.throws(() => lireKraken('{"error":["EGeneral:Too many requests"]}', AUJ)); assert.throws(() => lireCoinbase('{"message":"NotFound"}', AUJ));
});
