// The travelling: drag, glide, arrow keys, and everything that depends on where the view is.
// The sheet sits in an ordinary scroll box, so touch, trackpad and wheel are the browser's own.

const GLIDE = 7 // how quickly a thrown sheet slows, per second
const STEP = 150

const away = (r, x, y) => Math.hypot(Math.max(r.x - x, 0, x - r.x - r.w), Math.max(r.y - y, 0, y - r.y - r.h))
const inside = (r, x, y) => Math.max(Math.abs(x - r.x - r.w / 2) / (r.w / 2), Math.abs(y - r.y - r.h / 2) / (r.h / 2))

// The point being looked at. Mid-sheet it is the middle of the window; towards an edge it leans
// that way, so that a piece in a corner can also be the nearest one.
const lean = (pos, win, all) => {
  const half = win / 2
  if (all <= win) return all / 2
  const before = Math.min(1, pos / half)
  const after = Math.min(1, (all - win - pos) / half)
  return pos + half * Math.min(before, 1) + half * (1 - Math.max(0, after))
}

export function travel({ view, plan, copy, piece, chart, frames, tools, still }) {
  const ids = Object.keys(plan.place)
  let raf = 0
  let tick = 0
  let goal = null // where a glide is heading
  let speed = null // or how fast a thrown sheet is moving
  let last = 0
  let held = null // the piece that was asked for by name
  const open = new Set(ids.filter((id) => piece(id)?.dataset.open))
  for (const id of open) for (const c of chart(id)) c.dataset.open = '1'
  const groups = copy.jobs.filter((j) => j.across.length).map((j) => ({ job: j.id, notes: j.across, ahead: null }))

  const limit = () => [Math.max(0, plan.W - view.clientWidth), Math.max(0, plan.H - view.clientHeight)]
  const clampTo = (x, y) => {
    const [mx, my] = limit()
    return [Math.min(mx, Math.max(0, x)), Math.min(my, Math.max(0, y))]
  }

  const uncover = (id) => {
    if (open.has(id)) return
    open.add(id)
    const el = piece(id)
    if (el) el.dataset.open = '1'
    for (const c of chart(id)) c.dataset.open = '1'
  }

  function look() {
    tick = 0
    const vw = view.clientWidth
    const vh = view.clientHeight
    const x = view.scrollLeft
    const y = view.scrollTop
    for (const el of frames()) {
      el.style.left = `${(x / plan.W) * 100}%`
      el.style.top = `${(y / plan.H) * 100}%`
      el.style.width = `${Math.min(1, vw / plan.W) * 100}%`
      el.style.height = `${Math.min(1, vh / plan.H) * 100}%`
    }
    const mid = [x + vw / 2, y + vh / 2]
    const eye = [lean(x, vw, plan.W), lean(y, vh, plan.H)]
    const near = Math.min(vw, vh) * 0.16
    for (const id of ids) {
      if (open.has(id)) continue
      const r = plan.place[id]
      if (id === held || away(r, ...mid) < near || away(r, ...eye) < near * 0.6) uncover(id)
    }
    for (const g of groups) {
      const all = [g.job, ...g.notes]
      const score = (id) => {
        if (id === held) return -1
        const r = plan.place[id]
        // the one already in front keeps its place until another is clearly nearer
        return away(r, ...eye) + inside(r, ...eye) * 60 - (id === g.ahead ? 14 : 0)
      }
      const ahead = all.reduce((a, b) => (score(b) < score(a) ? b : a))
      g.ahead = ahead
      const any = all.some((id) => open.has(id))
      for (const id of all) {
        const el = piece(id)
        if (!el) continue
        const back = any && (ahead === g.job ? id !== g.job : id === g.job)
        el.dataset.depth = back ? 'back' : 'front'
      }
    }
  }
  const see = () => {
    if (!tick) tick = requestAnimationFrame(look)
  }

  function run(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
    last = now
    let x = view.scrollLeft
    let y = view.scrollTop
    if (goal) {
      const f = 1 - Math.exp(-dt * 11)
      goal.x += (goal.tx - goal.x) * f
      goal.y += (goal.ty - goal.y) * f
      x = goal.x
      y = goal.y
      if (Math.hypot(goal.tx - x, goal.ty - y) < 0.6) {
        x = goal.tx
        y = goal.ty
        goal = null
      }
    } else if (speed) {
      speed.x += speed.vx * dt
      speed.y += speed.vy * dt
      const f = Math.exp(-dt * GLIDE)
      speed.vx *= f
      speed.vy *= f
      const [cx, cy] = clampTo(speed.x, speed.y)
      // a dead stop at the edge
      if (cx !== speed.x) speed.vx = 0
      if (cy !== speed.y) speed.vy = 0
      x = speed.x = cx
      y = speed.y = cy
      if (Math.hypot(speed.vx, speed.vy) < 12) speed = null
    }
    view.scrollLeft = x
    view.scrollTop = y
    raf = goal || speed ? requestAnimationFrame(run) : 0
  }
  const go = () => {
    if (raf) return
    last = performance.now()
    raf = requestAnimationFrame(run)
  }
  const halt = () => {
    goal = null
    speed = null
    cancelAnimationFrame(raf)
    raf = 0
  }

  function to(tx, ty, jump) {
    const [x, y] = clampTo(tx, ty)
    halt()
    if (jump || still()) {
      view.scrollLeft = x
      view.scrollTop = y
      look()
      return
    }
    goal = { x: view.scrollLeft, y: view.scrollTop, tx: x, ty: y }
    go()
  }

  // Brings a piece to the middle. One larger than the window is shown from its first corner.
  function centre(id, jump) {
    const r = plan.place[id]
    if (!r) return false
    held = id
    const vw = view.clientWidth
    const vh = view.clientHeight
    const edge = Math.min(vw, vh) * 0.05
    let x = r.w > vw - edge ? (copy.rtl ? r.x + r.w - vw + edge : r.x - edge) : r.x + r.w / 2 - vw / 2
    let y = r.h > vh - edge ? r.y - edge : r.y + r.h / 2 - vh / 2
    // step aside if its last corner would come to lie under the locator
    const [cx, cy] = clampTo(x, y)
    const t = tools()
    const dx = copy.rtl ? t.w - (r.x - cx) : r.x + r.w - cx - (vw - t.w)
    const dy = r.y + r.h - cy - (vh - t.h)
    if (dx > 0 && dy > 0) {
      const [mx, my] = limit()
      const spare = copy.rtl ? vw - (r.x + r.w - cx) - dx : r.x - cx - dx
      const aside = copy.rtl ? cx - dx : cx + dx
      if (spare > 8 && aside >= 0 && aside <= mx) x = aside
      else if (r.y - cy - dy > 8 && cy + dy <= my) y = cy + dy
    }
    to(x, y, jump)
    see()
    return true
  }

  // ---- hands on the sheet
  let grip = null
  let swallow = false
  let byKey = false
  const free = () => {
    held = null
  }
  const down = (e) => {
    byKey = false
    halt()
    if (e.pointerType === 'touch') return
    if (e.button !== 0) return
    swallow = false
    grip = { x: e.clientX, y: e.clientY, sx: view.scrollLeft, sy: view.scrollTop, moved: false, trail: [[performance.now(), e.clientX, e.clientY]] }
  }
  const move = (e) => {
    if (!grip || e.pointerType === 'touch') return
    const dx = e.clientX - grip.x
    const dy = e.clientY - grip.y
    if (!grip.moved && Math.hypot(dx, dy) < 5) return
    if (!grip.moved) {
      grip.moved = true
      free()
      view.dataset.held = '1'
    }
    view.scrollLeft = grip.sx - dx
    view.scrollTop = grip.sy - dy
    grip.trail.push([performance.now(), e.clientX, e.clientY])
    if (grip.trail.length > 6) grip.trail.shift()
  }
  const up = () => {
    if (!grip) return
    const g = grip
    grip = null
    delete view.dataset.held
    if (!g.moved) return
    swallow = true
    setTimeout(() => (swallow = false), 60)
    if (still()) return
    const a = g.trail[0]
    const b = g.trail[g.trail.length - 1]
    const dt = (b[0] - a[0]) / 1000
    if (dt <= 0.004 || performance.now() - b[0] > 70) return
    const cap = 3200
    speed = {
      x: view.scrollLeft,
      y: view.scrollTop,
      vx: Math.max(-cap, Math.min(cap, -(b[1] - a[1]) / dt)),
      vy: Math.max(-cap, Math.min(cap, -(b[2] - a[2]) / dt)),
    }
    go()
  }
  const noSelect = (e) => {
    if (!e.target.closest('a, button')) e.preventDefault()
  }
  const noGhost = (e) => e.preventDefault()
  const click = (e) => {
    if (swallow) {
      e.preventDefault()
      e.stopPropagation()
      swallow = false
      return
    }
    if (e.target.closest('a, button')) return
    // pressing a piece that is covered or pale asks for it
    const el = e.target.closest('[data-piece]')
    if (el && (el.dataset.depth === 'back' || !el.dataset.open)) centre(el.dataset.piece)
  }
  const wheel = () => {
    halt()
    free()
  }
  const touch = () => {
    halt()
    free()
  }
  const key = (e) => {
    if (e.key === 'Tab') byKey = true
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return
    const w = view.clientHeight * 0.8
    const by = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP], PageDown: [0, w], PageUp: [0, -w] }[e.key]
    if (!by && e.key !== 'Home' && e.key !== 'End') return
    e.preventDefault()
    free()
    if (e.key === 'Home') return to(copy.rtl ? plan.W : 0, 0)
    if (e.key === 'End') return to(copy.rtl ? 0 : plan.W, plan.H)
    const from = goal ? [goal.tx, goal.ty] : [view.scrollLeft, view.scrollTop]
    const [x, y] = clampTo(from[0] + by[0], from[1] + by[1])
    if (still()) return to(x, y)
    speed = null
    goal = { x: view.scrollLeft, y: view.scrollTop, tx: x, ty: y }
    go()
  }
  const focus = (e) => {
    if (!byKey) return
    const el = e.target.closest('[data-piece]')
    if (el && el === e.target) return centre(el.dataset.piece)
    if (!el) return
    // a link inside a piece: bring the link itself to the middle
    held = el.dataset.piece
    const a = e.target.getBoundingClientRect()
    const v = view.getBoundingClientRect()
    to(view.scrollLeft + a.left - v.left + a.width / 2 - view.clientWidth / 2, view.scrollTop + a.top - v.top + a.height / 2 - view.clientHeight / 2)
    see()
  }

  const on = [
    [view, 'scroll', see, { passive: true }],
    [view, 'pointerdown', down],
    [window, 'pointermove', move],
    [window, 'pointerup', up],
    [window, 'pointercancel', up],
    [window, 'blur', up],
    [view, 'mousedown', noSelect],
    [view, 'dragstart', noGhost],
    [view, 'click', click, true],
    [view, 'wheel', wheel, { passive: true }],
    [view, 'touchstart', touch, { passive: true }],
    [window, 'keydown', key],
    [view, 'focusin', focus],
  ]
  for (const [el, type, fn, opt] of on) el.addEventListener(type, fn, opt)
  look()

  return {
    centre,
    to,
    uncover,
    // for the locator: a point on the sheet, 0 to 1 each way
    aim(px, py, jump) {
      free()
      to(px * plan.W - view.clientWidth / 2, py * plan.H - view.clientHeight / 2, jump)
    },
    end() {
      halt()
      cancelAnimationFrame(tick)
      for (const [el, type, fn, opt] of on) el.removeEventListener(type, fn, opt)
    },
  }
}
