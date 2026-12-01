import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { DEFAULT_GEM, type GemConfig } from '../story/chapters'
import { gemGeometry, gemMaterial } from '../story/storyWorld'
import { marbleStage, marbleTexture } from './marble'

export type QuizResult = 'benar' | 'salah' | null
export interface QuizEventDetail {
  results: QuizResult[]
  /** hasil jawaban terbaru, jika event dipicu oleh menjawab */
  last?: 'benar' | 'salah'
}

function readGem(): GemConfig {
  try {
    return { ...DEFAULT_GEM, ...(JSON.parse(localStorage.getItem('algovis.gem') || 'null') ?? {}) }
  } catch {
    return DEFAULT_GEM
  }
}

/**
 * Panggung 3D halaman kuis: permata rancanganmu melayang di atas dais marmer,
 * bereaksi pada setiap jawaban, dikelilingi enam permata kecil sebagai skor.
 */
export default function QuizStage() {
  const mountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    } catch {
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6))
    renderer.domElement.className = 'quiz-canvas'
    renderer.domElement.setAttribute('aria-hidden', 'true')
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120)
    const releaseStage = marbleStage(scene, renderer, { radius: 3.2 })
    const sun = new THREE.DirectionalLight('#fff4ea', 1.4)
    sun.position.set(-4, 8, 6)
    scene.add(sun)

    const config = readGem()
    const map = marbleTexture(5)
    const pivot = new THREE.Group()
    pivot.position.set(0, 2.1, 0)
    const gem = new THREE.Mesh(gemGeometry(config.shape), gemMaterial(config.material, config.hue, config.shape, map))
    gem.scale.setScalar(0.95)
    pivot.add(gem)
    scene.add(pivot)

    // cincin kejut (emas = benar, merah = salah)
    const shock = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.025, 8, 120),
      new THREE.MeshBasicMaterial({ color: '#d8b06a', transparent: true, opacity: 0, depthWrite: false }),
    )
    shock.rotation.x = Math.PI / 2
    pivot.add(shock)

    // enam permata kecil = enam soal
    const beads: THREE.Mesh<THREE.OctahedronGeometry, THREE.MeshPhysicalMaterial>[] = []
    const beadGeo = new THREE.OctahedronGeometry(0.16)
    for (let i = 0; i < 6; i++) {
      const bead = new THREE.Mesh(beadGeo, new THREE.MeshPhysicalMaterial({ color: '#e9e3e0', roughness: 0.15, clearcoat: 1, flatShading: true, emissive: '#000000' }))
      beads.push(bead)
      scene.add(bead)
    }
    const RESULT_COLOR = { benar: new THREE.Color('#d8a943'), salah: new THREE.Color('#d81f3f'), kosong: new THREE.Color('#e9e3e0') }
    let results: QuizResult[] = Array(6).fill(null)
    let pulse = 0, shake = 0, pulseKind: 'benar' | 'salah' = 'benar'
    const onQuiz = (e: Event) => {
      const detail = (e as CustomEvent<QuizEventDetail>).detail
      if (!detail) return
      results = detail.results
      if (detail.last) {
        pulseKind = detail.last
        if (detail.last === 'benar') pulse = 1
        else shake = 1
        ;(shock.material as THREE.MeshBasicMaterial).color.copy(RESULT_COLOR[detail.last])
      }
    }
    window.addEventListener('algovis:quiz', onQuiz)
    window.dispatchEvent(new Event('algovis:quiz-request'))

    const resize = () => {
      const w = mount.clientWidth || window.innerWidth
      const h = mount.clientHeight || window.innerHeight
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.fov = w / h < 0.9 ? 52 : 38
      camera.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(mount)
    const mouse = new THREE.Vector2(), smoothMouse = new THREE.Vector2()
    const onMove = (e: PointerEvent) => mouse.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1)
    window.addEventListener('pointermove', onMove, { passive: true })
    const reduce = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

    let raf = 0, last = 0, clock = 0
    const tick = (time: number) => {
      raf = requestAnimationFrame(tick)
      if (document.hidden) return
      const dt = last ? Math.min(0.05, (time - last) / 1000) : 0.016
      last = time
      clock += dt * (reduce ? 0.3 : 1)
      smoothMouse.lerp(mouse, 0.05)
      // Di layar lebar, permata digeser ke ruang kosong di antara panel kuis.
      const wide = camera.aspect > 1.2
      const focusX = wide ? -1.3 : 0
      camera.position.set(focusX + smoothMouse.x * 0.6, 3.4 - smoothMouse.y * 0.3, 11.5)
      camera.lookAt(focusX, 1.9, 0)

      pulse = Math.max(0, pulse - dt * 1.4)
      shake = Math.max(0, shake - dt * 2)
      const s = 0.72 + Math.sin(pulse * Math.PI) * 0.2
      gem.scale.setScalar(s)
      gem.rotation.y += dt * (0.35 + pulse * 6)
      gem.rotation.x = 0.25 + Math.sin(clock * 0.8) * 0.1
      pivot.position.x = Math.sin(clock * 40) * shake * 0.12
      pivot.position.y = 2.1 + Math.sin(clock * 1.1) * 0.08
      const k = pulseKind === 'benar' ? pulse : shake
      shock.scale.setScalar(1 + (1 - k) * 2.4)
      ;(shock.material as THREE.MeshBasicMaterial).opacity = k * 0.8

      beads.forEach((b, i) => {
        const a = clock * 0.35 + (i / 6) * Math.PI * 2
        b.position.set(Math.cos(a) * 2, 2.1 + Math.sin(a * 2) * 0.2, Math.sin(a) * 2)
        b.rotation.y += dt
        const r = results[i]
        const target = r === 'benar' ? RESULT_COLOR.benar : r === 'salah' ? RESULT_COLOR.salah : RESULT_COLOR.kosong
        b.material.color.lerp(target, Math.min(1, dt * 5))
        b.material.emissive.copy(b.material.color).multiplyScalar(r ? 0.35 : 0)
      })
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('algovis:quiz', onQuiz)
      window.removeEventListener('pointermove', onMove)
      releaseStage()
      map.dispose()
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose()
          ;(Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose())
        }
      })
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    }
  }, [])

  return <div ref={mountRef} className="quiz-stage" aria-hidden="true" />
}
