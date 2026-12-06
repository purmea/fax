import { useEffect, useRef } from 'react'

// « i am the resurrection and the life » : la phrase remplit une grille, mais la
// plupart des lettres sont cachées. Elles apparaissent et disparaissent sans
// cesse ; plus on descend, plus elles restent, jusqu'à ce que la phrase se lise
// entièrement en bas. Pas de fond, dans la couleur du texte du site.
const PHRASE = 'i am the resurrection and the life '

export default function Ascii() {
  const pre = useRef<HTMLPreElement>(null)
  const wrap = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const out = pre.current!, host = wrap.current!
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    let cols = 46, rows = 60, grid: string[] = [], vis: Float32Array, raf = 0, visible = false, last = 0

    const build = () => {
      cols = innerWidth < 640 ? 34 : 50
      rows = Math.round(cols * 1.25)
      grid = new Array(cols * rows)
      vis = new Float32Array(cols * rows)
      let k = 0
      for (let i = 0; i < cols * rows; i++) {
        const c = PHRASE[k % PHRASE.length]; k++
        grid[i] = c === ' ' ? ' ' : c
        vis[i] = Math.random()
      }
    }
    // chance qu'une lettre soit visible, selon la ligne : rare en haut, quasi sûre en bas
    const target = (row: number) => {
      const p = row / (rows - 1)
      return 0.08 + p * p * 0.92
    }
    const render = () => {
      let s = ''
      for (let y = 0; y < rows; y++) {
        const th = target(y)
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x
          s += (grid[i] !== ' ' && vis[i] < th) ? grid[i] : ' '
        }
        s += '\n'
      }
      out.textContent = s
    }
    const tick = (t: number) => {
      raf = visible ? requestAnimationFrame(tick) : 0
      if (t - last < 110) return // ~9 images/s : les lettres clignotent sans s'agiter
      last = t
      // une partie des lettres change d'état (apparaît / disparaît)
      for (let n = 0; n < grid.length * 0.06; n++) {
        const i = (Math.random() * grid.length) | 0
        vis[i] = Math.random()
      }
      render()
    }

    build(); render()
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && !reduce
      if (visible && !raf) raf = requestAnimationFrame(tick)
    }, { rootMargin: '150px' })
    io.observe(host)
    const onResize = () => { build(); render() }
    addEventListener('resize', onResize)
    return () => { io.disconnect(); cancelAnimationFrame(raf); removeEventListener('resize', onResize) }
  }, [])

  return (
    <div ref={wrap} className="ascii" aria-label="i am the resurrection and the life">
      <pre ref={pre} className="ascii__out" aria-hidden="true" />
    </div>
  )
}
