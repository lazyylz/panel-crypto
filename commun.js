// Ce que les deux pages partagent : écriture des nombres et des dates, repères de couleur, échelles et graphique.
import {plus, contexte, REGLAGES, CONTEXTE} from './regles.js';
export const $ = i => document.getElementById(i), MOT = {bear: 'Frein', neutre: 'Neutre', bull: 'Appui', vide: 'Absent'}, BIAIS = {'-1': 'bear', 0: 'neutre', 1: 'bull'};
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
export const fr = s => typeof s === 'string' ? s.replace(/ (?=[%$€»:;?!]|M\$|Md\$|k\$)/g, '\u00a0').replace(/« /g, '«\u00a0').replace(/\b1er /g, '1er\u00a0').replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u202f') : s;
export const el = (t, c, ...x) => { const e = document.createElement(t); if (c) e.className = c; e.append(...x.flat().filter(k => k !== null && k !== undefined && k !== '').map(fr)); return e; };
export const lien = (texte, url) => { const a = el('a', '', texte); a.href = url; if (/^https:/.test(url)) { a.target = '_blank'; a.rel = 'noopener'; } return a; };
{ const w = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT); while (w.nextNode()) w.currentNode.data = fr(w.currentNode.data); }
// Un avis se lit toujours par une forme et un mot, jamais par la couleur seule.
export const marque = b => { const i = el('i', 'm ' + b); i.setAttribute('aria-hidden', 'true'); return i; }, avis = b => el('span', 'avis ' + b, marque(b), MOT[b]);
export const biaisDe = v => v === null || v === undefined ? 'vide' : BIAIS[v];
const NS = 'http://www.w3.org/2000/svg';
export const sv = (p, t, a, x) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (x !== undefined) e.textContent = x; p?.append(e); return e; };
export const auj = () => new Date().toISOString().slice(0, 10), absent = r => !r || r.statut === 'absent' || r.expire < auj();
export const json = async f => { const r = await fetch(`data/${f}.json?t=${Math.floor(Date.now() / 6e4)}`); if (!r.ok) throw Error(f); return r.json(); };

/* ---------- Les lectures ---------- */

export const TENDANCE = {'-1': 'Baissière', 1: 'Haussière'}, VALEUR = {basse: 'Basse', intermediaire: 'Intermédiaire', elevee: 'Élevée'};
export const valeurDe = v => v === null || v === undefined ? null : v < REGLAGES.mvrvBas ? 'basse' : v >= REGLAGES.mvrvHaut ? 'elevee' : 'intermediaire';
// Un thème trop vieux pour compter est absent, même si la mise à jour automatique s'est arrêtée.
export const compte = themes => contexte(Object.fromEntries(themes.map(t => [t.id, absent(t) ? null : t.avis])));
export const contexteMot = c => c.freins + c.neutres + c.appuis ? `${pl(c.freins, 'frein')}, ${pl(c.appuis, 'appui')}` : 'Absent';
export const contexteDit = c => `${pl(c.neutres, 'neutre')} sur ${CONTEXTE.length} thèmes` + (c.absents.length ? `, ${pl(c.absents.length, 'absent')}` : '') + '. Un compte, pas une note.';
export const lecture = (nom, mot, dit) => el('div', '', el('span', 'nom', nom), el('span', 'mot', mot), el('span', 'dit', dit));
// Ce qui manque ou dont il faut se méfier, dit en toutes lettres. `l` : [[nom, relevé]].
export function manques(l) {
  const f = (t, test) => { const x = l.filter(([, r]) => test(r)).map(([n]) => n); return x.length ? `${t} : ${x.join(', ')}. ` : ''; };
  const t = f('Donnée absente', absent) + f('Source en panne, dernière valeur connue', r => !absent(r) && r.statut === 'panne') + f('À prendre avec prudence', r => !absent(r) && r.statut === 'douteux'), e = $('manques');
  e.hidden = !t; e.replaceChildren(el('span', '', t.trim()));
}
export const noteSource = r => absent(r) ? "Donnée absente : la source ne répond pas, ou sa dernière valeur est trop vieille. Rien ne parle à sa place." : r.statut === 'panne' ? `Source en panne : valeur vérifiée pour la dernière fois le ${quand(r.verifie)}.` : r.statut === 'douteux' ? 'À prendre avec prudence : le contrôle de cette donnée a trouvé un écart.' : null;
export const majTexte = (genere, cloture) => (cloture ? `Lectures : clôture du ${jour(cloture)}, v` : 'V') + `érifié le ${new Date(genere).toLocaleDateString('fr-FR', {day: 'numeric', month: 'short'})} à ${heure(genere)}` + (Date.now() - Date.parse(genere) > 864e5 ? '. Attention, la mise à jour automatique est en retard.' : '');
export const ditTendance = (t, nom) => `${nom} ${t.avis > 0 ? 'au-dessus de' : 'sous'} sa moyenne 200 jours` + (t.depuis ? ` depuis le ${jour(t.depuis, 1)}` : '');
export const attenteTendance = t => t.jour.avis === t.avis ? null : `Depuis dimanche, le prix est repassé ${t.jour.avis > 0 ? 'au-dessus' : 'en dessous'} de sa moyenne. La lecture ne changera que si c'est encore vrai à la clôture du ${date(plus(t.d, 7))}.`;

// Une échelle horizontale. zones : [de, à, plein] en %, reperes : [position en %, texte].
export function echelle(b, zones, reperes, pos) {
  const e = el('div', 'echelle ' + b, zones.map(([de, a, plein]) => { const i = el('i', plein ? 'plein' : ''); i.style.left = de + '%'; i.style.width = `calc(${a - de}% - 2px)`; return i; }), reperes.map(([x, t]) => { const s = el('span', x < 12 ? 'g' : x > 88 ? 'd' : '', t); s.style.left = x + '%'; return s; }));
  if (pos !== null) { const a = el('i', 'aig'); a.style.left = Math.max(1, Math.min(99, pos)) + '%'; e.append(a); } e.setAttribute('aria-hidden', 'true'); return e;
}
export const echelleTendance = t => { const x = Math.max(-60, Math.min(60, t.ecart)) / 1.2 + 50; return echelle(BIAIS[t.avis], [[0, 100], [Math.min(50, x), Math.max(50, x), 1]], [[50, 'moyenne 200 jours']], x); };

/* ---------- Prix en direct ---------- */

export async function direct(id, nom) {
  try {
    const r = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${id}&vs_currencies=usd,eur&include_24hr_change=true`); if (!r.ok) throw 0; const b = (await r.json())[id];
    $('direct').replaceChildren(`${nom} en direct\u00a0: `, el('b', '', dol(b.usd)), ` (${nombre(b.eur)}\u00a0€), ${fr(pc(b.usd_24h_change))} en 24\u00a0h, CoinGecko, ${heure(Date.now())}`);
  } catch { if (!$('direct').hasChildNodes()) $('direct').textContent = 'Prix en direct indisponible pour le moment.'; }
}

/* ---------- Tableaux ---------- */

export const tableau = (tetes, lignes, c = '') => el('table', c, el('thead', '', el('tr', '', tetes.map(h => { const x = el('th', '', h); x.scope = 'col'; return x; }))), el('tbody', '', lignes.map(l => el('tr', '', l.map((c, i) => { const d = el('td', '', c); d.dataset.l = fr(tetes[i]); return d; })))));
export const pli = (titre, ...t) => { const d = el('details', 'pli', el('summary', '', titre), el('div', '', t)); d.open = innerWidth >= 720; return d; };
export const point = (titre, ...t) => el('li', '', el('b', '', titre + ' '), t);

/* ---------- Le prix dans le temps ---------- */

export const idx = (H, d) => Math.round((Date.parse(d) - Date.parse(H.debut)) / 864e5), dat = (H, i) => plus(H.debut, i);
// La courbe du haut : le prix depuis `d0`. L'aire part de zéro, donc sa hauteur dit vrai.
export function courbeHaute(H, d0, nomDepart, nom) {
  const fin = H.prix.length - 1, P = H.prix.slice(d0), max = Math.max(...P), n = P.length - 1, e = pc(Math.round((P[n] / P[0] - 1) * 100));
  $('courbe').replaceChildren(); sv($('courbe'), 'path', {d: 'M0 1000' + P.map((v, i) => `L${(i / n * 1000).toFixed(1)} ${(1000 - v / max * 1000).toFixed(1)}`).join('') + 'L1000 1000Z'});
  $('courbe').setAttribute('aria-label', `${nom} du ${date(dat(H, d0))} au ${date(dat(H, fin))}, de ${dol(P[0])} à ${dol(P[n])}`);
  $('bouts').replaceChildren(el('p', '', el('b', '', dol(P[0])), el('span', '', nomDepart + jour(dat(H, d0), 1))), el('p', '', el('b', '', dol(P[n])), el('span', '', `clôture du ${jour(dat(H, fin), 1)}, ${e}`)));
}
const toile = document.createElement('canvas').getContext('2d'), large = t => { toile.font = '600 13px "Instrument Sans", system-ui, sans-serif'; return toile.measureText(t).width; };
const graduations = (lo, hi) => { const r = hi / lo, m = r > 12 ? [1, 3] : r > 6 ? [1, 2, 5] : [1, 1.5, 2, 3, 4, 6, 8], l = []; for (let k = Math.floor(Math.log10(lo)); 10 ** k <= hi; k++) for (const x of m) l.push(Number((x * 10 ** k).toPrecision(2))); return l.filter(v => v > lo && v < hi); };
const axe = v => v >= 1e3 ? dec(v / 1e3, 0) + ' k$' : v.toLocaleString('fr-FR', {maximumSignificantDigits: 2}) + ' $';
const larges = i => i < 720;
// Axe du temps commun aux deux graphiques.
function temps(s, H, i0, i1, x, {L, W, HT, bas}) {
  const n = i1 - i0, an = n > 900, k = an ? 12 : n > 500 ? 3 : n > 330 ? 2 : 1, larg = an ? 38 : 76; let dernier = -99;
  for (let i = i0; i <= i1; i++) { const d = dat(H, i), X = x(i); if (d.slice(8) !== '01' || (+d.slice(5, 7) - 1) % k) continue; sv(s, 'line', {x1: X, x2: X, y1: bas + 15, y2: bas + 20, stroke: 'var(--neutre)'}); if (X - dernier < larg || X > W - larg / 2 || X < L - (an ? 1 : -14)) continue; dernier = X; sv(s, 'text', {x: X, y: HT - 6, 'text-anchor': 'middle'}, an ? d.slice(0, 4) : MOIS[+d.slice(5, 7) - 1] + ' ' + d.slice(2, 4)); }
}
function doigt(s, i0, i1, {L, DR}, va, depart) {
  let pos = depart; const n = i1 - i0, aller = i => { pos = Math.max(i0, Math.min(i1, i)); va(pos); };
  s.onpointermove = s.onpointerdown = e => aller(i0 + Math.round((e.clientX - s.getBoundingClientRect().left - L) / (DR - L) * n));
  s.onkeydown = e => { const p = {ArrowLeft: -1, ArrowRight: 1, PageUp: -30, PageDown: 30}[e.key]; if (p) { e.preventDefault(); aller(pos + p); } }; aller(pos);
}
const svg = (W, HT, aria) => sv(null, 'svg', {width: W, height: HT, viewBox: `0 0 ${W} ${HT}`, role: 'img', tabindex: 0, 'aria-label': aria + ' Flèches gauche et droite pour lire une date.'});
const cadre = (boite, bref) => { const W = Math.max(280, boite.clientWidth), petit = larges(W), HT = petit ? bref ? 300 : 372 : bref ? 380 : 480; return {W, petit, L: petit ? 62 : 54, DR: W - (petit ? 16 : 8), haut: 16, HT, bas: HT - 44}; };
// Prix en échelle logarithmique, moyenne 200 jours, tendance de la semaine en bas. `zone` : jours à teinter.
export function graphePrix(boite, H, {i0, i1, pos, nom, zone, va}) {
  const c = cadre(boite), {W, petit, L, DR, haut, HT, bas} = c, n = i1 - i0, P = H.prix, an = n > 900; let lo = Infinity, hi = 0; for (let i = i0; i <= i1; i++) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); }
  lo *= petit && an ? .66 : .84; hi *= 1.18; const x = i => L + (i - i0) / n * (DR - L), y = v => haut + Math.log(hi / v) / Math.log(hi / lo) * (bas - haut);
  const s = svg(W, HT, `${nom} du ${date(dat(H, i0))} au ${date(dat(H, i1))}, avec la tendance de chaque semaine.`);
  const bandes = (f, fait) => { for (let i = i0; i <= i1; i++) { const v = f(i); let j = i; while (j < i1 && f(j + 1) === v) j++; fait(v, x(i), x(Math.min(j + 1, i1))); i = j; } };
  if (zone) bandes(zone, (v, g, d) => v && sv(s, 'rect', {x: g, width: Math.max(1.5, d - g), y: haut, height: bas - haut, fill: 'var(--zone)'}));
  for (const v of graduations(lo, hi)) { sv(s, 'line', {x1: L, x2: DR, y1: y(v), y2: y(v), stroke: 'var(--filet)'}); sv(s, 'text', {x: L - 8, y: y(v) + 4, 'text-anchor': 'end'}, fr(axe(v))); }
  temps(s, H, i0, i1, x, c);
  bandes(i => H.tendance[i], (v, g, d) => v !== null && sv(s, 'rect', {x: g, width: Math.max(.6, d - g), y: bas + 2, height: 12, fill: v > 0 ? 'var(--bull)' : 'var(--bear)'}));
  let m = '', t = '', somme = 0;
  for (let i = 0; i <= i1; i++) { somme += P[i] - (i >= 200 ? P[i - 200] : 0); if (i < i0) continue; t += (t ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(P[i]).toFixed(1); const v = somme / 200; if (i >= 199 && v > lo && v < hi) m += (m ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }
  if (m) sv(s, 'path', {d: m, fill: 'none', stroke: 'var(--neutre)', 'stroke-width': 1.5, 'stroke-dasharray': '6 4'});
  sv(s, 'path', {d: t, fill: 'none', stroke: 'var(--encre)', 'stroke-width': n > 1500 ? petit ? 1.4 : 1.7 : 2.2, 'stroke-linejoin': 'round'});
  const cur = sv(s, 'line', {y1: haut, y2: bas + 14, stroke: 'var(--encre)', 'stroke-width': 1}), pt = sv(s, 'circle', {r: 5.5, fill: 'var(--encre)', stroke: 'var(--fond)', 'stroke-width': 2});
  // Sommets et creux, sans chevauchement des étiquettes
  const pris = [], libre = b => b.x0 >= L && b.x1 <= W && b.y0 >= 0 && b.y1 < bas && !pris.some(q => b.x0 < q.x1 && b.x1 > q.x0 && b.y0 < q.y1 && b.y1 > q.y0);
  for (const e of H.cycles.filter(e => idx(H, e.d) >= i0 && idx(H, e.d) <= i1)) {
    const X = x(idx(H, e.d)), Y = y(P[idx(H, e.d)]), bs = e.type === 'creux', v = dol(e.v); sv(s, 'circle', {cx: X, cy: Y, r: 5.5, fill: bs ? 'var(--bull)' : 'var(--bear)', stroke: 'var(--fond)', 'stroke-width': 2}); pris.push({x0: X - 6, x1: X + 6, y0: Y - 6, y1: Y + 6});
    pose: for (const t of petit && an ? [v] : [(e.confirme ? bs ? 'creux ' : 'sommet ' : bs ? 'plus bas ' : 'plus haut ') + v, v]) { const l = large(fr(t)) + 4, g = Math.max(L + 2, Math.min(W - l - (petit ? 8 : 0), X - l / 2)); for (const [x0, b] of [[g, Y + (bs ? 22 : -11)], [X + 9, Y + 5], [X - l - 9, Y + 5], [g, Y + (bs ? 38 : -27)]]) { const r = {x0, x1: x0 + l, y0: b - 12, y1: b + 3}; if (libre(r)) { sv(s, 'text', {x: x0 + l / 2, y: b, 'text-anchor': 'middle', class: 'fort'}, fr(t)); pris.push(r); break pose; } } }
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
// Boutons de période : garde le bouton choisi au milieu de la rangée sur téléphone.
export function boutons(q, noms, choisi, clic) {
  q.replaceChildren(...noms.map((t, i) => { const b = el('button', '', t); b.type = 'button'; b.setAttribute('aria-pressed', i === choisi); b.onclick = () => { clic(i); q.children[i].focus({preventScroll: true}); centre(q); }; return b; }));
}
export const centre = q => { const c = q.querySelector('[aria-pressed=true]'); if (c) q.scrollLeft = c.offsetLeft - q.offsetLeft - (q.clientWidth - c.offsetWidth) / 2; };
// Section en cours, dans la barre du haut
export function suivreSections() {
  const liens = [...document.querySelectorAll('.aller a[href^="#"]')], vue = new IntersectionObserver(E => E.forEach(e => { if (e.isIntersecting) liens.forEach(a => a.toggleAttribute('data-ici', a.hash === '#' + e.target.id)); }), {rootMargin: '-30% 0px -65% 0px'}); liens.forEach(a => vue.observe($(a.hash.slice(1))));
}
// Largeur changée ou polices chargées : redessiner.
export function redessine(f) { let l = innerWidth; addEventListener('resize', () => { if (innerWidth !== l) { l = innerWidth; f(); } }); document.fonts?.ready.then(f); }
