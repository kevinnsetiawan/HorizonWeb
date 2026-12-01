import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRight, CircleHelp, Cpu, ListOrdered, Route, Volume2, VolumeX } from 'lucide-react'
import type { DashboardTab } from '../DashboardHome'
import {
  CHAPTER_ANCHORS,
  CHAPTERS,
  chapterIndexAt,
  DEFAULT_GEM,
  GEM_MATERIALS,
  GEM_SHAPES,
  GEM_TINTS,
  normalizeGem,
  type ChapterId,
  type GemConfig,
} from './chapters'
import { StoryAudio } from './storyAudio'
import type { StoryWorld } from './storyWorld'

type LabTab = Exclude<DashboardTab, 'home'>
type ConfigTab = 'bentuk' | 'material' | 'warna' | 'lab'

const LABS: { id: LabTab; name: string; note: string; icon: typeof Route }[] = [
  { id: 'sorting', name: 'Sorting', note: 'Bubble, selection, insertion, dan quick sort.', icon: ListOrdered },
  { id: 'pathfinding', name: 'Pathfinding', note: 'BFS, Dijkstra, dan A* di labirin yang kamu gambar.', icon: Route },
  { id: 'logic', name: 'Gerbang logika', note: 'AND, OR, NOT, XOR, NAND, dan half-adder.', icon: Cpu },
  { id: 'quiz', name: 'Kuis', note: 'Enam soal dengan pembahasan langsung.', icon: CircleHelp },
]
const LAB_LABEL: Record<LabTab, string> = { sorting: 'lab sorting', pathfinding: 'lab pathfinding', logic: 'lab logika', quiz: 'kuis' }

const SHAPE_ICONS: Record<string, string> = {
  kristal: 'M12 2 20 9 12 22 4 9Z M4 9h16 M12 2 9 9l3 13 3-13Z',
  oktahedron: 'M12 2 21 12 12 22 3 12Z M3 12h18 M12 2v20',
  bola: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z M3.5 9h17 M3.5 15h17 M12 3 8 12l4 9 4-9Z',
  kubus: 'M12 2 21 7v10l-9 5-9-5V7Z M3 7l9 5 9-5 M12 12v10',
  prisma: 'M7 3h10l4 4v10l-4 4H7l-4-4V7Z M7 3v18 M17 3v18',
  simpul: 'M8 6c-4 0-5 6-1 8s8 2 9-2-3-8-7-5-1 10 4 10 5-6 2-9',
}

function readGem(): GemConfig {
  try {
    return normalizeGem(JSON.parse(localStorage.getItem('algovis.gem') || 'null'))
  } catch {
    return DEFAULT_GEM
  }
}

const reducedMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

export function StoryHome({ onNavigate, dark }: { onNavigate: (tab: DashboardTab) => void; dark: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const slotRef = useRef<HTMLSpanElement>(null)
  const worldRef = useRef<StoryWorld | null>(null)
  const audioRef = useRef<StoryAudio | null>(null)
  const readouts = {
    urut: useRef<HTMLParagraphElement>(null),
    rute: useRef<HTMLParagraphElement>(null),
    logika: useRef<HTMLParagraphElement>(null),
  }
  const readoutsRef = useRef(readouts)
  const chapterRef = useRef(0)
  const [chapter, setChapter] = useState(0)
  const [gl, setGl] = useState<'pending' | 'ready' | 'none'>('pending')
  const [sound, setSound] = useState(false)
  const [configTab, setConfigTab] = useState<ConfigTab>('material')
  const [gem, setGem] = useState<GemConfig>(readGem)
  const [lab, setLab] = useState<LabTab>('sorting')
  const active = CHAPTERS[chapter]
  const configOpen = active.id === 'rancang'

  // --- dunia 3D (dimuat terpisah agar beranda tetap ringan) ---
  useEffect(() => {
    const stage = stageRef.current
    if (!stage || typeof window.WebGL2RenderingContext === 'undefined') {
      setGl('none')
      return
    }
    let disposed = false
    let world: StoryWorld | null = null
    const lowPower =
      window.innerWidth < 900 ||
      (navigator.hardwareConcurrency ?? 8) <= 4 ||
      ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4
    // Posisi lubang huruf "O" hanya berubah saat layout berubah; ukur maksimal
    // empat kali per detik agar tidak memicu reflow di setiap frame.
    const slotCache: { rect: DOMRect | null; at: number } = { rect: null, at: -Infinity }
    const getSlot = () => {
      const el = slotRef.current
      if (!el) return null
      const now = performance.now()
      if (!slotCache.rect || now - slotCache.at > 250) {
        slotCache.rect = el.getBoundingClientRect()
        slotCache.at = now
      }
      return slotCache.rect
    }
    import('./storyWorld')
      .then(({ StoryWorld }) => {
        if (disposed) return
        try {
          world = new StoryWorld(stage, {
            lowPower,
            reducedMotion: reducedMotion(),
            dark: rootRef.current?.closest('.dark') !== null,
            getSlot,
            onReadout: (key, text) => {
              const el = readoutsRef.current[key].current
              if (el && el.textContent !== text) el.textContent = text
            },
          })
          worldRef.current = world
          setGl('ready')
        } catch {
          setGl('none')
        }
      })
      .catch(() => setGl('none'))
    return () => {
      disposed = true
      world?.dispose()
      worldRef.current = null
    }
  }, [])

  useEffect(() => {
    if (gl !== 'pending') window.dispatchEvent(new Event('algovis:ready'))
  }, [gl])
  useEffect(() => worldRef.current?.setTheme(dark), [dark, gl])
  useEffect(() => {
    worldRef.current?.setGem(gem)
    try {
      localStorage.setItem('algovis.gem', JSON.stringify(gem))
    } catch {
      /* penyimpanan dibatasi */
    }
  }, [gem, gl])
  useEffect(() => worldRef.current?.setConfigActive(configOpen), [configOpen, gl])

  // --- satu loop: progres scroll → variabel CSS, babak aktif, dan render 3D ---
  useEffect(() => {
    const root = rootRef.current
    const track = trackRef.current
    if (!root || !track) return
    let raf = 0
    let smoothP = 0
    let last = 0
    let lastDraw = 0
    let lastHero = 0
    const reduce = reducedMotion()
    // Batasi beban GPU: 30 fps di perangkat lemah / reduced motion, dan turun
    // otomatis ke ~30 fps bila perangkat tidak sanggup 60 fps. Berhenti
    // menghitung/menggambar saat tab tersembunyi atau cerita sudah lewat layar.
    const lowPower =
      window.innerWidth < 900 ||
      (navigator.hardwareConcurrency ?? 8) <= 4 ||
      ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4
    const minFrameFor = () => (lowPower || reduce ? 33 : 0)
    let minFrame = minFrameFor()
    let frameAvg = 16.7
    const tick = (time: number) => {
      raf = requestAnimationFrame(tick)
      if (document.hidden) return
      // Ukur ritme frame: jika perangkat tidak sanggup 60 fps, turunkan
      // beban ke ~30 fps secara otomatis agar gulir tetap mulus.
      const gap = lastDraw ? time - lastDraw : 16.7
      if (gap > 0 && gap < 120) frameAvg += (gap - frameAvg) * 0.08
      if (!minFrame && frameAvg > 26) minFrame = 33
      if (time - lastDraw < minFrame - 1) return
      const rect = track.getBoundingClientRect()
      if (rect.bottom <= 0) {
        lastDraw = time
        return
      }
      lastDraw = time
      const total = rect.height - window.innerHeight
      const target = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0
      const dt = last ? Math.min(0.1, (time - last) / 1000) : 0.016
      last = time
      smoothP = reduce ? target : smoothP + (target - smoothP) * Math.min(1, dt * 5.5)
      if (Math.abs(target - smoothP) < 0.00005) smoothP = target
      const p = smoothP
      const hero = Math.min(1, p / 0.13)
      root.style.setProperty('--p', p.toFixed(4))
      root.style.setProperty('--hero', hero.toFixed(4))
      root.style.setProperty('--flash', Math.max(0, 1 - Math.abs(hero - 0.8) / 0.1).toFixed(3))
      // Judul membesar dari titik huruf O sampai kamera "masuk" ke dalamnya.
      const fade = (a: number, b: number) => Math.min(1, Math.max(0, (hero - a) / (b - a)))
      root.style.setProperty('--ts', (1 + Math.pow(hero, 2.2) * 12).toFixed(3))
      root.style.setProperty('--title-o', (1 - fade(0.55, 0.85)).toFixed(3))
      root.style.setProperty('--copy-o', (1 - fade(0.02, 0.22)).toFixed(3))
      const slot = slotRef.current
      if (slot && hero < 1 && slot.parentElement) {
        slot.parentElement.style.transformOrigin = `${slot.offsetLeft + slot.offsetWidth / 2}px ${slot.offsetTop + slot.offsetHeight / 2}px`
      }
      if (lastHero < 0.75 && hero >= 0.75) audioRef.current?.shatter()
      lastHero = hero
      const index = chapterIndexAt(p)
      if (index !== chapterRef.current) {
        chapterRef.current = index
        setChapter(index)
        audioRef.current?.chime(index)
      }
      if (rect.bottom > 0) worldRef.current?.frame(p, time)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => () => audioRef.current?.dispose(), [])

  const jump = useCallback((id: ChapterId) => {
    const track = trackRef.current
    if (!track) return
    const top = track.getBoundingClientRect().top + window.scrollY
    const total = track.offsetHeight - window.innerHeight
    window.scrollTo({ top: top + CHAPTER_ANCHORS[id] * total, behavior: reducedMotion() ? 'auto' : 'smooth' })
  }, [])

  async function toggleSound() {
    if (!audioRef.current) audioRef.current = new StoryAudio()
    if (sound) {
      setSound(false)
      await audioRef.current.disable()
    } else {
      const ok = await audioRef.current.enable()
      setSound(ok)
    }
  }

  const railItems = CHAPTERS.filter((c) => c.id !== 'kumpul')

  return (
    <div className="story" ref={rootRef} data-chapter={active.id} data-gl={gl}>
      <div className="story-track" ref={trackRef}>
        <div className="story-viewport">
          <div className="story-stage" ref={stageRef} />
          <div className="story-fallback" aria-hidden="true" />
          <div className="story-flash" aria-hidden="true" />

          <header className="story-hero" inert={chapter > 0}>
            <h1 id="hero-title" className="story-title" aria-label="Kisah Algoritma">
              <span className="story-script" aria-hidden="true">
                kisah
              </span>
              <span className="story-word" aria-hidden="true">
                ALG
                <span className="o-slot" ref={slotRef}>
                  <i />
                </span>
                <br className="story-break" />
                RITMA
              </span>
            </h1>
            <p className="story-tagline">Setiap langkah punya cerita</p>
            <div className="story-actions">
              <button type="button" className="story-button" onClick={() => jump('asal')}>
                Mulai perjalanan
              </button>
              <button type="button" className="story-link" onClick={() => jump('rancang')}>
                Lewati ke laboratorium
              </button>
            </div>
          </header>

          {CHAPTERS.map((c, i) =>
            c.caption && c.id !== 'rancang' ? (
              <section key={c.id} className="story-caption" data-active={i === chapter} inert={i !== chapter} aria-label={c.label ?? 'Peralihan'}>
                <span className="story-tick" aria-hidden="true" />
                <p className="story-caption-text">{c.caption}</p>
                {(c.id === 'urut' || c.id === 'rute' || c.id === 'logika') && (
                  <p className="story-readout" ref={readouts[c.id]} aria-hidden="true" />
                )}
                {c.lab && (
                  <button type="button" className="story-lablink" onClick={() => onNavigate(c.lab!)}>
                    Coba di {c.labName} <ArrowRight size={13} />
                  </button>
                )}
              </section>
            ) : null,
          )}

          <div className="story-mark" aria-hidden="true">
            {CHAPTERS.map((c, i) =>
              c.numeral ? (
                <div key={c.id} data-active={i === chapter}>
                  <b>{c.numeral}</b>
                  <span>{c.label}</span>
                </div>
              ) : null,
            )}
          </div>

          <nav className="story-rail" aria-label="Babak cerita">
            {railItems.map((c) => {
              const idx = CHAPTERS.indexOf(c)
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-current={idx === chapter || (c.id === 'logika' && active.id === 'kumpul') ? 'step' : undefined}
                  onClick={() => jump(c.id)}
                >
                  <span>{c.numeral ? c.numeral + ' · ' + c.label : c.id === 'pembuka' ? 'Pembuka' : 'Rancang'}</span>
                </button>
              )
            })}
          </nav>

          <p className="story-hint" aria-hidden="true">
            Gulir untuk menjelajah
          </p>

          <button type="button" className="story-sound" aria-pressed={sound} onClick={toggleSound}>
            {sound ? <Volume2 size={14} /> : <VolumeX size={14} />} Suara {sound ? 'nyala' : 'mati'}
          </button>

          <section className="story-config" data-active={configOpen} inert={!configOpen} aria-labelledby="config-title">
            <div className="config-head">
              <span className="story-tick" aria-hidden="true" />
              <h2 id="config-title">Rancang permata algoritmamu</h2>
            </div>
            <div className="config-menu" role="tablist" aria-label="Bagian permata">
              {(
                [
                  ['bentuk', 'Bentuk'],
                  ['material', 'Material'],
                  ['warna', 'Warna'],
                  ['lab', 'Laboratorium'],
                ] as const
              ).map(([id, name]) => (
                <button key={id} type="button" role="tab" aria-selected={configTab === id} onClick={() => setConfigTab(id)}>
                  {name}
                </button>
              ))}
            </div>
            <div className="config-panel" role="tabpanel" aria-label={configTab}>
              {configTab === 'bentuk' && (
                <div className="swatch-grid">
                  {GEM_SHAPES.map((s) => (
                    <button key={s.id} type="button" className="swatch" aria-pressed={gem.shape === s.id} aria-label={s.name} title={s.name} onClick={() => setGem({ ...gem, shape: s.id })}>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d={SHAPE_ICONS[s.id]} />
                      </svg>
                    </button>
                  ))}
                </div>
              )}
              {configTab === 'material' && (
                <div className="swatch-grid">
                  {GEM_MATERIALS.map((m) => (
                    <button key={m.id} type="button" className="swatch" aria-pressed={gem.material === m.id} aria-label={m.name} title={m.name} onClick={() => setGem({ ...gem, material: m.id })}>
                      <i style={{ background: m.swatch }} />
                    </button>
                  ))}
                </div>
              )}
              {configTab === 'warna' && (
                <div className="swatch-grid tint-grid">
                  {GEM_TINTS.map((t) => (
                    <button key={t.id} type="button" className="swatch" aria-pressed={gem.tint === t.id} aria-label={'Warna ' + t.name} title={t.name} onClick={() => setGem({ ...gem, tint: t.id })}>
                      <i className={'tint-' + t.id} />
                      <span>{t.name}</span>
                    </button>
                  ))}
                </div>
              )}
              {configTab === 'lab' && (
                <div className="lab-choices">
                  {LABS.map((l) => (
                    <button key={l.id} type="button" aria-pressed={lab === l.id} aria-label={'Tujuan: ' + l.name} onClick={() => setLab(l.id)}>
                      <l.icon size={16} aria-hidden="true" />
                      <span>{l.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="config-foot">
              <p aria-hidden="true">{gl === 'ready' ? 'Seret permata untuk memutar' : GEM_MATERIALS.find((m) => m.id === gem.material)?.name}</p>
              <button type="button" className="story-button" onClick={() => onNavigate(lab)}>
                Masuk ke {LAB_LABEL[lab]} <ArrowRight size={14} />
              </button>
            </div>
          </section>
        </div>
      </div>

      <section className="story-index" aria-labelledby="index-title">
        <p className="story-index-kicker">
          <span className="story-tick" aria-hidden="true" /> Indeks
        </p>
        <h2 id="index-title">
          Empat ruang untuk <em>menyaksikan</em> cara komputer berpikir
        </h2>
        <ol>
          {LABS.map((l, i) => (
            <li key={l.id}>
              <button type="button" onClick={() => onNavigate(l.id)}>
                <span className="index-num">{['I', 'II', 'III', 'IV'][i]}</span>
                <span className="index-name">{l.name}</span>
                <span className="index-note">{l.note}</span>
                <ArrowRight className="index-arrow" size={20} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
