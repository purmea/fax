import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useSite } from '@/site'
import { FLAG_BADGES, assetUrl, avatarUrl, memberSince, useLanyard, type Activity, type Presence as P } from '@/hooks/useLanyard'
import { clock, useNow } from '@/hooks/useNow'
import ClipText from '@/components/ClipText'
import glyphs from '@/data/glyphs.json'

// Mon profil Discord, en direct, en une ligne épurée : photo et pastille de
// statut, nom en grand avec les badges, puis statut · pseudo · date d'arrivée.
// En dessous, seulement s'il y en a : statut perso, activité (Spotify, jeu), liens.
// Lanyard (WebSocket) met tout à jour à la seconde ; le fichier presence.json
// sert d'affichage immédiat avant la connexion (et dans les aperçus hors ligne).

const STATUS = {
  online: { label: 'Online', big: 'Online.' },
  idle: { label: 'Idle', big: 'Away.' },
  dnd: { label: 'Do Not Disturb', big: 'Busy.' },
  offline: { label: 'Offline', big: 'Offline.' },
} as const

const VERB: Record<number, string> = { 0: 'Playing', 1: 'Streaming', 2: 'Listening to', 3: 'Watching', 5: 'Competing in' }
const swap = { initial: { opacity: 0, filter: 'blur(6px)', y: 6 }, animate: { opacity: 1, filter: 'blur(0px)', y: 0 }, exit: { opacity: 0, filter: 'blur(6px)', y: -6 }, transition: { type: 'spring', stiffness: 260, damping: 28 } } as const

function Avatar({ u, status }: { u: P['discord_user']; status: P['discord_status'] }) {
  const site = useSite()
  const [src, setSrc] = useState(() => avatarUrl(u, 256))
  const deco = (u as { avatar_decoration_data?: { asset: string } | null }).avatar_decoration_data?.asset
  return (
    <div className="dc-avatar">
      <img src={src} alt={`${u.global_name || u.username}'s avatar`} onError={() => setSrc(site.profile.avatarFallback)} />
      {/* décoration d'avatar Discord (cadre animé), si la personne en a une */}
      {deco && <img className="dc-deco" src={`https://cdn.discordapp.com/avatar-decoration-presets/${deco}.png?size=240&passthrough=true`} alt="" onError={(e) => { if (site.profile.decorationFallback) e.currentTarget.src = site.profile.decorationFallback }} />}
      <span className={`dc-status dc-status--${status}`} title={STATUS[status].label} aria-label={STATUS[status].label} />
    </div>
  )
}

function Spotify({ s, now }: { s: NonNullable<P['spotify']>; now: number }) {
  const total = s.timestamps.end - s.timestamps.start
  const done = Math.min(total, now - s.timestamps.start)
  return (
    <motion.a layout {...swap} className="dc-act" href={`https://open.spotify.com/track/${s.track_id}`} target="_blank" rel="noreferrer">
      <img src={s.album_art_url} alt={`${s.album} cover`} className="dc-act__art" />
      <div className="dc-act__text">
        <strong>{s.song}</strong>
        <span>{s.artist.replace(/;/g, ',')}</span>
        <div className="dc-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label="Track progress"><i style={{ transform: `scaleX(${total ? done / total : 0})` }} /></div>
        <div className="dc-act__times"><span>{clock(done)}</span><span>{clock(total)}</span></div>
      </div>
    </motion.a>
  )
}

function Game({ a, now }: { a: Activity; now: number }) {
  const img = assetUrl(a)
  return (
    <motion.div layout {...swap} className="dc-act">
      {img ? <img src={img} alt={a.assets?.large_text || a.name} className="dc-act__art" /> : <span className="dc-act__art dc-act__art--blank">{a.name.slice(0, 2)}</span>}
      <div className="dc-act__text">
        <strong>{a.name}</strong>
        {a.details && <span>{a.details}</span>}
        {a.state && <span>{a.state}</span>}
        {a.timestamps?.start && <span className="dc-act__elapsed">{clock(now - a.timestamps.start)} elapsed</span>}
      </div>
    </motion.div>
  )
}

function Setup() {
  return (
    <div className="dc-card dc-card--setup">
      <h3 className="dc-name">Connect your account.</h3>
      <ol className="steps">
        <li>Join the Lanyard server with your account: <a href="https://discord.gg/lanyard" target="_blank" rel="noreferrer">discord.gg/lanyard</a></li>
        <li>In Discord, turn on Developer Mode, then right-click your name and choose “Copy User ID”.</li>
        <li>Paste the ID into <code>src/config.ts</code>, field <code>discordId</code>.</li>
      </ol>
    </div>
  )
}

export default function Presence() {
  const site = useSite()
  const state = useLanyard(site.discordId, site.saved)
  const now = useNow(1000)
  const [copied, setCopied] = useState(false)
  const [hot, setHot] = useState(false)

  if (state.kind === 'setup') return <Setup />
  if (state.kind !== 'live') {
    return (
      <div className="dc-card" aria-busy={state.kind === 'loading'}>
        <div className="skel skel--avatar" /><div className="skel skel--name" />
        <p className="dc-muted">{state.kind === 'error' ? state.message : 'Connecting to Discord…'}</p>
      </div>
    )
  }

  const p = state.data
  const u = p.discord_user
  const { profile } = site
  const custom = p.activities.find((a) => a.type === 4)
  const games = p.activities.filter((a) => a.type !== 4 && a.type !== 2)
  const flags = site.profile.hideFlags ? [] : FLAG_BADGES.filter(([bit]) => ((u.public_flags ?? 0) & bit) === bit)
  const tag = u.primary_guild?.identity_enabled !== false && u.primary_guild?.tag ? u.primary_guild : null
  const joined = memberSince(u.id)
  const since = joined.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
  const years = Math.floor((Date.now() - joined.getTime()) / (365.25 * 864e5))
  const devices = [
    p.active_on_discord_desktop && { k: 'desktop', label: 'Desktop', d: 'M3 5h18v11H3zM8 20h8M12 16v4' },
    p.active_on_discord_mobile && { k: 'mobile', label: 'Mobile', d: 'M7 2.5h10v19H7zM11 18.5h2' },
    p.active_on_discord_web && { k: 'web', label: 'Web', d: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.7 3.5 5.7 3.5 9s-1 6.3-3.5 9c-2.5-2.7-3.5-5.7-3.5-9s1-6.3 3.5-9z' },
  ].filter(Boolean) as { k: string; label: string; d: string }[]
  const doing = (p.listening_to_spotify && p.spotify) || games.length > 0
  const copy = async () => {
    try { await navigator.clipboard.writeText(u.username); setCopied(true); setTimeout(() => setCopied(false), 1600) } catch { /* presse-papiers refusé */ }
  }

  const name = u.global_name || u.display_name || u.username
  // le nom en contours de la police (clip dedans au survol), si toutes ses lettres y sont
  const drawable = [...name].every((c) => c in glyphs.glyphs)
  const badges = [
    ...flags.map(([bit, label]) => <span key={bit} className="pf__badge pf__badge--flag" title={label}>{label.slice(0, 1)}</span>),
    ...profile.badges.map((b) => <span key={b.label} className="pf__badge" title={b.label}><img src={b.image} alt={b.label} /></span>),
  ]

  return (
    <article className={`pf pf--${p.discord_status}`} aria-label="Discord profile" onPointerEnter={() => setHot(true)} onPointerLeave={() => setHot(false)}>
      <div className="pf__head">
        {/* key : nouvelle photo sur Discord → l'image se recharge (sinon elle garde la première affichée) */}
        <Avatar key={u.avatar ?? 'none'} u={u} status={p.discord_status} />

        <div className="pf__id">
          <h3 className="pf__name">
            {drawable ? <span className="pf__nm"><ClipText text={name} active={hot} /></span> : <span>{name}</span>}
            {badges.length > 0 && <span className="pf__badges" aria-label="Badges">{badges}</span>}
          </h3>
          <p className="pf__meta" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={p.discord_status} {...swap} className={`pf__pill pf__status pf__status--${p.discord_status}`}><i />{STATUS[p.discord_status].label}</motion.span>
            </AnimatePresence>
            <span className="pf__pill">@{u.username}</span>
            {profile.pronouns && <span className="pf__pill">{profile.pronouns}</span>}
            {tag && (
              <span className="pf__pill pf__tag" title="Server tag">
                {tag.badge && tag.identity_guild_id && <img src={`https://cdn.discordapp.com/guild-tag-badges/${tag.identity_guild_id}/${tag.badge}.png?size=32`} alt="" />}
                {tag.tag}
              </span>
            )}
            <span className="pf__pill" title={`Joined ${since}`}>{years >= 1 ? `${years} year${years > 1 ? 's' : ''} on Discord` : `since ${since}`}</span>
            {p.discord_status !== 'offline' && devices.length > 0 && (
              <span className="pf__pill pf__dev">
                {devices.map((x) => <svg key={x.k} viewBox="0 0 24 24" role="img" aria-label={`On ${x.label}`}><title>{`On ${x.label}`}</title><path d={x.d} /></svg>)}
              </span>
            )}
          </p>
          <AnimatePresence initial={false}>
            {custom?.state && (
              <motion.p key={custom.state} {...swap} className="pf__note">
                {custom.emoji && !custom.emoji.id && <span>{custom.emoji.name} </span>}{custom.state}
              </motion.p>
            )}
          </AnimatePresence>
          {profile.bio && <p className="pf__bio">{profile.bio}</p>}
        </div>

        <div className="pf__actions">
          <a className="pf__btn pf__btn--main" href={`https://discord.com/users/${u.id}`} target="_blank" rel="noreferrer">Message</a>
          <button type="button" className="pf__btn" onClick={copy} aria-label="Copy username">
            {copied
              ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" /></svg>
              : <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5" /><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" /></svg>}
          </button>
          {site.discordInvite && <a className="pf__btn" href={site.discordInvite} target="_blank" rel="noreferrer">Server</a>}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {doing && (
          <motion.div key="act" {...swap} className="pf__now">
            <p className="pf__label">{p.listening_to_spotify ? 'Listening to Spotify' : `${VERB[games[0]?.type] ?? 'On'} ${games[0]?.name}`}</p>
            <motion.div layout className="dc-acts">
              <AnimatePresence mode="popLayout" initial={false}>
                {p.listening_to_spotify && p.spotify && <Spotify key={p.spotify.track_id} s={p.spotify} now={now} />}
                {games.map((a) => <Game key={`${a.name}-${a.timestamps?.start ?? ''}`} a={a} now={now} />)}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </article>
  )
}
