import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GRID_PALETTE } from './gridPalette'
import { isWebGLAvailable } from './webglSupport'

export type HeroPreviewMode = 'core' | 'sorting' | 'network'

const PREVIEW_LABELS: Record<HeroPreviewMode, string> = {
  core: 'Inti algoritma',
  sorting: 'Sorting',
  network: 'Grid pathfinding',
}

interface HeroScene3DProps {
  mode?: HeroPreviewMode
  darkMode: boolean
}

export function HeroScene3D({ mode = 'core', darkMode }: HeroScene3DProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const previewRef = useRef({ mode, darkMode })
  previewRef.current = { mode, darkMode }

  useEffect(() => {
    const container = mountRef.current
    if (!container || !isWebGLAvailable()) return

    const scene = new THREE.Scene()
    const baseFov = 35
    const camera = new THREE.PerspectiveCamera(baseFov, 1, 0.1, 100)
    camera.position.set(2.4, 3.6, 6.2)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.domElement.className = 'block size-full'
    container.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(0, -0.45, 0)
    controls.enableDamping = true
    controls.enablePan = false
    controls.minDistance = 4.5
    controls.maxDistance = 11
    controls.autoRotateSpeed = 0.4
    renderer.domElement.style.touchAction = 'pan-y pinch-zoom'

    // Let ordinary scrolling move the page, even when the pointer is over the scene.
    const handleWheel = (event: WheelEvent) => {
      if (!event.shiftKey || event.ctrlKey || event.metaKey) event.stopImmediatePropagation()
    }
    renderer.domElement.addEventListener('wheel', handleWheel, { capture: true, passive: true })

    const handleResize = () => {
      const { clientWidth: width, clientHeight: height } = container
      if (!width || !height) return

      const aspect = width / height
      const horizontalOffset = THREE.MathUtils.clamp((aspect - 0.85) * 0.01, 0, 0.055)
      const verticalOffset = aspect < 0.85 ? 0.025 : 0
      // Use the shorter side for framing so narrow screens can still show the full grid.
      const halfFov = THREE.MathUtils.degToRad(baseFov / 2)
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(halfFov) / Math.min(aspect, 1)))
      camera.setViewOffset(
        width,
        height,
        -width * horizontalOffset,
        -height * verticalOffset,
        width,
        height,
      )
      renderer.setSize(width, height, false)
    }
    handleResize()
    const resizeObserver = new ResizeObserver(handleResize)
    resizeObserver.observe(container)

    // Studio Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff)
    const keyLight = new THREE.DirectionalLight()
    keyLight.position.set(6, 9, 6)
    const rimLight = new THREE.DirectionalLight()
    rimLight.position.set(-6, -2, -5)
    scene.add(ambientLight, keyLight, rimLight)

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
    networkGroup.rotation.y = Math.PI / 2
    const tileGeo = new THREE.BoxGeometry(0.58, 1, 0.58)
    const wallMaterial = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.25 })
    const pathMaterial = wallMaterial.clone()
    const floorMaterial = wallMaterial.clone()
    const tiles: Array<{ mesh: THREE.Mesh; isPath: boolean; isWall: boolean; phase: number }> = []
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const isWall = (r === 1 && c < 3) || (r === 3 && c > 1)
        const isPath = !isWall && (r === 0 || c === 4 || (r === 2 && c >= 1))
        const material = isWall ? wallMaterial : isPath ? pathMaterial : floorMaterial
        const mesh = new THREE.Mesh(tileGeo, material)
        mesh.position.set((c - 2) * 0.72, 0, (r - 2) * 0.72)
        networkGroup.add(mesh)
        tiles.push({ mesh, isPath, isWall, phase: (r + c) * 0.4 })
      }
    }
    scene.add(networkGroup)

    // Grid Floor
    const darkGrid = new THREE.GridHelper(18, 24, 0x334155, 0x2b3d50)
    const lightGrid = new THREE.GridHelper(18, 24, 0xabc3e4, 0xb9cde8)
    darkGrid.position.y = lightGrid.position.y = -1.42

    const shadowCanvas = document.createElement('canvas')
    shadowCanvas.width = shadowCanvas.height = 128
    const shadowContext = shadowCanvas.getContext('2d')
    if (shadowContext) {
      const gradient = shadowContext.createRadialGradient(64, 64, 10, 64, 64, 64)
      gradient.addColorStop(0, 'rgb(37 86 133 / 47%)')
      gradient.addColorStop(0.55, 'rgb(37 86 133 / 28%)')
      gradient.addColorStop(1, 'rgb(37 86 133 / 0%)')
      shadowContext.fillStyle = gradient
      shadowContext.fillRect(0, 0, 128, 128)
    }
    const shadowTexture = new THREE.CanvasTexture(shadowCanvas)
    shadowTexture.colorSpace = THREE.SRGBColorSpace
    const floorShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, 5.8),
      new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false }),
    )
    floorShadow.rotation.x = -Math.PI / 2
    floorShadow.position.set(-0.2, -1.41, -0.15)
    scene.add(darkGrid, lightGrid, floorShadow)

    const updatePalette = (dark: boolean) => {
      const palette = GRID_PALETTE[dark ? 'dark' : 'light']
      ambientLight.intensity = dark ? 0.65 : 1.35
      keyLight.color.setHex(palette.keyLight)
      keyLight.intensity = dark ? 2.4 : 3.15
      rimLight.color.setHex(dark ? 0x10b981 : 0x5acdf7)
      rimLight.intensity = dark ? 1.9 : 1.15

      wallMaterial.color.setHex(palette.wall)
      pathMaterial.color.setHex(palette.path)
      pathMaterial.emissive.setHex(palette.pathGlow)
      pathMaterial.emissiveIntensity = dark ? 0.45 : 0.4
      floorMaterial.color.setHex(palette.floor)

      darkGrid.visible = dark
      lightGrid.visible = !dark
    }

    let frameId = 0
    let appliedDarkMode: boolean | undefined
    const startedAt = performance.now()
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')

    const animate = (now: number) => {
      frameId = requestAnimationFrame(animate)
      const t = motionPreference.matches ? 0 : (now - startedAt) / 1000
      const { mode: activeMode, darkMode } = previewRef.current
      if (darkMode !== appliedDarkMode) {
        updatePalette(darkMode)
        appliedDarkMode = darkMode
      }

      coreGroup.visible = activeMode === 'core'
      sortingGroup.visible = activeMode === 'sorting'
      networkGroup.visible = activeMode === 'network'
      floorShadow.visible = !darkMode && networkGroup.visible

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

      controls.autoRotate = !motionPreference.matches
      controls.update()
      renderer.render(scene, camera)
    }
    animate(startedAt)

    return () => {
      resizeObserver.disconnect()
      cancelAnimationFrame(frameId)
      renderer.domElement.removeEventListener('wheel', handleWheel, true)
      controls.dispose()
      darkGrid.dispose()
      lightGrid.dispose()
      shadowTexture.dispose()
      const geometries = new Set<THREE.BufferGeometry>()
      const materials = new Set<THREE.Material>()
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return

        geometries.add(object.geometry)
        const meshMaterials: THREE.Material[] = Array.isArray(object.material)
          ? object.material
          : [object.material]
        meshMaterials.forEach((material) => materials.add(material))
      })
      geometries.forEach((geometry) => geometry.dispose())
      materials.forEach((material) => material.dispose())
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  return (
    <div
      ref={mountRef}
      className="size-full cursor-grab active:cursor-grabbing"
      role="group"
      aria-label={`Kanvas 3D interaktif AlgoVis — ${PREVIEW_LABELS[mode]}`}
      title="Seret untuk memutar. Tahan Shift sambil menggulir untuk zoom."
    />
  )
}
