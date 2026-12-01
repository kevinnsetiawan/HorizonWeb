import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { GateType } from '../../algorithms/logicGates'
import { isWebGLAvailable } from './webglSupport'

interface LogicScene3DProps {
  gate: GateType
  inputsCount: 1 | 2
  hasCarry?: boolean
  inputA: boolean
  inputB: boolean
  output: boolean
  carry?: boolean
  onToggleA: () => void
  onToggleB: () => void
}

export function LogicScene3D({
  inputsCount,
  hasCarry,
  inputA,
  inputB,
  output,
  carry,
  onToggleA,
  onToggleB,
}: LogicScene3DProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const stateRef = useRef({
    inputsCount,
    hasCarry: Boolean(hasCarry),
    inputA,
    inputB,
    output,
    carry: Boolean(carry),
    onToggleA,
    onToggleB,
  })
  stateRef.current = {
    inputsCount,
    hasCarry: Boolean(hasCarry),
    inputA,
    inputB,
    output,
    carry: Boolean(carry),
    onToggleA,
    onToggleB,
  }

  useEffect(() => {
    const container = mountRef.current
    if (!container || !isWebGLAvailable()) return

    const width = container.clientWidth || 680
    const height = container.clientHeight || 290

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100)
    camera.position.set(0, 5.2, 6.4)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    container.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.maxPolarAngle = Math.PI / 2.1
    controls.minDistance = 4.5
    controls.maxDistance = 12

    // Studio Lights
    scene.add(new THREE.AmbientLight(0xffffff, 0.7))
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8)
    keyLight.position.set(4, 9, 6)
    keyLight.castShadow = true
    scene.add(keyLight)

    // PCB Board
    const pcbGeo = new THREE.BoxGeometry(7.6, 0.25, 3.8)
    const pcbMat = new THREE.MeshStandardMaterial({
      color: 0x0b1322,
      roughness: 0.6,
      metalness: 0.35,
    })
    const pcb = new THREE.Mesh(pcbGeo, pcbMat)
    pcb.position.y = -0.125
    pcb.receiveShadow = true
    scene.add(pcb)

    // Central IC Chip Package
    const chipGeo = new THREE.BoxGeometry(1.7, 0.45, 1.7)
    const chipMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.3,
      metalness: 0.6,
    })
    const chip = new THREE.Mesh(chipGeo, chipMat)
    chip.position.set(0, 0.22, 0)
    chip.castShadow = true
    scene.add(chip)

    // Chip top glowing ring
    const ringGeo = new THREE.BoxGeometry(1.3, 0.06, 1.3)
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.6,
    })
    const ring = new THREE.Mesh(ringGeo, ringMat)
    ring.position.set(0, 0.46, 0)
    scene.add(ring)

    // Input Switches (Clickable 3D Pads)
    const switchGeo = new THREE.BoxGeometry(0.75, 0.32, 0.75)
    const switchAMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3 })
    const switchA = new THREE.Mesh(switchGeo, switchAMat)
    switchA.position.set(-2.7, 0.16, -0.85)
    switchA.userData = { target: 'A' }
    scene.add(switchA)

    const switchBMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3 })
    const switchB = new THREE.Mesh(switchGeo, switchBMat)
    switchB.position.set(-2.7, 0.16, 0.85)
    switchB.userData = { target: 'B' }
    scene.add(switchB)

    // Wires
    const wireGeo = new THREE.BoxGeometry(1.8, 0.08, 0.14)
    const wireAMat = new THREE.MeshStandardMaterial({ color: 0x334155 })
    const wireA = new THREE.Mesh(wireGeo, wireAMat)
    wireA.position.set(-1.6, 0.05, -0.6)
    wireA.rotation.y = -0.18
    scene.add(wireA)

    const wireBMat = new THREE.MeshStandardMaterial({ color: 0x334155 })
    const wireB = new THREE.Mesh(wireGeo, wireBMat)
    wireB.position.set(-1.6, 0.05, 0.6)
    wireB.rotation.y = 0.18
    scene.add(wireB)

    const wireOutMat = new THREE.MeshStandardMaterial({ color: 0x334155 })
    const wireOut = new THREE.Mesh(wireGeo, wireOutMat)
    wireOut.position.set(1.6, 0.05, -0.4)
    scene.add(wireOut)

    const wireCarryMat = new THREE.MeshStandardMaterial({ color: 0x334155 })
    const wireCarry = new THREE.Mesh(wireGeo, wireCarryMat)
    wireCarry.position.set(1.6, 0.05, 0.6)
    scene.add(wireCarry)

    // Output LED Domes
    const ledGeo = new THREE.SphereGeometry(0.36, 24, 16)
    const ledOutMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.2 })
    const ledOut = new THREE.Mesh(ledGeo, ledOutMat)
    ledOut.position.set(2.7, 0.25, -0.4)
    scene.add(ledOut)

    const ledCarryMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.2 })
    const ledCarry = new THREE.Mesh(ledGeo, ledCarryMat)
    ledCarry.position.set(2.7, 0.25, 0.6)
    scene.add(ledCarry)

    // Raycaster to click 3D switches directly
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let downPos = { x: 0, y: 0 }

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY }
    }

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObjects([switchA, switchB])
      if (hits.length > 0) {
        const target = hits[0].object.userData.target
        if (target === 'A') stateRef.current.onToggleA()
        if (target === 'B' && stateRef.current.inputsCount === 2) stateRef.current.onToggleB()
      }
    }

    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointerup', onPointerUp)

    const setSignalStyle = (mat: THREE.MeshStandardMaterial, active: boolean, hex = 0x10b981) => {
      mat.color.setHex(active ? hex : 0x334155)
      mat.emissive.setHex(active ? hex : 0x000000)
      mat.emissiveIntensity = active ? 0.85 : 0
    }

    let frameId = 0
    const animate = () => {
      frameId = requestAnimationFrame(animate)
      const s = stateRef.current

      switchB.visible = s.inputsCount === 2
      wireB.visible = s.inputsCount === 2
      wireCarry.visible = s.hasCarry
      ledCarry.visible = s.hasCarry

      wireOut.position.z = s.hasCarry ? -0.45 : 0
      ledOut.position.z = s.hasCarry ? -0.45 : 0
      wireA.position.z = s.inputsCount === 1 ? 0 : -0.6
      wireA.rotation.y = s.inputsCount === 1 ? 0 : -0.18
      switchA.position.z = s.inputsCount === 1 ? 0 : -0.85

      setSignalStyle(switchAMat, s.inputA)
      setSignalStyle(wireAMat, s.inputA)
      setSignalStyle(switchBMat, s.inputB)
      setSignalStyle(wireBMat, s.inputB)
      setSignalStyle(wireOutMat, s.output)
      setSignalStyle(ledOutMat, s.output)
      setSignalStyle(wireCarryMat, s.carry, 0xf59e0b)
      setSignalStyle(ledCarryMat, s.carry, 0xf59e0b)

      switchA.position.y = s.inputA ? 0.24 : 0.14
      switchB.position.y = s.inputB ? 0.24 : 0.14

      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    const handleResize = () => {
      if (!container) return
      const w = container.clientWidth || 680
      const h = container.clientHeight || 290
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
        className="h-[270px] w-full cursor-pointer sm:h-[300px]"
        aria-label="Sirkuit PCB 3D interaktif (klik sakelar 3D atau seret untuk memutar)"
      />
      <div className="pointer-events-none absolute right-3 top-3 rounded-lg bg-slate-900/80 px-2.5 py-1 text-[11px] font-medium text-slate-300 backdrop-blur">
        3D PCB • Klik Sakelar 3D / Putar Kamera
      </div>
    </div>
  )
}
