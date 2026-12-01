import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { isWebGLAvailable } from './webglSupport'

export type HeroPreviewMode = 'core' | 'sorting' | 'network'

interface HeroScene3DProps {
  mode?: HeroPreviewMode
}

export function HeroScene3D({ mode = 'core' }: HeroScene3DProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const modeRef = useRef<HeroPreviewMode>(mode)
  modeRef.current = mode

  useEffect(() => {
    const container = mountRef.current
    if (!container || !isWebGLAvailable()) return

    const width = container.clientWidth || 720
    const height = container.clientHeight || 440

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100)
    camera.position.set(5.4, 3.8, 6.4)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    container.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.enablePan = false
    controls.minDistance = 4.5
    controls.maxDistance = 11
    controls.autoRotate = true
    controls.autoRotateSpeed = 0.85

    // Studio Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.65))
    const keyLight = new THREE.DirectionalLight(0x38bdf8, 2.4)
    keyLight.position.set(6, 9, 6)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0x10b981, 1.9)
    rimLight.position.set(-6, -2, -5)
    scene.add(rimLight)

    // Group 1: Algorithmic Core
    const coreGroup = new THREE.Group()
    const outerMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.6, 1),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        wireframe: true,
        emissive: 0x0284c7,
        emissiveIntensity: 0.5,
      }),
    )
    const innerMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.85, 0),
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        metalness: 0.55,
        roughness: 0.2,
        emissive: 0x059669,
        emissiveIntensity: 0.4,
      }),
    )
    coreGroup.add(outerMesh, innerMesh)

    const nodeGeo = new THREE.BoxGeometry(0.26, 0.26, 0.26)
    const palette = [0x38bdf8, 0x10b981, 0xf59e0b, 0xf43f5e, 0xa855f7]
    const nodes: Array<{ mesh: THREE.Mesh; radius: number; speed: number; offset: number }> = []
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: palette[i % palette.length],
        metalness: 0.45,
        roughness: 0.25,
        emissive: palette[i % palette.length],
        emissiveIntensity: 0.3,
      })
      const mesh = new THREE.Mesh(nodeGeo, mat)
      coreGroup.add(mesh)
      nodes.push({
        mesh,
        radius: 2.35 + (i % 3) * 0.42,
        speed: 0.45 + (i % 4) * 0.14,
        offset: (i * Math.PI * 2) / 10,
      })
    }
    scene.add(coreGroup)

    // Group 2: 3D Sorting Pillars Preview
    const sortingGroup = new THREE.Group()
    const pillarGeo = new THREE.BoxGeometry(0.45, 1, 0.45)
    const pillars: Array<{ mesh: THREE.Mesh; baseH: number; phase: number }> = []
    const heights = [1.1, 2.5, 1.7, 3.1, 0.9, 2.2, 2.8, 1.4]
    heights.forEach((h, i) => {
      const color = i === 3 || i === 5 ? 0xfbbf24 : i >= 6 ? 0x10b981 : 0x38bdf8
      const mesh = new THREE.Mesh(
        pillarGeo,
        new THREE.MeshStandardMaterial({
          color,
          metalness: 0.35,
          roughness: 0.25,
          emissive: color,
          emissiveIntensity: 0.25,
        }),
      )
      mesh.position.x = (i - 3.5) * 0.68
      sortingGroup.add(mesh)
      pillars.push({ mesh, baseH: h, phase: i * 0.6 })
    })
    scene.add(sortingGroup)

    // Group 3: 3D Pathfinding / Network Matrix Preview
    const networkGroup = new THREE.Group()
    const tileGeo = new THREE.BoxGeometry(0.58, 1, 0.58)
    const tiles: Array<{ mesh: THREE.Mesh; isPath: boolean; isWall: boolean; phase: number }> = []
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const isWall = (r === 1 && c < 3) || (r === 3 && c > 1)
        const isPath = !isWall && (r === 0 || c === 4 || (r === 2 && c >= 1))
        const color = isWall ? 0x475569 : isPath ? 0x10b981 : 0x1e293b
        const mesh = new THREE.Mesh(
          tileGeo,
          new THREE.MeshStandardMaterial({
            color,
            roughness: 0.35,
            metalness: 0.25,
            emissive: isPath ? 0x059669 : 0x000000,
            emissiveIntensity: isPath ? 0.45 : 0,
          }),
        )
        mesh.position.set((c - 2) * 0.72, 0, (r - 2) * 0.72)
        networkGroup.add(mesh)
        tiles.push({ mesh, isPath, isWall, phase: (r + c) * 0.4 })
      }
    }
    scene.add(networkGroup)

    // Grid Floor
    const grid = new THREE.GridHelper(12, 16, 0x334155, 0x1e293b)
    grid.position.y = -1.6
    scene.add(grid)

    let frameId = 0
    const clock = new THREE.Clock()

    const animate = () => {
      frameId = requestAnimationFrame(animate)
      const t = clock.getElapsedTime()
      const activeMode = modeRef.current

      coreGroup.visible = activeMode === 'core'
      sortingGroup.visible = activeMode === 'sorting'
      networkGroup.visible = activeMode === 'network'

      if (activeMode === 'core') {
        outerMesh.rotation.y = t * 0.3
        outerMesh.rotation.x = Math.sin(t * 0.4) * 0.2
        innerMesh.rotation.y = -t * 0.65
        for (const n of nodes) {
          const a = t * n.speed + n.offset
          n.mesh.position.set(
            Math.cos(a) * n.radius,
            Math.sin(t * 1.4 + n.offset) * 0.4,
            Math.sin(a) * n.radius,
          )
          n.mesh.rotation.x = t * 0.8
          n.mesh.rotation.y = t * 0.9
        }
      } else if (activeMode === 'sorting') {
        for (const p of pillars) {
          const h = p.baseH + Math.sin(t * 2.2 + p.phase) * 0.35
          p.mesh.scale.y = Math.max(0.4, h)
          p.mesh.position.y = p.mesh.scale.y / 2 - 1.4
        }
      } else if (activeMode === 'network') {
        for (const tile of tiles) {
          const h = tile.isWall
            ? 1.15
            : tile.isPath
              ? 0.45 + Math.sin(t * 3 + tile.phase) * 0.12
              : 0.18
          tile.mesh.scale.y = h
          tile.mesh.position.y = h / 2 - 1.4
        }
      }

      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    const handleResize = () => {
      if (!container) return
      const w = container.clientWidth || 720
      const h = container.clientHeight || 440
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      cancelAnimationFrame(frameId)
      controls.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return (
    <div
      ref={mountRef}
      className="h-full min-h-[380px] w-full cursor-grab active:cursor-grabbing sm:min-h-[450px]"
      aria-label="Kanvas 3D interaktif AlgoVis (seret untuk memutar, scroll untuk zoom)"
    />
  )
}
