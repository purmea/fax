// La page de LY (le site à l'adresse /ly). Même structure que la page principale,
// avec son clip, sa musique (le son du clip) et son Discord en direct (via Lanyard).
// Pour changer quelque chose, c'est ici.
import type { Site } from '@/site'
import type { Presence } from '@/hooks/useLanyard'
import saved from '@/data/presence-ly.json'

const at = (f: string) => `${import.meta.env.BASE_URL}${f}` // chemin depuis la racine du site

export const ly = {
  // Le mot de l'intro (lettres découpées, on plonge dans la dernière).
  name: 'ly',
  // centre visuel du mot et point plein du « y » où l'on plonge (en fraction de la taille des lettres)
  focus: { mid: 0.3, dive: 0.1 },
  // La phrase sous l'intro (le nom de son clip).
  tagline: 'to simply exist just because one’s been born…',
  // La phrase en grand au milieu de la page (sous-titre de son clip).
  interlude: '…and keep winning until I obtain my dream.',
}

export const lySite: Site = {
  // Son clip (public/ly/clip.mp4) : en fond, dans les lettres des liens, et son son.
  clip: at('ly/clip.mp4'),

  // Son identifiant Discord (il est déjà sur le serveur Lanyard, le direct marche).
  discordId: '1105536599267221607',
  discordHandle: 'starx_lvq',
  discordInvite: '',
  saved: saved as unknown as Presence,

  // Ce que Discord ne donne pas : ses badges en image, et les images de secours.
  profile: {
    pronouns: '',
    bio: '',
    badges: [{ label: 'HypeSquad Brilliance', image: at('ly/hypesquad-brilliance.png') }],
    hideFlags: true,
    avatarFallback: at('ly/avatar.png'),
    decorationFallback: at('ly/decoration.png'),
  },

  // Son heure et sa date (section « Where he is »). Fuseau à vérifier ; la ville
  // reste vide tant qu'on ne la connaît pas.
  place: { city: '', tz: 'Europe/Paris', lat: 48.8566, lon: 2.3522 },

  // Ses autres comptes (Instagram, TikTok…) : { label, href, handle }. Discord est ajouté tout seul.
  links: [],
}
