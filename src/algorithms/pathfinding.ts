export type PathfindingAlgorithm = 'bfs' | 'dijkstra' | 'astar'

export interface Coord {
  row: number
  col: number
}

export interface PathfindingStep {
  visited: string[]
  frontier: string[]
  path: string[]
  current: string | null
  description: string
}

export interface PathfindingResult {
  steps: PathfindingStep[]
  pathFound: boolean
  pathLength: number
  visitedCount: number
}

export interface PathfindingMeta {
  id: PathfindingAlgorithm
  name: string
  guaranteesShortest: boolean
  usesHeuristic: boolean
  analogy: string
  description: string
}

export const PATHFINDING_METADATA: Record<PathfindingAlgorithm, PathfindingMeta> = {
  bfs: {
    id: 'bfs',
    name: 'Breadth-First Search (BFS)',
    guaranteesShortest: true,
    usesHeuristic: false,
    analogy:
      'Seperti riak air di kolam yang menyebar merata ke segala arah selangkah demi selangkah.',
    description:
      'Menjelajahi semua tetangga terdekat terlebih dahulu menggunakan antrean (Queue). Menjamin rute terpendek pada grid tanpa bobot.',
  },
  dijkstra: {
    id: 'dijkstra',
    name: "Dijkstra's Algorithm",
    guaranteesShortest: true,
    usesHeuristic: false,
    analogy:
      'Seperti mencari rute termurah antar kota dengan selalu memperbarui catatan jarak terpendek dari titik asal.',
    description:
      'Menghitung jarak kumulatif minimum dari titik awal ke setiap sel. Menjamin rute terpendek pada graf berbobot maupun grid.',
  },
  astar: {
    id: 'astar',
    name: 'A* (A-Star) Search',
    guaranteesShortest: true,
    usesHeuristic: true,
    analogy:
      'Seperti navigasi GPS pintar yang tahu arah tujuan sehingga tidak membuang waktu memeriksa jalan yang menjauh.',
    description:
      'Menggabungkan jarak tempuh (g) dan perkiraan jarak ke tujuan (h / Manhattan Distance) agar pencarian jauh lebih cepat.',
  },
}

export const toKey = (row: number, col: number): string => `${row},${col}`

const fromKey = (key: string): Coord => {
  const [r, c] = key.split(',').map(Number)
  return { row: r, col: c }
}

const DIRECTIONS: Coord[] = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
]

function reconstructPath(parent: Map<string, string>, endKey: string): string[] {
  const path: string[] = []
  let curr: string | undefined = endKey
  while (curr !== undefined) {
    path.unshift(curr)
    curr = parent.get(curr)
  }
  return path
}

/**
 * Generates step-by-step exploration snapshots for BFS, Dijkstra, or A*.
 */
export function generatePathfindingSteps(
  algorithm: PathfindingAlgorithm,
  rows: number,
  cols: number,
  start: Coord,
  end: Coord,
  walls: Set<string>,
): PathfindingResult {
  const startKey = toKey(start.row, start.col)
  const endKey = toKey(end.row, end.col)
  const steps: PathfindingStep[] = []
  const visited = new Set<string>()
  const parent = new Map<string, string>()

  const heuristic = (a: Coord, b: Coord) => Math.abs(a.row - b.row) + Math.abs(a.col - b.col)

  if (algorithm === 'bfs') {
    const queue: string[] = [startKey]
    const seen = new Set<string>([startKey])

    steps.push({
      visited: [],
      frontier: [...queue],
      path: [],
      current: startKey,
      description: `Mulai BFS dari titik Start (${start.row}, ${start.col}).`,
    })

    while (queue.length > 0) {
      const currKey = queue.shift()!
      visited.add(currKey)

      if (currKey === endKey) {
        const finalPath = reconstructPath(parent, endKey)
        steps.push({
          visited: Array.from(visited),
          frontier: [...queue],
          path: finalPath,
          current: endKey,
          description: `Tujuan ditemukan! Panjang rute terpendek: ${finalPath.length - 1} langkah.`,
        })
        return {
          steps,
          pathFound: true,
          pathLength: finalPath.length - 1,
          visitedCount: visited.size,
        }
      }

      const curr = fromKey(currKey)
      for (const d of DIRECTIONS) {
        const nr = curr.row + d.row
        const nc = curr.col + d.col
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue
        const nKey = toKey(nr, nc)
        if (walls.has(nKey) || seen.has(nKey)) continue
        seen.add(nKey)
        parent.set(nKey, currKey)
        queue.push(nKey)
      }

      steps.push({
        visited: Array.from(visited),
        frontier: [...queue],
        path: [],
        current: currKey,
        description: `Periksa sel (${curr.row}, ${curr.col}) dan masukkan tetangganya ke antrean.`,
      })
    }
  } else {
    // Dijkstra & A* share a priority-queue-like array sorted by fScore
    const gScore = new Map<string, number>([[startKey, 0]])
    const fScore = new Map<string, number>([
      [startKey, algorithm === 'astar' ? heuristic(start, end) : 0],
    ])
    const openSet = new Set<string>([startKey])

    steps.push({
      visited: [],
      frontier: [startKey],
      path: [],
      current: startKey,
      description: `Mulai ${PATHFINDING_METADATA[algorithm].name} dari (${start.row}, ${start.col}).`,
    })

    while (openSet.size > 0) {
      let currKey = ''
      let bestF = Infinity
      for (const key of openSet) {
        const f = fScore.get(key) ?? Infinity
        if (f < bestF) {
          bestF = f
          currKey = key
        }
      }

      openSet.delete(currKey)
      visited.add(currKey)

      if (currKey === endKey) {
        const finalPath = reconstructPath(parent, endKey)
        steps.push({
          visited: Array.from(visited),
          frontier: Array.from(openSet),
          path: finalPath,
          current: endKey,
          description: `Tujuan ditemukan! Panjang rute optimal: ${finalPath.length - 1} langkah.`,
        })
        return {
          steps,
          pathFound: true,
          pathLength: finalPath.length - 1,
          visitedCount: visited.size,
        }
      }

      const curr = fromKey(currKey)
      const currG = gScore.get(currKey) ?? Infinity

      for (const d of DIRECTIONS) {
        const nr = curr.row + d.row
        const nc = curr.col + d.col
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue
        const nKey = toKey(nr, nc)
        if (walls.has(nKey) || visited.has(nKey)) continue

        const tentativeG = currG + 1
        if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
          parent.set(nKey, currKey)
          gScore.set(nKey, tentativeG)
          const h = algorithm === 'astar' ? heuristic({ row: nr, col: nc }, end) : 0
          fScore.set(nKey, tentativeG + h)
          openSet.add(nKey)
        }
      }

      steps.push({
        visited: Array.from(visited),
        frontier: Array.from(openSet),
        path: [],
        current: currKey,
        description:
          algorithm === 'astar'
            ? `Pilih sel (${curr.row}, ${curr.col}) dengan estimasi total f = ${bestF}.`
            : `Pilih sel (${curr.row}, ${curr.col}) dengan jarak minimum g = ${currG}.`,
      })
    }
  }

  steps.push({
    visited: Array.from(visited),
    frontier: [],
    path: [],
    current: null,
    description: 'Tidak ada rute yang dapat mencapai tujuan karena terhalang tembok.',
  })

  return {
    steps,
    pathFound: false,
    pathLength: 0,
    visitedCount: visited.size,
  }
}

export function generateMazePreset(
  preset: 'open' | 'corridor' | 'zigzag',
  rows: number,
  cols: number,
  start: Coord,
  end: Coord,
): Set<string> {
  const walls = new Set<string>()
  const startKey = toKey(start.row, start.col)
  const endKey = toKey(end.row, end.col)

  if (preset === 'corridor') {
    const midCol = Math.floor(cols / 2)
    for (let r = 0; r < rows; r++) {
      if (r !== rows - 2) walls.add(toKey(r, midCol))
    }
  } else if (preset === 'zigzag') {
    for (let c = 2; c < cols - 2; c += 3) {
      const gapRow = c % 2 === 0 ? rows - 2 : 1
      for (let r = 0; r < rows; r++) {
        if (r !== gapRow) walls.add(toKey(r, c))
      }
    }
  }

  walls.delete(startKey)
  walls.delete(endKey)
  return walls
}
