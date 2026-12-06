import { createContext, useContext } from 'react'
import { config } from '@/config'
import saved from '@/data/presence.json'
import type { Presence } from '@/hooks/useLanyard'

// Les réglages de la page affichée. La page principale prend config.ts ;
// une autre page (/ly) fournit les siens. Les sections (profil, heure, liens,
// clip dans les lettres) lisent ici au lieu de lire config.ts directement.
export type Site = {
  clip: string | null
  discordId: string
  discordHandle: string
  discordInvite: string
  saved: Presence
  profile: { pronouns: string; bio: string; badges: { label: string; image: string }[]; avatarFallback: string; decorationFallback?: string; hideFlags?: boolean }
  place: { city: string; tz: string; lat: number; lon: number }
  links: { label: string; href: string; handle: string }[]
}

export const mainSite: Site = {
  clip: config.clip,
  discordId: config.discordId,
  discordHandle: 'fundxxx',
  discordInvite: config.discordInvite,
  saved: saved as unknown as Presence,
  profile: config.profile,
  place: config.place,
  links: config.links,
}

const Ctx = createContext<Site>(mainSite)
export const SiteProvider = Ctx.Provider
export const useSite = () => useContext(Ctx)
