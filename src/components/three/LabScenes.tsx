import { lazy, Suspense, useCallback, useState, type ReactNode } from 'react'
import { Box, Layers2 } from 'lucide-react'
import { toKey } from '../../algorithms/pathfinding'
import type { LogicScene3DProps } from './LogicScene3D'
import type { PathfindingScene3DProps } from './PathfindingScene3D'
import type { SortingScene3DProps } from './SortingScene3D'
import type { ViewportEvents } from './webglSupport'

const LogicViewport = lazy(() =>
  import('./LogicScene3D').then((m) => ({ default: m.LogicScene3D })),
)
const PathViewport = lazy(() =>
  import('./PathfindingScene3D').then((m) => ({
    default: m.PathfindingScene3D,
  })),
)
const SortViewport = lazy(() =>
  import('./SortingScene3D').then((m) => ({ default: m.SortingScene3D })),
)

function SceneView({
  children,
  three,
  info,
}: {
  children: ReactNode
  three: (events: ViewportEvents) => ReactNode
  info: string
}) {
  const [available, setAvailable] = useState(() =>
    Boolean(window.WebGL2RenderingContext),
  )
  const [ready, setReady] = useState(false)
  const [flat, setFlat] = useState(false)
  const onReady = useCallback(() => setReady(true), [])
  const onUnavailable = useCallback(() => {
    setAvailable(false)
    setReady(false)
  }, [])
  const show3D = ready && !flat && available
  return (
    <div className="scene-frame">
      <div className="scene-tools">
        <span>
          {show3D ? <Box size={14} /> : <Layers2 size={14} />}{' '}
          {show3D ? 'Ruang 3D' : 'Diagram 2D'}
        </span>
        {ready && (
          <button onClick={() => setFlat(!flat)}>
            {show3D ? 'Lihat diagram 2D' : 'Buka ruang 3D'}
          </button>
        )}
      </div>
      <div className="scene-content">
        {available && !flat && (
          <div className="gpu-layer">
            <Suspense fallback={null}>
              {three({ onReady, onUnavailable })}
            </Suspense>
          </div>
        )}
        {!show3D && <div className="diagram-layer">{children}</div>}
      </div>
      {show3D && <div className="scene-help">{info}</div>}
    </div>
  )
}

export function SortingScene3D({ step }: SortingScene3DProps) {
  const max = Math.max(...step.array, 1)
  function state(index: number) {
    if (step.swapping.includes(index)) return 'swap'
    if (step.comparing.includes(index)) return 'compare'
    if (step.sorted.includes(index)) return 'sorted'
    return 'idle'
  }
  return (
    <>
      <SceneView
        three={(events) => <SortViewport step={step} {...events} />}
        info="Seret untuk memutar batang. Gulir untuk mengatur jarak."
      >
        <div className="sort-diagram" aria-label="Diagram tinggi batang">
          {step.array.map((value, i) => (
            <div
              key={i}
              className={'sort-column ' + state(i)}
              style={{ height: Math.max(5, (value / max) * 85) + '%' }}
            >
              <b>{value}</b>
            </div>
          ))}
        </div>
      </SceneView>
      <div className="value-strip" aria-label="Urutan data">
        {step.array.map((v, i) => (
          <span key={i} className={state(i)}>
            {v}
          </span>
        ))}
      </div>
    </>
  )
}

export function PathfindingScene3D(props: PathfindingScene3DProps) {
  const { rows, cols, start, end, walls, step, onTileClick } = props
  const [cursor, setCursor] = useState(0)
  const path = new Set(step.path),
    frontier = new Set(step.frontier),
    visited = new Set(step.visited)
  function kind(key: string) {
    if (key === toKey(start.row, start.col)) return 'awal'
    if (key === toKey(end.row, end.col)) return 'target'
    if (walls.has(key)) return 'tembok'
    if (path.has(key)) return 'rute'
    if (step.current === key) return 'aktif'
    if (frontier.has(key)) return 'antrean'
    if (visited.has(key)) return 'diperiksa'
    return 'kosong'
  }
  return (
    <SceneView
      three={(events) => <PathViewport {...props} {...events} />}
      info="Klik sel untuk mengedit atau seret untuk memutar kamera."
    >
      <div
        className="grid-diagram"
        style={{ gridTemplateColumns: 'repeat(' + cols + ', minmax(0,1fr))' }}
        aria-label="Peta rute interaktif"
      >
        {Array.from({ length: rows * cols }, (_, i) => {
          const row = Math.floor(i / cols),
            col = i % cols,
            k = kind(toKey(row, col))
          return (
            <button
              key={i}
              tabIndex={i === cursor ? 0 : -1}
              onFocus={() => setCursor(i)}
              aria-label={
                'Baris ' + (row + 1) + ', kolom ' + (col + 1) + ', ' + k
              }
              className={'cell-' + k}
              onClick={() => onTileClick(row, col)}
              onKeyDown={(e) => {
                const destinations: Record<string,number> = {
                  ArrowLeft: row*cols + Math.max(0,col-1),
                  ArrowRight: row*cols + Math.min(cols-1,col+1),
                  ArrowUp: Math.max(0,row-1)*cols+col,
                  ArrowDown: Math.min(rows-1,row+1)*cols+col,
                }
                if (!(e.key in destinations)) return
                e.preventDefault()
                const next = destinations[e.key]
                const el = e.currentTarget.parentElement?.children[next] as
                  | HTMLButtonElement
                  | undefined
                el?.focus()
              }}
            >
              {k === 'awal' ? 'A' : k === 'target' ? 'T' : ''}
            </button>
          )
        })}
      </div>
    </SceneView>
  )
}

export function LogicScene3D(props: LogicScene3DProps) {
  const { inputA, inputB, output, carry, inputsCount, hasCarry, gate } = props
  return (
    <SceneView
      three={(events) => <LogicViewport {...props} {...events} />}
      info="Klik sakelar pada papan atau gunakan tombol input di bawah."
    >
      <div className="circuit-diagram">
        <div className="terminals">
          <button
            className={inputA ? 'on' : ''}
            aria-label="Sakelar A pada diagram"
            aria-pressed={inputA}
            onClick={props.onToggleA}
          >
            A · {Number(inputA)}
          </button>
          {inputsCount === 2 && (
            <button
              className={inputB ? 'on' : ''}
              aria-label="Sakelar B pada diagram"
              aria-pressed={inputB}
              onClick={props.onToggleB}
            >
              B · {Number(inputB)}
            </button>
          )}
        </div>
        <strong className="gate-chip">
          {gate === 'HALF_ADDER' ? '½ ADD' : gate}
        </strong>
        <div className="terminals outputs">
          <span className={output ? 'on' : ''}>
            {hasCarry ? 'SUM' : 'OUT'} · {Number(output)}
          </span>
          {hasCarry && (
            <span className={carry ? 'on' : ''}>C · {Number(carry)}</span>
          )}
        </div>
      </div>
    </SceneView>
  )
}
