// The live ribbon. It measures the text on the page, lays five bands round it, and redraws
// them while anything moves: springs open the bands, and scrolling sends a wave down them.
import { Pen, EAST, SOUTH, WEST, band, clamp, lerp, portion, print, push, ring, risingDisc, smooth, turns, windowed } from './geometry'

const QUARTER = Math.PI / 2
const STIFF = 62 // with DAMP: a little past the mark, settled in about 800ms
const DAMP = 11.4
const LOOK_AHEAD = 260 // pixels drawn above and below the screen

const spring = (x = 0) => ({ x, v: 0, to: x })
function step(s, dt) {
  s.v += ((s.to - s.x) * STIFF - s.v * DAMP) * dt
  s.x += s.v * dt
  if (Math.abs(s.to - s.x) < 0.0006 && Math.abs(s.v) < 0.004) {
    s.x = s.to
    s.v = 0
    return false
  }
  return true
}

export function groove(root, svg, { rtl, calm }) {
  const $ = (sel, from = root) => [...from.querySelectorAll(sel)]
  const el = {
    flip: svg.querySelector('[data-flip]'),
    discs: $('[data-disc]', svg),
    bands: $('[data-band]', svg),
    panel: svg.querySelector('[data-panel]'),
    loops: svg.querySelector('[data-loops]'),
    grain: svg.querySelector('[data-grain]'),
  }
  const springs = new Map() // one per scene and one per loop, kept when the page is measured again
  const springFor = (key) => {
    if (!springs.has(key)) springs.set(key, spring(calm ? 1 : 0))
    return springs.get(key)
  }
  let L = null // the layout, in page pixels
  let intro = calm ? 9 : 0 // seconds since the opening began
  const wave = { amp: 0, sway: 0, phase: 0, speed: 0 }
  let raf = 0
  let last = 0
  let lastTop = null

  // ---------- measuring ----------
  function measure() {
    const base = root.getBoundingClientRect()
    const W = base.width
    if (!W) return
    const box = (node) => {
      const r = node.getBoundingClientRect()
      const l = r.left - base.left
      const rr = r.right - base.left
      return { l: rtl ? W - rr : l, r: rtl ? W - l : rr, t: r.top - base.top, b: r.bottom - base.top }
    }
    const size = (name) => svg.parentNode.querySelector(`[data-size="${name}"]`).getBoundingClientRect().width
    const b = size('band')
    const r0 = size('turn')
    const rs = size('corner')
    const phone = W < 600
    print.grit = phone ? 0.7 : 1
    const part = (name) => $(`[data-part="${name}"]`)
    const slabOf = (name) => {
      const all = $(`[data-part="${name}"] [data-slab]`).map(box)
      return all.length ? { l: all[0].l, r: all[0].r, t: all[0].t, b: all[all.length - 1].b } : null
    }

    const runs = []
    for (const [name, k] of [['about', 4], ['experience', 0], ['projects', 1]]) {
      const slab = slabOf(name)
      if (!slab) continue
      const run = { name, k, slab, nodes: part(name), q: springFor(name) }
      if (name === 'about') {
        run.x = phone ? 2.5 * b + 4 : slab.r + 1.5 * b
        if (phone) slab.l -= 14 // off the edge of the screen
      }
      if (name === 'experience') {
        run.x = slab.l - 1.5 * b
        if (phone) slab.r += 14
        // the slab sways like a slow S, and the pills ride along on it
        const amp = phone || slab.b - slab.t < 620 ? 0 : Math.min(38, W * 0.03)
        const span = Math.min(900, slab.b - slab.t)
        run.warp = amp ? (y) => amp * Math.sin(((y - slab.t) / span) * Math.PI * 2) * smooth((y - slab.t - 120) / 180) * smooth((slab.b - y) / 160) : null
        for (const pill of $('[data-pill]')) {
          const p = pill.parentNode.getBoundingClientRect()
          const y = (p.top + p.bottom) / 2 - base.top
          pill.style.setProperty('--ride', `${run.warp ? Math.round(run.warp(y) * (rtl ? -1 : 1)) : 0}px`)
        }
      }
      if (name === 'projects') {
        run.loops = $('[data-loop]').map((node, i) => ({ node, box: box(node), q: springFor(`loop${i}`) }))
        const lefts = Math.min(...run.loops.map((l) => l.box.l))
        // with two columns the band runs down between them, with one it runs down the side
        run.spine = phone || run.loops.length === 1 ? lefts : (slab.l + slab.r) / 2
        run.x = run.spine - b
      }
      runs.push(run)
    }

    const margin = phone ? 4 : W * 0.045
    const skills = part('skills')[0]
    const education = part('education')[0]
    const contact = part('contact')[0]
    const strands = skills ? $('[data-strand]', skills).map(box) : []
    const arch = education ? box(education.querySelector('[data-slab]')) : null
    const rows = contact ? $('[data-row]', contact).map(box) : []

    // where the ribbon has to be when each scene begins
    const sideX = margin + 2.5 * b
    const after = strands.length ? sideX : arch ? null : contact ? sideX : null
    const name = box(root.querySelector('[data-name]'))
    const end = box(root.querySelector('[data-hero-end]')).b
    const foot = !phone && runs[0]?.name === 'about' ? runs[0].x : W - (phone ? 10 : W * 0.05) - 2.5 * size('fat')
    const horizon = name.t + (name.b - name.t) * Number(root.querySelector('[data-name]').dataset.horizon || 0.5)
    const fat = size('fat')
    // the bend is as wide as the screen allows, and the sun stands inside it on the same centre
    const gap = phone ? 9 : fat * 0.42
    const right = foot + 2.5 * fat
    const outer = Math.max(6.4 * fat, Math.min(horizon - Math.max(phone ? 14 : 24, horizon * 0.045), (right + 5 * fat + gap) / 2))
    const sun = outer - 5 * fat - gap
    const hero = { horizon, outer, fat, sun, x: foot, cx: right - outer, end }

    // cuts: heights where the ribbon hangs straight down, between two scenes
    let x = foot
    const firstX = runs[0]?.x ?? after ?? foot
    hero.out = firstX
    // room to sweep across to the first scene, unless the ribbon already hangs above it
    hero.cut = Math.max(Math.abs(firstX - foot) > 1 ? end + 2 * r0 + 5 * b + 12 : 0, runs[0] ? runs[0].slab.t - r0 - 4 * b - 4 : end)
    if (!runs.length && !strands.length && !arch && !contact) hero.cut = base.height + 60
    x = firstX
    let y = hero.cut
    runs.forEach((run, i) => {
      run.from = y
      run.in = x
      run.out = runs[i + 1]?.x ?? after ?? x
      run.cut = run.slab.b + r0 + 4 * b + 4
      x = run.out
      y = run.cut
    })
    const tail = { x, y }
    if (strands.length) tail.kind = 'skills'
    else if (arch) tail.kind = 'exit'
    else if (contact) tail.kind = 'contact'
    else tail.kind = 'end'

    L = { W, H: base.height, b, r0, rs, phone, hero, runs, tail, after }
    if (strands.length) L.skills = { strands, q: springFor('skills'), nodes: [skills], t: strands[0].t, b: strands[strands.length - 1].b }
    if (arch) L.education = { box: arch, q: springFor('education'), nodes: [education], t: arch.t, b: arch.b, swell: phone ? 1.7 : 2.1, cut: contact ? box(contact).t : base.height + 60 }
    if (contact) L.contact = { rows, q: springFor('contact'), nodes: [contact], t: rows[0].t, b: rows[4].b, y: arch ? box(contact).t : tail.kind === 'contact' ? tail.y : null, x: arch ? arch.l - 2.5 * b : x }

    L.scenes = [...runs.map((r) => ({ ...r.slab, q: r.q, nodes: r.nodes })), ...runs.flatMap((r) => (r.loops || []).map((l) => ({ t: l.box.t + 40, b: l.box.b, q: l.q, nodes: [l.node] }))), L.skills, L.education, L.contact].filter(Boolean)
    svg.setAttribute('width', W)
    svg.setAttribute('height', base.height)
    el.flip.setAttribute('transform', rtl ? `translate(${W} 0) scale(-1 1)` : '')
  }

  // ---------- drawing ----------
  // how much wider band i is here because of the wave running down the ribbon
  const swell = (i, p) => {
    if (wave.amp < 0.003) return 0
    const wv = Math.sin(p.y / 130 + p.x / 320 - wave.phase - i * 0.85)
    if (wv <= 0) return 0
    // still where the ribbon is handed from one drawing to the next
    const still = Math.min(1, smooth(Math.abs(p.y - L.tail.y) / 170), L.contact?.y ? smooth(Math.abs(p.y - L.contact.y) / 170) : 1)
    return wave.amp * L.b * 0.5 * wv * wv * still
  }
  // where the wave puts edge j of the closed ribbon, which grows evenly to both sides
  const spread = (j, p) => {
    if (wave.amp < 0.003) return 0
    let o = 0
    for (let i = 0; i < 5; i++) o += (i < j ? 0.5 : -0.5) * swell(i, p)
    return o
  }
  // slow scrolling only leans the ribbon a little, and never where it holds text
  const lean = (p) => {
    if (Math.abs(wave.sway) < 0.05) return 0
    let free = smooth((L.tail.y - p.y) / 220)
    for (const r of L.runs) free = Math.min(free, 1 - smooth((p.y - r.slab.t + 220) / 160) * smooth((r.slab.b + 220 - p.y) / 160))
    return free * wave.sway * Math.sin(p.y / 210 - wave.phase * 0.35)
  }

  // Six edges from the two rails that run along band k. Beside an opening the wave only
  // pushes outwards, away from the words; elsewhere the ribbon swells round its middle.
  function edgesFrom(A, B, k, slab) {
    const { b } = L
    const open = (p) => (slab ? smooth((p.y - slab.t + 40) / 100) * smooth((slab.b + 40 - p.y) / 100) : 0)
    const out = []
    for (let j = 0; j <= 5; j++) {
      const first = j <= k
      const mid = (first ? 2.5 - k : 1.5 - k) * b // from this rail to the middle of the ribbon
      out[j] = push(first ? A : B, (p) => {
        const base = (first ? j - k : j - k - 1) * b
        if (wave.amp < 0.003) return base + lean(p) * Math.abs(p.nx)
        const at = { x: p.x + p.nx * mid, y: p.y + p.ny * mid }
        let away = ((first ? -1 : 1) * swell(k, at)) / 2
        if (first) for (let i = j; i < k; i++) away -= swell(i, at)
        else for (let i = k + 1; i < j; i++) away += swell(i, at)
        return base + lean(p) * Math.abs(p.nx) + lerp(spread(j, at), away, open(p))
      }, j)
    }
    return out
  }

  function heroEdges() {
    const { hero, b, r0 } = L
    const mid = 2.5 * hero.fat
    const pen = new Pen(-70, hero.horizon - hero.outer + mid, EAST)
    pen.toX(hero.cx).arc(hero.outer - mid, QUARTER)
    const turn = r0 + 2.5 * b
    const d = hero.out - hero.x
    if (Math.abs(d) > 1) pen.toY(hero.cut - 2 * turn - 6).shift(d, turn, turn)
    pen.toY(hero.cut + 2)
    const thin = (p) => lerp(hero.fat, b, smooth((p.y - hero.horizon) / Math.max(90, Math.min(420, hero.cut - 60 - hero.horizon))))
    const out = []
    for (let j = 0; j <= 5; j++) {
      out[j] = push(pen.pts, (p) => {
        return (j - 2.5) * thin(p) + spread(j, p) + lean(p) * Math.abs(p.nx) * smooth((p.y - hero.horizon) / 200)
      }, j)
    }
    return out
  }

  // One rail of a scene: comes in at a0, opens to a1 beside the text, closes to a2.
  function rail(name, run, [a0, a1, a2], [b0, b1, b2]) {
    const { b, r0, rs } = L
    const own = (name === 'A' ? run.k : 4 - run.k) * b
    const other = (name === 'A' ? 4 - run.k : run.k) * b
    const room = { own, other, bw: b, r0, rs }
    const pen = new Pen(a0, run.from, SOUTH)
    const go = (d, e, y, closing) => {
      const together = d * e > 0
      const [r1, r2] = turns(name, d, together, room)
      let start = y - r1
      if (together) {
        const partner = turns(name === 'A' ? 'B' : 'A', e, true, { ...room, own: other, other: own })[0]
        start = y - (closing ? Math.max(r1, partner) : Math.min(r1, partner))
      }
      pen.toY(start).shift(d, r1, r2)
    }
    go(a1 - a0, b1 - b0, run.slab.t, false)
    go(a2 - a1, b2 - b1, run.slab.b, true)
    pen.toY(run.cut + 2)
    if (run.warp) {
      const q = run.q.x
      for (const p of pen.pts) if (p.y > run.slab.t && p.y < run.slab.b) p.x += run.warp(p.y) * q
    }
    return pen.pts
  }

  function draw(view) {
    const { W, b, r0, rs, hero } = L
    const d = ['', '', '', '', '']
    let loops = ''
    let panel = ''
    const from = view.top - LOOK_AHEAD
    const to = view.top + view.h + LOOK_AHEAD
    const near = (t, e) => e > from && t < to
    const lay = (edges, skip = -1, reach = null) => {
      for (let j = 0; j < 5; j++) {
        if (j === skip) continue
        let [p, q] = [edges[j], edges[j + 1]]
        if (reach) {
          p = portion(p, reach[j])
          q = portion(q, reach[j])
        }
        d[j] += band(windowed(p, from, to), windowed(q, from, to))
      }
    }

    // the sunrise, then the ribbon that sweeps in over it
    const swept = [0, 1, 2, 3, 4].map((j) => {
      const t = clamp((intro - j * 0.09) / 1.25)
      return 1 - (1 - t) ** 2.4
    })
    const opened = swept[4] >= 1
    const discs = el.discs.map((_, i) => {
      if (!near(hero.horizon - hero.outer, hero.horizon)) return ''
      const t = Math.max(0, intro - 0.45 - i * 0.2)
      // a spring written out: past the mark once, then still
      const risen = t > 1.6 ? 1 : 1 - Math.exp(-4.6 * t) * (Math.cos(5.2 * t) + 0.88 * Math.sin(5.2 * t))
      return risingDisc(hero.cx, hero.horizon, hero.sun * (1 - i * 0.165), risen, i)
    })
    if (near(-200, hero.cut)) lay(heroEdges(), -1, opened ? null : swept)

    if (opened) {
      for (const run of L.runs) {
        if (!near(run.from, run.cut)) continue
        const q = run.q.x
        const a = (x) => x + (2.5 - run.k) * b
        const c = (x) => x + (1.5 - run.k) * b
        const A = [a(run.in), lerp(a(run.in), run.slab.r, q), a(run.out)]
        const B = [c(run.in), lerp(c(run.in), run.slab.l, q), c(run.out)]
        lay(edgesFrom(rail('A', run, A, B), rail('B', run, B, A), run.k, run.slab), run.loops ? run.k : -1)
        if (run.loops) {
          // the brown band leaves its place, runs down the opening and ties a loop round each project
          const half = b / 2
          const pen = new Pen(run.spine, run.from, SOUTH)
          const out = run.out + b - run.spine
          // on the way out it lies against whichever rail it is about to run beside
          const first = rs + half
          pen.toY(run.slab.b - half - first).shift(out, first, r0 + (out < 0 ? 1.5 : 3.5) * b)
          pen.toY(run.cut + 2)
          const strand = (s) =>
            push(pen.pts, (p) => {
              const at = { x: p.x + p.nx * b, y: p.y }
              const inside = smooth((p.y - run.slab.t + 40) / 100) * smooth((run.slab.b + 40 - p.y) / 100)
              return s * (half + 1.2 + swell(1, at) / 2) + lean(p) * Math.abs(p.nx) + ((spread(1, at) + spread(2, at)) / 2) * (1 - inside)
            }, s > 0 ? 7 : 8)
          d[1] += band(windowed(strand(-1), from, to), windowed(strand(1), from, to))
          const thick = L.phone ? b * 1.25 : b
          for (const loop of run.loops) {
            if (!near(loop.box.t, loop.box.b) || loop.q.x < 0.01) continue
            const right = (loop.box.l + loop.box.r) / 2 > run.spine
            const pts = ring(loop.box, right ? 'left' : 'right', right)
            const drawn = portion(pts, loop.q.x)
            const w = (p) => (thick + swell(1, p)) / 2
            loops += band(push(drawn, (p) => -w(p), 9), push(drawn, w, 10))
            // the ground inside grows from the middle once the loop is half tied
            const grown = smooth((loop.q.x - 0.4) / 0.5)
            const mx = (loop.box.l + loop.box.r) / 2
            const my = (loop.box.t + loop.box.b) / 2
            if (grown > 0.02) panel += band(pts.map((p) => [mx + (p.x - mx) * grown, my + (p.y - my) * grown]), [[mx, my], [mx, my]])
          }
        }
      }

      const { tail } = L
      if (L.skills && near(tail.y, L.skills.b + 3 * b)) {
        const { strands, q, t } = L.skills
        const xa = tail.x + 0.5 * b
        const xb = xa - b
        const off = W + 60
        const n = strands.length
        const bottom = lerp(t + b, strands[n - 1].b, q.x)
        const A = new Pen(xa, tail.y, SOUTH).toY(t - r0 - 2 * b).arc(r0 + 2 * b, -QUARTER).toX(off).pts
        const rb = lerp(r0 + 3 * b, rs + b, clamp(q.x))
        const B = new Pen(xb, tail.y, SOUTH).toY(bottom - rb).arc(rb, -QUARTER).toX(off).pts
        lay(edgesFrom(A, B, 2), 2)
        strands.forEach((s, i) => {
          const y0 = lerp(t + (b * i) / n, s.t, q.x)
          const y1 = lerp(t + (b * (i + 1)) / n, s.b, q.x)
          const ra = i ? rs : r0 + 2 * b
          const rc = i === n - 1 ? rb : Math.min(rs + b, y1 - tail.y)
          const top = i ? new Pen(xa, tail.y, SOUTH).toY(y0 - ra).arc(ra, -QUARTER).toX(off).pts : A
          const low = i === n - 1 ? B : new Pen(xb, tail.y, SOUTH).toY(y1 - rc).arc(rc, -QUARTER).toX(off).pts
          // the outer two tuck under their neighbours, so no paper shows between
          d[2] += band(push(top, (p) => (i ? 0 : -1.5) - swell(2, p) / 3, 20 + i), push(low, (p) => (i < n - 1 ? 0 : 1.5) + swell(2, p) / 3, 40 + i))
          if (i) {
            // a pinstripe in the gap
            const mid = (y0 + lerp(t + (b * i) / n, strands[i - 1].b, q.x)) / 2
            const fine = new Pen(xa - b / 2, tail.y, SOUTH).toY(mid - rs - b / 2).arc(rs + b / 2, -QUARTER).toX(off).pts
            d[2] += band(push(fine, L.phone ? -1.3 : -2.2, 60 + i), push(fine, L.phone ? 1.3 : 2.2, 80 + i))
          }
        })
      }
      if (tail.kind === 'exit' && near(tail.y, tail.y + 6 * b + r0)) {
        const turn = r0 + 2.5 * b
        const pts = new Pen(tail.x, tail.y, SOUTH).arc(turn, -QUARTER).toX(W + 60).pts
        lay([0, 1, 2, 3, 4, 5].map((j) => push(pts, (j - 2.5) * b, j)))
      }
      if (tail.kind === 'end' && near(tail.y, L.H)) {
        const pts = new Pen(tail.x, tail.y, SOUTH).toY(L.H + 40).pts
        lay([0, 1, 2, 3, 4, 5].map((j) => push(pts, (p) => (j - 2.5) * b + lean(p), j)))
      }
      if (L.education && near(L.education.t - 8 * b, L.education.cut)) {
        const { box, q, cut } = L.education
        const low = box.b + r0
        const turn = r0 + 5 * b
        const r = (box.r - box.l) / 2
        const pen = new Pen(W + 60, low, WEST).toX(box.r + turn).arc(turn, QUARTER)
        const bend = pen.pts.length
        pen.toY(box.t + r).arc(r, -Math.PI)
        pen.toY(Math.max(cut, box.b) + 2)
        const grow = (p, i) => (i < bend ? 0 : L.education.swell * b * q.x * smooth((low - turn - p.y) / Math.min(230, r * 0.9)))
        const edges = [0, 1, 2, 3, 4, 5].map((j) =>
          push(pen.pts, (p, i) => {
            let o = j > 3 ? grow(p, i) : 0
            for (let n = 0; n < j; n++) o += b + swell(n, p) * 0.7
            return o
          }, j)
        )
        for (let j = 0; j < 5; j++) d[j] += band(edges[j], edges[j + 1])
      }
      if (L.contact && near(L.contact.y ?? L.contact.t - 60, L.contact.b + 60)) {
        const { rows, q, x, y } = L.contact
        const tops = [...rows.map((r) => r.t), rows[4].b]
        const edges = tops.map((t, j) => {
          const yj = lerp(tops[0] + j * b, t, q.x)
          const wob = (p) => (j === 0 ? -swell(0, p) / 3 : j === 5 ? swell(4, p) / 3 : (swell(j - 1, p) - swell(j, p)) / 3)
          if (y === null) return push(new Pen(-60, yj, EAST).toX(W + 60).pts, wob, j)
          const turn = r0 + j * b
          return push(new Pen(x + (2.5 - j) * b, y, SOUTH).toY(yj - turn).arc(turn, -QUARTER).toX(W + 60).pts, wob, j)
        })
        for (let j = 0; j < 5; j++) d[j] += band(edges[j], edges[j + 1])
      }
    }

    discs.forEach((v, i) => el.discs[i].setAttribute('d', v))
    d.forEach((v, i) => el.bands[i].setAttribute('d', v))
    el.panel.setAttribute('d', panel)
    el.loops.setAttribute('d', loops)
    el.grain?.setAttribute('d', discs[0] + d.join('') + loops)
  }

  // ---------- the clock ----------
  function frame(now) {
    raf = 0
    if (!L) return
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60)
    last = now
    const top = -root.getBoundingClientRect().top
    const view = { top, h: window.innerHeight }
    let busy = false

    for (const s of L.scenes) {
      const seen = s.t < top + view.h * 0.94 && s.b > top - 40
      const gone = s.t > top + view.h + 120 || s.b < top - 160
      if (seen) s.q.to = 1
      else if (gone && !calm) s.q.to = 0
      if (calm) s.q.x = s.q.to = 1
    }
    if (!calm) {
      if (intro < 4) {
        intro += dt
        busy = true
      }
      const v = lastTop === null ? 0 : (top - lastTop) / dt
      wave.speed += (v - wave.speed) * Math.min(1, dt * 9)
      const fast = clamp((Math.abs(wave.speed) - 350) / 2600)
      wave.amp += (fast - wave.amp) * Math.min(1, dt * (fast > wave.amp ? 7 : 2.4))
      const slow = clamp(Math.abs(wave.speed) / 700) * L.b * 0.3
      wave.sway += (slow - wave.sway) * Math.min(1, dt * (slow > wave.sway ? 2.6 : 4.5))
      wave.phase += dt * (3 + wave.amp * 7) * (wave.speed < 0 ? -1 : 1)
      if (wave.amp > 0.004 || wave.sway > 0.06 || Math.abs(wave.speed) > 2) busy = true
      else wave.amp = wave.sway = 0
      for (const s of springs.values()) {
        // two small steps keep the springs steady on a slow screen
        const moving = step(s, dt / 2)
        busy = step(s, dt / 2) || moving || busy
      }
    }
    lastTop = top

    for (const s of L.scenes) {
      const q = clamp(s.q.x).toFixed(3)
      if (s.shown === q) continue
      s.shown = q
      for (const n of s.nodes) n.style.setProperty('--q', q)
    }
    draw(view)
    if (busy) wake()
    else last = 0
  }
  function wake() {
    if (!raf) raf = requestAnimationFrame(frame)
  }
  function again() {
    measure()
    wake()
  }

  measure()
  if (!calm && window.scrollY > window.innerHeight / 2) intro = 9 // came back to the middle of the page
  root.setAttribute('data-live', '')
  frame(performance.now())

  const watch = new ResizeObserver(again)
  watch.observe(root)
  let alive = true
  document.fonts?.ready.then(() => alive && again())
  window.addEventListener('scroll', wake, { passive: true })
  window.addEventListener('resize', again)
  return () => {
    alive = false
    watch.disconnect()
    cancelAnimationFrame(raf)
    window.removeEventListener('scroll', wake)
    window.removeEventListener('resize', again)
    root.removeAttribute('data-live')
  }
}

// One tile of specks: grains of darker ink, and flecks of paper the ink missed.
export function speckle(ink, paper) {
  const size = 280
  const c = document.createElement('canvas')
  c.width = c.height = size * 2
  const g = c.getContext('2d')
  if (!g) return ''
  g.scale(2, 2)
  let seed = 7
  const r = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  for (let i = 0; i < 2600; i++) {
    const dark = r() < 0.72
    g.globalAlpha = dark ? 0.1 + r() * 0.22 : 0.16 + r() * 0.34
    g.fillStyle = dark ? ink : paper
    const s = 0.35 + r() ** 4 * 1.15
    g.beginPath()
    g.ellipse(4 + r() * (size - 8), 4 + r() * (size - 8), s, s * (0.6 + r() * 0.5), r() * 3, 0, 7)
    g.fill()
  }
  return c.toDataURL('image/png')
}
