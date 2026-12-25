// Scrolling grows the tree. The page is one pinned screen; the distance scrolled decides how much wood there is.
import { toolX } from './Scene'
import { clamp, ease, grown, lerp, parts, seg } from './tree'

const BENCH = 170 // front edge of the bench, in units under the soil
const FULL = 0.25 // share of the screen's height scrolled after the wood is there until the last leaf and bud are too

export function startGrowing({ root, m, onStation }) {
  const { tree, stations, mirror } = m
  const $ = (q) => root.querySelector(q)
  const track = $('[data-track]')
  const scene = $('[data-scene]')
  const label = $('[data-label]')
  const thread = $('[data-thread]')
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const marks = new Map([...root.querySelectorAll('[data-k]')].map((n) => [n.dataset.k, n]))
  const at = stations.map((s) => ({ s, entry: $(`[data-entry="${s.id}"]`), tag: $(`[data-tag="${s.id}"]`), over: 0, G: 0, hold: 0, a: 0 }))
  const toolTags = [...root.querySelectorAll('[data-tool]')]
  const drawing = parts(tree, m.tones).map((p) => ({ ...p, was: null }))
  const full = grown(tree)

  let v = {} // the measured screen
  let y = null // where the drawing is, following the scroll
  let now = -1
  let rested = null
  let frame = 0
  let last = 0
  let shoot = calm ? 1 : 0
  const wires = {}
  root.dataset.live = ''
  root.toggleAttribute('data-calm', calm)

  // ---- the camera: close to the seedling at first, stepping back as the tree needs room
  const trunkAt = (i, p) => {
    let L = tree.L0
    for (let j = 0; j <= i; j++) {
      const to = at[j].s.trunk ?? (at[j].s.crown ? 1 : L)
      L = lerp(L, Math.max(L, to), j < i ? 1 : ease(seg(p, 0, 0.6)))
    }
    return L
  }
  const camera = (L) => {
    const e = calm ? 1 : 1 - Math.pow(1 - seg(L, tree.L0, 0.8), 1.7)
    const k = v.k0 * Math.pow(v.k1 / v.k0, e)
    return { e, k, x: v.w / 2 + (1 - e) * 16 * mirror * k + e * ((tree.left - tree.right) / 2) * k * v.center, y: lerp(v.y0, v.floor - BENCH * k, calm ? 1 : ease(seg(e, 0, 0.35))) }
  }
  const spot = (c, p) => ({ x: c.x + p.x * c.k, y: c.y + p.y * c.k })

  function measure() {
    const w = root.clientWidth
    const h = $('[data-stage]').clientHeight
    const beside = w >= 960 || (w > h * 1.15 && w >= 660)
    const phone = !beside && w < 600
    root.dataset.mode = beside ? 'beside' : 'under'
    root.toggleAttribute('data-phone', phone)
    const zone = beside ? h : Math.round(h * (phone ? 0.5 : 0.61))
    const reach = Math.max(tree.left, tree.right)
    const room = beside ? w / 2 - clamp(w * 0.26, 230, 350) : phone ? w / 2 - 22 : w / 2 - 16
    const foot = beside ? 30 : 0
    const k1 = Math.min((zone - foot - (beside ? 22 : 12)) / (BENCH - tree.top), room / reach, 1.45)
    v = {
      w,
      h,
      beside,
      phone,
      zone,
      k1,
      k0: Math.max(k1, beside ? Math.min(h * 0.00196, w / 560) : Math.min(w / 388, h * 0.0018)),
      y0: h * (beside ? 0.445 : phone ? 0.43 : 0.47),
      floor: zone - foot,
      center: beside ? 0 : 0.8,
    }
    // a low wide screen, such as a phone on its side: the tree is too small for worded tags
    root.toggleAttribute('data-tight', beside && k1 < 0.62)
    scene.style.width = `${scene.dataset.w}px`

    // the first sentence stands under the bench: lift the bench when it needs more room
    if (!calm) {
      const el = at[0].entry
      el.style.width = `${Math.min(w - 40, 720)}px`
      const need = el.firstElementChild.offsetHeight + (beside ? 34 : 36)
      v.y0 = clamp(h - need - BENCH * v.k0, h * 0.35, v.y0)
    }

    // where every entry opens
    const end = camera(1)
    at.forEach((o, i) => {
      const el = o.entry
      o.over = 0
      if (!el) return
      const st = el.style
      const inner = el.firstElementChild
      const intro = o.s.kind === 'intro'
      let left, top, width, most
      if (intro && !calm) {
        const under = v.y0 + BENCH * v.k0
        width = Math.min(w - 40, 720)
        left = (w - width) / 2
        top = under + (beside ? 18 : 24)
        most = h - top - 12
      } else if (beside) {
        const side = o.s.side || -mirror
        const half = (side < 0 ? tree.left : tree.right) * k1
        const outer = clamp(w * 0.022, 14, 40)
        const free = w / 2 - half - outer - 26
        width = Math.min(free, 400)
        left = side < 0 ? w / 2 - half - 26 - width : w / 2 + half + 26
        most = h - 40
        el.style.width = `${width}px`
        const c = calm ? end : camera(trunkAt(i, 1))
        const tall = Math.min(inner.offsetHeight, most)
        // on the side of the small pot an entry stops above its grass, when there is room
        const clear = m.pot && side === mirror ? spot(c, { x: 0, y: 40 }).y : h - 20
        top = clamp(spot(c, o.s.at || { x: 0, y: -200 }).y - tall * 0.42, 20, Math.max(20, clear - tall))
      } else if (phone) {
        width = w - 20
        left = 10
        top = zone + 12
        most = h - top - 10
      } else {
        width = Math.min(w - 48, 640)
        left = o.s.side < 0 ? 24 : w - 24 - width
        top = zone + 24
        most = h - top - 24
      }
      st.width = `${width}px`
      st.left = `${left}px`
      st.top = `${top}px`
      st.maxHeight = `${most}px`
      o.over = Math.max(0, inner.offsetHeight - most)
      o.box = { left, top, width, height: Math.min(inner.offsetHeight, most) }
      el.toggleAttribute('data-more', o.over > 1)
    })

    // how far to scroll for each: growing first, then room to read
    let a = 0
    at.forEach((o, i) => {
      o.a = a
      o.G = i === 0 ? 0 : h * (o.s.kind === 'work' && at.length > 14 ? 0.46 : 0.6)
      o.hold = (i === 0 ? h * 0.12 : i === at.length - 1 ? h * 0.1 : h * 0.42) + (o.over ? o.over + h * 0.16 : 0)
      a += o.G + o.hold
    })
    track.style.height = `${Math.ceil(a + h)}px`
    drawing.forEach((p) => (p.was = null))
  }

  // the place to stop at a station, counted from where its wood has grown: everything is there and no text has moved yet.
  // The first screen has nothing to wait for, and the last one ends sooner.
  const rest = (n) => (n === 0 ? 0 : n === at.length - 1 ? v.h * 0.08 : v.h * FULL)

  const stationAt = (pos) => {
    let i = 0
    while (i < at.length - 1 && pos >= at[i + 1].a + at[i + 1].G * 0.42) i++
    // with nothing to read at the very end, the entry before it stays open
    return at[i].entry ? i : i - 1
  }

  // ---- what has grown when the page has been scrolled this far
  function state(pos) {
    if (calm) return { ...full, limbs: full.limbs.map((l) => ({ ...l })), low: { ...full.low } }
    const s = { L: tree.L0, roots: 0, crown: 0, shoot, low: { b: 0, w: 0, f: [0] }, limbs: tree.limbs.map((l) => ({ b: 0, w: 0, f: l.pads.map(() => 0) })) }
    at.forEach((o, i) => {
      if (i === 0) return
      const p = seg(pos, o.a, o.a + o.G)
      const q = seg(pos, o.a + o.G * (o.s.limb === undefined ? 0.4 : 0.74), o.a + o.G + v.h * FULL)
      if (p <= 0) return
      const st = o.s
      const to = st.trunk ?? (st.crown ? 1 : 0)
      if (to > s.L) s.L = lerp(s.L, to, ease(seg(p, 0, 0.6)))
      if (st.kind === 'education') s.roots = ease(p)
      if (st.limb !== undefined) {
        const plan = st.limb === 'low' ? tree.low : tree.limbs[st.limb]
        const live = st.limb === 'low' ? s.low : s.limbs[st.limb]
        live.b = lerp(live.b, st.pad === plan.pads.length - 1 ? 1 : plan.pads[st.pad].reach, ease(seg(p, 0.2, 0.88)))
        live.f[st.pad] = q
      }
      if (st.crown) s.crown = seg(pos, o.a + o.G * 0.3, o.a + o.G + Math.min(o.hold * 0.4, v.h * 0.2))
    })
    return s
  }

  const place = (el, x, yy) => (el.style.transform = `translate(${x.toFixed(1)}px,${yy.toFixed(1)}px)`)

  // On a phone the labels stand at the two edges, and are moved apart where they would touch.
  function edges(list, c) {
    const high = 46
    const floor = v.zone - 4
    for (const side of [-1, 1]) {
      const col = list.filter((t) => t.side === side).sort((a, b) => b.y - a.y)
      let limit = floor
      for (const t of col) {
        t.y = Math.min(t.y, limit - high)
        limit = t.y
      }
      // if the top one was pushed off the screen, close the ranks from above
      let from = 4
      for (const t of [...col].reverse()) {
        t.y = Math.max(t.y, from)
        from = t.y + high
      }
    }
    for (const t of list) place(t.el, t.side < 0 ? 4 : v.w - 4 - t.el.offsetWidth, t.y)
  }

  function paint(pos) {
    const i = stationAt(pos)
    const s = state(pos)
    if (s.low) s.low.w = wires.low || 0
    s.limbs.forEach((l, n) => (l.w = wires[n] || 0))
    for (const p of drawing) {
      const args = p.on(s).map((n) => Math.round(n * 1000) / 1000)
      const key = args.join()
      if (key === p.was) continue
      p.was = key
      const out = p.paint(...args)
      for (const id in out) {
        const el = marks.get(id)
        if (el) for (const name in out[id]) el.setAttribute(name, out[id][name])
      }
    }
    const c = camera(s.L)
    scene.style.transform = `translate(${(c.x + scene.dataset.x * c.k).toFixed(2)}px,${(c.y + scene.dataset.y * c.k).toFixed(2)}px) scale(${c.k.toFixed(4)})`
    label.style.setProperty('--small', calm ? (v.phone ? 1 : 0.95) : lerp(1, v.phone ? 0.8 : 0.74, c.e).toFixed(3))

    // tags
    const col = []
    at.forEach((o, n) => {
      if (!o.tag) return
      const st = o.s
      const p = calm ? 1 : seg(pos, o.a, o.a + o.G)
      let out = st.shoot ? shoot > 0.7 : st.low ? i > 0 || calm : p > 0.5
      let folded = false
      const near = at[i].s.limb !== undefined && at[i].s.limb === st.limb
      if (st.share) {
        // one label for a branch that carries several periods: the first, or the one being read.
        // With room beside the tree, the branch being read shows all of its tags as a strip.
        out = out && (near ? v.beside || n === i : st.share.k === 0)
        folded = !near
      }
      o.tag.toggleAttribute('data-near', near)
      // the bench's own tag gives way to the tags on the tools
      if (st.kind === 'bench' && n === i && !v.phone && toolTags.length) out = false
      // beside the tree the open sheet is itself the tag that the shoot carries
      if (st.shoot && n === i && v.beside) out = false
      o.tag.toggleAttribute('data-out', out)
      o.tag.toggleAttribute('data-folded', folded)
      if (n === i) o.tag.setAttribute('aria-current', 'true')
      else o.tag.removeAttribute('aria-current')
      const side = st.low ? (st.kind === 'bench' ? -mirror : mirror) : st.side
      if (v.phone) {
        // the label of the small pot stands over its grass
        const q = spot(c, st.kind === 'aside' ? { x: 0, y: 40 - 24 / c.k } : st.low ? { x: 0, y: 120 } :st.shoot ? st.hang : { x: 0, y: st.at.y - 14 })
        if (out) col.push({ el: o.tag, side, y: q.y - 22 })
        else place(o.tag, side < 0 ? 4 : v.w - 60, clamp(q.y - 22, 0, v.zone - 50))
        return
      }
      const q = spot(c, st.hang)
      const wide = o.tag.offsetWidth
      const drop = st.shoot || st.low ? 0 : tree.radius(0.3, 1) * 0.32 * c.k + (st.share && v.beside ? st.share.k * 27 : 0)
      const inset = st.shoot ? 0 : 18
      const x = st.low ? q.x - wide / 2 : side < 0 ? q.x - wide + inset : q.x - inset
      const least = v.beside && !st.low ? v.w / 2 - tree.left * v.k1 - 18 : 6
      const most = v.beside && !st.low ? v.w / 2 + tree.right * v.k1 + 18 : v.w - 6
      place(o.tag, clamp(x, least, Math.max(least, most - wide)), clamp(q.y + drop, 4, (v.beside ? v.h - 4 : v.zone + 18) - o.tag.offsetHeight))
    })
    if (v.phone) edges(col, c)
    const bench = at[i].s.kind === 'bench'
    const many = toolTags.length
    const gap = many > 1 ? Math.abs(toolX(1, many, 1) - toolX(0, many, 1)) * c.k - 6 : 150
    toolTags.forEach((t, n) => {
      const q = spot(c, { x: toolX(n, many, mirror), y: 151 })
      t.style.maxWidth = `${Math.min(120, gap).toFixed(0)}px`
      // too tight to read: the list beside it shows each tool next to its name anyway
      t.toggleAttribute('data-out', bench && gap > 58)
      place(t, q.x - t.offsetWidth / 2, v.beside ? q.y : Math.min(q.y, v.zone + 18 - t.offsetHeight))
    })

    // the open entry, moved up as its text is read
    at.forEach((o, n) => {
      if (!o.entry) return
      o.entry.toggleAttribute('data-open', n === i)
      const from = o.a + o.G + rest(n)
      o.entry.firstElementChild.style.transform = o.over ? `translateY(${-clamp(pos - from, 0, o.over).toFixed(1)}px)` : ''
      if (o.over) o.entry.toggleAttribute('data-rest', pos - from < o.over - 2)
    })
    // a cotton thread from the pad to its entry
    const o = at[i]
    const leaves = o.s.limb === 'low' ? s.low.f[0] : o.s.limb !== undefined ? s.limbs[o.s.limb].f[o.s.pad] : o.s.shoot ? shoot : 1
    if (v.beside && o.box && o.s.edge !== undefined && leaves > 0.25) {
      const q = spot(c, { x: o.s.edge, y: o.s.at.y - (o.s.shoot ? 14 : 12) })
      const hx = o.s.side < 0 ? o.box.left + o.box.width - 11 : o.box.left + 11
      const hy = o.box.top + 17
      thread.setAttribute('d', `M${q.x.toFixed(1)} ${q.y.toFixed(1)}Q${((q.x + hx) / 2).toFixed(1)} ${(Math.max(q.y, hy) + 12).toFixed(1)} ${hx.toFixed(1)} ${hy.toFixed(1)}`)
    } else thread.setAttribute('d', '')
    if (i !== now) {
      now = i
      onStation(at[i].s.id)
    }
  }

  function tick(t) {
    frame = 0
    const dt = Math.min(64, t - last || 16)
    last = t
    const target = window.scrollY - track.offsetTop
    if (y === null || calm) y = target
    y += (target - y) * (1 - Math.exp(-dt / 95))
    if (Math.abs(target - y) < 0.4) y = target
    let busy = y !== target
    const toward = (from, to, ms) => {
      if (from === to) return to
      busy = true
      const next = from + Math.sign(to - from) * (dt / ms)
      return Math.sign(to - from) !== Math.sign(to - next) ? to : next
    }
    if (!calm) {
      const e = at[at.length - 1]
      shoot = toward(shoot, y >= e.a + e.G * 0.72 ? 1 : 0, 1300)
    }
    // the wire is wound on the branch being read, or the one the pointer rests on
    const cur = at[stationAt(y)]
    const held = new Set([cur.s.limb, rested && stations.find((x) => x.id === rested)?.limb])
    for (const id of ['low', ...tree.limbs.keys()]) {
      const o = at.find((x) => x.s.limb === id)
      if (!o) continue
      const ready = calm || y >= o.a + o.G * 0.86
      wires[id] = calm ? (held.has(id) ? 1 : 0) : toward(wires[id] || 0, held.has(id) && ready ? 1 : 0, 700)
    }
    paint(y)
    if (busy) frame = requestAnimationFrame(tick)
  }
  const wake = () => {
    if (frame) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  const reach = (o) => (o === at[0] ? 0 : Math.ceil(o.a + o.G + rest(1))) + track.offsetTop
  function go(id, smooth = true) {
    const o = at.find((x) => x.s.id === id)
    if (o) window.scrollTo({ top: o === at[at.length - 1] ? track.offsetTop + track.offsetHeight : reach(o), behavior: smooth && !calm ? 'smooth' : 'auto' })
  }

  // The keyboard reaches every branch: whatever takes focus is grown first, and brought into view inside its entry.
  function focus(e) {
    const holder = e.target.closest('[data-entry]')
    const tag = e.target.closest('[data-tag]')
    if (tag && !e.target.matches(':focus-visible')) return
    const id = holder?.dataset.entry || tag?.dataset.tag
    const n = at.findIndex((o) => o.s.id === id)
    if (n < 0) return
    const o = at[n]
    const here = stationAt(window.scrollY - track.offsetTop) === n
    if (!holder || !o.over) {
      if (!here) go(id, false)
      return
    }
    const top = e.target.getBoundingClientRect().top - holder.firstElementChild.getBoundingClientRect().top
    const pan = clamp(top - o.box.height * 0.4, 0, o.over)
    const seen = e.target.getBoundingClientRect()
    const frameBox = holder.getBoundingClientRect()
    if (!here || seen.top < frameBox.top + 8 || seen.bottom > frameBox.bottom - 8) window.scrollTo({ top: track.offsetTop + o.a + o.G + rest(n) + pan,behavior: 'auto' })
  }

  // keep the visitor's place when the screen changes size or an entry gets longer
  function refit() {
    const w = v.w
    const h = v.h
    const pos = window.scrollY - track.offsetTop
    const n = y === null ? 0 : stationAt(pos)
    const o = at[n]
    const part = o.G + o.hold ? (pos - o.a) / (o.G + o.hold) : 0
    const inside = pos - o.a
    measure()
    if (y !== null && pos > 4) {
      const resized = w !== v.w || h !== v.h
      const to = o.a + (resized ? part * (o.G + o.hold) : inside)
      if (Math.abs(to - pos) > 1) {
        window.scrollTo({ top: to + track.offsetTop, behavior: 'auto' })
        y = to
      }
    }
    wake()
  }

  const watch = new ResizeObserver(refit)
  watch.observe($('[data-stage]'))
  at.forEach((o) => o.entry && watch.observe(o.entry.firstElementChild))
  measure()
  paint(Math.max(0, window.scrollY - track.offsetTop))
  wake()
  window.addEventListener('scroll', wake, { passive: true })
  root.addEventListener('focusin', focus)

  return {
    go,
    rest(id) {
      rested = id
      wake()
    },
    stop() {
      cancelAnimationFrame(frame)
      watch.disconnect()
      window.removeEventListener('scroll', wake)
      root.removeEventListener('focusin', focus)
      delete root.dataset.live
      delete root.dataset.mode
      root.removeAttribute('data-phone')
      root.removeAttribute('data-tight')
      root.removeAttribute('data-calm')
      track.style.height = ''
      scene.removeAttribute('style')
      thread.setAttribute('d', '')
      for (const o of at) {
        o.entry?.removeAttribute('style')
        o.entry?.firstElementChild.removeAttribute('style')
        o.tag?.removeAttribute('style')
      }
      const s = grown(tree)
      for (const p of drawing) {
        const out = p.paint(...p.on(s))
        for (const id in out) for (const name in out[id]) marks.get(id)?.setAttribute(name, out[id][name])
      }
    },
  }
}
