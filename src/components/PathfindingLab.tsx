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
import { PATHFINDING_PALETTE } from './three/gridPalette'
import { PathfindingScene3D } from './three/PathfindingScene3D'

const ROWS = 10
const COLS = 16
const DEFAULT_START: Coord = { row: 4, col: 2 }
const DEFAULT_END: Coord = { row: 4, col: 13 }

const LEGEND_ITEMS = [
  ['start', 'Start'],
  ['target', 'Target'],
  ['wall', 'Tembok'],
  ['current', 'Sel Saat Ini'],
  ['frontier', 'Antrean (Frontier)'],
  ['visited', 'Sudah Diperiksa'],
  ['path', 'Rute Terpendek'],
] as const

const INACTIVE_CONTROL = 'bg-[#edf3fc] text-slate-700 hover:bg-blue-100 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700'
const OUTLINE_CONTROL = 'border-[#cbd8eb] text-slate-700 hover:bg-[#edf3fc] dark:border-white/15 dark:text-zinc-200 dark:hover:bg-zinc-800'

type EditTool = 'wall' | 'start' | 'end'

export function PathfindingLab({ darkMode }: { darkMode: boolean }) {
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
  const tileColors = PATHFINDING_PALETTE[darkMode ? 'dark' : 'light'].tiles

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
          <p className="text-sm text-slate-600 dark:text-zinc-300">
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
                algorithm === key ? 'studio-primary' : INACTIVE_CONTROL
              }`}
            >
              {PATHFINDING_METADATA[key].name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="studio-panel rounded-2xl border p-5 lg:col-span-2">
          {/* Toolbar */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                aria-pressed={editTool === 'wall'}
                onClick={() => setEditTool('wall')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  editTool === 'wall' ? 'studio-primary' : INACTIVE_CONTROL
                }`}
              >
                Gambar Tembok
              </button>
              <button
                type="button"
                aria-pressed={editTool === 'start'}
                onClick={() => setEditTool('start')}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  editTool === 'start' ? 'studio-primary' : INACTIVE_CONTROL
                }`}
              >
                <MapPin className="h-3.5 w-3.5" /> Pindah Start
              </button>
              <button
                type="button"
                aria-pressed={editTool === 'end'}
                onClick={() => setEditTool('end')}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  editTool === 'end' ? 'studio-primary' : INACTIVE_CONTROL
                }`}
              >
                <Flag className="h-3.5 w-3.5" /> Pindah Target
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => applyPreset('open')}
                className={`rounded-lg border px-2.5 py-1.5 font-medium ${OUTLINE_CONTROL}`}
              >
                Bersihkan
              </button>
              <button
                type="button"
                onClick={() => applyPreset('corridor')}
                className={`rounded-lg border px-2.5 py-1.5 font-medium ${OUTLINE_CONTROL}`}
              >
                Preset Koridor
              </button>
              <button
                type="button"
                onClick={() => applyPreset('zigzag')}
                className={`rounded-lg border px-2.5 py-1.5 font-medium ${OUTLINE_CONTROL}`}
              >
                Preset Labirin
              </button>
            </div>
          </div>

          {/* Interactive 3D Maze */}
          <PathfindingScene3D
            darkMode={darkMode}
            rows={ROWS}
            cols={COLS}
            start={start}
            end={end}
            walls={walls}
            step={currentStep}
            onTileClick={(r, c) => handleCellInteract(r, c, true)}
          />

          {/* Legend */}
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600 dark:text-zinc-300">
            {LEGEND_ITEMS.map(([key, label]) => (
              <span key={key} className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="size-3 rounded ring-1 ring-black/15 ring-inset dark:ring-white/20"
                  style={{ backgroundColor: `#${tileColors[key].toString(16).padStart(6, '0')}` }}
                />
                {label}
              </span>
            ))}
          </div>

          {/* Live Narration */}
          <div
            role="status"
            aria-live="polite"
            className="mt-4 rounded-xl border border-[#cbd8eb] bg-[#edf3fc] px-4 py-3 text-sm font-medium text-blue-950 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-200"
          >
            {currentStep.description}
          </div>

          {/* Playback Controls */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#e2eaf6] pt-4 dark:border-white/10">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Reset simulasi"
                onClick={() => {
                  setIsPlaying(false)
                  setStepIndex(0)
                }}
                className={`rounded-lg border p-2 ${OUTLINE_CONTROL}`}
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
                className={`rounded-lg border p-2 disabled:opacity-40 ${OUTLINE_CONTROL}`}
              >
                <SkipBack className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (stepIndex >= result.steps.length - 1) setStepIndex(0)
                  setIsPlaying((p) => !p)
                }}
                className="studio-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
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
                className={`rounded-lg border p-2 disabled:opacity-40 ${OUTLINE_CONTROL}`}
              >
                <SkipForward className="h-4 w-4" />
              </button>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-zinc-300">
              Kecepatan:
              <input
                type="range"
                min={20}
                max={250}
                step={10}
                value={270 - speedMs}
                onChange={(e) => setSpeedMs(270 - Number(e.target.value))}
                className="accent-blue-700 dark:accent-zinc-100 dark:[color-scheme:dark]"
              />
            </label>
          </div>
        </div>

        {/* Info & Metrics */}
        <div className="space-y-4">
          <div className="studio-panel rounded-2xl border p-5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-blue-700 dark:text-zinc-400">
              Statistik Pencarian
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-2.5 text-center">
              <div className="rounded-xl bg-[#edf3fc] p-3 dark:bg-zinc-900">
                <div className="text-xs text-slate-600 dark:text-zinc-400">Sel Diperiksa</div>
                <div className="text-xl font-bold text-slate-900 dark:text-white">
                  {visitedSet.size}
                </div>
              </div>
              <div className="rounded-xl bg-[#edf3fc] p-3 dark:bg-zinc-900">
                <div className="text-xs text-slate-600 dark:text-zinc-400">Panjang Rute</div>
                <div className="text-xl font-bold text-blue-700 dark:text-sky-300">
                  {result.pathFound ? `${result.pathLength} sel` : 'Buntu'}
                </div>
              </div>
              <div className="rounded-xl bg-[#edf3fc] p-3 dark:bg-zinc-900">
                <div className="text-xs text-slate-600 dark:text-zinc-400">Pakai Heuristik?</div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {meta.usesHeuristic ? 'Ya (Manhattan)' : 'Tidak'}
                </div>
              </div>
              <div className="rounded-xl bg-[#edf3fc] p-3 dark:bg-zinc-900">
                <div className="text-xs text-slate-600 dark:text-zinc-400">Langkah</div>
                <div className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                  {stepIndex + 1}/{result.steps.length}
                </div>
              </div>
            </div>
          </div>

          <div className="studio-panel rounded-2xl border p-5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">{meta.name}</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-zinc-300">
              {meta.description}
            </p>
            <div className="mt-4 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Sparkles className="h-4 w-4 text-blue-700 dark:text-sky-300" />
              Analogi Dunia Nyata
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-zinc-300">
              {meta.analogy}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
