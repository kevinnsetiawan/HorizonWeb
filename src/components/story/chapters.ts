import type { DashboardTab } from '../DashboardHome'

export type ChapterId = 'pembuka' | 'asal' | 'urut' | 'rute' | 'logika' | 'kumpul' | 'rancang'

export interface Chapter {
  id: ChapterId
  /** Awal rentang progres scroll (0–1) tempat babak ini aktif. */
  from: number
  numeral?: string
  label?: string
  caption?: string
  lab?: Exclude<DashboardTab, 'home'>
  labName?: string
}

export const CHAPTERS: readonly Chapter[] = [
  { id: 'pembuka', from: 0 },
  {
    id: 'asal',
    from: 0.15,
    numeral: 'I',
    label: 'Asal-usul',
    caption:
      'Tahun 825, seorang ilmuwan di Baghdad menulis cara berhitung langkah demi langkah. Namanya, al-Khwarizmi, kelak menjadi kata “algoritma”.',
  },
  {
    id: 'urut',
    from: 0.35,
    numeral: 'II',
    label: 'Pengurutan',
    caption:
      'Mengurutkan adalah seni menata kekacauan: bandingkan dua, tukar bila perlu, ulangi hingga semuanya tenang.',
    lab: 'sorting',
    labName: 'Lab sorting',
  },
  {
    id: 'rute',
    from: 0.53,
    numeral: 'III',
    label: 'Pencarian rute',
    caption:
      '1956, di sebuah kafe di Amsterdam, Edsger Dijkstra merancang cara menemukan jalan terpendek — dalam dua puluh menit, tanpa pensil.',
    lab: 'pathfinding',
    labName: 'Lab pathfinding',
  },
  {
    id: 'logika',
    from: 0.71,
    numeral: 'IV',
    label: 'Logika',
    caption:
      '1854, George Boole menulis bahwa pikiran dapat dirumuskan sebagai benar dan salah. Puluhan tahun kemudian, gagasannya menyala di setiap chip.',
    lab: 'logic',
    labName: 'Lab logika',
  },
  {
    id: 'kumpul',
    from: 0.86,
    caption: 'Jangan hanya membaca algoritma. Saksikan, sentuh, lalu ubah.',
  },
  { id: 'rancang', from: 0.93, caption: 'Rancang permata algoritmamu' },
]

export function chapterIndexAt(p: number) {
  let index = 0
  CHAPTERS.forEach((chapter, i) => {
    if (p >= chapter.from) index = i
  })
  return index
}

/** Titik progres untuk melompat ke tengah babak. */
export const CHAPTER_ANCHORS: Record<ChapterId, number> = {
  pembuka: 0,
  asal: 0.27,
  urut: 0.45,
  rute: 0.63,
  logika: 0.81,
  kumpul: 0.89,
  rancang: 0.975,
}

export const GEM_SHAPES = [
  { id: 'kristal', name: 'Kristal' },
  { id: 'oktahedron', name: 'Oktahedron' },
  { id: 'bola', name: 'Bola faset' },
  { id: 'kubus', name: 'Kubus bit' },
  { id: 'prisma', name: 'Prisma' },
  { id: 'simpul', name: 'Simpul' },
] as const
export type GemShape = (typeof GEM_SHAPES)[number]['id']

export const GEM_MATERIALS = [
  { id: 'kuarsa', name: 'Kuarsa merah', swatch: 'radial-gradient(circle at 35% 30%, #fff 0 8%, #f2c3cb 30%, #d9737f 75%, #b3404f)' },
  { id: 'mutiara', name: 'Mutiara', swatch: 'radial-gradient(circle at 35% 30%, #fff 0 12%, #f5f1ec 35%, #e4dccf 70%, #d3c7b4)' },
  { id: 'marmer', name: 'Marmer', swatch: 'linear-gradient(135deg, #f7f5f3 0 40%, #cfc7c9 41% 43%, #f2efed 44% 70%, #d8d1d3 71% 72%, #f5f2f0 73%)' },
  { id: 'emas', name: 'Emas', swatch: 'radial-gradient(circle at 35% 30%, #fff3cf 0 10%, #e3c27e 35%, #b68b3f 75%, #7d5a20)' },
  { id: 'kaca', name: 'Kaca', swatch: 'radial-gradient(circle at 35% 30%, #fff 0 15%, #f4f2f0 40%, #d9d4d0 80%, #c4bdb8)' },
  { id: 'rubi', name: 'Rubi', swatch: 'radial-gradient(circle at 35% 30%, #ffd1da 0 8%, #e0304f 35%, #9e0b26 75%, #5e0414)' },
  { id: 'obsidian', name: 'Obsidian', swatch: 'radial-gradient(circle at 35% 30%, #8d8698 0 6%, #2a2430 35%, #141018 75%, #08060a)' },
] as const
export type GemMaterial = (typeof GEM_MATERIALS)[number]['id']

/** Tiga warna situs (plus warna asli material). */
export const GEM_TINTS = [
  { id: 'asli', name: 'Asli', color: null },
  { id: 'tinta', name: 'Tinta', color: '#2a2033' },
  { id: 'merah', name: 'Merah', color: '#c8102e' },
  { id: 'emas', name: 'Emas', color: '#c9a058' },
] as const
export type GemTint = (typeof GEM_TINTS)[number]['id']

export interface GemConfig {
  shape: GemShape
  material: GemMaterial
  tint: GemTint
}

export const DEFAULT_GEM: GemConfig = { shape: 'kristal', material: 'kuarsa', tint: 'asli' }

export function normalizeGem(raw: unknown): GemConfig {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<GemConfig>
  return {
    shape: GEM_SHAPES.some((s) => s.id === r.shape) ? r.shape! : DEFAULT_GEM.shape,
    material: GEM_MATERIALS.some((m) => m.id === r.material) ? r.material! : DEFAULT_GEM.material,
    tint: GEM_TINTS.some((t) => t.id === r.tint) ? r.tint! : 'asli',
  }
}
