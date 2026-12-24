// Relève les données publiques (sans clé), applique les règles, écrit data/live.json.
// Une source en panne garde sa dernière valeur connue, avec sa date.
import {readFileSync, writeFileSync} from 'node:fs';
import * as R from './regles.mjs';
const ici = p => new URL('../data/' + p, import.meta.url), lire = p => JSON.parse(readFileSync(ici(p), 'utf8'));
const auj = new Date().toISOString().slice(0, 10);
async function get(u) {
  for (let i = 0; ; i++) try {
    const r = await fetch(u, {headers: {'User-Agent': 'panel-biais'}, signal: AbortSignal.timeout(40000)});
    if (!r.ok) throw Error(r.status + ' ' + new URL(u).host);
    return await r.text();
  } catch (e) { if (i === 2) throw e; await new Promise(k => setTimeout(k, 3000 * (i + 1))); }
}
const fredUrl = id => 'https://fred.stlouisfed.org/series/' + id;
async function fred(id) {
  const t = await get(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}&cosd=${R.plus(auj, -900)}`);
  const s = t.trim().split(/\r?\n/).slice(1).map(l => l.split(',')).filter(c => c[1] && c[1] !== '.').map(c => ({d: c[0], v: Number(c[1])}));
  if (s.length < 3 || s.some(x => !/^\d{4}-\d\d-\d\d$/.test(x.d) || !Number.isFinite(x.v))) throw Error('réponse FRED illisible : ' + id);
  return s;
}
const jourDe = t => new Date(Number(t) * 1000).toISOString().slice(0, 10);
const stables = async () => JSON.parse(await get('https://stablecoins.llama.fi/stablecoincharts/all')).slice(-60).map(x => ({d: jourDe(x.date), v: Number(x.totalCirculatingUSD.peggedUSD)}));
const adresses = async () => JSON.parse(await get('https://api.blockchain.info/charts/n-unique-addresses?timespan=60days&format=json')).values.map(x => ({d: jourDe(x.x), v: x.y}));
const vols = async () => JSON.parse(await get('https://api.llama.fi/hacks')).map(x => ({d: jourDe(x.date), v: Number(x.amount) || 0, nom: String(x.name)}));

const SOURCES = {
  inflation: [async () => R.inflation(await fred('CPILFENS'), await fred('CPIAUCNS')), 'BLS, via la Fed de Saint-Louis', fredUrl('CPILFENS'), 'BLS (officiel)', 'https://www.bls.gov/news.release/cpi.htm'],
  emploi: [async () => R.emploi(await fred('PAYEMS'), await fred('UNRATE')), 'BLS, via la Fed de Saint-Louis', fredUrl('PAYEMS'), 'BLS (officiel)', 'https://www.bls.gov/news.release/empsit.nr0.htm'],
  fed: [async () => R.fed(await fred('DFEDTARU')), 'Fed, via la Fed de Saint-Louis', fredUrl('DFEDTARU'), '', ''],
  taux: [async () => R.taux(await fred('DGS10'), await fred('WALCL')), 'Taux à 10 ans (FRED)', fredUrl('DGS10'), 'Bilan de la Fed (FRED)', fredUrl('WALCL')],
  tech: [async () => R.tech(await fred('NASDAQCOM')), 'Nasdaq (FRED)', fredUrl('NASDAQCOM'), '', ''],
  adoption: [async () => R.adoption(await stables(), await adresses().catch(() => null)), 'DefiLlama', 'https://defillama.com/stablecoins', 'Blockchain.com', 'https://www.blockchain.com/explorer/charts/n-unique-addresses'],
  hacks: [async () => R.hacks(await vols(), auj), 'DefiLlama', 'https://defillama.com/hacks', '', ''],
};
// Dates propres au relevé manuel, à ne pas laisser traîner sur une valeur automatique.
const BASCULE = {inflation: 'Un recul sur plusieurs mois.', emploi: 'Le prochain rapport mensuel.', fed: 'Une baisse de taux, ou 6 mois sans hausse.', hacks: 'Plusieurs mois calmes.'};
const base = lire('base.json'), prec = lire('live.json');
let ok = 0;
const themes = await Promise.all(base.map(async b => {
  const s = SOURCES[b.id];
  if (!s) return b;
  try {
    const r = await s[0](); ok++;
    return {...b, bascule: BASCULE[b.id] ?? b.bascule, ...r, source1: s[1], url1: s[2], source2: s[3], url2: s[4], mode: 'auto', verifie: new Date().toISOString(), expire: R.plus(auj, 10)};
  } catch (e) { console.log(`::warning::${b.id} : ${e.message}`); return prec.themes.find(t => t.id === b.id) ?? b; }
}));
writeFileSync(ici('live.json'), JSON.stringify({genere: new Date().toISOString(), themes, etf: lire('etf.json')}, null, 1) + '\n');
console.log(`${ok} thèmes automatiques à jour sur ${Object.keys(SOURCES).length}`);
if (!ok) process.exit(1);
