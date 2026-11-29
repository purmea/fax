import { useEffect, useRef } from 'react'
import { useSite } from '@/site'
import glyphs from '@/data/glyphs.json'

// Un mot dessiné avec les contours de la police (src/data/glyphs.json), rempli
// de la couleur du texte ; quand `active`, le clip joue à l'intérieur des lettres
// (fondu). Contours plutôt que texte : identique et net partout, Safari compris.

const G = glyphs.glyphs as Record<string, { d: string; adv: number }>
const UPM = glyphs.upm
const TRACK = -0.055 // espacement des lettres, en em (comme le reste des gros titres)
const ASC = 0.74, DESC = 0.22 // place au-dessus / sous la ligne de base, en em

// une seule <video> par clip, partagée par tous les mots
const shared = new Map<string, HTMLVideoElement>()
const users = new Map<string, number>()
const clipFor = (src: string | null) => {
  if (!src) return null
  let v = shared.get(src)
  if (!v) {
    v = Object.assign(document.createElement('video'), { src, muted: true, loop: true, playsInline: true, preload: 'auto' })
    v.setAttribute('playsinline', '')
    shared.set(src, v)
  }
  return v
}

export default function ClipText({ text, active }: { text: string; active: boolean }) {
  const src = useSite().clip
  const box = useRef<HTMLSpanElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const on = useRef(active)
  on.current = active

  useEffect(() => {
    const canvas = cv.current!, ctx = canvas.getContext('2d')!, el = box.current!
    const paths = [...text].map((c) => ({ p: new Path2D(G[c]?.d ?? ''), adv: G[c]?.adv ?? UPM * 0.5 }))
    const video = clipFor(src)
    const key = src ?? ''
    const dec = () => { const n = (users.get(key) ?? 1) - 1; users.set(key, Math.max(0, n)); return n }
    let size = 0, w = 0, h = 0, mix = 0, raf = 0
    const dpr = Math.min(2, devicePixelRatio || 1)

    let word = new Path2D()
    const layout = () => {
      const fs = parseFloat(getComputedStyle(el).fontSize)
      const avail = el.parentElement!.clientWidth
      const width = (k: number) => paths.reduce((a, g) => a + g.adv / UPM * k, 0) + TRACK * k * (paths.length - 1)
      size = Math.min(fs, (fs * avail) / Math.max(1, width(fs))) // rétrécit si le mot ne tient pas
      w = Math.ceil(width(size)) + 2; h = Math.ceil(size * (ASC + DESC))
      canvas.width = w * dpr; canvas.height = h * dpr
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`
      word = new Path2D()
      let x = 0
      const k = size / UPM
      for (const g of paths) {
        word.addPath(g.p, new DOMMatrix([dpr * k, 0, 0, dpr * k, dpr * x, dpr * size * ASC]))
        x += g.adv * k + TRACK * size
      }
      draw()
    }
    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, w, h)
      ctx.globalAlpha = 1
      ctx.fillStyle = getComputedStyle(el).color
      ctx.fillRect(0, 0, w, h)
      if (mix > 0 && video && video.videoWidth) {
        const s = Math.max(w / video.videoWidth, h / video.videoHeight) * 1.1
        const dw = video.videoWidth * s, dh = video.videoHeight * s
        ctx.globalAlpha = mix
        ctx.filter = 'brightness(1.25) saturate(1.2)'
        ctx.drawImage(video, (w - dw) / 2, (h - dh) / 2, dw, dh)
        ctx.filter = 'none'
        ctx.globalAlpha = 1
      }
      // ne garder que l'intérieur des lettres (toutes en une seule forme : chaque
      // découpe « destination-in » efface ce qui est hors de la forme)
      ctx.globalCompositeOperation = 'destination-in'
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.fill(word)
      // contour fin pendant le clip : le mot reste lisible sur le même clip derrière
      if (mix > 0) {
        ctx.globalCompositeOperation = 'source-over'
        ctx.globalAlpha = mix * 0.9
        ctx.strokeStyle = getComputedStyle(el).color
        ctx.lineWidth = 1.5 * dpr
        ctx.stroke(word)
        ctx.globalAlpha = 1
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.globalCompositeOperation = 'source-over'
    }
    const tick = () => {
      const target = on.current ? 1 : 0
      mix += (target - mix) * 0.12
      if (Math.abs(target - mix) < 0.01) mix = target
      draw()
      raf = mix > 0 || on.current ? requestAnimationFrame(tick) : 0
      if (!raf && video && dec() <= 0) video.pause()
    }
    const start = () => {
      if (raf) return
      if (video) { users.set(key, (users.get(key) ?? 0) + 1); video.play().catch(() => {}) }
      raf = requestAnimationFrame(tick)
    }
    ;(el as unknown as { __start: () => void }).__start = start

    const ro = new ResizeObserver(layout)
    ro.observe(el.parentElement!)
    document.fonts?.ready.then(layout)
    // couleur du texte qui change avec le thème
    const mo = new MutationObserver(() => draw())
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    layout()
    return () => { ro.disconnect(); mo.disconnect(); cancelAnimationFrame(raf); if (raf && video && dec() <= 0) video.pause() }
  }, [text, src])

  useEffect(() => { if (active) (box.current as unknown as { __start?: () => void })?.__start?.() }, [active])

  return (
    <span ref={box} className="ct">
      <canvas ref={cv} className="ct__canvas" aria-hidden="true" />
      <span className="sr-only">{text}</span>
    </span>
  )
}
