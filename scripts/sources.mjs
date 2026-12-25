// Relève les séries publiques, sans clé. Une source en panne ne bloque pas les autres.

async function get(u, essais = 3) {
  for (let i = 0; ; i++) try {
    const r = await fetch(u, {headers: {'User-Agent': 'panel-biais'}, signal: AbortSignal.timeout(60000)});
    if (!r.ok) throw Error(r.status + ' ' + new URL(u).host);
    return await r.text();
  } catch (e) { if (i >= essais - 1) throw e; await new Promise(k => setTimeout(k, 3000 * (i + 1))); }
}
const jourDe = t => new Date(Number(t) * 1000).toISOString().slice(0, 10);
function verifie(s, nom, min) {
  if (s.length < min) throw Error(`${nom} : ${s.length} valeurs, au moins ${min} attendues`);
  const x = s.find((x, i) => !/^\d{4}-\d\d-\d\d$/.test(x.d) || !Number.isFinite(x.v) || (i && x.d <= s[i - 1].d));
  if (x) throw Error(`${nom} : valeur illisible (${JSON.stringify(x)})`);
  return s;
}
const trie = s => s.sort((a, b) => a.d < b.d ? -1 : 1);

export const lireFred = (t, id) => verifie(t.trim().split(/\r?\n/).slice(1).map(l => l.split(',')).filter(c => c[1] && c[1] !== '.').map(c => ({d: c[0], v: Number(c[1])})), id, 24);
// Prix et MVRV d'un jeton, jour par jour.
export function lireCoinMetrics(t, nom = 'bitcoin') {
  const l = trie(JSON.parse(t).data.map(x => ({d: x.time.slice(0, 10), p: Number(x.PriceUSD), m: Number(x.CapMVRVCur)})));
  return {prix: verifie(l.filter(x => x.p > 0).map(x => ({d: x.d, v: x.p})), 'prix, ' + nom, 3000), mvrv: verifie(l.filter(x => x.m > 0).map(x => ({d: x.d, v: x.m})), 'MVRV, ' + nom, 3000)};
}
// Seuls les jours finis comptent : le point du jour bouge encore, et ferait changer l'avis d'un relevé à l'autre.
export const lireStables = (t, auj) => verifie(JSON.parse(t).map(x => ({d: jourDe(x.date), v: Number(x.totalCirculatingUSD?.peggedUSD)})).filter(x => x.d >= '2017-11-29' && x.d < auj), 'stablecoins', 1000);
// `complet` est faux quand la source elle-même signale qu'il manque un fonds dans le total du jour.
export function lireEtf(t) {
  const [h, ...l] = t.trim().split(/\r?\n/).map(x => x.split(',')), d = h.indexOf('date'), v = h.indexOf('total'), c = h.indexOf('coverage');
  if (d < 0 || v < 0) throw Error('ETF : colonnes inattendues');
  const s = verifie(trie(l.filter(x => x[v] !== '' && x[v] !== undefined).map(x => ({d: x[d], v: Number(x[v]), complet: c < 0 ? null : x[c] === 'reconciled'}))), 'ETF', 400);
  if (s.some(x => Math.abs(x.v) > 5000)) throw Error('ETF : flux quotidien invraisemblable');
  return s;
}
// Le tableau de Farside, lu directement : sert seulement à contrôler le fichier ci-dessus. Une séance avec des cases vides est ignorée.
const M3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function lireFarside(html) {
  const r = [];
  for (const [ligne] of html.matchAll(/<tr[\s\S]*?<\/tr>/gi)) {
    const c = [...ligne.matchAll(/<td[\s\S]*?<\/td>/gi)].map(([x]) => x.replace(/<[^>]*>|&nbsp;/g, ' ').trim()), j = /^(\d\d?) (\w{3}) (\d{4})$/.exec(c[0] ?? '');
    if (!j || c.length < 4 || c.slice(1).some(x => x === '-' || x === '')) continue;
    const x = c[c.length - 1].replace(/,/g, ''), v = Number(x.replace(/^\((.*)\)$/, '-$1'));
    if (Number.isFinite(v) && M3.includes(j[2])) r.push({d: `${j[3]}-${String(M3.indexOf(j[2]) + 1).padStart(2, '0')}-${j[1].padStart(2, '0')}`, v});
  }
  return verifie(trie(r), 'Farside', 5);
}
// Le fichier des ETF recopie Farside. On compare les séances communes, et on signale celles où il manque un fonds.
export function controleEtf(etf, farside, depuis = 30) {
  if (!etf?.length) return {ok: null, texte: ''};
  const fin = etf[etf.length - 1].d, trous = etf.filter(x => x.complet === false && Date.parse(x.d) > Date.parse(fin) - depuis * 864e5).map(x => x.d), F = new Map((farside ?? []).map(x => [x.d, x.v]));
  const l = etf.slice(-10).filter(x => F.has(x.d)), faux = l.filter(x => Math.abs(x.v - F.get(x.d)) > 1);
  const manque = trous.length ? ` La source signale ${trous.length} séance${trous.length > 1 ? 's' : ''} avec un fonds manquant.` : '';
  if (l.length < 3) return {ok: trous.length ? false : null, texte: "Le site de Farside n'a pas répondu à la lecture automatique : ces chiffres viennent d'une seule source, sans contrôle." + manque};
  return {ok: !faux.length && !trous.length, texte: (faux.length ? `Attention : ${faux.length} séance${faux.length > 1 ? 's diffèrent' : ' diffère'} du tableau de Farside.` : `Vérifié avec Farside sur ${l.length} séances.`) + manque};
}
const lireVols = t => JSON.parse(t).map(x => ({d: jourDe(x.date), v: Number(x.amount) || 0, nom: String(x.name)}));
const lireAdresses = t => JSON.parse(t).values.map(x => ({d: jourDe(x.x), v: x.y}));

const fred = id => async () => lireFred(await get(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=2009-01-01`), id);
const cm = id => `https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=${id}&metrics=PriceUSD,CapMVRVCur&frequency=1d&start_time=2010-07-01&page_size=10000`;
const SOURCES = {
  coeur: fred('CPILFENS'), totale: fred('CPIAUCNS'), postes: fred('PAYEMS'), chomage: fred('UNRATE'), fed: fred('DFEDTARU'), dix: fred('DGS10'), bilan: fred('WALCL'), nasdaq: fred('NASDAQCOM'),
  btc: async () => lireCoinMetrics(await get(cm('btc'))),
  xrp: async () => lireCoinMetrics(await get(cm('xrp')), 'XRP'),
  stables: async () => lireStables(await get('https://stablecoins.llama.fi/stablecoincharts/all'), new Date().toISOString().slice(0, 10)),
  etf: async () => lireEtf(await get('https://bitcoinnewsoffice.com/data/etf-flows.csv')),
  farside: async () => lireFarside(await get('https://farside.co.uk/btc/', 1)),
  vols: async () => lireVols(await get('https://api.llama.fi/hacks')),
  adresses: async () => lireAdresses(await get('https://api.blockchain.info/charts/n-unique-addresses?timespan=60days&format=json')),
};
export async function toutes() {
  const S = {}, erreurs = {};
  await Promise.all(Object.entries(SOURCES).map(async ([k, f]) => { try { const r = await f(); if (k === 'btc') { S.btc = r.prix; S.mvrv = r.mvrv; } else S[k] = r; } catch (e) { erreurs[k] = e.message; } }));
  return {S, erreurs};
}
