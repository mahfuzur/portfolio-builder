// Types the grid. A frame is worked out cell by cell and handed to the page as rows of ordinary characters; only
// rows that differ from the last frame are touched. Twelve ticks a second, whole characters, nothing in between.
import { BASE, DIM, YELLOW, puffs, rnd, water } from './scene.js'

export const TICK = 1000 / 12
const OPEN = 9 // ticks a window takes to spread out from the pointer
const SHUT = 7
export const BANNER_TICKS = 24
const KEYS = '/\\~*=+-.:|_#%o<>^'

const SAFE = { '&': '&amp;', '<': '&lt;', '>': '&gt;' }
// Frame lines. Cousine's web files have no box-drawing letters and a borrowed face would not join up,
// so each one is a real character in a cell of fixed size whose stroke the stylesheet draws.
const BOX = { '─': 'h', '│': 'v', '┌': 'tl', '┐': 'tr', '└': 'bl', '┘': 'br' }

// one row of [character, colour, inside a window] as markup, a span for each run of one colour
function rowHtml(row, css) {
  let out = ''
  let run = ''
  let key = ''
  const flush = () => {
    if (run) out += key === '' ? run : `<span class="${key}">${run}</span>`
    run = ''
  }
  for (const [c, k, inside] of row) {
    const box = BOX[c]
    const odd = !box && c > '~'
    let next = inside ? css.win : ''
    if (c !== ' ' && k !== BASE) next += (next && ' ') + css[`k${k}`]
    if (box) next = `${css.win} ${css.box} ${css[box]}`
    else if (odd) next += (next && ' ') + css.odd
    if (next !== key) {
      flush()
      key = next
    }
    run += SAFE[c] || c
    // these stand in a cell of their own; no class is ever called '.', so the next key starts a new run
    if (odd || box) {
      flush()
      key = '.'
    }
  }
  flush()
  return out
}

// smoke thins out before it reaches the words in the sky
const smokeOf = ({ scene, text }, step) => (scene.smoke ? puffs(scene.smoke, step).filter(([, y]) => y > text.end) : [])

// the picture without banner or motion, for the page as it is built
export function still(st, css) {
  const { scene } = st
  const { w, h } = scene
  const rows = []
  const smoke = new Map(smokeOf(st, 2).map(([x, y, c]) => [y * w + x, c]))
  for (let y = 0; y < h; y++) {
    const row = []
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (scene.wet[i]) row.push(water(x, y, 0, scene.seed))
      else if (smoke.has(i) && scene.feat[i] < 0) row.push([smoke.get(i), DIM])
      else row.push([scene.ch[i], scene.col[i]])
    }
    rows.push(rowHtml(row, css) || ' ')
  }
  return rows.join('\n')
}

export class Typist {
  constructor(pre, st, css, { idle, reduced, typed = 0 }) {
    this.pre = pre
    this.css = css
    this.idle = idle && !reduced
    this.reduced = reduced
    this.n = 0 // ticks since the start
    this.typed = reduced ? BANNER_TICKS : typed
    this.patches = []
    this.hot = new Set()
    this.read = new Set()
    this.timer = 0
    this.seen = true
    this.setStage(st)
  }

  setStage(st) {
    this.st = st
    this.patches = []
    this.pre.textContent = ''
    this.rows = Array.from({ length: st.scene.h }, () => {
      const d = document.createElement('div')
      this.pre.appendChild(d)
      return d
    })
    this.last = new Array(st.scene.h).fill(null)
    this.draw()
    this.wake()
  }

  /* ---- time ---- */

  get busy() {
    return this.typed < BANNER_TICKS || this.patches.some((p) => p.t !== p.goal)
  }
  wake() {
    if (this.timer || !this.seen || !(this.busy || this.idle)) return
    this.timer = window.setInterval(() => this.tick(), TICK)
  }
  sleep() {
    window.clearInterval(this.timer)
    this.timer = 0
  }
  setSeen(seen) {
    this.seen = seen
    if (seen) this.wake()
    else this.sleep()
  }
  setIdle(idle) {
    this.idle = idle && !this.reduced
    this.wake()
  }
  tick() {
    const was = this.busy
    this.n++
    if (this.typed < BANNER_TICKS) this.typed++
    for (const p of this.patches) {
      if (p.t < p.goal) p.t++
      else if (p.t > p.goal) p.t--
      if (p.t === p.goal && !p.told) {
        p.told = true
        p.done?.()
      }
    }
    this.patches = this.patches.filter((p) => !(p.goal === 0 && p.t === 0))
    // at rest the picture changes every fourth tick only
    if (was || this.n % 4 === 0) this.draw()
    if (!this.busy && !this.idle) this.sleep()
  }

  /* ---- windows ---- */

  // `cells` holds what each cell of the window will say; `from` is where the pointer is
  open(rect, cells, from, done) {
    const n = rect.w * rect.h
    const rank = Array.from({ length: n }, (_, i) => {
      const x = rect.x + (i % rect.w)
      const y = rect.y + Math.floor(i / rect.w)
      return [Math.hypot(x - from.x, (y - from.y) * 2) + rnd(x, y, 7) * 5, i]
    }).sort((a, b) => a[0] - b[0])
    const at = new Uint8Array(n)
    rank.forEach(([, i], k) => (at[i] = 1 + Math.floor((k / n) * OPEN)))
    const patch = { rect, cells, at, t: this.reduced ? OPEN : 0, goal: OPEN, done, told: false }
    this.patches.push(patch)
    if (this.reduced) {
      patch.told = true
      done?.()
    }
    this.draw()
    this.wake()
    return patch
  }
  shut(patch, cells) {
    if (!patch || !this.patches.includes(patch)) return
    if (cells) patch.cells = cells
    patch.done = null
    patch.told = true
    patch.goal = 0
    patch.t = Math.min(patch.t, SHUT)
    // the last cells typed are the first to go; fewer ticks on the way back
    if (patch.at.shrunk !== true) {
      for (let i = 0; i < patch.at.length; i++) patch.at[i] = Math.max(1, Math.ceil((patch.at[i] / OPEN) * SHUT))
      patch.at.shrunk = true
    }
    if (this.reduced) this.patches = this.patches.filter((p) => p !== patch)
    this.draw()
    this.wake()
  }

  setHot(ids) {
    this.hot = new Set(ids)
    this.draw()
  }
  setRead(ids) {
    this.read = new Set(ids)
    this.draw()
  }

  /* ---- a frame ---- */

  draw() {
    const { scene, banner } = this.st
    const { w, h } = scene
    const step = Math.floor(this.n / 4)
    const over = new Map()
    for (const [x, y, c] of smokeOf(this.st, this.idle ? Math.floor(step / 2) : 2)) over.set(y * w + x, [c, DIM])
    // the name is typed a few columns at a time
    const cut = this.typed >= BANNER_TICKS ? Infinity : Math.ceil((banner.w * this.typed) / BANNER_TICKS)
    const nameRow = (y) => banner.rows[y - banner.y]

    for (let y = 0; y < h; y++) {
      const row = new Array(w)
      const name = nameRow(y)
      for (let x = 0; x < w; x++) {
        const i = y * w + x
        const f = scene.feat[i]
        let c
        if (scene.wet[i]) c = water(x, y, this.idle ? step : 0, scene.seed)
        else if (f < 0 && over.has(i)) c = over.get(i)
        else {
          c = [scene.ch[i], scene.col[i]]
          if (i === scene.star && this.idle && Math.floor(step / 3) % 2) c = ['+', BASE]
          if (f >= 0 && this.hot.has(f)) c = [c[0], YELLOW]
          else if (f >= 0 && this.read.has(f)) c = [c[0], YELLOW]
        }
        if (name) {
          const k = x - banner.x
          const letter = name[k]
          if (letter && letter !== ' ' && k < cut) c = [letter, k >= cut - 2 ? YELLOW : BASE]
        }
        row[x] = c
      }
      for (const p of this.patches) {
        const r = p.rect
        if (y < r.y || y >= r.y + r.h) continue
        for (let x = r.x; x < r.x + r.w; x++) {
          const i = (y - r.y) * r.w + x - r.x
          if (p.at[i] > p.t) continue
          // the edge of the retyping: a key that is about to be typed over
          if (p.at[i] === p.t && p.t !== p.goal) row[x] = [KEYS[Math.floor(rnd(x, y, this.n) * KEYS.length)], YELLOW, false]
          else row[x] = p.cells[i]
        }
      }
      const html = rowHtml(row, this.css) || ' '
      if (html !== this.last[y]) {
        this.rows[y].innerHTML = html
        this.last[y] = html
      }
    }
  }

  stop() {
    this.sleep()
    this.patches = []
    this.pre.textContent = ''
  }
}
