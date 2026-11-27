import { siBitcoin, siBnbchain, siCardano, siDogecoin, siEthereum, siLitecoin, siMonero, siPolygon, siSolana, siTether, siTon, siXrp } from 'simple-icons'

// Logos officiels des cryptos (simple-icons), embarqués dans le site : ils
// s'affichent partout, même sans accès aux images de CoinGecko.
// Clé = id CoinGecko. Ajoute ici une crypto que tu mets dans config.coins.
export type CoinLogo = { path: string; color: string }

export const COIN_LOGOS: Record<string, CoinLogo> = {
  bitcoin: { path: siBitcoin.path, color: '#F7931A' },
  ethereum: { path: siEthereum.path, color: '#627EEA' },
  solana: { path: siSolana.path, color: '#9945FF' },
  binancecoin: { path: siBnbchain.path, color: '#F0B90B' },
  ripple: { path: siXrp.path, color: '#23292F' },
  dogecoin: { path: siDogecoin.path, color: '#C2A633' },
  cardano: { path: siCardano.path, color: '#0033AD' },
  monero: { path: siMonero.path, color: '#FF6600' },
  'the-open-network': { path: siTon.path, color: '#0098EA' },
  // Avalanche n'est pas dans simple-icons : son « A » blanc sur cercle rouge, redessiné.
  'avalanche-2': { path: 'M12 0a12 12 0 1 0 0 24 12 12 0 0 0 0-24Zm-3.2 17.4H6.4c-.5 0-.75 0-.9-.1a.6.6 0 0 1-.27-.48c0-.17.12-.39.37-.82l5.94-10.47c.25-.44.38-.66.54-.74a.6.6 0 0 1 .55 0c.16.08.29.3.54.74l1.22 2.13.01.01c.27.48.41.72.47.97.07.28.07.57 0 .85-.06.25-.2.5-.47.98l-3.13 5.53-.01.01c-.28.48-.42.73-.61.91-.21.2-.47.35-.75.43-.25.07-.53.07-1.1.07Zm8.73 0h-3.46c-.51 0-.77 0-.92-.1a.6.6 0 0 1-.27-.48c0-.17.12-.38.38-.81l1.73-2.96c.25-.42.38-.64.54-.72a.6.6 0 0 1 .54 0c.16.08.29.29.54.71l1.73 2.96.03.04c.25.42.37.64.36.81a.6.6 0 0 1-.27.48c-.15.1-.4.1-.92.1Z', color: '#E84142' },
  tether: { path: siTether.path, color: '#50AF95' },
  litecoin: { path: siLitecoin.path, color: '#345D9D' },
  'matic-network': { path: siPolygon.path, color: '#7B3FE4' },
}
