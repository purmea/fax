import { siTypescript, siPython, siRust, siLua, siReact, siNodedotjs, siVite, siTailwindcss, siGit, siGithub, siLinux, siDocker, siFigma, siNeovim, siJavascript, siHtml5, siCss, siPostgresql, siSupabase, siVercel, siBun, siCplusplus } from 'simple-icons'

// ─────────────────────────────────────────────────────────────────────────
//  Everything about you is set here.
// ─────────────────────────────────────────────────────────────────────────

export const config = {
  name: 'x_x',
  tagline: 'a corner of the internet, nothing more.',

  // Background clip: put the file in /public (e.g. public/clip.mp4) and write 'clip.mp4'.
  // Set to null for the generated night film.
  clip: 'clip.mp4' as string | null,

  // Background music: put the mp3 in /public (public/Midnite.mp3). Loops, fades in on
  // the first click or key press (browsers block sound before that), and a button
  // in the top right turns it off. If the file isn't there, the button stays hidden.
  audio: 'Midnite.mp3' as string | null,
  volume: 0.5,
  // Title and artist of the music (used in the sound button label).
  track: 'Midnite',
  artist: 'CH@NC3' as string,

  // Live Discord profile (via Lanyard):
  //  1. join the Lanyard server: https://discord.gg/lanyard (required, it's free)
  //  2. Discord → Settings → Advanced → Developer Mode, then right-click yourself → "Copy User ID"
  //  3. paste the ID here (a string of digits)
  discordId: '725448887564894218',
  discordInvite: '', // optional: your invite link (e.g. https://discord.gg/xxxx)

  // What Lanyard can't see, filled in by hand (as on your Discord profile):
  profile: {
    pronouns: '',
    bio: '', // empty: the Bio section is hidden
    // Badges shown next to the username (images in public/discord/). Official
    // badges (Active Developer, HypeSquad…) are added automatically from Lanyard.
    badges: [{ label: 'Nitro Bronze', image: 'discord/nitro-bronze.png' }],
    // Fallback image if the Discord avatar fails to load
    avatarFallback: 'discord/avatar.png',
  },

  // Live visitor counter ("Here now"), via Supabase Realtime Presence (free).
  // Supabase → your project → Project Settings → API: the Project URL and the
  // PUBLISHABLE key (sb_publishable_… or the old "anon" key). Never the secret / service_role key.
  // Leave empty and the section stays hidden.
  presence: { url: '', key: '' },

  // Where you are (for the globe and the clock)
  place: { city: 'Paris', tz: 'Europe/Paris', lat: 48.8566, lon: 2.3522 },

  // Favourite languages: display name, icon (imported from simple-icons at the top), a short note
  languages: [
    { name: 'TypeScript', icon: siTypescript, note: 'every day' },
    { name: 'Python', icon: siPython, note: 'to automate everything' },
    { name: 'Rust', icon: siRust, note: 'still learning' },
    { name: 'Lua', icon: siLua, note: 'old scripts' },
  ],
  // Other tools spinning in the icon cloud
  stack: [siReact, siNodedotjs, siVite, siTailwindcss, siGit, siGithub, siLinux, siDocker, siFigma, siNeovim, siJavascript, siHtml5, siCss, siPostgresql, siSupabase, siVercel, siBun, siCplusplus],

  // Your accounts (shown under Connections and in the footer). Empty: nothing is shown.
  // Example: { label: 'Instagram', href: 'https://instagram.com/your_name', handle: '@your_name' },
  // Index of links near the end of the page (big rows; hovering fills them with a frame of the clip).
  // Discord is added automatically from discordId.
  links: [
    { label: 'TikTok', href: 'https://www.tiktok.com/@92im', handle: '@92im' },
    { label: 'Instagram', href: 'https://www.instagram.com/x_x51626/', handle: '@x_x51626' },
  ] as { label: string; href: string; handle: string }[],
}
