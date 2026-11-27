# fax

Site perso : un clip qui se voit à travers les lettres, puis mon profil Discord **en direct**, le cours de mon coin **en direct**, mes langages et l’heure chez moi.

## Lancer

```bash
npm install
```

```bash
npm run dev
```

Le site affiche d’abord le dernier profil et les derniers cours enregistrés (`src/data/`), puis passe en direct dès que Lanyard et CoinGecko répondent. Pour rafraîchir les cours enregistrés : `npm run snapshot`.

## Tout se règle dans `src/config.ts`

| Réglage | Ce que c’est |
| --- | --- |
| `clip` | ton clip de fond : mets le fichier dans `public/` (ex. `public/clip.mp4`) et écris `'/clip.mp4'` |
| `discordId` | ton identifiant Discord (voir plus bas) |
| `discordInvite` | facultatif, le lien de ton serveur |
| `coins`, `currency` | les cryptos affichées (ids CoinGecko : `bitcoin`, `ethereum`, `solana`…) et la devise |
| `place` | ta ville, ton fuseau horaire et ses coordonnées (globe + heure) |
| `languages`, `stack` | tes langages préférés et les outils du nuage d’icônes |
| `profile` | ce que Lanyard ne voit pas : pronoms, bio, badges (Orbes, Nitro…), photo de secours |
| `links` | tes comptes (section « Connexions » et bas de page), vide = masqué |

### Profil Discord en direct

Le profil passe par [Lanyard](https://github.com/Phineas/lanyard) : statut, statut perso, Spotify, jeux et apps, mis à jour à la seconde.

1. Rejoins le serveur Lanyard avec ton compte : https://discord.gg/lanyard
2. Discord → Paramètres → Avancés → active le **Mode développeur**, puis clic droit sur ton nom → **Copier l’identifiant**.
3. Colle-le dans `discordId`.

### Le cours

Données publiques de CoinGecko, sans clé, rafraîchies chaque minute.

## Mettre en ligne (Vercel)

New Project → ce dépôt → Deploy. Vercel reconnaît Vite tout seul, rien d’autre à régler.

## Ce qui est utilisé

- **motion** : bascules de statut, morceaux qui changent, sélecteur de période, courbe qui se dessine
- **anime.js** : les lettres de l’intro qui montent une à une, le prix qui défile jusqu’à sa nouvelle valeur
- **Magic UI** (`src/components/ui`) : `globe` (où je suis), `icon-cloud` (langages), `smooth-cursor` (sur ordinateur), `animated-theme-toggler` (sombre / clair), `dia-text-reveal` (la phrase de l’intro)
- **simple-icons** pour les logos des langages

Les composants Magic UI ont été copiés depuis le dépôt GitHub de Magic UI (le registre shadcn n’était pas joignable pendant la création). Pour les mettre à jour plus tard :

```bash
npx shadcn@latest add @magicui/globe @magicui/icon-cloud @magicui/smooth-cursor @magicui/animated-theme-toggler @magicui/dia-text-reveal
```

Le kit Motion pour ton éditeur s’installe à part, dans un terminal (il pose des questions) :

```bash
npx motion-ai
```
