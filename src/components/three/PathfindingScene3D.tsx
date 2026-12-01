import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { toKey, type Coord, type PathfindingStep } from '../../algorithms/pathfinding'
import { createRenderer, driveScene, releaseScene, type ViewportEvents } from './webglSupport'
import { marbleStage, polishedMaterial } from './marble'

export interface PathfindingScene3DProps {
  rows: number
  cols: number
  start: Coord
  end: Coord
  walls: Set<string>
  step: PathfindingStep
  onTileClick: (row: number, col: number) => void
}

export function PathfindingScene3D({
  onReady, onUnavailable,
  rows,
  cols,
  start,
  end,
  walls,
  step,
  onTileClick,
}: PathfindingScene3DProps & ViewportEvents) {
  const mountRef = useRef<HTMLDivElement>(null)
  const stateRef = useRef({ start, end, walls, step, onTileClick })


  const redraw = useRef<() => void>(() => {})
  useEffect(() => {
    stateRef.current = { start, end, walls, step, onTileClick }
    redraw.current()
  })

  useEffect(() => {
    const container = mountRef.current
    if (!container) return
    const renderer = createRenderer()
    if (!renderer) { onUnavailable(); return }

    const width = container.clientWidth || 720
    const height = container.clientHeight || 360

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100)
    camera.position.set(0, 12.5, 11.5)

    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.4))
    renderer.shadowMap.enabled = true
    container.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.maxPolarAngle = Math.PI / 2.2
    controls.minDistance = 7
    controls.maxDistance = 24

    // Studio Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.25))
    const releaseStage = marbleStage(scene, renderer, { radius: Math.max(cols, rows) * 0.62 })
    const keyLight = new THREE.DirectionalLight(0xfff4ea, 1.5)
    keyLight.position.set(8, 16, 10)
    keyLight.castShadow = true
    scene.add(keyLight)

    const accentLight = new THREE.DirectionalLight(0xfff1e0, 0.5)
    accentLight.position.set(-10, 6, -8)
    scene.add(accentLight)

    // Baseboard
    const boardGeo = new THREE.BoxGeometry(cols + 0.8, 0.3, rows + 0.8)
    const boardMat = polishedMaterial(0xe3ddd9)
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
        const mat = polishedMaterial(0xe7e1de)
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

    const targetColor = new THREE.Color()

    const animate = () => {
      const blend = controls.enableDamping ? 0.24 : 1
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
          targetColor.setHex(0x8f8690)
          mat.emissive.setHex(0x000000)
          mat.emissiveIntensity = 0.2
          targetH = 0.95
        } else if (key === startKey) {
          targetColor.setHex(0xc9a058)
          mat.emissive.setHex(0x5a4214)
          mat.emissiveIntensity = 0.75
          targetH = 0.72
        } else if (key === endKey) {
          targetColor.setHex(0x2a2033)
          mat.emissive.setHex(0x000000)
          mat.emissiveIntensity = 0.75
          targetH = 0.72
        } else if (pathSet.has(key)) {
          targetColor.setHex(0xc8102e)
          mat.emissive.setHex(0x6a0818)
          mat.emissiveIntensity = 0.8
          targetH = 0.56
        } else if (cur.current === key) {
          targetColor.setHex(0xe0627a)
          mat.emissive.setHex(0x6a0818)
          mat.emissiveIntensity = 0.7
          targetH = 0.48
        } else if (frontierSet.has(key)) {
          targetColor.setHex(0xdcae55)
          mat.emissive.setHex(0x6b4a12)
          mat.emissiveIntensity = 0.45
          targetH = 0.34
        } else if (visitedSet.has(key)) {
          targetColor.setHex(0xeedfbf)
          mat.emissive.setHex(0x000000)
          mat.emissiveIntensity = 0.28
          targetH = 0.24
        } else {
          targetColor.setHex(0xe7e1de)
          mat.emissive.setHex(0x000000)
          mat.emissiveIntensity = 0
          targetH = 0.14
        }

        mat.color.lerp(targetColor, blend)
        mesh.scale.y += (targetH - mesh.scale.y) * blend
        mesh.position.y = mesh.scale.y / 2
      }

      controls.update()
      renderer.render(scene, camera)
    }

    const handleResize = () => {
      if (!container) return
      const w = container.clientWidth || 720
      const h = container.clientHeight || 360
      camera.aspect = w / h
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(Math.PI * 42 / 360) * Math.max(1, 1.65 / camera.aspect)))
      // Layar penuh (desktop): kamera menjauh agar objek muat di ruang antara panel kaca.
      camera.zoom = h > 560 ? (w / h > 1.35 ? 0.42 : 0.62) : 1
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
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('pointerup', onPointerUp)
      controls.dispose()
      releaseStage()
      releaseScene(scene, renderer)
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [rows, cols, onReady, onUnavailable])

  return <div ref={mountRef} className="webgl-mount" aria-label="Peta pencarian rute 3D"/>
}
