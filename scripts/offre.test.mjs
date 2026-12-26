import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {poidsRipple, declarationRipple, comptesRipple, bloquesPar, lireDeclaration} from './offre.mjs';
import {plus} from './regles.mjs';
import {lireBinance, lireInflationSol} from './sources.mjs';
import {testJeton, compactJeton} from './passe.mjs';

const xrp = n => String(n * 1e6), bloc = (de, n) => ({LedgerEntryType: 'Escrow', Account: de, Destination: 'rA', Amount: typeof n === 'number' ? xrp(n) : n});
test('Ripple : seuls les XRP bloqués par le compte lui-même comptent', () => assert.equal(bloquesPar('rA', [bloc('rA', 300), bloc('rA', 200), bloc('rB', 1000), bloc('rA', {currency: 'USD', value: '5'})]), 500));
test("Ripple : somme des comptes, et un total invraisemblable est refusé", () => {
  const r = poidsRipple([{solde: 4, bloques: 0}, {solde: 1, bloques: 30}], 100, '2026-12-26'); assert.deepEqual([r.part, r.libres, r.bloques, r.comptes], [35, 5, 30, 2]);
  assert.throws(() => poidsRipple([{solde: 5, bloques: 0}], 100, '2026-12-26')); assert.throws(() => poidsRipple([], 100, '2026-12-26'));
});
test('Ripple : comptes reconnus par leur nom et leur site, annuaire tronqué refusé', () => {
  const l = Array.from({length: 70}, (_, i) => ({account: 'r' + i, name: 'Ripple', domain: 'ripple.com'})); assert.equal(comptesRipple([...l, l[0], {account: 'x', name: 'Ripple', desc: 'Giveaway'}, {account: 'y', name: 'Ripple Explorer', domain: 'ripple.com'}]).length, 70); assert.throws(() => comptesRipple(l.slice(20)));
});
test('Ripple : sorties entre deux déclarations et rythme annuel', () => {
  const D = (...declarations) => declarationRipple({total: 100, declarations}), a = {d: '2025-09-30', detenus: 50, bloques: 40}, b = {d: '2026-09-30', detenus: 40, bloques: 30}, r = D(a, b);
  assert.deepEqual([r.sortis, r.hausse], [10, 20]); assert.ok(Math.abs(r.parAn - 20) < .1); assert.equal(D(b).parAn, null); assert.throws(() => D({...b, bloques: 50})); assert.throws(() => D(b, a));
});
test('Ripple : déclaration lue sur le site, utilisée seulement si elle est plus récente', () => {
  const h = d => `<p>TOTAL XRP HELD BY RIPPLE</p><b>36,000,000,000</b><p>TOTAL XRP PLACED IN ESCROW</p><b>30,800,000,000</b><i>As of ${d}</i>`, s = lireDeclaration(h('12/31/2026')); assert.deepEqual(s, {d: '2026-12-31', detenus: 36e9, bloques: 30.8e9});
  const f = {total: 1e11, declarations: [{d: '2026-09-30', detenus: 37e9, bloques: 31e9}]}; assert.equal(declarationRipple(f, s).sortis, 1e9); assert.equal(declarationRipple(f, {...s, d: '2026-09-30'}).avant, null); assert.throws(() => lireDeclaration('<html>Just a moment...</html>'));
});
test('Ripple : le fichier tenu à la main est lisible', () => {
  const r = declarationRipple(JSON.parse(readFileSync(new URL('../data/ripple.json', import.meta.url), 'utf8'))); assert.match(r.expire, /^\d{4}-\d\d-\d\d$/); assert.ok(r.sources.length);
});
test('SOL : clôtures lues, jour en cours laissé de côté', () => {
  const l = [0, 1, 2].map(i => [Date.parse('2026-12-24') + i * 864e5, '1', '1', '1', String(60 + i)]); assert.deepEqual(lireBinance(l, '2026-12-26', 2).prix, [{d: '2026-12-24', v: 60}, {d: '2026-12-25', v: 61}]);
});
test('SOL : inflation du réseau, une réponse vide est une erreur', () => {
  assert.equal(lireInflationSol('{"result":{"total":0.03712}}', '2026-12-26').parAn, 3.71); assert.throws(() => lireInflationSol('{"error":{}}', '2026-12-26'));
});
test('un jeton plus jeune que 2018 commence à sa première lecture, sans MVRV', () => {
  const s = (d, n, f) => Array.from({length: n}, (_, i) => ({d: plus(d, i), v: f(i)})), S = {btc: s('2019-01-01', 2900, i => 100 * 4 ** Math.sin(i / 150)), sol: {prix: s('2020-08-11', 2312, i => 10 * 4 ** Math.sin(i / 100))}};
  const t = testJeton(S, 'sol'), c = compactJeton(S, 'sol'); assert.equal(t.debut, '2021-02-28'); assert.equal(t.departs[0].de, t.debut); assert.ok(t.phases.length && t.phases.every(p => Number.isFinite(p.sol) && p.de >= '2020-08-11')); assert.equal('mvrv' in c, false); assert.equal(c.btc.length, c.prix.length);
});
