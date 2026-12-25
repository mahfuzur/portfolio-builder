// Scrolling as winding. The page is taller than the screen by one stretch for every turn; this reads how far it has
// been wound, calls `draw` with that, and lets the click spring take it to the nearest notch when the hand stops.
const REST = 170 // ms of stillness before the spring takes over
const TURN = 430 // ms the movement takes for one whole turn when it is sent somewhere

export function wind(track, count, { draw, onStop, scroller }) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  let stretch = 1
  let top = 0
  let frame = 0
  let run = 0 // the frame of a turn being made
  let goal = null
  let resting = 0
  let held = false
  let stop = 0

  const measure = () => {
    const stage = track.firstElementChild
    top = Math.round(track.getBoundingClientRect().top + window.scrollY)
    stretch = Math.max(1, (track.offsetHeight - stage.offsetHeight) / Math.max(1, count - 1))
  }
  const wound = () => (count < 2 ? 0 : Math.min(count - 1, Math.max(0, (window.scrollY - top) / stretch)))
  const show = () => {
    frame = 0
    const v = wound()
    const near = Math.round(v)
    if (near !== stop) onStop((stop = near))
    draw(still.matches ? near : Math.abs(v - near) < 0.004 ? near : v)
  }
  const jump = (y) => window.scrollTo({ top: y, behavior: 'instant' })
  const halt = () => {
    cancelAnimationFrame(run)
    clearTimeout(resting)
    run = 0
    goal = null
  }
  // goes there at one steady speed and stops dead; a spring return gathers speed instead
  const go = (i, spring = false) => {
    halt()
    const to = top + Math.min(count - 1, Math.max(0, i)) * stretch
    const from = window.scrollY
    if (Math.abs(to - from) < 1) return
    if (still.matches) return jump(to)
    const time = spring ? 90 + (330 * Math.abs(to - from)) / stretch : Math.min(1300, Math.max(TURN, (TURN * Math.abs(to - from)) / stretch))
    let begun = 0
    goal = i
    const step = (now) => {
      begun ||= now
      const t = Math.min(1, (now - begun) / time)
      jump(from + (to - from) * (spring ? t ** 1.7 : t))
      if (t < 1) run = requestAnimationFrame(step)
      else halt()
    }
    run = requestAnimationFrame(step)
  }
  const settle = () => {
    if (held || run || still.matches || count < 2) return
    const v = wound()
    const near = Math.round(v)
    // past the ends of the track the page is left alone
    if (window.scrollY < top || window.scrollY > top + (count - 1) * stretch + 1) return
    if (Math.abs(v - near) * stretch >= 1) go(near, true)
  }
  const later = () => {
    clearTimeout(resting)
    if (!run) resting = setTimeout(settle, REST)
  }
  const onScroll = () => {
    frame ||= requestAnimationFrame(show)
    later()
  }
  const onHand = () => {
    if (run) halt()
  }
  const onHold = () => {
    held = true
    onHand()
  }
  const onLet = (e) => {
    held = e.touches.length > 0
    later()
  }

  // One press of a key is one turn. A card with more to read is read to its end first.
  const onKey = (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !e.target.matches) return
    if (e.key === ' ' && e.target.closest('button, a')) return
    const at = goal ?? stop
    if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault()
      return go(e.key === 'Home' ? 0 : count - 1)
    }
    const page = e.key === 'PageDown' || e.key === 'PageUp' || e.key === ' '
    const way = e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey) ? 1 : e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === ' ' ? -1 : 0
    if (!way) return
    const card = scroller(stop)
    const room = card && goal === null ? (way > 0 ? card.scrollHeight - card.clientHeight - card.scrollTop : card.scrollTop) : 0
    if (room > 2) {
      e.preventDefault()
      card.scrollBy({ top: way * (page ? card.clientHeight * 0.85 : 80), behavior: 'instant' })
    } else if (at + way >= 0 && at + way < count) {
      e.preventDefault()
      go(at + way)
    }
  }
  const onResize = () => {
    const was = stretch
    const v = stop
    const inside = window.scrollY >= top
    measure()
    if (inside && Math.abs(was - stretch) > 1 && was > 1) jump(top + v * stretch)
    frame ||= requestAnimationFrame(show)
  }

  measure()
  show()
  const quiet = { passive: true }
  window.addEventListener('scroll', onScroll, quiet)
  window.addEventListener('wheel', onHand, quiet)
  window.addEventListener('touchstart', onHold, quiet)
  window.addEventListener('touchend', onLet, quiet)
  window.addEventListener('touchcancel', onLet, quiet)
  window.addEventListener('keydown', onKey)
  window.addEventListener('resize', onResize)
  still.addEventListener('change', show)
  later()
  return {
    go,
    redraw: () => (frame ||= requestAnimationFrame(show)),
    end() {
      halt()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('wheel', onHand)
      window.removeEventListener('touchstart', onHold)
      window.removeEventListener('touchend', onLet)
      window.removeEventListener('touchcancel', onLet)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
      still.removeEventListener('change', show)
    },
  }
}
