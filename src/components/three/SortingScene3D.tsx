import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { SortingStep } from '../../algorithms/sorting'
import { isWebGLAvailable } from './webglSupport'

interface SortingScene3DProps {
  step: SortingStep
}

export function SortingScene3D({ step }: SortingScene3DProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const stepRef = useRef(step)
  stepRef.current = step

  useEffect(() => {
    const container = mountRef.current
    if (!container || !isWebGLAvailable()) return

    const width = container.clientWidth || 720
    const height = container.clientHeight || 340

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100)
    camera.position.set(0, 4.6, 10.5)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    container.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.maxPolarAngle = Math.PI / 2.1
    controls.minDistance = 5
    controls.maxDistance = 18

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.65))
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.8)
    dirLight.position.set(6, 12, 8)
    dirLight.castShadow = true
    scene.add(dirLight)

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.1)
    rimLight.position.set(-8, 5, -6)
    scene.add(rimLight)

    // Stage floor & grid
    const floorGeo = new THREE.PlaneGeometry(24, 12)
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x090d16,
      roughness: 0.7,
      metalness: 0.2,
    })
    const floor = new THREE.Mesh(floorGeo, floorMat)
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    scene.add(floor)

    const grid = new THREE.GridHelper(22, 22, 0x1e293b, 0x111827)
    grid.position.y = 0.01
    scene.add(grid)

    const barGroup = new THREE.Group()
    scene.add(barGroup)

    const barGeo = new THREE.BoxGeometry(1, 1, 1)
    let meshes: THREE.Mesh[] = []

    const syncMeshCount = (count: number) => {
      while (meshes.length < count) {
        const mat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          roughness: 0.25,
          metalness: 0.35,
        })
        const mesh = new THREE.Mesh(barGeo, mat)
        mesh.castShadow = true
        mesh.receiveShadow = true
        barGroup.add(mesh)
        meshes.push(mesh)
      }
      while (meshes.length > count) {
        const removed = meshes.pop()!
        barGroup.remove(removed)
        ;(removed.material as THREE.Material).dispose()
      }
    }

    let frameId = 0
    const targetColor = new THREE.Color()

    const animate = () => {
      frameId = requestAnimationFrame(animate)
      const current = stepRef.current
      const arr = current.array
      const maxVal = Math.max(...arr, 1)
      const count = arr.length

      syncMeshCount(count)

      const spacing = Math.min(1.05, 11.5 / Math.max(count, 1))
      const barWidth = spacing * 0.72
      const startX = -((count - 1) * spacing) / 2

      for (let i = 0; i < count; i++) {
        const mesh = meshes[i]
        const mat = mesh.material as THREE.MeshStandardMaterial
        const normH = Math.max(0.35, (arr[i] / maxVal) * 3.8)

        const isSwapping = current.swapping.includes(i)
        const isComparing = current.comparing.includes(i)
        const isSorted = current.sorted.includes(i)

        let liftY = 0
        if (isSwapping) {
          targetColor.setHex(0xf43f5e) // Rose
          mat.emissive.setHex(0x9f1239)
          mat.emissiveIntensity = 0.55
          liftY = 0.38
        } else if (isComparing) {
          targetColor.setHex(0xfbbf24) // Amber
          mat.emissive.setHex(0xb45309)
          mat.emissiveIntensity = 0.45
          liftY = 0.2
        } else if (isSorted) {
          targetColor.setHex(0x10b981) // Emerald
          mat.emissive.setHex(0x047857)
          mat.emissiveIntensity = 0.35
        } else {
          targetColor.setHex(0x38bdf8) // Cyan
          mat.emissive.setHex(0x0369a1)
          mat.emissiveIntensity = 0.15
        }

        mat.color.lerp(targetColor, 0.25)
        mesh.scale.x = barWidth
        mesh.scale.z = barWidth
        mesh.scale.y += (normH - mesh.scale.y) * 0.22

        const targetX = startX + i * spacing
        const targetY = mesh.scale.y / 2 + liftY
        mesh.position.x += (targetX - mesh.position.x) * 0.25
        mesh.position.y += (targetY - mesh.position.y) * 0.25
      }

      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    const handleResize = () => {
      if (!container) return
      const w = container.clientWidth || 720
      const h = container.clientHeight || 340
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      cancelAnimationFrame(frameId)
      controls.dispose()
      barGeo.dispose()
      floorGeo.dispose()
      floorMat.dispose()
      meshes.forEach((m) => (m.material as THREE.Material).dispose())
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
      <div
        ref={mountRef}
        className="h-[310px] w-full cursor-grab active:cursor-grabbing sm:h-[350px]"
        aria-label="Panggung 3D visualisasi sorting (seret untuk memutar kamera)"
      />
      <div className="pointer-events-none absolute right-3 top-3 rounded-lg bg-slate-900/80 px-2.5 py-1 text-[11px] font-medium text-slate-300 backdrop-blur">
        3D WebGL • Seret untuk Putar & Zoom
      </div>
      {/* Value Readout Strip */}
      <div className="flex items-center justify-center gap-1.5 border-t border-slate-800/80 bg-slate-900/90 px-3 py-2">
        {step.array.map((val, idx) => {
          const isSwap = step.swapping.includes(idx)
          const isCmp = step.comparing.includes(idx)
          const isSort = step.sorted.includes(idx)
          return (
            <span
              key={idx}
              className={`min-w-[28px] rounded px-1.5 py-0.5 text-center font-mono text-xs font-bold ${
                isSwap
                  ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/50'
                  : isCmp
                    ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/50'
                    : isSort
                      ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/50'
                      : 'bg-slate-800 text-slate-300'
              }`}
            >
              {val}
            </span>
          )
        })}
      </div>
    </div>
  )
}
