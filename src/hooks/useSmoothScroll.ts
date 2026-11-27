import { useEffect } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

// Défilement amorti (Lenis) : la molette et le pavé tactile glissent au lieu
// de sauter, et les plongées de l'intro et de la fin suivent en douceur.
// Sur téléphone, le défilement natif reste (il est déjà fluide).
// Désactivé si le visiteur demande moins d'animations.
export function useSmoothScroll() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lenis = new Lenis({ lerp: 0.08, wheelMultiplier: 0.9, anchors: true, autoRaf: true })
    return () => lenis.destroy()
  }, [])
}
