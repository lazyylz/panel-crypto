import test from 'node:test';
import assert from 'node:assert/strict';
import {plus} from './regles.mjs';
import * as P from './passe.mjs';
import {lireFred, lireEtf, lireCoinMetrics, lireFarside, lireStables, controleEtf} from './sources.mjs';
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
test('tendance jour par jour : chaque jour garde la lecture du dernier dimanche, sans regarder la suite', () => {
  const s = jours('2026-01-01', Array.from({length: 400}, (_, i) => 100 + 30 * Math.sin(i / 25))), J = P.parJour(s);
  for (const k of [230, 300, 371]) assert.equal(P.parJour(s.slice(0, k + 1))[k].tendance, J[k].tendance);
  J.forEach((j, i) => { if (i && J[i - 1].tendance !== null && j.tendance !== J[i - 1].tendance) assert.equal(new Date(j.d).getUTCDay(), 0); });
});
test('MVRV jour par jour : celui de la veille, seul connu ce jour-là', () => {
  const s = jours('2026-01-01', Array(5).fill(1)), J = P.parJour(s, jours('2026-01-01', [2, 0.9, 3, 1, 1])); assert.deepEqual(J.map(j => j.mvrv), [null, 2, 0.9, 3, 1]); assert.deepEqual(J.map(j => j.valo), [null, 'intermediaire', 'basse', 'elevee', 'intermediaire']);
});
test('passages : un faux départ est un retour à « baissière » à un prix plus bas', () => {
  const t = [-1, 1, 1, -1, 1, 1, -1, 1], p = [10, 10, 12, 9, 10, 20, 15, 16], r = P.passages(t.map((x, i) => ({d: plus('2026-01-01', i), p: p[i], tendance: x})));
  assert.equal(r.changements, 5); assert.equal(r.finis, 2); assert.equal(r.faux, 1); assert.deepEqual(r.liste.map(x => x.evolution), [-10, 50, null]);
});
test('fourchette : contient zéro quand suivre et garder sont la même chose', () => {
  const J = Array.from({length: 800}, (_, i) => ({d: plus('2020-01-01', i), p: 100 + 20 * Math.sin(i / 40), tendance: 1})), r = P.fourchette(J, {tirages: 200}); assert.deepEqual(r, {ecart: 0, bas: 0, haut: 0});
});
test('lecture FRED : les trous sont ignorés, une valeur illisible arrête tout', () => {
  const l = Array.from({length: 30}, (_, i) => `${plus('2026-01-01', i)},${i === 4 ? '' : i === 5 ? '.' : i}`);
  assert.equal(lireFred('observation_date,X\n' + l.join('\n'), 'X').length, 28);
  assert.throws(() => lireFred('<html>\n' + l.map(() => 'a,b').join('\n'), 'X'));
});
test('lecture ETF : jours fériés vides ignorés, colonnes trouvées par leur nom', () => {
  const l = Array.from({length: 450}, (_, i) => `${plus('2024-01-11', i)},1,${i % 9 ? 10.5 : ''},reconciled,A;B`);
  const s = lireEtf('date,IBIT,total,coverage,missing_funds\n' + l.join('\n')); assert.equal(s.length, 400); assert.equal(s[0].v, 10.5); assert.equal(s[0].complet, true);
  assert.throws(() => lireEtf('<!doctype html>'));
});
test('lecture Coin Metrics : triée par date', () => {
  const d = Array.from({length: 3100}, (_, i) => ({asset: 'btc', time: plus('2015-01-01', i) + 'T00:00:00.000000000Z', PriceUSD: String(i + 1), CapMVRVCur: '1.5'})).reverse();
  const r = lireCoinMetrics(JSON.stringify({data: d})); assert.equal(r.prix[0].v, 1); assert.equal(r.mvrv.length, 3100);
});
test('hacks : hausse = bear ; liste en retard = erreur', () => {
  const l = [{d: '2025-02-21', v: 1.5e9, nom: 'A'}, {d: '2025-12-01', v: 1e8, nom: 'B'}, {d: '2026-10-29', v: 6.4e9, nom: 'C'}, {d: '2026-12-20', v: 2e7, nom: 'D'}];
  assert.equal(hacks(l, '2026-12-24').avis, -1); assert.throws(() => hacks(l, '2027-03-01'));
});
test('entrées en zone basse : une seule entrée si la zone clignote moins de 60 jours', () => {
  const J = Array.from({length: 500}, (_, i) => ({d: plus('2020-01-01', i), p: i < 60 ? 100 - i : 41 + i, valo: [10, 40, 200].includes(i) ? 'basse' : 'intermediaire'}));
  const e = P.entreesZone(J); assert.deepEqual(e.map(x => x.d), [plus('2020-01-01', 10), plus('2020-01-01', 200)]);
  assert.equal(e[0].pire, Math.round((41 / 90 - 1) * 100)); assert.equal(e[1].a365, null);
});
test('stablecoins : le jour en cours, pas fini, est laissé de côté', () => {
  const l = Array.from({length: 1200}, (_, i) => ({date: String(Date.parse(plus('2023-09-13', i)) / 1000), totalCirculatingUSD: {peggedUSD: 1e11 + i}})), fin = plus('2023-09-13', 1199);
  assert.equal(lireStables(JSON.stringify(l), fin).at(-1).d, plus(fin, -1));
});
test('Farside : parenthèses négatives, séance incomplète et lignes de total ignorées', () => {
  const l = c => '<tr>' + c.map(x => `<td><span>${x}</span></td>`).join('') + '</tr>', h = [['Total', '1', '2', '3'], ['17 Dec 2026', '1.0', '2.0', '(89.4)'], ['18 Dec 2026', '1.0', '2.0', '12.6'], ['21 Dec 2026', '1.0', '2.0', '(1,216.6)'], ['22 Dec 2026', '1.0', '2.0', '(77.3)'], ['23 Dec 2026', '0.0', '0.0', '19.8'], ['24 Dec 2026', '0.0', '-', '0.0']].map(l).join('\n');
  assert.deepEqual(lireFarside(h).map(x => [x.d, x.v]), [['2026-12-17', -89.4], ['2026-12-18', 12.6], ['2026-12-21', -1216.6], ['2026-12-22', -77.3], ['2026-12-23', 19.8]]);
  assert.throws(() => lireFarside('<html>Just a moment...</html>'));
});
test('contrôle des ETF : accord, écart, fonds manquant, source de contrôle absente', () => {
  const s = [1, 2, 3, 4].map((v, i) => ({d: plus('2026-12-15', i), v, complet: true}));
  assert.equal(controleEtf(s, s).ok, true); assert.equal(controleEtf(s, s.map((x, i) => i ? x : {...x, v: 50})).ok, false);
  assert.equal(controleEtf(s, undefined).ok, null); assert.match(controleEtf(s, undefined).texte, /une seule source, sans contrôle/); assert.equal(controleEtf(s.map((x, i) => ({...x, complet: i !== 2})), s).ok, false);
});
test('franchissements : comptés une fois par semaine, confirmés le dimanche, tenus huit semaines', () => {
  // Plat à 100, chute à 50 un mardi (franchissement confirmé et tenu), puis un seul mercredi à 150 (non confirmé).
  const v = Array(420).fill(100), S0 = new Date('2020-01-05T00:00Z'); const d = i => new Date(+S0 + i * 864e5).toISOString().slice(0, 10);
  for (let i = 0; i < 420; i++) v[i] = i < 233 ? 101 + i / 1000 : 50; v[233 + 120] = 150; while (new Date(d(353)).getUTCDay() === 0) throw Error('dimanche');
  const r = P.franchissements(v.map((x, i) => ({d: d(i), v: x})), '2020-01-01'); assert.deepEqual([r.cas, r.confirmes, r.tenus, r.semaines], [2, 1, 1, 8]);
});

test('déblocages : paliers et rythme sur 30 jours ; fichier court = erreur', async () => {
  const {lireDeblocages} = await import('./sources.mjs'), s = 1798255000;
  const p = (nom, paliers, parJour) => ({name: nom, circSupply: '1000000000', tokenPrice: [{price: 1, timestamp: s}], unlocksPerDay: String(parJour), unlockEvents: paliers});
  const data = [p('A', [{timestamp: s + 86400, cliffAllocations: [{amount: 1e8}]}, {timestamp: s + 40 * 86400, cliffAllocations: [{amount: 1e8}]}], 0), p('B', [], 1000), ...Array.from({length: 200}, (_, i) => p('x' + i, [], 0))];
  const r = lireDeblocages(JSON.stringify({data}), s);
  assert.equal(r.total, 1e8 + 30000); assert.deepEqual(r.gros.map(x => x.nom), ['A']);
  assert.throws(() => lireDeblocages(JSON.stringify({data: data.slice(0, 5)}), s));
});
test('textes officiels : seuls les titres sur la crypto, du plus récent au plus ancien', async () => {
  const {lireTextes} = await import('./sources.mjs');
  const x = (d, title) => ({publication_date: d, type: 'Rule', title, html_url: 'https://www.federalregister.gov/documents/x'});
  assert.deepEqual(lireTextes(JSON.stringify({count: 3, results: [x('2026-12-01', 'Stablecoin rule'), x('2026-12-20', 'Crypto asset custody'), x('2026-12-23', 'Trade-Through Rule')]})).map(t => t.d), ['2026-12-20', '2026-12-01']);
});
