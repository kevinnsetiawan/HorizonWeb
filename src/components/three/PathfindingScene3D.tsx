import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { toKey, type Coord, type PathfindingStep } from '../../algorithms/pathfinding'
import { isWebGLAvailable } from './webglSupport'

interface PathfindingScene3DProps {
  rows: number
  cols: number
  start: Coord
  end: Coord
  walls: Set<string>
  step: PathfindingStep
  onTileClick: (row: number, col: number) => void
}

export function PathfindingScene3D({
  rows,
  cols,
  start,
  end,
  walls,
  step,
  onTileClick,
}: PathfindingScene3DProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const stateRef = useRef({ start, end, walls, step, onTileClick })
  stateRef.current = { start, end, walls, step, onTileClick }

  useEffect(() => {
    const container = mountRef.current
    if (!container || !isWebGLAvailable()) return

    const width = container.clientWidth || 720
    const height = container.clientHeight || 360

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100)
    camera.position.set(0, 12.5, 11.5)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    container.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.maxPolarAngle = Math.PI / 2.2
    controls.minDistance = 7
    controls.maxDistance = 24

    // Studio Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.7))
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8)
    keyLight.position.set(8, 16, 10)
    keyLight.castShadow = true
    scene.add(keyLight)

    const accentLight = new THREE.DirectionalLight(0x38bdf8, 0.9)
    accentLight.position.set(-10, 6, -8)
    scene.add(accentLight)

    // Baseboard
    const boardGeo = new THREE.BoxGeometry(cols + 0.8, 0.3, rows + 0.8)
    const boardMat = new THREE.MeshStandardMaterial({
      color: 0x090d16,
      roughness: 0.7,
      metalness: 0.3,
    })
    const board = new THREE.Mesh(boardGeo, boardMat)
    board.position.y = -0.2
    board.receiveShadow = true
    scene.add(board)

    // Tile meshes
    const tileGeo = new THREE.BoxGeometry(0.86, 1, 0.86)
    const tileMeshes = new Map<string, THREE.Mesh>()
    const clickableMeshes: THREE.Mesh[] = []

    const offsetX = -(cols - 1) / 2
    const offsetZ = -(rows - 1) / 2

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const key = toKey(r, c)
        const mat = new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          roughness: 0.35,
          metalness: 0.25,
        })
        const mesh = new THREE.Mesh(tileGeo, mat)
        mesh.position.set(offsetX + c, 0.08, offsetZ + r)
        mesh.scale.y = 0.16
        mesh.castShadow = true
        mesh.receiveShadow = true
        mesh.userData = { row: r, col: c }
        scene.add(mesh)
        tileMeshes.set(key, mesh)
        clickableMeshes.push(mesh)
      }
    }

    // Raycaster for direct 3D tile clicking (distinguish click vs orbit drag)
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let downPos = { x: 0, y: 0 }

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY }
    }

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y)
      if (dist > 6) return // Ignore orbit drags

      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1

      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObjects(clickableMeshes)
      if (hits.length > 0) {
        const { row, col } = hits[0].object.userData as { row: number; col: number }
        stateRef.current.onTileClick(row, col)
      }
    }

    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointerup', onPointerUp)

    let frameId = 0
    const targetColor = new THREE.Color()

    const animate = () => {
      frameId = requestAnimationFrame(animate)
      const { start: s, end: e, walls: w, step: cur } = stateRef.current
      const startKey = toKey(s.row, s.col)
      const endKey = toKey(e.row, e.col)
      const visitedSet = new Set(cur.visited)
      const frontierSet = new Set(cur.frontier)
      const pathSet = new Set(cur.path)

      for (const [key, mesh] of tileMeshes.entries()) {
        const mat = mesh.material as THREE.MeshStandardMaterial
        let targetH = 0.16

        if (w.has(key)) {
          targetColor.setHex(0x475569)
          mat.emissive.setHex(0x0f172a)
          mat.emissiveIntensity = 0.2
          targetH = 0.95
        } else if (key === startKey) {
          targetColor.setHex(0x10b981)
          mat.emissive.setHex(0x059669)
          mat.emissiveIntensity = 0.75
          targetH = 0.72
        } else if (key === endKey) {
          targetColor.setHex(0xf43f5e)
          mat.emissive.setHex(0xe11d48)
          mat.emissiveIntensity = 0.75
          targetH = 0.72
        } else if (pathSet.has(key)) {
          targetColor.setHex(0x38bdf8)
          mat.emissive.setHex(0x0284c7)
          mat.emissiveIntensity = 0.8
          targetH = 0.56
        } else if (cur.current === key) {
          targetColor.setHex(0xa855f7)
          mat.emissive.setHex(0x7e22ce)
          mat.emissiveIntensity = 0.7
          targetH = 0.48
        } else if (frontierSet.has(key)) {
          targetColor.setHex(0xfbbf24)
          mat.emissive.setHex(0xb45309)
          mat.emissiveIntensity = 0.45
          targetH = 0.34
        } else if (visitedSet.has(key)) {
          targetColor.setHex(0x0284c7)
          mat.emissive.setHex(0x0369a1)
          mat.emissiveIntensity = 0.28
          targetH = 0.24
        } else {
          targetColor.setHex(0x1e293b)
          mat.emissive.setHex(0x000000)
          mat.emissiveIntensity = 0
          targetH = 0.14
        }

        mat.color.lerp(targetColor, 0.24)
        mesh.scale.y += (targetH - mesh.scale.y) * 0.22
        mesh.position.y = mesh.scale.y / 2
      }

      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    const handleResize = () => {
      if (!container) return
      const w = container.clientWidth || 720
      const h = container.clientHeight || 360
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('pointerup', onPointerUp)
      cancelAnimationFrame(frameId)
      controls.dispose()
      boardGeo.dispose()
      boardMat.dispose()
      tileGeo.dispose()
      clickableMeshes.forEach((m) => (m.material as THREE.Material).dispose())
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [rows, cols])

  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
      <div
        ref={mountRef}
        className="h-[340px] w-full cursor-pointer sm:h-[380px]"
        aria-label="Labirin 3D interaktif (klik sel untuk tembok, seret untuk putar kamera)"
      />
      <div className="pointer-events-none absolute right-3 top-3 rounded-lg bg-slate-900/80 px-2.5 py-1 text-[11px] font-medium text-slate-300 backdrop-blur">
        3D WebGL • Klik Sel = Edit • Seret = Putar
      </div>
    </div>
  )
}
