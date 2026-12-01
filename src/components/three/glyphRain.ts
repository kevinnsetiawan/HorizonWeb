import * as THREE from 'three'
import { rng } from './marble'

/**
 * Hujan karakter terenkripsi: setiap "tetes" adalah untaian glif yang jatuh.
 * Kepala untaian terus mengacak (seperti sedang didekripsi), ekornya berisi
 * glif lama yang memudar, dan sebuah garis cahaya tipis membuntuti di belakang.
 * Semua digambar dalam satu draw call (instancing + atlas glif).
 */

const GLYPHS = '0123456789ABCDEF∑λπ∂∫√∞≠≈⊕∧∨¬→↔∀∃ΔΩ{}<>/#%&$@01ΣΨΦ∴⊗≡'
const COLS = 8 // atlas 8×8 = 64 sel; sel terakhir dipakai untuk garis cahaya
const STREAK = COLS * COLS - 1

export const ACCENTS = {
  crimson: '#c8102e',
  gold: '#b8862e',
  iris: '#6b5cf0',
  lagoon: '#0f9fb3',
  rose: '#e0457f',
}

function glyphAtlas() {
  const size = 1024
  const cell = size / COLS
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#fff'
  ctx.shadowColor = 'rgba(255,255,255,0.95)'
  ctx.shadowBlur = cell * 0.16
  const chars = [...GLYPHS]
  for (let i = 0; i < STREAK; i++) {
    const ch = chars[i % chars.length]
    const x = (i % COLS) * cell + cell / 2
    const y = Math.floor(i / COLS) * cell + cell / 2
    ctx.font = `600 ${cell * 0.6}px ui-monospace, "Cascadia Mono", Consolas, "Courier New", monospace`
    ctx.fillText(ch, x, y + cell * 0.02)
  }
  // sel garis cahaya (ekor): gradasi vertikal lembut
  ctx.shadowBlur = 0
  const sx = (STREAK % COLS) * cell, sy = Math.floor(STREAK / COLS) * cell
  const g = ctx.createLinearGradient(0, sy, 0, sy + cell)
  g.addColorStop(0, 'rgba(255,255,255,0)')
  g.addColorStop(0.85, 'rgba(255,255,255,0.75)')
  g.addColorStop(1, 'rgba(255,255,255,1)')
  ctx.fillStyle = g
  ctx.fillRect(sx + cell * 0.44, sy, cell * 0.12, cell)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

interface Drop {
  x: number
  y: number
  z: number
  speed: number
  size: number
  color: THREE.Color
  head: THREE.Color
  glyphs: number[]
  timer: number
}

export interface GlyphRainOptions {
  drops: number
  tail: number
  area: { x: number; y: number; z: number }
  /** Jarak kabut (null = tanpa kabut, untuk lapisan transparan). */
  fog?: { color: THREE.Color; near: number; far: number } | null
  seed?: number
  dark?: boolean
  opacity?: number
  /** pengali ukuran glif */
  scale?: number
}

export class GlyphRain {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>
  private drops: Drop[] = []
  private opts: GlyphRainOptions
  private offset: Float32Array
  private glyph: Float32Array
  private alpha: Float32Array
  private color: Float32Array
  private size: Float32Array
  private atlas: THREE.Texture
  private random: () => number

  constructor(opts: GlyphRainOptions) {
    this.opts = opts
    this.random = rng(opts.seed ?? 1234)
    const perDrop = opts.tail + 1 // + garis cahaya
    const count = opts.drops * perDrop
    const base = new THREE.PlaneGeometry(1, 1)
    const geo = new THREE.InstancedBufferGeometry()
    geo.index = base.index
    geo.setAttribute('position', base.getAttribute('position'))
    geo.setAttribute('uv', base.getAttribute('uv'))
    geo.instanceCount = count
    this.offset = new Float32Array(count * 3)
    this.glyph = new Float32Array(count)
    this.alpha = new Float32Array(count)
    this.color = new Float32Array(count * 3)
    this.size = new Float32Array(count * 2)
    geo.setAttribute('iOffset', new THREE.InstancedBufferAttribute(this.offset, 3).setUsage(THREE.DynamicDrawUsage))
    geo.setAttribute('iGlyph', new THREE.InstancedBufferAttribute(this.glyph, 1).setUsage(THREE.DynamicDrawUsage))
    geo.setAttribute('iAlpha', new THREE.InstancedBufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage))
    geo.setAttribute('iColor', new THREE.InstancedBufferAttribute(this.color, 3).setUsage(THREE.DynamicDrawUsage))
    geo.setAttribute('iSize', new THREE.InstancedBufferAttribute(this.size, 2).setUsage(THREE.DynamicDrawUsage))
    this.atlas = glyphAtlas()
    const fog = opts.fog
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uAtlas: { value: this.atlas },
        uFogColor: { value: fog?.color ?? new THREE.Color('#ffffff') },
        uFogNear: { value: fog?.near ?? 1e5 },
        uFogFar: { value: fog?.far ?? 2e5 },
        uOpacity: { value: opts.opacity ?? 1 },
      },
      vertexShader: /* glsl */ `
        attribute vec3 iOffset; attribute float iGlyph; attribute float iAlpha;
        attribute vec3 iColor; attribute vec2 iSize;
        varying vec2 vUv; varying float vAlpha; varying vec3 vColor; varying float vDepth;
        void main() {
          vec4 mv = modelViewMatrix * vec4(iOffset, 1.0);
          mv.xy += position.xy * iSize;
          gl_Position = projectionMatrix * mv;
          float col = mod(iGlyph, ${COLS}.0);
          float row = floor(iGlyph / ${COLS}.0);
          vUv = vec2((col + uv.x) / ${COLS}.0, 1.0 - (row + 1.0 - uv.y) / ${COLS}.0);
          vAlpha = iAlpha; vColor = iColor; vDepth = -mv.z;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uAtlas; uniform vec3 uFogColor; uniform float uFogNear; uniform float uFogFar; uniform float uOpacity;
        varying vec2 vUv; varying float vAlpha; varying vec3 vColor; varying float vDepth;
        void main() {
          vec4 t = texture2D(uAtlas, vUv);
          float fog = smoothstep(uFogNear, uFogFar, vDepth);
          float a = t.a * vAlpha * uOpacity * (1.0 - fog * 0.85);
          if (a < 0.01) discard;
          gl_FragColor = vec4(mix(vColor, uFogColor, fog * 0.6), a);
          #include <colorspace_fragment>
        }`,
    })
    this.mesh = new THREE.Mesh(geo, mat)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 5

    const dark = Boolean(opts.dark)
    const palette = Object.values(ACCENTS).map((c) => new THREE.Color(c))
    for (let i = 0; i < opts.drops; i++) {
      const c = palette[i % palette.length].clone()
      if (dark) c.offsetHSL(0, 0, 0.18)
      const drop: Drop = {
        x: (this.random() - 0.5) * opts.area.x,
        y: this.random() * opts.area.y,
        z: -this.random() * opts.area.z,
        speed: 1.1 + this.random() * 2.2,
        size: (0.3 + this.random() * 0.42) * (opts.scale ?? 1),
        color: c,
        head: dark ? new THREE.Color('#ffffff') : c.clone().offsetHSL(0, 0.1, -0.12),
        glyphs: Array.from({ length: opts.tail }, () => this.pick()),
        timer: this.random(),
      }
      this.drops.push(drop)
    }
  }

  private pick() {
    return Math.floor(this.random() * (STREAK - 1))
  }

  /** Sesuaikan warna untuk latar gelap/terang tanpa membangun ulang. */
  setDark(dark: boolean) {
    const palette = Object.values(ACCENTS).map((c) => new THREE.Color(c))
    this.drops.forEach((d, i) => {
      const c = palette[i % palette.length]
      d.color.copy(c)
      if (dark) d.color.offsetHSL(0, 0, 0.18)
      d.head.copy(dark ? new THREE.Color('#ffffff') : c.clone().offsetHSL(0, 0.1, -0.12))
    })
  }

  setFogColor(color: THREE.Color) {
    this.mesh.material.uniforms.uFogColor.value.copy(color)
  }

  setOpacity(v: number) {
    this.mesh.material.uniforms.uOpacity.value = v
  }

  /** anchor = titik pusat area hujan (biasanya di depan kamera). */
  update(dt: number, anchor: THREE.Vector3, floorY = 0) {
    const { tail, area } = this.opts
    const perDrop = tail + 1
    const top = anchor.y + area.y
    this.drops.forEach((d, i) => {
      d.y -= d.speed * dt
      d.timer += dt
      // kepala terus mengacak; ekor menerima glif lama setiap langkah
      if (d.timer > 0.075) {
        d.timer = 0
        d.glyphs.pop()
        d.glyphs.unshift(this.pick())
      } else if (this.random() < 0.35) {
        d.glyphs[0] = this.pick()
      }
      const worldY = floorY + d.y
      if (worldY < floorY - d.size * tail) {
        d.y = top - floorY + this.random() * 4
        d.x = (this.random() - 0.5) * area.x
        d.z = -this.random() * area.z
      }
      const px = anchor.x + d.x
      const pz = anchor.z + d.z
      const fadeFloor = THREE.MathUtils.clamp((worldY - floorY) / 1.5, 0, 1)
      for (let k = 0; k < tail; k++) {
        const idx = i * perDrop + k
        const y = worldY + k * d.size * 1.08
        this.offset[idx * 3] = px
        this.offset[idx * 3 + 1] = y
        this.offset[idx * 3 + 2] = pz
        this.glyph[idx] = d.glyphs[k]
        const a = Math.pow(1 - k / tail, 1.7) * (k === 0 ? 1 : 0.85)
        this.alpha[idx] = a * (y < floorY ? 0 : 1) * (k === 0 ? Math.max(0.25, fadeFloor) : 1)
        const c = k === 0 ? d.head : d.color
        this.color[idx * 3] = c.r
        this.color[idx * 3 + 1] = c.g
        this.color[idx * 3 + 2] = c.b
        this.size[idx * 2] = d.size
        this.size[idx * 2 + 1] = d.size
      }
      // garis cahaya membuntuti sepanjang ekor
      const s = i * perDrop + tail
      const len = d.size * tail * 1.25
      this.offset[s * 3] = px
      this.offset[s * 3 + 1] = worldY + len / 2 + d.size * 0.3
      this.offset[s * 3 + 2] = pz - 0.01
      this.glyph[s] = STREAK
      this.alpha[s] = 0.45 * fadeFloor
      this.color[s * 3] = d.color.r
      this.color[s * 3 + 1] = d.color.g
      this.color[s * 3 + 2] = d.color.b
      this.size[s * 2] = d.size * 0.9
      this.size[s * 2 + 1] = len // gradasi terang di bawah (dekat kepala)
    })
    const geo = this.mesh.geometry
    ;(['iOffset', 'iGlyph', 'iAlpha', 'iColor', 'iSize'] as const).forEach((n) => (geo.getAttribute(n).needsUpdate = true))
  }

  dispose() {
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
    this.atlas.dispose()
  }
}
