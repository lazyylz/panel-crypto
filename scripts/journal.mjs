// Le journal : ce que la page a réellement affiché, ligne après ligne. On ajoute à la fin, on ne corrige jamais.
// Chaque ligne porte la version des règles et l'empreinte de la ligne d'avant : changer une vieille ligne casse la chaîne, et la page le dit.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

export const empreinte = t => createHash('sha256').update(t).digest('hex');
export const lignes = t => t.split('\n').filter(Boolean);

// Vérifie la chaîne : numéros qui se suivent, dates qui avancent, empreintes justes.
export function verifie(texte) {
  const L = lignes(texte); if (texte && !texte.endsWith('\n')) return {intact: false, raison: 'la dernière ligne est coupée'};
  for (let i = 0; i < L.length; i++) {
    let x; try { x = JSON.parse(L[i]); } catch { return {intact: false, raison: `la ligne ${i + 1} est illisible`}; }
    if (x.n !== i + 1) return {intact: false, raison: `la ligne ${i + 1} porte le numéro ${x.n}`};
    if (x.precedent !== (i ? empreinte(L[i - 1]) : null)) return {intact: false, raison: i ? `la ligne ${i} a été modifiée` : 'le début du journal manque'};
    if (i && x.publie <= JSON.parse(L[i - 1]).publie) return {intact: false, raison: `la date de la ligne ${i + 1} recule`};
  }
  return {intact: true, raison: ''};
}
// L'historique du dépôt doit ne contenir que des ajouts. null si git ne répond pas.
export function ajoutsSeulement(chemin, dossier) {
  try { return execFileSync('git', ['log', '--numstat', '--format=', '--', chemin], {cwd: dossier, encoding: 'utf8'}).split('\n').filter(Boolean).every(l => l.split('\t')[1] === '0'); } catch { return null; }
}
// Ajoute une ligne seulement si ce qui est publié a changé. Rend le texte complet du journal.
export function ajoute(texte, {publie, version, regles, releve}) {
  const L = lignes(texte), d = L.length ? JSON.parse(L[L.length - 1]) : null;
  if (d && d.version === version && d.regles === regles && JSON.stringify(d.releve) === JSON.stringify(releve)) return texte;
  return texte + JSON.stringify({n: L.length + 1, publie, version, regles, releve, precedent: d ? empreinte(L[L.length - 1]) : null}) + '\n';
}
