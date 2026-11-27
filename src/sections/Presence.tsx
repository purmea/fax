import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { config } from '@/config'
import { FLAG_BADGES, assetUrl, avatarUrl, memberSince, useLanyard, type Activity, type Presence as P } from '@/hooks/useLanyard'
import { clock, useNow } from '@/hooks/useNow'
import saved from '@/data/presence.json'

// Mon profil Discord, en direct, mis en page comme la colonne gauche du vrai
// profil Discord : photo et statut, bulle de statut perso, pseudo, badges, bio,
// date d'arrivée, activité en cours et comptes connectés.
// Lanyard (WebSocket) met tout à jour à la seconde ; le fichier presence.json
// sert d'affichage immédiat avant la connexion (et dans les aperçus hors ligne).

const STATUS = {
  online: { label: 'En ligne', big: 'En ligne.' },
  idle: { label: 'Absent', big: 'Absent.' },
  dnd: { label: 'Ne pas déranger', big: 'Occupé.' },
  offline: { label: 'Hors ligne', big: 'Hors ligne.' },
} as const

const VERB: Record<number, string> = { 0: 'Joue à', 1: 'En stream sur', 2: 'Écoute', 3: 'Regarde', 5: 'En compétition sur' }
const swap = { initial: { opacity: 0, filter: 'blur(6px)', y: 6 }, animate: { opacity: 1, filter: 'blur(0px)', y: 0 }, exit: { opacity: 0, filter: 'blur(6px)', y: -6 }, transition: { type: 'spring', stiffness: 260, damping: 28 } } as const

function Avatar({ u, status }: { u: P['discord_user']; status: P['discord_status'] }) {
  const [src, setSrc] = useState(() => avatarUrl(u, 256))
  return (
    <div className="dc-avatar">
      <img src={src} alt={`Photo de profil de ${u.global_name || u.username}`} onError={() => setSrc(config.profile.avatarFallback)} />
      <span className={`dc-status dc-status--${status}`} title={STATUS[status].label} aria-label={STATUS[status].label} />
    </div>
  )
}

function Spotify({ s, now }: { s: NonNullable<P['spotify']>; now: number }) {
  const total = s.timestamps.end - s.timestamps.start
  const done = Math.min(total, now - s.timestamps.start)
  return (
    <motion.a layout {...swap} className="dc-act" href={`https://open.spotify.com/track/${s.track_id}`} target="_blank" rel="noreferrer">
      <img src={s.album_art_url} alt={`Pochette de ${s.album}`} className="dc-act__art" />
      <div className="dc-act__text">
        <strong>{s.song}</strong>
        <span>{s.artist.replace(/;/g, ',')}</span>
        <div className="dc-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label="Avancement du morceau"><i style={{ transform: `scaleX(${total ? done / total : 0})` }} /></div>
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
        {a.timestamps?.start && <span className="dc-act__elapsed">{clock(now - a.timestamps.start)} écoulées</span>}
      </div>
    </motion.div>
  )
}

function Setup() {
  return (
    <div className="dc-card dc-card--setup">
      <h3 className="dc-name">Branche ton compte.</h3>
      <ol className="steps">
        <li>Rejoins le serveur Lanyard avec ton compte : <a href="https://discord.gg/lanyard" target="_blank" rel="noreferrer">discord.gg/lanyard</a></li>
        <li>Dans Discord, active le mode développeur, puis clic droit sur ton nom et « Copier l’identifiant ».</li>
        <li>Colle l’identifiant dans <code>src/config.ts</code>, champ <code>discordId</code>.</li>
      </ol>
    </div>
  )
}

export default function Presence() {
  const state = useLanyard(config.discordId, saved as unknown as P)
  const now = useNow(1000)
  const [copied, setCopied] = useState(false)

  if (state.kind === 'setup') return <Setup />
  if (state.kind !== 'live') {
    return (
      <div className="dc-card" aria-busy={state.kind === 'loading'}>
        <div className="skel skel--avatar" /><div className="skel skel--name" />
        <p className="dc-muted">{state.kind === 'error' ? state.message : 'Connexion à Discord…'}</p>
      </div>
    )
  }

  const p = state.data
  const u = p.discord_user
  const { profile } = config
  const custom = p.activities.find((a) => a.type === 4)
  const games = p.activities.filter((a) => a.type !== 4 && a.type !== 2)
  const flags = FLAG_BADGES.filter(([bit]) => ((u.public_flags ?? 0) & bit) === bit)
  const tag = u.primary_guild?.identity_enabled !== false && u.primary_guild?.tag ? u.primary_guild : null
  const since = memberSince(u.id).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
  const doing = (p.listening_to_spotify && p.spotify) || games.length > 0
  const copy = async () => {
    try { await navigator.clipboard.writeText(u.username); setCopied(true); setTimeout(() => setCopied(false), 1600) } catch { /* presse-papiers refusé */ }
  }

  return (
    <div className="dc">
      <article className="dc-card" aria-label="Profil Discord">
        <div className="dc-top">
          <Avatar u={u} status={p.discord_status} />
          <AnimatePresence initial={false}>
            {custom?.state && (
              <motion.p key={custom.state} {...swap} className="dc-bubble">
                {custom.emoji && !custom.emoji.id && <span>{custom.emoji.name} </span>}{custom.state}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <div className="dc-who">
          <h3 className="dc-name">{u.global_name || u.display_name || u.username}</h3>
          <div className="dc-line">
            <span>{u.username}</span>
            {profile.pronouns && <><span className="dc-sep">•</span><span>{profile.pronouns}</span></>}
            {tag && (
              <span className="dc-tag" title="Tag de serveur">
                {tag.badge && tag.identity_guild_id && <img src={`https://cdn.discordapp.com/guild-tag-badges/${tag.identity_guild_id}/${tag.badge}.png?size=32`} alt="" />}
                {tag.tag}
              </span>
            )}
            {(profile.badges.length > 0 || flags.length > 0) && (
              <span className="dc-badges" aria-label="Badges">
                {flags.map(([bit, label]) => <span key={bit} className="dc-badge dc-badge--flag" title={label}>{label.slice(0, 1)}</span>)}
                {profile.badges.map((b) => <span key={b.label} className="dc-badge" title={b.label}><img src={b.image} alt={b.label} /></span>)}
              </span>
            )}
          </div>
        </div>

        <div className="dc-actions">
          <a className="dc-btn dc-btn--main" href={`https://discord.com/users/${u.id}`} target="_blank" rel="noreferrer">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H8l-4 4z" /></svg>Message
          </a>
          <button type="button" className="dc-btn" onClick={copy}>{copied ? 'Pseudo copié' : 'Copier le pseudo'}</button>
          {config.discordInvite && <a className="dc-btn" href={config.discordInvite} target="_blank" rel="noreferrer">Mon serveur</a>}
        </div>

        {profile.bio && (
          <section className="dc-sec"><h4>Bio</h4><p>{profile.bio}</p></section>
        )}
        <section className="dc-sec"><h4>Membre depuis</h4><p>{since}</p></section>

        <AnimatePresence initial={false}>
          {doing && (
            <motion.section key="act" {...swap} className="dc-sec">
              <h4>{p.listening_to_spotify ? 'Écoute Spotify' : `${VERB[games[0]?.type] ?? 'Sur'} ${games[0]?.name}`}</h4>
              <motion.div layout className="dc-acts">
                <AnimatePresence mode="popLayout" initial={false}>
                  {p.listening_to_spotify && p.spotify && <Spotify key={p.spotify.track_id} s={p.spotify} now={now} />}
                  {games.map((a) => <Game key={`${a.name}-${a.timestamps?.start ?? ''}`} a={a} now={now} />)}
                </AnimatePresence>
              </motion.div>
            </motion.section>
          )}
        </AnimatePresence>

        {config.links.length > 0 && <section className="dc-sec">
          <h4>Connexions</h4>
          <ul className="dc-links">
            {config.links.map((l) => (
              <li key={l.label}><a href={l.href} target="_blank" rel="noreferrer"><span>{l.label}</span><small>{l.handle}</small></a></li>
            ))}
          </ul>
        </section>}
      </article>

      <div className="dc-side" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p key={p.discord_status} {...swap} className={`dc-big dc-big--${p.discord_status}`}>{STATUS[p.discord_status].big}</motion.p>
        </AnimatePresence>
      </div>
    </div>
  )
}
