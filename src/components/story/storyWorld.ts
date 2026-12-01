import * as THREE from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { GemConfig, GemMaterial, GemShape } from './chapters'
import { canvasTexture, columnGeometry, marbleTexture, rng } from '../three/marble'

/* ------------------------------------------------------------------ */
/*  Utilitas                                                           */
/* ------------------------------------------------------------------ */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

function glowTexture(inner: string, outer: string) {
  return canvasTexture(256, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
    g.addColorStop(0, inner)
    g.addColorStop(1, outer)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, s, s)
  })
}

function skyMirrorTexture() {
  return canvasTexture(256, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, 0, s)
    g.addColorStop(0, '#c6d4f7')
    g.addColorStop(0.5, '#f3c5da')
    g.addColorStop(1, '#ebe3f7')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, s, s)
    const random = rng(3)
    for (let i = 0; i < 14; i++) {
      const x = random() * s, y = random() * s, r = 20 + random() * 60
      const c = ctx.createRadialGradient(x, y, 0, x, y, r)
      c.addColorStop(0, 'rgba(255,255,255,0.55)')
      c.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = c
      ctx.fillRect(0, 0, s, s)
    }
  })
}

/* ------------------------------------------------------------------ */
/*  Kunci kamera di sepanjang perjalanan                                */
/* ------------------------------------------------------------------ */

interface Key { p: number; pos: [number, number, number]; look: [number, number, number] }
const KEYS: Key[] = [
  { p: 0, pos: [0, 2.4, 12], look: [0, 2.4, -10] },
  { p: 0.13, pos: [0, 2.4, 11.2], look: [0, 2.4, -10] },
  { p: 0.25, pos: [4.2, 3.2, -22], look: [0, 2.5, -34] },
  { p: 0.31, pos: [3.2, 3.0, -23.5], look: [0, 2.6, -34] },
  { p: 0.43, pos: [-7.6, 4.4, -51], look: [-14, 2.0, -64] },
  { p: 0.49, pos: [-9.4, 4.0, -52], look: [-14, 2.1, -64] },
  { p: 0.61, pos: [12.8, 15.2, -86.4], look: [10, 0.2, -96.8] },
  { p: 0.67, pos: [11.4, 15.6, -86.8], look: [10, 0.2, -96.8] },
  { p: 0.79, pos: [-1.5, 3.6, -116], look: [-6, 2.6, -128] },
  { p: 0.84, pos: [-3, 3.4, -116.5], look: [-6, 2.7, -128] },
  { p: 0.95, pos: [0, 2.7, -153.2], look: [0, 2.6, -162] },
  { p: 1, pos: [0, 2.7, -153.2], look: [0, 2.6, -162] },
]

const SWAP = new THREE.Color('#d81f3f')
const COMPARE = new THREE.Color('#dcae55')
const SORTED = new THREE.Color('#e9d3a6')
const IDLE = new THREE.Color('#f6f3f1')
const ORB_ON = new THREE.Color('#e6a93c')
const ORB_OFF = new THREE.Color('#ece7e3')
const KEY_OFF = new THREE.Color('#f2d9df')

const ISLANDS = {
  asal: new THREE.Vector3(0, 0, -34),
  urut: new THREE.Vector3(-14, 0, -64),
  rute: new THREE.Vector3(10, 0, -96),
  logika: new THREE.Vector3(-6, 0, -128),
  rancang: new THREE.Vector3(0, 0, -162),
}

/* ------------------------------------------------------------------ */
/*  Dunia                                                              */
/* ------------------------------------------------------------------ */

export interface StoryWorldOptions {
  lowPower: boolean
  reducedMotion: boolean
  dark: boolean
  getSlot: () => DOMRect | null
  onReadout: (key: 'urut' | 'rute' | 'logika', text: string) => void
}

const THEMES = {
  light: { mist: new THREE.Color('#eceaee'), milk: 0.58, hemi: 1.55, sun: 1.25, fog: 0.026, exposure: 1.02 },
  dark: { mist: new THREE.Color('#110e16'), milk: 0.72, hemi: 0.45, sun: 0.85, fog: 0.034, exposure: 1.1 },
}

export class StoryWorld {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(42, 1, 0.1, 260)
  private container: HTMLElement
  private opts: StoryWorldOptions
  private disposables: { dispose: () => void }[] = []
  private resizeObserver: ResizeObserver
  private milk: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  private hemi: THREE.HemisphereLight
  private sun: THREE.DirectionalLight
  private fog: THREE.FogExp2
  private marbleMat: THREE.MeshStandardMaterial
  private goldMat: THREE.MeshStandardMaterial
  private mouse = new THREE.Vector2()
  private mouseSmooth = new THREE.Vector2()
  private lastTime = 0
  private clock = 0

  // pembuka
  private hero = new THREE.Group()
  private heroGem!: THREE.Mesh
  private heroAnchor = new THREE.Vector3(0, 2.4, 0)
  private shards: THREE.InstancedMesh
  private shardData: { dir: THREE.Vector3; spin: THREE.Vector3; rot: THREE.Euler; scale: THREE.Vector3 }[] = []

  // kelopak
  private petals: THREE.InstancedMesh
  private petalData: { x: number; y: number; z: number; speed: number; sway: number; phase: number; spin: THREE.Vector3; scale: number }[] = []

  // babak
  private astrolabe: THREE.Group[] = []
  private sortColumns: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = []
  private sortState = { values: [5, 2, 8, 3, 7, 1, 6, 4], order: [0, 1, 2, 3, 4, 5, 6, 7], steps: [] as { a: number; b: number; swap: boolean }[], index: 0, timer: 0, phase: 'run' as 'run' | 'rest', comparisons: 0, swaps: 0 }
  private mazeFloor!: THREE.InstancedMesh
  private mazeOrb!: THREE.Mesh
  private maze = { visited: [] as number[], path: [] as number[], cells: [] as THREE.Vector3[], timer: 0, cols: 13 }
  private logic = { orbs: [] as THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>[], key: null as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> | null, beam: null as THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial> | null, timer: 0, row: -1 }
  private goldShards: THREE.InstancedMesh
  private goldData: { from: THREE.Vector3; rot: THREE.Euler; spin: THREE.Vector3 }[] = []

  // permata
  private gem: THREE.Mesh
  private gemPivot = new THREE.Group()
  private gemConfig: GemConfig | null = null
  private gemRot = new THREE.Vector2(0.3, 0)
  private gemVel = new THREE.Vector2(0, 0.004)
  private dragging = false
  private lastPointer = new THREE.Vector2()
  private configActive = false

  constructor(container: HTMLElement, opts: StoryWorldOptions) {
    this.container = container
    this.opts = opts
    const renderer = new THREE.WebGLRenderer({ antialias: !opts.lowPower, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.lowPower ? 1.25 : 1.75))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.className = 'story-canvas'
    renderer.domElement.setAttribute('aria-hidden', 'true')
    container.appendChild(renderer.domElement)
    this.renderer = renderer

    const pmrem = new THREE.PMREMGenerator(renderer)
    const room = new RoomEnvironment()
    const env = pmrem.fromScene(room, 0.04).texture
    this.scene.environment = env
    room.dispose()
    pmrem.dispose()
    this.disposables.push(env)

    this.fog = new THREE.FogExp2(THEMES.light.mist.getHex(), THEMES.light.fog)
    this.scene.fog = this.fog
    this.scene.background = THEMES.light.mist.clone()

    this.hemi = new THREE.HemisphereLight('#ffffff', '#d8cfd6', 1.5)
    this.sun = new THREE.DirectionalLight('#fff4ea', 1.2)
    this.sun.position.set(-8, 14, 10)
    this.scene.add(this.hemi, this.sun)

    const marbleMap = marbleTexture()
    this.disposables.push(marbleMap)
    this.marbleMat = new THREE.MeshStandardMaterial({ color: '#f6f3f1', map: marbleMap, roughness: 0.5, metalness: 0 })
    this.goldMat = new THREE.MeshStandardMaterial({ color: '#d8b06a', metalness: 1, roughness: 0.24 })
    this.disposables.push(this.marbleMat, this.goldMat)

    // Air yang memantul + lapisan susu kabut di atasnya
    const water = new Reflector(new THREE.PlaneGeometry(500, 500), {
      textureWidth: Math.round(window.innerWidth * (opts.lowPower ? 0.35 : 0.6)),
      textureHeight: Math.round(window.innerHeight * (opts.lowPower ? 0.35 : 0.6)),
      color: new THREE.Color('#b8b2bb'),
      clipBias: 0.003,
    })
    water.rotation.x = -Math.PI / 2
    this.scene.add(water)
    this.disposables.push({ dispose: () => water.dispose() })
    this.milk = new THREE.Mesh(
      new THREE.PlaneGeometry(500, 500),
      new THREE.MeshBasicMaterial({ color: THEMES.light.mist, transparent: true, opacity: THEMES.light.milk, depthWrite: false }),
    )
    this.milk.rotation.x = -Math.PI / 2
    this.milk.position.y = 0.012
    this.scene.add(this.milk)
    this.disposables.push(this.milk.geometry, this.milk.material)

    this.buildColumns()
    this.buildMist()
    this.buildHero()
    this.shards = this.buildShards()
    this.petals = this.buildPetals()
    this.buildAsal()
    this.buildSorting()
    this.buildMaze()
    this.buildLogic()
    this.goldShards = this.buildGoldShards()
    this.gem = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial())
    this.gemPivot.position.set(ISLANDS.rancang.x, 2.6, ISLANDS.rancang.z)
    this.gemPivot.add(this.gem)
    this.scene.add(this.gemPivot)

    this.setTheme(opts.dark)
    this.resize()
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(container)
    window.addEventListener('pointermove', this.onPointerMove, { passive: true })
    renderer.domElement.addEventListener('pointerdown', this.onPointerDown)
    window.addEventListener('pointerup', this.onPointerUp)
  }

  /* ---------------------------- pembangun ---------------------------- */

  private add<T extends THREE.Object3D>(obj: T) {
    this.scene.add(obj)
    return obj
  }

  private buildColumns() {
    const random = rng(11)
    const variants = Array.from({ length: 7 }, (_, i) => columnGeometry(3 + random() * 6, 0.55 + random() * 0.18, i % 3 !== 0, 20 + i))
    variants.forEach((g) => this.disposables.push(g))
    const plinth = new THREE.BoxGeometry(1.7, 0.4, 1.7)
    this.disposables.push(plinth)
    const spots: [number, number][] = []
    for (let z = 6; z > -180; z -= 8.5) {
      spots.push([-9 - random() * 9, z - random() * 4])
      spots.push([9 + random() * 9, z - random() * 4])
      if (random() > 0.55) spots.push([(random() - 0.5) * 50, z - 6])
    }
    // dua pilar pengapit permata, seperti panggung konfigurator
    spots.push([-4.6, -163], [4.8, -161.5])
    spots.forEach(([x, z], i) => {
      if (Math.abs(x) < 3.5 && z > -150 && z < 3) return
      if (z > -4 && Math.abs(x) < 15) return
      const nearIsland = Object.values(ISLANDS).some((c) => Math.hypot(c.x - x, c.z - z) < (c === ISLANDS.rute ? 11 : 8.5))
      if (nearIsland && !(Math.abs(z + 162) < 2 && Math.abs(Math.abs(x) - 4.7) < 0.3)) return
      if (KEYS.some((k) => Math.hypot(k.pos[0] - x, k.pos[2] - z) < 7)) return
      const col = new THREE.Mesh(variants[i % variants.length], this.marbleMat)
      col.position.set(x, 0.2, z)
      col.rotation.y = random() * Math.PI
      const base = new THREE.Mesh(plinth, this.marbleMat)
      base.position.set(x, 0.1, z)
      this.add(col)
      this.add(base)
    })
    // Pulau batu putih tempat setiap babak berdiri
    const islandGeo = new THREE.SphereGeometry(1, 40, 16)
    this.disposables.push(islandGeo)
    Object.values(ISLANDS).forEach((p, i) => {
      const island = new THREE.Mesh(islandGeo, this.marbleMat)
      island.scale.set(i === 2 ? 7.4 : 4.6, 0.55, i === 2 ? 6.4 : 4.2)
      island.position.set(p.x, -0.18, p.z)
      this.add(island)
    })
  }

  private buildMist() {
    const tex = glowTexture('rgba(255,255,255,0.9)', 'rgba(255,255,255,0)')
    this.disposables.push(tex)
    const random = rng(5)
    for (let i = 0; i < (this.opts.lowPower ? 18 : 34); i++) {
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.38 + random() * 0.3, depthWrite: false, fog: true })
      this.disposables.push(mat)
      const sprite = new THREE.Sprite(mat)
      sprite.scale.set(18 + random() * 20, 4 + random() * 4, 1)
      sprite.position.set((random() - 0.5) * 60, 0.9 + random() * 1.4, 10 - random() * 185)
      sprite.userData.drift = (random() - 0.5) * 0.4
      sprite.name = 'mist'
      this.add(sprite)
    }
  }

  private buildHero() {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.085, 24, 120), this.goldMat)
    const inner = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.03, 12, 120), this.goldMat)
    ring.scale.y = inner.scale.y = 1.22
    const mirrorTex = skyMirrorTexture()
    const mirror = new THREE.Mesh(new THREE.CircleGeometry(1.06, 64), new THREE.MeshBasicMaterial({ map: mirrorTex, fog: false }))
    mirror.scale.y = 1.22
    mirror.position.z = -0.05
    this.disposables.push(ring.geometry, inner.geometry, mirror.geometry, mirror.material, mirrorTex)
    this.hero.add(ring, inner, mirror)
    // ornamen: mutiara emas di sekeliling bingkai + mahkota
    const bead = new THREE.SphereGeometry(0.075, 16, 12)
    this.disposables.push(bead)
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2
      const b = new THREE.Mesh(bead, this.goldMat)
      b.position.set(Math.cos(a) * 1.3, Math.sin(a) * 1.3 * 1.22, 0.02)
      this.hero.add(b)
    }
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.5, 6), this.goldMat)
    crest.position.set(0, 1.72, 0)
    crest.rotation.z = Math.PI
    const crestTop = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), this.goldMat)
    crestTop.position.set(0, 2.02, 0)
    const foot = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.36, 6), this.goldMat)
    foot.position.set(0, -1.66, 0)
    this.disposables.push(crest.geometry, crestTop.geometry, foot.geometry)
    this.hero.add(crest, crestTop, foot)
    this.heroGem = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.56, 0),
      new THREE.MeshPhysicalMaterial({ color: '#f3c4d6', roughness: 0.12, metalness: 0.1, iridescence: 1, iridescenceIOR: 1.4, clearcoat: 1, flatShading: true, emissive: '#3a1020', emissiveIntensity: 0.15 }),
    )
    this.heroGem.scale.y = 1.25
    this.heroGem.position.z = 0.32
    this.disposables.push(this.heroGem.geometry, this.heroGem.material as THREE.Material)
    this.hero.add(this.heroGem)
    this.add(this.hero)
  }

  private buildShards() {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.55, 0, -0.38, -0.32, 0.02, 0.42, -0.24, -0.02], 3))
    geo.computeVertexNormals()
    const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.15, metalness: 0.25, transparent: true, opacity: 0.92 })
    const count = this.opts.lowPower ? 70 : 130
    const mesh = new THREE.InstancedMesh(geo, mat, count)
    const palette = ['#cbbcf2', '#f4bad0', '#ffffff', '#b8c7f3', '#9a88dc', '#f7d9e5'].map((c) => new THREE.Color(c))
    const random = rng(42)
    for (let i = 0; i < count; i++) {
      const dir = new THREE.Vector3((random() - 0.5) * 2, (random() - 0.5) * 1.6, 0.4 + random() * 1.4).normalize()
      this.shardData.push({
        dir,
        spin: new THREE.Vector3(random() * 6, random() * 6, random() * 6),
        rot: new THREE.Euler(random() * 6, random() * 6, random() * 6),
        scale: new THREE.Vector3(0.4 + random() * 1.3, 0.4 + random() * 1.3, 1),
      })
      mesh.setColorAt(i, palette[i % palette.length])
    }
    mesh.visible = false
    mesh.frustumCulled = false
    this.disposables.push(geo, mat, mesh)
    return this.add(mesh)
  }

  private buildPetals() {
    const shape = new THREE.Shape()
    shape.moveTo(0, -0.16)
    shape.bezierCurveTo(0.13, -0.1, 0.17, 0.08, 0, 0.17)
    shape.bezierCurveTo(-0.17, 0.08, -0.13, -0.1, 0, -0.16)
    const geo = new THREE.ShapeGeometry(shape, 8)
    const pos = geo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getX(i) * pos.getX(i) * 2.4)
    geo.computeVertexNormals()
    const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.55, metalness: 0.05 })
    const count = this.opts.lowPower ? 70 : 170
    const mesh = new THREE.InstancedMesh(geo, mat, count)
    const crimson = ['#c8102e', '#dd2a46', '#a30a25', '#e8455d'].map((c) => new THREE.Color(c))
    const gold = new THREE.Color('#d7b16b')
    const random = rng(99)
    for (let i = 0; i < count; i++) {
      this.petalData.push({
        x: (random() - 0.5) * 30,
        y: random() * 13,
        z: -random() * 26 + 4,
        speed: 0.35 + random() * 0.55,
        sway: 0.3 + random() * 0.9,
        phase: random() * 10,
        spin: new THREE.Vector3(random() * 2, random() * 2, random() * 2),
        scale: 0.7 + random() * 0.9,
      })
      mesh.setColorAt(i, random() > 0.86 ? gold : crimson[i % crimson.length])
    }
    mesh.frustumCulled = false
    this.disposables.push(geo, mat, mesh)
    return this.add(mesh)
  }

  private buildAsal() {
    const c = ISLANDS.asal
    const tablet = new THREE.Mesh(new RoundedBoxGeometry(2.5, 3.3, 0.32, 3, 0.08), this.marbleMat)
    tablet.position.set(c.x, 2.15, c.z)
    tablet.rotation.y = -0.18
    this.add(tablet)
    this.disposables.push(tablet.geometry)
    // ukiran emas: baris-baris "langkah" pertama
    const random = rng(8)
    const line = new THREE.BoxGeometry(1, 0.05, 0.03)
    this.disposables.push(line)
    for (let i = 0; i < 9; i++) {
      const w = 0.7 + random() * 1.2
      const m = new THREE.Mesh(line, this.goldMat)
      m.scale.x = w
      m.position.set(-1.0 + w / 2 + (i % 3 === 0 ? 0 : 0.18), 1.15 - i * 0.27, 0.18)
      tablet.add(m)
    }
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), this.goldMat)
    dot.position.set(-0.98, 1.38, 0.18)
    tablet.add(dot)
    this.disposables.push(dot.geometry)
    // astrolab berputar
    const ringGeo = new THREE.TorusGeometry(2.15, 0.025, 8, 140)
    const ringGeo2 = new THREE.TorusGeometry(2.5, 0.02, 8, 140)
    this.disposables.push(ringGeo, ringGeo2)
    for (const [geo, tilt] of [[ringGeo, 0.5], [ringGeo2, -0.9], [ringGeo, 1.4]] as const) {
      const g = new THREE.Group()
      g.position.set(c.x, 2.15, c.z)
      const r = new THREE.Mesh(geo, this.goldMat)
      r.rotation.x = tilt
      g.add(r)
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), this.goldMat)
      pearl.position.set(geo === ringGeo ? 2.15 : 2.5, 0, 0)
      r.add(pearl)
      this.disposables.push(pearl.geometry)
      this.astrolabe.push(g)
      this.add(g)
    }
  }

  private buildSorting() {
    const c = ISLANDS.urut
    this.sortState.values.forEach((v, i) => {
      const geo = columnGeometry(0.9 + v * 0.42, 0.27, false, 60 + i)
      const mat = this.marbleMat.clone()
      mat.emissive = new THREE.Color('#000000')
      this.disposables.push(geo, mat)
      const col = new THREE.Mesh(geo, mat)
      col.position.set(c.x + (i - 3.5) * 0.82, 0.18, c.z)
      this.sortColumns.push(col)
      this.add(col)
    })
    this.planSort()
  }

  private planSort() {
    const s = this.sortState
    const arr = s.order.map((i) => s.values[i])
    const idx = [...s.order]
    s.steps = []
    for (let i = 0; i < arr.length - 1; i++) {
      for (let j = 0; j < arr.length - 1 - i; j++) {
        const swap = arr[j] > arr[j + 1]
        s.steps.push({ a: idx[j], b: idx[j + 1], swap })
        if (swap) {
          ;[arr[j], arr[j + 1]] = [arr[j + 1], arr[j]]
          ;[idx[j], idx[j + 1]] = [idx[j + 1], idx[j]]
        }
      }
    }
    s.index = 0
    s.comparisons = 0
    s.swaps = 0
    s.phase = 'run'
  }

  private buildMaze() {
    const rows = [
      '.............',
      '.###.#####.#.',
      '...#.....#.#.',
      '##.#.###.#...',
      '...#...#.###.',
      '.#####.#.....',
      '.....#.#####.',
      '.###.#.....#.',
      '...#...###...',
    ]
    const cols = rows[0].length
    this.maze.cols = cols
    const c = ISLANDS.rute
    const size = 0.86
    const origin = new THREE.Vector3(c.x - ((cols - 1) * size) / 2, 0.42, c.z - ((rows.length - 1) * size) / 2)
    const wallGeo = new RoundedBoxGeometry(size * 0.96, 0.46, size * 0.96, 2, 0.06)
    const tileGeo = new RoundedBoxGeometry(size * 0.9, 0.1, size * 0.9, 1, 0.02)
    this.disposables.push(wallGeo, tileGeo)
    const open: number[] = []
    rows.forEach((row, r) =>
      [...row].forEach((ch, k) => {
        const p = origin.clone().add(new THREE.Vector3(k * size, 0, r * size))
        this.maze.cells.push(p)
        if (ch === '#') {
          const wall = new THREE.Mesh(wallGeo, this.marbleMat)
          wall.position.set(p.x, p.y + 0.23, p.z)
          this.add(wall)
        } else open.push(r * cols + k)
      }),
    )
    const floorMat = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.05, emissive: '#ffffff', emissiveIntensity: 0 })
    this.mazeFloor = new THREE.InstancedMesh(tileGeo, floorMat, this.maze.cells.length)
    const m = new THREE.Matrix4()
    this.maze.cells.forEach((p, i) => {
      m.makeTranslation(p.x, p.y, p.z)
      this.mazeFloor.setMatrixAt(i, m)
      this.mazeFloor.setColorAt(i, new THREE.Color('#d9d2d6'))
    })
    this.disposables.push(floorMat, this.mazeFloor)
    this.add(this.mazeFloor)
    // BFS dari pojok kiri atas ke pojok kanan bawah
    const start = 0, goal = rows.length * cols - 1
    const prev = new Map<number, number>([[start, -1]])
    const queue = [start]
    while (queue.length) {
      const cur = queue.shift()!
      this.maze.visited.push(cur)
      if (cur === goal) break
      const r = Math.floor(cur / cols), k = cur % cols
      for (const [dr, dk] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
        const nr = r + dr, nk = k + dk
        if (nr < 0 || nk < 0 || nr >= rows.length || nk >= cols || rows[nr][nk] === '#') continue
        const n = nr * cols + nk
        if (!prev.has(n)) {
          prev.set(n, cur)
          queue.push(n)
        }
      }
    }
    for (let at = prev.has(goal) ? goal : -1; at !== -1; at = prev.get(at)!) this.maze.path.unshift(at)
    this.mazeOrb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), new THREE.MeshStandardMaterial({ color: '#ff3355', emissive: '#e0153a', emissiveIntensity: 1.6 }))
    this.disposables.push(this.mazeOrb.geometry, this.mazeOrb.material as THREE.Material)
    this.add(this.mazeOrb)
    void open
  }

  private buildLogic() {
    const c = ISLANDS.logika
    const pedestal = columnGeometry(1.7, 0.36, false, 90)
    this.disposables.push(pedestal)
    ;[-1.7, 1.7].forEach((dx) => {
      const p = new THREE.Mesh(pedestal, this.marbleMat)
      p.position.set(c.x + dx, 0.18, c.z + 0.6)
      this.add(p)
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 20), new THREE.MeshStandardMaterial({ color: '#efe9e4', roughness: 0.2, metalness: 0.1, emissive: '#f2b84b', emissiveIntensity: 0 }))
      orb.position.set(c.x + dx, 2.25, c.z + 0.6)
      this.disposables.push(orb.geometry, orb.material)
      this.logic.orbs.push(orb)
      this.add(orb)
    })
    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.24, 18, 80, Math.PI), this.marbleMat)
    arch.position.set(c.x, 1.5, c.z - 0.6)
    const legGeo = columnGeometry(1.5, 0.28, false, 91)
    this.disposables.push(arch.geometry, legGeo)
    ;[-2.4, 2.4].forEach((dx) => {
      const leg = new THREE.Mesh(legGeo, this.marbleMat)
      leg.position.set(c.x + dx, 0.05, c.z - 0.6)
      this.add(leg)
    })
    this.add(arch)
    const key = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), new THREE.MeshStandardMaterial({ color: '#f2d9df', roughness: 0.15, metalness: 0.2, flatShading: true, emissive: '#e0153a', emissiveIntensity: 0 }))
    key.position.set(c.x, 3.95, c.z - 0.6)
    key.scale.y = 1.3
    this.disposables.push(key.geometry, key.material)
    this.logic.key = key
    this.add(key)
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.5, 14, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: '#ff5c7a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.NormalBlending, side: THREE.DoubleSide }),
    )
    beam.position.set(c.x, 11, c.z - 0.6)
    this.disposables.push(beam.geometry, beam.material)
    this.logic.beam = beam
    this.add(beam)
  }

  private buildGoldShards() {
    const geo = new THREE.TetrahedronGeometry(0.26)
    const count = this.opts.lowPower ? 60 : 110
    const mesh = new THREE.InstancedMesh(geo, this.goldMat, count)
    const random = rng(77)
    for (let i = 0; i < count; i++) {
      const v = new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize().multiplyScalar(4 + random() * 7)
      v.y = Math.abs(v.y) * 0.8 + 1
      this.goldData.push({ from: v, rot: new THREE.Euler(random() * 6, random() * 6, random() * 6), spin: new THREE.Vector3(random() * 4, random() * 4, random() * 4) })
      mesh.setColorAt(i, new THREE.Color().setHSL(0.11, 0.55, 0.45 + random() * 0.3))
    }
    mesh.frustumCulled = false
    mesh.visible = false
    this.disposables.push(geo, mesh)
    return this.add(mesh)
  }

  /* ------------------------------ API ------------------------------ */

  setTheme(dark: boolean) {
    const t = dark ? THEMES.dark : THEMES.light
    ;(this.scene.background as THREE.Color).copy(t.mist)
    this.fog.color.copy(t.mist)
    this.fog.density = t.fog
    this.milk.material.color.copy(t.mist)
    this.milk.material.opacity = t.milk
    this.hemi.intensity = t.hemi
    this.hemi.groundColor.set(dark ? '#2a2230' : '#d8cfd6')
    this.sun.intensity = t.sun
    this.renderer.toneMappingExposure = t.exposure
    this.scene.traverse((o) => {
      if (o.name === 'mist') ((o as THREE.Sprite).material as THREE.SpriteMaterial).color.set(dark ? '#3a3342' : '#ffffff')
    })
  }

  setGem(config: GemConfig) {
    const prev = this.gemConfig
    this.gemConfig = config
    if (!prev || prev.shape !== config.shape) {
      this.gem.geometry.dispose()
      this.gem.geometry = gemGeometry(config.shape)
    }
    const old = this.gem.material as THREE.Material
    this.gem.material = gemMaterial(config.material, config.hue, config.shape, this.marbleMat.map)
    old.dispose()
    this.gemPivot.scale.setScalar(0.82)
  }

  setConfigActive(active: boolean) {
    this.configActive = active
    this.renderer.domElement.style.cursor = active ? 'grab' : ''
    this.renderer.domElement.style.touchAction = active ? 'pan-y' : ''
  }

  /** Dipanggil setiap frame oleh StoryHome dengan progres yang sudah dihaluskan. */
  frame(p: number, time: number) {
    const dt = Math.min(0.05, this.lastTime ? (time - this.lastTime) / 1000 : 0.016)
    this.lastTime = time
    const motion = this.opts.reducedMotion ? 0.25 : 1
    this.clock += dt * motion
    this.mouseSmooth.lerp(this.mouse, 0.05)

    this.updateCamera(p)
    this.updateHero(p, dt)
    this.updatePetals(dt * motion)
    this.updateChapters(p, dt * motion)
    this.updateGem(p, dt)

    this.scene.traverse((o) => {
      if (o.name === 'mist') {
        o.position.x += (o.userData.drift as number) * dt * motion
        if (o.position.x > 34) o.position.x = -34
        if (o.position.x < -34) o.position.x = 34
      }
    })
    this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    this.resizeObserver.disconnect()
    window.removeEventListener('pointermove', this.onPointerMove)
    window.removeEventListener('pointerup', this.onPointerUp)
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown)
    this.gem.geometry.dispose()
    ;(this.gem.material as THREE.Material).dispose()
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry?.dispose?.()
      }
    })
    this.disposables.forEach((d) => d.dispose())
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }

  /* ---------------------------- per frame --------------------------- */

  private resize() {
    const w = this.container.clientWidth || window.innerWidth
    const h = this.container.clientHeight || window.innerHeight
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    // layar sempit: perlebar pandangan agar adegan tetap muat
    this.camera.fov = w / h < 0.8 ? 58 : 42
    this.camera.updateProjectionMatrix()
  }

  private updateCamera(p: number) {
    let a = KEYS[0], b = KEYS[KEYS.length - 1]
    for (let i = 0; i < KEYS.length - 1; i++) {
      if (p >= KEYS[i].p && p <= KEYS[i + 1].p) {
        a = KEYS[i]
        b = KEYS[i + 1]
        break
      }
    }
    const t = ease(clamp01((p - a.p) / (b.p - a.p || 1)))
    const pos = new THREE.Vector3(...a.pos).lerp(new THREE.Vector3(...b.pos), t)
    const look = new THREE.Vector3(...a.look).lerp(new THREE.Vector3(...b.look), t)
    // parallax lembut mengikuti kursor (dimatikan saat konfigurator diseret)
    const par = this.dragging ? 0 : 0.5
    pos.x += this.mouseSmooth.x * par
    pos.y += this.mouseSmooth.y * par * 0.5
    // napas kamera yang sangat pelan
    pos.y += Math.sin(this.clock * 0.6) * 0.05
    this.camera.position.copy(pos)
    this.camera.lookAt(look)
    this.camera.updateMatrixWorld()
  }

  private updateHero(p: number, dt: number) {
    const heroT = clamp01(p / 0.13)
    const shatter = (p - 0.0975) / 0.06 // 0 saat bingkai pecah, 2 saat serpihan lewat
    const slot = this.opts.getSlot()
    if (shatter <= 0 && slot && slot.width > 0) {
      // Letakkan bingkai tepat di belakang lubang huruf O pada judul HTML.
      const vw = this.container.clientWidth || window.innerWidth
      const vh = this.container.clientHeight || window.innerHeight
      const cx = ((slot.left + slot.width / 2) / vw) * 2 - 1
      const cy = -(((slot.top + slot.height / 2) / vh) * 2 - 1)
      const H = 3.4
      const fovH = 2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))
      const dist = Math.max(0.9, H / (fovH * (slot.height / vh) * 1.08))
      const ray = new THREE.Vector3(cx, cy, 0.5).unproject(this.camera).sub(this.camera.position).normalize()
      const forward = new THREE.Vector3()
      this.camera.getWorldDirection(forward)
      const along = dist / Math.max(0.2, ray.dot(forward))
      this.heroAnchor.copy(this.camera.position).addScaledVector(ray, along)
      this.hero.position.copy(this.heroAnchor)
      this.hero.quaternion.copy(this.camera.quaternion)
    }
    this.hero.visible = shatter <= 0 && heroT < 1
    this.heroGem.rotation.y += dt * 0.8
    this.heroGem.rotation.x = Math.sin(this.clock) * 0.2
    this.hero.rotation.z = Math.sin(this.clock * 0.7) * 0.02

    // Serpihan kaca — sepenuhnya ditentukan oleh progres, jadi bisa digulir mundur.
    const show = shatter > 0 && shatter < 2.3
    this.shards.visible = show
    if (show) {
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3()
      const dist = Math.pow(shatter, 1.35) * 8
      const fade = shatter > 1.6 ? 1 - (shatter - 1.6) / 0.7 : 1
      const near = THREE.MathUtils.clamp(this.heroAnchor.distanceTo(this.camera.position) * 0.2, 0.3, 1)
      this.shardData.forEach((d, i) => {
        v.copy(d.dir).applyQuaternion(this.camera.quaternion).multiplyScalar(dist).add(this.heroAnchor)
        q.setFromEuler(new THREE.Euler(d.rot.x + d.spin.x * shatter, d.rot.y + d.spin.y * shatter, d.rot.z + d.spin.z * shatter))
        s.copy(d.scale).multiplyScalar(Math.max(0, fade) * near * (0.5 + Math.min(1, shatter * 3) * 0.7))
        m.compose(v, q, s)
        this.shards.setMatrixAt(i, m)
      })
      this.shards.instanceMatrix.needsUpdate = true
    }
  }

  private updatePetals(dt: number) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3()
    const anchor = this.camera.position
    const forward = new THREE.Vector3()
    this.camera.getWorldDirection(forward)
    this.petalData.forEach((d, i) => {
      d.y -= d.speed * dt
      d.phase += dt
      if (d.y < -0.2) {
        d.y = 12 + Math.random() * 2
      }
      v.set(anchor.x + d.x + Math.sin(d.phase * d.sway) * 0.8, d.y, anchor.z + forward.z * 8 + d.z)
      e.set(d.phase * d.spin.x, d.phase * d.spin.y, d.phase * d.spin.z)
      q.setFromEuler(e)
      s.setScalar(d.scale)
      m.compose(v, q, s)
      this.petals.setMatrixAt(i, m)
    })
    this.petals.instanceMatrix.needsUpdate = true
  }

  private updateChapters(p: number, dt: number) {
    // I — astrolab
    this.astrolabe.forEach((g, i) => {
      g.rotation.y += dt * (0.25 + i * 0.12) * (i % 2 ? -1 : 1)
      g.rotation.z = Math.sin(this.clock * 0.3 + i) * 0.15
    })

    // II — pilar yang mengurutkan dirinya sendiri (bubble sort)
    const s = this.sortState
    const near = p > 0.3 && p < 0.56
    if (near) {
      s.timer += dt
      const stepTime = 0.62
      if (s.phase === 'run' && s.timer > stepTime) {
        s.timer = 0
        const step = s.steps[s.index]
        if (step) {
          s.comparisons++
          if (step.swap) {
            s.swaps++
            const ia = s.order.indexOf(step.a), ib = s.order.indexOf(step.b)
            ;[s.order[ia], s.order[ib]] = [s.order[ib], s.order[ia]]
          }
          s.index++
        } else {
          s.phase = 'rest'
        }
        this.opts.onReadout('urut', `perbandingan ${String(s.comparisons).padStart(2, '0')} · pertukaran ${String(s.swaps).padStart(2, '0')}`)
      } else if (s.phase === 'rest' && s.timer > 3.2) {
        // kocok ulang lalu mulai lagi
        s.timer = 0
        const random = rng(Math.floor(this.clock * 1000))
        for (let i = s.order.length - 1; i > 0; i--) {
          const j = Math.floor(random() * (i + 1))
          ;[s.order[i], s.order[j]] = [s.order[j], s.order[i]]
        }
        this.planSort()
      }
    }
    const current = s.steps[Math.max(0, s.index - 1)]
    const c = ISLANDS.urut
    const sortedFrom = s.phase === 'rest' ? 0 : 99
    this.sortColumns.forEach((col, i) => {
      const slot = s.order.indexOf(i)
      const targetX = c.x + (slot - 3.5) * 0.82
      col.position.x += (targetX - col.position.x) * Math.min(1, dt * 7)
      const active = s.phase === 'run' && current && (current.a === i || current.b === i)
      const swapGlow = active && current.swap
      const target = swapGlow ? SWAP : active ? COMPARE : slot >= sortedFrom ? SORTED : IDLE
      col.material.color.lerp(target, Math.min(1, dt * 6))
      col.material.emissive.copy(col.material.color).multiplyScalar(swapGlow || active ? 0.35 : 0)
      col.position.y = 0.18 + (active ? 0.12 : 0)
    })

    // III — labirin: BFS lalu rute menyala
    const mz = this.maze
    if (p > 0.48 && p < 0.75) {
      mz.timer += dt
      const total = mz.visited.length * 0.06 + mz.path.length * 0.12 + 3
      if (mz.timer > total) mz.timer = 0
      const visitedCount = Math.min(mz.visited.length, Math.floor(mz.timer / 0.06))
      const pathT = mz.timer - mz.visited.length * 0.06
      const pathCount = pathT > 0 ? Math.min(mz.path.length, Math.floor(pathT / 0.12) + 1) : 0
      const base = new THREE.Color('#d9d2d6'), seen = new THREE.Color('#9f8ce6'), route = new THREE.Color('#e3163c')
      const pathSet = new Set(mz.path.slice(0, pathCount))
      mz.cells.forEach((_, i) => this.mazeFloor.setColorAt(i, base))
      mz.visited.slice(0, visitedCount).forEach((i) => this.mazeFloor.setColorAt(i, seen))
      pathSet.forEach((i) => this.mazeFloor.setColorAt(i, route))
      if (this.mazeFloor.instanceColor) this.mazeFloor.instanceColor.needsUpdate = true
      const head = pathCount > 0 ? mz.path[pathCount - 1] : mz.visited[Math.max(0, visitedCount - 1)]
      const target = mz.cells[head]
      if (target) {
        this.mazeOrb.position.lerp(new THREE.Vector3(target.x, target.y + 0.35, target.z), Math.min(1, dt * 10))
      }
      this.mazeOrb.visible = true
      this.opts.onReadout('rute', pathCount > 0 ? `rute ditemukan · ${mz.path.length - 1} langkah` : `sel diperiksa · ${String(visitedCount).padStart(3, '0')}`)
    }

    // IV — gerbang AND
    const lg = this.logic
    lg.timer += dt
    const row = Math.floor(lg.timer / 1.8) % 4
    const a = row >= 2, b = row % 2 === 1
    const out = a && b
    ;[a, b].forEach((on, i) => {
      const orb = lg.orbs[i].material
      orb.color.lerp(on ? ORB_ON : ORB_OFF, Math.min(1, dt * 6))
      orb.emissiveIntensity += ((on ? 0.9 : 0) - orb.emissiveIntensity) * Math.min(1, dt * 6)
    })
    if (lg.key) {
      lg.key.material.color.lerp(out ? SWAP : KEY_OFF, Math.min(1, dt * 6))
      lg.key.material.emissiveIntensity += ((out ? 1.2 : 0) - lg.key.material.emissiveIntensity) * Math.min(1, dt * 6)
      lg.key.rotation.y += dt * (out ? 2 : 0.4)
    }
    if (lg.beam) lg.beam.material.opacity += ((out ? 0.28 : 0) - lg.beam.material.opacity) * Math.min(1, dt * 5)
    if (row !== lg.row && p > 0.66 && p < 0.9) {
      lg.row = row
      this.opts.onReadout('logika', `A = ${Number(a)} · B = ${Number(b)}  →  A AND B = ${Number(out)}`)
    }
  }

  private updateGem(p: number, dt: number) {
    // serpihan emas berkumpul menjadi permata
    const q = clamp01((p - 0.86) / 0.08)
    const gather = q > 0 && q < 1
    this.goldShards.visible = gather
    if (gather) {
      const m = new THREE.Matrix4(), rot = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3()
      const k = ease(q)
      this.goldData.forEach((d, i) => {
        v.copy(d.from).multiplyScalar(1 - k).add(this.gemPivot.position)
        rot.setFromEuler(new THREE.Euler(d.rot.x + d.spin.x * q * 3, d.rot.y + d.spin.y * q * 3, d.rot.z))
        s.setScalar(1 - smooth(0.75, 1, q))
        m.compose(v, rot, s)
        this.goldShards.setMatrixAt(i, m)
      })
      this.goldShards.instanceMatrix.needsUpdate = true
    }
    const appear = smooth(0.8, 1, q)
    this.gem.visible = appear > 0.01
    const targetScale = appear * (this.configActive ? 1 : 0.9)
    this.gemPivot.scale.setScalar(this.gemPivot.scale.x + (targetScale - this.gemPivot.scale.x) * Math.min(1, dt * 6))
    if (!this.dragging) {
      this.gemVel.multiplyScalar(0.95)
      this.gemRot.x += this.gemVel.x
      this.gemRot.y += this.gemVel.y + (this.opts.reducedMotion ? 0.001 : 0.004)
      this.gemRot.x += (0.25 - this.gemRot.x) * 0.02
    }
    this.gem.rotation.set(this.gemRot.x, this.gemRot.y, 0)
    this.gemPivot.position.y = 2.6 + Math.sin(this.clock * 1.1) * 0.08
  }

  /* ----------------------------- input ------------------------------ */

  private onPointerMove = (e: PointerEvent) => {
    this.mouse.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1))
    if (this.dragging) {
      const dx = e.clientX - this.lastPointer.x, dy = e.clientY - this.lastPointer.y
      this.lastPointer.set(e.clientX, e.clientY)
      this.gemRot.y += dx * 0.01
      this.gemRot.x = THREE.MathUtils.clamp(this.gemRot.x + dy * 0.01, -1.2, 1.2)
      this.gemVel.set(dy * 0.001, dx * 0.001)
    }
  }

  private onPointerDown = (e: PointerEvent) => {
    if (!this.configActive) return
    this.dragging = true
    this.lastPointer.set(e.clientX, e.clientY)
    this.renderer.domElement.style.cursor = 'grabbing'
  }

  private onPointerUp = () => {
    if (!this.dragging) return
    this.dragging = false
    this.renderer.domElement.style.cursor = this.configActive ? 'grab' : ''
  }
}

/* ------------------------------------------------------------------ */
/*  Permata: bentuk & material                                          */
/* ------------------------------------------------------------------ */

function gemGeometry(shape: GemShape): THREE.BufferGeometry {
  switch (shape) {
    case 'oktahedron':
      return new THREE.OctahedronGeometry(1.3)
    case 'bola':
      return new THREE.IcosahedronGeometry(1.15, 2)
    case 'kubus':
      return new RoundedBoxGeometry(1.6, 1.6, 1.6, 5, 0.2)
    case 'prisma':
      return new THREE.CylinderGeometry(0.95, 0.95, 1.9, 6)
    case 'simpul':
      return new THREE.TorusKnotGeometry(0.78, 0.27, 220, 28)
    default: {
      const g = new THREE.IcosahedronGeometry(1.1, 0)
      g.scale(1, 1.28, 1)
      return g
    }
  }
}

function gemMaterial(kind: GemMaterial, hue: number | null, shape: GemShape, marbleMap: THREE.Texture | null): THREE.Material {
  const faceted = shape !== 'kubus' && shape !== 'simpul'
  const tint = hue === null ? null : new THREE.Color().setHSL(hue / 360, 0.62, 0.56)
  const base = { flatShading: faceted }
  switch (kind) {
    case 'emas':
      return new THREE.MeshStandardMaterial({ ...base, color: tint ? tint.clone().lerp(new THREE.Color('#d8b06a'), 0.4) : '#d8b06a', metalness: 1, roughness: 0.2 })
    case 'marmer':
      return new THREE.MeshStandardMaterial({ ...base, color: tint ?? '#f7f4f2', map: marbleMap, roughness: 0.32 })
    case 'mutiara':
      return new THREE.MeshPhysicalMaterial({ ...base, color: tint ?? '#f5eef2', roughness: 0.22, iridescence: 1, iridescenceIOR: 1.7, sheen: 1, sheenColor: new THREE.Color('#f7c6dc'), clearcoat: 1 })
    case 'kaca':
      return new THREE.MeshPhysicalMaterial({ ...base, color: tint ?? '#e9f4fa', roughness: 0.02, transmission: 1, thickness: 1.4, ior: 1.5, clearcoat: 1 })
    case 'rubi':
      return new THREE.MeshPhysicalMaterial({ ...base, color: tint ?? '#c8102e', roughness: 0.05, transmission: 0.55, thickness: 1.6, ior: 1.76, clearcoat: 1 })
    case 'lapis':
      return new THREE.MeshStandardMaterial({ ...base, color: tint ?? '#2a43a0', roughness: 0.3, metalness: 0.15 })
    case 'obsidian':
      return new THREE.MeshPhysicalMaterial({ ...base, color: tint ? tint.clone().multiplyScalar(0.25) : '#141018', roughness: 0.06, metalness: 0.35, clearcoat: 1 })
    default:
      return new THREE.MeshPhysicalMaterial({ ...base, color: tint ?? '#f3bfd2', roughness: 0.12, transmission: 0.3, thickness: 1.2, iridescence: 0.6, iridescenceIOR: 1.4, clearcoat: 1 })
  }
}
