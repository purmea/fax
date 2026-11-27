import { useEffect, useState } from 'react'

// Présence Discord en direct via Lanyard (WebSocket) : statut, activités, Spotify.
// https://github.com/Phineas/lanyard

export type Activity = {
  id?: string
  type: number // 0 jeu, 1 stream, 2 écoute, 3 regarde, 4 statut perso, 5 compétition
  name: string
  details?: string
  state?: string
  application_id?: string
  timestamps?: { start?: number; end?: number }
  assets?: { large_image?: string; large_text?: string; small_image?: string; small_text?: string }
  emoji?: { name: string; id?: string; animated?: boolean }
}
export type Presence = {
  discord_user: {
    id: string; username: string; global_name?: string | null; display_name?: string; avatar: string | null; avatar_url?: string
    public_flags?: number
    primary_guild?: null | { identity_enabled?: boolean; identity_guild_id?: string; tag?: string; badge?: string }
  }
  discord_status: 'online' | 'idle' | 'dnd' | 'offline'
  activities: Activity[]
  listening_to_spotify: boolean
  spotify: null | { track_id: string; song: string; artist: string; album: string; album_art_url: string; timestamps: { start: number; end: number } }
  active_on_discord_desktop?: boolean
  active_on_discord_mobile?: boolean
  active_on_discord_web?: boolean
}

export type LanyardState =
  | { kind: 'setup' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'live'; data: Presence; saved?: boolean }

/**
 * @param saved présence enregistrée (src/data/presence.json) : affichée tout de suite,
 *              puis remplacée par le direct dès que Lanyard répond.
 */
export function useLanyard(id: string, saved?: Presence): LanyardState {
  const [state, setState] = useState<LanyardState>(() => (!id ? { kind: 'setup' } : saved && saved.discord_user?.id === id ? { kind: 'live', data: saved, saved: true } : { kind: 'loading' }))

  useEffect(() => {
    if (!id) return
    let ws: WebSocket | null = null
    let beat: ReturnType<typeof setInterval> | undefined
    let retry: ReturnType<typeof setTimeout> | undefined
    let closed = false
    let tries = 0

    const connect = () => {
      ws = new WebSocket('wss://api.lanyard.rest/socket')
      ws.onmessage = (e) => {
        const msg = JSON.parse(e.data)
        if (msg.op === 1) {
          tries = 0
          ws?.send(JSON.stringify({ op: 2, d: { subscribe_to_id: id } }))
          beat = setInterval(() => ws?.send(JSON.stringify({ op: 3 })), msg.d.heartbeat_interval)
        } else if (msg.op === 0 && (msg.t === 'INIT_STATE' || msg.t === 'PRESENCE_UPDATE')) {
          setState({ kind: 'live', data: msg.d })
        }
      }
      ws.onclose = () => {
        clearInterval(beat)
        if (closed) return
        tries++
        if (tries > 3) {
          // Le socket ne passe pas : on vérifie au moins une fois par l'API classique.
          fetch(`https://api.lanyard.rest/v1/users/${id}`).then((r) => r.json()).then((j) => {
            if (j.success) setState({ kind: 'live', data: j.data })
            else setState((st) => st.kind === 'live' ? st : { kind: 'error', message: 'Lanyard ne te voit pas encore : rejoins discord.gg/lanyard avec ce compte.' })
          }).catch(() => setState((st) => st.kind === 'live' ? st : { kind: 'error', message: 'Connexion impossible à Lanyard pour le moment.' }))
        }
        retry = setTimeout(connect, Math.min(30000, 1000 * 2 ** tries))
      }
    }
    connect()
    return () => { closed = true; clearInterval(beat); clearTimeout(retry); ws?.close() }
  }, [id])

  return state
}

export const avatarUrl = (u: Presence['discord_user'], size = 256) =>
  u.avatar_url ? u.avatar_url : u.avatar
    ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.${u.avatar.startsWith('a_') ? 'gif' : 'webp'}?size=${size}`
    : `https://cdn.discordapp.com/embed/avatars/${(BigInt(u.id) >> 22n) % 6n}.png`

export function assetUrl(a: Activity, key: 'large_image' | 'small_image' = 'large_image') {
  const img = a.assets?.[key]
  if (!img) return null
  if (img.startsWith('mp:external/')) return `https://media.discordapp.net/external/${img.slice('mp:external/'.length)}`
  if (img.startsWith('spotify:')) return `https://i.scdn.co/image/${img.slice(8)}`
  if (img.startsWith('http') || img.startsWith('/')) return img
  return a.application_id ? `https://cdn.discordapp.com/app-assets/${a.application_id}/${img}.png` : null
}

/** Date de création du compte, lue dans l'identifiant Discord (snowflake). */
export const memberSince = (id: string) => new Date(Number((BigInt(id) >> 22n) + 1420070400000n))

/** Badges officiels lisibles dans public_flags. */
export const FLAG_BADGES: [number, string][] = [
  [1, 'Équipe Discord'], [2, 'Propriétaire de serveur partenaire'], [4, 'Événements HypeSquad'],
  [8, 'Chasseur de bugs'], [64, 'HypeSquad Bravery'], [128, 'HypeSquad Brilliance'], [256, 'HypeSquad Balance'],
  [512, 'Soutien de la première heure'], [16384, 'Chasseur de bugs d’or'], [131072, 'Développeur de bot vérifié'],
  [262144, 'Ancien modérateur'], [4194304, 'Développeur actif'],
]
