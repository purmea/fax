import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { config } from '@/config'
import { player } from '@/audio'
import { usePlayer } from '@/components/Sound'

// L'écran d'entrée, seulement si le navigateur a refusé de lancer la musique
// tout seul : un clic (ou une touche) et le son démarre avec l'intro.
export default function Gate() {
  const { gate } = usePlayer()
  // Pas de défilement derrière l'écran d'entrée.
  useEffect(() => {
    if (!gate) return
    const block = (e: Event) => { e.preventDefault(); e.stopPropagation() }
    const keys = (e: KeyboardEvent) => { if ([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'End', 'Home'].includes(e.key)) block(e) }
    const o = { capture: true, passive: false }
    addEventListener('wheel', block, o); addEventListener('touchmove', block, o); addEventListener('keydown', keys, o)
    return () => { removeEventListener('wheel', block, o); removeEventListener('touchmove', block, o); removeEventListener('keydown', keys, o) }
  }, [gate])
  return (
    <AnimatePresence>
      {gate && (
        <motion.button
          type="button" data-sound className="gate" onClick={player.enter} autoFocus
          initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          aria-label="Enter the site with sound"
        >
          <span className="gate__name">{config.name}</span>
          <span className="gate__hint"><span className="snd__bars is-live" aria-hidden="true"><i /><i /><i /><i /></span>{matchMedia('(pointer: coarse)').matches ? 'tap' : 'click'} to enter</span>
        </motion.button>
      )}
    </AnimatePresence>
  )
}
