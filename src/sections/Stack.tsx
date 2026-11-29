import { useMemo } from 'react'
import { lazy, Suspense } from 'react'
import WhenVisible from '@/components/WhenVisible'
// chargé à part, seulement quand la section approche
const IconCloud = lazy(() => import('@/components/ui/icon-cloud').then((m) => ({ default: m.IconCloud })))
import { config } from '@/config'

// Tes langages : un nuage d'icônes en 3D qu'on peut faire tourner (Magic UI),
// et la liste en grand à côté.
export default function Stack({ dark }: { dark: boolean }) {
  // Icônes dessinées dans la couleur du texte (lisibles dans les deux thèmes).
  // (useMemo : le nuage recharge ses icônes à chaque nouveau tableau.)
  const icons = useMemo(() => [...config.languages.map((l) => l.icon), ...config.stack].map((i) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="100" height="100" fill="${dark ? '#f3f0ea' : '#0d0d0e'}"><path d="${i.path}"/></svg>`,
  ), [dark])
  return (
    <div className="stack">
      <div className="stack__cloud"><WhenVisible><Suspense fallback={null}><IconCloud key={String(dark)} icons={icons} showControl={false} /></Suspense></WhenVisible></div>
      <ol className="stack__list">
        {config.languages.map((l, i) => (
          <li key={l.name}>
            <span className="stack__rank">{i + 1}</span>
            <strong>{l.name}</strong>
            <span className="stack__note">{l.note}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
