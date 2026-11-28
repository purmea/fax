import { useEffect, useState } from 'react'

// Le nombre de vues du site (fonction /api/views sur Vercel). Une vue par visite :
// on ne recompte pas quand on recharge la page dans le même onglet.
// Si le compteur n'est pas branché (ou hors Vercel), rien ne s'affiche.
const SEEN = 'x_x:viewed'

export function useViews() {
  const [views, setViews] = useState<{ total: number; mine: boolean } | null>(null)
  useEffect(() => {
    let alive = true
    let counted = false
    try { counted = sessionStorage.getItem(SEEN) === '1' } catch { /* stockage bloqué */ }
    fetch(`${import.meta.env.BASE_URL}api/views`, { method: counted ? 'GET' : 'POST' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!alive || !d || typeof d.views !== 'number') return
        if (!counted) try { sessionStorage.setItem(SEEN, '1') } catch { /* stockage bloqué */ }
        setViews({ total: d.views, mine: !counted }) // mine : cette visite vient d'être comptée
      })
      .catch(() => {})
    return () => { alive = false }
  }, [])
  return views
}
