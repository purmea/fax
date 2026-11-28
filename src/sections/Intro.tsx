import { useEffect, useId, useRef, type ReactNode } from 'react'
import { animate, stagger } from 'animejs'
import { DiaTextReveal } from '@/components/ui/dia-text-reveal'
import { config } from '@/config'
import glyphs from '@/data/glyphs.json'

// Les lettres-fenêtres : un écran plein (couleur du thème) percé par le nom,
// le film se voit à travers. Les lettres sont des contours fixes tirés de la
// police (src/data/glyphs.json, scripts/glyphs.py) et pas du <text> : Safari
// dessine mal le texte dans les masques SVG.
//  - intro : les lettres montent une à une (anime.js), puis au scroll on plonge
//    dans la dernière lettre jusqu'à ce que le film remplisse l'écran ;
//  - outro : la même chose à l'envers, en bas de page — on part du film plein
//    écran et on recule hors de la dernière lettre jusqu'à revoir le nom entier.
const SIZE = 430
const BASE = 640
const DEPTH = 70 // agrandissement maximal pendant la plongée
const G = glyphs.glyphs as Record<string, { d: string; adv: number }>

function Letters({ mode, children }: { mode: 'intro' | 'outro'; children?: ReactNode }) {
  const svg = useRef<SVGSVGElement>(null)
  const group = useRef<SVGGElement>(null)
  const section = useRef<HTMLElement>(null)
  const extra = useRef<HTMLDivElement>(null)
  const letters = [...config.name]
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '') // ids SVG uniques (deux exemplaires sur la page)
  const id = (n: string) => `${n}-${uid}`

  useEffect(() => {
    const el = svg.current!, g = group.current!, sec = section.current!
    const paths = [...g.querySelectorAll('path')] as SVGPathElement[]
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const em = SIZE / glyphs.upm
    const rise = paths.map(() => ({ dy: 0, op: 1 }))
    const xs: number[] = []
    const place = () => paths.forEach((p, i) => {
      p.setAttribute('transform', `translate(${xs[i]} ${BASE + rise[i].dy}) scale(${em})`)
      p.setAttribute('opacity', String(rise[i].op))
    })

    // Place les lettres côte à côte, met le mot à 92 % de la largeur et vise
    // le centre de la dernière lettre pour la plongée.
    const layout = () => {
      const vh = (1000 * innerHeight) / innerWidth
      el.setAttribute('viewBox', `0 ${525 - vh / 2} 1000 ${vh}`)
      const kern = -0.03 * SIZE
      const widths = letters.map((c) => (G[c]?.adv ?? glyphs.upm * 0.5) * em)
      const total = widths.reduce((a, b) => a + b, 0) + kern * (letters.length - 1)
      let x = 0
      widths.forEach((w, i) => { xs[i] = x; x += w + kern })
      place()
      const k = 920 / total
      g.setAttribute('transform', `translate(${500 - (total * k) / 2} 0) scale(${k} 1)`)
      const last = letters.length - 1
      const cx = 500 - (total * k) / 2 + (xs[last] + widths[last] / 2) * k
      const pt = el.createSVGPoint(); pt.x = cx; pt.y = BASE - SIZE * 0.265
      const p = pt.matrixTransform(el.getScreenCTM()!), r = el.getBoundingClientRect()
      el.style.transformOrigin = `${((p.x - r.left) / r.width) * 100}% ${((p.y - r.top) / r.height) * 100}%`
    }

    const onScroll = () => {
      const r = sec.getBoundingClientRect()
      const p = Math.min(1, Math.max(0, -r.top / (sec.offsetHeight - innerHeight)))
      // intro : 0 = lettres, 1 = film ; outro : 0 = film, 1 = lettres
      const dive = mode === 'intro' ? p : 1 - p
      el.style.transform = reduce ? '' : `scale(${1 + dive * dive * dive * DEPTH})`
      el.style.opacity = reduce ? String(1 - dive) : dive > 0.96 ? String((1 - dive) / 0.04) : '1'
      if (extra.current) extra.current.style.opacity = String(mode === 'intro' ? Math.max(0, 1 - p * 4) : Math.max(0, (p - 0.7) / 0.3))
      if (mode === 'intro') document.documentElement.classList.toggle('past-intro', p >= 1)
      else document.documentElement.classList.toggle('in-outro', r.top < innerHeight * 0.5)
    }
    const refit = () => { el.style.transform = ''; layout(); onScroll() }
    refit()

    let anim: ReturnType<typeof animate> | undefined
    if (mode === 'intro' && !reduce) {
      rise.forEach((o) => { o.dy = SIZE * 1.1; o.op = 0 }); place()
      const go = () => { anim = animate(rise, { dy: 0, op: 1, duration: 1400, delay: stagger(110, { start: 250 }), ease: 'outExpo', onUpdate: place }) }
      // Derrière l'écran d'entrée : les lettres attendent le clic pour monter.
      if (document.documentElement.classList.contains('gated')) addEventListener('x_x:enter', go, { once: true })
      else go()
    }
    addEventListener('resize', refit)
    addEventListener('scroll', onScroll, { passive: true })
    return () => { anim?.pause(); removeEventListener('resize', refit); removeEventListener('scroll', onScroll) }
  }, [mode])

  return (
    <section ref={section} className={`intro intro--${mode}`} aria-label={config.name}>
      <div className="intro__stage">
        <svg ref={svg} className="intro__mask" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <g id={id('letters')} ref={group}>
              {letters.map((c, i) => <path key={i} d={G[c]?.d ?? ''} />)}
            </g>
            <mask id={id('cut')} maskUnits="userSpaceOnUse" x="-20000" y="-20000" width="40000" height="40000">
              <rect x="-20000" y="-20000" width="40000" height="40000" fill="#fff" />
              <use href={`#${id('letters')}`} fill="#000" />
            </mask>
            {/* Ombre à l'intérieur des lettres : un masque plutôt qu'un clipPath (Safari refuse un <use> de groupe dans un clipPath). */}
            <mask id={id('inside')} maskUnits="userSpaceOnUse" x="-20000" y="-20000" width="40000" height="40000">
              <use href={`#${id('letters')}`} fill="#fff" />
            </mask>
            <filter id={id('soft')} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="6" /></filter>
          </defs>
          <rect x="-20000" y="-20000" width="40000" height="40000" className="intro__plate" mask={`url(#${id('cut')})`} />
          <g mask={`url(#${id('inside')})`}><use href={`#${id('letters')}`} fill="none" stroke="#000" strokeWidth={18 * glyphs.upm / SIZE} filter={`url(#${id('soft')})`} opacity=".8" /></g>
          <use href={`#${id('letters')}`} fill="none" className="intro__edge" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
        </svg>
        <div ref={extra} className="intro__line">{children}</div>
      </div>
    </section>
  )
}

export default function Intro() {
  return (
    <>
      <h1 className="sr-only">{config.name}</h1>
      <Letters mode="intro">
        <DiaTextReveal text={config.tagline} className="intro__tagline" delay={1.1} duration={1.6} />
        <span className="intro__hint" aria-hidden="true"><i />scroll</span>
      </Letters>
    </>
  )
}

/** La fin de page : l'intro à l'envers. */
export function Outro({ children }: { children?: ReactNode }) {
  return <Letters mode="outro">{children}</Letters>
}
