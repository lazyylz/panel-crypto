// Le test sur le passé de la version 3, décrit dans TEST.md. Mêmes règles que le panel, sans copie.
import {etat, lectures, valorisation, plus, REGLAGES, VERSION} from './regles.mjs';

export const COUT = 0.005, DEBUT = '2018-01-01';
const arr = (v, n = 1) => v === null || !Number.isFinite(v) ? null : Math.round(v * 10 ** n) / 10 ** n;
const mediane = l => { if (!l.length) return null; const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const jours = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const evol = (a, b, n = 0) => arr((b / a - 1) * 100, n), net = v => v < 100 ? arr(v, 4) : Math.round(v);

// Un jour garde la lecture du dernier dimanche connu : [{d, p, tendance, mvrv, valo}].
export function parJour(prix, mvrv = [], R = REGLAGES) {
  const L = lectures(prix, R), M = new Map(mvrv.map(x => [x.d, x])); let k = -1;
  return prix.map(x => { while (k + 1 < L.length && L[k + 1].d <= x.d) k++; const m = M.get(plus(x.d, -1)); return {d: x.d, p: x.v, tendance: k < 0 ? null : L[k].avis, mvrv: m?.v ?? null, valo: m ? valorisation([m], R).etat : null}; });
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

// Quand la clôture passe de l'autre côté de la moyenne en semaine, la lecture du dimanche confirme-t-elle, et tient-elle `tient` jours ?
export function franchissements(prix, debut, tient = 56, R = REGLAGES) {
  const J = parJour(prix, [], R), S = []; let somme = 0, vu = null, cas = 0, confirmes = 0, juges = 0, tenus = 0;
  prix.forEach((x, i) => { somme += x.v - (i >= R.moyenne ? prix[i - R.moyenne].v : 0); S.push(i >= R.moyenne - 1 ? x.v > somme / R.moyenne ? 1 : -1 : null); });
  J.forEach((j, i) => {
    if (new Date(j.d).getUTCDay() === R.lecture) { vu = null; return; }
    if (j.d < debut || j.tendance === null || vu || S[i] === j.tendance) return;
    let k = i; while (k < J.length && new Date(J[k].d).getUTCDay() !== R.lecture) k++;
    vu = j.d; if (k >= J.length) return; const ok = J[k].tendance !== j.tendance; cas++; confirmes += ok;
    if (k + tient < J.length) { juges++; tenus += ok && J.slice(k, k + tient + 1).every(q => q.tendance === J[k].tendance); }
  });
  return {cas, confirmes, juges, tenus, semaines: tient / 7};
}

/* ---------- 1. Retard aux sommets et aux creux ---------- */

const premier = (suite, sens) => suite.find(j => j.tendance === sens) ?? null;
export function auxCreux(J, C) {
  return C.map((c, i) => [c, C[i - 1], C[i + 1]]).filter(([c, a]) => c.type === 'creux' && a && c.d >= J[0].d).map(([c, avant, apres]) => {
    const k = J.findIndex(j => j.d === c.d), fin = apres ? J.findIndex(j => j.d === apres.d) : J.length - 1, b = premier(J.slice(k, fin + 1), 1);
    const baisse = J.slice(Math.max(0, J.findIndex(j => j.d >= avant.d)), k + 31), z = baisse.find(j => j.valo === 'basse'), dedans = z ? J.slice(J.indexOf(z), fin + 1).filter(j => j.valo === 'basse') : [];
    return {creux: c.d, prix: net(c.v), provisoire: !c.confirme, sommet: avant.d, prixSommet: net(avant.v), chute: evol(avant.v, c.v), duree: jours(avant.d, c.d), tendance: J[k].tendance, mvrv: arr(J[k].mvrv, 2),
      zone: z ? {d: z.d, avance: jours(z.d, c.d), restait: z.d < c.d ? evol(z.p, c.v) : 0, fin: dedans[dedans.length - 1].d, jours: dedans.length} : null,
      double: c.confirme ? {d: c.confirme, jours: jours(c.d, c.confirme)} : null,
      bascule: b ? {d: b.d, jours: jours(c.d, b.d), hausse: evol(c.v, b.p), reste: apres ? evol(b.p, apres.v) : null} : null, sommetSuivant: apres?.d ?? null, hausseTotale: apres ? evol(c.v, apres.v) : null};
  });
}
export function auxSommets(J, C) {
  return C.map((c, i) => [c, C[i + 1]]).filter(([c, b]) => c.type === 'sommet' && b && c.d >= J[0].d).map(([c, b]) => {
    const k = J.findIndex(j => j.d === c.d), t = premier(J.slice(k, J.findIndex(j => j.d === b.d) + 1), -1);
    return {sommet: c.d, prix: net(c.v), tendance: J[k].tendance, mvrv: arr(J[k].mvrv, 2), bascule: t ? {d: t.d, jours: jours(c.d, t.d), perdu: evol(c.v, t.p)} : null, chuteFinale: evol(c.v, b.v), provisoire: !b.confirme};
  });
}
// Part des jours où la tendance était du bon côté, entre des sommets et des creux datés après coup.
export function accord(J, C) {
  const n = {sommet: [0, 0], creux: [0, 0]};
  C.forEach((c, i) => { const fin = C[i + 1]?.d; if (!fin) return; for (const j of J) if (j.d >= c.d && j.d < fin && j.tendance !== null) { n[c.type][1]++; if (j.tendance === (c.type === 'sommet' ? -1 : 1)) n[c.type][0]++; } });
  return {baisses: arr(n.sommet[0] / n.sommet[1] * 100, 0), hausses: arr(n.creux[0] / n.creux[1] * 100, 0)};
}

/* ---------- 2. Faux départs ---------- */

// Chaque passage à « haussière », jusqu'au retour à « baissière ». Faux départ : le prix a baissé entre les deux.
export function passages(J) {
  const r = []; let changements = 0;
  for (let i = 1; i < J.length; i++) {
    if (J[i - 1].tendance === null || J[i].tendance === J[i - 1].tendance) continue; changements++;
    if (J[i].tendance === 1) r.push({d: J[i].d, prix: net(J[i].p), fin: null, evolution: null}); else if (r.length) Object.assign(r[r.length - 1], {fin: J[i].d, evolution: evol(r[r.length - 1].prix, J[i].p)});
  }
  const finis = r.filter(x => x.fin);
  return {liste: r, changements, parAn: arr(changements / (J.length / 365.25)), finis: finis.length, faux: finis.filter(x => x.evolution < 0).length};
}

/* ---------- 3 à 5. Suivre la tendance ou garder ---------- */

// Décision à la clôture, ordre au prix du lendemain, coût à chaque ordre. Hors du marché, l'argent ne rapporte rien.
function courbe(p, veut, cout) {
  const r = [1]; let dedans = false, ordres = 0, actifs = 0;
  for (let i = 1; i < p.length; i++) {
    let c = r[i - 1]; if (dedans) { c *= p[i] / p[i - 1]; actifs++; }
    if (veut[i - 1] !== dedans) { c *= 1 - cout; dedans = veut[i - 1]; ordres++; }
    r.push(c);
  }
  return {r, ordres, actifs};
}
export function simule(p, veut, cout = COUT) {
  const {r, ordres, actifs} = courbe(p, veut, cout); let haut = 1, chute = 0;
  for (const c of r) { if (c > haut) haut = c; if (c / haut - 1 < chute) chute = c / haut - 1; }
  return {multiple: arr(r[r.length - 1], 2), chute: arr(chute * 100, 0), ordres, investi: arr(actifs / (p.length - 1) * 100, 0)};
}
const suivre = J => J.map(j => j.tendance === 1), garder = J => J.map(() => true), prix = J => J.map(j => j.p);
export const compare = (J, cout = COUT) => ({de: J[0].d, a: J[J.length - 1].d, garder: simule(prix(J), garder(J), cout), suivre: simule(prix(J), suivre(J), cout)});
// Écart annuel entre suivre et garder, avec sa fourchette : on recompose l'histoire en tirant au hasard des blocs de jours consécutifs.
export function fourchette(J, {bloc = 90, tirages = 2000, cout = COUT} = {}) {
  const p = prix(J), log = r => r.slice(1).map((x, i) => Math.log(x / r[i])), a = log(courbe(p, suivre(J), cout).r), b = log(courbe(p, garder(J), cout).r), n = a.length;
  let g = 12345; const tire = () => { g = (g + 0x6D2B79F5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const cumul = l => { const r = [0]; for (const x of l) r.push(r[r.length - 1] + x); return r; }, A = cumul([...a, ...a]), B = cumul([...b, ...b]), an = s => (Math.exp(s / n * 365.25) - 1) * 100;
  const l = []; for (let k = 0; k < tirages; k++) { let x = 0, y = 0; for (let m = 0; m < n; m += bloc) { const o = Math.floor(tire() * n), q = Math.min(bloc, n - m); x += A[o + q] - A[o]; y += B[o + q] - B[o]; } l.push(an(x) - an(y)); }
  l.sort((x, y) => x - y); return {ecart: arr(an(A[n]) - an(B[n]), 0), bas: arr(l[Math.floor(tirages * .05)], 0), haut: arr(l[Math.ceil(tirages * .95) - 1], 0)};
}
const NOMS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
export function sensibilite(serie, debut) {
  const f = (nom, v, cout) => { const s = compare(parJour(serie, [], {...REGLAGES, ...v}).filter(j => j.d >= debut), cout).suivre; return {nom, multiple: s.multiple, chute: s.chute, ordres: s.ordres}; };
  return [...NOMS.slice(1).map((n, i) => f(`lue le ${n}`, {lecture: i + 1})), f('moyenne 150 jours', {moyenne: 150}), f('moyenne 250 jours', {moyenne: 250}), f('sans coût', {}, 0), f('coût de 1 %', {}, .01)];
}

/* ---------- 6. MVRV sous 1, entrée par entrée ---------- */

export function entreesZone(J) {
  const r = []; let dernier = -99;
  J.forEach((j, i) => {
    if (j.valo !== 'basse') return;
    if (i - dernier > 60) { const a = n => J[i + n] ? evol(j.p, J[i + n].p) : null; r.push({d: j.d, prix: arr(j.p, j.p < 100 ? 2 : 0), pire: arr((Math.min(...J.slice(i, i + 366).map(x => x.p)) / j.p - 1) * 100, 0), a180: a(180), a365: a(365)}); }
    dernier = i;
  });
  return r;
}
const bilanZone = l => Object.fromEntries(['a180', 'a365'].map(k => { const x = l.map(e => e[k]).filter(v => v !== null); return [k, {cas: x.length, hausses: x.filter(v => v > 0).length, mediane: arr(mediane(x), 0)}]; }));

/* ---------- Tout ---------- */

// Un même calcul pour le bitcoin, XRP et SOL.
function etude(serie, mvrv, debut) {
  const J = parJour(serie, mvrv), j = J.filter(x => x.d >= debut), C = cycles(serie);
  return {J, j, C, r: {sommets: auxSommets(j, C), creux: auxCreux(j, C), accord: accord(j, C), passages: passages(j), departs: [debut, ...['2020', '2022', '2023', '2025'].map(a => a + '-01-01').filter(d => d > debut)].map(d => compare(j.filter(x => x.d >= d))), hasard: fourchette(j)}};
}
export function test(S) {
  const {J, C, r} = etude(S.btc, S.mvrv, DEBUT), avant = J.filter(x => x.d < DEBUT && x.tendance !== null), z = entreesZone(J);
  return {version: VERSION, debut: DEBUT, fin: J[J.length - 1].d, cout: COUT * 100, ...r,
    avant2018: {...compare(avant), accord: accord(avant, C), passages: (({liste, ...x}) => x)(passages(avant)), hasard: fourchette(avant)},
    sensibilite: sensibilite(S.btc, DEBUT), franchis: franchissements(S.btc, DEBUT), zone: {entrees: z, ...bilanZone(z), part: arr(J.filter(x => x.d >= DEBUT && x.valo === 'basse').length / J.filter(x => x.d >= DEBUT && x.valo).length * 100, 0)},
    mvrv: C.map(c => ({type: c.type, d: c.d, mvrv: arr(S.mvrv.find(x => x.d === c.d)?.v ?? null, 2)}))};
}

// XRP ou SOL (`k`) : la même tendance, et l'évolution entre les sommets et les creux du bitcoin. Un jeton plus jeune que 2018 commence à sa première lecture.
export function testJeton(S, k) {
  const serie = S[k].prix, debut = [DEBUT, lectures(serie)[0].d].sort()[1], depuis = ['2017-12-01', serie[0].d].sort()[1];
  const {j, r} = etude(serie, S[k].mvrv, debut), P = new Map(serie.map(x => [x.d, x.v])), C = cycles(S.btc).filter(c => c.d >= depuis), fin = [S.btc[S.btc.length - 1].d, j[j.length - 1].d].sort()[0], B = S.btc.find(x => x.d === fin);
  const pts = [...C.map(c => ({d: c.d, type: c.type, provisoire: !c.confirme, btc: c.v})), {d: fin, type: 'jour', btc: B.v}];
  return {version: VERSION, debut, fin, ...r, franchis: franchissements(serie, debut), phases: pts.slice(1).map((b, i) => { const a = pts[i]; return {de: a.d, a: b.d, sens: a.type, provisoire: !!b.provisoire || b.type === 'jour', btc: evol(a.btc, b.btc), [k]: evol(P.get(a.d), P.get(b.d))}; }).filter(x => x.de < x.a),
    sousUn: arr(j.filter(x => x.mvrv !== null && x.mvrv < 1).length / j.filter(x => x.mvrv !== null).length * 100, 0)};
}

// Versions compactes pour les graphiques : une valeur par jour. Passé recalculé avec les règles d'aujourd'hui, à ne pas confondre avec le journal.
const continu = J => { for (let i = 1; i < J.length; i++) if (J[i].d !== plus(J[i - 1].d, 1)) throw Error('jour manquant dans le prix : ' + J[i].d); return J; };
const repere = (serie, debut) => cycles(serie).filter(c => c.d >= debut).map(c => ({...c, v: c.v < 100 ? Number(c.v.toPrecision(4)) : Math.round(c.v)}));
export function compact(S, debut = '2011-01-01') {
  const J = continu(parJour(S.btc, S.mvrv).filter(j => j.d >= debut)), mvrv = new Map(S.mvrv.map(x => [x.d, x.v])), X = J.map(j => etat(S, j.d).contexte);
  return {version: VERSION, debut, fin: J[J.length - 1].d, prix: J.map(j => net(j.p)), mvrv: J.map(j => arr(mvrv.get(j.d) ?? null, 4)), tendance: J.map(j => j.tendance), appuis: X.map(x => x.appuis), freins: X.map(x => x.freins), absents: X.map(x => x.absents.length), cycles: repere(S.btc, debut)};
}
export function compactJeton(S, k, debut = S[k].prix[0].d) {
  const J = continu(parJour(S[k].prix, S[k].mvrv).filter(j => j.d >= debut)), B = new Map(S.btc.map(x => [x.d, x.v]));
  return {version: VERSION, debut, fin: J[J.length - 1].d, prix: J.map(j => Number(j.p.toPrecision(4))), btc: J.map(j => Math.round(B.get(j.d) ?? 0) || null), ...(S[k].mvrv ? {mvrv: J.map(j => arr(j.mvrv, 3))} : {}), tendance: J.map(j => j.tendance), cycles: repere(S[k].prix, debut)};
}
