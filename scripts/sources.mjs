// Relève les séries publiques, sans clé. Une source en panne ne bloque pas les autres.


async function get(u) {
  for (let i = 0; ; i++) try {
    const r = await fetch(u, {headers: {'User-Agent': 'panel-biais'}, signal: AbortSignal.timeout(60000)});
    if (!r.ok) throw Error(r.status + ' ' + new URL(u).host);
    return await r.text();
  } catch (e) { if (i === 2) throw e; await new Promise(k => setTimeout(k, 3000 * (i + 1))); }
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
export function lireCoinMetrics(t) {
  const l = trie(JSON.parse(t).data.map(x => ({d: x.time.slice(0, 10), p: Number(x.PriceUSD), m: Number(x.CapMVRVCur)})));
  return {btc: verifie(l.filter(x => x.p > 0).map(x => ({d: x.d, v: x.p})), 'prix du bitcoin', 3000), mvrv: verifie(l.filter(x => x.m > 0).map(x => ({d: x.d, v: x.m})), 'MVRV', 3000)};
}
export const lireStables = t => verifie(JSON.parse(t).map(x => ({d: jourDe(x.date), v: Number(x.totalCirculatingUSD?.peggedUSD)})).filter(x => x.d >= '2017-11-29'), 'stablecoins', 1000);
export function lireEtf(t) {
  const [h, ...l] = t.trim().split(/\r?\n/).map(x => x.split(',')), d = h.indexOf('date'), v = h.indexOf('total');
  if (d < 0 || v < 0) throw Error('ETF : colonnes inattendues');
  const s = verifie(trie(l.filter(c => c[v] !== '' && c[v] !== undefined).map(c => ({d: c[d], v: Number(c[v])}))), 'ETF', 400);
  if (s.some(x => Math.abs(x.v) > 5000)) throw Error('ETF : flux quotidien invraisemblable');
  return s;
}
const lireVols = t => JSON.parse(t).map(x => ({d: jourDe(x.date), v: Number(x.amount) || 0, nom: String(x.name)}));
const lireAdresses = t => JSON.parse(t).values.map(x => ({d: jourDe(x.x), v: x.y}));

const fred = id => async () => lireFred(await get(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=2016-01-01`), id);
const SOURCES = {
  coeur: fred('CPILFENS'), totale: fred('CPIAUCNS'), postes: fred('PAYEMS'), chomage: fred('UNRATE'), fed: fred('DFEDTARU'), dix: fred('DGS10'), bilan: fred('WALCL'), nasdaq: fred('NASDAQCOM'),
  cm: async () => lireCoinMetrics(await get('https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=PriceUSD,CapMVRVCur&frequency=1d&start_time=2010-07-01&page_size=10000')),
  stables: async () => lireStables(await get('https://stablecoins.llama.fi/stablecoincharts/all')),
  etf: async () => lireEtf(await get('https://bitcoinnewsoffice.com/data/etf-flows.csv')),
  vols: async () => lireVols(await get('https://api.llama.fi/hacks')),
  adresses: async () => lireAdresses(await get('https://api.blockchain.info/charts/n-unique-addresses?timespan=60days&format=json')),
};
export async function toutes() {
  const S = {}, erreurs = {};
  await Promise.all(Object.entries(SOURCES).map(async ([k, f]) => { try { const r = await f(); if (k === 'cm') Object.assign(S, r); else S[k] = r; } catch (e) { erreurs[k] = e.message; } }));
  return {S, erreurs};
}
