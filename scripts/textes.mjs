// Met en français le résultat de chaque règle. Aucune décision ici : les avis viennent de regles.mjs.
import {plus, REGLAGES as R} from './regles.mjs';
import {controleEtf} from './sources.mjs';

const f = (v, n = 1) => Math.abs(v).toLocaleString('fr-FR', {minimumFractionDigits: n, maximumFractionDigits: n});
const sg = (v, n = 1) => (v < 0 ? '−' : '+') + f(v, n);
const ent = v => Math.round(v).toLocaleString('fr-FR');
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const mois = d => MOIS[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4);
export const jour = d => (+d.slice(8, 10) === 1 ? '1er' : +d.slice(8, 10)) + ' ' + mois(d);
const md = v => Math.abs(v) >= 1e9 ? f(v / 1e9) + ' Md$' : ent(Math.abs(v) / 1e6) + ' M$';

export const TEXTES = {
  inflation: (t, S) => {
    const s = S.totale ?? [], a = s.find(x => x.d === t.d), b = s.find(x => x.d === `${+t.d.slice(0, 4) - 1}${t.d.slice(4)}`);
    return {valeur: f(t.an) + ' %', libelle: 'inflation sous-jacente (hors énergie et alimentation) sur 1 an, ' + mois(t.d),
      pourquoi: (t.avant === null ? '' : `Elle était à ${f(t.avant)} % trois mois plus tôt. `) + (a && b ? `L'inflation totale est à ${f((a.v / b.v - 1) * 100)} %. ` : '') + 'Plus elle résiste, moins la Fed peut baisser ses taux.',
      bascule: t.avis < 0 ? `Il faudrait une inflation sous-jacente à ${f(R.inflationHaute)} % ou moins, avec une hausse de moins de ${f(R.inflationHausse)} point en 3 mois.` : `Bear au-dessus de ${f(R.inflationHaute)} % ou si elle prend ${f(R.inflationHausse)} point en 3 mois. Bull sous ${f(R.inflationBasse)} % et en baisse.`};
  },
  emploi: t => ({valeur: (t.emplois < 0 ? '−' : '+') + ent(Math.abs(t.emplois)), libelle: `emplois sur un mois, ${mois(t.d)}, chômage à ${f(t.chomage)} %`,
    pourquoi: `Le plus bas du chômage sur 12 mois est de ${f(t.bas)} %. Des embauches qui calent peuvent freiner la Fed, mais un chômage qui grimpe annonce souvent un marché qui fuit le risque.`, bascule: t.avis < 0 ? `Il faudrait un chômage sous ${f(t.bas + R.chomageHausse)} %.` : `Bear si le chômage atteint ${f(t.bas + R.chomageHausse)} %. Bull si ${ent(R.emploisMin)} à ${ent(R.emploisMax)} emplois sont créés sans hausse du chômage.`}),
  fed: t => ({valeur: `${f(t.haut - 0.25, 2)}-${f(t.haut, 2)} %`,
    libelle: t.depuis ? `taux directeur, ${t.ecart > 0 ? 'relevé' : 'baissé'} de ${f(t.ecart, 2)} point, en vigueur depuis le ${jour(t.depuis)}` : 'taux directeur',
    pourquoi: t.avis === 0 ? 'Aucun changement depuis plus de 6 mois.' : t.ecart > 0 ? "La banque centrale américaine a durci sa politique. L'argent plus cher pèse sur les actifs risqués." : "La banque centrale américaine a assoupli sa politique. L'argent moins cher aide les actifs risqués.",
    bascule: t.avis ? `Il faudrait une ${t.avis < 0 ? 'baisse' : 'hausse'} de taux, ou aucun changement jusqu'au ${jour(t.fin)}.` : 'Bear après une hausse de taux, bull après une baisse.'}),
  taux: t => ({valeur: f(t.taux, 2) + ' %', libelle: 'taux américain à 10 ans, ' + jour(t.d),
    pourquoi: `${sg(t.ecart, 2)} point en 30 jours. Plus ce placement sans crypto rapporte, moins le risque attire. Côté liquidité, ${t.bilan === null ? 'le bilan de la Fed est absent aujourd\'hui, et ne compte pas' : `le bilan de la Fed fait ${sg(t.bilan)} % sur 3 mois`}. C'est une mesure américaine : aucune source publique simple ne donne la liquidité mondiale.`,
    bascule: t.avis < 0 ? `Il faudrait un taux à ${f(R.tauxHaut)} % ou moins, ou une baisse de ${f(R.tauxBaisse, 2)} point en 30 jours.` : `Bear au-dessus de ${f(R.tauxHaut)} %.`}),
  tech: t => ({valeur: (t.ecart < -0.05 ? '−' : '') + f(t.ecart) + ' %', libelle: `écart du Nasdaq avec son plus haut sur 1 an (${jour(t.dateHaut)})`,
    pourquoi: `Clôture à ${ent(t.niveau)} points le ${jour(t.d)}. La crypto suit souvent la Bourse tech, surtout quand elle baisse.`,
    bascule: `Au-dessus de ${ent(t.haut * (1 + R.techBull / 100))} points : bull. Sous ${ent(t.haut * (1 + R.techBear / 100))} : bear.`}),
  etf: (t, S) => ({valeur: (t.somme < 0 ? '−' : '+') + md(t.somme * 1e6), libelle: (t.somme < 0 ? 'sorties nettes' : 'entrées nettes') + ' sur 30 jours glissants, ETF bitcoin américains',
    pourquoi: `Ces fonds cotés détiennent du bitcoin : quand les clients sortent, les fonds en vendent. Dernière séance, le ${jour(t.d)} : ${(t.dernier < 0 ? '−' : '+') + f(t.dernier)} M$. ${controleEtf(S.etf, S.farside).texte}`,
    bascule: t.avis ? `Il faudrait un cumul sur 30 jours ${t.avis < 0 ? 'au-dessus de −' : 'sous +'}${R.etf} M$.` : `Bear sous −${R.etf} M$ en 30 jours, bull au-dessus de +${R.etf} M$.`}),
  adoption: (t, S) => {
    let x = ''; const s = S.adresses;
    if (s && s.length > 13 && s.at(-1).d >= plus(t.d, -7)) { const m = l => l.reduce((a, b) => a + b.v, 0) / l.length, a = m(s.slice(-7)), b = m(s.slice(-14, -7)); x = ` Adresses bitcoin utilisées : ${ent(a)} par jour en moyenne sur 7 relevés (${sg((a / b - 1) * 100)} % par rapport aux 7 d'avant). Elles sont là pour information et ne comptent pas dans l'avis.`; }
    return {valeur: ent(t.total / 1e9) + ' Md$', libelle: `stablecoins en circulation, ${sg(t.ecart, 2)} % sur 30 jours`, pourquoi: 'Les stablecoins (jetons calés sur le dollar) sont le cash du marché crypto.' + ' Le site de DefiLlama affiche un total un peu plus bas, sans doute parce qu\'il retire des doubles comptes.' + x, bascule: t.avis ? `Il faudrait une variation ${t.avis < 0 ? 'au-dessus de −' : 'sous +'}${R.stables} % en 30 jours.` : `Bear sous −${R.stables} % en 30 jours, bull au-dessus de +${R.stables} %.`};
  },
};

// Hors lectures : un total qui regarde en arrière.
export function hacks(liste, auj) {
  const l = liste.filter(x => x.v > 0 && x.d <= auj), dern = l.map(x => x.d).sort().pop();
  if (!dern || dern < plus(auj, -45)) throw Error('liste des piratages pas à jour (dernier : ' + dern + ')');
  const som = (a, b) => l.filter(x => x.d > a && x.d <= b).reduce((s, x) => s + x.v, 0), an = plus(auj, -365);
  const n = som(an, auj), p = som(plus(auj, -730), an), m = som(plus(auj, -30), auj);
  if (!p) throw Error('pas de comparaison possible');
  const gros = l.filter(x => x.d > an).reduce((a, b) => b.v > a.v ? b : a);
  return {avis: n > p ? -1 : n <= p * .75 ? 1 : 0, d: dern, valeur: md(n), libelle: 'volés sur 12 mois, selon la liste de DefiLlama',
    pourquoi: `Contre ${md(p)} les 12 mois d'avant. Plus gros vol : ${gros.nom} (${md(gros.v)}). Sur les 30 derniers jours : ${md(m)}. Les totaux varient d'une source à l'autre.`, bascule: 'Il faudrait plusieurs mois calmes.'};
}
export function deblocages(t) {
  const gros = t.gros.map(x => `${x.nom} le ${Number(x.d.slice(8))}/${x.d.slice(5, 7)} (${Math.round(x.part)} % de son offre)`).join(', ');
  return {avis: t.total > 2e9 ? -1 : 0, d: t.d, valeur: md(t.total), libelle: 'déblocages attendus sur les 30 prochains jours, selon DefiLlama',
    pourquoi: gros ? `Jetons où plus de 5 % de l'offre arrive d'un coup : ${gros}.` : "Aucun jeton suivi ne voit plus de 5 % de son offre arriver d'un coup.", bascule: 'Bear au-dessus de 2 Md$. Pour un achat, regarde le calendrier du jeton visé, pas ce total.'};
}
// Une liste, sans avis : dire si un texte aide ou freine demande de le lire.
export function reglementation(l, auj) {
  const n = l.filter(x => x.definitif).length, m = l.length - n, s = (k, un, plusieurs) => `${k} ${k > 1 ? plusieurs : un}`;
  return {avis: null, d: l[0]?.d ?? auj, valeur: String(l.length), libelle: `${l.length > 1 ? 'textes officiels américains' : 'texte officiel américain'} sur la crypto en 60 jours : ${s(n, 'règle définitive', 'règles définitives')}, ${s(m, 'proposition', 'propositions')}`,
    pourquoi: 'Les titres sont en anglais, tels que publiés. Les lois votées par le Congrès ne sont pas dans cette liste.', bascule: '', liens: l.slice(0, 5).map(x => ({d: x.d, titre: (x.definitif ? 'Définitive : ' : 'Proposition : ') + x.titre, url: x.url}))};
}
