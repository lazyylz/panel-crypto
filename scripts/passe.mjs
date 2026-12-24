// Le test sur le passé décrit dans TEST.md. Mêmes règles que le panel, sans copie.
import {etat, plus, REGLAGES, FAMILLES} from './score.mjs';

export const COUT = 0.005;
const arr = (v, n = 1) => v === null || !Number.isFinite(v) ? null : Math.round(v * 10 ** n) / 10 ** n;
const mediane = l => { if (!l.length) return null; const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const nbSignes = s => (s.argent ? 1 : 0) + (s.contexte ? 1 : 0) + (s.prix ? 1 : 0);

export function serie(S, debut, options) {
  return S.btc.filter(x => x.d >= debut).map(x => { const e = etat(S, x.d, options); return {d: x.d, p: x.v, total: e.total, verdict: e.verdict, familles: e.familles, signes: e.signes, n: nbSignes(e.signes), mvrv: e.themes.valorisation?.mvrv ?? null, themes: e.themes}; });
}

// Sommets (suivis d'une perte d'au moins 50 %) et creux (suivis d'un doublement), en prix de clôture.
export function cycles(btc) {
  const r = []; let sens = 1, x = btc[0], y = btc[0];
  for (const j of btc) {
    if (sens === 1) { if (j.v > x.v) x = j; if (j.v <= x.v / 2) { r.push({type: 'sommet', d: x.d, v: x.v, confirme: j.d}); sens = -1; y = j; } }
    else { if (j.v < y.v) y = j; if (j.v >= y.v * 2) { r.push({type: 'creux', d: y.d, v: y.v, confirme: j.d}); sens = 1; x = j; } }
  }
  r.push(sens === 1 ? {type: 'sommet', d: x.d, v: x.v, confirme: null} : {type: 'creux', d: y.d, v: y.v, confirme: null});
  return r;
}

const jours = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
// Ce que disait le panel à chaque creux, et quand il a changé ensuite.
export function auxCreux(J, C) {
  return C.map((c, i) => [c, C[i - 1], C[i + 1]]).filter(([c]) => c.type === 'creux' && c.d >= J[0].d).map(([c, avant, apres]) => {
    const k = J.findIndex(j => j.d === c.d), fin = apres ? J.findIndex(j => j.d === apres.d) : J.length - 1, suite = J.slice(k, fin + 1);
    const premier = f => { const j = suite.find(f); return j ? {d: j.d, jours: jours(c.d, j.d), hausse: arr((j.p / c.v - 1) * 100, 0), reste: apres ? arr((apres.v / j.p - 1) * 100, 0) : null} : null; };
    const baisse = J.slice(Math.max(0, J.findIndex(j => j.d >= avant.d)), k + 31), z = baisse.find(j => j.signes.zone), dedans = z ? J.slice(J.indexOf(z), fin + 1).filter(j => j.signes.zone) : [];
    return {creux: c.d, prix: Math.round(c.v), provisoire: !c.confirme, sommet: avant.d, prixSommet: Math.round(avant.v), chute: arr((c.v / avant.v - 1) * 100, 0), duree: jours(avant.d, c.d),
      score: J[k].total, verdict: J[k].verdict, mvrv: arr(J[k].mvrv, 2), signes: J[k].n,
      zone: z ? {d: z.d, avance: jours(z.d, c.d), restait: z.d < c.d ? arr((c.v / z.p - 1) * 100, 0) : 0, fin: dedans[dedans.length - 1].d, jours: dedans.length} : null,
      double: c.confirme ? {d: c.confirme, jours: jours(c.d, c.confirme)} : null,
      sortieBaissier: premier(j => j.verdict !== null && j.verdict >= 0), haussier: premier(j => j.verdict === 1), deux: premier(j => j.n >= 2), trois: premier(j => j.n === 3),
      sommetSuivant: apres?.d ?? null, hausseTotale: apres ? arr((apres.v / c.v - 1) * 100, 0) : null};
  });
}

// Même question aux sommets : le panel a-t-il prévenu ?
export function auxSommets(J, C) {
  return C.map((c, i) => [c, C[i + 1]]).filter(([c, b]) => c.type === 'sommet' && b && c.d >= J[0].d).map(([c, b]) => {
    const k = J.findIndex(j => j.d === c.d), suite = J.slice(k, J.findIndex(j => j.d === b.d) + 1);
    const premier = f => { const j = suite.find(f); return j ? {d: j.d, jours: jours(c.d, j.d), perdu: arr((j.p / c.v - 1) * 100, 0)} : null; };
    return {sommet: c.d, prix: Math.round(c.v), score: J[k].total, verdict: J[k].verdict, mvrv: arr(J[k].mvrv, 2), finHaussier: premier(j => j.verdict < 1), baissier: premier(j => j.verdict === -1), chuteFinale: arr((b.v / c.v - 1) * 100, 0), provisoire: !b.confirme};
  });
}
// Acheter dès l'entrée dans la zone basse : ce qui suit. Deux entrées sont séparées d'au moins 60 jours hors zone.
export function entreesZone(J) {
  const r = []; let dernier = -99;
  J.forEach((j, i) => {
    if (!j.signes.zone) return;
    if (i - dernier > 60) { const a = n => J[i + n] ? arr((J[i + n].p / j.p - 1) * 100, 0) : null; r.push({d: j.d, prix: arr(j.p, j.p < 100 ? 2 : 0), pire: arr((Math.min(...J.slice(i, i + 366).map(x => x.p)) / j.p - 1) * 100, 0), a180: a(180), a365: a(365)}); }
    dernier = i;
  });
  return r;
}
// La médiane après la zone basse est-elle due au hasard ? Toutes les façons de décaler la zone dans le temps.
export function hasardZone(J, h = 180) {
  const z = J.map(j => j.signes.zone === true), n = J.length, ret = J.slice(0, n - h).map((j, i) => J[i + h].p / j.p - 1), m = o => mediane(ret.filter((_, i) => z[(i + o) % n]));
  const vrai = m(0); if (vrai === null) return null; let mieux = 0, t = 0;
  for (let o = 30; o < n - 30; o += 3) { const x = m(o); if (x !== null) { t++; if (x >= vrai) mieux++; } }
  return arr(mieux / t * 100, 1);
}

function groupe(J, h, f) {
  const l = []; let episodes = 0, dedans = false;
  J.forEach((j, i) => { const oui = f(j); if (oui && !dedans && i + h < J.length) episodes++; dedans = oui; if (oui && i + h < J.length) l.push((J[i + h].p / j.p - 1) * 100); });
  return {jours: l.length, episodes, mediane: arr(mediane(l), 0), gagnants: l.length ? arr(l.filter(x => x > 0).length / l.length * 100, 0) : null};
}
export const suites = J => Object.fromEntries([90, 180].map(h => [h, {tous: groupe(J, h, () => true), baissier: groupe(J, h, j => j.verdict === -1), mitige: groupe(J, h, j => j.verdict === 0), haussier: groupe(J, h, j => j.verdict === 1), zone: groupe(J, h, j => j.signes.zone === true), horsZone: groupe(J, h, j => j.signes.zone === false)}]));

// Chaque fois que n signes s'allument après au moins 30 jours sans. J doit commencer avant `debut` : des signes déjà allumés ce jour-là ne comptent pas.
export function alertes(J, n, debut = J[0].d) {
  const r = []; let dernier = -99;
  J.forEach((j, i) => {
    if (j.n < n) return;
    if (i - dernier > 30 && j.d >= debut) { const f = J.slice(i, i + 181); r.push({d: j.d, prix: Math.round(j.p), actuel: arr((J[J.length - 1].p / j.p - 1) * 100, 0), a180: f.length === 181 ? arr((f[180].p / j.p - 1) * 100, 0) : null, pire: arr((Math.min(...f.map(x => x.p)) / j.p - 1) * 100, 0)}); }
    dernier = i;
  });
  return r;
}

// Décision à la clôture, ordre au prix du lendemain, coût à chaque ordre. Hors du marché, l'argent ne rapporte rien.
export function simule(p, veut, cout = COUT) {
  let cap = 1, dedans = false, haut = 1, chute = 0, ordres = 0, actifs = 0;
  for (let i = 1; i < p.length; i++) {
    if (dedans) { cap *= p[i] / p[i - 1]; actifs++; }
    if (veut[i - 1] !== dedans) { cap *= 1 - cout; dedans = veut[i - 1]; ordres++; }
    if (cap > haut) haut = cap; if (cap / haut - 1 < chute) chute = cap / haut - 1;
  }
  return {multiple: arr(cap, 2), chute: arr(chute * 100, 0), ordres, investi: arr(actifs / (p.length - 1) * 100, 0)};
}
const FACONS = {garder: () => true, moyenne: j => j.signes.prix === true, saufBaissier: j => j.verdict !== -1, siHaussier: j => j.verdict === 1};
export function strategies(J) {
  const p = J.map(j => j.p);
  return Object.fromEntries(Object.entries(FACONS).map(([k, f]) => [k, simule(p, J.map(f))]));
}
// Même suite de décisions, décalée au hasard : part des tirages qui font au moins aussi bien.
export function hasard(J, f, n = 1000) {
  const p = J.map(j => j.p), v = J.map(FACONS[f]), vrai = simule(p, v).multiple; let mieux = 0, g = 12345;
  const tire = () => { g = (g + 0x6D2B79F5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let k = 0; k < n; k++) { const s = 60 + Math.floor(tire() * (v.length - 120)); if (simule(p, v.map((_, i) => v[(i + s) % v.length])).multiple >= vrai) mieux++; }
  return arr(mieux / n * 100, 0);
}

export const VARIANTES = {
  'verdict à partir de 1': {verdict: 1}, 'verdict à partir de 3': {verdict: 3},
  'moyenne sur 150 jours': {moyenne: 150}, 'moyenne sur 250 jours': {moyenne: 250},
  'stablecoins à 0,5 %': {stables: 0.5}, 'stablecoins à 2 %': {stables: 2},
  'Bourse plus sensible': {techBull: -3, techBear: -7}, 'Bourse moins sensible': {techBull: -7, techBear: -15},
  'économie à 1': {economie: 1}, 'économie à 3': {economie: 3},
};
export function sensibilite(S, debut, J) {
  const r = Object.entries(VARIANTES).map(([nom, v]) => ({nom, ...choix(strategies(serie(S, debut, {R: {...REGLAGES, ...v}})))}));
  for (const [id, f] of Object.entries(FAMILLES)) {
    const K = J.map(j => { const v = Object.entries(j.familles).filter(([k, x]) => k !== id && x !== null).map(x => x[1]), t = v.reduce((a, b) => a + b, 0); return {...j, verdict: t >= REGLAGES.verdict ? 1 : t <= -REGLAGES.verdict ? -1 : 0}; });
    r.push({nom: `sans la famille « ${f.nom} »`, ...choix(strategies(K))});
  }
  return r;
}
const choix = s => ({saufBaissier: s.saufBaissier, siHaussier: s.siHaussier});

// Part du temps passée dans chaque avis : une famille toujours du même côté n'apprend rien.
export const repartition = J => Object.fromEntries(Object.keys(FAMILLES).map(f => [f, Object.fromEntries([[-1, 'bear'], [0, 'neutre'], [1, 'bull']].map(([v, n]) => [n, arr(J.filter(j => j.familles[f] === v).length / J.length * 100, 0)]))]));

export const repartitionThemes = J => Object.fromEntries(['prix', 'inflation', 'emploi', 'fed', 'taux', 'tech', 'etf', 'adoption'].map(t => { const l = J.filter(j => j.themes[t]); return [t, Object.fromEntries([[-1, 'bear'], [0, 'neutre'], [1, 'bull']].map(([v, n]) => [n, l.length ? arr(l.filter(j => j.themes[t].avis === v).length / l.length * 100, 0) : null]))]; }));

export function test(S) {
  const debut = '2018-01-01', J = serie(S, debut), C = cycles(S.btc), avant = J.filter(j => j.d < '2022-01-01'), apres = J.filter(j => j.d >= '2022-01-01');
  const long = serie(S, '2010-12-01');
  return {
    J, C,
    resultats: {
      debut, fin: J[J.length - 1].d, cout: COUT * 100,
      creux: auxCreux(J, C), sommets: auxSommets(J, C), suites: suites(J),
      suites2018: suites(avant)[180], suites2022: suites(apres)[180],
      alertes: {deux: alertes(long, 2, debut), trois: alertes(long, 3, debut)},
      strategies: {tout: strategies(J), '2018-2021': strategies(avant), '2022-2026': strategies(apres)},
      hasard: {saufBaissier: hasard(J, 'saufBaissier'), siHaussier: hasard(J, 'siHaussier'), moyenne: hasard(J, 'moyenne'), zone: hasardZone(J)},
      entreesZone: entreesZone(long),
      sensibilite: sensibilite(S, debut, J), repartition: {tout: repartition(J), '2018-2021': repartition(avant), '2022-2026': repartition(apres)}, repartitionThemes: {'2018-2021': repartitionThemes(avant), '2022-2026': repartitionThemes(apres)},
      // Le MVRV et le prix existent depuis 2010 : plus de cycles pour juger la zone basse.
      mvrv: C.map(c => ({type: c.type, d: c.d, prix: arr(c.v, c.v < 100 ? 2 : 0), mvrv: arr(S.mvrv.find(x => x.d === c.d)?.v ?? null, 2), provisoire: !c.confirme})),
      zoneLongue: Object.fromEntries([180, 365].map(h => [h, {zone: groupe(long, h, j => j.signes.zone === true), horsZone: groupe(long, h, j => j.signes.zone === false)}])),
    },
  };
}

// Version compacte pour le graphique : une valeur par jour à partir de `debut`. Le MVRV est celui du jour ; les signes, eux, utilisent celui connu ce jour-là.
export function compact(S, debut = '2017-12-01') {
  const J = serie(S, debut), C = cycles(S.btc), mvrv = new Map(S.mvrv.map(x => [x.d, x.v]));
  for (let i = 1; i < J.length; i++) if (J[i].d !== plus(J[i - 1].d, 1)) throw Error('jour manquant dans le prix : ' + J[i].d);
  const code = f => Object.keys(FAMILLES).reduce((s, k) => s * 4 + (f[k] === null ? 3 : f[k] + 1), 0);
  return {debut, fin: J[J.length - 1].d, prix: J.map(j => Math.round(j.p)), score: J.map(j => j.verdict === null ? null : j.total), familles: J.map(j => code(j.familles)), mvrv: J.map(j => arr(mvrv.get(j.d) ?? null, 2)),
    signes: J.map(j => (j.signes.zone ? 1 : 0) + (j.signes.argent ? 2 : 0) + (j.signes.contexte ? 4 : 0) + (j.signes.prix ? 8 : 0)), cycles: C.filter(c => c.d >= debut)};
}
