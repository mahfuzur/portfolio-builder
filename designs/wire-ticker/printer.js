// The machine. All copy is already on the page; this only covers it and uncovers it again,
// one letter's width at a time. No letter is wrapped, moved or removed.
//
// The latest dispatch ([data-latest]) is printed in full and the paper below it steps down a line
// at a time. Every other slug ([data-slug]) that starts below the window is printed when it is reached.

const RETURN = 250 // the head's pause at a line end
const IDLE = 1900 // two blinks of the lamp and a second of nothing
const OUT = 40 // room round the copy that is never cut off

// The lines of an element as they were wrapped, each with its runs of text in printing order.
function linesOf(el) {
  const box = el.getBoundingClientRect()
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  const lines = []
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const length = [...node.data.trim()].length
    if (!length) continue
    range.selectNodeContents(node)
    const rects = [...range.getClientRects()].filter((r) => r.width > 0.5)
    const cell = rects.reduce((n, r) => n + r.width, 0) / length
    const quick = Boolean(node.parentElement.closest('[data-quick]'))
    const rtl = getComputedStyle(node.parentElement).direction === 'rtl'
    for (const r of rects) {
      const mid = (r.top + r.bottom) / 2 - box.top
      let line = lines.find((l) => mid > l.top && mid < l.bottom)
      if (!line) lines.push((line = { top: r.top - box.top, bottom: r.bottom - box.top, rtl, runs: [] }))
      line.top = Math.min(line.top, r.top - box.top)
      line.bottom = Math.max(line.bottom, r.bottom - box.top)
      line.runs.push({ from: r.left - box.left, to: r.right - box.left, cell: Math.max(3, cell), quick })
    }
  }
  lines.sort((a, b) => a.top - b.top)
  lines.forEach((l, i) => {
    l.runs.sort((a, b) => (l.rtl ? b.to - a.to : a.from - b.from))
    l.y0 = i ? lines[i - 1].y1 : -OUT
    l.y1 = i < lines.length - 1 ? (l.bottom + lines[i + 1].top) / 2 : box.height
  })
  return { lines, width: box.width, height: box.height }
}

// When each run starts, in milliseconds.
function schedule(lines, beat) {
  let t = 0
  for (const l of lines) {
    l.start = t
    for (const r of l.runs) {
      r.start = t
      r.steps = Math.max(1, Math.round((r.to - r.from) / r.cell))
      r.beat = r.quick ? beat / 6 : beat
      t += r.steps * r.beat
    }
    l.end = t
    t += RETURN
  }
  return t
}

// Where the head stands at a moment: the line, and how far along it.
function headAt(lines, t) {
  let i = lines.findIndex((l) => t < l.end + RETURN)
  if (i < 0) i = lines.length - 1
  const l = lines[i]
  let x = l.rtl ? l.runs[0].to : l.runs[0].from
  for (const r of l.runs) {
    if (t < r.start) break
    const n = Math.min(r.steps, Math.floor((t - r.start) / r.beat) + 1)
    const part = ((r.to - r.from) * n) / r.steps
    x = l.rtl ? r.to - part : r.from + part
  }
  return { i, l, x }
}

function cover(el, job, { l, x }) {
  const [near, far] = l.rtl ? [job.width + OUT, -OUT] : [-OUT, job.width + OUT]
  const p = (a, b) => `${a.toFixed(1)}px ${b.toFixed(1)}px`
  el.style.clipPath = `polygon(${p(near, -OUT)}, ${p(far, -OUT)}, ${p(far, l.y0)}, ${p(x, l.y0)}, ${p(x, l.y1)}, ${p(near, l.y1)})`
}

export function startPrinter(root, { pace, onState }) {
  const quiet = window.matchMedia('(prefers-reduced-motion: reduce)')
  const latest = root.querySelector('[data-latest]')
  const carriage = root.querySelector('[data-carriage]')
  const beat = 1000 / pace
  const jobs = new Map() // element -> what is being printed there
  const waiting = new Set() // slugs not reached yet
  let held = false
  let seen = true // the latest dispatch is in the window
  let frame = 0
  let last = 0
  let gone = false
  let begun = false
  const timers = []

  root.setAttribute('data-live', '')
  const uncover = (el) => {
    jobs.delete(el)
    waiting.delete(el)
    el.style.clipPath = ''
    if (el !== latest) return
    el.style.height = ''
    el.removeAttribute('data-printing')
    carriage?.removeAttribute('data-on')
    onState('clear')
  }
  const printAll = () => {
    timers.forEach(clearTimeout)
    begun = true
    if (latest) uncover(latest)
    for (const el of [...jobs.keys(), ...waiting]) uncover(el)
  }
  const api = {
    hold(on) {
      held = on
      if (on) for (const el of [...jobs.keys()]) if (el !== latest) uncover(el)
      wake()
    },
    // prints the rest of the latest dispatch at once
    finish() {
      if (latest?.hasAttribute('data-printing')) {
        timers.forEach(clearTimeout)
        begun = true
        uncover(latest)
      }
    },
    stop() {
      gone = true
      cancelAnimationFrame(frame)
      printAll()
      slugs.disconnect()
      window.removeEventListener('resize', onResize)
      window.removeEventListener('beforeprint', printAll)
      root.removeEventListener('focusin', onFocus)
      quiet.removeEventListener('change', onQuiet)
      root.removeAttribute('data-live')
    },
  }

  function add(el) {
    const job = linesOf(el)
    if (!job.lines.length) return uncover(el)
    job.total = schedule(job.lines, beat)
    job.clock = 0
    job.line = -1
    jobs.set(el, job)
    draw(el, job)
    wake()
  }

  function draw(el, job) {
    const at = headAt(job.lines, job.clock)
    cover(el, job, at)
    if (el !== latest) return
    if (at.i !== job.line) {
      job.line = at.i
      el.style.height = `${at.l.y1.toFixed(1)}px` // the paper steps down one line
    }
    if (carriage) carriage.style.transform = `translate(${at.x.toFixed(1)}px, ${at.l.bottom.toFixed(1)}px)`
  }

  function wake() {
    cancelAnimationFrame(frame)
    last = 0
    if (jobs.size && !held && !gone) frame = requestAnimationFrame(tick)
  }
  function tick(time) {
    const dt = last ? Math.min(80, time - last) : 0
    last = time
    let busy = false
    for (const [el, job] of jobs) {
      if (el === latest && !seen) continue // the paper must not move under someone reading further down
      busy = true
      job.clock += dt
      if (job.clock >= job.total) uncover(el)
      else draw(el, job)
    }
    if (busy) frame = requestAnimationFrame(tick)
  }

  const slugs = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.target === latest) {
          seen = e.isIntersecting
          if (seen) wake()
        } else if (e.isIntersecting && waiting.has(e.target)) {
          waiting.delete(e.target)
          slugs.unobserve(e.target)
          if (held) uncover(e.target)
          else add(e.target)
        }
      }
    },
    { rootMargin: '0px 0px -6% 0px' }
  )

  // anything reached by keyboard is shown at once
  const onFocus = (e) => {
    const slug = e.target.closest?.('[data-slug]')
    if (slug) uncover(slug)
    if (latest?.contains(e.target)) api.finish()
  }
  let width = window.innerWidth
  const onResize = () => {
    if (window.innerWidth === width) return
    width = window.innerWidth
    for (const el of [...jobs.keys()]) uncover(el)
    if (!begun) return
    api.finish()
  }
  const onQuiet = () => quiet.matches && printAll()

  window.addEventListener('resize', onResize)
  window.addEventListener('beforeprint', printAll)
  root.addEventListener('focusin', onFocus)
  quiet.addEventListener('change', onQuiet)

  if (quiet.matches) {
    printAll()
    return api
  }

  // Someone who comes back halfway down the roll finds it printed.
  const deep = latest && latest.getBoundingClientRect().bottom < 0
  if (latest && !deep) {
    latest.setAttribute('data-printing', '')
    latest.style.height = '1lh'
    latest.style.clipPath = 'inset(0 0 100% 0)'
    onState('ready')
    const begin = () => {
      if (begun || gone) return
      begun = true
      latest.style.height = ''
      add(latest)
      slugs.observe(latest)
      if (carriage) carriage.setAttribute('data-on', '')
      onState('receiving')
    }
    // lines are found by measuring, so wait for the typeface, but not for ever
    timers.push(setTimeout(begin, IDLE + 2500))
    document.fonts.ready.then(() => !gone && timers.push(setTimeout(begin, IDLE)))
  } else onState('clear')

  const fold = window.innerHeight
  for (const el of root.querySelectorAll('[data-slug]')) {
    if (el.getBoundingClientRect().top < fold || latest?.contains(el)) continue
    el.style.clipPath = 'inset(0 0 100% 0)'
    waiting.add(el)
    slugs.observe(el)
  }
  return api
}
