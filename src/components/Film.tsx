import { useEffect, useRef } from 'react'
import { useSite } from '@/site'

// Le film plein écran derrière tout le site : le clip de la page (site.clip), avec grain
// et léger scintillement. Sans clip, un faux film de nuit (lumières floues).
// Grain : une petite texture de bruit, calculée une seule fois, posée en CSS et
// déplacée par une animation que la carte graphique gère seule (rien à redessiner).
export function useGrain() {
  useEffect(() => {
    const c = document.createElement('canvas'); c.width = c.height = 160
    const g = c.getContext('2d')!, img = g.createImageData(160, 160)
    for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 34 }
    g.putImageData(img, 0, 0)
    document.documentElement.style.setProperty('--grain', `url(${c.toDataURL()})`)
  }, [])
}

export default function Film() {
  useGrain()
  const { clip } = useSite()
  // Avec un clip : une vraie <video> (décodée et affichée par la carte graphique),
  // au lieu de la redessiner à chaque image dans un canevas.
  if (clip) {
    return (
      <>
        <video id="film" className="film" src={clip} autoPlay muted loop playsInline preload="auto" aria-hidden="true" disablePictureInPicture />
        <div className="film-grain" aria-hidden="true" />
        <div className="film-veil" aria-hidden="true" />
      </>
    )
  }
  return <FakeFilm />
}

/** Sans clip : un faux film de nuit (lumières floues), dessiné dans un canevas. */
function FakeFilm() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const film = ref.current!
    const ctx = film.getContext('2d', { alpha: false })!
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const SCALE = 1 // pleine résolution (0.5 rendait le film pixelisé sur les écrans Retina)
    let W = 0, H = 0, raf = 0
    const size = () => { W = Math.ceil(innerWidth * SCALE); H = Math.ceil(innerHeight * SCALE); film.width = W; film.height = H; ctx.imageSmoothingQuality = 'high' }
    size(); addEventListener('resize', size)

    const grains = Array.from({ length: 4 }, () => {
      const c = document.createElement('canvas'); c.width = c.height = 160
      const g = c.getContext('2d')!, img = g.createImageData(160, 160)
      for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 30 }
      g.putImageData(img, 0, 0); return c
    })
    const lights = Array.from({ length: 24 }, () => ({
      x: Math.random(), y: 0.22 + Math.random() * 0.58, r: 0.02 + Math.random() * 0.07,
      hue: Math.random() < 0.55 ? '255,196,120' : Math.random() < 0.5 ? '120,230,205' : '255,120,90',
      sp: (Math.random() - 0.5) * 0.015, ph: Math.random() * 6.28, a: 0.25 + Math.random() * 0.5,
    }))
    const fake = (t: number) => {
      const g = ctx.createLinearGradient(0, 0, 0, H)
      g.addColorStop(0, '#071312'); g.addColorStop(0.55, '#0b1a18'); g.addColorStop(1, '#040707')
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
      ctx.globalCompositeOperation = 'lighter'
      for (const l of lights) {
        const x = (((l.x + t * l.sp) % 1) + 1) % 1 * W, y = (l.y + Math.sin(t * 0.4 + l.ph) * 0.01) * H
        const r = l.r * Math.max(W, H) * (1 + Math.sin(t * 0.9 + l.ph) * 0.08), a = l.a * (0.85 + Math.sin(t * 2.3 + l.ph) * 0.15)
        const rg = ctx.createRadialGradient(x, y, 0, x, y, r)
        rg.addColorStop(0, `rgba(${l.hue},${a})`); rg.addColorStop(0.5, `rgba(${l.hue},${a * 0.35})`); rg.addColorStop(1, `rgba(${l.hue},0)`)
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill()
      }
      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = 'rgba(2,4,4,.82)'
      const sway = Math.sin(t * 0.35) * W * 0.015
      ctx.beginPath(); ctx.ellipse(W * 0.3 + sway, H * 1.02, W * 0.19, H * 0.55, 0, 0, 6.283); ctx.fill()
      ctx.beginPath(); ctx.ellipse(W * 0.3 + sway, H * 0.42, W * 0.065, H * 0.12, 0, 0, 6.283); ctx.fill()
      ctx.beginPath(); ctx.ellipse(W * 0.78 - sway, H * 1.08, W * 0.16, H * 0.5, 0, 0, 6.283); ctx.fill()
    }

    const video = null as HTMLVideoElement | null // (le clip passe par la <video> au-dessus)
    const drawVideo = () => {
      if (!video || !video.videoWidth) return false
      const s = Math.max(W / video.videoWidth, H / video.videoHeight), dw = video.videoWidth * s, dh = video.videoHeight * s
      ctx.drawImage(video, (W - dw) / 2, (H - dh) / 2, dw, dh)
      return true
    }

    const t0 = performance.now()
    const frame = (now: number) => {
      // Avec un clip : écran noir le temps qu'il charge (pas de faux film qui clignote avant).
      if (!drawVideo()) {
        if (video) { ctx.fillStyle = '#050506'; ctx.fillRect(0, 0, W, H) }
        else fake(reduce ? 0 : (now - t0) / 1000)
      }
      ctx.fillStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.04})`; ctx.fillRect(0, 0, W, H)
      ctx.globalCompositeOperation = 'overlay'
      ctx.fillStyle = ctx.createPattern(grains[(Math.random() * 4) | 0], 'repeat')!
      ctx.save(); ctx.translate(Math.random() * 160, Math.random() * 160); ctx.fillRect(-160, -160, W + 320, H + 320); ctx.restore()
      ctx.globalCompositeOperation = 'source-over'
      if (!reduce) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden && !reduce) raf = requestAnimationFrame(frame) }
    document.addEventListener('visibilitychange', vis)
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); document.removeEventListener('visibilitychange', vis); video?.pause() }
  }, [])

  return (
    <>
      <canvas ref={ref} className="film" aria-hidden="true" />
      <div className="film-veil" aria-hidden="true" />
    </>
  )
}
