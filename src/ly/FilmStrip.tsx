import { useEffect, useRef } from 'react'

// La pellicule : des images de son clip sur une bande de film (perforations,
// numéros d'images), qui glisse de côté au rythme du scroll.
const at = (f: string) => `${import.meta.env.BASE_URL}${f}`
const FRAMES = [1, 2, 3, 4, 5, 6].map((n) => at(`ly/frames/${n}.jpg`))

export default function FilmStrip() {
  const sec = useRef<HTMLElement>(null)
  const strip = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const s = sec.current!, el = strip.current!
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const r = s.getBoundingClientRect()
        const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)))
        const travel = el.scrollWidth - innerWidth * 0.6
        el.style.transform = `translate3d(${(0.15 - p) * travel}px, 0, 0) rotate(-2.5deg)`
      })
    }
    on()
    addEventListener('scroll', on, { passive: true }); addEventListener('resize', on)
    return () => { cancelAnimationFrame(raf); removeEventListener('scroll', on); removeEventListener('resize', on) }
  }, [])

  return (
    <section ref={sec} className="ly-strip" aria-label="Frames from the clip">
      <div ref={strip} className="ly-strip__band">
        {FRAMES.map((src, i) => (
          <figure key={src} className="ly-strip__frame">
            <img src={src} alt="" loading="lazy" />
            <figcaption>{String(i + 1).padStart(2, '0')}<span>▸</span></figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}
