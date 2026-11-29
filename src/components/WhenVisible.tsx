import { useEffect, useRef, useState, type ReactNode } from 'react'

// N'affiche (et donc n'anime) son contenu que lorsqu'il approche de l'écran ;
// le retire quand on s'en éloigne. Pour les animations lourdes (globe, nuage).
export default function WhenVisible({ children, margin = '300px' }: { children: ReactNode; margin?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: margin })
    io.observe(ref.current!)
    return () => io.disconnect()
  }, [margin])
  return <div ref={ref} className="when-visible">{on && children}</div>
}
