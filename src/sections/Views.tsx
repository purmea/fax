import { useEffect, useRef } from 'react'
import { animate } from 'animejs'
import { useViews } from '@/hooks/useViews'

// Le nombre de vues du site, en grand. Le chiffre défile de 0 jusqu'au total
// quand la section arrive à l'écran.
export default function Views() {
  const views = useViews()
  const num = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = num.current
    if (views === null || !el) return
    const fmt = (v: number) => Math.round(v).toLocaleString('en-US')
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = fmt(views); return }
    el.textContent = '0'
    let a: ReturnType<typeof animate> | undefined
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const o = { v: 0 }
      a = animate(o, { v: views, duration: 2200, ease: 'outExpo', onUpdate: () => { el.textContent = fmt(o.v) } })
    }, { threshold: 0.4 })
    io.observe(el)
    return () => { io.disconnect(); a?.pause() }
  }, [views])

  if (views === null) return null
  return (
    <section className="chapter views" aria-label={`${views.toLocaleString('en-US')} views`}>
      <p className="views__count"><span ref={num} className="views__n">{views.toLocaleString('en-US')}</span><span className="views__label">{views === 1 ? 'view.' : 'views.'}</span></p>
      <p className="views__note">Thanks for stopping by.</p>
    </section>
  )
}
