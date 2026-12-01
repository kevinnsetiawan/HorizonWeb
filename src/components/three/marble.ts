import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/** Pseudo-acak deterministik supaya dunia selalu sama setiap dimuat. */
export function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

export function canvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D, size: number) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  draw(ctx, size)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export function marbleTexture(seed = 7, base = '#f4f1ef', vein = '150,138,146') {
  const random = rng(seed)
  const texture = canvasTexture(512, (ctx, s) => {
    ctx.fillStyle = base
    ctx.fillRect(0, 0, s, s)
    ctx.filter = 'blur(1.2px)'
    for (let i = 0; i < 46; i++) {
      ctx.strokeStyle = `rgba(${vein},${0.05 + random() * 0.13})`
      ctx.lineWidth = 0.6 + random() * 2.6
      ctx.beginPath()
      const y = random() * s
      ctx.moveTo(-20, y)
      ctx.bezierCurveTo(s * 0.3, y + (random() - 0.5) * 260, s * 0.6, y + (random() - 0.5) * 260, s + 20, y + (random() - 0.5) * 200)
      ctx.stroke()
    }
  })
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  return texture
}

/** Pilar marmer berulir; `broken` membuat puncak patah bergerigi. */
export function columnGeometry(height: number, radius: number, broken: boolean, seed: number) {
  const geo = new THREE.CylinderGeometry(radius * 0.9, radius, height, 72, Math.max(4, Math.round(height * 2)), false)
  const pos = geo.attributes.position as THREE.BufferAttribute
  const random = rng(seed)
  const phase = random() * 10
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
    const r = Math.hypot(x, z)
    const a = Math.atan2(z, x)
    let nr = r
    if (r > radius * 0.3) nr = r * (1 - 0.07 * (0.5 + 0.5 * Math.cos(a * 20)))
    let ny = y
    if (broken && y > height / 2 - 0.001) {
      ny = y - (0.35 + 0.3 * Math.sin(a * 3 + phase) + 0.16 * Math.sin(a * 7 + phase * 2)) * radius * 1.6
    }
    const k = r > 0 ? nr / r : 0
    pos.setXYZ(i, x * k, ny, z * k)
  }
  geo.translate(0, height / 2, 0)
  geo.computeVertexNormals()
  return geo
}

export const isDarkTheme = () => Boolean(document.querySelector('.studio.dark'))

/**
 * Panggung marmer bersama untuk adegan lab: kabut, lantai marmer mengilap,
 * pantulan lingkungan, dan pilar-pilar di kejauhan — selaras dengan beranda.
 */
export function marbleStage(scene: THREE.Scene, renderer: THREE.WebGLRenderer, { radius }: { radius: number }) {
  const dark = isDarkTheme()
  const mist = new THREE.Color(dark ? '#15111a' : '#e6e3e8')
  scene.background = mist
  scene.fog = new THREE.Fog(mist, radius * 3.2, radius * 7.5)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = dark ? 1.05 : 0.8
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const pmrem = new THREE.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const env = pmrem.fromScene(room, 0.04).texture
  room.dispose()
  pmrem.dispose()
  scene.environment = env
  scene.environmentIntensity = dark ? 0.45 : 0.5

  scene.add(new THREE.HemisphereLight('#ffffff', dark ? '#2a2230' : '#d8cfd6', dark ? 0.5 : 0.55))

  const map = marbleTexture(13, dark ? '#d9d3d0' : '#f4f1ef')
  map.repeat.set(3, 3)
  const floorMat = new THREE.MeshPhysicalMaterial({ color: dark ? '#3a3340' : '#f1eeec', map, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.2 })
  const floor = new THREE.Mesh(new THREE.CircleGeometry(radius * 6, 96), floorMat)
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -0.32
  floor.receiveShadow = true
  scene.add(floor)

  const dais = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 1.05, 0.3, 120),
    new THREE.MeshPhysicalMaterial({ color: dark ? '#4a4250' : '#f6f3f1', map, roughness: 0.3, clearcoat: 0.6 }),
  )
  dais.position.y = -0.17
  dais.receiveShadow = true
  scene.add(dais)

  // grid tipis di lantai
  const grid = new THREE.GridHelper(radius * 10, Math.round(radius * 10), dark ? '#f3eef0' : '#2a2033', dark ? '#f3eef0' : '#2a2033')
  const gridMat = grid.material as THREE.LineBasicMaterial
  gridMat.transparent = true
  gridMat.opacity = dark ? 0.08 : 0.1
  gridMat.depthWrite = false
  grid.position.y = -0.315
  scene.add(grid)

  const columnMat = new THREE.MeshStandardMaterial({ color: dark ? '#57505c' : '#f3f0ee', map, roughness: 0.5 })
  const random = rng(radius * 31)
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (1.08 + (i / 6) * 0.84)
    const r = radius * (2.1 + random() * 0.8)
    const col = new THREE.Mesh(columnGeometry(3.5 + random() * 4.5, 0.55, i % 2 === 1, 200 + i), columnMat)
    col.position.set(Math.cos(a) * r, -0.32, Math.sin(a) * r)
    col.rotation.y = random() * Math.PI
    scene.add(col)
  }
  return () => {
    env.dispose()
    map.dispose()
  }
}

/** Material marmer berkilap untuk objek data di lab. */
export function polishedMaterial(color: THREE.ColorRepresentation) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, metalness: 0.02, clearcoat: 0.7, clearcoatRoughness: 0.15 })
}
