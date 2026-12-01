import { useState } from 'react'
import { ArrowRight, ArrowUpRight, MousePointerClick, Move3d } from 'lucide-react'
import { HeroScene3D, type HeroPreviewMode } from './three/HeroScene3D'

export type DashboardTab = 'home' | 'sorting' | 'pathfinding' | 'logic' | 'quiz'

interface DashboardHomeProps {
  onNavigate: (tab: DashboardTab) => void
}

interface LabEntry {
  id: Exclude<DashboardTab, 'home' | 'quiz'>
  code: string
  title: string
  subtitle: string
  preview: HeroPreviewMode
  metrics: string
}

const LAB_ENTRIES: LabEntry[] = [
  {
    id: 'sorting',
    code: '01',
    title: 'Arena Sorting 3D',
    subtitle: 'Bubble, Selection, Insertion & Quick Sort dengan jejak pseudocode.',
    preview: 'sorting',
    metrics: '4 Algoritma • Step-by-Step',
  },
  {
    id: 'pathfinding',
    code: '02',
    title: 'Labirin Pathfinding 3D',
    subtitle: 'Gambar rintangan di grid 3D dan bandingkan BFS, Dijkstra, serta A*.',
    preview: 'network',
    metrics: 'Grid 10×16 • Raycaster',
  },
  {
    id: 'logic',
    code: '03',
    title: 'PCB Gerbang Logika 3D',
    subtitle: 'Sakelar biner 3D untuk AND, OR, NOT, XOR, NAND & Half-Adder.',
    preview: 'core',
    metrics: '6 Sirkuit • Live Truth Table',
  },
]

export function DashboardHome({ onNavigate }: DashboardHomeProps) {
  const [activePreview, setActivePreview] = useState<HeroPreviewMode>('core')

  return (
    <div className="space-y-8 pt-2">
      {/* Balanced 12-Column Split: Editorial Left + 3D Viewport Right */}
      <section className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-3">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400">
              AlgoVis Studio
            </p>
            <h1 className="text-4xl font-bold leading-[1.1] tracking-tight text-zinc-900 sm:text-5xl dark:text-zinc-50">
              Belajar algoritma lewat simulasi ruang 3D.
            </h1>
            <p className="text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-400">
              Ubah konsep abstrak informatika menjadi eksperimen visual yang bisa diputar, dijeda per
              langkah, dan dimodifikasi langsung di browser.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('sorting')}
              className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
            >
              Mulai Simulasi <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:border-zinc-400 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-white"
            >
              Kuis Evaluasi
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-5 border-t border-zinc-200 pt-5 text-xs text-zinc-500 dark:border-zinc-800/90 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <Move3d className="h-3.5 w-3.5 text-zinc-400" /> Seret untuk Putar 3D
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MousePointerClick className="h-3.5 w-3.5 text-zinc-400" /> Klik Objek untuk Edit
            </span>
          </div>
        </div>

        {/* 3D WebGL Viewport */}
        <div className="lg:col-span-7">
          <div className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-950 dark:border-zinc-800/90">
            <div className="pointer-events-none absolute left-4 top-4 z-10 flex items-center gap-2 font-mono text-[11px] text-zinc-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>WEBGL VIEWPORT</span>
            </div>

            <div className="absolute right-3 top-3 z-10 flex gap-1 rounded-lg border border-zinc-800 bg-zinc-900/85 p-1 backdrop-blur">
              {(
                [
                  { id: 'core', label: 'Core' },
                  { id: 'sorting', label: 'Sorting' },
                  { id: 'network', label: 'Grid' },
                ] as Array<{ id: HeroPreviewMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActivePreview(m.id)}
                  className={`rounded px-2.5 py-1 font-mono text-[11px] transition ${
                    activePreview === m.id
                      ? 'bg-zinc-100 font-semibold text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <HeroScene3D mode={activePreview} />

            <div className="pointer-events-none flex items-center justify-between border-t border-zinc-800/80 bg-zinc-950/90 px-4 py-2 font-mono text-[11px] text-zinc-500">
              <span>DRAG TO ORBIT • SCROLL TO ZOOM</span>
              <span>THREE.JS ENGINE</span>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Single-Row 3-Column Lab Dock */}
      <section aria-label="Pilih Laboratorium 3D">
        <div className="grid divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white md:grid-cols-3 md:divide-x md:divide-y-0 dark:divide-zinc-800/90 dark:border-zinc-800/90 dark:bg-zinc-900/40">
          {LAB_ENTRIES.map((lab) => {
            const isActive = activePreview === lab.preview
            return (
              <button
                key={lab.id}
                type="button"
                onMouseEnter={() => setActivePreview(lab.preview)}
                onClick={() => onNavigate(lab.id)}
                className={`group flex flex-col justify-between p-5 text-left transition ${
                  isActive
                    ? 'bg-zinc-50 dark:bg-zinc-900/80'
                    : 'hover:bg-zinc-50 dark:hover:bg-zinc-900/60'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="font-mono text-xs text-zinc-400 dark:text-zinc-500">
                    {lab.code} — {lab.metrics}
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-zinc-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-zinc-900 dark:text-zinc-600 dark:group-hover:text-zinc-100" />
                </div>

                <div className="mt-3">
                  <h2 className="text-base font-semibold text-zinc-900 transition group-hover:text-sky-600 dark:text-zinc-100 dark:group-hover:text-sky-400">
                    {lab.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                    {lab.subtitle}
                  </p>
                </div>
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
