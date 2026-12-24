// Les règles bear / neutre / bull. Fonctions pures : des séries en entrée, un thème en sortie.
// Une série est une liste [{d:'AAAA-MM-JJ', v:nombre}] triée par date.
const J = 864e5;
export const plus = (d, n) => new Date(Date.parse(d) + n * J).toISOString().slice(0, 10);
const der = s => s[s.length - 1];
const avant = (s, d) => s.filter(x => x.d <= d).pop();
const f = (v, n = 1) => Math.abs(v).toLocaleString('fr-FR', {minimumFractionDigits: n, maximumFractionDigits: n});
const sg = (v, n = 1) => (v < 0 ? '−' : '+') + f(v, n);
const arr = (v, n = 1) => Math.round(v * 10 ** n) / 10 ** n;
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const mois = d => MOIS[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4);
const jour = d => (+d.slice(8, 10) === 1 ? '1er' : +d.slice(8, 10)) + ' ' + mois(d);
const recule = (d, m) => { const [a, b] = d.split('-').map(Number); const t = new Date(Date.UTC(a, b - 1 - m, 1)); return t.toISOString().slice(0, 10); };

export function inflation(coeur, totale) {
  const an = (s, d) => { const a = s.find(x => x.d === d), b = s.find(x => x.d === recule(d, 12)); return a && b ? arr((a.v / b.v - 1) * 100) : null; };
  const d = der(coeur).d, y = an(coeur, d), p = an(coeur, recule(d, 3)), t = an(totale, d);
  if (y === null) throw Error('inflation sur 1 an incalculable');
  const e = p === null ? null : arr(y - p);
  return {biais: y > 3 || (e !== null && e >= 0.2) ? 'bear' : y < 2.5 && e !== null && e < 0 ? 'bull' : 'neutre',
    valeur: f(y) + ' %', libelle: 'inflation sous-jacente (hors énergie et alimentation) sur 1 an, ' + mois(d),
    pourquoi: (p === null ? '' : `Elle était à ${f(p)} % trois mois plus tôt. `) + (t === null ? '' : `L'inflation totale est à ${f(t)} %. `) + 'Plus elle résiste, moins la Fed peut baisser ses taux.', date: d};
}
export function emploi(postes, chomage) {
  const a = der(postes), b = postes[postes.length - 2], n = Math.round(a.v - b.v) * 1000;
  const u = der(chomage).v, bas = Math.min(...chomage.slice(-13).map(x => x.v)), avantU = chomage[chomage.length - 2].v;
  return {biais: arr(u - bas) >= 0.5 ? 'bear' : n >= 5e4 && n <= 2e5 && u <= avantU ? 'bull' : 'neutre',
    valeur: (n < 0 ? '−' : '+') + Math.abs(n).toLocaleString('fr-FR'), libelle: `emplois sur un mois, ${mois(a.d)}, chômage à ${f(u)} %`,
    pourquoi: `Le plus bas du chômage sur 12 mois est de ${f(bas)} %. Des embauches qui calent peuvent freiner la Fed, mais un chômage qui grimpe annonce souvent un marché qui fuit le risque.`, date: a.d};
}
export function fed(haut) {
  const d = der(haut); let i = haut.length - 1;
  while (i > 0 && haut[i - 1].v === d.v) i--;
  const ecart = i > 0 ? d.v - haut[i - 1].v : 0, recent = i > 0 && haut[i].d >= plus(d.d, -183);
  return {biais: !recent ? 'neutre' : ecart > 0 ? 'bear' : 'bull', valeur: `${f(d.v - 0.25, 2)}-${f(d.v, 2)} %`,
    libelle: i > 0 ? `taux directeur, ${ecart > 0 ? 'relevé' : 'baissé'} de ${f(ecart, 2)} point, en vigueur depuis le ${jour(haut[i].d)}` : 'taux directeur',
    pourquoi: ecart > 0 ? "La banque centrale américaine a durci sa politique. L'argent plus cher pèse sur les actifs risqués." : "La banque centrale américaine a assoupli sa politique. L'argent moins cher aide les actifs risqués.", date: d.d};
}
export function taux(dix, bilan) {
  const a = der(dix), b = avant(dix, plus(a.d, -30)); if (!b) throw Error('pas de point à 30 jours');
  const e = arr(a.v - b.v, 2), w = der(bilan), w0 = avant(bilan, plus(w.d, -91)), l = w0 ? (w.v / w0.v - 1) * 100 : 0;
  return {biais: e <= -0.25 ? (l > 0 ? 'bull' : 'neutre') : a.v > 4.5 ? 'bear' : 'neutre',
    valeur: f(a.v, 2) + ' %', libelle: 'taux américain à 10 ans, ' + jour(a.d),
    pourquoi: `${sg(e, 2)} point en 30 jours. Plus ce placement sans crypto rapporte, moins le risque attire. Côté liquidité, le bilan de la Fed fait ${sg(l)} % sur 3 mois. C'est une mesure américaine : aucune source publique simple ne donne la liquidité mondiale.`, date: a.d};
}
export function tech(nasdaq) {
  const a = der(nasdaq), an = nasdaq.filter(x => x.d >= plus(a.d, -365)), h = an.reduce((m, x) => x.v > m.v ? x : m), e = (a.v / h.v - 1) * 100;
  const n = v => Math.round(v).toLocaleString('fr-FR');
  return {biais: e > -5 ? 'bull' : e < -10 ? 'bear' : 'neutre', valeur: (e < -0.05 ? '−' : '') + f(e) + ' %', libelle: `écart du Nasdaq avec son plus haut sur 1 an (${jour(h.d)})`,
    pourquoi: `Clôture à ${n(a.v)} points le ${jour(a.d)}. La crypto suit souvent la Bourse tech, surtout quand elle baisse.`,
    bascule: `Au-dessus de ${n(h.v * .95)} points : bull. Sous ${n(h.v * .9)} : bear.`, date: a.d};
}
export function adoption(stables, adresses) {
  const a = der(stables), b = avant(stables, plus(a.d, -30)); if (!b) throw Error('pas de point à 30 jours');
  const e = (a.v / b.v - 1) * 100;
  let t = '';
  if (adresses && adresses.length > 13) { const m = l => l.reduce((s, x) => s + x.v, 0) / l.length, x = m(adresses.slice(-7)), y = m(adresses.slice(-14, -7)); t = ` Les adresses bitcoin utilisées : ${Math.round(x).toLocaleString('fr-FR')} par jour en moyenne sur 7 relevés (${sg((x / y - 1) * 100)} % par rapport aux 7 d'avant).`; }
  return {biais: e > 1 ? 'bull' : e < -1 ? 'bear' : 'neutre', valeur: Math.round(a.v / 1e9) + ' Md$', libelle: `stablecoins en circulation, ${sg(e, 2)} % sur 30 jours`,
    pourquoi: 'Les stablecoins (jetons calés sur le dollar) sont le cash du marché.' + t, bascule: 'Une variation de plus de 1 % en 30 jours, dans un sens ou dans l\'autre.', date: a.d};
}
export function hacks(liste, auj) {
  const l = liste.filter(x => x.v > 0 && x.d <= auj), dern = l.map(x => x.d).sort().pop();
  if (!dern || dern < plus(auj, -45)) throw Error('liste des piratages pas à jour (dernier : ' + dern + ')');
  const som = (a, b) => l.filter(x => x.d > a && x.d <= b).reduce((s, x) => s + x.v, 0);
  const n = som(plus(auj, -365), auj), p = som(plus(auj, -730), plus(auj, -365)), m = som(plus(auj, -30), auj);
  if (!p) throw Error('pas de comparaison possible');
  const gros = l.filter(x => x.d > plus(auj, -365)).reduce((a, b) => b.v > a.v ? b : a), md = v => v >= 1e9 ? f(v / 1e9) + ' Md$' : Math.round(v / 1e6) + ' M$';
  return {biais: n > p ? 'bear' : n <= p * .75 ? 'bull' : 'neutre', valeur: md(n), libelle: 'volés sur 12 mois, selon la liste de DefiLlama',
    pourquoi: `Contre ${md(p)} les 12 mois d'avant. Plus gros vol : ${gros.nom} (${md(gros.v)}). Sur les 30 derniers jours : ${md(m)}. Les totaux varient d'une source à l'autre.`, date: dern};
}
