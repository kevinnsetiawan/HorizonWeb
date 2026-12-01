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
  { id: 'kuarsa', name: 'Kuarsa mawar', swatch: 'radial-gradient(circle at 35% 30%, #fff 0 8%, #f6c9d8 30%, #d98aa6 75%, #b86a8a)' },
  { id: 'mutiara', name: 'Mutiara', swatch: 'radial-gradient(circle at 35% 30%, #fff 0 12%, #f3ecf2 35%, #d9d4ec 70%, #c4c9e6)' },
  { id: 'marmer', name: 'Marmer', swatch: 'linear-gradient(135deg, #f7f5f3 0 40%, #cfc7c9 41% 43%, #f2efed 44% 70%, #d8d1d3 71% 72%, #f5f2f0 73%)' },
  { id: 'emas', name: 'Emas', swatch: 'radial-gradient(circle at 35% 30%, #fff3cf 0 10%, #e3c27e 35%, #b68b3f 75%, #7d5a20)' },
  { id: 'kaca', name: 'Kaca', swatch: 'radial-gradient(circle at 35% 30%, #fff 0 15%, #e3f1f7 40%, #b7d3e3 80%, #9ec2d6)' },
  { id: 'rubi', name: 'Rubi', swatch: 'radial-gradient(circle at 35% 30%, #ffd1da 0 8%, #e0304f 35%, #9e0b26 75%, #5e0414)' },
  { id: 'lapis', name: 'Lapis', swatch: 'radial-gradient(circle at 35% 30%, #c9d4ff 0 8%, #3550b0 40%, #1d2c75 80%, #121b4d)' },
  { id: 'obsidian', name: 'Obsidian', swatch: 'radial-gradient(circle at 35% 30%, #8d8698 0 6%, #2a2430 35%, #141018 75%, #08060a)' },
] as const
export type GemMaterial = (typeof GEM_MATERIALS)[number]['id']

export interface GemConfig {
  shape: GemShape
  material: GemMaterial
  /** null = warna asli material, selain itu hue 0–360. */
  hue: number | null
}

export const DEFAULT_GEM: GemConfig = { shape: 'kristal', material: 'kuarsa', hue: null }
