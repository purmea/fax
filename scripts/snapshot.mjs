// Saves a snapshot of prices (CoinGecko) to src/data/markets.json.
// The site shows it instantly, then swaps in live prices.
//   npm run snapshot
import { readFile, writeFile } from 'node:fs/promises'

const cfg = await readFile(new URL('../src/config.ts', import.meta.url), 'utf8')
const ids = JSON.parse(cfg.match(/coins:\s*(\[[^\]]*\])/)[1].replace(/'/g, '"'))
const currency = cfg.match(/currency:\s*'(\w+)'/)[1]
const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=${currency}&ids=${ids.join(',')}&sparkline=true&price_change_percentage=24h`
const rows = await (await fetch(url)).json()
// The sparkline is in USD: convert with the real USD → currency rate.
const rates = (await (await fetch('https://api.coingecko.com/api/v3/exchange_rates')).json()).rates
const k = currency === 'usd' ? 1 : rates[currency].value / rates.usd.value
if (!Array.isArray(rows) || !rows.length) throw new Error('CoinGecko returned nothing')
const byId = new Map(rows.map((x) => [x.id, x]))
// 24 converted hourly points, then the current price as the last point.
const data = ids.map((id) => byId.get(id)).filter(Boolean).map((x) => ({
  id: x.id, symbol: x.symbol.toUpperCase(), name: x.name,
  price: x.current_price, change: x.price_change_percentage_24h ?? 0,
  series: [...x.sparkline_in_7d.price.slice(-24).map((v) => Number((v * k).toPrecision(7))), x.current_price],
}))
const updated = Math.max(...rows.map((x) => Date.parse(x.last_updated)))
// Courbes précises (5 min) de chaque coin, une requête à la fois pour rester sous la limite de l'API.
const charts = {}
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
for (const id of ids) {
  for (let tryNo = 0; tryNo < 4 && !charts[id]; tryNo++) {
    const j = await (await fetch(`https://api.coingecko.com/api/v3/coins/${id}/market_chart?vs_currency=${currency}&days=1`)).json().catch(() => ({}))
    if (Array.isArray(j.prices)) charts[id] = j.prices.map(([t, v]) => [t, Number(v.toPrecision(7))])
    else await wait(20000) // limite de requêtes atteinte : on patiente
  }
  await wait(4000)
}
console.log(`${Object.keys(charts).length}/${ids.length} detailed charts saved`)
await writeFile(new URL('../src/data/markets.json', import.meta.url), JSON.stringify({ updated, currency, data, charts }) + '\n')
console.log(`${data.length} prices saved (${new Date(updated).toISOString()})`)
