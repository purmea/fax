import { useEffect, useState } from 'react'
import { AnimatedThemeToggler } from '@/components/ui/animated-theme-toggler'
import Sound from '@/components/Sound'
import Gate from '@/components/Gate'
import { SmoothCursor } from '@/components/ui/smooth-cursor'
import Film from '@/components/Film'
import Intro, { Outro } from '@/sections/Intro'
import Presence from '@/sections/Presence'
import Stack from '@/sections/Stack'
import NowPlaying from '@/sections/NowPlaying'
import Place from '@/sections/Place'
import { config } from '@/config'
import { useSmoothScroll } from '@/hooks/useSmoothScroll'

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
  useSmoothScroll()
  return (
    <>
      <Film />
      <Gate />
      {fine && <SmoothCursor />}

      <header className="top">
        <a href="#top" className="top__name">{config.name}</a>
        <div className="top__right">
          <Sound />
          <AnimatedThemeToggler className="top__theme" aria-label={dark ? 'Switch to light' : 'Switch to dark'} duration={700} />
        </div>
      </header>

      <main id="top">
        <Intro />

        <section className="chapter" aria-labelledby="h-presence">
          <h2 id="h-presence" className="chapter__title">Right now</h2>
          <Presence />
        </section>

        {config.audio && (
          <section className="chapter" aria-labelledby="h-np">
            <h2 id="h-np" className="chapter__title">Now playing</h2>
            <NowPlaying />
          </section>
        )}

        <section className="chapter" aria-labelledby="h-stack">
          <h2 id="h-stack" className="chapter__title">What I write</h2>
          <Stack dark={dark} />
        </section>

        <section className="chapter" aria-labelledby="h-place">
          <h2 id="h-place" className="chapter__title">Where I write from</h2>
          <Place dark={dark} />
        </section>
      </main>

      <footer className="end">
        {/* La fin : l'intro à l'envers, on recule hors du film jusqu'au nom. */}
        <Outro>
          <p className="end__fine">© {new Date().getFullYear()} {config.name}</p>
          {config.links.length > 0 && <nav className="end__links" aria-label="Elsewhere">
            {config.links.map((l) => (
              <a key={l.label} href={l.href} target="_blank" rel="noreferrer"><span>{l.label}</span><small>{l.handle}</small></a>
            ))}
          </nav>}
          <a href="#top" className="end__top">Back to top</a>
        </Outro>
      </footer>
    </>
  )
}
