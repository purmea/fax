import { useEffect, useRef } from 'react'
import { config } from '@/config'
import { player } from '@/audio'
import { usePlayer } from '@/components/Sound'

// « Now playing », façon crédit de film : une seule ligne fine en petites
// capitales espacées, et un trait qui se remplit au fil du morceau.
// Un clic sur la ligne coupe ou relance la musique.
export default function NowPlaying() {
  const { ready, on } = usePlayer()
  const fill = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let raf = 0, visible = false
    const tick = () => {
      const { t, d } = player.time()
      if (fill.current) fill.current.style.transform = `scaleX(${d ? t / d : 0})`
      raf = visible ? requestAnimationFrame(tick) : 0
    }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(tick) })
    io.observe(fill.current!)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [])

  return (
    <div className="credit">
      <button type="button" data-sound className={`credit__line${on ? ' is-on' : ''}`} onClick={player.toggle} disabled={!ready}
        aria-label={on ? `Pause ${config.track}` : `Play ${config.track}`}>
        <span className="credit__state">{on ? 'Now playing' : 'Paused'}</span>
        <span className="credit__dash" aria-hidden="true">—</span>
        <span className="credit__work">
          <span className="credit__title">{config.track}</span>
          {config.artist && <><span className="credit__by">by</span><span className="credit__title">{config.artist}</span></>}
        </span>
      </button>
      <span className="credit__track" aria-hidden="true"><span ref={fill} className="credit__fill" /></span>
    </div>
  )
}
