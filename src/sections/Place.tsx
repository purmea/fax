import { lazy, Suspense, useMemo } from 'react'
import WhenVisible from '@/components/WhenVisible'
import { useSite } from '@/site'
import { useNow } from '@/hooks/useNow'
import { useWeather } from '@/hooks/useWeather'
import WeatherIcon from '@/components/WeatherIcon'
import { skyGradient } from '@/sky'
import { AnimatePresence, motion } from 'motion/react'

// Le globe (WebGL) : chargé à part et animé seulement quand la section est à l'écran.
const Globe = lazy(() => import('@/components/ui/globe').then((m) => ({ default: m.Globe })))

// Où je suis, et quelle heure il est chez moi (globe Magic UI / cobe).
export default function Place({ dark }: { dark: boolean }) {
  const now = useNow(1000)
  const { place } = useSite()
  const w = useWeather(place.lat, place.lon, place.tz)
  // L'heure prend la couleur du ciel de Paris à cet instant (nuit, aube, jour, crépuscule).
  const sky = skyGradient(now, place.lat, place.lon, dark)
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
    dark: dark ? 1 : 0, diffuse: dark ? 1.6 : 0.7, mapSamples: 18000, mapBrightness: dark ? 7 : 2.4,
    baseColor: (dark ? [0.3, 0.32, 0.32] : [1, 1, 1]) as [number, number, number],
    markerColor: [0.62, 0.85, 0.78] as [number, number, number],
    glowColor: (dark ? [0.14, 0.2, 0.19] : [0.95, 0.93, 0.9]) as [number, number, number],
    markers: [{ location: [place.lat, place.lon] as [number, number], size: 0.09 }],
  }), [dark, place.lat, place.lon])

  return (
    <div className="place">
      <div className="place__text">
        <p className="place__time" data-phase={sky.phase}><span className="place__digits" style={{ backgroundImage: sky.image }}>{time}</span><small>{sec}</small></p>
        <p className="place__date">{date}{place.city && `, ${place.city}`}</p>
        <AnimatePresence>
          {w && (
            <motion.p className="place__wx" initial={{ opacity: 0, y: 8, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ type: 'spring', stiffness: 220, damping: 26 }}>
              <WeatherIcon sky={w.sky} day={w.day} />
              <strong>{Math.round(w.temp)}°C</strong>
              <span>{w.label}</span>
              <span className="place__wxdim">{w.day ? `sunset at ${w.sunset}` : `sunrise at ${w.sunrise}`}</span>
            </motion.p>
          )}
        </AnimatePresence>
        <p className="place__mood">{mood} {diff}</p>
      </div>
      <div className="place__globe"><WhenVisible><Suspense fallback={null}><Globe key={String(dark)} config={globe} className="place__canvas" /></Suspense></WhenVisible></div>
    </div>
  )
}
