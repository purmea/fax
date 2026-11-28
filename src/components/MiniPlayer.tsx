import { useEffect, useRef } from 'react'
import { config } from '@/config'
import { player } from '@/audio'
import { usePlayer } from '@/components/Sound'

// Le mini-lecteur en bas de l'intro : le titre, une petite onde qui suit la
// vraie musique, et un clic pour couper ou relancer.
const N = 18

export default function MiniPlayer() {
  const { ready, on } = usePlayer()
  const bars = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const els = [...bars.current!.children] as HTMLElement[]
    const cur = new Array(N).fill(0.15), live: number[] = new Array(N).fill(0)
    let raf = 0, visible = true
    const draw = (t: number) => {
      const has = player.levels(N, live)
      for (let i = 0; i < N; i++) {
        const idle = 0.14 + 0.08 * (Math.sin(t / 700 + i * 0.6) * 0.5 + 0.5)
        const target = has ? 0.1 + Math.pow(live[i], 2.4) * 0.9 : idle // courbe : la musique est forte, sinon tout est au max
        cur[i] += (target - cur[i]) * (target > cur[i] ? 0.5 : 0.16)
        els[i].style.transform = `scaleY(${cur[i].toFixed(3)})`
      }
      raf = visible ? requestAnimationFrame(draw) : 0
    }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(draw) })
    io.observe(bars.current!)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { visible = false; draw(0) }
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [])

  return (
    <button type="button" data-sound className={`mini${on ? ' is-on' : ''}`} onClick={player.toggle} disabled={!ready} aria-label={on ? `Mute ${config.track}` : `Play ${config.track}`}>
      <span ref={bars} className="mini__wave" aria-hidden="true">{Array.from({ length: N }, (_, i) => <i key={i} />)}</span>
      <span className="mini__text"><strong>{config.track}</strong><small>{on ? 'playing' : 'muted'}</small></span>
    </button>
  )
}
