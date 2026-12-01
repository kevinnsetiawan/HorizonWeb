import { useEffect, useRef } from 'react'
import { drawSpecimen, type Specimen } from './specimens'

interface Props {
  kind: Specimen
  interactive?: boolean
  rotating?: boolean
  label?: string
}

export function HeroScene3D({
  kind,
  interactive = false,
  rotating = false,
  label,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const rotation = useRef({ yaw: 0, pitch: 0, zoom: 1 })
  const draw = useRef<() => void>(() => {})
  const drag = useRef<{ x: number; y: number; id: number } | null>(null)

  useEffect(() => {
    rotation.current = {
      yaw: kind === 'knot' ? -0.33 : -0.57,
      pitch: kind === 'knot' ? 0.18 : 0.48,
      zoom: 1,
    }
  }, [kind])

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || typeof ResizeObserver === 'undefined') return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let width = 0,
      height = 0,
      frame = 0,
      previous = 0,
      visible = true
    const paint = () => {
      if (width && height) {
        const { yaw, pitch, zoom } = rotation.current
        drawSpecimen(ctx, kind, width, height, yaw, pitch, zoom)
      }
    }
    draw.current = paint
    const tick = (time: number) => {
      if (time - previous >= 48) {
        if (!drag.current)
          rotation.current.yaw += Math.min(time - previous, 80) * 0.000075
        previous = time
        paint()
      }
      frame = requestAnimationFrame(tick)
    }
    const sync = () => {
      cancelAnimationFrame(frame)
      if (rotating && visible && !document.hidden) {
        previous = performance.now()
        frame = requestAnimationFrame(tick)
      }
    }
    const resize = new ResizeObserver(() => {
      width = canvas.clientWidth
      height = canvas.clientHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 1.6)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      paint()
    })
    resize.observe(canvas)
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    observer.observe(canvas)
    document.addEventListener('visibilitychange', sync)
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
      draw.current = () => {}
    }
  }, [kind, rotating])

  return (
    <canvas
      ref={ref}
      className={
        interactive ? 'specimen-canvas interactive' : 'specimen-canvas'
      }
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      tabIndex={interactive ? 0 : undefined}
      onPointerDown={
        interactive
          ? (e) => {
              if (!e.isPrimary || e.button !== 0) return
              e.currentTarget.setPointerCapture(e.pointerId)
              drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
            }
          : undefined
      }
      onPointerMove={
        interactive
          ? (e) => {
              const p = drag.current
              if (!p || p.id !== e.pointerId) return
              rotation.current.yaw += (e.clientX - p.x) * 0.014
              rotation.current.pitch += (e.clientY - p.y) * 0.012
              drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
              draw.current()
            }
          : undefined
      }
      onLostPointerCapture={() => {
        drag.current = null
      }}
      onKeyDown={
        interactive
          ? (e) => {
              const r = rotation.current
              switch (e.key) {
                case 'ArrowLeft':
                  r.yaw -= 0.15
                  break
                case 'ArrowRight':
                  r.yaw += 0.15
                  break
                case 'ArrowUp':
                  r.pitch -= 0.15
                  break
                case 'ArrowDown':
                  r.pitch += 0.15
                  break
                case '+':
                case '=':
                  r.zoom = Math.min(1.3, r.zoom + 0.1)
                  break
                case '-':
                  r.zoom = Math.max(0.65, r.zoom - 0.1)
                  break
                default:
                  return
              }
              e.preventDefault()
              draw.current()
            }
          : undefined
      }
    />
  )
}
