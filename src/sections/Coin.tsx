import { useEffect, useMemo, useRef, useState } from 'react'
import { animate } from 'animejs'
import { motion } from 'motion/react'
import { config } from '@/config'
import { useMarkets, type Market } from '@/hooks/useCoin'
import saved from '@/data/markets.json'
import { COIN_LOGOS } from '@/coinLogos'

// Les cours en direct (CoinGecko, chaque minute) : un coin en grand avec sa
// courbe sur 24 h, et la liste des autres en dessous. Un clic sur une ligne
// le met en grand. Le prix défile jusqu'à sa nouvelle valeur (anime.js).

const money = (v: number, cur: string) => {
  const d = v < 1 ? 4 : v < 100 ? 2 : 2
  return v.toLocaleString('fr-FR', { style: 'currency', currency: cur.toUpperCase(), minimumFractionDigits: d, maximumFractionDigits: d })
}
const pct = (c: number) => `${c >= 0 ? '+' : '−'}${Math.abs(c).toFixed(2).replace('.', ',')} %`

function Price({ value, cur }: { value: number; cur: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const last = useRef(value)
  useEffect(() => {
    const o = { v: last.current }
    const a = animate(o, { v: value, duration: 1100, ease: 'outExpo', onUpdate: () => { if (ref.current) ref.current.textContent = money(o.v, cur) } })
    last.current = value
    return () => { a.pause() }
  }, [value, cur])
  return <span ref={ref}>{money(value, cur)}</span>
}

function shape(series: number[], W: number, H: number, pad = 0) {
  const lo = Math.min(...series), hi = Math.max(...series)
  const x = (i: number) => (i / Math.max(1, series.length - 1)) * W
  const y = (v: number) => pad + (1 - (v - lo) / (hi - lo || 1)) * (H - pad * 2)
  const d = series.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('')
  return { d, area: `${d}L${W} ${H}L0 ${H}Z`, x, y }
}

function Mark({ m, size = 40 }: { m: Market; size?: number }) {
  const logo = COIN_LOGOS[m.id]
  const [broken, setBroken] = useState(false)
  if (logo) {
    // Le logo en couleur de la marque, sur une pastille claire (comme sur les plateformes d'échange).
    return (
      <span className="coin__logo" style={{ width: size, height: size }} aria-hidden="true">
        <svg viewBox="0 0 24 24" width={size * 0.72} height={size * 0.72} fill={logo.color}><path d={logo.path} /></svg>
      </span>
    )
  }
  return m.image && !broken
    ? <img className="coin__img" src={m.image} alt="" width={size} height={size} onError={() => setBroken(true)} />
    : <span className="coin__mark" style={{ width: size, height: size, fontSize: size * 0.28 }} aria-hidden="true">{m.symbol.slice(0, 4)}</span>
}

function Big({ m, cur }: { m: Market; cur: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 1000, H = 260
  const p = useMemo(() => shape(m.series, W, H, 12), [m.series])
  const up = m.change >= 0
  const hours = m.series.length - 1
  return (
    <div className="coin__big">
      <div className="coin__id">
        <Mark m={m} size={48} />
        <div><strong>{m.name}</strong><span>{m.symbol} en {cur.toUpperCase()}, sur 24 h</span></div>
      </div>
      <div className="coin__price">
        <p className="coin__value">{hover !== null ? money(m.series[hover], cur) : <Price value={m.price} cur={cur} />}</p>
        <p className={`coin__change ${up ? 'is-up' : 'is-down'}`}>
          {hover !== null ? `il y a ${hours - hover} h` : `${pct(m.change)} sur 24 h`}
        </p>
      </div>
      <svg
        className={`coin__chart ${up ? 'is-up' : 'is-down'}`}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`Cours de ${m.name} sur 24 heures`}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          setHover(Math.max(0, Math.min(hours, Math.round(((e.clientX - r.left) / r.width) * hours))))
        }}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="coinfill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="currentColor" stopOpacity=".18" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
          {/* La courbe se dévoile de gauche à droite : ligne et dégradé vont toujours jusqu'au bout. */}
          <clipPath id="coinreveal">
            <motion.rect key={m.id} x="0" y="-20" height={H + 40} initial={{ width: 0 }} animate={{ width: W + 10 }} transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }} />
          </clipPath>
        </defs>
        <g clipPath="url(#coinreveal)">
          <path d={p.area} fill="url(#coinfill)" />
          <path d={p.d} className="coin__line" />
        </g>
        {hover !== null && (
          <>
            <line x1={p.x(hover)} x2={p.x(hover)} y1="0" y2={H} className="coin__cross" />
            <circle cx={p.x(hover)} cy={p.y(m.series[hover])} r="4" className="coin__dot" />
          </>
        )}
      </svg>
    </div>
  )
}

function Spark({ series, up }: { series: number[]; up: boolean }) {
  const p = useMemo(() => shape(series, 120, 36, 3), [series])
  return (
    <svg className={`spark ${up ? 'is-up' : 'is-down'}`} viewBox="0 0 120 36" preserveAspectRatio="none" aria-hidden="true">
      <path d={p.d} />
    </svg>
  )
}

export default function Coin() {
  const cur = config.currency
  const state = useMarkets(config.coins, cur, saved.currency === cur ? saved : undefined)
  const [sel, setSel] = useState(config.coins[0])

  if (state.kind !== 'live') {
    return <p className="coin__wait">{state.kind === 'error' ? 'Les cours ne répondent pas pour le moment. Nouvel essai dans une minute.' : 'Chargement des cours…'}</p>
  }
  const big = state.data.find((m) => m.id === sel) ?? state.data[0]

  return (
    <div className="coin">
      <Big m={big} cur={cur} />
      <ul className="coins" aria-label="Autres cours">
        {state.data.map((m) => {
          const on = m.id === big.id
          return (
            <li key={m.id}>
              <button type="button" className={`row${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => setSel(m.id)}>
                {on && <motion.span layoutId="row-on" className="row__on" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
                <span className="row__id"><Mark m={m} size={30} /><span><strong>{m.symbol}</strong><small>{m.name}</small></span></span>
                <Spark series={m.series} up={m.change >= 0} />
                <span className="row__px">{money(m.price, cur)}</span>
                <span className={`row__chg ${m.change >= 0 ? 'is-up' : 'is-down'}`}>{pct(m.change)}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="coin__src">
        {state.snapshot
          ? <>Cours CoinGecko du {new Date(state.updated).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.</>
          : <>Cours CoinGecko en direct, mis à jour à {new Date(state.updated).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}.</>}
      </p>
    </div>
  )
}
