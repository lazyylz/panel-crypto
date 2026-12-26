// L'offre de jetons : ce que Ripple détient. Des constats, sans avis bear ou bull : leur effet sur le prix n'a pas été testé.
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

// Les déclarations de Ripple, tenues à la main dans data/ripple.json : jetons bloqués compris, de la plus ancienne à la plus récente.
export function declarationRipple({total, declarations: l, expire, sources}) {
  l.forEach((x, i) => { if (!(x.bloques >= 0 && x.bloques <= x.detenus && x.detenus <= total) || (i && x.d <= l[i - 1].d)) throw Error('ripple.json : déclaration incohérente du ' + x.d); });
  const a = l.at(-1), b = l.at(-2);
  // Ce qui a quitté les comptes de Ripple entre les deux dernières déclarations, comparé aux XRP qui étaient déjà dehors.
  const sortis = b ? b.detenus - a.detenus : null, hausse = b ? sortis / (total - b.detenus) * 100 : null;
  return {...a, avant: b?.d ?? null, sortis, hausse, parAn: b ? ((1 + hausse / 100) ** (365.25 / jours(b.d, a.d)) - 1) * 100 : null, expire, sources};
}
