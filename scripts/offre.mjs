// L'offre de jetons : ce que Ripple détient. Des constats, sans avis bear ou bull : leur effet sur le prix n'a pas été testé.
import {plus} from './regles.mjs';
const jours = (a, b) => (Date.parse(b) - Date.parse(a)) / 864e5, PAR_XRP = 1e6;

// Les comptes de Ripple, d'après l'annuaire public de XRPSCAN.
export function comptesRipple(noms) {
  const l = [...new Set(noms.filter(x => /^Ripple( Labs)?$/.test(x.name ?? '') && x.domain === 'ripple.com').map(x => x.account))];
  if (l.length < 60) throw Error(`Ripple : ${l.length} comptes connus, au moins 60 attendus`); return l;
}
// XRP qu'un compte a bloqués lui-même. Ceux qu'un autre lui a promis ne sont pas à lui, et d'autres jetons peuvent aussi être bloqués.
export const bloquesPar = (compte, objets) => objets.filter(o => o.LedgerEntryType === 'Escrow' && o.Account === compte && typeof o.Amount === 'string').reduce((s, o) => s + Number(o.Amount), 0) / PAR_XRP;

// Somme des comptes connus : [{solde, bloques}] en XRP. C'est un minimum, Ripple peut avoir des comptes que personne n'a identifiés.
export function poidsRipple(comptes, total, d) {
  const s = k => comptes.reduce((t, x) => t + x[k], 0), libres = s('solde'), bloques = s('bloques'), part = (libres + bloques) / total * 100;
  if (!(part > 10 && part < 60) || !(bloques > 0)) throw Error(`Ripple : total invraisemblable (${part.toFixed(1)} %)`);
  return {d, comptes: comptes.length, total, libres, bloques, part};
}

// La déclaration affichée sur ripple.com/xrp, mise à jour chaque fin de trimestre.
export function lireDeclaration(html) {
  const t = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>|&nbsp;/g, ' ').replace(/\s+/g, ' '), n = nom => Number(new RegExp(nom + ' ([\\d,]{9,})', 'i').exec(t)?.[1].replace(/,/g, '')), j = /As of (\d\d)\/(\d\d)\/(\d{4})/i.exec(t);
  const r = {d: j && `${j[3]}-${j[1]}-${j[2]}`, detenus: n('total xrp held by ripple'), bloques: n('total xrp placed in escrow')}, part = r.detenus / 1e11;
  if (!r.d || !(r.bloques > 0 && r.bloques <= r.detenus) || !(part > .1 && part < .6)) throw Error('déclaration de Ripple illisible'); return r;
}
// Les déclarations : jetons bloqués compris, de la plus ancienne à la plus récente. Celles de data/ripple.json, puis celle du site (`site`) si elle est plus récente.
// Affichée 150 jours au plus : la suivante doit être sortie bien avant.
export function declarationRipple({total, declarations, sources}, site = null) {
  const l = site && site.d > declarations.at(-1).d ? [...declarations, site] : declarations;
  l.forEach((x, i) => { if (!(x.bloques >= 0 && x.bloques <= x.detenus && x.detenus <= total) || (i && x.d <= l[i - 1].d)) throw Error('ripple.json : déclaration incohérente du ' + x.d); });
  const a = l.at(-1), b = l.at(-2);
  // Ce qui a quitté les comptes de Ripple entre les deux dernières déclarations, comparé aux XRP qui étaient déjà dehors.
  const sortis = b ? b.detenus - a.detenus : null, hausse = b ? sortis / (total - b.detenus) * 100 : null;
  return {...a, avant: b?.d ?? null, sortis, hausse, expire: plus(a.d, 150), parAn: b ? ((1 + hausse / 100) ** (365.25 / jours(b.d, a.d)) - 1) * 100 : null, sources};
}
