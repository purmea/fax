import { useEffect, useId, useRef, useState } from 'react'
import { config } from '@/config'
import { player } from '@/audio'
import { usePlayer } from '@/components/Sound'
import { clock } from '@/hooks/useNow'

// « Now playing » : la musique du site en barres d'égaliseur, découpées dans un
// bandeau noir comme les lettres de l'intro — le clip se voit à travers.
// Les barres suivent le son (analyseur Web Audio) ; musique coupée, elles
// respirent doucement. L'animation ne tourne que quand la section est à l'écran.

const W = 1000, H = 300

export default function NowPlaying() {
  const [N] = useState(() => (innerWidth < 600 ? 22 : 40)) // moins de barres sur téléphone
  const STEP = W / N, BAR = STEP * 0.56
  const { ready, on } = usePlayer()
  const bars = useRef<SVGGElement>(null)
  const band = useRef<HTMLDivElement>(null)
  const fill = useRef<HTMLDivElement>(null)
  const time = useRef<HTMLSpanElement>(null)
  const [dur, setDur] = useState(0)
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const id = (n: string) => `${n}-${uid}`

  useEffect(() => {
    const rects = [...bars.current!.querySelectorAll('rect')]
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const cur = new Array(N).fill(0.08), live: number[] = new Array(N).fill(0)
    let raf = 0, visible = false
    const draw = (t: number) => {
      const has = player.levels(N, live)
      for (let i = 0; i < N; i++) {
        // musique : niveau mesuré ; sinon une vague lente et basse
        const idle = 0.07 + 0.05 * (Math.sin(t / 900 + i * 0.42) * 0.5 + 0.5) + 0.03 * Math.sin(t / 430 + i * 1.7)
        const target = has ? 0.05 + Math.pow(live[i], 1.35) * 0.9 : idle
        cur[i] += (target - cur[i]) * (target > cur[i] ? 0.45 : 0.14) // monte vite, retombe en douceur
        const h = Math.max(6, cur[i] * H)
        rects[i].setAttribute('y', String((H - h) / 2)); rects[i].setAttribute('height', String(h))
      }
      const { t: pos, d } = player.time()
      if (fill.current && d) fill.current.style.transform = `scaleX(${pos / d})`
      if (time.current) time.current.textContent = clock(pos * 1000)
      if (d && Math.abs(d - dur) > 0.5) setDur(d)
      raf = visible && !reduce ? requestAnimationFrame(draw) : 0
    }
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible && !raf) raf = requestAnimationFrame(draw)
    })
    io.observe(band.current!)
    draw(0)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [dur, N])

  return (
    <div className="np">
      <div ref={band} className="np__band">
        {config.clip && <video className="np__film" src={config.clip} autoPlay muted loop playsInline aria-hidden="true" />}
        <svg className="np__bars" viewBox={`0 -20 ${W} ${H + 40}`} preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <g id={id('b')} ref={bars}>
              {Array.from({ length: N }, (_, i) => <rect key={i} x={i * STEP + (STEP - BAR) / 2} y={H / 2 - 3} width={BAR} height="6" rx={BAR / 2} />)}
            </g>
            <mask id={id('cut')} maskUnits="userSpaceOnUse" x="-10" y="-30" width={W + 20} height={H + 60}>
              <rect x="-10" y="-30" width={W + 20} height={H + 60} fill="#fff" />
              <use href={`#${id('b')}`} fill="#000" />
            </mask>
          </defs>
          <rect x="-10" y="-30" width={W + 20} height={H + 60} className="np__plate" mask={`url(#${id('cut')})`} />
          <use href={`#${id('b')}`} fill="none" className="np__edge" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>

      <div className="np__row">
        <button type="button" data-sound className={`np__play${on ? ' is-on' : ''}`} onClick={player.toggle} disabled={!ready} aria-label={on ? 'Pause' : 'Play'}>
          {on
            ? <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2" /><rect x="14" y="5" width="4" height="14" rx="1.2" /></svg>
            : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" /></svg>}
        </button>
        <div className="np__meta">
          <strong>{config.track}</strong>
          <span>{ready ? (on ? 'Playing on loop' : 'Paused') : 'Loading…'}</span>
        </div>
        <div className="np__time">
          <div className="np__track"><div ref={fill} className="np__fill" /></div>
          <span><span ref={time}>0:00</span> / {clock(dur * 1000)}</span>
        </div>
      </div>
    </div>
  )
}
