import { useEffect, useRef } from 'react'

// Un donut 3D en ASCII (façon donut.c), calculé en direct : il tourne tout seul,
// la lumière dessine son relief avec des caractères, et il s'incline vers la
// souris. Animé seulement quand la section est à l'écran.
const SHADE = '.,-~:;=!*#$@'

export default function Ascii() {
  const pre = useRef<HTMLPreElement>(null)
  const wrap = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const out = pre.current!, host = wrap.current!
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    let W = 80, H = 40, A = 1, B = 0, raf = 0, visible = false, last = 0
    let tx = 0, ty = 0, mx = 0, my = 0 // inclinaison voulue / actuelle (souris)

    const fit = () => { W = innerWidth < 640 ? 52 : 86; H = Math.round(W * 0.46) }
    const frame = (t: number) => {
      raf = visible ? requestAnimationFrame(frame) : 0
      if (t - last < 33) return // ~30 images/s
      last = t
      mx += (tx - mx) * 0.06; my += (ty - my) * 0.06
      const a = A + my, b = B + mx
      const z = new Float32Array(W * H), buf = new Array(W * H).fill(' ')
      const cA = Math.cos(a), sA = Math.sin(a), cB = Math.cos(b), sB = Math.sin(b)
      const K2 = 5, K1 = (W * K2 * 3) / (8 * 3)
      for (let th = 0; th < 6.283; th += 0.07) {
        const ct = Math.cos(th), st = Math.sin(th)
        for (let ph = 0; ph < 6.283; ph += 0.02) {
          const cp = Math.cos(ph), sp = Math.sin(ph)
          const cx = 2 + ct, cy = st // cercle (R2=2, R1=1)
          const x = cx * (cB * cp + sA * sB * sp) - cy * cA * sB
          const y = cx * (sB * cp - sA * cB * sp) + cy * cA * cB
          const zz = K2 + cA * cx * sp + cy * sA
          const ooz = 1 / zz
          const xp = (W / 2 + K1 * ooz * x) | 0
          const yp = (H / 2 - K1 * 0.5 * ooz * y) | 0 // 0.5 : caractères 2× plus hauts que larges
          const L = cp * ct * sB - cA * ct * sp - sA * st + cB * (cA * st - ct * sA * sp)
          if (L > 0 && xp >= 0 && xp < W && yp >= 0 && yp < H) {
            const o = xp + yp * W
            if (ooz > z[o]) { z[o] = ooz; buf[o] = SHADE[Math.min(SHADE.length - 1, (L * 8) | 0)] }
          }
        }
      }
      let s = ''
      for (let r = 0; r < H; r++) s += buf.slice(r * W, r * W + W).join('') + '\n'
      out.textContent = s
      if (!reduce) { A += 0.04; B += 0.02 }
    }
    const move = (e: PointerEvent) => {
      const r = host.getBoundingClientRect()
      tx = ((e.clientX - r.left) / r.width - 0.5) * 1.2
      ty = ((e.clientY - r.top) / r.height - 0.5) * 1.2
    }
    fit()
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible && !raf) raf = requestAnimationFrame(frame)
    }, { rootMargin: '150px' })
    io.observe(host)
    addEventListener('resize', fit)
    addEventListener('pointermove', move, { passive: true })
    if (reduce) { visible = false; frame(1000) }
    return () => { io.disconnect(); cancelAnimationFrame(raf); removeEventListener('resize', fit); removeEventListener('pointermove', move) }
  }, [])

  return (
    <div ref={wrap} className="ascii" aria-hidden="true">
      <pre ref={pre} className="ascii__out" />
    </div>
  )
}
