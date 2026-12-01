import { describe, expect, it } from 'vitest'
import { evaluateGate, GATE_METADATA, type GateType } from './logicGates'
import { generateMazePreset, generatePathfindingSteps, toKey } from './pathfinding'
import { generateSortingSteps, type SortingAlgorithm } from './sorting'

describe('Sorting Algorithm Engines', () => {
  const algorithms: SortingAlgorithm[] = ['bubble', 'selection', 'insertion', 'quick']

  it.each(algorithms)('%s sorts an unsorted array accurately', (algo) => {
    const input = [42, 7, 19, 3, 25, 11]
    const steps = generateSortingSteps(algo, input)
    expect(steps.length).toBeGreaterThan(1)
    const finalStep = steps[steps.length - 1]
    expect(finalStep.array).toEqual([3, 7, 11, 19, 25, 42])
    expect(finalStep.sorted.length).toBe(input.length)
  })

  it.each(algorithms)('%s handles already sorted and duplicate values', (algo) => {
    const input = [5, 2, 5, 1, 9, 2]
    const steps = generateSortingSteps(algo, input)
    expect(steps[steps.length - 1].array).toEqual([1, 2, 2, 5, 5, 9])
  })
})

describe('Pathfinding Algorithm Engines', () => {
  it('BFS, Dijkstra, and A* find the exact shortest path on an open grid', () => {
    const walls = new Set<string>()
    const start = { row: 0, col: 0 }
    const end = { row: 4, col: 4 }

    const bfs = generatePathfindingSteps('bfs', 5, 5, start, end, walls)
    const dijkstra = generatePathfindingSteps('dijkstra', 5, 5, start, end, walls)
    const astar = generatePathfindingSteps('astar', 5, 5, start, end, walls)

    expect(bfs.pathFound).toBe(true)
    expect(dijkstra.pathFound).toBe(true)
    expect(astar.pathFound).toBe(true)

    expect(bfs.pathLength).toBe(8)
    expect(dijkstra.pathLength).toBe(8)
    expect(astar.pathLength).toBe(8)
    // A* should visit fewer or equal nodes than Dijkstra on an open grid
    expect(astar.visitedCount).toBeLessThanOrEqual(dijkstra.visitedCount)
  })

  it('returns pathFound=false when destination is completely walled off', () => {
    const walls = new Set<string>([toKey(0, 1), toKey(1, 0), toKey(1, 1)])
    const res = generatePathfindingSteps('astar', 4, 4, { row: 0, col: 0 }, { row: 3, col: 3 }, walls)
    expect(res.pathFound).toBe(false)
    expect(res.pathLength).toBe(0)
  })

  it('maze preset never places walls on start or end coordinates', () => {
    const start = { row: 1, col: 1 }
    const end = { row: 5, col: 8 }
    const walls = generateMazePreset('zigzag', 8, 12, start, end)
    expect(walls.has(toKey(start.row, start.col))).toBe(false)
    expect(walls.has(toKey(end.row, end.col))).toBe(false)
  })
})

describe('Logic Gate Engines', () => {
  const gates: GateType[] = ['AND', 'OR', 'NOT', 'XOR', 'NAND', 'HALF_ADDER']

  it.each(gates)('%s matches every row of its truth table', (gate) => {
    const meta = GATE_METADATA[gate]
    for (const row of meta.truthTable) {
      const res = evaluateGate(gate, Boolean(row.a), Boolean(row.b ?? 0))
      expect(Number(res.output)).toBe(row.out)
      if (meta.hasCarry) {
        expect(Number(res.carry)).toBe(row.carry)
      }
    }
  })
})
