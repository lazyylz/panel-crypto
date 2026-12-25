// Règles du panel. Fonctions pures, utilisées telles quelles par la page, par le relevé et par le test sur le passé.
// Une série est une liste [{d: 'AAAA-MM-JJ', v: nombre}] triée par date.
// Un avis vaut -1 (frein, ou tendance baissière), 0 (neutre) ou +1 (appui, ou tendance haussière). Il n'y a pas de note globale.

export const plus = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const der = s => s[s.length - 1];
const arr = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n;
const moisAvant = (d, m) => { const [a, b] = d.split('-').map(Number); return new Date(Date.UTC(a, b - 1 - m, 1)).toISOString().slice(0, 10); };
// Nombre d'éléments dont la date est <= d (recherche dichotomique).
export function rang(s, d) { let a = 0, b = s.length; while (a < b) { const m = (a + b) >> 1; if (s[m].d <= d) a = m + 1; else b = m; } return a; }
export const valeurAu = (s, d) => s[rang(s, d) - 1];

// Version des règles, enregistrée avec chaque relevé du journal. Toute modification de ce fichier demande une nouvelle version (voir versions.json).
export const VERSION = '3.0';

// Réglages fixés avant le test sur le passé (voir TEST.md), et non choisis d'après ses résultats.
export const REGLAGES = {
  moyenne: 200,             // jours, tendance
  lecture: 0,               // jour de lecture de la tendance : 0 = dimanche, heure UTC
  inflationHaute: 3, inflationBasse: 2.5, inflationHausse: 0.2,
  chomageHausse: 0.5, emploisMin: 5e4, emploisMax: 2e5,
  fedJours: 183,
  tauxHaut: 4.5, tauxBaisse: 0.25,
  techBull: -5, techBear: -10,
  stables: 1,               // % sur 30 jours
  etf: 500,                 // M$ sur 30 jours
  mvrvBas: 1,               // sous 1, le détenteur moyen est en perte
  mvrvHaut: 2.07,           // limite du quart des jours les plus chers, 2018 à 2026 ; repère de description, non testé
};

/* ---------- Première lecture : la tendance ---------- */

// Une lecture par semaine : la clôture du dimanche comparée à la moyenne des 200 clôtures qui finissent ce jour-là.
export function lectures(serie, R = REGLAGES) {
  const r = []; let somme = 0;
  serie.forEach((x, i) => {
    somme += x.v - (i >= R.moyenne ? serie[i - R.moyenne].v : 0);
    if (i >= R.moyenne - 1 && new Date(x.d).getUTCDay() === R.lecture) { const m = somme / R.moyenne; r.push({d: x.d, avis: x.v > m ? 1 : -1, prix: x.v, moyenne: m, ecart: (x.v / m - 1) * 100}); }
  });
  return r;
}
// La lecture en cours, depuis quand elle dure, et la position du dernier jour connu, qui ne change rien avant dimanche.
export function tendance(serie, R = REGLAGES) {
  const l = lectures(serie, R), a = der(l); if (!a) return null;
  let i = l.length - 1; while (i > 0 && l[i - 1].avis === a.avis) i--;
  const j = der(serie), m = serie.slice(-R.moyenne).reduce((s, x) => s + x.v, 0) / R.moyenne;
  return {...a, depuis: i > 0 ? l[i].d : null, jour: {d: j.d, avis: j.v > m ? 1 : -1, prix: j.v, moyenne: m, ecart: (j.v / m - 1) * 100}};
}

/* ---------- Deuxième lecture : la valorisation ---------- */

// MVRV : prix actuel divisé par le prix moyen auquel les bitcoins ont bougé pour la dernière fois.
export function valorisation(mvrv, R = REGLAGES) {
  const a = der(mvrv); return a ? {etat: a.v < R.mvrvBas ? 'basse' : a.v >= R.mvrvHaut ? 'elevee' : 'intermediaire', d: a.d, mvrv: a.v} : null;
}

/* ---------- Troisième lecture : le contexte, thème par thème ---------- */

export function inflation(coeur, R = REGLAGES) {
  if (!coeur.length) return null;
  const parDate = new Map(coeur.slice(-30).map(x => [x.d, x.v]));
  const an = d => { const a = parDate.get(d), b = parDate.get(moisAvant(d, 12)); return a && b ? arr((a / b - 1) * 100) : null; };
  // Un mois sans comparaison possible (donnée jamais publiée) : on garde le dernier mois calculable.
  let d = der(coeur).d, y = an(d);
  for (let i = 0; i < 3 && y === null; i++) { d = moisAvant(d, 1); y = an(d); }
  if (y === null) return null;
  const p = an(moisAvant(d, 3)), e = p === null ? null : arr(y - p);
  return {avis: y > R.inflationHaute || (e !== null && e >= R.inflationHausse) ? -1 : y < R.inflationBasse && e !== null && e < 0 ? 1 : 0, d, an: y, avant: p};
}
export function emploi(postes, chomage, R = REGLAGES) {
  if (postes.length < 2 || chomage.length < 13) return null;
  const a = der(postes), n = Math.round(a.v - postes[postes.length - 2].v) * 1000;
  const u = der(chomage).v, bas = Math.min(...chomage.slice(-13).map(x => x.v)), uAvant = chomage[chomage.length - 2].v;
  return {avis: arr(u - bas) >= R.chomageHausse ? -1 : n >= R.emploisMin && n <= R.emploisMax && u <= uAvant ? 1 : 0, d: a.d, emplois: n, chomage: u, bas};
}
export function fed(haut, R = REGLAGES) {
  if (!haut.length) return null;
  const a = der(haut); let i = haut.length - 1;
  while (i > 0 && haut[i - 1].v === a.v) i--;
  const ecart = i > 0 ? a.v - haut[i - 1].v : 0, recent = i > 0 && haut[i].d >= plus(a.d, -R.fedJours);
  return {avis: recent ? -Math.sign(ecart) : 0, d: a.d, haut: a.v, ecart, depuis: i > 0 ? haut[i].d : null};
}
export function taux(dix, bilan, R = REGLAGES) {
  const a = der(dix), b = a && valeurAu(dix, plus(a.d, -30)); if (!b) return null;
  const e = arr(a.v - b.v, 2), w = der(bilan), w0 = w && valeurAu(bilan, plus(w.d, -91)), l = w0 ? (w.v / w0.v - 1) * 100 : null; // bilan absent : null, et jamais compté comme une hausse
  return {avis: e <= -R.tauxBaisse ? (l !== null && l > 0 ? 1 : 0) : a.v > R.tauxHaut ? -1 : 0, d: a.d, taux: a.v, ecart: e, bilan: l};
}
export function tech(nasdaq, R = REGLAGES) {
  const a = der(nasdaq); if (!a) return null;
  const h = nasdaq.slice(rang(nasdaq, plus(a.d, -366))).reduce((m, x) => x.v > m.v ? x : m), e = (a.v / h.v - 1) * 100;
  return {avis: e > R.techBull ? 1 : e < R.techBear ? -1 : 0, d: a.d, niveau: a.v, haut: h.v, dateHaut: h.d, ecart: e};
}
export function adoption(stables, R = REGLAGES) {
  const a = der(stables), b = a && valeurAu(stables, plus(a.d, -30)); if (!b) return null;
  const e = (a.v / b.v - 1) * 100;
  return {avis: e > R.stables ? 1 : e < -R.stables ? -1 : 0, d: a.d, total: a.v, ecart: e};
}
// Somme sur 30 jours glissants : pas de remise à zéro le 1er du mois.
export function etf(flux, date, R = REGLAGES) {
  const a = der(flux); if (!a || flux[0].d > plus(date, -30) || a.d < plus(date, -10)) return null;
  const s = arr(flux.slice(rang(flux, plus(date, -30))).reduce((t, x) => t + x.v, 0));
  return {avis: s > R.etf ? 1 : s < -R.etf ? -1 : 0, d: a.d, somme: s, dernier: a.v};
}
export const GROUPES = {
  economie: {nom: 'Économie américaine', themes: ['inflation', 'emploi', 'fed', 'taux']},
  tech: {nom: 'Bourse tech', themes: ['tech']},
  argent: {nom: 'Argent qui entre', themes: ['etf', 'adoption']},
};
export const CONTEXTE = Object.values(GROUPES).flatMap(g => g.themes);
// Un compte, pas un verdict : chaque thème reste lisible, et un thème absent est compté comme absent.
export function contexte(avis) {
  const n = x => CONTEXTE.filter(t => avis[t] === x).length;
  return {freins: n(-1), neutres: n(0), appuis: n(1), absents: CONTEXTE.filter(t => ![-1, 0, 1].includes(avis[t]))};
}

/* ---------- Tout calculer à une date ---------- */

// Délais de publication, en jours : une donnée ne sert qu'à partir du moment où elle était connue.
export const DELAIS = {btc: 0, mvrv: 1, coeur: 45, postes: 40, chomage: 40, fed: 1, dix: 1, bilan: 2, nasdaq: 1, stables: 1, etf: 1};
export function etat(S, date, {delais = DELAIS, R = REGLAGES} = {}) {
  const v = Object.fromEntries(Object.keys(DELAIS).map(k => { const s = S[k] ?? [], n = rang(s, plus(date, -(delais[k] ?? 0))); return [k, s.slice(Math.max(0, n - 1500), n)]; }));
  const themes = {
    inflation: inflation(v.coeur, R), emploi: emploi(v.postes, v.chomage, R), fed: fed(v.fed, R), taux: taux(v.dix, v.bilan, R),
    tech: tech(v.nasdaq, R), etf: etf(v.etf, date, R), adoption: adoption(v.stables, R),
  };
  return {date, tendance: tendance(v.btc, R), valorisation: valorisation(v.mvrv, R), themes, contexte: contexte(Object.fromEntries(Object.entries(themes).map(([k, x]) => [k, x?.avis ?? null])))};
}
