// The waterline: a moving surface, and the name that sits in it.
// The name is there twice. One copy is cut off below the water, the other above it and bent by it.

const GAP = 14 // pixels between two points of the line
const MIDDLE = 30 // where the calm line runs in the wave drawings

// small letters get small waves, or the line would strike them through
const height = (x, t, k) => k * (4.2 * Math.sin(x * 0.0105 + t * 0.9) + 2.4 * Math.sin(x * 0.026 - t * 1.25) + 1.1 * Math.sin(x * 0.061 + t * 1.9))

export function float(root) {
  const name = root.querySelector('[data-afloat]')
  const waves = root.querySelector('[data-waves]')
  const [back, film] = [waves.firstElementChild, root.querySelector('[data-film]').firstElementChild]
  const bend = root.querySelector('[data-bend]')
  const [dry, wet] = name.children
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
  let box = null
  let frame = 0
  let last = 0
  let seen = true

  const measure = () => {
    const w = waves.getBoundingClientRect()
    const n = name.getBoundingClientRect()
    box = { w: w.width, left: n.left - w.left, line: w.top + MIDDLE - n.top, nw: n.width, nh: n.height, k: Math.min(1, parseFloat(getComputedStyle(name).fontSize) / 130) }
    film.style.strokeWidth = Math.max(1.25, 2.5 * box.k)
    bend.nextElementSibling.setAttribute('scale', (22 * box.k).toFixed(1))
  }

  const draw = (t) => {
    const { w, left, line, nw, nh, k } = box
    let d = ''
    for (let x = 0; x <= w + GAP; x += GAP) d += `${x ? 'L' : 'M'}${x} ${(MIDDLE + height(x, t, k)).toFixed(1)}`
    film.setAttribute('d', d)
    back.setAttribute('d', `${d}V80H0Z`)
    // the same line again, seen from the name
    const cut = []
    const from = -40
    for (let x = from; x <= nw + 40 + GAP; x += GAP) cut.push(`${x}px ${(line + height(x + left, t, k)).toFixed(1)}px`)
    const end = nw + 40 + GAP
    dry.style.clipPath = `polygon(${cut.join(',')},${end}px -40px,${from}px -40px)`
    wet.style.clipPath = `polygon(${cut.join(',')},${end}px ${nh + 60}px,${from}px ${nh + 60}px)`
    bend.setAttribute('baseFrequency', `0.006 ${(0.045 + 0.007 * Math.sin(t * 0.7)).toFixed(4)}`)
  }

  const tick = (now) => {
    frame = requestAnimationFrame(tick)
    if (now - last < 32) return
    last = now
    draw(now / 1000)
  }
  const run = () => {
    cancelAnimationFrame(frame)
    frame = 0
    if (!box) return
    if (calm.matches) draw(2)
    else if (seen && !document.hidden) frame = requestAnimationFrame(tick)
  }

  const eye = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting
    run()
  })
  const grown = new ResizeObserver(() => {
    measure()
    draw(calm.matches ? 2 : performance.now() / 1000)
  })
  grown.observe(name)
  grown.observe(waves)
  eye.observe(name)
  calm.addEventListener('change', run)
  document.addEventListener('visibilitychange', run)
  measure()
  run()

  return {
    stop() {
      cancelAnimationFrame(frame)
      eye.disconnect()
      grown.disconnect()
      calm.removeEventListener('change', run)
      document.removeEventListener('visibilitychange', run)
      dry.style.clipPath = ''
      wet.style.clipPath = ''
    },
  }
}
