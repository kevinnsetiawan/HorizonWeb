import { useEffect, useRef, useState } from 'react'

const PHRASES = ['Memoles pilar marmer', 'Menenangkan kabut', 'Menyusun kelopak', 'Menyetel cahaya emas', 'Membuka cerita']
const WORD = 'ALGORITMA'
/** Keliling elips bingkai (rx 46, ry 58) — dipakai untuk animasi garis. */
const PERIMETER = 2 * Math.PI * Math.sqrt((46 * 46 + 58 * 58) / 2)

/**
 * Preloader: progres nyata dari font + dunia 3D (event `algovis:ready`),
 * lalu tirai terbuka lewat lubang oval — seperti melangkah ke cermin huruf O.
 */
export function Preloader({ onDone }: { onDone: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [progress, setProgress] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const doneRef = useRef(onDone)
  useEffect(() => {
    doneRef.current = onDone
  }, [onDone])

  useEffect(() => {
    const reduce = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    const start = performance.now()
    const minTime = reduce ? 500 : 2100
    let fonts = false
    let scene = !window.location.hash.match(/^#?(home)?$/) && window.location.hash !== ''
    const onReady = () => (scene = true)
    window.addEventListener('algovis:ready', onReady)
    const fontSet = (document as Document & { fonts?: FontFaceSet }).fonts
    if (fontSet?.ready) void fontSet.ready.then(() => (fonts = true))
    else fonts = true
    const failsafe = window.setTimeout(() => {
      fonts = true
      scene = true
    }, 8000)

    let raf = 0
    let shown = 0
    let finished = false
    const tick = (now: number) => {
      const elapsed = now - start
      const target = Math.min(1, elapsed / minTime) * 0.3 + (fonts ? 0.3 : Math.min(0.2, elapsed / 6000)) + (scene ? 0.4 : Math.min(0.3, elapsed / 9000))
      shown += (target - shown) * (reduce ? 1 : 0.06)
      if (target >= 0.999 && shown > 0.995) shown = 1
      setProgress(shown)
      if (shown >= 1 && !finished) {
        finished = true
        reveal()
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    function reveal() {
      setLeaving(true)
      document.documentElement.classList.add('is-revealed')
      const el = rootRef.current
      const duration = reduce ? 300 : 1250
      const t0 = performance.now()
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / duration)
        const k = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
        if (el) {
          if (reduce) el.style.opacity = String(1 - t)
          else {
            const r = k * 120
            const mask = `radial-gradient(ellipse ${r}vmax ${r * 1.25}vmax at 50% 44%, transparent 98%, #000 100%)`
            el.style.maskImage = mask
            el.style.webkitMaskImage = mask
            el.style.setProperty('--leave', String(k))
          }
        }
        if (t < 1) raf = requestAnimationFrame(step)
        else doneRef.current()
      }
      raf = requestAnimationFrame(step)
    }

    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(failsafe)
      window.removeEventListener('algovis:ready', onReady)
    }
  }, [])

  const pct = Math.round(progress * 100)
  const phrase = PHRASES[Math.min(PHRASES.length - 1, Math.floor(progress * PHRASES.length))]
  return (
    <div
      ref={rootRef}
      className={'preloader' + (leaving ? ' is-leaving' : '')}
      role="progressbar"
      aria-label="Memuat AlgoVis"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
    >
      <p className="preloader-brand">AlgoVis — studio pembelajaran algoritma</p>
      <div className="preloader-center">
        <svg className="preloader-frame" viewBox="0 0 120 150" aria-hidden="true">
          <defs>
            <linearGradient id="pre-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#f3dca5" />
              <stop offset="0.5" stopColor="#c9a058" />
              <stop offset="1" stopColor="#8f6a28" />
            </linearGradient>
            <radialGradient id="pre-sky" cx="0.5" cy="0.45" r="0.6">
              <stop offset="0" stopColor="#f6dbe7" />
              <stop offset="0.7" stopColor="#d6dcf6" />
              <stop offset="1" stopColor="#eee8f8" />
            </radialGradient>
          </defs>
          <ellipse cx="60" cy="75" rx="44" ry="56" fill="url(#pre-sky)" opacity={0.25 + progress * 0.75} />
          <ellipse
            cx="60"
            cy="75"
            rx="46"
            ry="58"
            fill="none"
            stroke="url(#pre-gold)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={PERIMETER}
            strokeDashoffset={PERIMETER * (1 - progress)}
            transform="rotate(-90 60 75)"
          />
          <g style={{ transform: `scale(${0.4 + progress * 0.6})`, transformOrigin: '60px 75px' }}>
            <path d="M60 50 76 70 60 102 44 70Z" fill="#c8102e" />
            <path d="M44 70h32M60 50l-6 20 6 32 6-32Z" stroke="#fff" strokeOpacity=".5" strokeWidth="1" fill="none" strokeLinejoin="round" />
          </g>
        </svg>
        <p className="preloader-word" aria-hidden="true" style={{ letterSpacing: (0.55 - progress * 0.47).toFixed(3) + 'em' }}>
          {[...WORD].map((ch, i) => (
            <span key={i} style={{ opacity: Math.min(1, Math.max(0, progress * WORD.length * 1.15 - i)) }}>
              {ch}
            </span>
          ))}
        </p>
        <p className="preloader-phrase">{phrase}</p>
      </div>
      <p className="preloader-count" aria-hidden="true">
        {String(pct).padStart(3, '0')}
      </p>
      <span className="preloader-line" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />
    </div>
  )
}
