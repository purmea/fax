import { config } from '@/config'

// L'index des liens : une ligne énorme par compte, séparées par des traits fins.
// Au survol, les lettres se remplissent d'une image du clip (background-clip: text)
// qui glisse doucement, et une flèche apparaît.
export default function Elsewhere() {
  const links = [
    ...(config.discordId ? [{ label: 'Discord', href: `https://discord.com/users/${config.discordId}`, handle: 'profile' }] : []),
    ...config.links,
  ]
  if (!links.length) return null
  return (
    <ul className="ix" style={{ ['--frame' as string]: `url(${import.meta.env.BASE_URL}frame.jpg)` }}>
      {links.map((l, i) => (
        <li key={l.label}>
          <a href={l.href} target="_blank" rel="noreferrer" className="ix__row">
            <span className="ix__num">{String(i + 1).padStart(2, '0')}</span>
            <span className="ix__label" data-text={l.label}>{l.label}</span>
            <span className="ix__handle">{l.handle}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" /></svg></span>
          </a>
        </li>
      ))}
    </ul>
  )
}
