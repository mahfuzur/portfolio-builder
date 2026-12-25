// The page's sense of time. Nothing here moves anything: it only decides when something may fade in.
// - a verse, with its stroke, once all of it is on the screen
// - the line in an interval, once the visitor has stood still beside it
// It also says which part is being read. Returns a function that stops it all.
export function keepTime(root, { pause, onPart }) {
  const verses = [...root.querySelectorAll('[data-stone] [data-verse]')]
  const lines = [...root.querySelectorAll('[data-line]')]
  const parts = [...root.querySelectorAll('[data-part]')]
  let frame = 0
  let timer = 0

  const settle = () => {
    const high = window.innerHeight
    for (const el of lines) {
      const r = el.getBoundingClientRect()
      if (r.top > high * 0.04 && r.bottom < high * 0.96) el.dataset.on = ''
    }
  }
  const read = () => {
    frame = 0
    const high = window.innerHeight
    for (const el of verses) {
      const stone = el.closest('[data-stone]')
      if ('on' in stone.dataset) continue
      const r = el.getBoundingClientRect()
      const seen = Math.min(r.bottom, high) - Math.max(r.top, 0)
      // whole, or as much of a tall one as a screen can hold, or already half gone by the upper edge
      if (seen >= Math.min(r.height, high * 0.6) - 1 || (r.top < 0 && r.bottom > 0)) stone.dataset.on = ''
    }
    // a line that has left the screen has to be waited for again
    for (const el of lines) {
      if (!('on' in el.dataset)) continue
      const r = el.getBoundingClientRect()
      if (r.bottom < 0 || r.top > high) delete el.dataset.on
    }
    const end = window.scrollY > 0 && window.scrollY + high >= document.documentElement.scrollHeight - 2
    const past = parts.filter((el) => el.getBoundingClientRect().top <= high / 2).length
    onPart(end ? parts.length - 1 : Math.max(0, past - 1))
  }
  const wait = () => {
    clearTimeout(timer)
    timer = setTimeout(settle, pause * 1000)
  }
  const move = () => {
    frame = frame || requestAnimationFrame(read)
    wait()
  }
  const focus = (e) => {
    const stone = e.target.closest('[data-stone]')
    if (stone) stone.dataset.on = ''
  }

  read()
  wait()
  window.addEventListener('scroll', move, { passive: true })
  window.addEventListener('resize', move)
  root.addEventListener('focusin', focus)
  return () => {
    cancelAnimationFrame(frame)
    clearTimeout(timer)
    window.removeEventListener('scroll', move)
    window.removeEventListener('resize', move)
    root.removeEventListener('focusin', focus)
  }
}
