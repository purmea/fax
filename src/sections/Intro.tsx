import { useEffect, useId, useRef, type ReactNode } from 'react'
import { animate, stagger } from 'animejs'
import { DiaTextReveal } from '@/components/ui/dia-text-reveal'
import { config } from '@/config'
import glyphs from '@/data/glyphs.json'
import { player } from '@/audio'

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
    // beat : 0..1, battement sur les basses. Chaque lettre grossit autour de son centre.
    let beat = 0
    const XH = 528 // hauteur d'x de la police, en unités de glyphe
    const place = () => paths.forEach((p, i) => {
      const adv = G[letters[i]]?.adv ?? glyphs.upm * 0.5
      const k = 1 + beat * 0.06 * (i % 2 ? 0.8 : 1)
      p.setAttribute('transform', `translate(${xs[i] + (adv * em) / 2} ${BASE + rise[i].dy - (XH * em) / 2}) scale(${em * k}) translate(${-adv / 2} ${XH / 2})`)
      p.setAttribute('opacity', String(rise[i].op))
    })

    // Place les lettres côte à côte, met le mot à 92 % de la largeur et vise
    // le centre de la dernière lettre pour la plongée.
    // Le zoom de la plongée se fait dans le viewBox (le dessin reste vectoriel et
    // net) et pas en CSS : Safari agrandit l'image déjà dessinée, ce qui pixelise.
    const view = { y: 0, h: 1000, cx: 500, cy: 500 }
    // Le masque ne couvre que ce qui est à l'écran : Safari dessine le masque
    // entier dans une image de taille limitée, un masque géant y devient flou et pixelisé.
    const region = [...el.querySelectorAll('[data-region]')]
    const setView = (x: number, y: number, w: number, h: number) => {
      el.setAttribute('viewBox', `${x} ${y} ${w} ${h}`)
      const m = w * 0.02
      for (const r of region) { r.setAttribute('x', String(x - m)); r.setAttribute('y', String(y - m)); r.setAttribute('width', String(w + 2 * m)); r.setAttribute('height', String(h + 2 * m)) }
    }
    const zoom = (z: number) => {
      const w = 1000 / z, h = view.h / z
      setView(view.cx - view.cx / z, view.cy - (view.cy - view.y) / z, w, h)
    }
    const layout = () => {
      const vh = (1000 * innerHeight) / innerWidth
      view.y = 525 - vh / 2; view.h = vh
      setView(0, view.y, 1000, vh)
      const kern = -0.03 * SIZE
      const widths = letters.map((c) => (G[c]?.adv ?? glyphs.upm * 0.5) * em)
      const total = widths.reduce((a, b) => a + b, 0) + kern * (letters.length - 1)
      let x = 0
      widths.forEach((w, i) => { xs[i] = x; x += w + kern })
      place()
      const k = 920 / total
      g.setAttribute('transform', `translate(${500 - (total * k) / 2} 0) scale(${k} 1)`)
      const last = letters.length - 1
      view.cx = 500 - (total * k) / 2 + (xs[last] + widths[last] / 2) * k
      view.cy = BASE - SIZE * 0.265
    }

    const onScroll = () => {
      const r = sec.getBoundingClientRect()
      const p = Math.min(1, Math.max(0, -r.top / (sec.offsetHeight - innerHeight)))
      // intro : 0 = lettres, 1 = film ; outro : 0 = film, 1 = lettres
      const dive = mode === 'intro' ? p : 1 - p
      zoom(reduce ? 1 : 1 + dive * dive * dive * DEPTH)
      el.style.opacity = reduce ? String(1 - dive) : dive > 0.96 ? String((1 - dive) / 0.04) : '1'
      if (extra.current) extra.current.style.opacity = String(mode === 'intro' ? Math.max(0, 1 - p * 4) : Math.max(0, (p - 0.7) / 0.3))
      if (mode === 'intro') document.documentElement.classList.toggle('past-intro', p >= 1)
      else document.documentElement.classList.toggle('in-outro', r.top < innerHeight * 0.5)
    }
    const refit = () => { layout(); onScroll() }
    refit()

    let anim: ReturnType<typeof animate> | undefined
    if (mode === 'intro' && !reduce) {
      rise.forEach((o) => { o.dy = SIZE * 1.1; o.op = 0 }); place()
      const go = () => { anim = animate(rise, { dy: 0, op: 1, duration: 1400, delay: stagger(110, { start: 250 }), ease: 'outExpo', onUpdate: place }) }
      // Derrière l'écran d'entrée : les lettres attendent le clic pour monter.
      if (document.documentElement.classList.contains('gated')) addEventListener('x_x:enter', go, { once: true })
      else go()
    }
    // Les lettres battent avec la musique (seulement quand la section est à l'écran).
    let raf = 0, visible = false, env = 0, last = performance.now()
    const pulse = () => {
      const b = player.bass()
      let target = 0
      if (b !== null && isFinite(b)) {
        // b en dB ; env = moyenne récente. Un coup de basse dépasse la moyenne de quelques dB.
        if (!env) env = b
        const t = performance.now(), dt = Math.min(0.1, (t - last) / 1000); last = t
        env += (b - env) * Math.min(1, dt * 1.5)
        target = Math.min(1, Math.max(0, (b - env - 1) / 7))
      }
      beat += (target - beat) * (target > beat ? 0.5 : 0.09) // attaque rapide, retombée douce
      if (beat < 0.002) beat = 0
      place()
      // le clip s'éclaire à travers les lettres
      if (beat) document.documentElement.style.setProperty('--beat', beat.toFixed(3)); else document.documentElement.style.removeProperty('--beat')
      raf = visible ? requestAnimationFrame(pulse) : 0
    }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting && !reduce; if (visible && !raf) raf = requestAnimationFrame(pulse) })
    io.observe(sec)

    addEventListener('resize', refit)
    addEventListener('scroll', onScroll, { passive: true })
    return () => { anim?.pause(); io.disconnect(); cancelAnimationFrame(raf); removeEventListener('resize', refit); removeEventListener('scroll', onScroll) }
  }, [mode])

  return (
    <section ref={section} className={`intro intro--${mode}`} aria-label={config.name}>
      <div className="intro__stage">
        <svg ref={svg} className="intro__mask" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <g id={id('letters')} ref={group}>
              {letters.map((c, i) => <path key={i} d={G[c]?.d ?? ''} />)}
            </g>
            <mask id={id('cut')} data-region maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000">
              <rect data-region x="0" y="0" width="1000" height="1000" fill="#fff" />
              <use href={`#${id('letters')}`} fill="#000" />
            </mask>
          </defs>
          <rect data-region x="0" y="0" width="1000" height="1000" className="intro__plate" mask={`url(#${id('cut')})`} />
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
