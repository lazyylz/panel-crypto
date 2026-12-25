import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync, mkdtempSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import * as J from './journal.mjs';
const jour = i => `2026-12-${String(i).padStart(2, '0')}T01:00:00.000Z`, mets = (t, i, releve, version = '3.0') => J.ajoute(t, {publie: jour(i), version, regles: 'abc', releve});
const trois = mets(mets(mets('', 1, {a: 1}), 2, {a: 2}), 3, {a: 3});

test('journal : une ligne par changement, les anciennes intactes', () => {
  assert.equal(J.lignes(trois).length, 3); assert.equal(mets(trois, 4, {a: 3}), trois, 'rien de nouveau : rien à écrire');
  const quatre = mets(trois, 4, {a: 4}); assert.ok(quatre.startsWith(trois)); assert.deepEqual(J.verifie(quatre), {intact: true, raison: ''});
});
test('journal : une nouvelle version des règles fait une nouvelle ligne, et les anciennes gardent la leur', () => {
  const t = mets(trois, 4, {a: 3}, '4.0'), v = J.lignes(t).map(l => JSON.parse(l).version); assert.deepEqual(v, ['3.0', '3.0', '3.0', '4.0']);
});
test('journal : toute retouche se voit', () => {
  assert.equal(J.verifie('').intact, true);
  assert.match(J.verifie(trois.replace('"a":1', '"a":9')).raison, /ligne 1 a été modifiée/);
  assert.equal(J.verifie(J.lignes(trois).filter((_, i) => i !== 1).join('\n') + '\n').intact, false);
  assert.equal(J.verifie(J.lignes(trois).slice(1).join('\n') + '\n').intact, false);
  assert.equal(J.verifie(trois.slice(0, -5)).intact, false);
});
test("journal : une ligne changée puis enregistrée se voit dans l'historique du dépôt", () => {
  const d = mkdtempSync(tmpdir() + '/journal-'), git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], {cwd: d, stdio: 'pipe'}), pose = t => { writeFileSync(d + '/j.jsonl', t); git('add', '.'); git('commit', '-qm', 'x'); };
  git('init', '-q'); pose(mets('', 1, {a: 1})); pose(trois); assert.equal(J.ajoutsSeulement('j.jsonl', d), true);
  pose(mets(mets(mets('', 1, {a: 7}), 2, {a: 2}), 3, {a: 3})); assert.equal(J.verifie(readFileSync(d + '/j.jsonl', 'utf8')).intact, true, 'chaîne refaite de zéro'); assert.equal(J.ajoutsSeulement('j.jsonl', d), false);
});
