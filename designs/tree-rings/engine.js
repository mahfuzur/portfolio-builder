// The cut under the visitor's hand: the camera, the three levels of scale, the growing, and the labels that go with
// them. It draws only when something has changed, so a disc at rest costs nothing.
import { HALF, drawBracket, drawFlag, drawLead, drawLine, drawRayNames, drawTwine, drawWood, laneBrackets, prepare } from './draw'

const GROW = 2000 // milliseconds from the centre to the bark
const REST = 170 // how long the pointer stays on a ring before the card turns to it
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

export function startDisc({ root, stage, canvas, tag, card, m, w, c, faces, reduced, grow, on }) {
  const ctx = canvas.getContext('2d')
  const p = prepare(w, m, c)
  const d = m.rtl ? -1 : 1
  const n = w.n
  const last = m.hasBark ? n : n - 1 // the outermost thing that can be stepped to
  const slips = [...stage.querySelectorAll('[data-slip]')]
  const tabs = [...stage.querySelectorAll('[data-knot]')]
  const more = stage.querySelector('[data-more]')
  const view = { W: 0, H: 0, dpr: 1, s: 1, home: 1, ox: 0, oy: 0, flat: (x) => x.setTransform(view.dpr, 0, 0, view.dpr, 0, 0) }
  let L = null // where things go at this window size
  let level = 0
  let sel = null
  let pin = 0 // the angle on the wood the card is tied to; 0 is the line
  let hover = null
  let knot = -1
  let from = 1 // the level the visitor came from
  let fly = null
  let grown = grow && !reduced && n ? 0 : n
  let growAt = 0
  let shown = grown >= n ? 1 : 0 // the pencilled names appear once the disc has grown
  let place = null // where the card lies
  const chosen = w.knots.map(() => 0)
  let frame = 0
  let then = 0
  let dead = false
  let rest = 0
  let idle = 0
  let brackets = []

  // ---------------- the window ----------------
  function lay() {
    const W = stage.clientWidth
    const H = stage.clientHeight
    if (W < 40 || H < 40) return
    view.W = W
    view.H = H
    view.dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round(W * view.dpr)
    canvas.height = Math.round(H * view.dpr)
    const wide = W >= 700 && W > H * 1.05
    const touch = window.matchMedia('(pointer: coarse)').matches
    // the tag is measured as it hangs at the first level
    const was = root.dataset.level
    root.dataset.level = '1'
    const t = { left: tag.offsetLeft, right: tag.offsetLeft + tag.offsetWidth, bottom: tag.offsetTop + tag.offsetHeight }
    root.dataset.level = '3'
    const small = tag.offsetTop + tag.offsetHeight
    if (was) root.dataset.level = was
    else delete root.dataset.level

    const count = brackets.length || m.spans.length
    // a very young stem is drawn a little smaller than an old trunk
    const stem = n ? clamp(0.7 + n * 0.03, 0.7, 1) : 0.86
    const sides = wide ? [-1, 1] : [1]
    brackets = n ? laneBrackets(m.spans, w, sides) : []
    const lanes = Math.max(0, ...brackets.map((q) => q.lane))
    if (wide) {
      const col = count ? clamp(W * 0.18, 150, 244) : 0
      const inner = m.rtl ? W - t.left : t.right
      const a = inner + 8
      const b = W - 20 - (col ? col + 14 : 14)
      const room = Math.min((b - a) / 2, (H - 44) / 2)
      const s1 = (room * stem) / w.outer
      const cx = (a + b) / 2
      const start = HALF + 7 + lanes * 8 + 10
      const most = Math.ceil(count / 2)
      const has = H / 2 - start - 10
      const lines = most * 82 <= has ? 3 : touch || most * 54 <= has ? 2 : 1
      L = { wide, W, H, s1, cx: m.rtl ? W - cx : cx, cy: H / 2, col, colX: m.rtl ? 20 : W - 20 - col, lines, pitch: [0, 31, 54, 82][lines], start, mid: m.rtl ? W - cx : cx, midY: H / 2 }
      L.fx = m.rtl ? W * 0.6 : W * 0.4
      L.fy = clamp(H * 0.24, 70, 230)
    } else {
      const phone = W < 640
      const foot = phone ? 68 : 84
      const side = phone ? 6 : 34
      const row = phone ? 47 : 53
      let rows = Math.min(count, phone ? 4 : 5)
      const free = (r) => H - foot - t.bottom - 26 - r * row - (r < count ? 20 : 0)
      while (rows > 1 && free(rows) < Math.min(W * 0.8, 490)) rows--
      const extra = rows < count ? 20 : 0
      const space = free(rows)
      const room = Math.min((W - side * 2) / 2, space / 2)
      const s1 = (room * stem) / w.outer
      const rowTop = H - foot - rows * row - extra
      const cy = t.bottom + 13 + space / 2
      const top = small + 10
      // closer in the tag folds up, which leaves room for more names
      const near = Math.min(count, phone ? 4 : 6)
      const nearTop = H - foot - near * row - (near < count ? 20 : 0)
      L = { wide, W, H, s1, cx: W / 2, cy, rows, row, rowTop, foot, near, nearTop, lines: 2, mid: W / 2, midY: (top + nearTop) / 2 }
      L.sheet = Math.round(H * (phone ? 0.45 : 0.5))
      L.fx = W / 2
      L.fy = (top + L.sheet) / 2 - 6
    }
    const least = n ? Math.min(...m.years.map((y) => y.width)) : 1
    L.s2 = n ? L.s1 * clamp(30 / (least * L.s1), 1.7, 6) : L.s1 * 1.8
    L.s3 = L.s2 * (n < 8 ? 1.5 : 1.8)
    L.s12 = Math.sqrt(L.s1 * L.s2)
    L.s23 = Math.sqrt(L.s2 * L.s3)
    L.nail = Math.atan2((L.wide ? L.H * 0.33 : t.bottom - 20) - L.cy, (m.rtl === L.wide ? L.W : 0) - L.cx + (L.wide ? 0 : L.cx * 0.55 * (m.rtl ? 1 : -1)))
    root.dataset.lines = L.lines
    view.home = L.s1
    for (const el of slips) el.style.width = L.wide ? `${L.col}px` : ''
  }

  const levelOf = (s) => (s < L.s12 ? 1 : s < L.s23 ? 2 : 3)
  const homeAt = () => ({ s: L.s1, ox: L.cx, oy: L.cy })
  // the camera that brings a point of the line to a place in the window
  const lineAt = (r, s, x, y) => ({ s, ox: x - r * s * d, oy: y })

  // The disc may be moved only as far as it is enlarged, so zooming out always ends on the whole disc.
  function bound(v) {
    const k = v.s / L.s1 - 1
    const most = w.outer * L.s1 * k + Math.max(view.W, view.H) * 0.55 * Math.min(1, k)
    const dx = v.ox - L.cx
    const dy = v.oy - L.cy
    const far = Math.hypot(dx, dy)
    if (far > most) {
      v.ox = L.cx + (dx * most) / (far || 1)
      v.oy = L.cy + (dy * most) / (far || 1)
    }
    return v
  }

  const setLevel = () => {
    const next = levelOf(view.s)
    if (next === level) return
    level = next
    root.dataset.level = level
    on.level(level)
  }

  function moveTo(to, ms = 640) {
    bound(to)
    clearTimeout(idle)
    if (reduced) {
      Object.assign(view, to)
      fly = null
    } else {
      // the point of the wood that ends in the middle keeps to a straight path
      const wx = (view.W / 2 - to.ox) / to.s
      const wy = (view.H / 2 - to.oy) / to.s
      fly = { t0: 0, ms, s0: view.s, s1: to.s, to, wx, wy, x0: view.ox + wx * view.s, y0: view.oy + wy * view.s }
    }
    wake()
  }
  const goal = () => (fly ? fly.to : view)

  // ---------------- choosing ----------------
  function pick(i, { angle = null, stay = false, project = -1, quiet = false } = {}) {
    if (i === null || i < 0 || i > last) return
    if (sel === null) from = levelOf(goal().s) === 1 ? 1 : 2
    sel = i
    knot = project
    pin = angle ?? 0
    // a year is shown where its ring crosses the line, a project where its knot is
    const k = !stay && project >= 0 ? w.knots[project] : null
    const s = clamp(goal().s, L.s3, L.s3 * 1.3)
    if (k) pin = k.a
    if (k) moveTo({ s, ox: L.fx - Math.cos(k.a) * k.rho * s * d, oy: L.fy - Math.sin(k.a) * k.rho * s })
    else if (!stay) moveTo(lineAt(w.mid(i), s, L.fx, L.fy))
    if (L.wide) {
      const cw = card.current?.offsetWidth || Math.min(450, view.W * 0.37)
      if (!stay) place = { left: m.rtl ? L.fx + 26 - cw : L.fx - 26, top: L.fy + (k ? k.rx * s * 1.3 + 18 : 52) }
      else if (!place || place.gone) {
        // beside the pointer, clear of the tag; with no room at either side, above or below it
        const [x, y] = spot(i, pin)
        const g = tag.offsetWidth + 44
        const [lo, hi] = m.rtl ? [20, view.W - g] : [g, view.W - 20]
        if (x + 56 + cw <= hi) place = { left: x + 56, top: y - 70 }
        else if (x - 56 - cw >= lo) place = { left: x - 56 - cw, top: y - 70 }
        else place = y < view.H / 2 ? { left: clamp(x - cw / 2, lo, hi - cw), top: y + 50 } : { left: clamp(x - cw / 2, lo, hi - cw), bottom: view.H - y + 50 }
      }
      if (place.bottom) place.high = view.H - place.bottom - 20
      else {
        place.top = clamp(place.top, 20, Math.max(20, view.H - 340))
        place.high = view.H - place.top - 22
      }
    } else place = { left: null }
    on.pick({ ring: i, project: project >= 0 ? w.knots[project].id : null, quiet })
    wake()
  }
  function drop() {
    clearTimeout(rest)
    if (sel === null) return
    sel = null
    knot = -1
    if (place) place.gone = true
    on.pick(null)
    wake()
  }
  const spot = (i, a) => {
    const j = Math.round((((a / (Math.PI * 2)) % 1) + 1) * w.curves[0].length) % w.curves[0].length
    const r = i >= n ? w.curves[n][j] + w.barkWidth / 2 : a === 0 ? w.mid(i) : (w.curves[i][j] + w.curves[i + 1][j]) / 2
    return [view.ox + Math.cos(a) * r * view.s * d, view.oy + Math.sin(a) * r * view.s]
  }

  // ---------------- drawing ----------------
  const setStyle = (el, x, y, alpha) => {
    el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`
    el.style.opacity = alpha
    el.style.visibility = alpha > 0.02 ? 'visible' : ''
  }

  function drawJobs() {
    if (!n) return
    const near = level === 3 ? 0 : shown
    const focus = slips.indexOf(document.activeElement)
    const { ox, oy, s, W, H } = view
    const list = brackets.map((q, i) => ({ q, i, x0: ox + q.a * s * d, x1: ox + q.b * s * d }))
    const left = L.wide && !m.rtl ? (level > 1 ? 10 : 0) : 10
    const seen = list.filter((b) => {
      const lo = Math.min(b.x0, b.x1)
      const hi = Math.max(b.x0, b.x1)
      const a = L.wide && m.rtl ? L.col + 34 : left
      const z = L.wide && !m.rtl ? W - L.col - 34 : W - 10
      b.x = (clamp(lo, a, z) + clamp(hi, a, z)) / 2
      return hi > a + 4 && lo < z - 4 && oy > 0 && oy < H
    })
    const hot = (b) => b.i === focus || (hover !== null && hover < n && m.years[hover].year >= b.q.e.y0 && m.years[hover].year <= b.q.e.y1)
    for (const b of list) b.y = shown ? drawBracket(ctx, b.q, { c, view, d }, shown, hot(b)) : 0

    const out = new Map()
    let hidden = 0
    if (L.wide)
      for (const side of [-1, 1]) {
        const mine = seen.filter((b) => b.q.side === side).sort((a, b) => b.i - a.i)
        const room = side < 0 ? oy - 8 : H - 8 - oy
        const most = Math.max(0, Math.floor((room - L.start) / L.pitch))
        const kept = mine.slice(0, most)
        const f = mine.find((b) => b.i === focus)
        if (f && !kept.includes(f)) kept.splice(-1, 1, f)
        hidden += mine.length - kept.length
        kept.sort((a, b) => b.i - a.i).forEach((b, r) => out.set(b.i, { b, y: oy + side * (L.start + L.pitch * (r + 0.5)) }))
      }
    else {
      const mine = [...seen].sort((a, b) => b.i - a.i)
      const [rows, top] = level > 1 ? [L.near, L.nearTop] : [L.rows, L.rowTop]
      const kept = mine.slice(0, rows)
      const f = mine.find((b) => b.i === focus)
      if (f && !kept.includes(f)) kept.splice(-1, 1, f)
      hidden = mine.length - kept.length
      kept.sort((a, b) => a.i - b.i).forEach((b, r) => {
        const y = top + L.row * (r + 0.5 + rows - kept.length)
        // dragged low, the line keeps its place and the names give way
        if (y - L.row / 2 > b.y + 8) out.set(b.i, { b, y })
      })
    }
    slips.forEach((el, i) => {
      const o = out.get(i)
      if (!o || !near) return setStyle(el, 0, -200, 0)
      const { b, y } = o
      const h = el.offsetHeight
      if (L.wide) {
        const edge = m.rtl ? L.colX + L.col : L.colX
        drawLead(ctx, [[b.x, b.y], [b.x, y], [edge, y]], { c, view }, near)
        setStyle(el, L.colX, y - h / 2, near)
      } else {
        const wide = el.offsetWidth
        // the name ends beside its own line where there is room, and otherwise sits under it
        const beside = m.rtl ? W - b.x - 16 >= wide + 10 : b.x - 16 >= wide + 10
        if (beside) {
          const x = m.rtl ? b.x + 12 : b.x - 12 - wide
          drawLead(ctx, [[b.x, b.y], [b.x, y], [b.x - 12 * d, y]], { c, view }, near)
          setStyle(el, x, y - h / 2, near)
        } else {
          drawLead(ctx, [[b.x, b.y], [b.x, y - h / 2]], { c, view }, near)
          setStyle(el, clamp(b.x - wide / 2, 12, W - 12 - wide), y - h / 2, near)
        }
      }
      el.dataset.hot = hot(b)
    })
    if (more) {
      const on = hidden > 0 && level < 3
      if (on) more.textContent = `${hidden} more named closer in`
      if (L.wide) setStyle(more, m.rtl ? L.colX + L.col - more.offsetWidth : L.colX, H - 28, on ? shown : 0)
      else setStyle(more, m.rtl ? 16 : W - 16 - more.offsetWidth, H - L.foot - 20, on ? shown : 0)
    }
  }

  function drawKnots(tags) {
    const near = clamp((view.s - L.s12) / (L.s2 * 0.92 - L.s12), 0, 1) * shown
    const taken = [[tags[0], tags[1], tags[2] - tags[0], tags[3] - tags[1]]]
    tabs.forEach((el, i) => {
      const k = w.knots[i]
      const x = view.ox + Math.cos(k.a) * (k.rho + k.rx) * view.s * d
      const y = view.oy + Math.sin(k.a) * (k.rho + k.rx) * view.s
      const kx = view.ox + Math.cos(k.a) * k.rho * view.s * d
      const ky = view.oy + Math.sin(k.a) * k.rho * view.s
      const wide = el.offsetWidth
      const high = el.offsetHeight
      const right = Math.cos(k.a) * d >= 0
      const lx = right ? kx + k.ry * view.s * 1.15 : kx - k.ry * view.s * 1.15 - wide
      const ly = clamp(ky - high / 2, 8, view.H - high - 8)
      const out = kx < 0 || kx > view.W || ky < 0 || ky > view.H || !near || level === 3 && sel !== null && knot !== i
      const clash = taken.some((q) => lx < q[0] + q[2] && lx + wide > q[0] && ly < q[1] + q[3] && ly + high > q[1])
      const col = L.wide && level < 3 ? (m.rtl ? lx < L.colX + L.col + 8 : lx + wide > L.colX - 8) : false
      if (out || clash || col || (x < 0 && y < 0)) return setStyle(el, 0, -200, 0)
      taken.push([lx, ly, wide, high])
      setStyle(el, clamp(lx, 6, view.W - wide - 6), ly, near)
    })
  }

  function draw() {
    const box = stage.getBoundingClientRect()
    const holes = [...root.querySelectorAll('[data-eyelet]')].map((e) => {
      const r = e.getBoundingClientRect()
      return r.width ? [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top] : null
    })
    const lit = grown < n ? null : (hover ?? sel)
    const g = tag.getBoundingClientRect()
    const kit = { moving: Boolean(fly || drag?.moved || pinch), box: [g.left - box.left, g.top - box.top, g.right - box.left, g.bottom - box.top], w, p, m, c, view, d, grown, level, lit, chosen, faces }
    drawWood(ctx, kit)
    view.flat(ctx)
    drawRayNames(ctx, kit, clamp((view.s - L.s12) / (L.s2 * 0.92 - L.s12), 0, 1) * shown)
    const nail = [view.ox + Math.cos(L.nail) * (w.R + w.barkWidth * 0.5) * view.s, view.oy + Math.sin(L.nail) * (w.R + w.barkWidth * 0.5) * view.s]
    const tied = clamp(1 - (view.s / L.s1 - 1.05) * 4, 0, 1) // closer in, the nail is out of sight and the twine with it
    if (grown >= n && tied) for (const h of holes) if (h) drawTwine(ctx, h, nail, kit, tied)
    drawLine(ctx, kit)
    drawJobs()
    drawKnots(kit.box)
    const el = card.current
    if (el && sel !== null && place) {
      if (L.wide) {
        el.style.left = `${Math.round(place.left)}px`
        el.style.top = place.bottom ? 'auto' : `${Math.round(place.top)}px`
        el.style.bottom = place.bottom ? `${Math.round(place.bottom)}px` : ''
        el.style.maxHeight = `${Math.round(place.high)}px`
      } else el.style.left = el.style.top = el.style.bottom = el.style.maxHeight = ''
      const at = spot(sel, pin)
      const x = at[0]
      // from the edge of a chosen knot, not across it
      const y = at[1] + (knot >= 0 && pin === w.knots[knot].a ? w.knots[knot].rx * 1.24 * view.s : 0)
      el.style.setProperty('--from', `${Math.round(x - el.offsetLeft)}px`)
      const to = [clamp(x, el.offsetLeft + 6, el.offsetLeft + el.offsetWidth - 6), clamp(y, el.offsetTop + 6, el.offsetTop + el.offsetHeight - 6)]
      if ((to[0] !== x || to[1] !== y) && level === 3) drawLead(ctx, [[x, y], to], kit)
    }
    drawFlag(ctx, kit)
  }

  function tick(now) {
    frame = 0
    if (dead || !L) return
    const dt = Math.min(50, then ? now - then : 16)
    then = now
    let busy = false
    if (grown < n) {
      growAt ||= now
      const t = (now - growAt) / GROW
      grown = t >= 1 ? n : n * (1 - (1 - t) ** 1.35)
      busy = true
      if (grown >= n) on.grown()
    } else if (shown < 1) {
      shown = reduced ? 1 : Math.min(1, shown + dt / 380)
      busy = true
    }
    if (fly) {
      fly.t0 ||= now
      const t = clamp((now - fly.t0) / fly.ms, 0, 1)
      const e = ease(t)
      view.s = fly.s0 * (fly.s1 / fly.s0) ** e
      // the middle point travels in step with the scale, so near and far move together
      const q = Math.abs(fly.s1 / fly.s0 - 1) > 0.02 ? (view.s - fly.s0) / (fly.s1 - fly.s0) : e
      view.ox = fly.x0 + (view.W / 2 - fly.x0) * q - fly.wx * view.s
      view.oy = fly.y0 + (view.H / 2 - fly.y0) * q - fly.wy * view.s
      if (t >= 1) {
        Object.assign(view, { s: fly.to.s, ox: fly.to.ox, oy: fly.to.oy })
        fly = null
      }
      busy = true // one frame more after the last, for the finest grain
    }
    chosen.forEach((v, i) => {
      const to = i === knot ? 1 : 0
      if (v === to) return
      chosen[i] = reduced ? to : clamp(v + Math.sign(to - v) * (dt / 260), 0, 1)
      busy = true
    })
    setLevel()
    draw()
    if (busy) wake()
    else then = 0
  }
  function wake() {
    if (!frame && !dead) frame = requestAnimationFrame(tick)
  }
  const finish = () => {
    if (grown >= n) return
    grown = n
    on.grown()
    wake()
  }

  // ---------------- hands ----------------
  const world = (x, y) => [((x - view.ox) / view.s) * d, (y - view.oy) / view.s]
  const at = (e) => {
    const r = stage.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  const ringAt = (x, y) => {
    const h = w.hit(...world(x, y))
    return h !== null && h <= last ? h : null
  }
  // after a zoom made by hand: close in, the ring under the pointer opens its card; further out, the card goes
  function settle(x, y) {
    if (levelOf(view.s) < 3) return drop()
    clearTimeout(idle)
    if (sel !== null) return
    idle = setTimeout(() => {
      const h = ringAt(x, y)
      if (h === null) return
      const q = world(x, y)
      if (L.wide) pick(h, { angle: Math.atan2(q[1], q[0]), stay: true })
      else pick(h)
    }, 200)
  }
  function zoomAt(x, y, k) {
    finish()
    fly = null
    const s = clamp(view.s * k, L.s1, L.s3 * 1.7)
    const q = s / view.s
    Object.assign(view, bound({ s, ox: x - (x - view.ox) * q, oy: y - (y - view.oy) * q }))
    settle(x, y)
    wake()
  }

  const touches = new Map()
  let drag = null
  let pinch = null
  const down = (e) => {
    if (e.button) return
    if (e.target.closest('button')) return
    finish()
    const q = at(e)
    touches.set(e.pointerId, q)
    stage.setPointerCapture?.(e.pointerId)
    if (touches.size === 2) {
      const [a, b] = [...touches.values()]
      pinch = { far: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }
      drag = null
    } else drag = { x: q[0], y: q[1], x0: q[0], y0: q[1], moved: false }
  }
  const moving = (e) => {
    const q = at(e)
    if (!touches.has(e.pointerId)) {
      if (e.pointerType !== 'mouse' || e.target.closest('button')) return
      const h = ringAt(...q)
      const k = h === null ? -1 : w.knotAt(...world(...q), 3 / view.s)
      stage.style.cursor = h === null ? '' : 'pointer'
      if (h !== hover) {
        hover = h
        clearTimeout(rest)
        if (level === 3 && !fly && h !== null && h !== sel) {
          const p2 = world(...q)
          rest = setTimeout(() => pick(h, { angle: Math.atan2(p2[1], p2[0]), stay: true, project: k, quiet: true }), REST)
        }
        wake()
      }
      return
    }
    touches.set(e.pointerId, q)
    if (pinch && touches.size === 2) {
      const [a, b] = [...touches.values()]
      const far = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1
      const x = (a[0] + b[0]) / 2
      const y = (a[1] + b[1]) / 2
      view.ox += x - pinch.x
      view.oy += y - pinch.y
      zoomAt(x, y, far / pinch.far)
      pinch = { far, x, y }
      return
    }
    if (!drag) return
    if (!drag.moved && Math.hypot(q[0] - drag.x0, q[1] - drag.y0) < 7) return
    drag.moved = true
    hover = null
    clearTimeout(rest)
    fly = null
    stage.dataset.held = ''
    Object.assign(view, bound({ s: view.s, ox: view.ox + q[0] - drag.x, oy: view.oy + q[1] - drag.y }))
    drag.x = q[0]
    drag.y = q[1]
    wake()
  }
  const up = (e) => {
    if (!touches.delete(e.pointerId)) return
    delete stage.dataset.held
    wake()
    if (pinch) {
      if (touches.size < 2) pinch = null
      return
    }
    const g = drag
    drag = null
    if (!g || g.moved || e.type === 'pointercancel') return
    const [x, y] = at(e)
    const q = world(x, y)
    const k = w.knotAt(...q, 8 / view.s)
    const h = k >= 0 ? w.knots[k].i : ringAt(x, y)
    if (h === null) return
    clearTimeout(rest)
    if (level === 3 && L.wide) pick(h, { angle: Math.atan2(q[1], q[0]), stay: true, project: k })
    else pick(h, { project: k })
  }
  const leave = () => {
    clearTimeout(rest)
    if (hover === null) return
    hover = null
    wake()
  }
  const wheel = (e) => {
    const inside = e.target.closest?.('[data-scroll]')
    if (inside && !e.ctrlKey && inside.scrollHeight > inside.clientHeight + 1) return
    e.preventDefault()
    const f = e.deltaMode === 1 ? 24 : e.deltaMode === 2 ? view.H : 1
    zoomAt(...at(e), Math.exp(-clamp(e.deltaY * f, -160, 160) * (e.ctrlKey ? 0.009 : 0.0021)))
  }
  const focused = (e) => {
    const i = slips.indexOf(e.target)
    if (i < 0 || !e.target.matches(':focus-visible')) return
    finish()
    // bring a job that is out of the window back into it
    if (level > 1) {
      const q = brackets[i]
      moveTo(lineAt(Math.max((q.a + q.b) / 2, q.b - (view.W * 0.3) / L.s2), L.s2, L.mid, L.midY), 420)
      drop()
    }
    wake()
  }
  stage.addEventListener('pointerdown', down)
  stage.addEventListener('pointermove', moving)
  stage.addEventListener('pointerup', up)
  stage.addEventListener('pointercancel', up)
  stage.addEventListener('pointerleave', leave)
  stage.addEventListener('focusin', focused)
  stage.addEventListener('focusout', wake)
  root.addEventListener('wheel', wheel, { passive: false })

  lay()
  if (L) Object.assign(view, homeAt())
  setLevel()
  if (grown >= n) on.grown()
  draw()
  wake()

  const api = {
    pick(i, o) {
      finish()
      pick(i, o)
    },
    knot(i) {
      finish()
      pick(w.knots[i].i, { project: i })
    },
    // one ring outward or inward
    step(by) {
      finish()
      if (last < 0) return
      if (Math.abs(by) > n) pick(by > 0 ? last : 0)
      else pick(sel === null ? (hover ?? Math.max(0, n - 1)) : clamp(sel + by, 0, last))
    },
    // one level closer or further
    zoom(by) {
      finish()
      const to = clamp(levelOf(goal().s) + by, 1, 3)
      if (to === 1) {
        drop()
        return moveTo(homeAt())
      }
      const r = sel !== null ? w.mid(sel) : level === 1 ? (n ? w.R * 0.62 : 0) : clamp(((L.mid - goal().ox) / goal().s) * d, 0, w.R)
      if (to === 2) {
        drop()
        return moveTo(lineAt(r, L.s2, L.mid, L.midY))
      }
      let near = n - 1
      for (let i = 0; i < n; i++) if (Math.abs(w.mid(i) - r) < Math.abs(w.mid(near) - r)) near = i
      if (n || last === 0) pick(Math.max(0, near))
      else moveTo(lineAt(r, L.s3, L.mid, L.midY))
    },
    // away from a card, to where the visitor was before it
    close() {
      const r = sel === null ? 0 : w.mid(sel)
      const back = from
      drop()
      moveTo(back === 1 ? homeAt() : lineAt(r, L.s2, L.mid, L.midY))
    },
    drop,
    wake,
    resize() {
      lay()
      if (!L) return
      fly = null
      if (sel !== null) {
        const keep = { i: sel, k: knot }
        pick(keep.i, { project: keep.k, quiet: true })
        Object.assign(view, fly ? fly.to : view)
        fly = null
      } else if (level > 1) Object.assign(view, bound(lineAt(n ? w.R * 0.62 : 0, L.s2, L.mid, L.midY)))
      else Object.assign(view, homeAt())
      setLevel()
      draw()
      wake()
    },
    stop() {
      dead = true
      clearTimeout(rest)
      clearTimeout(idle)
      cancelAnimationFrame(frame)
      stage.removeEventListener('pointerdown', down)
      stage.removeEventListener('pointermove', moving)
      stage.removeEventListener('pointerup', up)
      stage.removeEventListener('pointercancel', up)
      stage.removeEventListener('pointerleave', leave)
      stage.removeEventListener('focusin', focused)
      stage.removeEventListener('focusout', wake)
      root.removeEventListener('wheel', wheel)
    },
  }
  return api
}
