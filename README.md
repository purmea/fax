# x_x

A personal site: a clip seen through the letters, then my Discord profile **live**, live crypto prices, my languages and the time where I am.

## Run

```bash
npm install
```

```bash
npm run dev
```

The site first shows the last saved profile and prices (`src/data/`), then switches to live data as soon as Lanyard and CoinGecko answer. To refresh the saved prices: `npm run snapshot`.

## Everything is set in `src/config.ts`

| Setting | What it is |
| --- | --- |
| `clip` | background clip: put the file in `public/` (e.g. `public/clip.mp4`) and write `'clip.mp4'` |
| `discordId` | your Discord user ID (see below) |
| `discordInvite` | optional, your server invite link |
| `profile` | what Lanyard can't see: pronouns, bio, badges (Nitro…), fallback avatar |
| `coins`, `currency` | the coins shown (CoinGecko ids: `bitcoin`, `ethereum`, `solana`…) and the currency |
| `place` | your city, time zone and coordinates (globe + clock) |
| `languages`, `stack` | your favourite languages and the tools in the icon cloud |
| `links` | your accounts (Connections and footer), empty = hidden |

### Live Discord profile

The profile uses [Lanyard](https://github.com/Phineas/lanyard): status, custom status, Spotify, games and apps, updated every second.

1. Join the Lanyard server with your account: https://discord.gg/lanyard
2. Discord → Settings → Advanced → turn on **Developer Mode**, then right-click your name → **Copy User ID**.
3. Paste it into `discordId`.

### Prices

Public CoinGecko data, no key needed, refreshed every minute.

## Deploy (Vercel)

New Project → this repo → Deploy. Vercel detects Vite on its own, nothing else to set.

## What's used

- **motion**: status changes, track changes, coin selection, chart reveal
- **anime.js**: intro letters rising one by one, price rolling to its new value
- **Magic UI** (`src/components/ui`): `globe` (where I am), `icon-cloud` (languages), `smooth-cursor` (desktop), `animated-theme-toggler` (dark / light), `dia-text-reveal` (intro line)
- **simple-icons** for language and coin logos

The Magic UI components were copied from Magic UI's GitHub repo. To update them later:

```bash
npx shadcn@latest add @magicui/globe @magicui/icon-cloud @magicui/smooth-cursor @magicui/animated-theme-toggler @magicui/dia-text-reveal
```

The Motion kit for your editor is installed separately, in a terminal (it asks questions):

```bash
npx motion-ai
```
