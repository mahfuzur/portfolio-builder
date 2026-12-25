// One clock for every stem on the page. It turns only while something is still growing, and it carries the furthest
// point the visitor has scrolled to: what has grown stays grown.
import { useEffect, useMemo } from 'react'

export const clamp = (n) => Math.max(0, Math.min(1, n))

export function useGrowth(still) {
  const engine = useMemo(() => {
    const parts = new Set()
    let frame = 0
    let last = 0
    let start = 0
    let far = 0
    const turn = (now) => {
      if (!start) start = now
      const dt = Math.min(0.05, (now - (last || now)) / 1000)
      last = now
      const vh = window.innerHeight
      const max = document.documentElement.scrollHeight - vh
      far = Math.max(far, window.scrollY)
      // the first screen has nothing above it to scroll through, so growth there starts ahead and is caught up with
      const eye = far + 0.6 * vh * Math.max(0, 1 - far / (1.2 * vh))
      const at = { eye, far: Math.min(far, Math.max(0, max)), here: window.scrollY, max, vh, dt, since: (now - start) / 1000, still }
      let busy = false
      parts.forEach((fn) => {
        busy = fn(at) || busy
      })
      frame = busy ? requestAnimationFrame(turn) : 0
      if (!busy) last = 0
    }
    const kick = () => {
      if (!frame) frame = requestAnimationFrame(turn)
    }
    return {
      kick,
      add(fn) {
        parts.add(fn)
        kick()
        return () => parts.delete(fn)
      },
      stop() {
        cancelAnimationFrame(frame)
        frame = 0
      },
    }
  }, [still])

  useEffect(() => {
    window.addEventListener('scroll', engine.kick, { passive: true })
    window.addEventListener('resize', engine.kick)
    engine.kick()
    return () => {
      window.removeEventListener('scroll', engine.kick)
      window.removeEventListener('resize', engine.kick)
      engine.stop()
    }
  }, [engine])
  return engine
}

// How far something rooted at `root` (a place on the page) has grown. It starts just under the lower edge of the
// window and is done when its root is at `done` of the window's height. At the end of the page all of it is done.
export function reach({ eye, max, vh }, root, done = 0.8) {
  const to = Math.min(root - done * vh, max - 4)
  const from = Math.min(root - 1.2 * vh, to - 0.22 * vh)
  return clamp((eye - from) / (to - from))
}
