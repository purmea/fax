import { useEffect, useId, useRef, useState } from 'react'
import { config } from '@/config'
import { player } from '@/audio'
import { usePlayer } from '@/components/Sound'
import { clock } from '@/hooks/useNow'
import wave from '@/data/waveform.json'

// « Now playing » : le morceau entier en forme d'onde (calculée depuis le mp3,
// scripts/waveform.py). La partie écoutée est claire, le reste grisé ; un clic
// n'importe où sur l'onde saute à ce moment du morceau.
const W = 1000, H = 120

export default function NowPlaying() {
  const { ready, on } = usePlayer()
  const played = useRef<SVGRectElement>(null)
  const now = useRef<HTMLSpanElement>(null)
  const [hover, setHover] = useState<number | null>(null)
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  // moins de barres sur téléphone (une sur deux, la plus haute des deux)
  const [peaks] = useState(() => innerWidth < 600 ? wave.peaks.filter((_, i) => i % 2 === 0).map((p, i) => Math.max(p, wave.peaks[i * 2 + 1] ?? 0)) : wave.peaks)
  const n = peaks.length, step = W / n, bar = step * 0.5

  useEffect(() => {
    let raf = 0, visible = false
    const tick = () => {
      const { t, d } = player.time()
      const f = d ? t / d : 0
      played.current?.setAttribute('width', String(f * W))
      if (now.current) now.current.textContent = clock(t * 1000)
      raf = visible ? requestAnimationFrame(tick) : 0
    }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(tick) })
    io.observe(played.current!.ownerSVGElement!)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [])

  const at = (e: React.MouseEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))
  }
  const bars = peaks.map((p, i) => {
    const h = Math.max(2, p * H)
    return <rect key={i} x={i * step + (step - bar) / 2} y={(H - h) / 2} width={bar} height={h} rx={bar / 2} />
  })

  return (
    <div className="wv">
      <div className="wv__head">
        <button type="button" data-sound className="wv__play" onClick={player.toggle} disabled={!ready} aria-label={on ? 'Pause' : 'Play'}>
          {on
            ? <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="5" width="3.2" height="14" rx="1" /><rect x="13.8" y="5" width="3.2" height="14" rx="1" /></svg>
            : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.8v12.4a.8.8 0 0 0 1.2.7l9.6-6.2a.8.8 0 0 0 0-1.4L9.7 5.1a.8.8 0 0 0-1.2.7z" /></svg>}
        </button>
        <p className="wv__title"><strong>{config.track}</strong>{config.artist && <span>{config.artist}</span>}</p>
        <p className="wv__time"><span ref={now}>0:00</span> / {clock(wave.duration * 1000)}</p>
      </div>

      <svg className="wv__wave" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="slider" tabIndex={0}
        aria-label={`Seek in ${config.track}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}
        onPointerMove={(e) => setHover(at(e))} onPointerLeave={() => setHover(null)}
        onClick={(e) => player.seek(at(e))}
        onKeyDown={(e) => {
          const { t, d } = player.time()
          if (!d) return
          if (e.key === 'ArrowRight') player.seek((t + 5) / d)
          if (e.key === 'ArrowLeft') player.seek((t - 5) / d)
        }}>
        <defs>
          <clipPath id={`played-${uid}`}><rect ref={played} x="0" y="0" width="0" height={H} /></clipPath>
        </defs>
        <g className="wv__rest">{bars}</g>
        <g className="wv__done" clipPath={`url(#played-${uid})`}>{bars}</g>
        {hover !== null && <line className="wv__cursor" x1={hover * W} x2={hover * W} y1="0" y2={H} vectorEffect="non-scaling-stroke" />}
      </svg>
      <p className="wv__hint" aria-hidden="true">{hover !== null ? clock(hover * wave.duration * 1000) : ' '}</p>
    </div>
  )
}
