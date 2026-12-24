// The typist. The whole text is already on the page; this hides an entry's letters
// and strikes them one by one when the entry comes into view.
import { random } from './glyphs'

const LINE = 0.72 // an entry starts once its top is this far up the window
const LONG = 15 // with more entries than this, only the first few are typed
const FEW = 3

export function hireTypist(root, { pace, mode, entries }) {
  const quiet = window.matchMedia('(prefers-reduced-motion: reduce)')
  const guide = root.querySelector('[data-guide]')
  const blocks = [...root.querySelectorAll('[data-block]')]
  const limit = mode === 'first' ? 1 : entries > LONG ? FEW : Infinity
  const beat = 1000 / pace
  let waiting = []
  let now = null // the entry being typed
  let typed = 0
  let hurried = 0
  let frame = 0
  let next = 0
  let gone = false
  let aim = null // the entry a link in the list of dates points to
  let jumped = -1

  const ready = () => root.setAttribute('data-ready', '')
  if (quiet.matches || mode === 'off') {
    ready()
    return () => root.removeAttribute('data-ready')
  }

  const release = (b) => b.removeAttribute('data-armed')
  const releaseAll = () => {
    waiting.forEach(release)
    waiting = []
  }

  // The order and the moment of every key in an entry.
  function plan(block) {
    const rand = random(block.id.length * 7919 + blocks.indexOf(block))
    const all = [...block.querySelectorAll('[data-k]')]
    const at = root.getBoundingClientRect()
    const spots = all.map((el) => {
      const r = el.getBoundingClientRect()
      return [r.left - at.left, r.bottom - at.top, r.width]
    })
    const text = all.map((el) => el.textContent)
    const spaced = all.map((el, i) => el.previousSibling?.nodeType === 3 || text[i - 1] === ' ')

    // the opening sentence waits before its last word
    let hold = -1
    if (block.id === 'about') {
      let end = 0
      while (text[end] === '.') end++
      while (end < all.length && !(all[end].dataset.o !== 'x' && /[.!?]/.test(text[end]) && (end === all.length - 1 || spaced[end + 1] || all[end].parentNode !== all[end + 1].parentNode))) end++
      hold = Math.min(end, all.length - 1)
      while (hold > 0 && !spaced[hold]) hold--
    }

    const keys = []
    let t = 0
    let group = []
    const strikeOver = () => {
      if (!group.length) return
      const x = all[group[0]].dataset.o === 'x'
      t += x ? 620 : 120 // a rejected phrase gets a second look first
      for (const i of group) {
        keys.push({ t, i, over: true })
        t += (x ? beat * 0.6 : beat * 0.4) * (0.8 + rand() * 0.4)
      }
      t += x ? 380 : 60
      group = []
    }
    for (let i = 0; i < all.length; i++) {
      const g = all[i].closest('[data-g]')
      if (group.length && g !== all[group[0]].closest('[data-g]')) strikeOver()
      if (i) {
        const before = text[i - 1]
        if (Math.abs(spots[i][1] - spots[i - 1][1]) > 6) t += 240 // the carriage goes back
        else if (spaced[i]) t += beat * 0.9
        if (/[.!?]/.test(before) && spaced[i]) t += 260
        else if (/[,;:]/.test(before)) t += 120
        if (i === hold) t += 820
      }
      keys.push({ t, i })
      const repeat = /^[-*]$/.test(text[i]) && text[i] === text[i - 1]
      t += (repeat ? beat * 0.45 : beat) * (0.72 + rand() * 0.56) * Math.max(1, Math.min(6, [...text[i]].length))
      if (g) group.push(i)
    }
    strikeOver()
    return { all, spots, keys }
  }

  function start(block) {
    waiting = waiting.filter((b) => b !== block)
    if (typed >= limit) return release(block)
    typed++
    now = { block, ...plan(block), k: 0, clock: 0, last: 0, paused: false }
    root.setAttribute('data-striking', '')
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(tick)
  }

  function finish() {
    if (!now) return
    release(now.block)
    now = null
    cancelAnimationFrame(frame)
    root.removeAttribute('data-striking')
    root.removeAttribute('data-hint')
    if (typed >= limit) return releaseAll()
    // a reader who stays put sees the next entry begin
    clearTimeout(next)
    next = setTimeout(() => {
      const b = waiting[0]
      if (!now && b && b.getBoundingClientRect().top < window.innerHeight - 60) start(b)
    }, 450)
  }

  function tick(time) {
    if (!now) return
    const dt = now.last ? Math.min(100, time - now.last) : 0
    now.last = time
    if (!now.paused) {
      now.clock += dt
      let key
      while (now.k < now.keys.length && now.keys[now.k].t <= now.clock) {
        key = now.keys[now.k++]
        now.all[key.i].setAttribute(key.over ? 'data-x' : 'data-t', '')
      }
      if (key) {
        const [x, y, w] = now.spots[key.i]
        guide.style.transform = `translate(${(x + w / 2).toFixed(1)}px, ${y.toFixed(1)}px)`
      }
      if (now.clock > 2200 && hurried < 2) root.setAttribute('data-hint', '')
      if (now.k >= now.keys.length) return finish()
    }
    frame = requestAnimationFrame(tick)
  }

  // Looks at where the reader is. What they have passed is finished; the entry they have reached is typed.
  function look(first) {
    if (gone) return
    const vh = window.innerHeight
    const end = window.scrollY + vh >= document.documentElement.scrollHeight - 4
    const line = end ? vh : vh * LINE
    if (now) {
      const r = now.block.getBoundingClientRect()
      if (r.bottom < 0) finish()
      else now.paused = r.top > vh
    }
    // after a jump the reader is at one entry, though the next ones may be in view as well
    if (jumped >= 0 && Math.abs(window.scrollY - jumped) < 60) return
    jumped = -1
    let reached = waiting.filter((b) => b.getBoundingClientRect().top < line)
    if (aim) {
      if (reached.includes(aim)) reached = reached.slice(0, reached.indexOf(aim) + 1)
      aim = null
      jumped = window.scrollY
    }
    if (!reached.length) return
    if (first && window.scrollY < 10) return start(reached[0])
    const target = reached.pop()
    reached.forEach(release)
    waiting = waiting.filter((b) => !reached.includes(b))
    if (now) finish()
    clearTimeout(next)
    if (typed >= limit) return releaseAll()
    if (target.getBoundingClientRect().bottom < 0) {
      release(target)
      waiting = waiting.filter((b) => b !== target)
    } else start(target)
  }

  let queued = 0
  const onScroll = () => {
    if (queued) return
    queued = requestAnimationFrame(() => {
      queued = 0
      look()
    })
  }
  const hurry = () => {
    if (!now) return
    hurried++
    finish()
  }
  const onClick = (e) => {
    hurry()
    const to = e.target.closest?.('a[href^="#"]')?.getAttribute('href').slice(1)
    aim = waiting.find((b) => b.id === to) || null
    if (aim) jumped = -1
  }
  const onKey = (e) => {
    if (!['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) hurry()
  }
  const onFocus = (e) => {
    const b = e.target.closest?.('[data-armed]')
    if (!b) return
    if (now?.block === b) return finish()
    release(b)
    waiting = waiting.filter((x) => x !== b)
  }
  let width = window.innerWidth
  const onResize = () => {
    if (window.innerWidth !== width) {
      width = window.innerWidth
      finish()
    }
    onScroll()
  }
  const stop = () => {
    releaseAll()
    finish()
  }

  waiting = [...blocks]
  waiting.forEach((b) => b.setAttribute('data-armed', ''))
  ready()
  // keys are placed by measuring, so wait for the typeface, but not for long
  const opening = setTimeout(begin, 1500)
  let begun = false
  function begin() {
    if (begun || gone) return
    begun = true
    clearTimeout(opening)
    look(true)
    window.addEventListener('scroll', onScroll, { passive: true })
  }
  document.fonts?.ready.then(() => setTimeout(begin, 350))
  window.addEventListener('resize', onResize)
  window.addEventListener('keydown', onKey)
  window.addEventListener('beforeprint', stop)
  root.addEventListener('click', onClick)
  root.addEventListener('focusin', onFocus)
  quiet.addEventListener('change', stop)

  return () => {
    gone = true
    clearTimeout(opening)
    clearTimeout(next)
    cancelAnimationFrame(frame)
    cancelAnimationFrame(queued)
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('resize', onResize)
    window.removeEventListener('keydown', onKey)
    window.removeEventListener('beforeprint', stop)
    root.removeEventListener('click', onClick)
    root.removeEventListener('focusin', onFocus)
    quiet.removeEventListener('change', stop)
    blocks.forEach((b) => {
      release(b)
      b.querySelectorAll('[data-t],[data-x]').forEach((el) => {
        el.removeAttribute('data-t')
        el.removeAttribute('data-x')
      })
    })
    for (const a of ['data-ready', 'data-striking', 'data-hint']) root.removeAttribute(a)
  }
}
