// Trois sources de prix par jeton : une principale, puis deux plateformes d'échange. Elles prennent le relais si la principale manque, et servent de contrôle.
import {plus} from './regles.mjs';
export const ECART_MAX = 1, CONTROLE = 7; // en %, et en jours

// `principale` et `secours` : {nom, serie}, serie absente si la source ne répond pas.
// Rend la série à utiliser, le nom du relais s'il y en a un, et l'écart le plus grand avec chaque autre source sur les 7 dernières clôtures communes.
export function croise(principale, secours, auj) {
  const a_jour = s => s.serie?.length && s.serie.at(-1).d >= plus(auj, -2), p = principale.serie, r = a_jour(principale) ? null : secours.find(a_jour) ?? null;
  const serie = !r ? p ?? null : p?.length ? [...p, ...r.serie.filter(x => x.d > p.at(-1).d)] : r.serie; // une source en retard garde son passé, le relais ajoute les jours qui manquent
  const V = new Map((serie ?? []).slice(-CONTROLE).map(x => [x.d, x.v]));
  const controle = [principale, ...secours].filter(s => s.serie?.length && s.nom !== (r ?? principale).nom).map(s => {
    const l = s.serie.slice(-CONTROLE - 3).filter(x => V.has(x.d)); return {nom: s.nom, jours: l.length, ecart: Math.max(...l.map(x => Math.abs(x.v / V.get(x.d) - 1) * 100))};
  }).filter(c => c.jours).map(c => ({...c, ecart: Math.round(c.ecart * 100) / 100}));
  return {serie, sources: {principale: principale.nom, relais: r?.nom ?? null, controle, ok: controle.length ? controle.every(c => c.ecart <= ECART_MAX) : null}};
}
