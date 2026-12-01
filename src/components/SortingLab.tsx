import { useEffect, useMemo, useState } from 'react'
import {
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
} from 'lucide-react'
import {
  generateSortingSteps,
  SORTING_METADATA,
  type SortingAlgorithm,
} from '../algorithms/sorting'
import { SortingScene3D } from './three/SortingScene3D'

const DEFAULT_ARRAY = [42, 17, 65, 9, 31, 54, 23, 38]

function createRandomArray(length = 8): number[] {
  return Array.from({ length }, () => Math.floor(Math.random() * 80) + 10)
}

export function SortingLab() {
  const [algorithm, setAlgorithm] = useState<SortingAlgorithm>('bubble')
  const [inputArray, setInputArray] = useState<number[]>(DEFAULT_ARRAY)
  const [customText, setCustomText] = useState(DEFAULT_ARRAY.join(', '))
  const [customError, setCustomError] = useState('')
  const [stepIndex, setStepIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [speedMs, setSpeedMs] = useState(380)

  const steps = useMemo(
    () => generateSortingSteps(algorithm, inputArray),
    [algorithm, inputArray],
  )

  const currentStep = steps[Math.min(stepIndex, steps.length - 1)]
  const meta = SORTING_METADATA[algorithm]

  useEffect(() => {
    if (!isPlaying) return
    if (stepIndex >= steps.length - 1) {
      setIsPlaying(false)
      return
    }
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => Math.min(prev + 1, steps.length - 1))
    }, speedMs)
    return () => window.clearTimeout(timer)
  }, [isPlaying, stepIndex, steps.length, speedMs])

  const handleAlgorithmChange = (algo: SortingAlgorithm) => {
    setIsPlaying(false)
    setAlgorithm(algo)
    setStepIndex(0)
  }

  const handleRandomize = () => {
    const next = createRandomArray(8)
    setIsPlaying(false)
    setInputArray(next)
    setCustomText(next.join(', '))
    setCustomError('')
    setStepIndex(0)
  }

  const handleApplyCustom = () => {
    const parsed = customText
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => !Number.isNaN(n) && n > 0 && n <= 100)

    if (parsed.length < 3 || parsed.length > 14) {
      setCustomError('Masukkan 3 sampai 14 angka antara 1–100 (pisahkan dengan koma).')
      return
    }
    setCustomError('')
    setIsPlaying(false)
    setInputArray(parsed)
    setStepIndex(0)
  }

  return (
    <section aria-labelledby="sorting-heading" className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 id="sorting-heading" className="text-2xl font-bold text-slate-900 dark:text-white">
            Arena Visualisasi Sorting
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Amati bagaimana komputer mengurutkan data langkah demi langkah beserta jejak pseudocode-nya.
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Pilih algoritma sorting">
          {(Object.keys(SORTING_METADATA) as SortingAlgorithm[]).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={algorithm === key}
              onClick={() => handleAlgorithmChange(key)}
              className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                algorithm === key
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {SORTING_METADATA[key].name}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Visualization + Pseudocode */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          {/* Legend */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-xs font-medium text-slate-600 dark:text-slate-300">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-indigo-500" /> Belum Terurut
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-amber-400" /> Dibandingkan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-rose-500" /> Ditukar / Disisipkan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-sm bg-emerald-500" /> Posisi Final
              </span>
            </div>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              Langkah {stepIndex + 1} / {steps.length}
            </span>
          </div>

          {/* 3D WebGL Stage */}
          <SortingScene3D step={currentStep} />

          {/* Live Narration */}
          <div
            role="status"
            aria-live="polite"
            className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-sm font-medium text-indigo-950 dark:border-indigo-900/50 dark:bg-indigo-950/40 dark:text-indigo-200"
          >
            {currentStep.description}
          </div>

          {/* Playback Controls */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Reset ke langkah awal"
                onClick={() => {
                  setIsPlaying(false)
                  setStepIndex(0)
                }}
                className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Langkah sebelumnya"
                disabled={stepIndex === 0}
                onClick={() => {
                  setIsPlaying(false)
                  setStepIndex((p) => Math.max(0, p - 1))
                }}
                className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <SkipBack className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (stepIndex >= steps.length - 1) setStepIndex(0)
                  setIsPlaying((p) => !p)
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {isPlaying ? 'Jeda' : stepIndex >= steps.length - 1 ? 'Ulangi' : 'Putar'}
              </button>
              <button
                type="button"
                aria-label="Langkah berikutnya"
                disabled={stepIndex >= steps.length - 1}
                onClick={() => {
                  setIsPlaying(false)
                  setStepIndex((p) => Math.min(steps.length - 1, p + 1))
                }}
                className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <SkipForward className="h-4 w-4" />
              </button>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              Kecepatan:
              <input
                type="range"
                min={60}
                max={900}
                step={20}
                value={960 - speedMs}
                onChange={(e) => setSpeedMs(960 - Number(e.target.value))}
                className="accent-indigo-600"
              />
            </label>
          </div>
        </div>

        {/* Side Panel: Pseudocode + Metrics + Custom Input */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Jejak Pseudocode
            </h3>
            <pre className="mt-3 space-y-1 overflow-x-auto rounded-xl bg-slate-950 p-3 text-xs leading-relaxed text-slate-300">
              {meta.pseudocode.map((line, i) => (
                <div
                  key={i}
                  className={`rounded px-2 py-0.5 transition ${
                    currentStep.activeLine === i
                      ? 'bg-indigo-600/40 font-semibold text-white'
                      : 'opacity-75'
                  }`}
                >
                  {line}
                </div>
              ))}
            </pre>

            <div className="mt-4 grid grid-cols-2 gap-2 text-center">
              <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/70">
                <div className="text-xs text-slate-500 dark:text-slate-400">Perbandingan</div>
                <div className="text-lg font-bold text-slate-900 dark:text-white">
                  {currentStep.comparisons}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/70">
                <div className="text-xs text-slate-500 dark:text-slate-400">Pertukaran</div>
                <div className="text-lg font-bold text-slate-900 dark:text-white">
                  {currentStep.swaps}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/70">
                <div className="text-xs text-slate-500 dark:text-slate-400">Waktu Rata-rata</div>
                <div className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400">
                  {meta.timeAvg}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/70">
                <div className="text-xs text-slate-500 dark:text-slate-400">Memori</div>
                <div className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  {meta.space}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Sparkles className="h-4 w-4 text-amber-500" />
              Analogi Dunia Nyata
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {meta.analogy}
            </p>

            <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
              <label
                htmlFor="custom-array-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Data Kustom (3–14 angka, 1–100)
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="custom-array-input"
                  type="text"
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <button
                  type="button"
                  onClick={handleApplyCustom}
                  className="shrink-0 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-700"
                >
                  Terapkan
                </button>
              </div>
              {customError && <p className="mt-1 text-xs text-rose-600">{customError}</p>}
              <button
                type="button"
                onClick={handleRandomize}
                className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Shuffle className="h-3.5 w-3.5" /> Acak Data Baru
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
