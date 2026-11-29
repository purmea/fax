import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AnimatedThemeToggler } from '@/components/ui/animated-theme-toggler'
import { useGrain } from '@/components/Film'
import Intro, { Outro } from '@/sections/Intro'
import { useSmoothScroll } from '@/hooks/useSmoothScroll'
import { assetUrl, avatarUrl, memberSince, useLanyard, type Activity, type Presence } from '@/hooks/useLanyard'
import { clock, useNow } from '@/hooks/useNow'
import saved from '@/data/presence-ly.json'
import { ly } from './config'
import './ly.css'

// La page de LY : même style que le site (lettres découpées, grain, Archivo),
// mais tout le contenu vient de son Discord en direct :
//  - fond : sa photo de profil en grand, qui dérive doucement ;
//  - son profil, centré, avec sa décoration d'avatar et ses badges ;
//  - ce qu'il fait en ce moment (jeu, Spotify), avec le temps qui défile ;
//  - depuis quand il est sur Discord ;
//  - ses liens, puis la fin : LY à l'envers.

const STATUS = { online: 'Online', idle: 'Away', dnd: 'Busy', offline: 'Offline' } as const
const VERB: Record<number, string> = { 0: 'Playing', 1: 'Streaming', 2: 'Listening to', 3: 'Watching', 5: 'Competing in' }
const BADGES: [number, string, string][] = [
  [1 << 6, 'HypeSquad Bravery', 'https://cdn.discordapp.com/badge-icons/8a88d63823d8a71cd5e390baa45efa02.png'],
  [1 << 7, 'HypeSquad Brilliance', ly.brilliance],
  [1 << 8, 'HypeSquad Balance', 'https://cdn.discordapp.com/badge-icons/3aa41de486fa12454c3761e8e223442e.png'],
  [1 << 22, 'Active Developer', 'https://cdn.discordapp.com/badge-icons/6bdc42827a38498929a4920da12695d9.png'],
]
const swap = { initial: { opacity: 0, y: 10, filter: 'blur(8px)' }, animate: { opacity: 1, y: 0, filter: 'blur(0px)' }, exit: { opacity: 0, y: -10, filter: 'blur(8px)' }, transition: { type: 'spring', stiffness: 220, damping: 26 } } as const

type User = Presence['discord_user'] & { avatar_decoration_data?: { asset: string } | null }

function useDark() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  useEffect(() => {
    const o = new MutationObserver(() => setDark(document.documentElement.classList.contains('dark')))
    o.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => o.disconnect()
  }, [])
  return dark
}

/** Le fond : sa photo de profil en très grand, floutée et qui dérive lentement, avec le grain du site. */
function AvatarFilm({ src }: { src: string }) {
  useGrain()
  return (
    <>
      <div className="ly-film" aria-hidden="true"><img src={src} alt="" onError={(e) => { e.currentTarget.src = ly.avatar }} /></div>
      <div className="film-grain" aria-hidden="true" />
      <div className="film-veil" aria-hidden="true" />
    </>
  )
}

function Avatar({ u, size }: { u: User; size: number }) {
  const [src, setSrc] = useState(() => avatarUrl(u, 512))
  const deco = u.avatar_decoration_data?.asset
  return (
    <div className="ly-avatar" style={{ width: size, height: size }}>
      <img className="ly-avatar__img" src={src} alt={`${u.global_name || u.username}'s avatar`} onError={() => setSrc(ly.avatar)} />
      {deco && <img className="ly-avatar__deco" src={`https://cdn.discordapp.com/avatar-decoration-presets/${deco}.png?size=240&passthrough=true`} alt="" onError={(e) => { e.currentTarget.src = ly.decoration }} />}
    </div>
  )
}

/** Ce qu'il fait en ce moment : jeu, Spotify… en grand, avec le temps qui défile. */
function Doing({ p, now }: { p: Presence; now: number }) {
  const games = p.activities.filter((a) => a.type !== 4 && a.type !== 2)
  if (p.listening_to_spotify && p.spotify) {
    const s = p.spotify, total = s.timestamps.end - s.timestamps.start, done = Math.min(total, now - s.timestamps.start)
    return (
      <motion.a key={s.track_id} {...swap} className="ly-doing ly-doing--music" href={`https://open.spotify.com/track/${s.track_id}`} target="_blank" rel="noreferrer">
        <img className="ly-doing__art" src={s.album_art_url} alt={`${s.album} cover`} />
        <div className="ly-doing__text">
          <p className="ly-label">Listening to</p>
          <p className="ly-doing__name">{s.song}</p>
          <p className="ly-doing__sub">{s.artist.replace(/;/g, ',')}</p>
          <div className="ly-bar"><i style={{ transform: `scaleX(${total ? done / total : 0})` }} /></div>
          <p className="ly-doing__time"><span>{clock(done)}</span><span>{clock(total)}</span></p>
        </div>
      </motion.a>
    )
  }
  const a: Activity | undefined = games[0]
  if (!a) {
    return <motion.p key="none" {...swap} className="ly-doing__idle">Nothing going on right now.</motion.p>
  }
  const img = assetUrl(a)
  return (
    <motion.div key={`${a.name}-${a.timestamps?.start ?? ''}`} {...swap} className="ly-doing">
      {img && <img className="ly-doing__art" src={img} alt={a.assets?.large_text || a.name} />}
      <div className="ly-doing__text">
        <p className="ly-label">{VERB[a.type] ?? 'On'}</p>
        <p className="ly-doing__name">{a.name}</p>
        {(a.details || a.state) && <p className="ly-doing__sub">{[a.details, a.state].filter(Boolean).join(' · ')}</p>}
        {a.timestamps?.start && <p className="ly-doing__for">for <strong>{clock(now - a.timestamps.start)}</strong></p>}
      </div>
    </motion.div>
  )
}

export default function LyApp() {
  const dark = useDark()
  useSmoothScroll()
  useEffect(() => { document.title = ly.name }, [])
  const state = useLanyard(ly.discordId, saved as unknown as Presence)
  const now = useNow(1000)
  const [copied, setCopied] = useState(false)

  const p = state.kind === 'live' ? state.data : (saved as unknown as Presence)
  const u = p.discord_user as User
  const name = u.global_name || u.display_name || u.username
  const custom = p.activities.find((a) => a.type === 4)
  const tag = u.primary_guild?.identity_enabled !== false && u.primary_guild?.tag ? u.primary_guild : null
  const badges = BADGES.filter(([bit]) => ((u.public_flags ?? 0) & bit) === bit)
  const joined = memberSince(u.id)
  const months = Math.floor((now - joined.getTime()) / (30.44 * 864e5))
  const since = joined.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const copy = async () => { try { await navigator.clipboard.writeText(u.username); setCopied(true); setTimeout(() => setCopied(false), 1600) } catch { /* refusé */ } }
  const links = [{ label: 'Discord', href: `https://discord.com/users/${u.id}`, handle: u.username }, ...ly.links]

  return (
    <div className="ly" style={{ ['--accent' as string]: ly.accent }}>
      <AvatarFilm src={avatarUrl(u, 1024)} />

      <header className="top">
        <a href="#top" className="top__name">{ly.name}</a>
        <div className="top__right">
          <AnimatedThemeToggler className="top__theme" aria-label={dark ? 'Switch to light' : 'Switch to dark'} duration={700} />
        </div>
      </header>

      <main id="top">
        <Intro name={ly.name} tagline={custom?.state || `@${u.username}`} stretch={false} />

        {/* Le profil, centré */}
        <section className="chapter ly-card" aria-label="Discord profile">
          <Avatar key={u.avatar ?? 'none'} u={u} size={168} />
          <h2 className="ly-name">{name}</h2>
          <p className="ly-handle">
            <span>@{u.username}</span>
            {tag && <span className="ly-tag">{tag.badge && tag.identity_guild_id && <img src={`https://cdn.discordapp.com/guild-tag-badges/${tag.identity_guild_id}/${tag.badge}.png?size=32`} alt="" onError={(e) => { e.currentTarget.src = ly.tag }} />}{tag.tag}</span>}
            {badges.map(([bit, label, src]) => <img key={bit} className="ly-badge" src={src} alt={label} title={label} />)}
          </p>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={p.discord_status} {...swap} className={`ly-status ly-status--${p.discord_status}`}>{STATUS[p.discord_status]}<span>.</span></motion.p>
          </AnimatePresence>
          <div className="ly-actions">
            <a className="ly-btn ly-btn--main" href={`https://discord.com/users/${u.id}`} target="_blank" rel="noreferrer">Message</a>
            <button type="button" className="ly-btn" onClick={copy}>{copied ? 'Copied' : 'Copy username'}</button>
          </div>
        </section>

        {/* Ce qu'il fait en ce moment */}
        <section className="chapter ly-now" aria-labelledby="ly-now">
          <h2 id="ly-now" className="chapter__title">Right now</h2>
          <div aria-live="polite"><AnimatePresence mode="wait" initial={false}><Doing p={p} now={now} /></AnimatePresence></div>
        </section>

        {/* Depuis quand */}
        <section className="chapter ly-since" aria-label={`On Discord since ${since}`}>
          <p className="ly-label">On Discord since</p>
          <p className="ly-since__date">{since}</p>
          <p className="ly-since__sub">{Math.floor(months / 12) > 0 && `${Math.floor(months / 12)} year${months >= 24 ? 's' : ''}, `}{months % 12} month{months % 12 === 1 ? '' : 's'}.</p>
        </section>

        {/* Ses liens */}
        <section className="chapter" aria-labelledby="ly-links">
          <h2 id="ly-links" className="chapter__title">Find him</h2>
          <ul className="ly-links">
            {links.map((l) => (
              <li key={l.label}><a href={l.href} target="_blank" rel="noreferrer"><span>{l.label}</span><small>{l.handle}</small><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" /></svg></a></li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="end">
        <Outro name={ly.name} stretch={false}>
          <p className="end__fine">{ly.name}</p>
          <a href="#top" className="end__top">Back to top</a>
        </Outro>
      </footer>
    </div>
  )
}
