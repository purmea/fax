import { useEffect, useRef, useState } from 'react'
import { useViews } from '@/hooks/useViews'

// Le nombre de vues en compteur mécanique : chaque chiffre est une bande 0–9 qui
// tourne jusqu'à sa valeur quand la section arrive à l'écran, de gauche à droite.
// Si ta visite vient d'être comptée, une ligne te donne ton numéro.
const DIGITS = '0123456789'

function Odometer({ value, go }: { value: number; go: boolean }) {
  const chars = [...value.toLocaleString('en-US')]
  const count = chars.filter((c) => /\d/.test(c)).length
  let d = 0
  return (
    <span className="odo" aria-hidden="true">
      {chars.map((c, i) => {
        if (!/\d/.test(c)) return <span key={i} className="odo__sep">{c}</span>
        const k = d++
        return (
          <span key={i} className="odo__col">
            <span className="odo__strip" style={{
              transform: `translateY(${go ? -Number(c) * 10 : 0}%)`,
              transitionDelay: `${k * 0.12}s`,
              transitionDuration: `${1.4 + (count - k) * 0.12}s`,
            }}>
              {[...DIGITS].map((n) => <span key={n}>{n}</span>)}
            </span>
          </span>
        )
      })}
    </span>
  )
}

export default function Views() {
  const views = useViews()
  const box = useRef<HTMLElement>(null)
  const [go, setGo] = useState(false)

  useEffect(() => {
    if (!views || !box.current) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setGo(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setGo(true); io.disconnect() } }, { threshold: 0.35 })
    io.observe(box.current)
    return () => io.disconnect()
  }, [views])

  if (!views) return null
  const n = views.total.toLocaleString('en-US')
  return (
    <section ref={box} className={`chapter views${go ? ' is-on' : ''}`} aria-label={`${n} views`}>
      <p className="views__label">Views</p>
      <p className="views__count"><Odometer value={views.total} go={go} /></p>
      <p className="views__note">{views.mine ? <>You’re visitor <strong>#{n}</strong>. Thanks for stopping by.</> : 'Thanks for stopping by.'}</p>
    </section>
  )
}
