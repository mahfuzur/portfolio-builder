// The bowl on its cloth: draws it, lets shards be dragged, and runs the gold. Nothing is drawn while nothing moves.
import { BAND, FOOT, RIM, inside } from './geometry'
import { cutShard, drawGold, glaze, goldTones, linen, ribbon, sheet, writeBand, writeLabels } from './paint'
import { scatter } from './scatter'

const RUN = 600 // the gold runs along a seam
const FLARE = 1100 // and settles
const LOW = 0.2 // the steady glow
const FULL = 0.5 // and without motion, where it does not flare first
const ease = (t) => 1 - (1 - t) ** 3
const both = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const clamp = (t) => Math.max(0, Math.min(1, t))

// stage takes the pointer; cloth and main are the canvases below and above. on: { placed(id), choose(id) }
export function makeBowl({ stage, cloth, main, m, g, fonts, on }) {
  const c1 = cloth.getContext('2d')
  const c2 = main.getContext('2d')
  if (!c1 || !c2) return null
  const { colors } = m
  const tonesOf = goldTones(colors)
  const ribs = Object.fromEntries(g.edges.filter((e) => e.b && e.kind !== 'rim').map((e) => [e.id, ribbon(e, m.name)]))
  const bySize = [...g.order].sort((a, b) => g.shards[b].area - g.shards[a].area) // small ones lie on top
  const pieces = Object.fromEntries(bySize.map((id, z) => [id, { id, shard: g.shards[id], x: 0, y: 0, r: 0, s: 1, home: false, z, lift: 0 }]))
  const gold = {} // edge id -> when its gold began to run
  const settled = new Set()
  const seamOf = {}
  g.seams.forEach((s) => s.edges.forEach((e) => (seamOf[e] = s.id)))

  let view = null // { w, h, k, cx, cy, dpr, tray }
  let sprites = {}
  let goldSheet = null
  let poses = {}
  let moves = []
  let finale = 0
  let chosen = null
  let lit = null // { seam, t0 }
  let focus = null
  let hover = null
  let drag = null
  let frame = 0
  let top = 100
  let calm = false
  let gone = false
  let timers = []

  const now = () => performance.now()
  const low = () => (calm ? FULL : LOW)
  const wake = () => {
    if (!frame && !gone) frame = requestAnimationFrame(tick)
  }

  // ---- size
  function resize(v) {
    const old = view
    view = v
    const { dpr } = v
    for (const [c, { w, h }] of [[cloth, v.cloth], [main, v]]) {
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
        c.width = Math.round(w * dpr)
        c.height = Math.round(h * dpr)
      }
    }
    linen(c1, cloth.width, cloth.height, dpr, colors.cloth)
    outline()
    if (!old || Math.abs(old.k * old.dpr - v.k * dpr) > 0.004 || old.small !== v.small) paint()
    poses = v.tray ? {} : scatter(g, v.room, v.keep, v.first, m.name)
    // loose shards lie on the cloth, or in the tray when there is one
    for (const p of Object.values(pieces)) {
      if (p.home || p.going) continue
      p.away = v.tray
      Object.assign(p, v.tray ? { x: 0, y: 0, r: 0, s: 1 } : { ...poses[p.id], s: 1 })
    }
    settledGold()
    wake()
  }

  // where the bowl goes: its outline and its cracks, faint, on the cloth
  function outline() {
    const { k, cx, cy, dpr } = view
    c1.save()
    c1.setTransform(k * dpr, 0, 0, k * dpr, (view.cloth.x + cx) * dpr, (view.cloth.y + cy) * dpr)
    const press = c1.createRadialGradient(0, 0, RIM * 0.55, 0, 0, RIM * 1.04)
    press.addColorStop(0, 'rgba(0,0,0,0.20)')
    press.addColorStop(0.92, 'rgba(0,0,0,0.30)')
    press.addColorStop(1, 'rgba(0,0,0,0)')
    c1.fillStyle = press
    c1.beginPath()
    c1.arc(0, 0, RIM * 1.04, 0, 7)
    c1.fill()
    c1.strokeStyle = colors.text
    c1.lineCap = 'round'
    c1.lineWidth = 2.6
    c1.globalAlpha = 0.34
    c1.setLineDash([9, 11])
    c1.beginPath()
    c1.arc(0, 0, RIM, 0, 7)
    c1.stroke()
    c1.globalAlpha = 0.13
    c1.lineWidth = 2
    for (const id of Object.keys(ribs)) {
      c1.beginPath()
      ribs[id].edge.pts.forEach(([x, y], i) => c1[i ? 'lineTo' : 'moveTo'](x, y))
      c1.stroke()
    }
    c1.restore()
  }

  function paint() {
    const k = Math.min(view.k * view.dpr, 1.05)
    const px = 1 / view.k
    const tex = glaze(k, colors, true, m.name)
    writeLabels(tex.ctx, m, g, px, fonts, view.small)
    writeBand(tex.ctx, m, px, fonts, view.small, colors.text)
    sprites = {}
    for (const id of g.order) sprites[id] = cutShard(g.shards[id], g.edges.filter((e) => ribs[e.id] && (e.a === id || e.b === id)), tex, k)
    const loops = g.order.length ? [g.footLoop] : [g.rimLoop]
    const xs = loops[0].map((p) => p[0])
    const ys = loops[0].map((p) => p[1])
    sprites.foot = cutShard(
      { kind: 'foot', loops, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] },
      g.edges.filter((e) => ribs[e.id] && (e.a === 'foot' || e.b === 'foot')),
      tex,
      k
    )
  }

  // seams that no longer change are kept in one picture
  function settledGold() {
    goldSheet ||= sheet(1, 1)
    goldSheet.width = main.width
    goldSheet.height = main.height
    const c = goldSheet.getContext('2d')
    base(c)
    for (const id of settled) drawGold(c, ribs[id], 1, low(), tonesOf(low()), colors)
  }
  const base = (c) => c.setTransform(view.k * view.dpr, 0, 0, view.k * view.dpr, view.cx * view.dpr, view.cy * view.dpr)

  // ---- one frame
  const spriteAt = (p) => {
    const s = sprites[p.id]
    const [x, y] = p.shard.c
    c2.translate(x + p.x, y + p.y)
    c2.rotate(p.r)
    c2.scale(p.s, p.s)
    c2.translate(-x, -y)
    return s
  }
  const shadow = (p, dx, dy, a) => {
    c2.save()
    c2.globalAlpha = a
    c2.translate(dx, dy)
    const s = p.shard ? spriteAt(p) : sprites.foot
    c2.drawImage(s.shade, s.x - s.soft, s.y - s.soft, s.w + s.soft * 2, s.h + s.soft * 2)
    c2.restore()
  }
  const ring = (p, color, width) => {
    c2.save()
    const s = spriteAt(p)
    c2.lineWidth = width / view.k
    c2.strokeStyle = color
    c2.lineJoin = 'round'
    c2.stroke(s.path)
    c2.restore()
  }

  function brightness(id, t) {
    let b = low()
    if (gold[id]) {
      const since = t - gold[id]
      if (since < RUN) b = 0.35 + 0.65 * (since / RUN)
      else if (since < RUN + FLARE) b = low() + (1 - low()) * (1 - ease((since - RUN) / FLARE))
    }
    if (finale) {
      // each seam in turn round the bowl, then all of them for a breath
      const since = t - finale
      const mine = since - (ribs[id].angle / (Math.PI * 2)) * 1500
      if (mine > 0) b = Math.max(b, mine < 200 ? mine / 200 : Math.max(0.42, 1 - (mine - 200) / 700))
      if (since > 1900) b = Math.max(b, since < 2300 ? 0.42 + (0.58 * (since - 1900)) / 400 : since < 3500 ? 1 : low() + (1 - low()) * (1 - clamp((since - 3500) / 1500)))
    }
    if (lit && seamOf[id] === lit.seam) b = Math.max(b, calm ? 0.72 : 0.72 * clamp((t - lit.t0) / 250))
    return b
  }

  function tick() {
    frame = 0
    if (!view || gone) return
    const t = now()
    let more = false

    moves = moves.filter((v) => {
      const f = clamp((t - v.t0) / v.ms)
      const e = both(f)
      const p = v.p
      for (const key of ['x', 'y', 'r', 's']) p[key] = v.from[key] + (v.to[key] - v.from[key]) * e
      p.lift = Math.sin(Math.PI * f) * v.up
      if (f < 1) return true
      p.lift = 0
      v.done?.()
      return false
    })
    if (moves.length) more = true

    c2.setTransform(1, 0, 0, 1, 0, 0)
    c2.clearRect(0, 0, main.width, main.height)
    base(c2)
    const list = Object.values(pieces)
    const seated = list.filter((p) => p.home)
    const loose = list.filter((p) => !p.home && !p.away).sort((a, b) => a.z - b.z)
    const lay = (p) => {
      const up = 7 + p.lift * 22
      shadow(p, up * 0.8, up * 1.25, 0.72 - p.lift * 0.22)
      c2.save()
      const s = spriteAt(p)
      c2.drawImage(s.face, s.x, s.y, s.w, s.h)
      c2.restore()
    }
    // a body in one piece lies round the foot and what is joined to it, never over the name
    loose.filter((p) => p.shard.hollow).forEach(lay)
    // one light, upper left: every shadow falls the same way
    const f = sprites.foot
    shadow({}, 9, 14, 0.62)
    for (const p of seated) shadow(p, 10, 16, 0.62)
    c2.drawImage(f.face, f.x, f.y, f.w, f.h)
    for (const p of seated) {
      const s = sprites[p.id]
      c2.drawImage(s.face, s.x, s.y, s.w, s.h)
    }
    if (settled.size) {
      c2.save()
      c2.setTransform(1, 0, 0, 1, 0, 0)
      c2.drawImage(goldSheet, 0, 0)
      c2.restore()
    }
    let fixed = false
    for (const id of Object.keys(gold)) {
      const since = t - gold[id]
      const b = brightness(id, t)
      const still = since > RUN + FLARE && !finale
      if (settled.has(id) && b <= low() + 0.001) continue
      if (since < 0) {
        more = true
        continue
      }
      drawGold(c2, ribs[id], calm ? 1 : both(clamp(since / RUN)), b, tonesOf(b), colors)
      if (still && !settled.has(id)) {
        settled.add(id)
        fixed = true
      }
      if (!still) more = true
    }
    if (fixed) {
      settledGold()
      more = true
    }
    if (finale && t - finale > 5100) finale = 0
    if (lit && t - lit.t0 < 260) more = true

    loose.filter((p) => !p.shard.hollow).forEach(lay)
    if (drag?.moved) {
      // its place, while it is in the hand
      const p = drag.p
      c2.save()
      c2.globalAlpha = 0.75
      c2.lineWidth = 1.6 / view.k
      c2.setLineDash([8, 8])
      c2.strokeStyle = colors.goldLight
      c2.stroke(sprites[p.id].path)
      c2.restore()
    }
    const mark = pieces[g.shardOf[chosen] || chosen]
    if (mark && mark.home && !focus) ring(mark, 'rgba(255,248,224,0.9)', 1.6)
    if (hover && pieces[hover] && !drag?.moved) ring(pieces[hover], 'rgba(255,248,224,0.62)', 1.4)
    if (focus && pieces[focus] && !pieces[focus].away) ring(pieces[focus], colors.goldLight, 3)
    if (more) wake()
  }

  // ---- joining
  const isHome = (id) => id === 'foot' || pieces[id]?.home
  function seated(p) {
    p.home = true
    p.away = false
    Object.assign(p, { x: 0, y: 0, r: 0, s: 1, lift: 0 })
    const t = now()
    for (const id of Object.keys(ribs)) {
      const e = ribs[id].edge
      if (gold[id] || (e.a !== p.id && e.b !== p.id) || !isHome(e.a) || !isHome(e.b)) continue
      gold[id] = calm ? t - RUN - FLARE - 1 : t
    }
    on.placed(p.id)
    if (!calm && g.order.length && g.order.every((id) => pieces[id].home)) finale = t + RUN + 350
    wake()
  }
  function send(id, wait = 0, from) {
    const p = pieces[g.shardOf[id]]
    if (!p || p.home || p.going) return
    if (from) Object.assign(p, from)
    p.away = false
    if (calm) return seated(p)
    p.going = true
    p.z = ++top
    const far = Math.hypot(p.x, p.y)
    moves.push({ p, t0: now() + wait, ms: 380 + Math.min(420, far * 0.5), up: 0.7, from: { x: p.x, y: p.y, r: p.r, s: p.s }, to: { x: 0, y: 0, r: 0, s: 1 }, done: () => { p.going = false; seated(p) } })
    wake()
  }

  // ---- the hand
  const units = (e) => {
    const box = stage.getBoundingClientRect()
    return [(e.clientX - box.left - view.cx) / view.k, (e.clientY - box.top - view.cy) / view.k]
  }
  const over = (p, x, y, slack = 0) => {
    const [cx, cy] = p.shard.c
    const [dx, dy] = [x - cx - p.x, y - cy - p.y]
    const [cos, sin] = [Math.cos(-p.r), Math.sin(-p.r)]
    const [lx, ly] = [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos]
    if (inside(p.shard.loops, lx, ly)) return true
    return slack > 0 && Math.hypot(dx, dy) < slack
  }
  function looseAt(x, y, slack) {
    const list = Object.values(pieces).filter((p) => !p.home && !p.going && !p.away).sort((a, b) => b.z - a.z)
    return list.find((p) => over(p, x, y)) || list.find((p) => p.shard.kind === 'chip' && over(p, x, y, slack))
  }
  // what lies under the pointer: a seam that can be read, a word on the band, the foot, or a shard
  function whatAt(x, y) {
    let near = 13 / view.k
    let hit = null
    for (const s of g.seams) {
      if (!isHome(s.a) || !isHome(s.b)) continue
      for (const id of s.edges) for (const [px, py] of ribs[id].edge.pts) {
        const d = Math.hypot(px - x, py - y)
        if (d < near) [near, hit] = [d, s.id]
      }
    }
    if (hit) return hit
    const r = Math.hypot(x, y)
    if (r > RIM) return null
    if (!g.order.length || r < FOOT) return 'foot'
    const p = Object.values(pieces).find((q) => q.home && over(q, x, y))
    if (p && r > BAND[0] && r < BAND[1] && m.words.length) return 'skills'
    return p ? p.id : null
  }

  const down = (e) => {
    if (!view || e.button > 0 || drag) return
    const [x, y] = units(e)
    const p = view.tray ? null : looseAt(x, y, 24 / view.k)
    drag = { p, x, y, px: p?.x, py: p?.y, pr: p?.r, moved: false, pointer: e.pointerId, near: false }
    if (p) p.z = ++top
  }
  const move = (e) => {
    if (!view) return
    const [x, y] = units(e)
    if (!drag) {
      if (e.pointerType !== 'mouse') return
      const id = (view.tray ? null : looseAt(x, y, 24 / view.k)?.id) || whatAt(x, y)
      const cursor = id ? (pieces[id] && !pieces[id].home ? 'grab' : 'pointer') : ''
      if (stage.style.cursor !== cursor) stage.style.cursor = cursor
      const next = pieces[id] ? id : null
      if (next !== hover) {
        hover = next
        wake()
      }
      return
    }
    if (drag.pointer !== e.pointerId || !drag.p) return
    if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) * view.k > 5) {
      drag.moved = true
      drag.p.lift = 1
      stage.style.cursor = 'grabbing'
      try {
        stage.setPointerCapture(e.pointerId)
      } catch {}
    }
    if (!drag.moved) return
    const p = drag.p
    p.x = drag.px + x - drag.x
    p.y = drag.py + y - drag.y
    const d = Math.hypot(p.x, p.y)
    // near its place it turns the right way round
    p.r = drag.pr * clamp((d - 55) / 110)
    if (d < 30) {
      drag = null
      p.lift = 0
      stage.style.cursor = ''
      send(p.id)
      on.choose(p.id)
    }
    wake()
  }
  const up = (e) => {
    if (!drag || drag.pointer !== e.pointerId) return
    const was = drag
    drag = null
    stage.style.cursor = ''
    if (was.p) {
      const p = was.p
      p.lift = 0
      if (e.type === 'pointercancel') return wake()
      if (was.moved && Math.hypot(p.x, p.y) > 85) return wake() // left where it was put down
      send(p.id)
      on.choose(p.id)
      return wake()
    }
    if (e.type === 'pointercancel') return
    const [x, y] = units(e)
    if (Math.hypot(x - was.x, y - was.y) * view.k > 10) return
    const id = whatAt(x, y)
    if (id) on.choose(id)
  }
  const leave = () => {
    if (hover) {
      hover = null
      wake()
    }
  }
  stage.addEventListener('pointerdown', down)
  stage.addEventListener('pointermove', move)
  stage.addEventListener('pointerup', up)
  stage.addEventListener('pointercancel', up)
  stage.addEventListener('pointerleave', leave)

  return {
    resize,
    send,
    calm(v) {
      calm = v
      if (view) settledGold()
      wake()
    },
    // lay the shards out: at once when it opens, or sliding apart when asked for later
    apart(slide) {
      moves = []
      timers.forEach(clearTimeout)
      for (const id of Object.keys(gold)) delete gold[id]
      settled.clear()
      finale = 0
      lit = null
      for (const p of Object.values(pieces)) {
        p.z = bySize.indexOf(p.id)
        p.home = false
        p.going = false
        const to = view.tray ? { x: 0, y: 0, r: 0, s: 1 } : { ...poses[p.id], s: 1 }
        if (view.tray) p.away = true
        if (slide && !calm && !view.tray) moves.push({ p, t0: now(), ms: 700, up: 0.5, from: { x: 0, y: 0, r: 0, s: 1 }, to })
        else Object.assign(p, to)
      }
      settledGold()
      wake()
    },
    // everything home, one after another
    mend(from) {
      const left = g.order.filter((id) => !pieces[id].home && !pieces[id].going)
      const gap = Math.min(170, 2200 / Math.max(1, left.length))
      left.forEach((id, i) => send(id, i * gap, from?.(id)))
    },
    whole() {
      const was = calm
      calm = true
      g.order.forEach((id) => !pieces[id].home && seated(pieces[id]))
      calm = was
    },
    later: (fn, ms) => timers.push(setTimeout(fn, ms)),
    choose(id) {
      if (id === chosen) return
      chosen = id
      lit = id && id[0] === 's' && g.seams.some((s) => s.id === id) ? { seam: id, t0: now() } : null
      wake()
    },
    focus(id) {
      focus = id ? g.shardOf[id] || null : null
      wake()
    },
    // a small picture of a shard for the tray
    thumb(canvas, id, size) {
      const s = sprites[id]
      if (!s) return
      const dpr = view.dpr
      canvas.width = canvas.height = size * dpr
      const c = canvas.getContext('2d')
      const k = (size * dpr - 4 * dpr) / Math.max(s.w, s.h)
      c.imageSmoothingQuality = 'high'
      c.translate((size * dpr) / 2, (size * dpr) / 2)
      c.drawImage(s.face, (-s.w * k) / 2, (-s.h * k) / 2, s.w * k, s.h * k)
      return k / dpr / view.k
    },
    stop() {
      gone = true
      cancelAnimationFrame(frame)
      timers.forEach(clearTimeout)
      stage.removeEventListener('pointerdown', down)
      stage.removeEventListener('pointermove', move)
      stage.removeEventListener('pointerup', up)
      stage.removeEventListener('pointercancel', up)
      stage.removeEventListener('pointerleave', leave)
      for (const c of [cloth, main, goldSheet]) if (c) c.width = c.height = 0
      sprites = {}
    },
  }
}
