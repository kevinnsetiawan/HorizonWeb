import { useState } from 'react'
import { ArrowRight, BookOpen } from 'lucide-react'
import { HeroScene3D } from './three/HeroScene3D'
import type { Specimen } from './three/specimens'
import './DashboardHome.css'

export type DashboardTab = 'home' | 'sorting' | 'pathfinding' | 'logic' | 'quiz'

interface DashboardHomeProps {
  onNavigate: (tab: DashboardTab) => void
  onOpenStory: () => void
}

interface LabEntry {
  id: Exclude<DashboardTab, 'home'>
  title: string
  subtitle: string
  detail: string
  preview: Specimen
}

const LAB_ENTRIES: LabEntry[] = [
  {
    id: 'sorting',
    title: 'Arena Sorting 3D',
    subtitle: 'Bubble, Selection, Insertion & Quick Sort dengan jejak pseudocode.',
    detail: '4 algoritma',
    preview: 'sorting',
  },
  {
    id: 'pathfinding',
    title: 'Labirin Pathfinding 3D',
    subtitle: 'Gambar rintangan di grid 10 × 16 dan bandingkan BFS, Dijkstra, serta A*.',
    detail: '3 algoritma',
    preview: 'network',
  },
  {
    id: 'logic',
    title: 'PCB Gerbang Logika 3D',
    subtitle: 'Sakelar biner untuk AND, OR, NOT, XOR, NAND & Half-Adder.',
    detail: '6 sirkuit',
    preview: 'chip',
  },
  {
    id: 'quiz',
    title: 'Kuis Evaluasi',
    subtitle: 'Enam soal lintas topik dengan pembahasan instan dan skor otomatis.',
    detail: '6 soal',
    preview: 'knot',
  },
]

export function DashboardHome({ onNavigate, onOpenStory }: DashboardHomeProps) {
  const [preview, setPreview] = useState<Specimen>('network')

  return (
    <section className="dashboard-hero" aria-labelledby="dashboard-title">
      <div className="dashboard-hero__scene" aria-hidden="true">
        <div className="dashboard-hero__specimen">
          <HeroScene3D kind={preview} rotating />
        </div>
      </div>

      <div className="dashboard-hero__intro">
        <p className="dashboard-kicker">AlgoVis Studio</p>
        <h1 id="dashboard-title" className="dashboard-title">
          Belajar algoritma lewat simulasi ruang 3D.
        </h1>
        <p className="dashboard-lede">
          Ubah konsep abstrak informatika menjadi eksperimen visual yang bisa diputar,
          dijeda per langkah, dan dimodifikasi langsung di browser.
        </p>

        <div className="dashboard-actions">
          <button
            type="button"
            className="dash-button dash-button--primary"
            onClick={() => onNavigate('sorting')}
          >
            Mulai simulasi <ArrowRight size={17} aria-hidden="true" />
          </button>
          <button type="button" className="dash-button" onClick={onOpenStory}>
            <BookOpen size={16} aria-hidden="true" /> Buka Kisah Algoritma
          </button>
          <button
            type="button"
            className="dash-button dash-button--ghost"
            onClick={() => onNavigate('quiz')}
          >
            Kuis evaluasi
          </button>
        </div>
      </div>

      <div className="dashboard-hero__labs" role="group" aria-label="Pilih laboratorium">
        {LAB_ENTRIES.map((lab, i) => (
          <button
            key={lab.id}
            type="button"
            className="dash-card"
            onMouseEnter={() => setPreview(lab.preview)}
            onFocus={() => setPreview(lab.preview)}
            onClick={() => onNavigate(lab.id)}
          >
            <span className="dash-card__index" aria-hidden="true">
              {['I', 'II', 'III', 'IV'][i]}
            </span>
            <h2>{lab.title}</h2>
            <p>{lab.subtitle}</p>
            <span className="dash-card__foot">
              <span>{lab.detail}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}
