// La page de LY (le site à l'adresse /ly). Même style que la page principale,
// contenu différent : tout vient de son Discord, en direct (via Lanyard).
// Pour changer quelque chose, c'est ici.

const at = (f: string) => `${import.meta.env.BASE_URL}${f}` // chemin depuis la racine du site

export const ly = {
  // Le mot de l'intro (lettres découpées, on plonge dans la dernière).
  name: 'LY',

  // Son identifiant Discord. Il doit être sur le serveur Lanyard (discord.gg/lanyard)
  // pour que le direct marche — c'est déjà le cas.
  discordId: '1105536599267221607',

  // Sa couleur (tirée de la plaque « cerisiers » de son profil Discord).
  accent: '#ff4f8b',

  // Images gardées sur le site (affichées avant le direct et si Discord ne répond pas).
  avatar: at('ly/avatar.png'),
  decoration: at('ly/decoration.png'),
  brilliance: at('ly/hypesquad-brilliance.png'),
  tag: at('ly/tag-sin.png'),

  // Ses autres comptes (Instagram, TikTok…) : { label, href, handle }. Discord est ajouté tout seul.
  links: [] as { label: string; href: string; handle: string }[],
}
