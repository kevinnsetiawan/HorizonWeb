import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { rng } from './marble'

/**
 * Lapisan 3D tipis di belakang halaman lab & kuis: kelopak dan debu emas
 * yang melayang, bergeser mengikuti kursor dan scroll. Ringan dan berhenti
 * saat tab tersembunyi.
 */
export default function AmbientField() {
  const mountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' })
    } catch {
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.className = 'ambient-canvas'
    renderer.domElement.setAttribute('aria-hidden', 'true')
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 80)
    camera.position.set(0, 0, 14)
    scene.add(new THREE.HemisphereLight('#ffffff', '#e8d6dc', 1.6))
    const sun = new THREE.DirectionalLight('#fff1e6', 1.2)
    sun.position.set(-4, 6, 8)
    scene.add(sun)

    // Kelopak
    const shape = new THREE.Shape()
    shape.moveTo(0, -0.16)
    shape.bezierCurveTo(0.13, -0.1, 0.17, 0.08, 0, 0.17)
    shape.bezierCurveTo(-0.17, 0.08, -0.13, -0.1, 0, -0.16)
    const geo = new THREE.ShapeGeometry(shape, 6)
    const pos = geo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getX(i) * pos.getX(i) * 2.4)
    geo.computeVertexNormals()
    const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6, transparent: true, opacity: 0.85 })
    const count = window.innerWidth < 760 ? 26 : 48
    const petals = new THREE.InstancedMesh(geo, mat, count)
    const random = rng(321)
    const colors = ['#c8102e', '#dd2a46', '#e8455d', '#d7b16b'].map((c) => new THREE.Color(c))
    const data = Array.from({ length: count }, (_, i) => {
      petals.setColorAt(i, colors[i % colors.length])
      return { x: (random() - 0.5) * 26, y: (random() - 0.5) * 18, z: -random() * 14, speed: 0.25 + random() * 0.4, phase: random() * 10, spin: random() * 1.6 + 0.4, scale: 0.8 + random() * 1.1 }
    })
    petals.frustumCulled = false
    scene.add(petals)

    // Debu emas
    const dustGeo = new THREE.BufferGeometry()
    const dustCount = 140
    const dustPos = new Float32Array(dustCount * 3)
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (random() - 0.5) * 30
      dustPos[i * 3 + 1] = (random() - 0.5) * 20
      dustPos[i * 3 + 2] = -random() * 16
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3))
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: '#c9a058', size: 0.05, transparent: true, opacity: 0.7 }))
    scene.add(dust)

    const resize = () => {
      const w = window.innerWidth, h = window.innerHeight
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    window.addEventListener('resize', resize)
    const mouse = new THREE.Vector2(), smoothMouse = new THREE.Vector2()
    const onMove = (e: PointerEvent) => mouse.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1)
    window.addEventListener('pointermove', onMove, { passive: true })

    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3()
    let raf = 0, last = 0, scrollSmooth = window.scrollY
    const tick = (time: number) => {
      raf = requestAnimationFrame(tick)
      if (document.hidden) return
      const dt = last ? Math.min(0.05, (time - last) / 1000) : 0.016
      last = time
      smoothMouse.lerp(mouse, 0.04)
      scrollSmooth += (window.scrollY - scrollSmooth) * 0.08
      camera.position.x = smoothMouse.x * 0.8
      camera.position.y = -smoothMouse.y * 0.5 - scrollSmooth * 0.004
      camera.lookAt(0, camera.position.y * 0.6, -6)
      data.forEach((d, i) => {
        d.y -= d.speed * dt
        d.phase += dt
        if (d.y < camera.position.y - 11) d.y = camera.position.y + 11
        v.set(d.x + Math.sin(d.phase * 0.7) * 0.9, d.y, d.z)
        e.set(d.phase * d.spin, d.phase * d.spin * 0.7, d.phase * 0.4)
        q.setFromEuler(e)
        s.setScalar(d.scale)
        m.compose(v, q, s)
        petals.setMatrixAt(i, m)
      })
      petals.instanceMatrix.needsUpdate = true
      dust.rotation.y += dt * 0.02
      dust.position.y = -scrollSmooth * 0.002
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      geo.dispose()
      mat.dispose()
      petals.dispose()
      dustGeo.dispose()
      ;(dust.material as THREE.Material).dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    }
  }, [])

  return <div ref={mountRef} className="ambient-field" aria-hidden="true" />
}
