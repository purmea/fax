import { config } from '@/config'

// Le lecteur du site, partagé entre le bouton en haut à droite et la section
// « Now playing ». Un seul <audio> en boucle ; le volume passe par un nœud de
// gain (fondu fiable, iPhone compris) et un analyseur donne les niveaux aux barres.
// Les navigateurs interdisent le son avant un geste : il démarre au premier clic
// ou à la première touche, sauf si le visiteur l'avait coupé (localStorage).

type State = { ready: boolean; on: boolean; gate: boolean }
const KEY = 'x_x:sound'
const FADE = 1.2
let state: State = { ready: false, on: false, gate: false }
const subs = new Set<() => void>()
const set = (s: Partial<State>) => { state = { ...state, ...s }; subs.forEach((f) => f()) }
const remember = (v: 'on' | 'off') => { try { localStorage.setItem(KEY, v) } catch { /* stockage bloqué */ } }
const wantsOff = () => { try { return localStorage.getItem(KEY) === 'off' } catch { return false } }

let el: HTMLAudioElement | null = null
let ctx: AudioContext | null = null
let gain: GainNode | null = null
let analyser: AnalyserNode | null = null
let bins: Uint8Array<ArrayBuffer> | null = null
let low: AnalyserNode | null = null // analyseur des basses : réactif, en décibels (ne sature pas)
let lowBins: Float32Array<ArrayBuffer> | null = null
let stopTimer = 0

function graph() {
  if (ctx || !el) return
  try {
    ctx = new AudioContext()
    const src = ctx.createMediaElementSource(el)
    analyser = ctx.createAnalyser(); analyser.fftSize = 256; analyser.smoothingTimeConstant = 0.78
    gain = ctx.createGain(); gain.gain.value = el.paused ? 0 : el.volume; el.volume = 1
    src.connect(analyser); analyser.connect(gain); gain.connect(ctx.destination)
    low = ctx.createAnalyser(); low.fftSize = 1024; low.smoothingTimeConstant = 0.25
    src.connect(low); lowBins = new Float32Array(low.frequencyBinCount)
    bins = new Uint8Array(analyser.frequencyBinCount)
  } catch { ctx = null } // sans Web Audio : lecture simple, sans barres
}

function ramp(to: number) {
  if (ctx && gain) {
    const t = ctx.currentTime
    gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(gain.gain.value, t); gain.gain.linearRampToValueAtTime(to, t + FADE)
  } else if (el) el.volume = to
}

export const player = {
  get: () => state,
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f) } },
  play(save = true) {
    if (!el) return
    graph(); ctx?.resume()
    clearTimeout(stopTimer)
    el.play().then(() => { set({ on: true }); ramp(config.volume) }).catch(() => {})
    if (save) remember('on')
  },
  stop(save = true) {
    if (!el) return
    set({ on: false }); ramp(0)
    clearTimeout(stopTimer); stopTimer = window.setTimeout(() => el?.pause(), FADE * 1000)
    if (save) remember('off')
  },
  /** L'écran d'entrée a été cliqué : on lance et on le retire. */
  enter() { set({ gate: false }); document.documentElement.classList.remove('gated'); dispatchEvent(new Event('x_x:enter')); if (!wantsOff()) player.play(false) },
  toggle() { if (state.on) player.stop(); else player.play() },
  /** Niveaux 0..1 répartis sur n barres (graves à gauche), ou null sans analyseur. */
  levels(n: number, out: number[]) {
    if (!analyser || !bins || !state.on) return false
    analyser.getByteFrequencyData(bins)
    const usable = Math.floor(bins.length * 0.72) // le haut du spectre est presque vide
    for (let i = 0; i < n; i++) {
      const a = Math.floor(Math.pow(i / n, 1.6) * usable), b = Math.max(a + 1, Math.floor(Math.pow((i + 1) / n, 1.6) * usable))
      let m = 0; for (let j = a; j < b; j++) m = Math.max(m, bins[j])
      out[i] = m / 255
    }
    return true
  },
  /** Niveau des basses (≈ 40–130 Hz) en décibels, ou null sans analyseur / musique coupée. */
  bass() {
    if (!low || !lowBins || !state.on) return null
    low.getFloatFrequencyData(lowBins)
    const hz = ctx!.sampleRate / low.fftSize
    const a = Math.max(1, Math.floor(40 / hz)), b = Math.max(a + 1, Math.ceil(130 / hz))
    let m = 0; for (let j = a; j < b; j++) m += lowBins[j]
    return m / (b - a)
  },
  time: () => (el ? { t: el.currentTime, d: el.duration || 0 } : { t: 0, d: 0 }),
}

if (config.audio && typeof window !== 'undefined') {
  el = new Audio(config.audio)
  el.loop = true; el.preload = 'auto'
  el.addEventListener('canplay', () => set({ ready: true }), { once: true })
  el.addEventListener('error', () => set({ ready: false }))
  // Le navigateur a coupé la musique tout seul avant tout geste du visiteur
  // (Safari le fait) : on remet l'écran d'entrée pour qu'un clic la relance.
  let gestured = false
  el.addEventListener('pause', () => {
    if (!state.on || gestured || document.hidden) return
    set({ on: false, gate: true }); document.documentElement.classList.add('gated')
  })
  const evs = ['pointerdown', 'keydown', 'touchend'] as const
  const first = (e: Event) => {
    gestured = true
    evs.forEach((n) => removeEventListener(n, first, true))
    if ((e.target as Element | null)?.closest?.('[data-sound]')) return // ces boutons gèrent eux-mêmes
    if (state.on) { graph(); ctx?.resume(); return } // déjà lancé tout seul : on branche juste les barres
    if (!wantsOff()) player.play(false)
  }
  evs.forEach((n) => addEventListener(n, first, true))

  // Dès l'arrivée : on essaie de lancer tout de suite (certains navigateurs
  // l'acceptent, surtout pour un visiteur qui revient). S'il refuse, l'écran
  // d'entrée apparaît : un clic, et la musique part avec l'intro.
  if (!wantsOff()) {
    set({ gate: true }); document.documentElement.classList.add('gated')
    // Volume bas mais pas nul : Safari laisse jouer un son à 0 puis le coupe dès
    // qu'il devient audible. On veut sa vraie réponse tout de suite.
    const LOW = config.volume * 0.2
    el.volume = LOW
    el.play().then(() => {
      set({ on: true, gate: false }); document.documentElement.classList.remove('gated'); dispatchEvent(new Event('x_x:enter'))
      const t0 = performance.now()
      const up = (t: number) => { if (!el || ctx) return; const k = Math.min(1, Math.max(0, (t - t0) / (FADE * 1000))); el.volume = LOW + (config.volume - LOW) * k; if (k < 1) requestAnimationFrame(up) }
      requestAnimationFrame(up)
    }).catch(() => { /* bloqué : l'écran d'entrée reste */ })
  }
  document.addEventListener('visibilitychange', () => {
    if (!el) return
    if (document.hidden) el.pause(); else if (state.on) el.play().catch(() => {})
  })
}
