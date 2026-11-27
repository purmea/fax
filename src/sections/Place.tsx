import { useMemo } from 'react'
import { Globe } from '@/components/ui/globe'
import { config } from '@/config'
import { useNow } from '@/hooks/useNow'

// Où je suis, et quelle heure il est chez moi (globe Magic UI / cobe).
export default function Place({ dark }: { dark: boolean }) {
  const now = useNow(1000)
  const { place } = config
  const d = new Date(now)
  const time = d.toLocaleTimeString('en-GB', { timeZone: place.tz, hour: '2-digit', minute: '2-digit' })
  const sec = new Intl.DateTimeFormat('en-GB', { timeZone: place.tz, second: '2-digit' }).format(d).padStart(2, '0')
  const date = d.toLocaleDateString('en-US', { timeZone: place.tz, weekday: 'long', month: 'long', day: 'numeric' })
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: place.tz, hour: '2-digit', hourCycle: 'h23' }).format(d))
  const mood = hour < 7 ? 'It’s night here, I’m probably asleep.' : hour < 12 ? 'It’s morning here.' : hour < 19 ? 'It’s afternoon here.' : 'It’s evening here.'
  const diff = useMemo(() => {
    const at = (tz?: string) => new Date(new Date().toLocaleString('en-US', tz ? { timeZone: tz } : {})).getTime()
    const h = Math.round((at(place.tz) - at()) / 3600000)
    return h === 0 ? 'Same time as you.' : `${Math.abs(h)} h ${h > 0 ? 'ahead of' : 'behind'} you.`
  }, [place.tz])

  const globe = useMemo(() => ({
    width: 800, height: 800, onRender: () => {}, devicePixelRatio: 2,
    phi: -(place.lon * Math.PI) / 180 + Math.PI / 2 - 0.4, theta: 0.35,
    dark: dark ? 1 : 0, diffuse: dark ? 1.1 : 0.5, mapSamples: 18000, mapBrightness: dark ? 3.2 : 1.4,
    baseColor: (dark ? [0.12, 0.13, 0.13] : [0.93, 0.91, 0.88]) as [number, number, number],
    markerColor: [0.62, 0.85, 0.78] as [number, number, number],
    glowColor: (dark ? [0.08, 0.12, 0.11] : [0.95, 0.93, 0.9]) as [number, number, number],
    markers: [{ location: [place.lat, place.lon] as [number, number], size: 0.09 }],
  }), [dark, place.lat, place.lon])

  return (
    <div className="place">
      <div className="place__text">
        <p className="place__time"><span>{time}</span><small>{sec}</small></p>
        <p className="place__date">{date}, {place.city}</p>
        <p className="place__mood">{mood} {diff}</p>
      </div>
      <div className="place__globe"><Globe key={String(dark)} config={globe} className="place__canvas" /></div>
    </div>
  )
}
