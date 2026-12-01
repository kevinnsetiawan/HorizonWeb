import { BufferGeometry, Material, Mesh, Scene, WebGLRenderer } from 'three'
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

export interface ViewportEvents {
  onReady: () => void
  onUnavailable: () => void
}

export function createRenderer() {
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    })
    if (!context) return null
    return new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  } catch {
    return null
  }
}

// Draw while controls or simulation data are settling. Idle and offscreen labs do no frame work.
export function driveScene(
  container: HTMLElement,
  controls: OrbitControls,
  draw: () => void,
  resize: () => void,
) {
  let frame = 0,
    budget = 0,
    visible = true,
    lastTime = 0
  const tick = (time: number) => {
    frame = 0
    if (!visible || document.hidden) return
    if (time - lastTime >= 30) {
      lastTime = time
      budget--
      draw()
    }
    if (budget > 0 && !frame) frame = requestAnimationFrame(tick)
  }
  const wake = () => {
    budget = 36
    if (visible && !document.hidden && !frame)
      frame = requestAnimationFrame(tick)
  }
  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  const damping = () => {
    controls.enableDamping = !media.matches
    wake()
  }
  const size = new ResizeObserver(() => {
    resize()
    wake()
  })
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    wake()
  })
  size.observe(container)
  intersection.observe(container)
  controls.addEventListener('change', wake)
  media.addEventListener('change', damping)
  document.addEventListener('visibilitychange', wake)
  damping()
  resize()
  draw()
  return {
    wake,
    stop() {
      size.disconnect()
      intersection.disconnect()
      controls.removeEventListener('change', wake)
      media.removeEventListener('change', damping)
      document.removeEventListener('visibilitychange', wake)
      cancelAnimationFrame(frame)
    },
  }
}

export function releaseScene(scene: Scene, renderer: WebGLRenderer) {
  const resources = new Set<Material | BufferGeometry>()
  scene.traverse((object) => {
    if (
      object instanceof Mesh ||
      ('geometry' in object && 'material' in object)
    ) {
      const mesh = object as Mesh
      resources.add(mesh.geometry)
      const materials = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material]
      for (const material of materials) resources.add(material)
    }
  })
  for (const resource of resources) resource.dispose()
  renderer.dispose()
  renderer.forceContextLoss()
}
