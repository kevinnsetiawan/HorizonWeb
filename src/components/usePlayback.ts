import { useEffect, useState } from 'react'

export function usePlayback(length: number, initialDelay: number) {
  const [position, setPosition] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [delay, setDelay] = useState(initialDelay)
  const last = Math.max(0, length - 1)
  const index = Math.min(position, last)

  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => {
      const next = Math.min(index + 1, last)
      setPosition(next)
      if (next === last) setPlaying(false)
    }, delay)
    return () => window.clearTimeout(timer)
  }, [index, last, playing, delay])

  function seek(value: number) {
    setPlaying(false)
    setPosition(Math.max(0, Math.min(last, value)))
  }

  function toggle() {
    if (index === last) setPosition(0)
    setPlaying(!playing)
  }

  return { index, last, delay, playing, seek, toggle, setDelay }
}
