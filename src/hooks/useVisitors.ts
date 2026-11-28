import { useEffect, useState } from 'react'
import { config } from '@/config'

// Combien de personnes sont sur le site en ce moment (Supabase Realtime Presence).
// Chaque onglet ouvert s'annonce sur un canal commun ; on compte les présents.
// Rien n'est enregistré : la présence disparaît quand l'onglet se ferme.

export type Visitor = { id: string; since: number; me: boolean }
export type Visitors = { kind: 'off' } | { kind: 'connecting' } | { kind: 'live'; list: Visitor[] }

const me = Math.random().toString(36).slice(2, 10)

export function useVisitors(): Visitors {
  const { url, key } = config.presence
  const [state, setState] = useState<Visitors>(url && key ? { kind: 'connecting' } : { kind: 'off' })

  useEffect(() => {
    if (!url || !key) return
    let alive = true
    let cleanup = () => {}
    import('@supabase/realtime-js').then(({ RealtimeClient }) => {
      if (!alive) return
      const client = new RealtimeClient(`${url.replace(/\/$/, '')}/realtime/v1`, { params: { apikey: key } })
      const ch = client.channel('x_x:here', { config: { presence: { key: me } } })
      const since = Date.now()
      ch.on('presence', { event: 'sync' }, () => {
        const s = ch.presenceState<{ since: number }>()
        const list = Object.entries(s).map(([id, metas]) => ({ id, since: metas[0]?.since ?? Date.now(), me: id === me }))
        list.sort((a, b) => a.since - b.since)
        if (alive) setState({ kind: 'live', list })
      })
      ch.subscribe((status) => { if (status === 'SUBSCRIBED') ch.track({ since }) })
      cleanup = () => { ch.untrack(); client.removeChannel(ch); client.disconnect() }
    }).catch(() => { if (alive) setState({ kind: 'off' }) })
    return () => { alive = false; cleanup() }
  }, [url, key])

  return state
}
