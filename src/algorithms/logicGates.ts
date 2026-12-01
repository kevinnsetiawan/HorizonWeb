export type GateType = 'AND' | 'OR' | 'NOT' | 'XOR' | 'NAND' | 'HALF_ADDER'

export interface TruthTableRow {
  a: number
  b?: number
  out: number
  carry?: number
}

export interface GateMeta {
  id: GateType
  name: string
  expression: string
  inputs: 1 | 2
  hasCarry?: boolean
  analogy: string
  description: string
  truthTable: TruthTableRow[]
}

export function evaluateGate(
  gate: GateType,
  a: boolean,
  b: boolean,
): { output: boolean; carry?: boolean } {
  switch (gate) {
    case 'AND':
      return { output: a && b }
    case 'OR':
      return { output: a || b }
    case 'NOT':
      return { output: !a }
    case 'XOR':
      return { output: a !== b }
    case 'NAND':
      return { output: !(a && b) }
    case 'HALF_ADDER':
      return { output: a !== b, carry: a && b }
  }
}

export const GATE_METADATA: Record<GateType, GateMeta> = {
  AND: {
    id: 'AND',
    name: 'Gerbang AND',
    expression: 'Y = A · B',
    inputs: 2,
    analogy: 'Seperti dua sakelar seri: lampu hanya menyala jika sakelar A DAN sakelar B keduanya ON.',
    description: 'Menghasilkan nilai 1 (HIGH) hanya jika semua input bernilai 1.',
    truthTable: [
      { a: 0, b: 0, out: 0 },
      { a: 0, b: 1, out: 0 },
      { a: 1, b: 0, out: 0 },
      { a: 1, b: 1, out: 1 },
    ],
  },
  OR: {
    id: 'OR',
    name: 'Gerbang OR',
    expression: 'Y = A + B',
    inputs: 2,
    analogy: 'Seperti dua sakelar paralel: lampu menyala jika salah satu ATAU kedua sakelar ON.',
    description: 'Menghasilkan nilai 1 (HIGH) jika minimal satu input bernilai 1.',
    truthTable: [
      { a: 0, b: 0, out: 0 },
      { a: 0, b: 1, out: 1 },
      { a: 1, b: 0, out: 1 },
      { a: 1, b: 1, out: 1 },
    ],
  },
  NOT: {
    id: 'NOT',
    name: 'Gerbang NOT (Inverter)',
    expression: 'Y = ¬A',
    inputs: 1,
    analogy: 'Seperti pembalik sinyal: jika input ON (1) maka output OFF (0), dan sebaliknya.',
    description: 'Membalikkan nilai logika input (negasi).',
    truthTable: [
      { a: 0, out: 1 },
      { a: 1, out: 0 },
    ],
  },
  XOR: {
    id: 'XOR',
    name: 'Gerbang XOR (Exclusive OR)',
    expression: 'Y = A ⊕ B',
    inputs: 2,
    analogy: 'Seperti sakelar tangga dua lantai: lampu menyala hanya jika kedua sakelar berada pada posisi berbeda.',
    description: 'Menghasilkan nilai 1 jika kedua input memiliki nilai yang berbeda.',
    truthTable: [
      { a: 0, b: 0, out: 0 },
      { a: 0, b: 1, out: 1 },
      { a: 1, b: 0, out: 1 },
      { a: 1, b: 1, out: 0 },
    ],
  },
  NAND: {
    id: 'NAND',
    name: 'Gerbang NAND (Universal)',
    expression: 'Y = ¬(A · B)',
    inputs: 2,
    analogy: 'Kebalikan dari AND: output hanya mati (0) ketika kedua input menyala (1). Fondasi chip memori modern!',
    description: 'Gerbang universal yang dapat dirangkai untuk membentuk semua gerbang logika lainnya.',
    truthTable: [
      { a: 0, b: 0, out: 1 },
      { a: 0, b: 1, out: 1 },
      { a: 1, b: 0, out: 1 },
      { a: 1, b: 1, out: 0 },
    ],
  },
  HALF_ADDER: {
    id: 'HALF_ADDER',
    name: 'Sirkuit Half-Adder (1-Bit Penjumlah)',
    expression: 'Sum = A ⊕ B, Carry = A · B',
    inputs: 2,
    hasCarry: true,
    analogy: 'Ini cara prosesor menjumlahkan angka biner 1 + 1 = 10 (Sum = 0, Carry = 1)!',
    description: 'Menggabungkan gerbang XOR dan AND untuk menjumlahkan dua bit biner.',
    truthTable: [
      { a: 0, b: 0, out: 0, carry: 0 },
      { a: 0, b: 1, out: 1, carry: 0 },
      { a: 1, b: 0, out: 1, carry: 0 },
      { a: 1, b: 1, out: 0, carry: 1 },
    ],
  },
}
