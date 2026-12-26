// La page d'un jeton comparé au bitcoin : XRP et SOL. Chaque page donne ses périodes, ses lignes propres et ses textes.
import {basculeTendance} from './regles.js';
import * as C from './commun.js';
const {$, el, fr, dol, pc, jour, date, absent, avis, etat, tableau, json, MOT} = C;

export function page({cle, id, nom, DUEL, HISTO, suivis, suite = () => '', lignes, lecon, savoir = () => {}}) {
  let D = null, H = null, B = null;
  const idx = d => C.idx(H, d), dat = i => C.dat(H, i), evol = (v, a, b) => Math.round((v[b] / v[a] - 1) * 100), etendue = l => [...new Set([Math.min(...l), Math.max(...l)])].join(' à ');
  const sommet = () => H.test.phases.filter(p => p.sens === 'sommet').at(-1).de, baissesBtc = () => H.test.phases.filter(p => p.sens === 'sommet' && !p.provisoire);

  /* ---------- En haut et les lignes ---------- */
  function haut() {
    const X = D[cle] ?? {}, t = absent(X.tendance) ? null : X.tendance, fin = H ? H.prix.length - 1 : 0, a = H && idx(sommet()), x = H && evol(H.prix, a, fin), b = H && evol(H.btc, a, fin), bt = t && basculeTendance(t), P = H?.test.passages, an = H?.test.debut.slice(0, 4);
    $('titre').textContent = fr(`Tendance ${t ? MOT[etat(t)].toLowerCase() : 'absente'}` + (H ? `, et ${nom} fait ${x < b ? 'moins bien' : x > b ? 'mieux' : 'pareil'} que le bitcoin.` : '.'));
    $('suite').textContent = fr([!bt ? '' : bt.etat === 'cours' ? `Retournement vers ${bt.vers > 0 ? 'bull' : 'bear'} en cours, à confirmer dimanche.` : bt.etat === 'proche' ? `Tendance proche d'un retournement vers ${bt.vers > 0 ? 'bull' : 'bear'}.` : 'Pas de retournement de tendance en cours.', suite(X)].filter(Boolean).join(' '));
    C.manques([[`prix de ${nom}`, X.tendance], ...suivis(X)], D.journal); $('maj').textContent = fr(C.majTexte(D.genere, t?.jour.d, t?.statut === 'ok' ? t.sources : null));
    const n = t && C.noteSource(t), Q = 'Dans quel sens va le prix ?', barre = (nom, v, c) => { const i = el('i'); i.style.setProperty('--b', c); i.style.width = Math.max(2, 100 + v > 100 ? Math.min(100, v / Math.max(Math.abs(x), Math.abs(b)) * 100) : Math.abs(v)) + '%'; return el('div', '', el('span', '', nom), i, el('b', '', pc(v))); };
    $('trois').replaceChildren(...[
      t ? C.ligne(Q, avis(etat(t)), C.jaugeTendance(t), n && el('p', '', el('b', '', n)),
        el('p', '', `Dimanche ${date(t.d)}, ${nom} a fini à ${dol(t.prix)}, soit ${pc(Math.round(t.ecart))} par rapport à sa moyenne des 200 derniers jours.` + (t.depuis ? ` La tendance est ${MOT[etat(t)].toLowerCase()} depuis le ${date(t.depuis)}.` : '')),
        C.retourTendance(t, H?.test.franchis, an), H && C.limite(`Sur ${nom}, ${P.faux} passages à bull sur ${P.finis} depuis ${an} étaient de faux départs.` + (P.faux * 2 > P.finis ? ' Cette ligne se trompe souvent.' : ''))) : C.ligne(Q, 'Donnée absente', el('p', '', C.noteSource(null))),
      H ? C.ligne('Fait-il mieux que le bitcoin ?', x > b ? 'Mieux' : x < b ? 'Moins bien' : 'Pareil', el('div', 'duel', barre(nom, x, 'var(--violet)'), barre('Bitcoin', b, 'var(--encre)')),
        el('p', '', `Depuis le sommet du bitcoin, le ${date(sommet())}.`), C.limite(`Dans les grandes baisses du bitcoin depuis ${an}, ${nom} a perdu ${etendue(baissesBtc().map(p => Math.abs(p[cle])))} %. Détenir les deux, c'est surtout prendre deux fois le même risque.`)) : null,
      ...lignes(X),
      C.ligne('Le prix est-il bas ou élevé ?', 'Pas de réponse fiable', H && reperes(), C.limite("Ce sont des repères, pas un avis. Aucune mesure testée n'est assez fiable : voir « À savoir »."))].filter(Boolean));
  }

  // Où est le prix par rapport à son record et à ses 4 dernières années. Des faits, sans mot « bas » ni « élevé ».
  function reperes() {
    const P = H.prix, fin = P.length - 1, l = P.slice(-1461), m = l.reduce((a, b) => a + b, 0) / l.length, top = P.indexOf(Math.max(...P)), e = Math.round((P[fin] / m - 1) * 100);
    return el('p', '', (top === fin ? `${nom} est à son record en clôture.` : `${nom} est ${Math.round((1 - P[fin] / P[top]) * 100)} % sous son record en clôture (${dol(P[top])}, le ${date(dat(top))})`) + (top === fin ? '' : `, et ${Math.abs(e)} % ${e < 0 ? 'sous' : 'au-dessus de'} son prix moyen des 4 dernières années (${dol(m)}).`));
  }

  /* ---------- Graphiques ---------- */
  let pd = 0, ph = 0, posD = null, posH = null;
  const bornes = p => ({i0: Math.max(0, idx(p.de)), i1: Math.min(H.prix.length - 1, p.a ? idx(p.a) : H.prix.length - 1)});
  function duel() {
    const {i0, i1} = bornes(DUEL[pd]);
    C.grapheDuo($('g-duel'), H, {i0, i1, pos: posD, series: [{v: H.btc, trait: 'var(--encre)', nom: 'Bitcoin'}, {v: H.prix, trait: 'var(--violet)', nom}], va: i => { posD = i; $('l-duel').replaceChildren(el('b', '', `${nom} ${pc(evol(H.prix, i0, i))}`), el('span', '', `bitcoin ${pc(evol(H.btc, i0, i))}`), el('span', '', `du ${date(dat(i0))} au ${date(dat(i))}`)); }});
  }
  function histo() {
    const {i0, i1} = bornes(HISTO[ph]);
    C.graphePrix($('g-histo'), H, {i0, i1, pos: posH, nom: `Prix de ${nom}`, va: i => { posH = i; const t = H.tendance[i]; $('l-histo').replaceChildren(el('b', '', dol(H.prix[i])), el('span', '', date(dat(i))), el('span', '', `Tendance ${t === null ? 'absente' : MOT[C.biaisDe(t)].toLowerCase()}`)); }});
  }
  function phases() {
    const P = H.test.phases, b = P.filter(p => !p.provisoire && p.sens === 'creux');
    $('phases').replaceChildren(tableau(['Période', 'Bitcoin', nom], [...P].reverse().map(p => [`${jour(p.de, 1)} au ${jour(p.a, 1)}` + (p.provisoire ? ' (provisoire)' : ''), pc(p.btc), pc(p[cle])])));
    if (b.length) $('lecon').replaceChildren(lecon(b, b.filter(p => p[cle] > p.btc).length));
    savoir(D[cle] ?? {}, H, B);
  }

  /* ---------- Chargement ---------- */
  const haute = () => C.courbeHaute(H, idx(sommet()), 'le ', `Prix de ${nom}`);
  async function charge() {
    try { const d = await json('live'); if (D?.genere === d.genere && H) return; D = d; haut(); } catch (e) { console.error(e); if (!D) $('suite').textContent = "Les données n'ont pas pu être chargées. Recharge la page."; return; }
    try { [H, B] = await Promise.all([json(cle), json('test').catch(() => null)]); haut(); haute(); C.choix('p-duel', DUEL.map(p => p.nom), pd, i => { pd = i; posD = null; duel(); }); C.choix('p-histo', HISTO.map(p => p.nom), ph, i => { ph = i; posH = null; histo(); }); duel(); histo(); phases(); } catch (e) { console.error(e); if (!H) { for (const g of ['g-histo', 'g-duel']) $(g).replaceChildren(el('p', 'echec', "L'historique n'a pas pu être chargé. Recharge la page.")); $('courbe').parentNode.hidden = true; } }
  }
  const prix = () => C.direct(id, nom);
  charge(); prix(); setInterval(charge, 6e5); setInterval(prix, 12e4);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { charge(); prix(); } });
  C.redessine(() => { if (H) { haute(); duel(); histo(); } }); C.suivreSections();
}
