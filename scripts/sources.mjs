// Relève les séries publiques, sans clé. Une source en panne ne bloque pas les autres.
import {lireDeclaration, comptesRipple, bloquesPar, poidsRipple} from './offre.mjs';

async function get(u, essais = 3, plus = {}) {
  for (let i = 0; ; i++) try {
    const r = await fetch(u, {...plus, headers: {'User-Agent': 'panel-biais', ...plus.headers}, signal: AbortSignal.timeout(60000)});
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
// Clôtures quotidiennes de SOL (heure UTC) sur Binance, en USDT. Le jour en cours, pas fini, est laissé de côté.
export const lireBinance = (l, auj, min = 2000) => ({prix: verifie(trie(l.map(x => ({d: new Date(x[0]).toISOString().slice(0, 10), v: Number(x[4])}))).filter(x => x.d < auj), 'prix, SOL', min)});
// Clôtures quotidiennes en dollars (heure UTC) de deux plateformes d'échange : Kraken donne 720 jours, Coinbase 300.
export function lireKraken(t, auj, min = 260) {
  const {error, result} = JSON.parse(t); if (error?.length || !result) throw Error('Kraken : ' + (error?.[0] ?? 'réponse vide'));
  return verifie(trie(Object.entries(result).find(([k]) => k !== 'last')[1].map(x => ({d: jourDe(x[0]), v: Number(x[4])}))).filter(x => x.d < auj), 'prix, Kraken', min);
}
export function lireCoinbase(t, auj, min = 260) {
  const l = JSON.parse(t); if (!Array.isArray(l)) throw Error('Coinbase : ' + (l.message ?? 'réponse vide'));
  return verifie(trie(l.map(x => ({d: jourDe(x[0]), v: Number(x[4])}))).filter(x => x.d < auj), 'prix, Coinbase', min);
}
// Nouveaux SOL créés en un an, en % de l'offre, lus sur le réseau Solana.
export function lireInflationSol(t, auj) {
  const v = JSON.parse(t).result?.total * 100; if (!(v > 0 && v < 10)) throw Error('inflation de Solana illisible'); return {d: auj, parAn: Math.round(v * 100) / 100};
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
const jourMeme = () => new Date().toISOString().slice(0, 10);
async function binance(paire, debut = Date.parse('2020-08-01')) {
  const r = []; for (let de = debut; ;) { const l = JSON.parse(await get(`https://data-api.binance.vision/api/v3/klines?symbol=${paire}&interval=1d&limit=1000&startTime=${de}`)); r.push(...l); if (l.length < 1000) return r; de = l.at(-1)[0] + 864e5; }
}
// Tous les comptes sont lus au même instant du registre (`ledger`), pour ne pas compter deux fois un transfert entre eux.
const registre = async (method, p) => { const r = JSON.parse(await get('https://xrplcluster.com', 4, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({method, params: [p]})})).result; if (r?.error && r.error !== 'actNotFound') throw Error('registre XRP : ' + r.error); return r; };
async function ripple() {
  const noms = comptesRipple(JSON.parse(await get('https://api.xrpscan.com/api/v1/names/well-known'))), {ledger} = await registre('ledger', {ledger_index: 'validated'}), ledger_index = Number(ledger.ledger_index), r = [];
  const lire = async compte => {
    const a = (await registre('account_info', {account: compte, ledger_index})).account_data; if (!a) return; // compte fermé
    const objets = []; let marker; if (a.OwnerCount) do { const o = await registre('account_objects', {account: compte, type: 'escrow', ledger_index, limit: 400, ...(marker ? {marker} : {})}); objets.push(...o.account_objects); marker = o.marker; } while (marker);
    r.push({solde: Number(a.Balance) / 1e6, bloques: bloquesPar(compte, objets)});
  };
  const file = [...noms]; await Promise.all(Array.from({length: 5}, async () => { while (file.length) await lire(file.pop()); }));
  return poidsRipple(r, Number(ledger.total_coins) / 1e6, jourMeme());
}
const kraken = paire => async () => lireKraken(await get(`https://api.kraken.com/0/public/OHLC?pair=${paire}&interval=1440`), jourMeme());
const coinbase = paire => async () => lireCoinbase(await get(`https://api.exchange.coinbase.com/products/${paire}/candles?granularity=86400`), jourMeme());
// Les pages lisent aussi ces deux adresses pour le prix en direct : elles doivent accepter d'être lues par un navigateur.
async function lisible(u) {
  const r = await fetch(u, {headers: {Origin: 'https://lazyylz.github.io'}, signal: AbortSignal.timeout(20000)}), a = r.headers?.get('access-control-allow-origin');
  if (!r.ok || !['*', 'https://lazyylz.github.io'].includes(a)) throw Error(`prix en direct illisible depuis la page (${r.status}, ${a})`); return true;
}
// Déblocages de jetons sur 30 jours : le fichier public que lit la page « unlocks » de DefiLlama (prix compris). Paliers à venir, plus le rythme quotidien sur 30 jours.
export function lireDeblocages(t, secondes) {
  const L = JSON.parse(t).data, fin = secondes + 30 * 86400; let total = 0, n = 0, frais = 0; const gros = [];
  for (const p of L) {
    const prix = Number(p.tokenPrice?.[0]?.price), offre = Number(p.circSupply); if (!(prix > 0)) continue; n++; frais = Math.max(frais, Number(p.tokenPrice[0].timestamp) || 0);
    const paliers = (p.unlockEvents ?? []).filter(e => e.timestamp > secondes && e.timestamp <= fin), jetons = paliers.flatMap(e => e.cliffAllocations ?? []).reduce((s, a) => s + Number(a.amount), 0);
    total += (jetons + 30 * (Number(p.unlocksPerDay) || 0)) * prix;
    if (offre > 0 && jetons / offre > .05 && jetons * prix >= 1e7) gros.push({nom: p.name, part: jetons / offre * 100, usd: jetons * prix, d: jourDe(paliers.find(e => e.cliffAllocations?.length).timestamp)});
  }
  if (n < 200 || frais < secondes - 3 * 86400 || !Number.isFinite(total) || !(total > 0)) throw Error(`déblocages : fichier incomplet ou ancien (${n} jetons)`);
  return {d: jourDe(secondes), total, gros: gros.sort((a, b) => b.usd - a.usd).slice(0, 3)};
}
// Textes officiels américains dont le titre parle de crypto (Federal Register, API publique sans clé). Les lois votées par le Congrès n'y sont pas.
export function lireTextes(t) {
  const j = JSON.parse(t); if (!Number.isFinite(j.count)) throw Error('Federal Register : réponse illisible');
  return (j.results ?? []).filter(x => /crypto|digital asset|stablecoin|GENIUS Act|tokeni[sz]/i.test(x.title) && /^https:\/\/www\.federalregister\.gov\//.test(x.html_url))
    .map(x => ({d: x.publication_date, definitif: x.type === 'Rule', titre: x.title, url: x.html_url})).sort((a, b) => a.d < b.d ? 1 : -1);
}
const textesOfficiels = async () => {
  const q = new URLSearchParams([['per_page', '200'], ['order', 'newest'], ['conditions[term]', '"digital asset" | stablecoin | "crypto asset"'], ['conditions[type][]', 'RULE'], ['conditions[type][]', 'PRORULE'], ['conditions[publication_date][gte]', new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10)], ...['title', 'type', 'publication_date', 'html_url'].map(f => ['fields[]', f])]);
  return lireTextes(await get('https://www.federalregister.gov/api/v1/documents.json?' + q));
};
const SOURCES = {
  coeur: fred('CPILFENS'), totale: fred('CPIAUCNS'), postes: fred('PAYEMS'), chomage: fred('UNRATE'), fed: fred('DFEDTARU'), dix: fred('DGS10'), bilan: fred('WALCL'), nasdaq: fred('NASDAQCOM'),
  btc: async () => lireCoinMetrics(await get(cm('btc'))),
  xrp: async () => lireCoinMetrics(await get(cm('xrp')), 'XRP'),
  btcKraken: kraken('XBTUSD'), xrpKraken: kraken('XRPUSD'), solKraken: kraken('SOLUSD'), btcCoinbase: coinbase('BTC-USD'), xrpCoinbase: coinbase('XRP-USD'), solCoinbase: coinbase('SOL-USD'),
  directKraken: () => lisible('https://api.kraken.com/0/public/Ticker?pair=XBTUSD'), directCoinbase: () => lisible('https://api.coinbase.com/v2/exchange-rates?currency=BTC'),
  ripple,
  declaration: async () => lireDeclaration(await get('https://ripple.com/xrp/')),
  sol: async () => lireBinance(await binance('SOLUSDT'), jourMeme()),
  inflationSol: async () => lireInflationSol(await get('https://api.mainnet-beta.solana.com', 3, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: '{"jsonrpc":"2.0","id":1,"method":"getInflationRate"}'}), jourMeme()),
  stables: async () => lireStables(await get('https://stablecoins.llama.fi/stablecoincharts/all'), jourMeme()),
  etf: async () => lireEtf(await get('https://bitcoinnewsoffice.com/data/etf-flows.csv')),
  farside: async () => lireFarside(await get('https://farside.co.uk/btc/', 1)),
  vols: async () => lireVols(await get('https://api.llama.fi/hacks')),
  deblocages: async () => lireDeblocages(await get('https://defillama-datasets.llama.fi/emissionsIndex'), Math.floor(Date.now() / 1000)),
  textes: textesOfficiels,
  adresses: async () => lireAdresses(await get('https://api.blockchain.info/charts/n-unique-addresses?timespan=60days&format=json')),
};
export async function toutes() {
  const S = {}, erreurs = {};
  await Promise.all(Object.entries(SOURCES).map(async ([k, f]) => { try { const r = await f(); if (k === 'btc') { S.btc = r.prix; S.mvrv = r.mvrv; } else S[k] = r; } catch (e) { erreurs[k] = e.message; } }));
  return {S, erreurs};
}
