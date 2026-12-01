import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { GlyphRain } from './glyphRain'
import { isDarkTheme } from './marble'

/**
 * Lapisan 3D tipis di halaman lab & kuis: hujan karakter terenkripsi yang
 * bergeser mengikuti kursor dan scroll. Transparan, tanpa interaksi pointer,
 * dan berhenti saat tab tersembunyi.
 */
export default function AmbientField() {
  const mountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
    } catch {
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.3))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.className = 'ambient-canvas'
    renderer.domElement.setAttribute('aria-hidden', 'true')
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 80)
    camera.position.set(0, 0, 14)
    const narrow = window.innerWidth < 760
    const rain = new GlyphRain({
      drops: narrow ? 22 : 46,
      tail: 9,
      area: { x: 30, y: 22, z: 14 },
      seed: 321,
      dark: isDarkTheme(),
      opacity: 0.55,
      scale: 0.9,
      clearCenter: 6,
    })
    scene.add(rain.mesh)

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
    const themeWatch = new MutationObserver(() => rain.setDark(isDarkTheme()))
    const studio = document.querySelector('.studio')
    if (studio) themeWatch.observe(studio, { attributes: true, attributeFilter: ['class'] })

    const anchor = new THREE.Vector3()
    let raf = 0, last = 0, lastDraw = 0, scrollSmooth = window.scrollY
    const tick = (time: number) => {
      raf = requestAnimationFrame(tick)
      if (document.hidden) return
      // ~33 fps cukup untuk lapisan latar yang halus, dan menghemat GPU.
      if (time - lastDraw < 30) return
      lastDraw = time
      const dt = last ? Math.min(0.05, (time - last) / 1000) : 0.016
      last = time
      smoothMouse.lerp(mouse, 0.04)
      scrollSmooth += (window.scrollY - scrollSmooth) * 0.08
      camera.position.x = smoothMouse.x * 0.9
      camera.position.y = -smoothMouse.y * 0.6 - scrollSmooth * 0.004
      camera.lookAt(camera.position.x * 0.3, camera.position.y * 0.7, -6)
      anchor.set(0, camera.position.y - 11, 2)
      rain.update(dt, anchor, anchor.y)
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      themeWatch.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      rain.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    }
  }, [])

  return <div ref={mountRef} className="ambient-field" aria-hidden="true" />
}
