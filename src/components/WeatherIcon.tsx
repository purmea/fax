import type { Sky } from '@/hooks/useWeather'

// Petite icône animée qui suit le ciel : rayons qui tournent, nuage qui dérive,
// gouttes ou flocons qui tombent, éclair qui clignote.
export default function WeatherIcon({ sky, day }: { sky: Sky; day: boolean }) {
  const orb = day
    ? <g className="wx__sun"><circle cx="20" cy="18" r="6.5" />{Array.from({ length: 8 }, (_, i) => <line key={i} x1="20" y1="6" x2="20" y2="8.5" transform={`rotate(${i * 45} 20 18)`} />)}</g>
    : <path className="wx__moon" d="M23 9.5a8.5 8.5 0 1 0 6 13.5A7 7 0 0 1 23 9.5z" />
  const cloud = <path className="wx__cloud" d="M13 32h17a6 6 0 0 0 .6-12A8.5 8.5 0 0 0 14.2 22 5 5 0 0 0 13 32z" />
  const fall = (kind: 'drop' | 'flake', n: number) => Array.from({ length: n }, (_, i) => (
    kind === 'drop'
      ? <line key={i} className="wx__drop" x1={14 + i * 5} y1="34" x2={13 + i * 5} y2="38" style={{ animationDelay: `${i * 0.27}s` }} />
      : <circle key={i} className="wx__flake" cx={14 + i * 5} cy="35" r="1.1" style={{ animationDelay: `${i * 0.4}s` }} />
  ))
  return (
    <svg className={`wx wx--${sky}`} viewBox="0 0 40 42" aria-hidden="true">
      {(sky === 'clear' || sky === 'partly') && orb}
      {sky !== 'clear' && sky !== 'fog' && cloud}
      {sky === 'fog' && <g className="wx__fog"><line x1="8" y1="16" x2="32" y2="16" /><line x1="5" y1="22" x2="29" y2="22" /><line x1="10" y1="28" x2="34" y2="28" /></g>}
      {(sky === 'rain' || sky === 'drizzle') && fall('drop', sky === 'rain' ? 4 : 3)}
      {sky === 'snow' && fall('flake', 4)}
      {sky === 'storm' && <><path className="wx__bolt" d="M21 32l-4 6h4l-2 4" />{fall('drop', 2)}</>}
    </svg>
  )
}
