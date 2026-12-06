import { useEffect, useRef } from 'react'

// Une pluie de caractères façon « Matrix » : des colonnes qui tombent, la tête
// vive, la traîne qui s'efface. Dans les tons du site. Dessinée sur un canevas
// (fluide), et seulement animée quand la section est à l'écran.
const GLYPHS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789<>[]{}/\\=+*#$%&xX_?!:;·░▒▓'

export default function Ascii() {
  const wrap = useRef<HTMLDivElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const host = wrap.current!, canvas = cv.current!
    const ctx = canvas.getContext('2d')!
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    let W = 0, H = 0, cols = 0, step = 16, drops: number[] = [], speed: number[] = []
    let raf = 0, visible = false, last = 0
    const dpr = Math.min(2, devicePixelRatio || 1)
    const css = () => getComputedStyle(document.documentElement)

    const size = () => {
      const r = host.getBoundingClientRect()
      W = r.width; H = r.height
      canvas.width = W * dpr; canvas.height = H * dpr
      canvas.style.width = `${W}px`; canvas.style.height = `${H}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      step = W < 640 ? 13 : 17
      cols = Math.ceil(W / step)
      drops = Array.from({ length: cols }, () => -Math.floor(Math.random() * (H / step)))
      speed = Array.from({ length: cols }, () => 0.5 + Math.random() * 0.9)
      ctx.font = `${step - 2}px ui-monospace, 'SF Mono', Menlo, Consolas, monospace`
      ctx.textBaseline = 'top'
    }
    const frame = (t: number) => {
      raf = visible ? requestAnimationFrame(frame) : 0
      if (t - last < 55) return // ~18 images/s, assez pour la pluie
      last = t
      const s = css()
      const bg = s.getPropertyValue('--bg').trim() || '#000'
      const fg = s.getPropertyValue('--fg').trim() || '#fff'
      // léger voile de fond : laisse une traîne derrière chaque caractère
      ctx.fillStyle = color(bg, 0.16)
      ctx.fillRect(0, 0, W, H)
      for (let i = 0; i < cols; i++) {
        const x = i * step, y = drops[i] * step
        const g = GLYPHS[(Math.random() * GLYPHS.length) | 0]
        ctx.fillStyle = color(fg, 1)            // tête vive
        ctx.fillText(g, x, y)
        ctx.fillStyle = color(fg, 0.35)         // caractère juste au-dessus, plus pâle
        ctx.fillText(GLYPHS[(Math.random() * GLYPHS.length) | 0], x, y - step)
        drops[i] += speed[i]
        if (y > H && Math.random() > 0.975) { drops[i] = -2; speed[i] = 0.5 + Math.random() * 0.9 }
      }
    }
    // couleur (hex ou rgb) + alpha → rgba
    const color = (c: string, a: number) => {
      if (c.startsWith('#')) {
        const n = c.length === 4 ? c.slice(1).split('').map((d) => d + d).join('') : c.slice(1)
        const v = parseInt(n, 16)
        return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${a})`
      }
      return c.replace(/rgba?\(([^)]+)\)/, (_, p) => `rgba(${p.split(',').slice(0, 3).join(',')},${a})`)
    }

    size()
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && !reduce
      if (visible && !raf) raf = requestAnimationFrame(frame)
    }, { rootMargin: '150px' })
    io.observe(host)
    addEventListener('resize', size)
    if (reduce) { ctx.fillStyle = css().getPropertyValue('--bg'); ctx.fillRect(0, 0, W, H); for (let i = 0; i < cols; i++) frame(0) }
    return () => { io.disconnect(); cancelAnimationFrame(raf); removeEventListener('resize', size) }
  }, [])

  return (
    <div ref={wrap} className="ascii" aria-hidden="true">
      <canvas ref={cv} className="ascii__rain" />
    </div>
  )
}
