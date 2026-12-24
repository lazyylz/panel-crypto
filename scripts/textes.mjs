// Met en français le résultat de chaque règle. Aucune décision ici : les avis viennent de score.mjs.
import {plus, REGLAGES as R} from './score.mjs';

const f = (v, n = 1) => Math.abs(v).toLocaleString('fr-FR', {minimumFractionDigits: n, maximumFractionDigits: n});
const sg = (v, n = 1) => (v < 0 ? '−' : '+') + f(v, n);
const ent = v => Math.round(v).toLocaleString('fr-FR');
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const mois = d => MOIS[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4);
export const jour = d => (+d.slice(8, 10) === 1 ? '1er' : +d.slice(8, 10)) + ' ' + mois(d);
const md = v => Math.abs(v) >= 1e9 ? f(v / 1e9) + ' Md$' : ent(Math.abs(v) / 1e6) + ' M$';

export const TEXTES = {
  prix: t => ({valeur: sg(t.ecart) + ' %', libelle: 'écart du bitcoin avec son prix moyen des 200 derniers jours',
    pourquoi: `Clôture à ${ent(t.prix)} $ le ${jour(t.d)}, pour une moyenne de ${ent(t.moyenne)} $. Ce repère de tendance longue confirme un retournement, il ne l'annonce pas.`,
    bascule: t.avis < 0 ? `Une clôture au-dessus de la moyenne (${ent(t.moyenne)} $ aujourd'hui).` : `Une clôture sous la moyenne (${ent(t.moyenne)} $ aujourd'hui).`}),
  inflation: (t, S) => {
    const s = S.totale ?? [], a = s.find(x => x.d === t.d), b = s.find(x => x.d === `${+t.d.slice(0, 4) - 1}${t.d.slice(4)}`);
    return {valeur: f(t.an) + ' %', libelle: 'inflation sous-jacente (hors énergie et alimentation) sur 1 an, ' + mois(t.d),
      pourquoi: (t.avant === null ? '' : `Elle était à ${f(t.avant)} % trois mois plus tôt. `) + (a && b ? `L'inflation totale est à ${f((a.v / b.v - 1) * 100)} %. ` : '') + 'Plus elle résiste, moins la Fed peut baisser ses taux.',
      bascule: 'Un recul sur plusieurs mois.'};
  },
  emploi: t => ({valeur: (t.emplois < 0 ? '−' : '+') + ent(Math.abs(t.emplois)), libelle: `emplois sur un mois, ${mois(t.d)}, chômage à ${f(t.chomage)} %`,
    pourquoi: `Le plus bas du chômage sur 12 mois est de ${f(t.bas)} %. Des embauches qui calent peuvent freiner la Fed, mais un chômage qui grimpe annonce souvent un marché qui fuit le risque.`, bascule: 'Le prochain rapport mensuel.'}),
  fed: t => ({valeur: `${f(t.haut - 0.25, 2)}-${f(t.haut, 2)} %`,
    libelle: t.depuis ? `taux directeur, ${t.ecart > 0 ? 'relevé' : 'baissé'} de ${f(t.ecart, 2)} point, en vigueur depuis le ${jour(t.depuis)}` : 'taux directeur',
    pourquoi: t.ecart > 0 ? "La banque centrale américaine a durci sa politique. L'argent plus cher pèse sur les actifs risqués." : "La banque centrale américaine a assoupli sa politique. L'argent moins cher aide les actifs risqués.",
    bascule: t.avis < 0 ? 'Une baisse de taux, ou 6 mois sans hausse.' : t.avis > 0 ? 'Une hausse de taux, ou 6 mois sans baisse.' : 'Le prochain changement de taux.'}),
  taux: t => ({valeur: f(t.taux, 2) + ' %', libelle: 'taux américain à 10 ans, ' + jour(t.d),
    pourquoi: `${sg(t.ecart, 2)} point en 30 jours. Plus ce placement sans crypto rapporte, moins le risque attire. Côté liquidité, le bilan de la Fed fait ${sg(t.bilan)} % sur 3 mois. C'est une mesure américaine : aucune source publique simple ne donne la liquidité mondiale.`,
    bascule: t.avis < 0 ? `Un 10 ans qui repasse sous ${f(R.tauxHaut)} %, ou qui perd ${f(R.tauxBaisse, 2)} point en 30 jours.` : `Un 10 ans qui dépasse ${f(R.tauxHaut)} %.`}),
  tech: t => ({valeur: (t.ecart < -0.05 ? '−' : '') + f(t.ecart) + ' %', libelle: `écart du Nasdaq avec son plus haut sur 1 an (${jour(t.dateHaut)})`,
    pourquoi: `Clôture à ${ent(t.niveau)} points le ${jour(t.d)}. La crypto suit souvent la Bourse tech, surtout quand elle baisse.`,
    bascule: `Au-dessus de ${ent(t.haut * (1 + R.techBull / 100))} points : bull. Sous ${ent(t.haut * (1 + R.techBear / 100))} : bear.`}),
  etf: t => ({valeur: (t.somme < 0 ? '−' : '+') + md(t.somme * 1e6), libelle: (t.somme < 0 ? 'sorties nettes' : 'entrées nettes') + ' sur 30 jours glissants, ETF bitcoin américains',
    pourquoi: `Ces fonds cotés détiennent du bitcoin : quand les clients sortent, les fonds en vendent. Dernière séance, le ${jour(t.d)} : ${(t.dernier < 0 ? '−' : '+') + f(t.dernier)} M$.`,
    bascule: `Un cumul sur 30 jours qui repasse ${t.avis < 0 ? 'au-dessus de −' : t.avis > 0 ? 'sous +' : 'au-delà de ±'}${R.etf} M$.`}),
  adoption: (t, S) => {
    let x = ''; const s = S.adresses;
    if (s && s.length > 13) { const m = l => l.reduce((a, b) => a + b.v, 0) / l.length, a = m(s.slice(-7)), b = m(s.slice(-14, -7)); x = ` Adresses bitcoin utilisées : ${ent(a)} par jour en moyenne sur 7 relevés (${sg((a / b - 1) * 100)} % par rapport aux 7 d'avant). Elles sont là pour information et ne comptent pas dans l'avis.`; }
    return {valeur: ent(t.total / 1e9) + ' Md$', libelle: `stablecoins en circulation, ${sg(t.ecart, 2)} % sur 30 jours`, pourquoi: 'Les stablecoins (jetons calés sur le dollar) sont le cash du marché crypto.' + x, bascule: `Une variation de plus de ${R.stables} % en 30 jours, dans un sens ou dans l'autre.`};
  },
};

// Hors score : un total qui regarde en arrière, utile pour le contexte.
export function hacks(liste, auj) {
  const l = liste.filter(x => x.v > 0 && x.d <= auj), dern = l.map(x => x.d).sort().pop();
  if (!dern || dern < plus(auj, -45)) throw Error('liste des piratages pas à jour (dernier : ' + dern + ')');
  const som = (a, b) => l.filter(x => x.d > a && x.d <= b).reduce((s, x) => s + x.v, 0), an = plus(auj, -365);
  const n = som(an, auj), p = som(plus(auj, -730), an), m = som(plus(auj, -30), auj);
  if (!p) throw Error('pas de comparaison possible');
  const gros = l.filter(x => x.d > an).reduce((a, b) => b.v > a.v ? b : a);
  return {avis: n > p ? -1 : n <= p * .75 ? 1 : 0, d: dern, valeur: md(n), libelle: 'volés sur 12 mois, selon la liste de DefiLlama',
    pourquoi: `Contre ${md(p)} les 12 mois d'avant. Plus gros vol : ${gros.nom} (${md(gros.v)}). Sur les 30 derniers jours : ${md(m)}. Les totaux varient d'une source à l'autre.`, bascule: 'Plusieurs mois calmes.'};
}

// Les signes de retournement, avec ce qui manque à chacun.
export function signesTextes(e) {
  const t = e.themes, s = e.signes, o = [];
  o.push({id: 'zone', nom: 'Zone basse', allume: s.zone, themes: ['valorisation'], condition: 'MVRV sous 1',
    actuel: t.valorisation ? `MVRV à ${f(t.valorisation.mvrv, 2)}` : 'donnée absente',
    sens: "Le MVRV divise le prix par le prix moyen auquel les bitcoins ont changé de mains pour la dernière fois. Sous 1, le détenteur moyen est en perte. C'est rare et souvent proche d'un creux, mais le prix peut encore baisser."});
  o.push({id: 'argent', nom: "L'argent revient", allume: s.argent, themes: ['adoption', 'etf'], condition: 'stablecoins en hausse sur 30 jours, et pas plus de 500 M$ sortis des ETF',
    actuel: [t.adoption ? `stablecoins ${sg(t.adoption.ecart, 2)} %` : null, t.etf ? `ETF ${(t.etf.somme < 0 ? '−' : '+') + md(t.etf.somme * 1e6)}` : null].filter(Boolean).join(', ') || 'donnée absente',
    sens: 'Pour que la hausse dure, il faut du cash qui entre.'});
  o.push({id: 'contexte', nom: 'Le contexte se détend', allume: s.contexte, themes: ['taux', 'tech'], condition: `taux à 10 ans sous ${f(R.tauxHaut)} % (ou en net recul), et Nasdaq à moins de 5 % de son plus haut`,
    actuel: [t.taux ? `10 ans à ${f(t.taux.taux, 2)} %` : null, t.tech ? `Nasdaq à ${(t.tech.ecart < -0.05 ? '−' : '') + f(t.tech.ecart)} %` : null].filter(Boolean).join(', ') || 'donnée absente',
    sens: 'La crypto suit souvent la Bourse tech, et des taux élevés rendent le risque moins attirant.'});
  o.push({id: 'prix', nom: 'Le prix confirme', allume: s.prix, themes: ['prix'], condition: 'bitcoin au-dessus de sa moyenne des 200 derniers jours',
    actuel: t.prix ? `${sg(t.prix.ecart)} % par rapport à la moyenne` : 'donnée absente', sens: "Le signe le plus tardif : une partie de la hausse est déjà passée quand il s'allume."});
  return o;
}
