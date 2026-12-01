export type SortingAlgorithm = 'bubble' | 'selection' | 'insertion' | 'quick'

export interface SortingStep {
  array: number[]
  comparing: number[]
  swapping: number[]
  sorted: number[]
  activeLine: number
  description: string
  comparisons: number
  swaps: number
}

export interface SortingMeta {
  id: SortingAlgorithm
  name: string
  timeBest: string
  timeAvg: string
  timeWorst: string
  space: string
  analogy: string
  pseudocode: string[]
}

export const SORTING_METADATA: Record<SortingAlgorithm, SortingMeta> = {
  bubble: {
    id: 'bubble',
    name: 'Bubble Sort',
    timeBest: 'O(n)',
    timeAvg: 'O(n²)',
    timeWorst: 'O(n²)',
    space: 'O(1)',
    analogy:
      'Seperti gelembung udara di air: angka yang lebih besar perlahan "mengapung" ke ujung kanan melalui perbandingan berpasangan.',
    pseudocode: [
      'for i = 0 to n - 2:',
      '  for j = 0 to n - i - 2:',
      '    if arr[j] > arr[j + 1]:',
      '      swap(arr[j], arr[j + 1])',
      '  mark arr[n - i - 1] as sorted',
    ],
  },
  selection: {
    id: 'selection',
    name: 'Selection Sort',
    timeBest: 'O(n²)',
    timeAvg: 'O(n²)',
    timeWorst: 'O(n²)',
    space: 'O(1)',
    analogy:
      'Seperti menyusun kartu di tangan: cari kartu terkecil dari sisa tumpukan, lalu letakkan di posisi paling depan.',
    pseudocode: [
      'for i = 0 to n - 2:',
      '  minIdx = i',
      '  for j = i + 1 to n - 1:',
      '    if arr[j] < arr[minIdx]: minIdx = j',
      '  swap(arr[i], arr[minIdx])',
    ],
  },
  insertion: {
    id: 'insertion',
    name: 'Insertion Sort',
    timeBest: 'O(n)',
    timeAvg: 'O(n²)',
    timeWorst: 'O(n²)',
    space: 'O(1)',
    analogy:
      'Seperti merapikan buku di rak: ambil satu buku baru, lalu sisipkan ke posisi yang tepat di antara buku-buku yang sudah rapi.',
    pseudocode: [
      'for i = 1 to n - 1:',
      '  key = arr[i], j = i - 1',
      '  while j >= 0 and arr[j] > key:',
      '    arr[j + 1] = arr[j]; j = j - 1',
      '  arr[j + 1] = key',
    ],
  },
  quick: {
    id: 'quick',
    name: 'Quick Sort',
    timeBest: 'O(n log n)',
    timeAvg: 'O(n log n)',
    timeWorst: 'O(n²)',
    space: 'O(log n)',
    analogy:
      'Strategi "Pecah dan Taklukkan": pilih satu patokan (pivot), pisahkan yang lebih kecil ke kiri dan yang lebih besar ke kanan.',
    pseudocode: [
      'function quickSort(low, high):',
      '  pivot = arr[high], i = low - 1',
      '  for j = low to high - 1:',
      '    if arr[j] <= pivot: swap(++i, j)',
      '  swap(i + 1, high); recurse left & right',
    ],
  },
}

/**
 * Generates an immutable sequence of step-by-step snapshots for the chosen sorting algorithm.
 */
export function generateSortingSteps(
  algorithm: SortingAlgorithm,
  initialArray: number[],
): SortingStep[] {
  const arr = [...initialArray]
  const steps: SortingStep[] = []
  let comparisons = 0
  let swaps = 0
  const sortedSet = new Set<number>()

  const pushStep = (
    comparing: number[],
    swapping: number[],
    activeLine: number,
    description: string,
  ) => {
    steps.push({
      array: [...arr],
      comparing,
      swapping,
      sorted: Array.from(sortedSet),
      activeLine,
      description,
      comparisons,
      swaps,
    })
  }

  pushStep([], [], 0, `Memulai ${SORTING_METADATA[algorithm].name} dengan ${arr.length} elemen.`)

  if (algorithm === 'bubble') {
    const n = arr.length
    for (let i = 0; i < n - 1; i++) {
      let swappedInPass = false
      for (let j = 0; j < n - i - 1; j++) {
        comparisons++
        pushStep(
          [j, j + 1],
          [],
          2,
          `Bandingkan indeks ${j} (${arr[j]}) dengan indeks ${j + 1} (${arr[j + 1]}).`,
        )
        if (arr[j] > arr[j + 1]) {
          ;[arr[j], arr[j + 1]] = [arr[j + 1], arr[j]]
          swaps++
          swappedInPass = true
          pushStep(
            [],
            [j, j + 1],
            3,
            `Tukar ${arr[j + 1]} dan ${arr[j]} karena ${arr[j + 1]} > ${arr[j]}.`,
          )
        }
      }
      sortedSet.add(n - i - 1)
      pushStep([], [], 4, `Elemen ${arr[n - i - 1]} sudah berada di posisi akhir yang tepat.`)
      if (!swappedInPass) {
        for (let k = 0; k < n - i - 1; k++) sortedSet.add(k)
        pushStep([], [], 4, 'Tidak ada pertukaran lagi—array sudah terurut sempurna!')
        break
      }
    }
    sortedSet.add(0)
  } else if (algorithm === 'selection') {
    const n = arr.length
    for (let i = 0; i < n - 1; i++) {
      let minIdx = i
      pushStep([i], [], 1, `Asumsikan elemen terkecil sementara adalah ${arr[i]} (indeks ${i}).`)
      for (let j = i + 1; j < n; j++) {
        comparisons++
        pushStep(
          [minIdx, j],
          [],
          3,
          `Cek apakah ${arr[j]} lebih kecil dari minimum sementara (${arr[minIdx]}).`,
        )
        if (arr[j] < arr[minIdx]) {
          minIdx = j
          pushStep([minIdx], [], 3, `Temukan minimum baru: ${arr[minIdx]} di indeks ${minIdx}.`)
        }
      }
      if (minIdx !== i) {
        ;[arr[i], arr[minIdx]] = [arr[minIdx], arr[i]]
        swaps++
        pushStep([], [i, minIdx], 4, `Tukar ${arr[minIdx]} dengan ${arr[i]} ke indeks ${i}.`)
      }
      sortedSet.add(i)
    }
    sortedSet.add(arr.length - 1)
  } else if (algorithm === 'insertion') {
    const n = arr.length
    sortedSet.add(0)
    for (let i = 1; i < n; i++) {
      const key = arr[i]
      let j = i - 1
      pushStep([i], [], 1, `Ambil elemen sisipan (key) = ${key} dari indeks ${i}.`)
      while (j >= 0) {
        comparisons++
        pushStep([j, j + 1], [], 2, `Bandingkan ${arr[j]} dengan key = ${key}.`)
        if (arr[j] > key) {
          arr[j + 1] = arr[j]
          swaps++
          pushStep([], [j, j + 1], 3, `Geser ${arr[j]} ke kanan ke indeks ${j + 1}.`)
          j--
        } else {
          break
        }
      }
      arr[j + 1] = key
      for (let k = 0; k <= i; k++) sortedSet.add(k)
      pushStep([], [j + 1], 4, `Sisipkan key = ${key} pada indeks ${j + 1}.`)
    }
  } else if (algorithm === 'quick') {
    const quickSort = (low: number, high: number) => {
      if (low > high) return
      if (low === high) {
        sortedSet.add(low)
        pushStep([], [], 0, `Elemen tunggal ${arr[low]} di indeks ${low} sudah terurut.`)
        return
      }
      const pivot = arr[high]
      let i = low - 1
      pushStep([high], [], 1, `Pilih pivot = ${pivot} di indeks ${high} (rentang ${low}..${high}).`)
      for (let j = low; j < high; j++) {
        comparisons++
        pushStep([j, high], [], 3, `Bandingkan ${arr[j]} dengan pivot (${pivot}).`)
        if (arr[j] <= pivot) {
          i++
          if (i !== j) {
            ;[arr[i], arr[j]] = [arr[j], arr[i]]
            swaps++
            pushStep([], [i, j], 3, `Tukar ${arr[j]} dan ${arr[i]} (≤ pivot).`)
          }
        }
      }
      const pivotIndex = i + 1
      if (pivotIndex !== high) {
        ;[arr[pivotIndex], arr[high]] = [arr[high], arr[pivotIndex]]
        swaps++
      }
      sortedSet.add(pivotIndex)
      pushStep(
        [],
        [pivotIndex, high],
        4,
        `Tempatkan pivot ${pivot} di posisi finalnya (indeks ${pivotIndex}).`,
      )
      quickSort(low, pivotIndex - 1)
      quickSort(pivotIndex + 1, high)
    }
    quickSort(0, arr.length - 1)
  }

  for (let k = 0; k < arr.length; k++) sortedSet.add(k)
  pushStep([], [], 4, 'Selesai! Seluruh data telah terurut dari kecil ke besar.')
  return steps
}
