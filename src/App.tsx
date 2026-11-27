import { useEffect, useState } from 'react'
import { AnimatedThemeToggler } from '@/components/ui/animated-theme-toggler'
import { SmoothCursor } from '@/components/ui/smooth-cursor'
import Film from '@/components/Film'
import Intro from '@/sections/Intro'
import Presence from '@/sections/Presence'
import Coin from '@/sections/Coin'
import Stack from '@/sections/Stack'
import Place from '@/sections/Place'
import { config } from '@/config'

function useDark() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  useEffect(() => {
    const o = new MutationObserver(() => setDark(document.documentElement.classList.contains('dark')))
    o.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => o.disconnect()
  }, [])
  return dark
}

function useFinePointer() {
  const [fine] = useState(() => matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches)
  return fine
}

export default function App() {
  const dark = useDark()
  const fine = useFinePointer()
  return (
    <>
      <Film />
      {fine && <SmoothCursor />}

      <header className="top">
        <a href="#top" className="top__name">{config.name}</a>
        <AnimatedThemeToggler className="top__theme" aria-label={dark ? 'Passer en clair' : 'Passer en sombre'} duration={700} />
      </header>

      <main id="top">
        <Intro />

        <section className="chapter" aria-labelledby="h-presence">
          <h2 id="h-presence" className="chapter__title">Là, maintenant</h2>
          <Presence />
        </section>

        <section className="chapter" aria-labelledby="h-coin">
          <h2 id="h-coin" className="chapter__title">Les cours</h2>
          <Coin />
        </section>

        <section className="chapter" aria-labelledby="h-stack">
          <h2 id="h-stack" className="chapter__title">Ce que j’écris</h2>
          <Stack dark={dark} />
        </section>

        <section className="chapter" aria-labelledby="h-place">
          <h2 id="h-place" className="chapter__title">D’où j’écris</h2>
          <Place dark={dark} />
        </section>
      </main>

      <footer className="end">
        <p className="end__word" aria-hidden="true">{config.name}</p>
        {config.links.length > 0 && <nav className="end__links" aria-label="Ailleurs">
          {config.links.map((l) => (
            <a key={l.label} href={l.href} target="_blank" rel="noreferrer"><span>{l.label}</span><small>{l.handle}</small></a>
          ))}
        </nav>}
        <p className="end__fine">© {new Date().getFullYear()} {config.name}</p>
      </footer>
    </>
  )
}
