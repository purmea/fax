import { useEffect, useRef, useState } from 'react'
import { config } from '@/config'

// Un terminal : des lignes à moi qui se tapent toutes seules, une par une
// (curseur qui clignote), s'effacent, puis la suivante — en boucle.
// Les lignes se règlent dans config.ts (terminal).
export default function Terminal() {
  const lines = config.terminal
  const [i, setI] = useState(0)
  const [txt, setTxt] = useState('')
  const [done, setDone] = useState<string[]>([])
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!lines.length) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setTxt(lines[0]); return }
    let on = true
    const full = lines[i]
    let pos = 0
    let timer: ReturnType<typeof setTimeout>
    const type = () => {
      if (!on) return
      if (pos <= full.length) {
        setTxt(full.slice(0, pos)); pos++
        timer = setTimeout(type, 34 + Math.random() * 42)
      } else {
        timer = setTimeout(() => {
          setDone((d) => [...d.slice(-5), full]) // garde les dernières lignes au-dessus
          setTxt('')
          setI((n) => (n + 1) % lines.length)
        }, 2200)
      }
    }
    timer = setTimeout(type, 500)
    return () => { on = false; clearTimeout(timer) }
  }, [i, lines])

  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }) }, [done, txt])

  return (
    <div className="term" aria-label="Terminal">
      <div className="term__bar" aria-hidden="true"><i /><i /><i /><span>{config.name} — zsh</span></div>
      <div ref={box} className="term__body">
        {done.map((l, k) => (
          <p key={k} className="term__line term__line--past"><span className="term__prompt">›</span>{l}</p>
        ))}
        <p className="term__line"><span className="term__prompt">›</span>{txt}<span className="term__caret" /></p>
      </div>
    </div>
  )
}
