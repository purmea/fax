import { useEffect, useRef, useState } from 'react'
import { config } from '@/config'

// La musique du site (config.audio) : en boucle, montée et descente du volume en
// fondu. Les navigateurs interdisent le son avant un geste, donc elle démarre au
// premier clic ou à la première touche, sauf si le visiteur l'a coupée avant
// (choix gardé dans localStorage). Le bouton reste caché si le fichier manque.

const KEY = 'x_x:sound'
const FADE_MS = 1200
const read = () => { try { return localStorage.getItem(KEY) } catch { return null } }
const save = (v: string) => { try { localStorage.setItem(KEY, v) } catch { /* stockage bloqué */ } }

export default function Sound() {
  const audio = useRef<HTMLAudioElement | null>(null)
  const raf = useRef(0)
  const [ready, setReady] = useState(false)
  const [on, setOn] = useState(false)

  const fade = (to: number, done?: () => void) => {
    const a = audio.current!
    cancelAnimationFrame(raf.current)
    const from = a.volume, t0 = performance.now()
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / FADE_MS)
      a.volume = from + (to - from) * k * k * (3 - 2 * k)
      if (k < 1) raf.current = requestAnimationFrame(step); else done?.()
    }
    raf.current = requestAnimationFrame(step)
  }
  const play = () => {
    const a = audio.current
    if (!a) return
    a.volume = 0
    a.play().then(() => { setOn(true); fade(config.volume) }).catch(() => {})
  }
  const stop = () => { setOn(false); fade(0, () => audio.current?.pause()) }

  useEffect(() => {
    if (!config.audio) return
    const a = new Audio(config.audio)
    a.loop = true; a.preload = 'auto'; a.volume = 0
    audio.current = a
    a.addEventListener('canplay', () => setReady(true), { once: true })
    a.addEventListener('error', () => setReady(false))

    // Premier geste du visiteur : on lance (sauf s'il avait coupé).
    const first = (e: Event) => {
      off()
      if ((e.target as Element | null)?.closest?.('.snd')) return // le bouton gère lui-même
      if (read() !== 'off') play()
    }
    const evs = ['pointerdown', 'keydown', 'touchend'] as const
    const off = () => evs.forEach((n) => removeEventListener(n, first, true))
    evs.forEach((n) => addEventListener(n, first, true))
    // Onglet caché : on coupe ; retour : on reprend si c'était allumé.
    const vis = () => { if (document.hidden) a.pause(); else if (!a.paused || a.volume > 0) a.play().catch(() => {}) }
    document.addEventListener('visibilitychange', vis)
    return () => { off(); document.removeEventListener('visibilitychange', vis); cancelAnimationFrame(raf.current); a.pause(); a.src = '' }
  }, [])

  if (!config.audio || !ready) return null
  return (
    <button type="button" className={`snd${on ? ' is-on' : ''}`} aria-pressed={on} aria-label={on ? 'Mute sound' : 'Play sound'} title={on ? 'Mute sound' : 'Play sound'}
      onClick={() => { if (on) { stop(); save('off') } else { play(); save('on') } }}>
      <span className="snd__bars" aria-hidden="true"><i /><i /><i /><i /></span>
    </button>
  )
}
