// Enregistre un instantané des cours (CoinGecko) dans src/data/markets.json.
// Le site l'affiche tout de suite, puis le remplace par le direct.
//   npm run snapshot
import { readFile, writeFile } from 'node:fs/promises'

const cfg = await readFile(new URL('../src/config.ts', import.meta.url), 'utf8')
const ids = JSON.parse(cfg.match(/coins:\s*(\[[^\]]*\])/)[1].replace(/'/g, '"'))
const currency = cfg.match(/currency:\s*'(\w+)'/)[1]
const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=${currency}&ids=${ids.join(',')}&sparkline=true&price_change_percentage=24h`
const rows = await (await fetch(url)).json()
// La sparkline est en dollars : vrai taux dollar → devise.
const rates = (await (await fetch('https://api.coingecko.com/api/v3/exchange_rates')).json()).rates
const k = currency === 'usd' ? 1 : rates[currency].value / rates.usd.value
if (!Array.isArray(rows) || !rows.length) throw new Error('CoinGecko n’a rien renvoyé')
const byId = new Map(rows.map((x) => [x.id, x]))
// 24 points horaires convertis, puis le prix actuel en dernier point.
const data = ids.map((id) => byId.get(id)).filter(Boolean).map((x) => ({
  id: x.id, symbol: x.symbol.toUpperCase(), name: x.name,
  price: x.current_price, change: x.price_change_percentage_24h ?? 0,
  series: [...x.sparkline_in_7d.price.slice(-24).map((v) => Number((v * k).toPrecision(7))), x.current_price],
}))
const updated = Math.max(...rows.map((x) => Date.parse(x.last_updated)))
await writeFile(new URL('../src/data/markets.json', import.meta.url), JSON.stringify({ updated, currency, data }, null, 1) + '\n')
console.log(`${data.length} cours enregistrés (${new Date(updated).toISOString()})`)
