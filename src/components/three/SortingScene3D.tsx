import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { SortingStep } from '../../algorithms/sorting'
import { createRenderer, driveScene, releaseScene, type ViewportEvents } from './webglSupport'
import { marbleStage, polishedMaterial } from './marble'

export interface SortingScene3DProps {
  step: SortingStep
}

export function SortingScene3D({ step, onReady, onUnavailable }: SortingScene3DProps & ViewportEvents) {
  const mountRef = useRef<HTMLDivElement>(null)
  const stepRef = useRef(step)


  const redraw = useRef<() => void>(() => {})
  useEffect(() => {
    stepRef.current = step
    redraw.current()
  })

  useEffect(() => {
    const container = mountRef.current
    if (!container) return
    const renderer = createRenderer()
    if (!renderer) { onUnavailable(); return }

    const width = container.clientWidth || 720
    const height = container.clientHeight || 340

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100)
    camera.position.set(2.1, 4.5, 11.6)

    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.4))
    renderer.shadowMap.enabled = true
    container.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(0, 1.55, 0)
    controls.enableDamping = true
    controls.maxPolarAngle = Math.PI / 2.1
    controls.minDistance = 5
    controls.maxDistance = 18

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.25))
    const dirLight = new THREE.DirectionalLight(0xfff4ea, 1.6)
    dirLight.position.set(6, 12, 8)
    dirLight.castShadow = true
    scene.add(dirLight)

    const rimLight = new THREE.DirectionalLight(0xfff1e0, 0.7)
    rimLight.position.set(-8, 5, -6)
    scene.add(rimLight)

    // Panggung marmer berkabut (sama dengan beranda)
    const releaseStage = marbleStage(scene, renderer, { radius: 7.2 })

    const barGroup = new THREE.Group()
    scene.add(barGroup)

    const barGeo = new THREE.BoxGeometry(1, 1, 1)
    const meshes: THREE.Mesh[] = []

    const syncMeshCount = (count: number) => {
      while (meshes.length < count) {
        const mat = polishedMaterial(0xeee6df)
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

    const targetColor = new THREE.Color()

    const animate = () => {
      const blend = controls.enableDamping ? 0.25 : 1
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
          targetColor.setHex(0xc8102e) // Merah
          mat.emissive.setHex(0x7a0a1f)
          mat.emissiveIntensity = 0.55
          liftY = 0.38
        } else if (isComparing) {
          targetColor.setHex(0xdcae55) // Emas
          mat.emissive.setHex(0x6b4a12)
          mat.emissiveIntensity = 0.45
          liftY = 0.2
        } else if (isSorted) {
          targetColor.setHex(0xe6cf9c) // Emas muda
          mat.emissive.setHex(0x5a4214)
          mat.emissiveIntensity = 0.2
        } else {
          targetColor.setHex(0xeee6df) // Marmer gading
          mat.emissive.setHex(0x000000)
          mat.emissiveIntensity = 0
        }

        mat.color.lerp(targetColor, blend)
        mesh.scale.x = barWidth
        mesh.scale.z = barWidth
        mesh.scale.y += (normH - mesh.scale.y) * blend

        const targetX = startX + i * spacing
        const targetY = mesh.scale.y / 2 + liftY
        mesh.position.x += (targetX - mesh.position.x) * blend
        mesh.position.y += (targetY - mesh.position.y) * blend
      }

      controls.update()
      renderer.render(scene, camera)
    }

    const handleResize = () => {
      if (!container) return
      const w = container.clientWidth || 720
      const h = container.clientHeight || 340
      camera.aspect = w / h
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(Math.PI * 40 / 360) * Math.max(1, 1.65 / camera.aspect)))
      // Layar penuh (desktop): kamera menjauh agar objek muat di ruang antara panel kaca.
      camera.zoom = h > 560 ? (w / h > 1.35 ? 0.62 : 0.8) : 1
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    const loop = driveScene(container, controls, animate, handleResize)
    redraw.current = loop.wake
    renderer.domElement.addEventListener('webglcontextlost', onUnavailable)
    onReady()

    return () => {
      loop.stop()
      renderer.domElement.removeEventListener('webglcontextlost', onUnavailable)
      controls.dispose()
      releaseStage()
      releaseScene(scene, renderer)
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [onReady, onUnavailable])

  return <div ref={mountRef} className="webgl-mount" aria-label="Batang sorting 3D"/>
}
