// Règles du panel. Fonctions pures, utilisées telles quelles par la page, par le relevé et par le test sur le passé.
// Une série est une liste [{d: 'AAAA-MM-JJ', v: nombre}] triée par date.
// Un avis vaut -1 (bear), 0 (neutre) ou +1 (bull).

export const plus = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const der = s => s[s.length - 1];
const arr = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n;
const moisAvant = (d, m) => { const [a, b] = d.split('-').map(Number); return new Date(Date.UTC(a, b - 1 - m, 1)).toISOString().slice(0, 10); };
// Nombre d'éléments dont la date est <= d (recherche dichotomique).
export function rang(s, d) { let a = 0, b = s.length; while (a < b) { const m = (a + b) >> 1; if (s[m].d <= d) a = m + 1; else b = m; } return a; }
export const valeurAu = (s, d) => s[rang(s, d) - 1];

// Réglages fixés avant le test sur le passé (voir TEST.md), et non choisis d'après ses résultats.
export const REGLAGES = {
  moyenne: 200,             // jours, tendance du bitcoin
  inflationHaute: 3, inflationBasse: 2.5, inflationHausse: 0.2,
  chomageHausse: 0.5, emploisMin: 5e4, emploisMax: 2e5,
  fedJours: 183,
  tauxHaut: 4.5, tauxBaisse: 0.25,
  techBull: -5, techBear: -10,
  stables: 1,               // % sur 30 jours
  etf: 500,                 // M$ sur 30 jours
  mvrv: 1,
  economie: 2,              // écart minimal entre les 4 thèmes économiques
  verdict: 2,               // score minimal pour pencher d'un côté, sur 4
};

/* ---------- Thèmes ---------- */

export function prix(btc, R = REGLAGES) {
  if (btc.length < R.moyenne) return null;
  const a = der(btc), m = btc.slice(-R.moyenne).reduce((s, x) => s + x.v, 0) / R.moyenne;
  return {avis: a.v > m ? 1 : -1, d: a.d, prix: a.v, moyenne: m, ecart: (a.v / m - 1) * 100};
}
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
  const e = arr(a.v - b.v, 2), w = der(bilan), w0 = w && valeurAu(bilan, plus(w.d, -91)), l = w0 ? (w.v / w0.v - 1) * 100 : 0;
  return {avis: e <= -R.tauxBaisse ? (l > 0 ? 1 : 0) : a.v > R.tauxHaut ? -1 : 0, d: a.d, taux: a.v, ecart: e, bilan: l};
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
// MVRV : prix actuel divisé par le prix moyen auquel les bitcoins ont bougé pour la dernière fois.
// Sous 1, le détenteur moyen est en perte.
export function valorisation(mvrv, R = REGLAGES) {
  const a = der(mvrv); return a ? {basse: a.v < R.mvrv, d: a.d, mvrv: a.v} : null;
}

/* ---------- Score : 4 familles, une voix chacune ---------- */

export const FAMILLES = {
  prix: {nom: 'Prix du bitcoin', themes: ['prix']},
  economie: {nom: 'Économie américaine', themes: ['inflation', 'emploi', 'fed', 'taux']},
  tech: {nom: 'Bourse tech', themes: ['tech']},
  argent: {nom: 'Argent qui entre', themes: ['etf', 'adoption']},
};
// avis : {prix: -1, inflation: 0, ...} ; un thème absent ou périmé vaut null.
export function score(avis, R = REGLAGES) {
  const familles = {};
  for (const [id, f] of Object.entries(FAMILLES)) {
    const v = f.themes.map(t => avis[t]).filter(x => x === -1 || x === 0 || x === 1), s = v.reduce((a, b) => a + b, 0);
    const seuil = id === 'economie' ? R.economie : 1;
    familles[id] = v.length ? (s >= seuil ? 1 : s <= -seuil ? -1 : 0) : null;
  }
  const v = Object.values(familles).filter(x => x !== null), total = v.reduce((a, b) => a + b, 0);
  return {familles, total, sur: v.length, verdict: v.length < 3 ? null : total >= R.verdict ? 1 : total <= -R.verdict ? -1 : 0};
}

/* ---------- Signes de retournement ---------- */

// « zone » dit que le prix est bas, pas que la baisse est finie. Les trois autres signes confirment une reprise.
export function signes(t) {
  return {
    zone: t.valorisation ? t.valorisation.basse : null,
    argent: t.adoption ? t.adoption.ecart > 0 && !(t.etf && t.etf.avis < 0) : null,
    contexte: t.taux && t.tech ? t.taux.avis >= 0 && t.tech.avis > 0 : null,
    prix: t.prix ? t.prix.avis > 0 : null,
  };
}

/* ---------- Tout calculer à une date ---------- */

// Délais de publication, en jours : une donnée ne sert qu'à partir du moment où elle était connue.
export const DELAIS = {btc: 0, mvrv: 1, coeur: 45, postes: 40, chomage: 40, fed: 1, dix: 1, bilan: 2, nasdaq: 1, stables: 1, etf: 1};
export function etat(S, date, {delais = DELAIS, R = REGLAGES} = {}) {
  const v = Object.fromEntries(Object.keys(DELAIS).map(k => { const s = S[k] ?? [], n = rang(s, plus(date, -(delais[k] ?? 0))); return [k, s.slice(Math.max(0, n - 1500), n)]; }));
  const t = {
    prix: prix(v.btc, R), inflation: inflation(v.coeur, R), emploi: emploi(v.postes, v.chomage, R), fed: fed(v.fed, R), taux: taux(v.dix, v.bilan, R),
    tech: tech(v.nasdaq, R), etf: etf(v.etf, date, R), adoption: adoption(v.stables, R), valorisation: valorisation(v.mvrv, R),
  };
  return {date, themes: t, ...score(Object.fromEntries(Object.entries(t).map(([k, x]) => [k, x?.avis ?? null])), R), signes: signes(t)};
}
