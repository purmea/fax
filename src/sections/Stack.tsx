import { useMemo } from 'react'
import { IconCloud } from '@/components/ui/icon-cloud'
import { config } from '@/config'

// Tes langages : un nuage d'icônes en 3D qu'on peut faire tourner (Magic UI),
// et la liste en grand à côté.
export default function Stack({ dark }: { dark: boolean }) {
  // Icônes dessinées dans la couleur du texte (lisibles dans les deux thèmes).
  // (useMemo : le nuage recharge ses icônes à chaque nouveau tableau.)
  const icons = useMemo(() => [...config.languages.map((l) => l.icon), ...config.stack].map((i) => (
    <svg key={i.slug} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="100" height="100" fill={dark ? '#f3f0ea' : '#0d0d0e'}><path d={i.path} /></svg>
  )), [dark])
  return (
    <div className="stack">
      <div className="stack__cloud"><IconCloud key={String(dark)} icons={icons} showControl={false} /></div>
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
