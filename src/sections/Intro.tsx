import { useEffect, useRef } from 'react'
import { animate, stagger } from 'animejs'
import { DiaTextReveal } from '@/components/ui/dia-text-reveal'
import { config } from '@/config'

// L'entrée : un écran plein (couleur du thème) percé par les lettres du nom.
// Le film se voit à travers. Les lettres montent une à une (anime.js), puis
// au scroll on plonge dans la dernière lettre jusqu'à ce que le film remplisse l'écran.
const SIZE = 430
const BASE = 640

export default function Intro() {
  const svg = useRef<SVGSVGElement>(null)
  const group = useRef<SVGGElement>(null)
  const section = useRef<HTMLElement>(null)
  const line = useRef<HTMLDivElement>(null)
  const letters = [...config.name]

  useEffect(() => {
    const el = svg.current!, g = group.current!, sec = section.current!
    const texts = [...g.querySelectorAll('text')] as SVGTextElement[]
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    let origin = { x: 70, y: 50 }

    // Place les lettres côte à côte et met le mot à 92 % de la largeur.
    const layout = () => {
      const vh = (1000 * innerHeight) / innerWidth
      el.setAttribute('viewBox', `0 ${525 - vh / 2} 1000 ${vh}`)
      const kern = -0.03 * SIZE
      const widths = texts.map((t) => t.getComputedTextLength())
      const total = widths.reduce((a, b) => a + b, 0) + kern * (texts.length - 1)
      let x = 0
      texts.forEach((t, i) => { t.setAttribute('x', String(x)); x += widths[i] + kern })
      const k = 920 / total
      g.setAttribute('transform', `translate(${500 - (total * k) / 2} 0) scale(${k} 1)`)
      // Point de plongée : le centre de la dernière lettre, à mi-hauteur de l'œil.
      const last = texts.length - 1
      const cx = 500 - (total * k) / 2 + (Number(texts[last].getAttribute('x')) + widths[last] / 2) * k
      const pt = el.createSVGPoint(); pt.x = cx; pt.y = BASE - SIZE * 0.265
      const p = pt.matrixTransform(el.getScreenCTM()!), r = el.getBoundingClientRect()
      origin = { x: ((p.x - r.left) / r.width) * 100, y: ((p.y - r.top) / r.height) * 100 }
      el.style.transformOrigin = `${origin.x}% ${origin.y}%`
    }

    const onScroll = () => {
      const p = Math.min(1, Math.max(0, -sec.getBoundingClientRect().top / (sec.offsetHeight - innerHeight)))
      el.style.transform = reduce ? '' : `scale(${1 + p * p * p * 70})`
      el.style.opacity = reduce ? String(1 - p) : p > 0.96 ? String((1 - p) / 0.04) : '1'
      if (line.current) line.current.style.opacity = String(Math.max(0, 1 - p * 4))
      // Après l'intro, le film s'assombrit pour que le texte reste lisible.
      document.documentElement.classList.toggle('past-intro', p >= 1)
    }
    const refit = () => { el.style.transform = ''; layout(); onScroll() }

    let anim: ReturnType<typeof animate> | undefined
    document.fonts.ready.then(() => {
      refit()
      if (!reduce) anim = animate(texts, { y: [BASE + SIZE * 1.1, BASE], opacity: [0, 1], duration: 1400, delay: stagger(110, { start: 250 }), ease: 'outExpo' })
    })
    addEventListener('resize', refit)
    addEventListener('scroll', onScroll, { passive: true })
    return () => { anim?.pause(); removeEventListener('resize', refit); removeEventListener('scroll', onScroll) }
  }, [])

  return (
    <section ref={section} className="intro" aria-label={config.name}>
      <div className="intro__stage">
        <svg ref={svg} className="intro__mask" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <g id="letters" ref={group}>
              {letters.map((c, i) => (
                <text key={i} x="0" y={BASE} fontFamily="Archivo, 'Arial Black', sans-serif" fontWeight="900" fontStretch="125%" fontSize={SIZE}>{c}</text>
              ))}
            </g>
            <mask id="cut" maskUnits="userSpaceOnUse" x="-20000" y="-20000" width="40000" height="40000">
              <rect x="-20000" y="-20000" width="40000" height="40000" fill="#fff" />
              <use href="#letters" fill="#000" />
            </mask>
            <clipPath id="inside"><use href="#letters" /></clipPath>
            <filter id="soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="6" /></filter>
          </defs>
          <rect x="-20000" y="-20000" width="40000" height="40000" className="intro__plate" mask="url(#cut)" />
          <g clipPath="url(#inside)"><use href="#letters" fill="none" stroke="#000" strokeWidth="18" filter="url(#soft)" opacity=".8" /></g>
          <use href="#letters" fill="none" className="intro__edge" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
        </svg>
        <h1 className="sr-only">{config.name}</h1>
        <div ref={line} className="intro__line">
          <DiaTextReveal text={config.tagline} className="intro__tagline" delay={1.1} duration={1.6} />
          <span className="intro__hint" aria-hidden="true"><i />défiler</span>
        </div>
      </div>
    </section>
  )
}
