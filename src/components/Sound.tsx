import { useSyncExternalStore } from 'react'
import { player } from '@/audio'
import { config } from '@/config'

/** Le bouton en haut à droite : coupe ou remet la musique. Caché si le fichier manque. */
export function usePlayer() {
  return useSyncExternalStore(player.subscribe, player.get)
}

export default function Sound() {
  const { ready, on } = usePlayer()
  if (!ready) return null
  return (
    <button type="button" data-sound className={`snd${on ? ' is-on' : ''}`} aria-pressed={on} aria-label={on ? 'Mute sound' : 'Play sound'} title={`${config.track}${config.artist ? ` — ${config.artist}` : ''}`} onClick={player.toggle}>
      <span className="snd__bars" aria-hidden="true"><i /><i /><i /><i /></span>
    </button>
  )
}
