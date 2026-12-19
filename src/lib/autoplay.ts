import { useEffect, useState } from 'react'

// Moves i from its value up to last on its own (first move after firstMs, then one per stepMs) until the reader
// presses any key or pointer. Reduced motion: never starts, the first frame stays as the still frame.
// Returns replay (start again from the value the caller resets to), or null under reduced motion.
export function useAutoplay(i: number, setI: (i: number) => void, last: number, firstMs: number, stepMs: number) {
  const [still] = useState(() => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const [auto, setAuto] = useState(!still)
  useEffect(() => {
    if (!auto || i >= last) return
    const stop = () => setAuto(false)
    const id = setTimeout(() => setI(i + 1), i === 0 ? firstMs : stepMs)
    window.addEventListener('pointerdown', stop)
    window.addEventListener('keydown', stop)
    return () => {
      clearTimeout(id)
      window.removeEventListener('pointerdown', stop)
      window.removeEventListener('keydown', stop)
    }
  }, [auto, i, last, firstMs, stepMs, setI])
  return still ? null : () => setAuto(true)
}
