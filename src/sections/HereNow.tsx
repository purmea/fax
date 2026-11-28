import { AnimatePresence, motion } from 'motion/react'
import { useVisitors } from '@/hooks/useVisitors'

// « Here now » : combien de personnes regardent le site en ce moment, en direct.
// Un point par visiteur (le tien est entouré) ; ils apparaissent et disparaissent
// quand quelqu'un arrive ou s'en va.
export default function HereNow() {
  const v = useVisitors()
  if (v.kind !== 'live') return null
  const n = v.list.length
  const others = n - 1
  return (
    <section className="chapter here" aria-labelledby="h-here" aria-live="polite">
      <h2 id="h-here" className="sr-only">Here now</h2>
      <p className="here__count">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={n} className="here__n" initial={{ y: '40%', opacity: 0, filter: 'blur(8px)' }} animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }} exit={{ y: '-40%', opacity: 0, filter: 'blur(8px)' }} transition={{ type: 'spring', stiffness: 220, damping: 26 }}>{n}</motion.span>
        </AnimatePresence>
        <span className="here__label">{n === 1 ? 'person here right now.' : 'people here right now.'}</span>
      </p>
      <ul className="here__dots" aria-hidden="true">
        <AnimatePresence initial={false}>
          {v.list.slice(0, 60).map((x) => (
            <motion.li key={x.id} layout className={x.me ? 'is-me' : ''} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }} />
          ))}
        </AnimatePresence>
      </ul>
      <p className="here__note">{others === 0 ? 'Just you for now.' : `You and ${others} other${others > 1 ? 's' : ''}.`}</p>
    </section>
  )
}
