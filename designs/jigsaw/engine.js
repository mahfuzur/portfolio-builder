// The hands: camera, dragging, fitting and finishing. It moves elements directly and tells the page
// only about things that change what is shown (a piece held, a cluster complete, everything joined).

import { PAD } from './cut'
import { sectionOf } from './plan'

const FIT = 14 // px: how near a true neighbour a dropped piece has to be
const TILT = 12 // px more when that neighbour still lies askew, because no edge lines up with it
const SEAT = 80 // ms: the last few pixels
const same = (a, b) => a.rot === 0 && b.rot === 0 && Math.abs(a.x - b.x) < 0.5 && Math.abs(a.y - b.y) < 0.5
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

export function createEngine(plan, { still, done: before = [], intro = true }) {
  const at = new Map() // piece id -> { x, y, rot } away from its place in the finished picture
  const els = new Map()
  const done = new Map() // cluster id -> offsets of its parts
  const cluster = new Map(plan.all.map((c) => [c.id, c]))
  const of = (id) => plan.all[plan.byId.get(id).c]
  let view = null
  let plane = null
  let tell = () => {}
  let safe = { l: 0, t: 0, r: 0, b: 0 }
  let cam = { x: 0, y: 0, z: 1 }
  let raf = 0
  let held = null
  let closed = false
  let back = false
  let topmost = 10
  let calm = 0
  const timers = new Set()
  const later = (fn, ms) => {
    const t = setTimeout(() => {
      timers.delete(t)
      fn()
    }, ms)
    timers.add(t)
  }

  const spot = (c, p = 0) => plan.spots.get(c.id)[p]
  const strew = () => {
    for (const [id, l] of plan.loose) at.set(id, { ...l })
    for (const c of plan.all) {
      if (c.id !== 'starter' && !c.ready && !before.includes(c.id)) continue
      if (c.id === 'starter' && intro) continue
      done.set(c.id, c.parts.map((_, p) => ({ ...spot(c, p) })))
    }
    const s = plan.all[0]
    s.parts[0].pieces.forEach((id) => at.set(id, { ...spot(s), rot: 0 }))
  }
  strew()
  // the last piece of the starter block, still in the air
  const lastPiece = plan.all[0].parts[0].pieces[plan.big ? 13 : plan.phone ? 3 : 7]
  if (intro) {
    const o = spot(plan.all[0])
    at.set(lastPiece, plan.phone ? { x: o.x + 20, y: o.y - 34, rot: 9 } : { x: o.x + 52, y: o.y - 44, rot: 13 })
  }

  const snap = () => ({
    held,
    done: new Map(done),
    seated: new Set([...at].filter(([id, a]) => a.rot === 0 && same(a, { ...target(id), rot: 0 })).map(([id]) => id)),
    ghost: held ? target(held) : null,
    closed,
    back,
    z: cam.z,
  })
  const say = (message, extra) => tell({ ...snap(), message, ...extra })

  /* ---------- pieces ---------- */
  const css = (id, a = at.get(id)) => {
    const q = plan.byId.get(id)
    return `translate(${q.x + a.x - PAD}px, ${q.y + a.y - PAD}px) rotate(${a.rot}deg)`
  }
  const put = (id) => {
    const el = els.get(id)
    if (el) el.style.transform = css(id)
  }
  // Travel, if it has far to go, then the last pixels and the turn to true in 80ms, one pixel over.
  function move(id, to, wait = 0) {
    const from = at.get(id)
    at.set(id, to)
    put(id)
    const el = els.get(id)
    if (!el || still()) return 0
    const dx = from.x - to.x
    const dy = from.y - to.y
    const far = Math.hypot(dx, dy)
    if (far < 0.3 && Math.abs(from.rot) < 0.3) return 0
    const ux = far ? dx / far : 0
    const uy = far ? dy / far : 0
    const near = Math.min(far, 9)
    const trip = far > 40 ? Math.min(300, 130 + far * 0.35) : 0
    const all = trip + SEAT
    const frames = [{ transform: css(id, from), offset: 0, easing: 'cubic-bezier(.3,.1,.5,1)' }]
    if (trip) frames.push({ transform: css(id, { x: to.x + ux * near, y: to.y + uy * near, rot: from.rot * 0.25 }), offset: trip / all, easing: 'ease-in' })
    frames.push({ transform: css(id, { x: to.x - ux, y: to.y - uy, rot: 0 }), offset: (trip + SEAT * 0.72) / all })
    frames.push({ transform: css(id, to), offset: 1 })
    el.animate(frames, { duration: all, delay: wait, fill: 'backwards' })
    return all + wait
  }

  // everything joined to a piece, itself included
  function group(id) {
    const out = new Set([id])
    if (at.get(id).rot !== 0) return out
    const todo = [id]
    while (todo.length) {
      const a = todo.pop()
      for (const n of plan.byId.get(a).next) {
        if (out.has(n) || !kin(a, n) || !same(at.get(a), at.get(n))) continue
        out.add(n)
        todo.push(n)
      }
    }
    return out
  }
  // pieces that may join: the same cluster, or the paragraph pieces and the starter block they belong to
  function kin(a, b) {
    const [p, q] = [plan.byId.get(a).c, plan.byId.get(b).c]
    if (p === q) return true
    const pair = [plan.all[p].id, plan.all[q].id]
    return pair.includes('starter') && pair.includes('about')
  }
  const fixed = (set) => [...set].some((id) => of(id).id === 'starter' || done.has(of(id).id))

  // where a piece belongs right now: with the largest joined part of its cluster, or on the cluster's spot
  function target(id) {
    const q = plan.byId.get(id)
    const c = plan.all[q.c]
    if (done.has(c.id)) return done.get(c.id)[q.p]
    if (plan.phone) return spot(c, q.p)
    let best = null
    let size = 1
    const seen = new Set()
    for (const other of c.parts[q.p].pieces) {
      if (seen.has(other)) continue
      const g = group(other)
      g.forEach((x) => seen.add(x))
      if (fixed(g) && !done.has(c.id)) return { ...spot(c, q.p) }
      if (g.size > size) {
        size = g.size
        best = at.get(other)
      }
    }
    return best ? { x: best.x, y: best.y } : { ...spot(c, q.p) }
  }

  function near(id, n) {
    const q = plan.byId.get(id)
    const b = plan.byId.get(n)
    const a = at.get(id)
    const o = at.get(n)
    const ex = a.x - o.x
    const ey = a.y - o.y
    let err = Math.hypot(ex, ey)
    if (o.rot) {
      // the neighbour lies askew: the gap beside it is turned with it
      const t = (o.rot * Math.PI) / 180
      const hx = q.x + q.w / 2 - b.x - b.w / 2
      const hy = q.y + q.h / 2 - b.y - b.h / 2
      const gx = b.x + b.w / 2 + o.x + hx * Math.cos(t) - hy * Math.sin(t)
      const gy = b.y + b.h / 2 + o.y + hx * Math.sin(t) + hy * Math.cos(t)
      err = Math.min(err, Math.hypot(q.x + q.w / 2 + a.x - gx, q.y + q.h / 2 + a.y - gy)) - TILT
    }
    return err
  }

  // after a drop: join to every true neighbour that is near enough
  function join(set) {
    let joined = false
    for (let pass = 0; pass < 12; pass++) {
      let best = null
      for (const id of set)
        for (const n of plan.byId.get(id).next) {
          if (set.has(n) || !kin(id, n)) continue
          if (of(n).id !== 'starter' && done.has(of(n).id)) continue
          const err = near(id, n)
          if (err <= FIT && (!best || err < best.err)) best = { err, id, n }
        }
      if (!best) break
      const o = at.get(best.n)
      const to = { x: o.x, y: o.y, rot: 0 }
      const theirs = group(best.n)
      if (o.rot) move(best.n, { ...to })
      for (const id of set) move(id, { ...to })
      theirs.forEach((x) => set.add(x))
      joined = true
    }
    return joined
  }

  const whole = (c) =>
    c.parts.every((p) => {
      const first = at.get(p.pieces[0])
      return p.pieces.every((id) => same(at.get(id), first))
    })

  function check(c, wait, by) {
    if (!whole(c) || done.has(c.id)) return false
    done.set(c.id, c.parts.map((p) => ({ x: at.get(p.pieces[0]).x, y: at.get(p.pieces[0]).y })))
    later(() => {
      const every = plan.all.every((x) => done.has(x.id))
      say(`${c.title} is complete.${every ? ' Every piece is in place.' : ''}`, { fresh: c.id, by })
      if (by === 'all' || c.id === 'starter') return
      if (plan.phone) look(c, true)
      else if (by === 'button') look(c)
    }, wait + 30)
    return true
  }

  function seat(id, by) {
    const c = of(id)
    if (done.has(c.id)) return
    const t = move(id, { ...target(id), rot: 0 })
    raise([id], true)
    if (held === id) held = null
    if (!check(c, t, by)) say('Fitted.')
  }

  function finish(cid, by, wait = 0) {
    const c = cluster.get(cid)
    if (!c || done.has(cid)) return 0
    held = null
    let end = wait
    let k = 0
    // decide first, move after: a target depends on where the others are
    const goals = c.parts.flatMap((p) => p.pieces.map((id) => [id, target(id)]))
    for (const [id, to] of goals) {
      if (same(at.get(id), { ...to, rot: 0 })) continue
      end = Math.max(end, move(id, { ...to, rot: 0 }, wait + k++ * 34))
    }
    check(c, end, by)
    return end
  }

  function finishAll() {
    const left = plan.all.filter((c) => !done.has(c.id))
    if (!left.length) return closeUp()
    if (!still()) stand()
    let end = 0
    left.forEach((c, i) => (end = Math.max(end, finish(c.id, 'all', still() ? 0 : 380 + i * 130))))
    later(closeUp, still() ? 60 : end + 420)
  }

  // the finished clusters slide together into one picture
  function closeUp() {
    if (closed || !plan.all.every((c) => done.has(c.id))) return
    const o = spot(plan.all[0])
    for (const c of plan.all) done.set(c.id, c.parts.map(() => ({ ...o })))
    closed = true
    back = true
    say('The whole picture is together.')
    look(null)
  }

  function breakUp() {
    done.clear()
    closed = false
    back = false
    held = null
    before = []
    intro = false
    strew()
    for (const id of els.keys()) put(id)
    say('Back in pieces.')
    home()
  }

  function raise(ids, low) {
    if (!low) topmost++
    for (const id of ids) {
      const el = els.get(id)
      if (el) el.style.zIndex = low ? 3 : topmost
    }
  }

  function hold(id) {
    held = held === id ? null : id
    if (held) raise([held])
    say(held ? 'Picked up. Now choose its gap.' : 'Put down.')
  }

  /* ---------- camera ---------- */
  const size = () => ({ w: view.clientWidth, h: view.clientHeight })
  function draw() {
    const { w, h } = size()
    const cx = safe.l + (w - safe.l - safe.r) / 2
    const cy = safe.t + (h - safe.t - safe.b) / 2
    plane.style.transform = `translate(${cx - cam.x * cam.z}px, ${cy - cam.y * cam.z}px) scale(${cam.z})`
  }
  // never past the edge of the table
  function bound(c) {
    const { w, h } = size()
    const b = plan.table
    const z = clamp(c.z, minZ(), 1.6)
    const cx = safe.l + (w - safe.l - safe.r) / 2
    const cy = safe.t + (h - safe.t - safe.b) / 2
    const lim = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : clamp(v, lo, hi))
    return { z, x: lim(c.x, b.x + cx / z, b.x + b.w - (w - cx) / z), y: lim(c.y, b.y + cy / z, b.y + b.h - (h - cy) / z) }
  }
  const minZ = () => {
    const { w, h } = size()
    return Math.max(w / plan.table.w, h / plan.table.h, 0.12)
  }
  function crisp() {
    clearTimeout(calm)
    calm = setTimeout(() => {
      if (!plane) return
      plane.style.willChange = ''
      plane.style.setProperty('--iz', String(Math.round(clamp(1 / cam.z, 1, plan.phone ? 2.2 : 1.5) * 100) / 100))
    }, 140)
  }
  function set(c) {
    cam = bound(c)
    plane.style.willChange = 'transform'
    draw()
    crisp()
  }
  function fly(to, ms = 520) {
    cancelAnimationFrame(raf)
    const goal = bound(to)
    if (still()) return set(goal)
    const from = { ...cam }
    let t0 = 0
    const step = (t) => {
      t0 ||= t
      const k = Math.min(1, (t - t0) / ms)
      const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2
      const z = from.z * (goal.z / from.z) ** e
      // keep the travel straight on screen while the scale changes
      const m = Math.abs(goal.z - from.z) < 1e-4 ? e : (1 / from.z - 1 / z) / (1 / from.z - 1 / goal.z)
      cam = { x: from.x + (goal.x - from.x) * m, y: from.y + (goal.y - from.y) * m, z }
      plane.style.willChange = 'transform'
      draw()
      if (k < 1) raf = requestAnimationFrame(step)
      else {
        cam = goal
        draw()
        crisp()
      }
    }
    raf = requestAnimationFrame(step)
  }
  function throwOn(vx, vy) {
    if (still() || Math.hypot(vx, vy) < 0.12) return
    let last = performance.now()
    const step = (t) => {
      const dt = Math.min(40, t - last)
      last = t
      const f = Math.exp(-dt / 190)
      vx *= f
      vy *= f
      const was = cam
      set({ ...cam, x: cam.x - (vx * dt) / cam.z, y: cam.y - (vy * dt) / cam.z })
      if (Math.hypot(vx, vy) > 0.02 && (was.x !== cam.x || was.y !== cam.y)) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
  }

  const room = () => {
    const { w, h } = size()
    return { w: w - safe.l - safe.r, h: h - safe.t - safe.b }
  }
  // the box a cluster takes up on the table now, with its loose pieces if it still has any
  function area(c, tight) {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
    const see = (x, y, w, h) => {
      x0 = Math.min(x0, x)
      y0 = Math.min(y0, y)
      x1 = Math.max(x1, x + w)
      y1 = Math.max(y1, y + h)
    }
    const offs = done.get(c.id) || c.parts.map((_, i) => spot(c, i))
    c.parts.forEach((p, i) => see(p.x + offs[i].x, p.y + offs[i].y, p.w, p.h))
    if (!done.has(c.id) && !tight)
      for (const id of c.parts.flatMap((p) => p.pieces)) {
        const q = plan.byId.get(id)
        const a = at.get(id)
        see(q.x + a.x, q.y + a.y, q.w, q.h)
      }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
  }
  function show(b, { most = 1, least = 0.8, edge = 46, over = 0 } = {}) {
    const r = room()
    const fit = Math.min((r.w - 2 * Math.min(edge, r.w * 0.06)) / b.w, (r.h - edge * 2 - over) / b.h)
    const z = clamp(fit, Math.max(least, minZ()), most)
    // what does not fit starts at its top and leading edge
    const x = b.w * z > r.w ? (plan.rtl ? b.x + b.w - r.w / 2 / z + 16 : b.x + r.w / 2 / z - 16) : b.x + b.w / 2
    const y = b.h * z > r.h - over ? b.y + r.h / 2 / z - (edge + over) / z : b.y + b.h / 2 - over / 2 / z
    fly({ x, y, z })
  }
  // look at one cluster, a section of clusters, or (null) the whole picture
  function look(what, read) {
    if (what === null) {
      const o = done.get('starter')?.[0] || spot(plan.all[0])
      return show({ x: o.x, y: o.y, w: plan.W, h: plan.H }, { most: 1, least: 0.1, edge: 30 })
    }
    back = false
    const list = Array.isArray(what) ? what : [what]
    const boxes = list.map((c) => area(c))
    const b = { x: Math.min(...boxes.map((r) => r.x)), y: Math.min(...boxes.map((r) => r.y)) }
    b.w = Math.max(...boxes.map((r) => r.x + r.w)) - b.x
    b.h = Math.max(...boxes.map((r) => r.y + r.h)) - b.y
    const open = list.some((c) => !done.has(c.id))
    if (plan.phone) {
      if (list.length > 1) return look(list.find((c) => !done.has(c.id)) || list[0])
      return show(b, open ? { most: 0.72, least: 0.5, edge: 14, over: 56 } : { most: 1, least: read ? 1 : 0.96, edge: 14 })
    }
    show(b, { over: open ? 60 : 0, least: 0.78 })
  }
  function section(sec) {
    const list = sectionOf(plan, sec)
    if (list.length) look(list)
    say('')
  }
  function home(now) {
    const s = plan.all[0]
    const a = area(s, true)
    const go = now ? set : fly
    back = false
    if (plan.phone) {
      const r = room()
      go({ x: a.x + a.w / 2, y: a.y - (s.row ? 98 : 26) + r.h / 2, z: 1 })
    } else {
      // with little on the table, lean towards the rest of it
      const few = plan.all.length < 4
      const z = few ? clamp((room().w - 40) / (plan.bounds.w - 500), 0.72, 1) : 1
      const spare = Math.max(0, (room().w / z - a.w) / 2 - 24)
      const off = plan.bounds.x + plan.bounds.w / 2 - a.x - a.w / 2
      go({ x: a.x + a.w / 2 + (Math.abs(off) > 200 ? clamp(off, -spare, spare) : 0), y: a.h * z > room().h - 40 ? a.y + (room().h / 2 - 34) / z : a.y + a.h / 2, z })
    }
  }
  function stand() {
    back = true
    if (closed) look(null)
    else show(plan.bounds, { least: 0.1, edge: 6 })
    say('')
  }
  function lean() {
    home()
    say('')
  }

  // keep a focused piece in sight
  function reveal(id) {
    const q = plan.byId.get(id)
    const a = at.get(id)
    const r = room()
    const x = q.x + a.x + q.w / 2
    const y = q.y + a.y + q.h / 2
    const mx = Math.max(0, r.w / 2 / cam.z - q.w * 0.6 - 30)
    const my = Math.max(0, r.h / 2 / cam.z - q.h * 0.6 - 60)
    const nx = clamp(cam.x, x - mx, x + mx)
    const ny = clamp(cam.y, y - my, y + my)
    if (nx !== cam.x || ny !== cam.y) fly({ x: nx, y: ny, z: cam.z }, 260)
  }

  // the same for a slip's button, or a link or button in a finished cluster
  function focused(e) {
    const el = e.target
    if (el.dataset.piece || el.dataset.panel || !el.matches(':focus-visible')) return
    const b = el.getBoundingClientRect()
    const { w, h } = size()
    const over = (lo, hi, from, to) => (lo < from ? lo - from : hi > to ? hi - to : 0)
    const dx = over(b.left, b.right, safe.l + 24, w - safe.r - 24)
    const dy = over(b.top, b.bottom, safe.t + 24, h - safe.b - 24)
    if (dx || dy) fly({ x: cam.x + dx / cam.z, y: cam.y + dy / cam.z, z: cam.z }, 260)
  }

  /* ---------- hands ---------- */
  const fingers = new Map()
  let act = null
  let pinch = null

  function down(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (e.target.closest('[data-ui]')) return
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (fingers.size === 2) {
      drop(true)
      const [p, q] = [...fingers.values()]
      pinch = { gap: Math.hypot(p.x - q.x, p.y - q.y), z: cam.z, cam, x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }
      return
    }
    cancelAnimationFrame(raf)
    const text = e.target.closest('[data-text]')
    if (text && e.pointerType === 'mouse') return // let the words be selected
    const el = e.target.closest('[data-piece]')
    const id = el?.dataset.piece
    const gap = e.target.closest('[data-gap]')?.dataset.gap
    act = { pid: e.pointerId, id, gap, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, t: e.timeStamp, vx: 0, vy: 0, moved: false, set: null, link: e.target.closest('a, button') }
    if (id && !plan.phone) {
      const g = group(id)
      if (!fixed(g)) {
        act.set = g
        act.from = new Map([...g].map((x) => [x, { ...at.get(x) }]))
      }
    }
  }

  function moveTo(e) {
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pinch && fingers.size === 2) {
      const [p, q] = [...fingers.values()]
      const { w, h } = size()
      const cx = safe.l + (w - safe.l - safe.r) / 2
      const cy = safe.t + (h - safe.t - safe.b) / 2
      const z = clamp((pinch.z * Math.hypot(p.x - q.x, p.y - q.y)) / pinch.gap, minZ(), 1.6)
      const wx = pinch.cam.x + (pinch.x - cx) / pinch.z
      const wy = pinch.cam.y + (pinch.y - cy) / pinch.z
      set({ x: wx - ((p.x + q.x) / 2 - cx) / z, y: wy - ((p.y + q.y) / 2 - cy) / z, z })
      return
    }
    if (!act || e.pointerId !== act.pid) return
    const dx = e.clientX - act.sx
    const dy = e.clientY - act.sy
    if (!act.moved) {
      if (Math.hypot(dx, dy) < 4) return
      act.moved = true
      view.setPointerCapture?.(e.pointerId)
      if (act.set) {
        raise(act.set)
        view.dataset.busy = 'piece'
        for (const id of act.set) {
          const el = els.get(id)
          if (el) el.dataset.lift = ''
        }
        if (held) {
          held = null
          say('')
        }
      } else view.dataset.busy = 'table'
    }
    if (act.set) {
      for (const id of act.set) {
        const f = act.from.get(id)
        at.set(id, { x: f.x + dx / cam.z, y: f.y + dy / cam.z, rot: f.rot })
        put(id)
      }
      glow()
    } else {
      const dt = Math.max(1, e.timeStamp - act.t)
      act.vx = act.vx * 0.6 + ((e.clientX - act.x) / dt) * 0.4
      act.vy = act.vy * 0.6 + ((e.clientY - act.y) / dt) * 0.4
      set({ ...cam, x: cam.x - (e.clientX - act.x) / cam.z, y: cam.y - (e.clientY - act.y) / cam.z })
    }
    act.x = e.clientX
    act.y = e.clientY
    act.t = e.timeStamp
  }

  // a true neighbour's cut edge brightens as the right piece comes near
  let lit = []
  function glow() {
    const now = []
    for (const id of act.set)
      for (const n of plan.byId.get(id).next) if (!act.set.has(n) && kin(id, n) && near(id, n) < 80) now.push(n)
    for (const n of lit) if (!now.includes(n)) delete els.get(n)?.dataset.near
    for (const n of now) {
      const el = els.get(n)
      if (el) el.dataset.near = ''
    }
    lit = now
  }

  function drop(quiet) {
    const a = act
    act = null
    if (view) delete view.dataset.busy
    for (const n of lit) delete els.get(n)?.dataset.near
    lit = []
    if (!a) return
    if (a.set && a.moved) {
      for (const id of a.set) delete els.get(id)?.dataset.lift
      const set = new Set(a.set)
      const c = of([...a.set][0])
      if (join(set)) {
        raise(set, true)
        if (!check(c, SEAT, 'hand')) say('Fitted.')
      } else say('')
      return
    }
    if (quiet) return
    if (a.moved) return throwOn(a.vx, a.vy)
    if (a.link) return
    if (a.gap) {
      if (held && a.gap !== held) return miss()
      if (held) seat(held, 'tap')
      return
    }
    if (a.id && !fixed(group(a.id))) return hold(a.id)
    if (held) hold(held)
  }
  // not that gap: the piece shakes its head and its own gap shows itself
  function miss() {
    const el = els.get(held)
    if (el && !still()) {
      const t = css(held)
      el.animate([{ transform: t }, { transform: `${t} translateX(7px)` }, { transform: `${t} translateX(-7px)` }, { transform: t }], { duration: 220 })
    }
    say('Not that gap. The outlined one is its place.', { hint: true })
  }

  function up(e) {
    fingers.delete(e.pointerId)
    if (pinch) {
      if (fingers.size < 2) pinch = null
      return
    }
    if (act && e.pointerId === act.pid) {
      if (e.timeStamp - act.t > 90) act.vx = act.vy = 0
      const moved = act.moved
      drop(e.type === 'pointercancel')
      if (moved) {
        const stop = (ev) => {
          ev.stopPropagation()
          ev.preventDefault()
        }
        view.addEventListener('click', stop, { capture: true, once: true })
        setTimeout(() => view?.removeEventListener('click', stop, { capture: true }), 0)
      }
    }
  }
  function wheel(e) {
    const box = e.target.closest('[data-scroll]')
    if (box && box.scrollHeight > box.clientHeight + 1) return
    e.preventDefault()
    cancelAnimationFrame(raf)
    if (e.ctrlKey) {
      const { w, h } = size()
      const cx = safe.l + (w - safe.l - safe.r) / 2
      const cy = safe.t + (h - safe.t - safe.b) / 2
      const px = e.clientX - cx
      const py = e.clientY - cy
      const z = clamp(cam.z * Math.exp(-e.deltaY * 0.01), minZ(), 1.6)
      return set({ x: cam.x + px / cam.z - px / z, y: cam.y + py / cam.z - py / z, z })
    }
    const k = e.deltaMode === 1 ? 18 : 1
    set({ ...cam, x: cam.x + (e.deltaX * k) / cam.z, y: cam.y + (e.deltaY * k) / cam.z })
  }
  function keys(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return
    if (e.target.closest?.('dialog, input, textarea')) return
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (d) {
      e.preventDefault()
      const g = 170 / cam.z
      return fly({ x: cam.x + d[0] * g, y: cam.y + d[1] * g, z: cam.z }, 200)
    }
    if (e.key === 'Escape' && held) hold(held)
  }

  return {
    snap,
    css,
    seat,
    finish: (id) => finish(id, 'button'),
    finishAll,
    breakUp,
    closeUp,
    section,
    stand,
    lean,
    home,
    hold,
    reveal,
    // the next piece of the same cluster still lying loose, for the keyboard
    after(id) {
      const c = of(id)
      const own = c.parts.flatMap((p) => p.pieces)
      const from = own.indexOf(id)
      const rest = [...own.slice(from + 1), ...own.slice(0, from)]
      return done.has(c.id) ? null : rest.find((x) => !same(at.get(x), { ...target(x), rot: 0 })) || null
    },
    setSafe(s) {
      safe = s
      if (plane) set(cam)
    },
    ref: (id) => (el) => {
      if (el) {
        els.set(id, el)
        put(id)
      } else els.delete(id)
    },
    start(v, p, on) {
      view = v
      plane = p
      tell = on
      home(true)
      view.addEventListener('pointerdown', down)
      view.addEventListener('pointermove', moveTo)
      view.addEventListener('pointerup', up)
      view.addEventListener('pointercancel', up)
      view.addEventListener('wheel', wheel, { passive: false })
      view.addEventListener('focusin', focused)
      window.addEventListener('keydown', keys)
      const resized = () => set(cam)
      window.addEventListener('resize', resized)
      if (!done.has('starter')) {
        // the authored moment: the last piece drops in and completes the name
        const quick = still()
        later(() => {
          raise([lastPiece])
          const t = move(lastPiece, { ...spot(plan.all[0]), rot: 0 })
          check(plan.all[0], t + 120, 'intro')
        }, quick ? 0 : 1100)
      } else crisp()
      return () => {
        view.removeEventListener('pointerdown', down)
        view.removeEventListener('pointermove', moveTo)
        view.removeEventListener('pointerup', up)
        view.removeEventListener('pointercancel', up)
        view.removeEventListener('wheel', wheel)
        view.removeEventListener('focusin', focused)
        window.removeEventListener('keydown', keys)
        window.removeEventListener('resize', resized)
        cancelAnimationFrame(raf)
        clearTimeout(calm)
        timers.forEach(clearTimeout)
        timers.clear()
        tell = () => {}
      }
    },
  }
}
