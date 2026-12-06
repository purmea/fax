import { useEffect, useRef } from 'react'
import { useSite } from '@/site'

// Le clip rejoué en caractères (art ASCII) : on lit la vidéo image par image dans
// un petit canevas caché, et chaque bloc de pixels devient un caractère selon sa
// luminosité. Animé seulement quand la section est à l'écran.
const RAMP = ' .:-=+*#%@' // du plus sombre au plus clair
const COLS = 110

export default function Ascii() {
  const src = useSite().clip
  const pre = useRef<HTMLPreElement>(null)
  const wrap = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const out = pre.current!, host = wrap.current!
    if (!src) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const video = Object.assign(document.createElement('video'), { src, muted: true, loop: true, playsInline: true, crossOrigin: 'anonymous' })
    video.setAttribute('playsinline', '')
    const cv = document.createElement('canvas')
    const ctx = cv.getContext('2d', { willReadFrequently: true })!
    let cols = COLS, rows = 40, raf = 0, visible = false, last = 0

    const fit = () => {
      const ratio = (video.videoHeight && video.videoWidth) ? video.videoHeight / video.videoWidth : 0.56
      cols = innerWidth < 640 ? 64 : COLS
      rows = Math.round(cols * ratio * 0.5) // 0.5 : un caractère est ~2× plus haut que large
      cv.width = cols; cv.height = rows
    }
    const draw = (t: number) => {
      raf = visible ? requestAnimationFrame(draw) : 0
      if (t - last < 55 || !video.videoWidth) return // ~18 images/s, suffisant et léger
      last = t
      ctx.drawImage(video, 0, 0, cols, rows)
      const px = ctx.getImageData(0, 0, cols, rows).data
      let s = ''
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = (y * cols + x) * 4
          const lum = (px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114) / 255
          s += RAMP[Math.min(RAMP.length - 1, (lum * RAMP.length) | 0)]
        }
        s += '\n'
      }
      out.textContent = s
    }
    const start = () => { fit(); if (!raf) raf = requestAnimationFrame(draw) }

    video.addEventListener('loadedmetadata', fit)
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && !reduce
      if (visible) { video.play().catch(() => {}); start() } else { video.pause(); cancelAnimationFrame(raf); raf = 0 }
    }, { rootMargin: '200px' })
    io.observe(host)
    addEventListener('resize', fit)
    return () => { io.disconnect(); cancelAnimationFrame(raf); removeEventListener('resize', fit); video.pause(); video.src = '' }
  }, [src])

  return (
    <div ref={wrap} className="ascii" aria-hidden="true">
      <pre ref={pre} className="ascii__out" />
    </div>
  )
}
