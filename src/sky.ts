// Le lever et le coucher du soleil, calculés sur place (équation du soleil, précise
// à ~1 min) : pas de service externe, ça marche partout, même hors ligne.
const RAD = Math.PI / 180
export function sunTimes(at: number, lat: number, lon: number) {
  // jour julien à midi UTC du jour demandé, puis midi solaire local (lon positive vers l'est)
  const noon = Math.floor(at / 86400000) * 86400000 + 43200000
  const n = Math.round(noon / 86400000 + 2440587.5 - 2451545 + 0.0008)
  const j = n - lon / 360
  const M = (357.5291 + 0.98560028 * j) % 360
  const C = 1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 0.0003 * Math.sin(3 * M * RAD)
  const L = (M + C + 180 + 102.9372) % 360
  const transit = 2451545 + j + 0.0053 * Math.sin(M * RAD) - 0.0069 * Math.sin(2 * L * RAD)
  const dec = Math.asin(Math.sin(L * RAD) * Math.sin(23.4397 * RAD))
  const cosW = (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * Math.sin(dec)) / (Math.cos(lat * RAD) * Math.cos(dec))
  const w = Math.acos(Math.max(-1, Math.min(1, cosW))) / RAD
  const ms = (J: number) => (J - 2440587.5) * 86400000
  return { rise: ms(transit - w / 360), set: ms(transit + w / 360) }
}

type RGB = [number, number, number]
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB
const mix = (a: RGB, b: RGB, t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t)) as RGB
const css = (c: RGB) => `rgb(${c.join(' ')})`

// Couleurs du ciel [haut, bas] pour le dégradé des chiffres, en sombre et en clair.
const SKY = {
  dark: { night: ['#8ea2ff', '#4b5bd6'], twilight: ['#ffb38a', '#ff6f91'], day: ['#fffaf0', '#ffe2b8'] },
  light: { night: ['#2c3a9e', '#151c5c'], twilight: ['#e0643a', '#c2365e'], day: ['#2b2b2e', '#5a4a33'] },
} as const

/** Le dégradé de l'horloge selon le moment : nuit → aube → jour → crépuscule → nuit, en fondu. */
export function skyGradient(now: number, lat: number, lon: number, dark: boolean) {
  const { rise, set } = sunTimes(now, lat, lon)
  const H = 3600000
  const p = SKY[dark ? 'dark' : 'light']
  const night = p.night.map(hex), tw = p.twilight.map(hex), day = p.day.map(hex)
  // distance (en heures) au lever / coucher le plus proche ; ±1 h = crépuscule doré
  const d = Math.min(Math.abs(now - rise), Math.abs(now - set)) / H
  const isDay = now > rise && now < set
  const t = Math.min(1, Math.max(0, (d - 0.25) / 1.25)) // 0 = plein crépuscule, 1 = plein jour / pleine nuit
  const ease = t * t * (3 - 2 * t)
  const target = isDay ? day : night
  const top = mix(tw[0], target[0], ease), bottom = mix(tw[1], target[1], ease)
  const phase = d < 1.5 ? (now < rise + H * 2 && now > rise - H * 2 ? 'dawn' : 'dusk') : isDay ? 'day' : 'night'
  return { image: `linear-gradient(180deg, ${css(top)}, ${css(bottom)})`, phase, rise, set }
}
