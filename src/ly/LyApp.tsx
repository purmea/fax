import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AnimatedThemeToggler } from '@/components/ui/animated-theme-toggler'
import Film from '@/components/Film'
import Intro, { Outro } from '@/sections/Intro'
import Presence from '@/sections/Presence'
import Place from '@/sections/Place'
import Elsewhere from '@/sections/Elsewhere'
import { useSmoothScroll } from '@/hooks/useSmoothScroll'
import { SiteProvider } from '@/site'
import { ly, lySite } from './config'
import FilmStrip from './FilmStrip'
import './ly.css'

// La page de LY : même structure que la page principale (clip en fond, entrée
// « click to enter » avec le son, profil Discord en direct, heure, liens, fin à
// l'envers), dans l'ambiance de son clip : noir et blanc, sous-titres en serif.

const KEY = 'ly:sound'
const wantsOff = () => { try { return localStorage.getItem(KEY) === 'off' } catch { return false } }
const remember = (v: string) => { try { localStorage.setItem(KEY, v) } catch { /* bloqué */ } }

/** Le son du clip de fond : coupé au départ (lecture auto obligatoire), il monte en fondu au clic. */
function useFilmSound() {
  const [on, setOn] = useState(false)
  const raf = useRef(0)
  const fade = (to: number, done?: () => void) => {
    const v = document.getElementById('film') as HTMLVideoElement | null
    if (!v) return
    cancelAnimationFrame(raf.current)
    const from = v.muted ? 0 : v.volume, t0 = performance.now()
    if (to > 0) { v.volume = 0; v.muted = false }
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 1400))
      v.volume = from + (to - from) * k * k * (3 - 2 * k)
      if (k < 1) raf.current = requestAnimationFrame(step); else done?.()
    }
    raf.current = requestAnimationFrame(step)
  }
  const play = () => {
    const v = document.getElementById('film') as HTMLVideoElement | null
    if (!v) return
    v.muted = false
    v.play().then(() => { setOn(true); fade(0.85) }).catch(() => { v.muted = true })
  }
  const stop = () => { setOn(false); fade(0, () => { const v = document.getElementById('film') as HTMLVideoElement | null; if (v) v.muted = true }) }
  return { on, play, stop }
}

function Gate({ onEnter }: { onEnter: () => void }) {
  // la classe « gated » est posée tout de suite : l'intro attend le clic pour faire monter les lettres
  const [open, setOpen] = useState(() => { const o = !wantsOff(); if (o) document.documentElement.classList.add('gated'); return o })
  useEffect(() => {
    // pas de défilement derrière l'écran d'entrée
    const block = (e: Event) => { if (open) { e.preventDefault(); e.stopPropagation() } }
    const o = { capture: true, passive: false }
    addEventListener('wheel', block, o); addEventListener('touchmove', block, o)
    return () => { removeEventListener('wheel', block, o); removeEventListener('touchmove', block, o) }
  }, [open])
  const enter = () => {
    setOpen(false)
    document.documentElement.classList.remove('gated')
    dispatchEvent(new Event('x_x:enter'))
    onEnter()
  }
  return (
    <AnimatePresence>
      {open && (
        <motion.button type="button" className="gate ly-gate" onClick={enter} autoFocus aria-label="Enter with sound"
          exit={{ opacity: 0 }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}>
          <span className="gate__name">{ly.name}</span>
          <span className="gate__hint">{matchMedia('(pointer: coarse)').matches ? 'tap' : 'click'} to enter</span>
        </motion.button>
      )}
    </AnimatePresence>
  )
}

/** La phrase en grand, qui s'allume mot par mot quand on la fait défiler. */
function Interlude({ text }: { text: string }) {
  const box = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    const el = box.current!
    const words = [...el.querySelectorAll('span')]
    const on = () => {
      const r = el.getBoundingClientRect()
      const p = Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.45)))
      words.forEach((w, i) => { w.style.opacity = String(0.16 + 0.84 * Math.min(1, Math.max(0, p * words.length - i))) })
    }
    on()
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [text])
  return (
    <section className="chapter ly-interlude" aria-label={text}>
      <p ref={box} aria-hidden="true">{text.split(' ').map((w, i) => <span key={i}>{w} </span>)}</p>
    </section>
  )
}

function useDark() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  useEffect(() => {
    const o = new MutationObserver(() => setDark(document.documentElement.classList.contains('dark')))
    o.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => o.disconnect()
  }, [])
  return dark
}

export default function LyApp() {
  const dark = useDark()
  useSmoothScroll()
  useEffect(() => { document.title = ly.name; document.documentElement.classList.add('is-ly') }, [])
  const sound = useFilmSound()

  return (
    <SiteProvider value={lySite}>
      <Film />
      <Gate onEnter={() => { sound.play(); remember('on') }} />

      <header className="top">
        <a href="#top" className="top__name">{ly.name}</a>
        <div className="top__right">
          <button type="button" className={`snd${sound.on ? ' is-on' : ''}`} aria-pressed={sound.on} aria-label={sound.on ? 'Mute sound' : 'Play sound'}
            onClick={() => { if (sound.on) { sound.stop(); remember('off') } else { sound.play(); remember('on') } }}>
            <span className="snd__bars" aria-hidden="true"><i /><i /><i /><i /></span>
          </button>
          <AnimatedThemeToggler className="top__theme" aria-label={dark ? 'Switch to light' : 'Switch to dark'} duration={700} />
        </div>
      </header>

      <main id="top">
        <Intro name={ly.name} tagline={ly.tagline} stretch={false} focus={ly.focus} />

        <section className="chapter" aria-labelledby="ly-h-presence">
          <h2 id="ly-h-presence" className="chapter__title">Right now</h2>
          <Presence />
        </section>

        <Interlude text={ly.interlude} />

        <FilmStrip />

        <section className="chapter" aria-labelledby="ly-h-place">
          <h2 id="ly-h-place" className="chapter__title">Where he is</h2>
          <Place dark={dark} />
        </section>

        <section className="chapter" aria-labelledby="ly-h-elsewhere">
          <h2 id="ly-h-elsewhere" className="chapter__title">Elsewhere</h2>
          <Elsewhere />
        </section>
      </main>

      <footer className="end">
        <Outro name={ly.name} stretch={false} focus={ly.focus}>
          <p className="end__fine ly-serif">{ly.tagline}</p>
          <a href="#top" className="end__top">Back to top</a>
        </Outro>
      </footer>
    </SiteProvider>
  )
}
