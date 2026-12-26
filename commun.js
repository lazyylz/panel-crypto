// Ce que les trois pages partagent : écriture des nombres et des dates, repères de couleur, échelles et graphique.
import {plus, contexte, basculeTendance, REGLAGES, CONTEXTE} from './regles.js';
export const $ = i => document.getElementById(i), MOT = {bear: 'Bear', neutre: 'Neutre', bull: 'Bull', vide: 'Absent'}, BIAIS = {'-1': 'bear', 0: 'neutre', 1: 'bull'};
export const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'], LONG = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const jour = (s, an) => { const [a, m, j] = s.slice(0, 10).split('-').map(Number); return (j === 1 ? '1er' : j) + ' ' + MOIS[m - 1] + (an ? ' ' + a : ''); };
export const date = s => { const [a, m, j] = s.slice(0, 10).split('-').map(Number); return (j === 1 ? '1er' : j) + ' ' + LONG[m - 1] + ' ' + a; };
export const ent = v => Math.round(v).toLocaleString('fr-FR'), dec = (v, n = 2) => v.toLocaleString('fr-FR', {minimumFractionDigits: n, maximumFractionDigits: n});
export const nombre = v => v < 1 ? dec(v, 3) : v < 100 ? dec(v) : ent(v), dol = v => nombre(v) + ' $';
export const sg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString('fr-FR', {maximumFractionDigits: 1});
export const pc = v => sg(v) + ' %', pl = (n, m) => n + ' ' + m + (n > 1 ? 's' : '');
const heure = t => new Date(t).toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'});
export const quand = t => new Date(t).toLocaleString('fr-FR', {day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'});
// Assez de chiffres pour rester du bon côté des limites : 0,9987 s'écrit « 0,999 », jamais « 1,00 ».
export const mvrvTexte = v => { let n = 2; while (n < 6 && [REGLAGES.mvrvBas, REGLAGES.mvrvHaut].some(s => v < s !== Number(v.toFixed(n)) < s)) n++; return dec(v, n); };
// Espaces insécables : « 89 % », « 6 741 $ », « Règle : » ne se coupent pas en fin de ligne.
export const fr = s => typeof s === 'string' ? s.replace(/ (?=[%$€»:;?!]|M\$|Md\$|k\$)/g, '\u00a0').replace(/« /g, '«\u00a0').replace(/(\d|\b1er) (?=(janv|févr|mars|avr|mai|juin|juil|août|sept|oct|nov|déc))/g, '$1\u00a0').replace(/\b1er /g, '1er\u00a0').replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u202f') : s;
export const el = (t, c, ...x) => { const e = document.createElement(t); if (c) e.className = c; e.append(...x.flat().filter(k => k !== null && k !== undefined && k !== '').map(fr)); return e; };
export const lien = (texte, url) => { const a = el('a', '', texte); a.href = url; if (/^https:/.test(url)) { a.target = '_blank'; a.rel = 'noopener'; } return a; };
{ const w = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT); while (w.nextNode()) w.currentNode.data = fr(w.currentNode.data); }
// Un avis se lit toujours par une forme et un mot, jamais par la couleur seule.
export const marque = b => { const i = el('i', 'm ' + b); i.setAttribute('aria-hidden', 'true'); return i; }, avis = b => el('span', 'avis ' + b, marque(b), MOT[b]), etat = x => absent(x) ? 'vide' : BIAIS[x.avis];
export const biaisDe = v => v === null || v === undefined ? 'vide' : BIAIS[v];
const NS = 'http://www.w3.org/2000/svg';
export const sv = (p, t, a, x) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (x !== undefined) e.textContent = x; p?.append(e); return e; };
export const auj = () => new Date().toISOString().slice(0, 10), absent = r => !r || r.statut === 'absent' || r.expire < auj();
export const json = async f => { const r = await fetch(`data/${f}.json?t=${Math.floor(Date.now() / 6e4)}`); if (!r.ok) throw Error(f); return r.json(); };

/* ---------- Les lectures ---------- */

export const VALEUR = {basse: 'Prix bas', intermediaire: 'Ni bas ni élevé', elevee: 'Prix élevé'};
export const valeurDe = v => v === null || v === undefined ? null : v < REGLAGES.mvrvBas ? 'basse' : v >= REGLAGES.mvrvHaut ? 'elevee' : 'intermediaire';
// Un thème trop vieux pour compter est absent, même si la mise à jour automatique s'est arrêtée.
export const compte = themes => contexte(Object.fromEntries(themes.map(t => [t.id, absent(t) ? null : t.avis])));
export const contexteMot = c => c.freins + c.neutres + c.appuis ? `${c.freins} bear, ${c.appuis} bull` : 'Absent';
// Ce qui manque ou dont il faut se méfier, dit en toutes lettres. `l` : [[nom, relevé]]. `journal` : alerte si le journal a été retouché.
export function manques(l, journal) {
  const f = (t, test) => { const x = l.filter(([, r]) => test(r)).map(([n]) => n); return x.length ? el('p', '', el('b', '', t + ' : '), x.join(', ') + '.') : null; }, e = $('manques');
  const t = [f('Donnée absente', absent), f('Source en panne, dernière valeur connue', r => !absent(r) && r.statut === 'panne'), f('À prendre avec prudence', r => !absent(r) && r.statut === 'douteux'), journal && !journal.intact ? el('p', '', el('b', '', 'Attention : '), `le journal des relevés a été modifié (${journal.raison}).`) : null].filter(Boolean);
  e.hidden = !t.length; e.replaceChildren(...t);
}
export const noteSource = r => absent(r) ? "Donnée absente : la source ne répond pas, ou sa dernière valeur est trop vieille. Rien ne parle à sa place." : r.statut === 'panne' ? `Source en panne : valeur vérifiée pour la dernière fois le ${quand(r.verifie)}.` : r.statut === 'douteux' ? (r.sources ? `À prendre avec prudence : ${ecartsPrix(r.sources)}.` : 'À prendre avec prudence : le contrôle de cette donnée a trouvé un écart.') : r.sources?.relais ? `${r.sources.principale} ne répond pas : les derniers prix viennent de ${r.sources.relais}.` : null;
// Le contrôle des prix par les autres sources, en une phrase.
const ecartsPrix = s => s.controle.filter(c => c.ecart > 1).map(c => `${c.nom} donne un prix différent de ${dec(c.ecart, 1)} %`).join(', ');
const memePrix = s => s?.ok ? ` Même prix chez ${s.controle.map(c => c.nom).join(' et ')}, à ${dec(Math.max(.1, Math.ceil(Math.max(...s.controle.map(c => c.ecart)) * 10) / 10), 1)} % près.` : '';
export const majTexte = (genere, cloture, sources) => (cloture ? `Clôture du ${jour(cloture, 1)}, v` : 'V') + `érifiée le ${new Date(genere).toLocaleDateString('fr-FR', {day: 'numeric', month: 'long'})} à ${heure(genere)}.` + memePrix(sources) + (Date.now() - Date.parse(genere) > 864e5 ? ' Attention, la mise à jour automatique est en retard.' : '');

// « Retournement » : un état en un mot, puis ce qu'il faudrait. Il constate, il ne prévoit pas.
export const ETATS = {non: 'Non', proche: 'Proche', cours: 'En cours'};
export const pastille = e => { const i = el('i', 'p ' + e); i.setAttribute('aria-hidden', 'true'); return i; };
export const retournement = (e, ...t) => el('div', 'retour ' + e, el('p', 'r-tete', 'Retournement : ', pastille(e), el('b', '', ETATS[e])), t.filter(Boolean).map(x => el('p', '', x)));
export const fiable = (F, an = 2018) => F ? `Depuis ${an}, le prix a franchi sa moyenne ${F.juges} fois en cours de semaine, et ça n'a tenu ${F.semaines} semaines que ${F.tenus} fois.` : '';
export function retourTendance(t, F, an) {
  const b = basculeTendance(t), sens = b.vers > 0 ? 'bull' : 'bear', cote = b.vers > 0 ? 'au-dessus' : 'en dessous';
  if (b.etat === 'cours') return retournement('cours', `Le prix est passé ${cote} de sa moyenne depuis dimanche. La ligne passera à ${sens} si c'est encore vrai à la clôture du dimanche ${date(plus(t.d, 7))}. ${fiable(F, an)}`);
  return retournement(b.etat, `Pour passer à ${sens}, il faudrait une clôture du dimanche ${cote} d'environ ${dol(rond(b.prix))}, soit ${pc(arrondi(b.effort))} par rapport à la clôture du ${date(t.jour.d)}.`);
}
const arrondi = v => Math.abs(v) < 10 ? Math.round(v * 10) / 10 : Math.round(v);
export const rond = v => Number(v.toPrecision(3));

// Une jauge : des parties nommées, celle où l'on est, et la valeur. parties : [[nom, largeur en %, active]].
export function jauge(parties, x, valeur, c = '') {
  const e = el('div', 'jauge ' + c), pos = Math.max(1, Math.min(99, x)), v = el('b', 'j-val', valeur), a = el('i', 'j-aig'); v.style.left = a.style.left = pos + '%'; v.style.transform = `translateX(-${pos}%)`;
  const cases = parties.map(([nom, l, actif]) => { const d = el('span', actif ? 'ici' : '', el('i'), nom); d.style.width = l + '%'; return d; });
  e.append(v, el('div', 'j-piste', cases, a)); e.setAttribute('aria-hidden', 'true'); return e;
}
export const jaugeTendance = t => { const x = Math.max(-60, Math.min(60, t.ecart)) / 1.2 + 50; return jauge([['sous la moyenne', 50, x < 50], ['au-dessus', 50, x >= 50]], x, pc(Math.round(t.ecart)), BIAIS[t.avis]); };
// Une ligne : la question, la réponse en grand, une image, une explication, le retournement, une limite.
export const ligne = (question, reponse, ...suite) => el('article', 'ligne', el('h3', '', question), el('p', 'reponse', reponse), suite.filter(Boolean));
export const limite = (...t) => el('p', 'limite', ...t);

/* ---------- Prix en direct ---------- */

// CoinGecko d'abord, puis Coinbase et Kraken s'il ne répond pas. Un écart de plus de 1 % entre eux est dit.
const lis = async u => { const r = await fetch(u, {signal: AbortSignal.timeout(10000)}); if (!r.ok) throw Error(u); return r.json(); };
const SIGLE = {bitcoin: ['BTC', 'XBT'], ripple: ['XRP', 'XRP'], solana: ['SOL', 'SOL']};
const DIRECT = {
  CoinGecko: async id => { const b = (await lis(`https://api.coingecko.com/api/v3/simple/price?ids=${id}&vs_currencies=usd,eur&include_24hr_change=true`))[id]; return {usd: b.usd, eur: b.eur, jour: b.usd_24h_change}; },
  Coinbase: async id => { const r = (await lis(`https://api.coinbase.com/v2/exchange-rates?currency=${SIGLE[id][0]}`)).data.rates; return {usd: Number(r.USD), eur: Number(r.EUR)}; },
  Kraken: async id => { const k = SIGLE[id][1], r = Object.entries((await lis(`https://api.kraken.com/0/public/Ticker?pair=${k}USD,${k}EUR`)).result), v = m => Number(r.find(([n]) => n.endsWith(m))[1].c[0]); return {usd: v('USD'), eur: v('EUR')}; },
};
export async function direct(id, nom) {
  const L = Object.entries(DIRECT).map(([source, f]) => f(id).then(v => { if (!(v.usd > 0 && v.eur > 0)) throw Error(source); return {source, ...v}; })); L.forEach(p => p.catch(() => {}));
  let b = null; for (const p of L) try { b = await p; break; } catch { /* source suivante */ }
  if (!b) { if (!$('direct').hasChildNodes()) $('direct').replaceChildren(el('span', '', 'Prix en direct indisponible pour le moment.')); return; }
  const montre = loin => $('direct').replaceChildren(el('b', '', dol(b.usd)), el('span', '', `${nom} en direct : ${nombre(b.eur)} €${Number.isFinite(b.jour) ? `, ${pc(b.jour)} en 24 h` : ''} (${b.source}, ${heure(Date.now())})`), loin.length ? el('span', '', `Attention, écart de prix : ${loin.map(x => `${dol(x.usd)} chez ${x.source}`).join(', ')}.`) : '');
  montre([]);
  const loin = (await Promise.allSettled(L)).filter(x => x.status === 'fulfilled').map(x => x.value).filter(x => Math.abs(x.usd / b.usd - 1) > .01); if (loin.length) montre(loin);
}

/* ---------- Tableaux ---------- */

export const tableau = (tetes, lignes, c = '') => el('table', c, el('thead', '', el('tr', '', tetes.map(h => { const x = el('th', '', h); x.scope = 'col'; return x; }))), el('tbody', '', lignes.map(l => el('tr', '', l.map((c, i) => { const d = el('td', '', c); d.dataset.l = fr(tetes[i]); return d; })))));
export const pli = (titre, ...t) => el('details', 'pli', el('summary', '', titre), el('div', '', t));
export const point = (titre, ...t) => el('li', '', el('b', '', titre + ' '), t);

/* ---------- Le prix dans le temps ---------- */

export const idx = (H, d) => Math.round((Date.parse(d) - Date.parse(H.debut)) / 864e5), dat = (H, i) => plus(H.debut, i);
// La courbe du haut : le prix depuis `d0`, avec sa moyenne 200 jours. L'aire part de zéro, donc sa hauteur dit vrai.
export function courbeHaute(H, d0, nomDepart, nom) {
  const g = $('courbe'), W = Math.max(280, g.clientWidth), h = g.clientHeight, fin = H.prix.length - 1, n = fin - d0, P = H.prix.slice(d0), e = pc(Math.round((P[n] / P[0] - 1) * 100));
  let s = 0; const M = []; for (let i = Math.max(0, d0 - 199); i <= fin; i++) { s += H.prix[i] - (i >= d0 + 1 && i - 200 >= 0 ? H.prix[i - 200] : 0); if (i >= d0) M.push(i >= 199 ? s / 200 : null); }
  const max = Math.max(...P, ...M) * 1.04, x = i => i / n * W, y = v => h - v / max * h, q = sv(null, 'svg', {width: W, height: h, viewBox: `0 0 ${W} ${h}`, role: 'img', 'aria-label': `${nom} du ${date(dat(H, d0))} au ${date(dat(H, fin))}, de ${dol(P[0])} à ${dol(P[n])}. Moyenne des 200 derniers jours : ${dol(rond(M[n]))}.`});
  sv(q, 'path', {class: 'aire', d: `M0 ${h}` + P.map((v, i) => `L${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('') + `L${W} ${h}Z`});
  sv(q, 'path', {class: 'moyenne', d: M.map((v, i) => v === null ? '' : `L${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('').replace('L', 'M')});
  const k = Math.round(n * .74), haut = y(Math.max(M[k], ...P.slice(Math.round(n * .55), Math.round(n * .95)))) - 12; sv(q, 'text', {x: x(k), y: Math.max(16, haut), 'text-anchor': 'middle'}, fr('moyenne 200 jours'));
  g.replaceChildren(q); $('bouts').replaceChildren(el('p', '', el('b', '', dol(P[0])), el('span', '', nomDepart + jour(dat(H, d0), 1))), el('p', '', el('b', '', dol(P[n])), el('span', '', `clôture du ${jour(dat(H, fin), 1)}, ${e}`)));
}
const toile = document.createElement('canvas').getContext('2d'), large = t => { toile.font = '600 15px "Atkinson Hyperlegible Next", system-ui, sans-serif'; return toile.measureText(t).width; };
const graduations = (lo, hi) => { const r = hi / lo, m = r > 3000 ? [1] : r > 12 ? [1, 3] : r > 6 ? [1, 2, 5] : [1, 1.5, 2, 3, 4, 6, 8], l = []; for (let k = Math.floor(Math.log10(lo)); 10 ** k <= hi; k++) for (const x of m) l.push(Number((x * 10 ** k).toPrecision(2))); return l.filter(v => v > lo && v < hi); };
const axe = v => v >= 1e3 ? dec(v / 1e3, 0) + ' k$' : v.toLocaleString('fr-FR', {maximumSignificantDigits: 2}) + ' $';
// Axe du temps commun aux deux graphiques.
function temps(s, H, i0, i1, x, {L, W, HT, bas}) {
  const n = i1 - i0, an = n > 900, k = n > 3000 ? 24 : an ? 12 : n > 500 ? 3 : n > 330 ? 2 : 1, larg = an ? 38 : 76; let dernier = -99;
  for (let i = i0; i <= i1; i++) { const d = dat(H, i), X = x(i); if (d.slice(8) !== '01' || (+d.slice(5, 7) - 1) % Math.min(k, 12) || k === 24 && +d.slice(0, 4) % 2) continue; sv(s, 'line', {x1: X, x2: X, y1: bas, y2: bas + 6, stroke: 'var(--neutre)'}); if (X - dernier < larg || X > W - larg / 2 || X < L - (an ? 1 : -14)) continue; dernier = X; sv(s, 'text', {x: X, y: HT - 6, 'text-anchor': 'middle'}, an ? d.slice(0, 4) : MOIS[+d.slice(5, 7) - 1] + ' ' + d.slice(2, 4)); }
}
function doigt(s, i0, i1, {L, DR}, va, depart) {
  let pos = depart; const n = i1 - i0, aller = i => { pos = Math.max(i0, Math.min(i1, i)); va(pos); };
  s.onpointermove = s.onpointerdown = e => aller(i0 + Math.round((e.clientX - s.getBoundingClientRect().left - L) / (DR - L) * n));
  s.onkeydown = e => { const p = {ArrowLeft: -1, ArrowRight: 1, PageUp: -30, PageDown: 30}[e.key]; if (p) { e.preventDefault(); aller(pos + p); } }; aller(pos);
}
const svg = (W, HT, aria) => sv(null, 'svg', {width: W, height: HT, viewBox: `0 0 ${W} ${HT}`, role: 'img', tabindex: 0, 'aria-label': aria + ' Flèches gauche et droite pour lire une date.'});
const cadre = (boite, bref) => { const W = Math.max(280, boite.clientWidth), petit = W < 720, HT = petit ? bref ? 300 : 372 : bref ? 380 : 480; return {W, petit, L: petit ? 66 : 70, DR: W - (petit ? 16 : 8), haut: 16, HT, bas: HT - 34}; };
// Prix en échelle logarithmique et moyenne 200 jours. `zone` : jours à teinter.
export function graphePrix(boite, H, {i0, i1, pos, nom, zone, va}) {
  const c = cadre(boite), {W, petit, L, DR, haut, HT, bas} = c, n = i1 - i0, P = H.prix, an = n > 900; let lo = Infinity, hi = 0; for (let i = i0; i <= i1; i++) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); }
  lo *= petit && an ? .66 : .84; hi *= 1.18; const x = i => L + (i - i0) / n * (DR - L), y = v => haut + Math.log(hi / v) / Math.log(hi / lo) * (bas - haut);
  const s = svg(W, HT, `${nom} du ${date(dat(H, i0))} au ${date(dat(H, i1))}.`);
  const bandes = (f, fait) => { for (let i = i0; i <= i1; i++) { const v = f(i); let j = i; while (j < i1 && f(j + 1) === v) j++; fait(v, x(i), x(Math.min(j + 1, i1))); i = j; } };
  if (zone) bandes(zone, (v, g, d) => v && sv(s, 'rect', {x: g, width: Math.max(1.5, d - g), y: haut, height: bas - haut, fill: 'var(--zone)'}));
  for (const v of graduations(lo, hi)) { sv(s, 'line', {x1: L, x2: DR, y1: y(v), y2: y(v), stroke: 'var(--filet)'}); sv(s, 'text', {x: L - 8, y: y(v) + 4, 'text-anchor': 'end'}, fr(axe(v))); }
  temps(s, H, i0, i1, x, c);
  let m = '', t = '', somme = 0;
  for (let i = 0; i <= i1; i++) { somme += P[i] - (i >= 200 ? P[i - 200] : 0); if (i < i0) continue; t += (t ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(P[i]).toFixed(1); const v = somme / 200; if (i >= 199 && v > lo && v < hi) m += (m ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }
  if (m) sv(s, 'path', {d: m, fill: 'none', stroke: 'var(--neutre)', 'stroke-width': 1.5, 'stroke-dasharray': '6 4'});
  sv(s, 'path', {d: t, fill: 'none', stroke: 'var(--encre)', 'stroke-width': n > 1500 ? petit ? 1.4 : 1.7 : 2.2, 'stroke-linejoin': 'round'});
  const cur = sv(s, 'line', {y1: haut, y2: bas, stroke: 'var(--encre)', 'stroke-width': 1}), pt = sv(s, 'circle', {r: 5.5, fill: 'var(--encre)', stroke: 'var(--fond)', 'stroke-width': 2});
  // Sommets et creux, sans chevauchement des étiquettes
  const pris = [], surTrace = b => { for (let i = Math.max(i0, Math.floor(i0 + (b.x0 - L) / (DR - L) * n)), f = Math.min(i1, Math.ceil(i0 + (b.x1 - L) / (DR - L) * n)); i <= f; i++) { const v = y(P[i]); if (v > b.y0 && v < b.y1) return true; } };
  const libre = b => b.x0 >= L && b.x1 <= W && b.y0 >= 0 && b.y1 < bas && !pris.some(q => b.x0 < q.x1 && b.x1 > q.x0 && b.y0 < q.y1 && b.y1 > q.y0) && !surTrace(b);
  const C = H.cycles, taille = k => Math.min(...[C[k - 1], C[k + 1]].filter(Boolean).map(q => Math.abs(Math.log(q.v / C[k].v)))), vus = C.map((e, k) => ({...e, k})).filter(e => idx(H, e.d) >= i0 && idx(H, e.d) <= i1).sort((a, b) => taille(b.k) - taille(a.k));
  const signes = vus.map(e => { const X = x(idx(H, e.d)), Y = y(P[idx(H, e.d)]), bs = e.type === 'creux'; sv(s, 'path', {d: bs ? `M${X - 7} ${Y + 12}h14l-7 -11z` : `M${X - 7} ${Y - 12}h14l-7 11z`, fill: bs ? 'var(--bull)' : 'var(--bear)', stroke: 'var(--fond)', 'stroke-width': 1.5}); pris.push({x0: X - 7, x1: X + 7, y0: bs ? Y : Y - 13, y1: bs ? Y + 13 : Y}); return {e, X, Y, bs, v: dol(e.v)}; });
  for (const {e, X, Y, bs, v} of signes) {
    pose: for (const t of petit && an ? [v] : [(e.confirme ? bs ? 'creux ' : 'sommet ' : bs ? 'plus bas ' : 'plus haut ') + v, v]) { const l = large(fr(t)) + 4, g = Math.max(L + 2, Math.min(W - l - (petit ? 8 : 0), X - l / 2)); for (const [x0, b] of [[g, Y + (bs ? 28 : -17)], [X + 11, Y + (bs ? 12 : -2)], [X - l - 11, Y + (bs ? 12 : -2)], [g, Y + (bs ? 46 : -35)]]) { const r = {x0, x1: x0 + l, y0: b - 13, y1: b + 4}; if (libre(r)) { sv(s, 'text', {x: x0 + l / 2, y: b, 'text-anchor': 'middle', class: 'fort'}, fr(t)); pris.push(r); break pose; } } }
  }
  doigt(s, i0, i1, c, i => { cur.setAttribute('x1', x(i)); cur.setAttribute('x2', x(i)); pt.setAttribute('cx', x(i)); pt.setAttribute('cy', y(P[i])); va(i); }, pos ?? i1); boite.replaceChildren(s);
}
// Deux courbes ramenées à 100 au départ. series : [{v: [...], trait, nom}].
export function grapheDuo(boite, H, {i0, i1, pos, series, va}) {
  const c = cadre(boite, 1), {W, petit, L, DR, haut, HT, bas} = c, n = i1 - i0, S = series.map(s => s.v.map(v => v / s.v[i0] * 100)); let lo = Infinity, hi = 0; for (const s of S) for (let i = i0; i <= i1; i++) { lo = Math.min(lo, s[i]); hi = Math.max(hi, s[i]); }
  lo *= .9; hi *= 1.1; const x = i => L + (i - i0) / n * (DR - L), y = v => haut + Math.log(hi / v) / Math.log(hi / lo) * (bas - haut), s = svg(W, HT, `${series.map(s => s.nom).join(' et ')}, base 100 le ${date(dat(H, i0))}.`);
  for (const v of [...new Set([...graduations(lo, hi), 100])]) { sv(s, 'line', {x1: L, x2: DR, y1: y(v), y2: y(v), stroke: v === 100 ? 'var(--neutre)' : 'var(--filet)'}); if (v === 100 || Math.abs(y(v) - y(100)) > 15) sv(s, 'text', {x: L - 8, y: y(v) + 4, 'text-anchor': 'end'}, fr(ent(v))); }
  temps(s, H, i0, i1, x, c);
  S.forEach((v, k) => { let t = ''; for (let i = i0; i <= i1; i++) t += (t ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v[i]).toFixed(1); sv(s, 'path', {d: t, fill: 'none', stroke: series[k].trait, 'stroke-width': n > 1500 ? petit ? 1.4 : 1.8 : 2.2, 'stroke-linejoin': 'round'}); });
  const cur = sv(s, 'line', {y1: haut, y2: bas, stroke: 'var(--encre)', 'stroke-width': 1}), pts = series.map(q => sv(s, 'circle', {r: 5, fill: q.trait, stroke: 'var(--fond)', 'stroke-width': 2}));
  doigt(s, i0, i1, c, i => { cur.setAttribute('x1', x(i)); cur.setAttribute('x2', x(i)); pts.forEach((p, k) => { p.setAttribute('cx', x(i)); p.setAttribute('cy', y(S[k][i])); }); va(i, S.map(v => v[i])); }, pos ?? i1); boite.replaceChildren(s);
}
// Le choix d'une période : une liste native, grande et simple à utiliser au doigt, au clavier ou avec un lecteur d'écran.
export function choix(id, noms, choisi, fait) { const s = $(id); s.replaceChildren(...noms.map((t, i) => { const o = el('option', '', t); o.value = i; return o; })); s.value = choisi; s.onchange = () => fait(+s.value); }
// Section en cours, dans la barre du haut
export function suivreSections() {
  const liens = [...document.querySelectorAll('.aller a[href^="#"]')], vue = new IntersectionObserver(E => E.forEach(e => { if (e.isIntersecting) liens.forEach(a => a.toggleAttribute('data-ici', a.hash === '#' + e.target.id)); }), {rootMargin: '-30% 0px -65% 0px'}); liens.forEach(a => vue.observe($(a.hash.slice(1))));
}
// Largeur changée ou polices chargées : redessiner.
export function redessine(f) { let l = innerWidth; addEventListener('resize', () => { if (innerWidth !== l) { l = innerWidth; f(); } }); document.fonts?.ready.then(f); }
