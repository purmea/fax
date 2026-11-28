import { useEffect, useState } from 'react'

// La météo en direct (Open-Meteo : gratuit, sans clé), rafraîchie toutes les
// 10 minutes. Rien ne s'affiche tant qu'elle n'a pas répondu.

export type Sky = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm'
export type Weather = { temp: number; feels: number; code: number; sky: Sky; label: string; day: boolean; sunrise: string; sunset: string }

// Codes météo WMO → type de ciel et libellé
const CODES: [number[], Sky, string][] = [
  [[0], 'clear', 'Clear'], [[1], 'partly', 'Mostly clear'], [[2], 'partly', 'Partly cloudy'], [[3], 'cloudy', 'Overcast'],
  [[45, 48], 'fog', 'Fog'], [[51, 53, 55, 56, 57], 'drizzle', 'Drizzle'],
  [[61, 66, 80], 'rain', 'Light rain'], [[63, 81], 'rain', 'Rain'], [[65, 67, 82], 'rain', 'Heavy rain'],
  [[71, 77, 85], 'snow', 'Light snow'], [[73, 75, 86], 'snow', 'Snow'], [[95, 96, 99], 'storm', 'Thunderstorm'],
]
const read = (code: number) => { const c = CODES.find(([n]) => n.includes(code)); return c ? { sky: c[1], label: c[2] } : { sky: 'cloudy' as Sky, label: 'Cloudy' } }

export function useWeather(lat: number, lon: number, tz: string) {
  const [w, setW] = useState<Weather | null>(null)
  useEffect(() => {
    let alive = true
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,weather_code,is_day&daily=sunrise,sunset&forecast_days=1&timezone=${encodeURIComponent(tz)}`
    const load = async () => {
      try {
        const r = await fetch(url)
        if (!r.ok) return
        const d = await r.json()
        const c = d.current
        if (alive) setW({ temp: c.temperature_2m, feels: c.apparent_temperature, code: c.weather_code, ...read(c.weather_code), day: c.is_day === 1, sunrise: d.daily.sunrise[0].slice(11, 16), sunset: d.daily.sunset[0].slice(11, 16) })
      } catch { /* hors ligne : on garde la dernière valeur */ }
    }
    load()
    const t = setInterval(load, 10 * 60 * 1000)
    return () => { alive = false; clearInterval(t) }
  }, [lat, lon, tz])
  return w
}
