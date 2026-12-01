import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { HeroScene3D, type HeroPreviewMode } from './three/HeroScene3D'
import './DashboardHome.css'

export type DashboardTab = 'home' | 'sorting' | 'pathfinding' | 'logic' | 'quiz'

interface DashboardHomeProps {
  darkMode: boolean
  onNavigate: (tab: DashboardTab) => void
}

interface LabEntry {
  id: Exclude<DashboardTab, 'home' | 'quiz'>
  title: string
  subtitle: string
  preview: HeroPreviewMode
}

const LAB_ENTRIES: LabEntry[] = [
  {
    id: 'sorting',
    title: 'Arena Sorting 3D',
    subtitle: 'Bubble, Selection, Insertion & Quick Sort dengan jejak pseudocode.',
    preview: 'sorting',
  },
  {
    id: 'pathfinding',
    title: 'Labirin Pathfinding 3D',
    subtitle: 'Gambar rintangan di grid 3D dan bandingkan BFS, Dijkstra, serta A*.',
    preview: 'network',
  },
  {
    id: 'logic',
    title: 'PCB Gerbang Logika 3D',
    subtitle: 'Sakelar biner 3D untuk AND, OR, NOT, XOR, NAND & Half-Adder.',
    preview: 'core',
  },
]

export function DashboardHome({ darkMode, onNavigate }: DashboardHomeProps) {
  const [activePreview, setActivePreview] = useState<HeroPreviewMode>('network')

  return (
    <section className="dashboard-hero" aria-labelledby="dashboard-title">
      <div className="dashboard-hero__scene">
        <HeroScene3D mode={activePreview} darkMode={darkMode} />
      </div>

      <p className="pointer-events-none text-sm font-semibold uppercase tracking-[0.2em] text-blue-700 dark:text-zinc-400">
        AlgoVis Studio
      </p>

      <div className="dashboard-hero__intro">
        <h1 id="dashboard-title" className="dashboard-hero__title font-bold">
          Belajar algoritma lewat simulasi ruang 3D.
        </h1>
        <p className="mt-5 max-w-[43rem] text-base leading-relaxed text-slate-700 sm:text-[clamp(1.125rem,1.4vw,1.5rem)] dark:text-zinc-300">
          Ubah konsep abstrak informatika menjadi eksperimen visual yang bisa diputar, dijeda per
          langkah, dan dimodifikasi langsung di browser.
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('sorting')}
            className="studio-primary pointer-events-auto inline-flex items-center gap-2 rounded-lg px-5 py-3 text-sm font-bold transition sm:text-base xl:px-7 xl:py-4 xl:text-lg"
          >
            Mulai Simulasi <ArrowRight aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('quiz')}
            className="pointer-events-auto rounded-lg border border-[#acbfdc] bg-white/80 px-4 py-3 text-sm font-semibold text-slate-800 transition hover:border-blue-400 hover:bg-white sm:text-base xl:px-6 xl:py-4 xl:text-lg dark:border-white/25 dark:bg-zinc-950/60 dark:text-zinc-200 dark:hover:border-white/50 dark:hover:bg-zinc-950/60 dark:hover:text-white"
          >
            Kuis Evaluasi
          </button>
        </div>
      </div>

      <section
        className="dashboard-hero__labs grid gap-3 md:grid-cols-3 lg:gap-5"
        aria-label="Pilih Laboratorium 3D"
      >
        {LAB_ENTRIES.map((lab) => (
          <button
            key={lab.id}
            type="button"
            onMouseEnter={() => setActivePreview(lab.preview)}
            onFocus={() => setActivePreview(lab.preview)}
            onClick={() => onNavigate(lab.id)}
            className="studio-panel pointer-events-auto rounded-3xl border p-5 text-left transition hover:border-blue-400 hover:bg-white xl:px-7 dark:hover:border-white/20 dark:hover:bg-zinc-800"
          >
            <h2 className="text-base font-bold sm:text-lg xl:text-[1.4rem]">{lab.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600 xl:text-base dark:text-zinc-400">
              {lab.subtitle}
            </p>
          </button>
        ))}
      </section>
    </section>
  )
}
