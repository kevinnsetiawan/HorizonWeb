import { useEffect, useMemo, useState } from 'react'
import { Flag, MapPin, Pause, Play, RotateCcw, SkipBack, SkipForward, Sparkles } from 'lucide-react'
import {
  generateMazePreset,
  generatePathfindingSteps,
  PATHFINDING_METADATA,
  toKey,
  type Coord,
  type PathfindingAlgorithm,
} from '../algorithms/pathfinding'
import { PathfindingScene3D } from './three/PathfindingScene3D'

const ROWS = 10
const COLS = 16
const DEFAULT_START: Coord = { row: 4, col: 2 }
const DEFAULT_END: Coord = { row: 4, col: 13 }

type EditTool = 'wall' | 'start' | 'end'

export function PathfindingLab() {
  const [algorithm, setAlgorithm] = useState<PathfindingAlgorithm>('astar')
  const [start, setStart] = useState<Coord>(DEFAULT_START)
  const [end, setEnd] = useState<Coord>(DEFAULT_END)
  const [walls, setWalls] = useState<Set<string>>(() =>
    generateMazePreset('corridor', ROWS, COLS, DEFAULT_START, DEFAULT_END),
  )
  const [editTool, setEditTool] = useState<EditTool>('wall')
  const [stepIndex, setStepIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [speedMs, setSpeedMs] = useState(90)

  const result = useMemo(
    () => generatePathfindingSteps(algorithm, ROWS, COLS, start, end, walls),
    [algorithm, start, end, walls],
  )

  const currentStep = result.steps[Math.min(stepIndex, result.steps.length - 1)]
  const meta = PATHFINDING_METADATA[algorithm]

  const visitedSet = useMemo(() => new Set(currentStep.visited), [currentStep.visited])

  useEffect(() => {
    if (!isPlaying) return
    if (stepIndex >= result.steps.length - 1) {
      setIsPlaying(false)
      return
    }
    const timer = window.setTimeout(() => {
      setStepIndex((p) => Math.min(p + 1, result.steps.length - 1))
    }, speedMs)
    return () => window.clearTimeout(timer)
  }, [isPlaying, stepIndex, result.steps.length, speedMs])

  const handleCellInteract = (row: number, col: number, isClick = false) => {
    const key = toKey(row, col)
    const startKey = toKey(start.row, start.col)
    const endKey = toKey(end.row, end.col)

    setIsPlaying(false)
    setStepIndex(0)

    if (editTool === 'start' && isClick) {
      if (key === endKey) return
      setWalls((prev) => {
        const next = new Set(prev)
        next.delete(key)
        return next
      })
      setStart({ row, col })
      return
    }

    if (editTool === 'end' && isClick) {
      if (key === startKey) return
      setWalls((prev) => {
        const next = new Set(prev)
        next.delete(key)
        return next
      })
      setEnd({ row, col })
      return
    }

    if (key === startKey || key === endKey) return
    setWalls((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const applyPreset = (preset: 'open' | 'corridor' | 'zigzag') => {
    setIsPlaying(false)
    setStepIndex(0)
    setWalls(generateMazePreset(preset, ROWS, COLS, start, end))
  }

  return (
    <section
      aria-labelledby="pathfinding-heading"
      className="space-y-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 id="pathfinding-heading" className="text-2xl font-bold text-slate-900 dark:text-white">
            Lab Pencarian Rute (Pathfinding)
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Gambar rintangan di grid, lalu bandingkan cara BFS, Dijkstra, dan A* menemukan jalan terpendek.
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Pilih algoritma pathfinding">
          {(Object.keys(PATHFINDING_METADATA) as PathfindingAlgorithm[]).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={algorithm === key}
              onClick={() => {
                setIsPlaying(false)
                setAlgorithm(key)
                setStepIndex(0)
              }}
              className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                algorithm === key
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {PATHFINDING_METADATA[key].name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          {/* Toolbar */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setEditTool('wall')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  editTool === 'wall'
                    ? 'bg-slate-900 text-white dark:bg-indigo-600'
                    : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                Gambar Tembok
              </button>
              <button
                type="button"
                onClick={() => setEditTool('start')}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  editTool === 'start'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <MapPin className="h-3.5 w-3.5" /> Pindah Start
              </button>
              <button
                type="button"
                onClick={() => setEditTool('end')}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  editTool === 'end'
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Flag className="h-3.5 w-3.5" /> Pindah Target
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => applyPreset('open')}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Bersihkan
              </button>
              <button
                type="button"
                onClick={() => applyPreset('corridor')}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Preset Koridor
              </button>
              <button
                type="button"
                onClick={() => applyPreset('zigzag')}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Preset Labirin
              </button>
            </div>
          </div>

          {/* Interactive 3D Maze */}
          <PathfindingScene3D
            rows={ROWS}
            cols={COLS}
            start={start}
            end={end}
            walls={walls}
            step={currentStep}
            onTileClick={(r, c) => handleCellInteract(r, c, true)}
          />

          {/* Legend */}
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-emerald-500" /> Start
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-rose-500" /> Target
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-slate-800 dark:bg-slate-600" /> Tembok
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-amber-300" /> Antrean (Frontier)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-sky-200 dark:bg-sky-800" /> Sudah Diperiksa
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-indigo-600" /> Rute Terpendek
            </span>
          </div>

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
                aria-label="Reset simulasi"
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
                  if (stepIndex >= result.steps.length - 1) setStepIndex(0)
                  setIsPlaying((p) => !p)
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {isPlaying ? 'Jeda' : stepIndex >= result.steps.length - 1 ? 'Ulangi' : 'Cari Rute'}
              </button>
              <button
                type="button"
                aria-label="Langkah berikutnya"
                disabled={stepIndex >= result.steps.length - 1}
                onClick={() => {
                  setIsPlaying(false)
                  setStepIndex((p) => Math.min(result.steps.length - 1, p + 1))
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
                min={20}
                max={250}
                step={10}
                value={270 - speedMs}
                onChange={(e) => setSpeedMs(270 - Number(e.target.value))}
                className="accent-indigo-600"
              />
            </label>
          </div>
        </div>

        {/* Info & Metrics */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Statistik Pencarian
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-2.5 text-center">
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                <div className="text-xs text-slate-500 dark:text-slate-400">Sel Diperiksa</div>
                <div className="text-xl font-bold text-slate-900 dark:text-white">
                  {visitedSet.size}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                <div className="text-xs text-slate-500 dark:text-slate-400">Panjang Rute</div>
                <div className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
                  {result.pathFound ? `${result.pathLength} sel` : 'Buntu'}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                <div className="text-xs text-slate-500 dark:text-slate-400">Pakai Heuristik?</div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {meta.usesHeuristic ? 'Ya (Manhattan)' : 'Tidak'}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                <div className="text-xs text-slate-500 dark:text-slate-400">Langkah</div>
                <div className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                  {stepIndex + 1}/{result.steps.length}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">{meta.name}</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {meta.description}
            </p>
            <div className="mt-4 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Sparkles className="h-4 w-4 text-amber-500" />
              Analogi Dunia Nyata
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {meta.analogy}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
