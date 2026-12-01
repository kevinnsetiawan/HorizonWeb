// A small software projection keeps the specimens interactive on devices without WebGL.
export type Specimen = 'knot' | 'sorting' | 'network' | 'chip'
type Point = [number, number, number]
type Face = { points: Point[]; ink: string; rib?: boolean }
const tau = Math.PI * 2

function unit([x, y, z]: Point): Point {
  const length = Math.hypot(x, y, z) || 1
  return [x / length, y / length, z / length]
}

function cross([x, y, z]: Point, [a, b, c]: Point): Point {
  return [y * c - z * b, z * a - x * c, x * b - y * a]
}

function knot(): Face[] {
  const center = (t: number): Point => {
    const r = 1.48 + 0.58 * Math.cos(3 * t)
    return [r * Math.cos(2 * t), r * Math.sin(2 * t), 0.84 * Math.sin(3 * t)]
  }
  const rings = Array.from({ length: 124 }, (_, i) => {
    const t = (tau * i) / 124
    const [x, y, z] = center(t)
    const next = center(t + 0.001)
    const tangent = unit([next[0] - x, next[1] - y, next[2] - z])
    const normal = unit(cross(tangent, [0, 0, 1]))
    const binormal = cross(tangent, normal)
    return Array.from({ length: 32 }, (_, j): Point => {
      const a = (tau * j) / 32
      const p = 0.37 * Math.cos(a)
      const q = 0.37 * Math.sin(a)
      return [
        x + p * normal[0] + q * binormal[0],
        y + p * normal[1] + q * binormal[1],
        z + p * normal[2] + q * binormal[2],
      ]
    })
  })
  return rings.flatMap((ring, i) =>
    ring.map((point, j) => {
      const next = rings[(i + 1) % rings.length]
      const k = (j + 1) % ring.length
      return {
        points: [point, ring[k], next[k], next[j]],
        ink: 'copper',
        rib: true,
      }
    }),
  )
}

function box(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  ink: string,
): Face[] {
  const vertices: Point[] = [
    [x, y, z],
    [x + w, y, z],
    [x + w, y + h, z],
    [x, y + h, z],
    [x, y, z + d],
    [x + w, y, z + d],
    [x + w, y + h, z + d],
    [x, y + h, z + d],
  ]
  return [
    [0, 3, 2, 1],
    [4, 5, 6, 7],
    [0, 4, 7, 3],
    [1, 2, 6, 5],
    [3, 7, 6, 2],
    [0, 1, 5, 4],
  ].map((indices) => ({ points: indices.map((i) => vertices[i]), ink }))
}

function bars(): Face[] {
  return [0.7, 1.12, 0.87, 1.6, 1.38, 2.05, 2.57, 2.3, 3.02].flatMap((h, i) =>
    box((i - 4.5) * 0.42, -1.4, -0.55, 0.28, h, 1.1, i === 6 ? 'gold' : 'mint'),
  )
}

function terrain(): Face[] {
  const faces: Face[] = []
  const route = [7, 7, 7, 6, 5, 5, 5, 6, 6, 6, 7, 7, 7, 6]
  const elevation = (x: number, z: number) => {
    const peak =
      Math.exp(-((x - 3) ** 2 + (z - 2) ** 2) / 9) +
      0.73 * Math.exp(-((x - 10) ** 2 + (z - 8) ** 2) / 7)
    return Math.max(0, peak * 1.8 - 0.1)
  }
  const point = (x: number, z: number): Point => [
    (x - 7) * 0.32,
    elevation(x, z) - 0.62,
    (z - 5) * 0.32,
  ]
  for (let x = 0; x < 14; x++)
    for (let z = 0; z < 10; z++) {
      faces.push({
        points: [
          point(x, z),
          point(x, z + 1),
          point(x + 1, z + 1),
          point(x + 1, z),
        ],
        ink: route[x] === z ? 'trail' : 'terrain',
      })
    }
  return faces
}

function circuit(): Face[] {
  const faces = box(-1.05, -0.2, -1.05, 2.1, 0.45, 2.1, 'purple')
  faces.push(...box(-0.76, 0.26, -0.76, 1.52, 0.13, 1.52, 'lilac'))
  for (let i = -3; i <= 3; i++) {
    const gap = i * 0.24
    for (const side of [-1, 1]) {
      const len = 0.38 + (Math.abs(i) % 3) * 0.18
      const start = side === 1 ? 1.05 : -1.05 - len
      faces.push(...box(start, -0.14, gap, len, 0.1, 0.105, 'pin'))
      faces.push(...box(gap, -0.14, start, 0.105, 0.1, len, 'pin'))
      const traceLength = 0.36 + ((i + 4) % 4) * 0.16
      const end = side === 1 ? start + len : start - traceLength
      faces.push(...box(end, -0.16, gap, traceLength, 0.03, 0.035, 'trace'))
      faces.push(...box(gap, -0.16, end, 0.035, 0.03, traceLength, 'trace'))
    }
  }
  return faces
}

const makers = { knot, sorting: bars, network: terrain, chip: circuit }
const cache = new Map<Specimen, Face[]>()
const colors: Record<string, [number, number, number]> = {
  copper: [241, 102, 49],
  mint: [111, 210, 170],
  gold: [212, 244, 184],
  terrain: [72, 121, 172],
  trail: [163, 216, 252],
  purple: [133, 108, 207],
  lilac: [181, 155, 231],
  pin: [160, 141, 212],
  trace: [91, 77, 142],
}

export function drawSpecimen(
  ctx: CanvasRenderingContext2D,
  kind: Specimen,
  w: number,
  h: number,
  yaw: number,
  pitch: number,
  zoom: number,
) {
  if (!cache.has(kind)) cache.set(kind, makers[kind]())
  const faces = cache.get(kind)!
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    a = Math.cos(pitch),
    b = Math.sin(pitch)
  const scale =
    Math.min(
      w / (kind === 'knot' ? 5.5 : 5.7),
      h / (kind === 'knot' ? 5.55 : 4.15),
    ) * zoom
  const rotate = ([x, y, z]: Point): Point => {
    const u = x * c + z * s,
      v = z * c - x * s
    return [u, y * a - v * b, y * b + v * a]
  }
  const layers = faces
    .map((f) => {
      const p = f.points.map(rotate)
      const u: Point = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]]
      const v: Point = [p[2][0] - p[1][0], p[2][1] - p[1][1], p[2][2] - p[1][2]]
      return {
        f,
        p,
        n: unit(cross(u, v)),
        z: (p[0][2] + p[1][2] + p[2][2] + p[3][2]) / 4,
      }
    })
    .filter(({ n }) => n[2] > -0.04)
    .sort((u, v) => u.z - v.z)
  ctx.clearRect(0, 0, w, h)
  ctx.save()
  ctx.translate(w / 2, h * (kind === 'knot' ? 0.5 : 0.5))
  ctx.lineJoin = 'round'
  for (const { f, p, n } of layers) {
    const rib = Boolean(f.rib)
    const light = Math.max(0, n[0] * -0.4 + n[1] * 0.56 + n[2] * 0.66)
    const [r, g, bl] = colors[f.ink]
    const shade = rib ? 0.16 + light * 0.64 : 0.35 + light * 0.73
    // Two reflected softboxes describe the curvature before the cross-section lines are drawn.
    const reflection = 2 * n[1] * n[2]
    const strip =
      Math.exp(-((reflection - 0.68) ** 2) / 0.013) *
      Math.max(0, 0.72 - n[0] * 0.38)
    const edge = Math.max(0, 1 - n[2]) ** 4
    const glint = rib
      ? 142 * strip +
        48 * edge +
        96 * Math.max(0, -0.43 * n[0] + 0.44 * n[1] + 0.79 * n[2]) ** 17
      : 0
    ctx.fillStyle =
      'rgb(' +
      [
        r * shade + glint,
        g * shade + glint * 0.91,
        bl * shade + glint * 0.78,
      ].join(',') +
      ')'
    const xy = p.map(([x, y, z]) => {
      const k = (scale * 10) / (10 - z * 0.34)
      return [x * k, -y * k]
    })
    ctx.beginPath()
    xy.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = rib ? 'rgba(190,89,50,0.20)' : 'rgba(214,231,255,0.38)'
    ctx.lineWidth = rib ? 0.39 : 0.72
    ctx.stroke()
    if (rib) {
      ctx.beginPath()
      ctx.moveTo(xy[0][0], xy[0][1])
      ctx.lineTo(xy[1][0], xy[1][1])
      ctx.strokeStyle = 'rgba(255,188,147,' + (0.22 + light * 0.57) + ')'
      ctx.lineWidth = Math.max(0.65, scale * 0.012)
      ctx.stroke()
    }
  }
  ctx.restore()
}
