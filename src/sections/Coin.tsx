import { useEffect, useMemo, useRef, useState } from 'react'
import { animate } from 'animejs'
import { motion } from 'motion/react'
import { config } from '@/config'
import { useChart, useMarkets, type Market } from '@/hooks/useCoin'
import saved from '@/data/markets.json'
import { COIN_LOGOS } from '@/coinLogos'

// Les cours en direct (CoinGecko, chaque minute) : un coin en grand avec sa
// courbe sur 24 h, et la liste des autres en dessous. Un clic sur une ligne
// le met en grand. Le prix défile jusqu'à sa nouvelle valeur (anime.js).

const money = (v: number, cur: string) => {
  const d = v < 1 ? 4 : v < 100 ? 2 : 2
  return v.toLocaleString('en-US', { style: 'currency', currency: cur.toUpperCase(), minimumFractionDigits: d, maximumFractionDigits: d })
}
const pct = (c: number) => `${c >= 0 ? '+' : '−'}${Math.abs(c).toFixed(2)}%`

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

// Courbe lissée (cubique monotone : elle passe par chaque point sans faire de bosses inventées).
function smooth(pts: [number, number][]) {
  const n = pts.length
  if (n < 3) return pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('')
  const dx = [], dy = [], m: number[] = []
  for (let i = 0; i < n - 1; i++) { dx.push(pts[i + 1][0] - pts[i][0]); dy.push(pts[i + 1][1] - pts[i][1]); m.push(dy[i] / dx[i]) }
  const t = [m[0]]
  for (let i = 1; i < n - 1; i++) t.push(m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]))
  t.push(m[n - 2])
  let d = `M${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3
    d += `C${(pts[i][0] + h).toFixed(2)} ${(pts[i][1] + t[i] * h).toFixed(2)} ${(pts[i + 1][0] - h).toFixed(2)} ${(pts[i + 1][1] - t[i + 1] * h).toFixed(2)} ${pts[i + 1][0].toFixed(2)} ${pts[i + 1][1].toFixed(2)}`
  }
  return d
}

const hm = (t: number) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

function Big({ m, cur, chart }: { m: Market; cur: string; chart: [number, number][] | null }) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 1000, H = 300
  // Points : la courbe précise (5 min) si on l'a, sinon les points horaires ; le prix actuel en dernier.
  const data = useMemo<[number, number][]>(() => {
    const now = Date.now()
    const base: [number, number][] = chart?.length
      ? chart.filter((p) => p[0] >= now - 24.5 * 3600000)
      : m.series.map((v, i, a) => [now - (a.length - 1 - i) * 3600000, v])
    const last = base[base.length - 1]
    return last && Math.abs(last[1] - m.price) > 0 && now - last[0] > 30000 ? [...base, [now, m.price]] : base
  }, [chart, m.series, m.price])

  const g = useMemo(() => {
    const t0 = data[0][0], t1 = data[data.length - 1][0]
    const vals = data.map((p) => p[1])
    const lo = Math.min(...vals), hi = Math.max(...vals)
    const pad = (hi - lo || hi * 0.01) * 0.2
    const x = (t: number) => ((t - t0) / (t1 - t0 || 1)) * W
    const y = (v: number) => (1 - (v - (lo - pad)) / (hi - lo + pad * 2)) * H
    const pts = data.map(([t, v]) => [x(t), y(v)] as [number, number])
    const d = smooth(pts)
    const iHi = vals.indexOf(hi), iLo = vals.indexOf(lo)
    // repères horaires : toutes les 6 h, alignés sur l'heure ronde
    const ticks: number[] = []
    const step = 6 * 3600000
    for (let t = Math.ceil(t0 / step) * step; t < t1 - (t1 - t0) * 0.12; t += step) ticks.push(t)
    return { d, area: `${d}L${W} ${H}L0 ${H}Z`, x, y, pts, hi, lo, iHi, iLo, open: vals[0], ticks, t0, t1 }
  }, [data])

  const up = m.price >= g.open
  const shown = hover !== null ? data[hover] : null
  const pctX = (px: number) => `${(px / W) * 100}%`
  const pctY = (py: number) => `${(py / H) * 100}%`
  // Près d'un bord, l'étiquette s'aligne vers l'intérieur pour ne pas déborder.
  const side = (px: number) => (px > W * 0.75 ? ' is-right' : px < W * 0.2 ? ' is-left' : '')

  return (
    <div className="coin__big">
      <div className="coin__id">
        <Mark m={m} size={48} />
        <div><strong>{m.name}</strong><span>{m.symbol} in {cur.toUpperCase()}, last 24h</span></div>
      </div>
      <div className="coin__price">
        <p className="coin__value">{shown ? money(shown[1], cur) : <Price value={m.price} cur={cur} />}</p>
        <p className={`coin__change ${(shown ? shown[1] >= g.open : m.change >= 0) ? 'is-up' : 'is-down'}`}>
          {shown
            ? <>{pct(((shown[1] - g.open) / g.open) * 100)} at {hm(shown[0])}</>
            : <>{pct(m.change)} in 24h</>}
        </p>
      </div>

      <div
        className={`chart ${up ? 'is-up' : 'is-down'}`}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          const px = ((e.clientX - r.left) / r.width) * W
          let best = 0
          for (let i = 1; i < g.pts.length; i++) if (Math.abs(g.pts[i][0] - px) < Math.abs(g.pts[best][0] - px)) best = i
          setHover(best)
        }}
        onPointerLeave={() => setHover(null)}
      >
        <div className="chart__plot">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`${m.name} price over the last 24 hours, from ${money(g.open, cur)} to ${money(m.price, cur)}`}>
          <defs>
            <linearGradient id="coinfill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="currentColor" stopOpacity=".22" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
            <clipPath id="coinreveal">
              <motion.rect key={m.id} x="-10" y="-20" height={H + 40} initial={{ width: 0 }} animate={{ width: W + 20 }} transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }} />
            </clipPath>
          </defs>
          {g.ticks.map((t) => <line key={t} className="chart__grid" x1={g.x(t)} x2={g.x(t)} y1="0" y2={H} />)}
          <line className="chart__open" x1="0" x2={W} y1={g.y(g.open)} y2={g.y(g.open)} />
          <g clipPath="url(#coinreveal)">
            <path d={g.area} fill="url(#coinfill)" />
            <path d={g.d} className="chart__line" />
          </g>
          {shown && hover !== null && <line className="chart__cross" x1={g.pts[hover][0]} x2={g.pts[hover][0]} y1="0" y2={H} />}
        </svg>

        {/* Étiquettes en HTML (elles ne s'étirent pas avec la courbe) */}
        <span className={`chart__mark chart__mark--hi${side(g.pts[g.iHi][0])}`} style={{ left: pctX(g.pts[g.iHi][0]), top: pctY(g.pts[g.iHi][1]) }}><i />High {money(g.hi, cur)}</span>
        <span className={`chart__mark chart__mark--lo${side(g.pts[g.iLo][0])}`} style={{ left: pctX(g.pts[g.iLo][0]), top: pctY(g.pts[g.iLo][1]) }}><i />Low {money(g.lo, cur)}</span>
        {!shown && <span className="chart__now" style={{ left: '100%', top: pctY(g.pts[g.pts.length - 1][1]) }} aria-hidden="true" />}
        {shown && hover !== null && (
          <span className={`chart__tip${side(g.pts[hover][0])}`} style={{ left: pctX(g.pts[hover][0]), top: pctY(g.pts[hover][1]) }}>
            <i /><b>{money(shown[1], cur)}</b><small>{hm(shown[0])}</small>
          </span>
        )}
        </div>
        <div className="chart__axis" aria-hidden="true">
          {g.ticks.map((t) => <span key={t} style={{ left: pctX(g.x(t)) }}>{hm(t)}</span>)}
          <span style={{ left: '100%' }} className="is-now">Now</span>
        </div>
      </div>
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
  const savedCharts = (saved as unknown as { charts?: Record<string, [number, number][]> }).charts
  const chart = useChart(sel, cur, saved.currency === cur ? savedCharts?.[sel] : undefined)

  if (state.kind !== 'live') {
    return <p className="coin__wait">{state.kind === 'error' ? 'Prices are not responding right now. Trying again in a minute.' : 'Loading prices…'}</p>
  }
  const big = state.data.find((m) => m.id === sel) ?? state.data[0]

  return (
    <div className="coin">
      <Big m={big} cur={cur} chart={big.id === sel ? chart : null} />
      <ul className="coins" aria-label="Other coins">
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
          ? <>CoinGecko prices as of {new Date(state.updated).toLocaleString('en-US', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}.</>
          : <>Live CoinGecko prices, updated at {new Date(state.updated).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}.</>}
      </p>
    </div>
  )
}
