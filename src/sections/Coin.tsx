import { useEffect, useId, useRef, useState } from 'react'
import { animate } from 'animejs'
import { AnimatePresence, motion } from 'motion/react'
import { config } from '@/config'
import { useMarkets, type Market } from '@/hooks/useCoin'
import saved from '@/data/markets.json'
import { COIN_LOGOS } from '@/coinLogos'

// Les cours, en lettres-fenêtres : le prix en énorme, découpé dans un bandeau
// noir, avec le film qui se voit à travers les chiffres (comme l'intro).
// Le prix défile jusqu'à sa nouvelle valeur (anime.js). Les pastilles changent
// de crypto ; sans clic, elles tournent toutes seules.

const ROTATE_MS = 7000
const SIZE = 300 // taille de base du texte dans le SVG (ajustée ensuite à la largeur)

/** Prix lisible en grand : pas de centimes au-dessus de 1 000. */
const big = (v: number, cur: string) => {
  const d = v >= 1000 ? 0 : v >= 1 ? 2 : 4
  return v.toLocaleString('en-US', { style: 'currency', currency: cur.toUpperCase(), minimumFractionDigits: d, maximumFractionDigits: d })
}
const pct = (c: number) => `${c >= 0 ? '+' : '−'}${Math.abs(c).toFixed(2)}%`

function Logo({ m, size }: { m: Market; size: number }) {
  const logo = COIN_LOGOS[m.id]
  return logo
    ? <span className="coin__logo" style={{ width: size, height: size }} aria-hidden="true"><svg viewBox="0 0 24 24" width={size * 0.7} height={size * 0.7} fill={logo.color}><path d={logo.path} /></svg></span>
    : <span className="coin__mark" style={{ width: size, height: size, fontSize: size * 0.3 }} aria-hidden="true">{m.symbol.slice(0, 4)}</span>
}

/** Le prix découpé dans le bandeau : le texte du masque est mis à jour à chaque image du défilement. */
function PriceWindow({ m, cur }: { m: Market; cur: string }) {
  const svg = useRef<SVGSVGElement>(null)
  const text = useRef<SVGTextElement>(null)
  const last = useRef<number | null>(null)
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const id = (n: string) => `${n}-${uid}`

  useEffect(() => {
    const t = text.current!, el = svg.current!
    // Le prix occupe toujours 94 % de la largeur, quel que soit son nombre de chiffres.
    const fit = () => {
      const w = t.getComputedTextLength() || 1
      const k = Math.min(940 / w, 1.4)
      // mise à l'échelle autour de (500, 0) : les chiffres (hauts de ~0,72 × SIZE) vont de 40k à 262k
      t.setAttribute('transform', `translate(500 0) scale(${k}) translate(-500 0)`)
      el.setAttribute('viewBox', `0 ${34 * k} 1000 ${275 * k}`)
    }
    const show = (v: number) => { t.textContent = big(v, cur); fit() }
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const from = last.current
    last.current = m.price
    if (from === null || reduce) { show(m.price); document.fonts.ready.then(() => show(m.price)); return }
    const o = { v: from }
    const a = animate(o, { v: m.price, duration: 1300, ease: 'outExpo', onUpdate: () => show(o.v) })
    return () => { a.pause() }
  }, [m.price, cur])

  return (
    <svg ref={svg} className="pw" viewBox="0 34 1000 275" preserveAspectRatio="xMidYMid meet" role="img" aria-label={`${m.name}: ${big(m.price, cur)}`}>
      <defs>
        <text id={id('t')} ref={text} x="500" y="262" textAnchor="middle" fontFamily="Archivo, 'Arial Black', sans-serif" fontWeight="900" fontStretch="125%" fontSize={SIZE} letterSpacing="-8" style={{ fontVariantNumeric: 'tabular-nums' }}>{big(m.price, cur)}</text>
        <mask id={id('cut')} maskUnits="userSpaceOnUse" x="-5000" y="-5000" width="10000" height="10000">
          <rect x="-5000" y="-5000" width="10000" height="10000" fill="#fff" />
          <use href={`#${id('t')}`} fill="#000" />
        </mask>
        <clipPath id={id('in')}><use href={`#${id('t')}`} /></clipPath>
        <filter id={id('soft')} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5" /></filter>
      </defs>
      <rect x="-5000" y="-5000" width="10000" height="10000" className="pw__plate" mask={`url(#${id('cut')})`} />
      <g clipPath={`url(#${id('in')})`}><use href={`#${id('t')}`} fill="none" stroke="#000" strokeWidth="14" filter={`url(#${id('soft')})`} opacity=".8" /></g>
      <use href={`#${id('t')}`} fill="none" className="pw__edge" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export default function Coin() {
  const cur = config.currency
  const state = useMarkets(config.coins, cur, saved.currency === cur ? saved : undefined)
  const [sel, setSel] = useState(config.coins[0])
  const [picked, setPicked] = useState(false)

  // Rotation automatique tant que personne n'a choisi.
  useEffect(() => {
    if (picked || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setSel((s) => config.coins[(config.coins.indexOf(s) + 1) % config.coins.length]), ROTATE_MS)
    return () => clearInterval(t)
  }, [picked])

  if (state.kind !== 'live') {
    return <p className="coin__wait">{state.kind === 'error' ? 'Prices are not responding right now. Trying again in a minute.' : 'Loading prices…'}</p>
  }
  const m = state.data.find((x) => x.id === sel) ?? state.data[0]
  const up = m.change >= 0

  return (
    <div className="mkt">
      <div className="mkt__band">
        {/* Le clip, en clair, sous le bandeau : on le voit à travers les chiffres même quand le reste de la page est assombri. */}
        {config.clip && <video className="mkt__film" src={config.clip} autoPlay muted loop playsInline aria-hidden="true" />}
        <PriceWindow m={m} cur={cur} />
      </div>

      <div className="mkt__caption" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={m.id} className="mkt__who" initial={{ opacity: 0, y: 8, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -8, filter: 'blur(6px)' }} transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
            <Logo m={m} size={34} />
            <strong>{m.name}</strong>
            <span className={`mkt__chg ${up ? 'is-up' : 'is-down'}`}>{pct(m.change)} in 24h</span>
          </motion.div>
        </AnimatePresence>
        <span className="mkt__src">
          {state.snapshot
            ? <>Prices as of {new Date(state.updated).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</>
            : <><i className="mkt__live" />Live</>}
        </span>
      </div>

      <div className="mkt__chips" role="group" aria-label="Choose a coin">
        {state.data.map((x) => {
          const on = x.id === m.id
          return (
            <button key={x.id} type="button" className={`chip${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => { setSel(x.id); setPicked(true) }}>
              {on && <motion.span layoutId="chip-on" className="chip__on" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <Logo m={x} size={22} />
              <span>{x.symbol}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
