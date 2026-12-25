// The watering can. It finds beds, rows and plants by their data attributes, keeps how far each row
// has come up, and writes that number on each plant. React only hears about rows that have opened
// and beds that have moved on a season.

const SPAN = 2500 // milliseconds of watering from bare soil to fruit, for one row
const QUICK = 700 // the same, when a row is opened by a click or a key
const PRESS = 260 // a press shorter than this is a click
const EARLY = 0.42 // the greenhouse is ahead of the beds outside
const clamp = (v) => Math.min(1, Math.max(0, v))

export class Watering {
  constructor(root, can, canvas, on) {
    this.root = root
    this.can = can
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.on = on
    this.grown = new Map() // row id -> 0..1
    this.queue = new Map() // row id -> milliseconds to wait before it grows by itself
    this.seasons = new Map()
    this.drops = []
    this.hold = null
    this.pointer = null
    this.touch = null
    this.frame = 0
    this.last = 0
    this.watered = -1000 // when the last hold ended
    this.off = []
    this.sow()
    this.listen()
  }

  listen() {
    const add = (el, type, fn, opt) => {
      el.addEventListener(type, fn, opt)
      this.off.push(() => el.removeEventListener(type, fn, opt))
    }
    add(this.root, 'pointerdown', (e) => this.down(e))
    add(window, 'pointermove', (e) => this.move(e), { passive: true })
    add(window, 'pointerup', () => this.up())
    add(window, 'pointercancel', () => this.up())
    add(document.documentElement, 'pointerleave', () => this.away())
    add(window, 'blur', () => this.up())
    add(document, 'visibilitychange', () => document.hidden && this.up())
    // a finger that is watering must not scroll the page or open a menu
    add(this.root, 'touchmove', (e) => this.hold?.by === 'touch' && e.cancelable && e.preventDefault(), { passive: false })
    add(this.root, 'contextmenu', (e) => (this.touch || this.hold) && !e.target.closest('a') && e.preventDefault())
    add(this.root, 'keydown', (e) => this.key(e))
    add(this.root, 'keyup', (e) => {
      if (e.key !== ' ' || !e.target.closest('[data-grow]')) return
      e.preventDefault()
      this.up()
    })
    add(this.root, 'focusout', () => this.hold?.by === 'key' && this.up())
    // a link in a row that has not opened yet: opening the row is the only way to show what has the focus
    add(this.root, 'focusin', (e) => {
      const slip = e.target.closest('[data-slip]')
      const row = slip?.closest('[data-row]')
      if (row && (this.grown.get(row.dataset.row) || 0) < 1) this.set(row, 1)
    })
  }

  destroy() {
    this.off.forEach((fn) => fn())
    cancelAnimationFrame(this.frame)
    clearTimeout(this.touch?.timer)
  }

  // early spring: bare soil outside, seedlings under glass
  sow() {
    for (const row of this.root.querySelectorAll('[data-row]')) this.set(row, row.closest('[data-glass]') ? EARLY : 0)
  }

  rows(bed) {
    return [...bed.querySelectorAll('[data-row]')]
  }
  // plants that are in sight: an undated row is sown longer than it is wide
  plants(row) {
    return [...row.querySelectorAll('[data-plant]')].filter((p) => {
      const line = p.closest('[data-drill]')
      return !line || p.getBoundingClientRect().top < line.getBoundingClientRect().bottom
    })
  }

  // ---- how far a row has come up
  set(row, p) {
    const id = row.dataset.row
    const before = this.grown.get(id) || 0
    this.grown.set(id, p)
    const plants = this.plants(row)
    const late = plants.length > 1 ? 0.75 : 0
    plants.forEach((plant, i) => {
      const mine = clamp(p * (1 + late) - (late * i) / Math.max(1, plants.length - 1))
      plant.style.setProperty('--p', mine.toFixed(3))
    })
    if (p >= 1 && before < 1) this.on.open(id, true)
    if (p < 1 && before >= 1) this.on.open(id, false)
    const bed = row.closest('[data-bed]')
    const all = this.rows(bed).map((r) => this.grown.get(r.dataset.row) || 0)
    const mean = all.reduce((a, b) => a + b, 0) / all.length
    bed.style.setProperty('--wet', mean.toFixed(3))
    const season = mean === 0 || (bed.dataset.glass && mean <= EARLY) ? 0 : mean >= 1 ? 4 : mean > 0.62 ? 3 : mean > 0.3 ? 2 : 1
    if (this.seasons.get(bed.dataset.bed) !== season) {
      this.seasons.set(bed.dataset.bed, season)
      this.on.season(bed.dataset.bed, season)
    }
  }
  growRow(row, wait = 0) {
    if (!row || (this.grown.get(row.dataset.row) || 0) >= 1) return
    this.queue.set(row.dataset.row, { row, wait })
    this.run()
  }
  growBed(bed) {
    const rows = this.rows(bed).filter((r) => (this.grown.get(r.dataset.row) || 0) < 1)
    rows.forEach((row, i) => this.growRow(row, i * Math.min(170, 900 / rows.length)))
  }
  growAll() {
    ;[...this.root.querySelectorAll('[data-bed]')].forEach((bed, i) => this.rows(bed).forEach((row, k) => this.growRow(row, i * 160 + k * 110)))
  }
  clear() {
    this.queue.clear()
    this.sow()
  }

  // ---- the hand
  // The bed under a point, unless the point is on something to read or to press for itself.
  find(target) {
    if (!target?.closest || !this.root.contains(target)) return null
    if (target.closest('a')) return null
    const slip = target.closest('[data-slip]')
    if (slip && slip.closest('[data-row]').dataset.open === 'true') return null
    const bed = target.closest('[data-bed]')
    return bed && this.seasons.get(bed.dataset.bed) !== 4 ? bed : null
  }
  down(e) {
    if (e.button || this.on.still()) return
    const bed = this.find(e.target)
    this.onButton = Boolean(e.target.closest('button'))
    if (!bed) return
    if (e.pointerType === 'mouse') {
      // keeps a hold from selecting text, but lets buttons take the focus
      if (!e.target.closest('button')) e.preventDefault()
      this.start(bed, e.clientX, e.clientY, 'mouse')
      return
    }
    const [x, y] = [e.clientX, e.clientY]
    this.touch = { x, y, timer: setTimeout(() => this.start(bed, x, y, 'touch'), PRESS) }
  }
  move(e) {
    if (this.touch && !this.hold && Math.hypot(e.clientX - this.touch.x, e.clientY - this.touch.y) > 10) this.letGo()
    this.pointer = e.pointerType
    const target = this.hold && e.pointerType !== 'mouse' ? document.elementFromPoint(e.clientX, e.clientY) : e.target
    const bed = this.find(target)
    if (this.hold && this.hold.by !== 'key') Object.assign(this.hold, { bed, x: e.clientX, y: e.clientY })
    if (e.pointerType === 'mouse' && this.hold?.by !== 'key' && !this.on.still()) this.show(bed ? 'near' : '', e.clientX, e.clientY)
  }
  start(bed, x, y, by) {
    this.hold = { bed, x, y, by, since: performance.now() }
    this.show('pour', x, by === 'touch' ? y - 34 : y)
    this.on.held(true)
    this.run()
  }
  letGo() {
    clearTimeout(this.touch?.timer)
    this.touch = null
  }
  up() {
    this.letGo()
    if (!this.hold) return
    const { by, since, x, y, bed } = this.hold
    this.hold = null
    // the click that ends a hold is not a click on what the pointer was over
    const long = performance.now() - since > PRESS
    if (long) this.watered = performance.now()
    else if (by === 'mouse' && !this.onButton) this.on.nudge()
    this.show(by === 'mouse' && bed ? 'near' : '', x, y)
    this.on.held(false)
  }
  away() {
    this.up()
    this.show('')
  }
  key(e) {
    const bed = e.target.closest('[data-grow]')?.closest('[data-bed]')
    if (!bed || e.key !== ' ' || this.on.still()) return
    e.preventDefault()
    if (e.repeat || this.hold) return
    const r = bed.getBoundingClientRect()
    this.start(bed, r.left + r.width / 2, r.top + 40, 'key')
  }
  // true just after a hold, so that the click it ends in is left alone
  wasWatering() {
    return performance.now() - this.watered < 120
  }
  show(state, x, y) {
    if (x !== undefined) this.can.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
    if (this.can.dataset.state !== state) {
      this.can.dataset.state = state
      this.on.can(state)
    }
  }

  // ---- growth and water, only while there is some
  run() {
    if (this.frame) return
    this.last = performance.now()
    const step = (now) => {
      const dt = Math.min(50, now - this.last)
      this.last = now
      const busy = this.tick(dt)
      this.frame = busy ? requestAnimationFrame(step) : 0
    }
    this.frame = requestAnimationFrame(step)
  }
  tick(dt) {
    for (const [id, job] of this.queue) {
      job.wait -= dt
      if (job.wait > 0) continue
      const p = clamp((this.grown.get(id) || 0) + dt / QUICK)
      this.set(job.row, p)
      if (p >= 1) this.queue.delete(id)
    }
    const h = this.hold
    let falling = false
    if (h?.bed) {
      const waiting = this.rows(h.bed).filter((r) => (this.grown.get(r.dataset.row) || 0) < 1)
      // the row under the can comes first and its neighbours follow; from the keyboard, the first one
      if (h.by !== 'key') {
        const far = new Map(
          waiting.map((r) => {
            const b = r.getBoundingClientRect()
            return [r, Math.max(b.top - h.y, 0, h.y - b.bottom) + Math.max(b.left - h.x, 0, h.x - b.right)]
          })
        )
        waiting.sort((a, b) => far.get(a) - far.get(b))
      }
      const total = this.rows(h.bed).length
      const lag = Math.min(0.42, 1.5 / Math.max(1, total - 1))
      let ahead = 1
      for (const row of waiting) {
        const p = this.grown.get(row.dataset.row) || 0
        if (ahead < lag) break
        this.set(row, clamp(p + dt / SPAN))
        ahead = p
      }
      falling = waiting.length > 0
      if (h.by === 'key' && waiting[0]) {
        const plants = this.plants(waiting[0])
        const at = plants[Math.min(plants.length - 1, Math.floor((this.grown.get(waiting[0].dataset.row) || 0) * plants.length))]
        const b = (at || waiting[0]).getBoundingClientRect()
        this.show('pour', b.left + b.width / 2, b.top + b.height / 2)
      } else if (h.bed) this.show(falling ? 'pour' : 'near', h.x, h.by === 'touch' ? h.y - 34 : h.y)
    } else if (h) this.show('near', h.x, h.y)
    this.rain(dt, falling)
    return Boolean(h) || this.queue.size > 0 || this.drops.length > 0
  }
  // water, seen from above: drops leave the rose, fan out ahead of it and land as small rings
  rain(dt, falling) {
    const { canvas: c, ctx } = this
    if (falling)
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2
        const r = Math.sqrt(Math.random()) * 44
        this.drops.push({ age: Math.random() * 60, x: Math.cos(a) * 9, y: Math.sin(a) * 9, tx: Math.cos(a) * r - 12, ty: Math.sin(a) * r - 12 })
      }
    const k = c.width / 160
    ctx.setTransform(k, 0, 0, k, c.width / 2, c.height / 2)
    ctx.clearRect(-80, -80, 160, 160)
    ctx.lineCap = 'round'
    this.drops = this.drops.filter((d) => (d.age += dt) < 620)
    for (const d of this.drops) {
      const t = d.age / 300
      if (t < 1) {
        const at = (q) => [d.x + (d.tx - d.x) * q, d.y + (d.ty - d.y) * q]
        const [x, y] = at(t)
        const [px, py] = at(Math.max(0, t - 0.22))
        ctx.strokeStyle = '#eaf4f2'
        ctx.lineWidth = 2.3 - t * 0.8
        ctx.beginPath()
        ctx.moveTo(px, py)
        ctx.lineTo(x, y)
        ctx.stroke()
      } else {
        const q = (d.age - 300) / 320
        ctx.strokeStyle = `rgba(214,232,230,${(0.75 * (1 - q)).toFixed(3)})`
        ctx.lineWidth = 1.1
        ctx.beginPath()
        ctx.arc(d.tx, d.ty, 1.5 + q * 5, 0, 7)
        ctx.stroke()
      }
    }
  }
}
