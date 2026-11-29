import { useState } from 'react'
import { useSite } from '@/site'
import ClipText from '@/components/ClipText'

// L'index des liens : une ligne énorme par compte, séparées par des traits fins.
// Au survol, le clip joue à l'intérieur des lettres, le fond s'éclaire et une
// flèche apparaît.
export default function Elsewhere() {
  const site = useSite()
  const links = [
    ...(site.discordId ? [{ label: 'Discord', href: `https://discord.com/users/${site.discordId}`, handle: site.discordHandle }] : []),
    ...site.links,
  ]
  const [hot, setHot] = useState<number | null>(null)
  if (!links.length) return null
  return (
    <ul className="ix">
      {links.map((l, i) => (
        <li key={l.label}>
          <a href={l.href} target="_blank" rel="noreferrer" className="ix__row"
            onPointerEnter={() => setHot(i)} onPointerLeave={() => setHot((h) => (h === i ? null : h))}
            onFocus={() => setHot(i)} onBlur={() => setHot((h) => (h === i ? null : h))}>
            <span className="ix__num">{String(i + 1).padStart(2, '0')}</span>
            <span className="ix__label"><ClipText text={l.label} active={hot === i} /></span>
            <span className="ix__handle">{l.handle}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" /></svg></span>
          </a>
        </li>
      ))}
    </ul>
  )
}
