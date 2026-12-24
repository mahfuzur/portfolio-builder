import { canWrite, textWidth, writeLine, flatten } from './alphabet'
import { chalkLine, COLORS, hash, paintSlate, pattern, resample, rgb, rng } from './chalk'
import { figure } from './figures'
import { along, LIVE } from './live'

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const NARROW = 900 // at this width and below, boards are one column and the career line runs down

// The page is one board. Each section is a sticky panel over the same slate:
//   read (only if taller than the screen) -> lesson (scroll drives the diagram) -> wipe
// and the next section starts, already in place, on the smeared slate the last one left.
// Text stays real in the DOM; the ink you see is drawn on the panel's canvas so that it can
// be written, and erased, for real. If this never runs, the DOM text shows instead.
export class Board {
  constructor(root, { colors, onScene, onErased }) {
    this.root = root
    this.slateColor = colors.slate
    for (const c of Object.keys(COLORS)) COLORS[c] = rgb(colors[c])
    this.onScene = onScene
    this.onErased = onErased
    const $ = (n) => root.querySelector(`[data-el="${n}"]`)
    this.slate = $('slate')
    this.ghost = $('ghost')
    this.dust = $('dust')
    this.hand = $('hand')
    this.felt = $('felt')
    this.tray = $('tray')
    this.rail = $('rail')
    this.crumbs = $('crumbs')
    this.dctx = this.dust.getContext('2d')
    this.scenes = [...root.querySelectorAll('[data-scene]')].map((wrap) => ({
      id: wrap.id,
      wrap,
      panel: wrap.firstElementChild,
      canvas: wrap.querySelector('[data-ink]'),
      ops: [],
      items: null,
    }))
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches
    this.active = -1
    this.tool = null
    this.color = 'white'
    this.motes = []
    this.away = false
    this.dead = false
    this.off = []
    this.tick = this.tick.bind(this)
  }

  on(target, type, fn, opts) {
    target.addEventListener(type, fn, opts)
    this.off.push(() => target.removeEventListener(type, fn, opts))
  }

  async start() {
    // the canvas needs the faces before it draws: ask for the two main ones, then for whatever
    // other script this person's own words turn out to need
    const fams = getComputedStyle(this.root)
    const said = [...new Set(this.root.querySelector('main').textContent)].join('')
    const faces = [fams.getPropertyValue('--hand'), fams.getPropertyValue('--read'), fams.getPropertyValue('--hand-font'), fams.getPropertyValue('--read-font')]
    const slow = new Promise((done) => (this.rt = setTimeout(done, 4000)))
    await Promise.race([Promise.all(faces.map((f) => document.fonts.load(`20px ${f}`, said).catch(() => {}))), slow])
    if (this.dead) return
    this.root.dataset.ready = this.still ? 'still' : 'live'
    this.measure()
    this.on(window, 'scroll', () => this.wake(), { passive: true })
    this.on(window, 'resize', () => {
      clearTimeout(this.rt)
      this.rt = setTimeout(() => {
        const touchBar = innerWidth === this.vw && matchMedia('(pointer: coarse)').matches
        if (!touchBar && !this.dead) this.remeasure()
      }, 160)
    })
    this.on(this.root, 'pointerdown', (e) => this.down(e))
    this.on(this.root, 'pointermove', (e) => this.move(e))
    this.on(window, 'pointerup', () => this.up())
    this.on(window, 'pointercancel', () => this.up())
    this.on(this.root, 'focusin', (e) => this.reveal(e.target))
    this.on(document, 'visibilitychange', () => this.wake())
    // inside a gallery frame that is scrolled out of sight, the board rests
    this.watch = new IntersectionObserver(([e]) => {
      this.away = !e.isIntersecting
      this.wake()
    })
    this.watch.observe(this.tray)
    const hash = decodeURIComponent(location.hash.slice(1))
    if (hash) this.goto(hash)
    this.wake()
  }

  destroy() {
    this.dead = true
    cancelAnimationFrame(this.raf)
    clearTimeout(this.rt)
    this.watch?.disconnect()
    this.off.forEach((f) => f())
    for (const s of this.scenes) {
      s.wrap.style.height = s.wrap.style.marginTop = s.panel.style.top = s.panel.style.minHeight = ''
      s.panel.style.removeProperty('--wiped')
      delete s.panel.dataset.on
      delete s.panel.dataset.wiping
      for (const el of s.panel.querySelectorAll('[data-write]')) el.style.height = ''
      this.release(s)
    }
    delete this.root.dataset.ready
  }

  // ---------- layout ----------

  measure() {
    this.vw = innerWidth
    this.vh = innerHeight
    // 2x at most, and less on very large screens, where the canvas would get heavy
    this.dpr = Math.min(devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(7e6 / (this.vw * this.vh))))
    this.railH = this.rail.offsetHeight
    this.trayH = this.tray.offsetHeight
    paintSlate(this.slate, this.vw, this.vh)
    this.ghost.width = this.vw
    this.ghost.height = this.vh
    this.dust.width = this.vw
    this.dust.height = this.vh
    this.crumbs.width = this.crumbs.offsetWidth
    this.crumbs.height = this.crumbs.offsetHeight
    for (const s of this.scenes) {
      s.panel.style.minHeight = `${this.vh}px`
      for (const el of s.panel.querySelectorAll('[data-write]')) this.fitWriting(el)
    }
    let y = 0
    this.scenes.forEach((s, i) => {
      s.h = s.panel.offsetHeight
      const last = i === this.scenes.length - 1
      s.read = s.h - this.vh
      // a board that is taller than the screen teaches while it is being read, so it needs less after
      const { lesson = 0, lessonSmall = lesson } = s.wrap.dataset
      s.teach = this.still ? 0 : Number(this.vw <= NARROW || s.read > this.vh * 0.12 ? lessonSmall : lesson) * this.vh
      s.wipe = this.still || last ? 0 : this.vh * 0.85
      s.top = y
      if (this.still) {
        y += s.h
        return
      }
      s.panel.style.top = `${-s.read}px`
      s.wrap.style.height = `${s.h + s.teach + s.wipe}px`
      s.wrap.style.marginTop = i ? `${-this.vh}px` : ''
      y += s.read + s.teach + s.wipe
    })
  }

  remeasure() {
    const id = this.scenes[this.active]?.id
    for (const s of this.scenes) {
      this.release(s)
      s.items = null
      s.ops = []
    }
    this.active = -1
    this.measure()
    if (id) this.goto(id)
    this.wake()
  }

  // Pixels per CSS pixel for one board. A very tall board gets fewer, to stay inside what canvases can hold.
  scaleOf(s) {
    return Math.min(this.dpr, Math.sqrt(15e6 / (this.vw * s.h)), 15000 / s.h)
  }

  // Break handwriting into lines ourselves and reserve its height in the DOM.
  fitWriting(el) {
    el._ink = null
    el.style.height = ''
    if (!canWrite(el.textContent)) return // wiped on in a printed face instead
    const cs = getComputedStyle(el)
    const size = parseFloat(cs.fontSize)
    const lead = parseFloat(cs.getPropertyValue('--lead')) || 1.08
    const max = el.clientWidth
    if (!max) return
    let lines = []
    const chunks = el.querySelector('[data-line]') ? [...el.querySelectorAll('[data-line]')].map((n) => n.textContent) : [el.textContent]
    const wrap = (limit) => {
      const out = []
      for (const chunk of chunks) {
        let cur = ''
        for (const word of this.fitWords(chunk, size, max)) {
          const next = cur ? `${cur} ${word}` : word
          if (cur && textWidth(next, size) > limit) {
            out.push(cur)
            cur = word
          } else cur = next
        }
        out.push(cur)
      }
      return out
    }
    lines = wrap(max)
    // even the lines out, so no word is left alone on the last one
    for (let k = 0.96; k > 0.5 && lines.length > 1; k -= 0.04) {
      const tighter = wrap(max * k)
      if (tighter.length > lines.length || tighter.some((l) => textWidth(l, size) > max * k)) break
      lines = tighter
    }
    el._ink = { lines, size, lead }
    el.style.height = `${lines.length * size * lead}px`
  }

  // the words of a line; one that is wider than the board is broken, as a hand would have to
  fitWords(text, size, max) {
    return text.trim().split(/\s+/).flatMap((word) => {
      if (textWidth(word, size) <= max) return [word]
      const parts = ['']
      for (const ch of word) {
        if (parts[parts.length - 1] && textWidth(parts[parts.length - 1] + ch, size) > max) parts.push('')
        parts[parts.length - 1] += ch
      }
      return parts
    })
  }

  // ---------- turning the DOM into chalk marks ----------

  build(s) {
    if (s.items) return s.items
    const base = s.panel.getBoundingClientRect()
    const rel = (r) => [r.left - base.left, r.top - base.top, r.width, r.height]
    const items = []
    const line = s.panel.querySelector('[data-live="career"]')
    if (line) {
      const r = line.getBoundingClientRect()
      s.way = this.way(s, r.left - base.left, r.top - base.top, r.width, r.height)
    }
    let stop = -1
    for (const el of s.panel.querySelectorAll('[data-stop],[data-write],[data-text],[data-fig],[data-live]')) {
      if ('stop' in el.dataset) {
        stop++
        continue
      }
      const box = el.getBoundingClientRect()
      if (!box.width) continue
      const [x, y, w, h] = rel(box)
      const cs = getComputedStyle(el)
      // on one screen, a stop is written when the plane is about to reach it; on a tall board, when it is in sight
      const at = s.way && !s.way.tall && stop > 0 && el.closest('[data-stop]') ? Math.max(0, s.way.stops[stop].key - 0.07) : 0
      const it = { el, x, y, w, h, at, done: 0 }
      const color = el.dataset.color || 'white'
      if ('write' in el.dataset && el._ink) {
        const { lines, size, lead } = el._ink
        const rand = rng(hash(el.textContent))
        const width = Math.max(2.4, size * Number(el.dataset.weight || 0.062))
        it.kind = 'stroke'
        it.marks = lines.flatMap((l, i) =>
          writeLine(l, x + (cs.textAlign === 'center' ? (w - textWidth(l, size)) / 2 : size * 0.02), y + size * (0.8 + i * lead), size, rand).map((pts) => ({ pts: resample(pts), c: color, w: width }))
        )
        it.dur = Number(el.dataset.dur || 1.1)
      } else if ('fig' in el.dataset) {
        it.kind = 'stroke'
        it.marks = this.marks(figure(el.dataset.fig, w, h), x, y, hash(el.dataset.fig))
        it.dur = Number(el.dataset.dur || 1.4)
      } else if ('live' in el.dataset) {
        it.kind = 'live'
      } else {
        // printed words. A title in a script the hand cannot write is wiped on from its first letter;
        // reading text simply goes down word by word.
        it.kind = 'write' in el.dataset ? 'wipe' : 'text'
        it.words = this.words(el, base)
        it.rtl = cs.direction === 'rtl'
        if (it.kind === 'wipe') it.len = it.words.reduce((n, m) => n + m.w, 0)
        it.dur = it.kind === 'wipe' ? Number(el.dataset.dur || 1.1) : clamp(it.words.length * 0.026, 0.25, 1.3)
      }
      if (it.marks) it.len = it.marks.reduce((n, m) => n + m.pts.length + 5, 0)
      if (it.kind === 'live' || (it.marks || it.words).length) items.push(it)
    }
    // a full board is written at a brisker pace: five seconds of hand for what is on it, not twenty
    // The name alone keeps its time: it is the moment the greeting board is there for.
    const steady = (it) => 'steady' in it.el.dataset
    const hand = items.reduce((n, it) => n + ((it.kind === 'stroke' || it.kind === 'wipe') && !steady(it) ? it.dur : 0), 0)
    const screens = Math.max(1, s.h / this.vh)
    const pace = s.way && !s.way.tall ? 1 : clamp((5 * screens) / hand, 0.25, 1)
    for (const it of items) if (it.dur && !steady(it)) it.dur *= this.vw <= NARROW ? pace * 0.75 : pace
    // one column: write from the top down, whatever the source order
    if (this.vw <= NARROW) items.sort((a, b) => a.y - b.y)
    return (s.items = items)
  }

  // The career line, measured from the text it has to pass. On a wide board it runs to and fro,
  // one row of stops after another; on a narrow one it runs down the left side.
  way(s, ox, oy, w, h) {
    const base = s.panel.getBoundingClientRect()
    const box = (el) => {
      const r = el.getBoundingClientRect()
      return { x: r.left - base.left - ox, y: r.top - base.top - oy, w: r.width, h: r.height }
    }
    const small = this.vw <= NARROW
    const tracks = [...s.panel.querySelectorAll('[data-track]')].map(box)
    const list = [...s.panel.querySelectorAll('[data-stop]')].map((el) => ({ ...box(el), row: Number(el.dataset.stop), told: box(el.lastElementChild) }))
    const pts = []
    if (small) {
      const lane = tracks[0].x + tracks[0].w * 0.5
      for (let y = 0; y <= h; y += 10) pts.push([lane + Math.sin(y * 0.013) * 6, y])
    } else {
      const inset = tracks[0].x
      const mids = tracks.map((t) => t.y + t.h * 0.5)
      mids.forEach((mid, r) => {
        const last = r === mids.length - 1
        const from = r ? inset : 0
        const to = last ? w : w - inset
        const row = []
        for (let x = from; x <= to; x += 12) row.push([x, mid + Math.sin(x * 0.0085 + r * 2) * 9])
        if (r % 2) row.forEach((p) => (p[0] = w - p[0]))
        pts.push(...row)
        if (last) return
        // round the end of the row and back along the next
        const [ax, ay] = row[row.length - 1]
        const side = r % 2 ? 0 : w
        const bx = r % 2 ? inset : w - inset
        const cy = mids[r + 1] + Math.sin((r % 2 ? inset : inset) * 0.0085 + (r + 1) * 2) * 9
        const out = ((side + (r % 2 ? 12 : -12)) - 0.25 * ax) / 0.75
        for (let i = 1; i < 30; i++) {
          const t = i / 30
          const u = 1 - t
          pts.push([u * u * u * ax + 3 * u * t * out + t * t * t * bx, u * u * u * ay + 3 * u * u * t * ay + 3 * u * t * t * cy + t * t * t * cy])
        }
      })
    }
    const route = along(pts)
    const tall = small || s.read > this.vh * 0.12
    const span = Math.max(1, s.read + s.teach)
    const n = list.length
    const stops = list.map((r, i) => {
      if (small) {
        const y = r.y + 14
        return { u: route.near(pts[0][0], y), edge: r.told.x - 8, key: clamp((y + oy - this.vh * 0.5) / span, 0.01 + i * 0.012, 0.94) }
      }
      const mid = tracks[r.row].y + tracks[r.row].h * 0.5
      const above = r.y < mid
      const stop = { u: route.near(r.x + 4, mid), edge: above ? r.y + r.h - 24 : r.y - 2, key: 0.02 + (n > 1 ? i / (n - 1) : 0) * 0.86 }
      if (tall) {
        // the plane works through a row while that row is on the screen
        const row = list.filter((o) => o.row === r.row)
        const open = (k) => (k < tracks.length ? clamp((tracks[k].y + oy - this.vh * 0.72) / span, k * 0.04, 0.9) : 0.94)
        stop.key = open(r.row) + ((open(r.row + 1) - open(r.row)) * row.indexOf(r)) / row.length
      }
      return stop
    })
    for (let i = 1; i < n; i++) stops[i].key = Math.max(stops[i].key, stops[i - 1].key + 0.004)
    return { route, stops, small, tall }
  }

  marks(list, ox, oy, seed) {
    const rand = rng(seed)
    const out = []
    list.forEach((m, i) => {
      if (m.t) {
        const tw = textWidth(m.t, m.s)
        for (const pts of writeLine(m.t, ox + m.x - tw * m.a, oy + m.y, m.s, rand)) out.push({ pts: resample(pts), c: m.c || 'white', w: Math.max(2.1, m.s * 0.085) })
      } else {
        for (const pts of flatten(m.d)) out.push({ pts: resample(pts.map(([a, b]) => [a + ox, b + oy]), 0.8, seed + i * 13), c: m.c || 'white', w: m.w || 3 })
      }
    })
    return out
  }

  // Printed words, with the place and face the page gave them. A word that the page broke over
  // two lines becomes two.
  words(el, base) {
    const out = []
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    const range = document.createRange()
    const probe = this.dctx
    while (walk.nextNode()) {
      const node = walk.currentNode
      const parent = node.parentElement
      const cs = getComputedStyle(parent)
      const font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
      const color = parent.closest('[data-color]')?.dataset.color || 'white'
      const link = Boolean(parent.closest('a')) && parent.closest('[data-text]')
      probe.font = font
      const asc = probe.measureText('x').fontBoundingBoxAscent
      const add = (from, to) => {
        range.setStart(node, from)
        range.setEnd(node, to)
        const r = range.getBoundingClientRect()
        out.push({ t: node.data.slice(from, to), x: r.left - base.left, y: r.top - base.top + asc, w: r.width, top: r.top - base.top, h: r.height, font, c: color, link, dir: cs.direction })
      }
      for (const m of node.data.matchAll(/[^\s-]+-?|-/g)) {
        let from = m.index
        const end = from + m[0].length
        range.setStart(node, from)
        range.setEnd(node, end)
        if (new Set([...range.getClientRects()].map((r) => Math.round(r.top / 4))).size > 1) {
          let top = null
          for (let i = from; i < end; ) {
            const next = i + String.fromCodePoint(node.data.codePointAt(i)).length
            range.setStart(node, i)
            range.setEnd(node, next)
            const r = range.getBoundingClientRect()
            if (top !== null && r.width && Math.abs(r.top - top) > r.height * 0.5) {
              add(from, i)
              from = i
            }
            if (r.width) top = r.top
            i = next
          }
        }
        add(from, end)
      }
    }
    // the line under a link runs on across the spaces
    out.forEach((m, i) => {
      const next = out[i + 1]
      m.run = m.link && next?.link === m.link && next.top === m.top && m.dir !== 'rtl' ? next.x - m.x : m.w
    })
    return out
  }

  // ---------- drawing ----------

  open(s) {
    const c = s.canvas
    s.k = this.scaleOf(s)
    c.width = Math.round(this.vw * s.k)
    c.height = Math.round(s.h * s.k)
    s.ctx = c.getContext('2d')
    s.ctx.scale(s.k, s.k)
    s.items = null
    this.build(s)
    s.wiped = 0
    s.cache = null
  }

  release(s) {
    if (s.canvas.width) s.canvas.width = s.canvas.height = 0
    s.ctx = null
    s.cache = null
    for (const el of s.panel.querySelectorAll('[data-live]')) {
      el.width = el.height = 0
      delete el.dataset.on
    }
  }

  // advance one item to a fraction f of itself; returns the chalk tip, if a hand is writing
  ink(ctx, it, f) {
    if (it.kind === 'text') {
      const n = Math.round(it.words.length * f)
      for (let i = it.done; i < n; i++) {
        const w = it.words[i]
        ctx.font = w.font
        ctx.direction = w.dir
        ctx.textAlign = 'left'
        ctx.fillStyle = pattern(ctx, w.c, 'text')
        ctx.fillText(w.t, w.x, w.y)
        if (w.link) ctx.fillRect(w.x, w.y + 4, w.run, 1.6)
      }
      it.done = Math.max(it.done, n)
      return null
    }
    if (it.kind === 'wipe') return this.wipeOn(ctx, it, f)
    const target = it.len * f
    let run = 0
    let tip = null
    for (const m of it.marks) {
      const n = m.pts.length
      const a = clamp(it.done - run, 0, n)
      const b = clamp(target - run, 0, n)
      if (b > a) {
        chalkLine(ctx, m.pts, m.c, m.w, Math.max(0, Math.floor(a) - 1), Math.floor(b) - (b === n ? 1 : 0))
        tip = { at: m.pts[Math.min(n - 1, Math.floor(b))], c: m.c, w: m.w }
      }
      run += n + 5
      if (run > target) break
    }
    it.done = Math.max(it.done, target)
    return tip
  }

  // Words in a script the alphabet does not have: uncovered in the reading direction, as if the
  // flat of the chalk were rubbed over them.
  wipeOn(ctx, it, f) {
    const target = it.len * f
    let run = 0
    let tip = null
    for (const m of it.words) {
      const a = Math.floor(clamp(it.done - run, 0, m.w))
      const b = target >= run + m.w ? m.w + 6 : Math.floor(clamp(target - run, 0, m.w))
      if (b > a && target > run) {
        ctx.save()
        ctx.beginPath()
        const left = it.rtl ? m.x + m.w - b : m.x + a - (a ? 0 : 6)
        ctx.rect(left, m.top - m.h * 0.4, b - a + (a ? 0 : 6), m.h * 1.8)
        ctx.clip()
        ctx.font = m.font
        ctx.direction = m.dir
        ctx.textAlign = 'left'
        ctx.fillStyle = pattern(ctx, m.c, 'core')
        ctx.fillText(m.t, m.x, m.y)
        ctx.fillStyle = pattern(ctx, m.c, 'edge')
        ctx.fillText(m.t, m.x, m.y)
        ctx.restore()
        const x = it.rtl ? m.x + m.w - Math.min(b, m.w) : m.x + Math.min(b, m.w)
        tip = { at: [x, m.top + m.h * (0.5 + Math.sin(x * 0.09) * 0.2)], c: m.c, w: 5 }
      }
      run += m.w
      if (run > target) break
    }
    it.done = Math.max(it.done, target)
    return tip
  }

  finish(s) {
    for (const it of s.items) {
      if (it.over) continue
      if (it.kind === 'live') this.startLive(it)
      else this.ink(s.ctx, it, 1)
      it.over = true
    }
    s.written = true
  }

  startLive(it) {
    const c = it.el
    c.width = Math.round(it.w * this.dpr)
    c.height = Math.round(it.h * this.dpr)
    it.ctx = c.getContext('2d')
    it.ctx.scale(this.dpr, this.dpr)
    it.born = performance.now() / 1000
    it.next = 0
    it.mem = {}
    c.dataset.on = ''
  }

  drawLive(it, t, p, way) {
    const { fn } = LIVE[it.el.dataset.live]
    const ctx = it.ctx
    ctx.clearRect(0, 0, it.w, it.h)
    const boil = this.still ? 1 : Math.floor(t * 6)
    let n = 0
    const pen = (d, c = 'white', w = 3) => {
      for (const pts of flatten(d)) chalkLine(ctx, resample(pts, 0.55, boil * 3 + n++ * 5), c, w, 0, undefined, false)
    }
    fn(pen, it.w, it.h, t, { p, still: this.still, way, mem: it.mem })
  }

  // Scrolled back out of a wipe: put the ink down again, without the moving drawings
  // that were stamped into the wipe's copy.
  restore(s) {
    s.ctx.clearRect(0, 0, this.vw, s.h)
    for (const it of s.items) {
      if (it.kind === 'live') continue
      it.done = 0
      this.ink(s.ctx, it, 1)
    }
    this.replay(s)
  }

  replay(s) {
    for (const op of s.ops) for (let i = 1; i < Math.max(2, op.pts.length); i++) this.mark(s.ctx, op, i)
  }

  // one step of the visitor's own chalk or eraser
  mark(ctx, op, i) {
    const b = op.pts[Math.min(i, op.pts.length - 1)]
    const a = op.pts[i - 1]
    if (op.tool === 'chalk') {
      chalkLine(ctx, resample([a, b]), op.color, 6)
      return
    }
    const R = 40
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const d = Math.hypot(dx, dy) || 1
    const k = ctx.getTransform().a
    // the felt loads up with whatever it passes over; a tiny canvas doubles as the blur
    if (i === 1) {
      op.felt = document.createElement('canvas')
      op.felt.width = op.felt.height = 14
    }
    const felt = op.felt.getContext('2d')
    felt.globalCompositeOperation = 'destination-out'
    felt.fillStyle = 'rgba(0,0,0,.1)'
    felt.fillRect(0, 0, 14, 14)
    felt.globalCompositeOperation = 'source-over'
    felt.globalAlpha = 0.3
    felt.drawImage(ctx.canvas, (b[0] - R) * k, (b[1] - R) * k, R * 2 * k, R * 2 * k, 0, 0, 14, 14)
    ctx.save()
    ctx.globalCompositeOperation = 'destination-out'
    ctx.lineCap = 'round'
    for (const [w, al] of [[R * 2, 0.3], [R * 1.7, 0.38], [R * 1.2, 0.34]]) {
      ctx.strokeStyle = `rgba(0,0,0,${al})`
      ctx.lineWidth = w
      ctx.beginPath()
      ctx.moveTo(a[0], a[1])
      ctx.lineTo(b[0], b[1])
      ctx.stroke()
    }
    ctx.restore()
    // and lets some of it go again behind itself
    const tx = b[0] - (dx / d) * R
    const ty = b[1] - (dy / d) * R
    ctx.save()
    ctx.globalAlpha = 0.065 * clamp(d / 10)
    ctx.beginPath()
    ctx.arc(tx, ty, R, 0, 7)
    ctx.clip()
    ctx.drawImage(op.felt, tx - R, ty - R, R * 2, R * 2)
    ctx.restore()
    ctx.strokeStyle = 'rgba(232,236,226,.02)'
    ctx.lineWidth = 9
    for (const o of [-26, -9, 10, 27]) {
      const ox = (-dy / d) * o
      const oy = (dx / d) * o
      ctx.beginPath()
      ctx.moveTo(a[0] + ox, a[1] + oy)
      ctx.lineTo(b[0] + ox, b[1] + oy)
      ctx.stroke()
    }
  }

  // ---------- the big wipe between sections ----------

  wipePath() {
    if (this.wp?.w === this.vw && this.wp.h === this.vh) return this.wp
    const top = this.railH
    const h = this.vh - top - this.trayH
    const rows = Math.max(3, Math.round(h / (this.vw < 600 ? 150 : 205)))
    const row = h / rows
    const pts = []
    for (let r = 0; r < rows; r++) {
      const y = top + row * (r + 0.5)
      for (let i = 0; i <= 40; i++) {
        const u = r % 2 ? 1 - i / 40 : i / 40
        pts.push([u * this.vw, y + Math.sin(u * Math.PI) * -row * 0.16 + (i / 40 - 0.5) * row * 0.24])
      }
    }
    return (this.wp = { pts: resample(pts), w: this.vw, h: this.vh, row })
  }

  // Full recompose from the finished ink, so scrubbing backwards un-wipes it exactly.
  compose(ctx, cache, s, w) {
    const { pts, row } = this.wipePath()
    const oy = s.read
    const f = clamp(w / 0.94)
    const n = Math.floor((pts.length - 1) * f)
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    ctx.drawImage(cache, 0, 0, ctx.canvas.width, ctx.canvas.height)
    ctx.restore()
    if (n < 1) return pts[0]
    const trace = (o = 0) => {
      ctx.beginPath()
      for (let i = 0; i <= n; i += 3) ctx.lineTo(pts[i][0], pts[i][1] + oy + o)
      ctx.lineTo(pts[n][0], pts[n][1] + oy + o)
      ctx.stroke()
    }
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.globalCompositeOperation = 'destination-out'
    for (const [k, a] of [[1.5, 0.6], [1.36, 0.7], [1.18, 0.72]]) {
      ctx.strokeStyle = `rgba(0,0,0,${a})`
      ctx.lineWidth = row * k
      trace()
    }
    ctx.globalCompositeOperation = 'source-over'
    // what the felt leaves behind: the same writing, dragged sideways and faint, plus streaks
    if (s.smear) {
      ctx.globalAlpha = 0.085 * clamp(w * 5)
      ctx.drawImage(s.smear, 16, 5, this.vw, s.h)
      ctx.globalAlpha = 0.05 * clamp(w * 5)
      ctx.drawImage(s.smear, 38, 9, this.vw, s.h)
      ctx.globalAlpha = 1
    }
    for (let i = 0; i < 7; i++) {
      ctx.strokeStyle = `rgba(232,236,226,${0.012 + (i % 3) * 0.008})`
      ctx.lineWidth = 7 + (i % 4) * 6
      trace((i / 6 - 0.5) * row * 0.95)
    }
    ctx.restore()
    return pts[n]
  }

  prepareWipe(s) {
    this.finish(s)
    const c = document.createElement('canvas')
    c.width = s.canvas.width
    c.height = s.canvas.height
    const x = c.getContext('2d')
    x.drawImage(s.canvas, 0, 0)
    for (const it of s.items) if (it.ctx && it.el.width) x.drawImage(it.el, Math.round(it.x * s.k), Math.round(it.y * s.k), Math.round(it.w * s.k), Math.round(it.h * s.k))
    s.cache = c
    // a small copy scaled back up is a cheap blur
    const m = document.createElement('canvas')
    m.width = Math.ceil(this.vw / 5)
    m.height = Math.ceil(s.h / 5)
    const mx = m.getContext('2d')
    mx.imageSmoothingQuality = 'high'
    mx.drawImage(c, 0, 0, m.width, m.height)
    s.smear = m
  }

  // Leave the wiped remains of a section on the slate for the next one to be written over.
  haunt(s) {
    const g = this.ghost.getContext('2d')
    g.clearRect(0, 0, this.vw, this.vh)
    if (!s) return
    const fresh = !s.ctx
    if (fresh) this.open(s)
    if (!s.cache) {
      this.replay(s)
      this.prepareWipe(s)
    }
    this.compose(s.ctx, s.cache, s, 1)
    g.drawImage(s.canvas, 0, s.read * s.k, this.vw * s.k, this.vh * s.k, 0, 0, this.vw, this.vh)
  }

  // ---------- sections ----------

  progress(s) {
    const y = scrollY - s.top
    return {
      q: clamp(y / Math.max(1, s.read + s.teach)),
      read: Math.max(0, Math.min(y, s.read)),
      p: s.teach ? clamp((y - s.read) / s.teach) : y >= s.read ? 1 : 0,
      w: s.wipe ? clamp((y - s.read - s.teach) / s.wipe) : 0,
    }
  }

  enter(i) {
    const prev = this.active
    const was = this.scenes[prev]
    const s = this.scenes[i]
    this.active = i
    this.up()
    this.haunt(this.scenes[i - 1])
    for (const o of this.scenes) if (o !== s) this.release(o)
    if (was) delete was.panel.dataset.on
    s.panel.dataset.on = ''
    this.open(s)
    s.written = false
    if (prev > i) {
      this.finish(s)
      this.replay(s)
    } else s.ops = []
    this.onScene(s.id, i)
    this.onErased(s.ops.some((o) => o.tool === 'eraser'))
  }

  rewrite() {
    const s = this.scenes[this.active]
    if (!s) return
    s.ops = []
    this.open(s)
    s.written = false
    if (this.still) this.finish(s)
    this.onErased(false)
    this.wake()
  }

  topOf(s) {
    return this.still ? s.wrap.getBoundingClientRect().top + scrollY : s.top + 1
  }

  goto(id) {
    const s = this.scenes.find((x) => x.id === id)
    if (s) window.scrollTo({ top: s === this.scenes[0] ? 0 : this.topOf(s), behavior: 'instant' })
  }

  // Keyboard focus can land in a section that is not on the board yet: bring it up.
  reveal(el) {
    if (this.still) return
    const wrap = el.closest?.('[data-scene]')
    if (!wrap) return
    const i = this.scenes.findIndex((s) => s.wrap === wrap)
    const s = this.scenes[i]
    const y = el.getBoundingClientRect().top - s.panel.getBoundingClientRect().top
    const low = this.vh - this.trayH - 70
    const cur = i === this.active ? this.progress(s) : null
    if (cur && cur.w < 0.02) {
      const seen = y - cur.read
      if (seen > this.railH && seen < low) return
    }
    requestAnimationFrame(() => window.scrollTo({ top: s.top + 1 + clamp(y - this.vh * 0.5, 0, s.read), behavior: 'instant' }))
  }

  // ---------- visitor's hand ----------

  setTool(tool, color) {
    this.tool = tool
    if (color) this.color = color
    if (!tool) this.up()
  }

  down(e) {
    if (!this.tool || e.button || e.target.closest('a,button,[data-el="tray"],[data-el="rail"]')) return
    const s = this.still ? this.scenes.find((x) => x.panel.contains(e.target)) : this.scenes[this.active]
    if (!s?.ctx || this.progress(s).w > 0.01) return
    e.preventDefault()
    document.activeElement?.blur?.()
    const r = s.panel.getBoundingClientRect()
    this.op = { tool: this.tool, color: this.color, pts: [[e.clientX - r.left, e.clientY - r.top]] }
    this.opScene = s
    s.ops.push(this.op)
    this.mark(s.ctx, this.op, 1)
    if (this.tool === 'eraser') this.onErased(true)
  }

  move(e) {
    if (!this.op) return
    const s = this.opScene
    const r = s.panel.getBoundingClientRect()
    for (const ev of e.getCoalescedEvents?.() ?? [e]) {
      const pt = [ev.clientX - r.left, ev.clientY - r.top]
      const last = this.op.pts[this.op.pts.length - 1]
      if (Math.hypot(pt[0] - last[0], pt[1] - last[1]) < 2) continue
      this.op.pts.push(pt)
      this.mark(s.ctx, this.op, this.op.pts.length - 1)
    }
    if (this.op.tool === 'chalk') this.shed(e.clientX, e.clientY, this.op.color, 1.2)
    else this.shed(e.clientX, e.clientY + 26, 'white', 0.9, 60)
    this.wake()
  }

  up() {
    this.op = null
    this.opScene = null
  }

  // ---------- dust ----------

  shed(x, y, color, n, spread = 5) {
    if (this.still) return
    for (let i = 0; i < n || Math.random() < n - i; i++) {
      if (i > 6 || this.motes.length > 420) break
      this.motes.push({ x: x + (Math.random() - 0.5) * spread, y, vx: (Math.random() - 0.5) * 26, vy: Math.random() * 30, c: color, r: 0.6 + Math.random() * 1.3, a: 0.35 + Math.random() * 0.5 })
    }
  }

  drawDust(dt) {
    const c = this.dctx
    c.clearRect(0, 0, this.vw, this.vh)
    const floor = this.vh - this.trayH + 5
    this.motes = this.motes.filter((m) => {
      m.vy += (m.r > 1.2 ? 330 : 130) * dt
      m.vx *= 1 - 1.6 * dt
      m.x += (m.vx + Math.sin(m.y * 0.03 + m.r * 9) * 9) * dt
      m.y += m.vy * dt
      const rgb = COLORS[m.c].join()
      if (m.y > floor) {
        const k = this.crumbs.getContext('2d')
        k.fillStyle = `rgba(${rgb},${m.a * 0.6})`
        k.fillRect(m.x, Math.random() * this.crumbs.height, m.r * 1.3, m.r)
        return false
      }
      c.fillStyle = `rgba(${rgb},${m.a})`
      c.fillRect(m.x, m.y, m.r, m.r)
      return true
    })
  }

  // ---------- frame loop ----------

  wake() {
    if (this.raf || this.dead) return
    this.last = 0
    this.raf = requestAnimationFrame(this.tick)
  }

  tick(now) {
    this.raf = 0
    if (this.dead || document.hidden || this.away) return
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60
    this.last = now
    const busy = this.still ? this.frameStill() : this.frame(dt, now / 1000)
    if (busy) this.raf = requestAnimationFrame(this.tick)
  }

  // Reduced motion: an ordinary page. Finished drawings, no runway, no wipe, no loop.
  frameStill() {
    let top = 0
    this.scenes.forEach((s, i) => {
      const r = s.panel.getBoundingClientRect()
      if (r.top < this.vh * 0.5) top = i
      const near = r.bottom > -this.vh * 0.6 && r.top < this.vh * 1.6
      if (near && !s.ctx) {
        this.open(s)
        this.finish(s)
        this.replay(s)
      } else if (!near && s.ctx) this.release(s)
      if (near) for (const it of s.items) if (it.ctx) this.drawLive(it, 1, 1, s.way)
    })
    if (top !== this.active) {
      this.active = top
      this.onScene(this.scenes[top].id, top)
    }
    return false
  }

  frame(dt, t) {
    let i = this.scenes.length - 1
    while (i > 0 && this.scenes[i].top > scrollY + 0.5) i--
    if (i !== this.active) this.enter(i)
    const s = this.scenes[i]
    const { read, p, q, w } = this.progress(s)

    if (w > 0) {
      if (!s.cache) this.prepareWipe(s)
      if (Math.abs(w - s.wiped) > 0.0004) {
        const from = s.wiped
        const at = this.compose(s.ctx, s.cache, s, w)
        s.wiped = w
        s.panel.style.setProperty('--wiped', clamp(w * 6))
        s.panel.dataset.wiping = ''
        const back = from > w
        this.felt.style.transform = `translate3d(${at[0]}px,${at[1]}px,0) translate(-50%,-50%) rotate(${Math.sin(at[0] * 0.006) * 7 - 5}deg)`
        this.felt.style.opacity = w < 0.94 ? 1 : 0
        if (!back) this.shed(at[0], at[1] + 40, 'white', Math.min(5, (w - from) * 220), 120)
        this.ghost.style.opacity = 1 - clamp(w * 1.1)
      }
      this.hand.style.opacity = 0
    } else {
      if (s.wiped) {
        this.restore(s)
        s.wiped = 0
        s.cache = null
        s.panel.style.setProperty('--wiped', 0)
        delete s.panel.dataset.wiping
      }
      this.felt.style.opacity = 0
      this.ghost.style.opacity = 1
      if (!s.written) this.writeOn(s, dt, read, p)
      else this.hand.style.opacity = 0
    }

    let live = false
    if (w < 0.02)
      for (const it of s.items) {
        if (!it.ctx) continue
        const top = it.y - read
        if (top > this.vh || top + it.h < 0) continue
        live = true
        const key = it.el.dataset.live
        if (t * 1000 >= it.next) {
          it.next = t * 1000 + 1000 / LIVE[key].fps - 6
          this.drawLive(it, Math.max(0, t - it.born), s.way?.tall ? q : p, s.way)
        }
      }
    const dusty = this.motes.length > 0
    if (dusty || this.wasDusty) this.drawDust(dt)
    this.wasDusty = dusty
    return live || dusty || (!s.written && this.writing) || this.op
  }

  // One hand writes the board in order. Paragraphs go down alongside it: they wait for
  // the heading above them, but not for a drawing to be finished.
  writeOn(s, dt, read, p) {
    const seen = read + this.vh - this.trayH
    let tip = null
    this.writing = false
    let open = 0
    let busy = false
    for (const it of s.items) {
      if (it.over) continue
      open++
      if (it.at > p + 0.001 || it.y + Math.min(40, it.h * 0.3) > seen) break
      if (busy) {
        if ('write' in it.el.dataset) break
        if (it.kind !== 'text') continue
      }
      this.writing = true
      if (it.kind === 'live') {
        this.startLive(it)
        it.over = true
        continue
      }
      // catch up when the reader is ahead of the hand
      const late = p - it.at > 0.3 || it.y + it.h < read + this.railH ? 3 : 1
      it.f = Math.min(1, (it.f || 0) + (dt / it.dur) * late)
      const e = it.kind === 'text' ? it.f : it.f * it.f * (3 - 2 * it.f) * 0.5 + it.f * 0.5
      const hit = this.ink(s.ctx, it, e)
      if (it.f >= 1) it.over = true
      if (it.kind === 'text') continue
      tip = hit
      if (it.f < 1) {
        if ('write' in it.el.dataset) break
        busy = true
      }
    }
    if (!open) s.written = true
    if (tip) {
      const y = tip.at[1] - read
      this.hand.style.transform = `translate3d(${tip.at[0]}px,${y}px,0) rotate(${Math.sin(tip.at[0] * 0.02) * 5}deg)`
      this.hand.style.opacity = 1
      this.hand.style.color = `rgb(${COLORS[tip.c].join()})`
      this.shed(tip.at[0], y, tip.c, Math.min(2.4, tip.w * 0.16), tip.w)
    } else if (!this.writing) this.hand.style.opacity = 0
  }

  // ---------- keepsake ----------

  photo() {
    const s = this.scenes[this.active]
    if (!s?.ctx) return null
    const c = document.createElement('canvas')
    const k = this.dpr
    c.width = this.vw * k
    c.height = (this.vh - this.railH - this.trayH) * k
    const x = c.getContext('2d')
    x.scale(k, k)
    x.fillStyle = this.slateColor
    x.fillRect(0, 0, this.vw, this.vh)
    x.translate(0, -this.railH)
    x.drawImage(this.slate, 0, 0, this.vw, this.vh)
    if (!this.still) x.drawImage(this.ghost, 0, 0, this.vw, this.vh)
    const top = s.panel.getBoundingClientRect().top
    x.drawImage(s.canvas, 0, top, this.vw, s.h)
    return c
  }
}
