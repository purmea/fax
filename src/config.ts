import { siTypescript, siPython, siRust, siLua, siReact, siNodedotjs, siVite, siTailwindcss, siGit, siGithub, siLinux, siDocker, siFigma, siNeovim, siJavascript, siHtml5, siCss, siPostgresql, siSupabase, siVercel, siBun, siCplusplus } from 'simple-icons'

// ─────────────────────────────────────────────────────────────────────────
//  Tout ce qui te concerne se règle ici.
// ─────────────────────────────────────────────────────────────────────────

export const config = {
  name: 'fax',
  tagline: 'un coin d’internet, rien de plus.',

  // Le clip de fond : mets ton fichier dans /public (ex. public/clip.mp4) et écris '/clip.mp4'.
  // Laisse null pour le faux film de nuit.
  clip: 'clip.mp4' as string | null,

  // Ton profil Discord en direct (via Lanyard) :
  //  1. rejoins le serveur Lanyard : https://discord.gg/lanyard (obligatoire, c'est gratuit)
  //  2. Discord → Paramètres → Avancés → Mode développeur, puis clic droit sur toi → « Copier l'identifiant »
  //  3. colle l'identifiant ici (une suite de chiffres)
  discordId: '725448887564894218',
  discordInvite: '', // facultatif : ton lien d'invitation (ex. https://discord.gg/xxxx)

  // Ce que Lanyard ne voit pas, à remplir à la main (comme sur ton profil Discord) :
  profile: {
    pronouns: '',
    bio: '', // vide : la ligne « Bio » est masquée
    // Badges affichés à côté du pseudo (image dans public/discord/). Les badges
    // « officiels » (développeur actif, HypeSquad…) sont ajoutés tout seuls par Lanyard.
    badges: [{ label: 'Abonné Nitro depuis 1 mois (bronze)', image: 'discord/nitro-bronze.svg' }],
    // Image de secours si la photo Discord ne charge pas
    avatarFallback: 'discord/avatar.png',
  },

  // Les cours en direct (CoinGecko). Le premier est affiché en grand au départ.
  // Chaque id est celui de l'adresse coingecko.com/fr/pi%C3%A8ces/<id>.
  coins: ['bitcoin', 'ethereum', 'solana', 'binancecoin', 'ripple', 'dogecoin', 'cardano', 'monero', 'the-open-network', 'avalanche-2'],
  currency: 'eur',

  // Où tu es (pour le globe et l'heure)
  place: { city: 'Paris', tz: 'Europe/Paris', lat: 48.8566, lon: 2.3522 },

  // Tes langages préférés : nom affiché, icône (importée de simple-icons en haut du fichier), une note courte
  languages: [
    { name: 'TypeScript', icon: siTypescript, note: 'tous les jours' },
    { name: 'Python', icon: siPython, note: 'pour tout automatiser' },
    { name: 'Rust', icon: siRust, note: 'en apprentissage' },
    { name: 'Lua', icon: siLua, note: 'les vieux scripts' },
  ],
  // Les autres outils qui tournent dans le nuage d'icônes
  stack: [siReact, siNodedotjs, siVite, siTailwindcss, siGit, siGithub, siLinux, siDocker, siFigma, siNeovim, siJavascript, siHtml5, siCss, siPostgresql, siSupabase, siVercel, siBun, siCplusplus],

  // Tes comptes (affichés dans « Connexions » et en bas de page). Vide : rien n'est affiché.
  // Exemple : { label: 'Instagram', href: 'https://instagram.com/ton_pseudo', handle: '@ton_pseudo' },
  links: [] as { label: string; href: string; handle: string }[],
}
