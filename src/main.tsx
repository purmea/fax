import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

// Deux pages sur le même site : la principale (/) et celle de LY (/ly).
// Chacune est chargée à part : /ly ne charge ni la musique ni le reste de la page principale.
// (window.__SITE sert aux aperçus où l'adresse ne peut pas changer.)
const site = (window as unknown as { __SITE?: string }).__SITE
  ?? (location.pathname.replace(/\/+$/, '').toLowerCase().endsWith('/ly') ? 'ly' : 'main')
const Page = site === 'ly' ? lazy(() => import('./ly/LyApp')) : lazy(() => import('./App'))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={null}>
      <Page />
    </Suspense>
  </StrictMode>,
)
