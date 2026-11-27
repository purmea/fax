import { useEffect, useState } from 'react'

// Les cours en direct via l'API publique de CoinGecko (sans clé), en une seule
// requête pour tous les coins, rafraîchie chaque minute. La courbe 24 h vient
// des 24 derniers points horaires de la sparkline 7 jours.
export type Market = { id: string; symbol: string; name: string; image?: string; price: number; change: number; series: number[] }
export type MarketsState = { kind: 'loading' } | { kind: 'error' } | { kind: 'live'; data: Market[]; snapshot?: boolean; updated: number }

const API = 'https://api.coingecko.com/api/v3'
// La sparkline de CoinGecko est toujours en dollars : on la convertit avec le
// vrai taux dollar → devise, puis on ajoute le prix actuel comme dernier point.
const toCurrency = (raw: number[], price: number, k: number) => [...raw.slice(-24).map((v) => v * k), price]
async function usdRate(currency: string) {
  if (currency === 'usd') return 1
  const r = (await fetch(`${API}/exchange_rates`).then((x) => x.json())).rates
  return r[currency].value / r.usd.value
}

/**
 * @param snapshot cours enregistrés (npm run snapshot) : affichés tout de suite,
 *                 puis remplacés par le direct dès qu'il répond.
 */
export function useMarkets(ids: string[], currency: string, snapshot?: { data: Market[]; updated: number }): MarketsState {
  const [state, setState] = useState<MarketsState>(snapshot?.data.length ? { kind: 'live', data: snapshot.data, snapshot: true, updated: snapshot.updated } : { kind: 'loading' })
  const key = ids.join(',')

  useEffect(() => {
    let stop = false
    const load = async () => {
      try {
        const [rows, k] = await Promise.all([
          fetch(`${API}/coins/markets?vs_currency=${currency}&ids=${key}&sparkline=true&price_change_percentage=24h`).then((r) => r.json()),
          usdRate(currency),
        ])
        if (!Array.isArray(rows) || !rows.length) throw new Error('vide')
        const byId = new Map(rows.map((x: any) => [x.id, x]))
        const data: Market[] = key.split(',').map((id) => byId.get(id)).filter(Boolean).map((x: any) => ({
          id: x.id, symbol: String(x.symbol).toUpperCase(), name: x.name, image: x.image,
          price: x.current_price, change: x.price_change_percentage_24h ?? 0,
          series: toCurrency(x.sparkline_in_7d?.price ?? [], x.current_price, k),
        }))
        if (!stop) setState({ kind: 'live', data, updated: Date.now() })
      } catch {
        if (!stop) setState((s) => (s.kind === 'live' ? s : { kind: 'error' }))
      }
    }
    load()
    const t = setInterval(load, 60000)
    return () => { stop = true; clearInterval(t) }
  }, [key, currency])

  return state
}

/**
 * Courbe précise des dernières 24 h pour un coin : un point toutes les 5 minutes,
 * directement dans la devise (pas de conversion), rafraîchie chaque minute.
 * @param saved courbe enregistrée (npm run snapshot), affichée en attendant le direct.
 */
export function useChart(id: string, currency: string, saved?: [number, number][]) {
  const [points, setPoints] = useState<[number, number][] | null>(saved ?? null)
  useEffect(() => {
    let stop = false
    setPoints(saved ?? null)
    const load = async () => {
      try {
        const j = await fetch(`${API}/coins/${id}/market_chart?vs_currency=${currency}&days=1`).then((r) => r.json())
        if (!stop && Array.isArray(j?.prices) && j.prices.length > 10) setPoints(j.prices)
      } catch { /* on garde la dernière courbe */ }
    }
    load()
    const t = setInterval(load, 60000)
    return () => { stop = true; clearInterval(t) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, currency])
  return points
}
