import { useEffect, useState } from 'react'
import { ArrowDown, ArrowRight, Box, Move, Pause, Play } from 'lucide-react'
import { HeroScene3D } from './three/HeroScene3D'

export type DashboardTab = 'home' | 'sorting' | 'pathfinding' | 'logic' | 'quiz'

const modules = [
  {
    id: 'sorting',
    art: 'sorting',
    title: 'Sorting',
    text: 'Ikuti setiap perbandingan dan pertukaran hingga data terurut.',
    detail: '4 algoritma',
  },
  {
    id: 'pathfinding',
    art: 'network',
    title: 'Pathfinding',
    text: 'Bangun labirin dan temukan jalur terpendek melintasi grid.',
    detail: '3 algoritma',
  },
  {
    id: 'logic',
    art: 'chip',
    title: 'Gerbang logika',
    text: 'Ubah input biner dan telusuri aliran sinyal dalam sirkuit.',
    detail: '6 sirkuit',
  },
] as const
const models = [
  { id: 'knot', tab: 'Simpul', name: 'Simpul torus', code: 'T(2,3)', target:'sorting', action:'Coba lab sorting' },
  { id: 'sorting', tab: 'Batang', name: 'Susunan batang', code: 'A[i]', target:'sorting', action:'Coba lab sorting' },
  { id: 'network', tab: 'Medan', name: 'Medan pencarian', code: 'G(V,E)', target:'pathfinding', action:'Coba lab pathfinding' },
  { id: 'chip', tab: 'Sirkuit', name: 'Sirkuit logika', code: '0 / 1', target:'logic', action:'Coba lab logika' },
] as const

export function DashboardHome({
  onNavigate,
}: {
  onNavigate: (tab: DashboardTab) => void
}) {
  const [modelIndex, setModelIndex] = useState(0)
  const [rotating, setRotating] = useState(
    () => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const change = () => setRotating(!media.matches)
    media?.addEventListener('change', change)
    return () => media?.removeEventListener('change', change)
  }, [])
  const model = models[modelIndex]

  return (
    <>
      <section className="hero-spread" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h1 id="hero-title">
            Algoritma
            <br />
            dalam gerak.
          </h1>
          <p className="hero-deck">
            Lihat bagaimana komputer mengurutkan angka, memilih jalan, dan menjumlahkan bit. Kamu memegang kendali di setiap langkah.
          </p>
          <div className="hero-actions">
            <button
              className="primary-action"
              onClick={() => onNavigate(model.target)}
            >
              {model.action} <ArrowRight size={17} aria-hidden="true" />
            </button>
            <a className="text-action" href="#laboratorium">
              Lihat semua lab <ArrowDown size={14} />
            </a>
          </div>
        </div>
        <figure className="specimen-instrument">
          <div className="instrument-head">
            <span className="instrument-notation">{model.code}</span>
            <button
              aria-label={rotating ? 'Jeda rotasi' : 'Putar otomatis'}
              title={rotating ? 'Jeda rotasi' : 'Putar otomatis'}
              onClick={() => setRotating(!rotating)}
            >
              {rotating ? <Pause size={13} /> : <Play size={13} />}
            </button>
          </div>
          <div className={'specimen-stage model-' + model.id}>
            <div className="orbit-guide" aria-hidden="true" />
            <div className="orbit-guide minor" aria-hidden="true" />
            <i className="fiducial one" aria-hidden="true" />
            <i className="fiducial two" aria-hidden="true" />
            <HeroScene3D
              kind={model.id}
              interactive
              rotating={rotating}
              label={
                model.name +
                '. Seret atau gunakan tombol panah untuk memutar. Tekan plus atau minus untuk memperbesar atau memperkecil.'
              }
            />
          </div>
          <figcaption>
            <div className="model-caption">
              <div className="model-name">
                <Box size={15} /> {model.name}
              </div>
              <span className="orbit-hint">
                <Move size={12} /> Seret untuk memutar
              </span>
            </div>
            <div className="model-switch" aria-label="Pilih objek">
              {models.map((m, i) => (
                <button
                  key={m.id}
                  aria-pressed={i === modelIndex}
                  onClick={() => setModelIndex(i)}
                >
                  {m.tab}
                </button>
              ))}
            </div>
          </figcaption>
        </figure>
      </section>

      <section
        className="module-index"
        id="laboratorium"
        aria-labelledby="index-heading"
      >
        <div className="module-heading">
          <h2 id="index-heading">Pilih laboratorium</h2>
        </div>
        <div className="module-cards">
          {modules.map(({ id, art, title, detail, text }) => (
            <button
              key={id}
              className={'module-card module-' + id}
              onClick={() => onNavigate(id)}
            >
              <div className="module-art">
                <HeroScene3D kind={art} />
              </div>
              <div className="module-body">
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
              <span className="module-detail">{detail}</span>
              <ArrowRight
                size={20}
                className="module-enter"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </section>
      <section className="home-quiz" aria-labelledby="home-quiz-heading">
        <div><h2 id="home-quiz-heading">Sudah mencoba lab?</h2><p>Uji pemahamanmu lewat enam soal dari ketiga laboratorium.</p></div>
        <button onClick={()=>onNavigate('quiz')}>Buka kuis <ArrowRight size={17}/></button>
      </section>
    </>
  )
}
