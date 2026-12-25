// The drawing: two strands and their rungs, worked out from where the words ended up on the page.
// It reads the positions of the elements marked data-*, and draws only the part of the page near the window.

const TURN = 900 // pixels of scrolling for one full turn
const TAU = Math.PI * 2
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (v) => ((v = clamp(v)), v * v * (3 - 2 * v))
const mix = (a, b, t) => a + (b - a) * t
const r1 = (n) => Math.round(n * 100) / 100

// A ribbon through points [x, y, width] as one filled shape with round ends
function ribbon(points, extra = 0) {
  if (points.length < 2) return ''
  const a = []
  const b = []
  for (let i = 0; i < points.length; i++) {
    const [x, y, w] = points[i]
    const p = points[Math.max(0, i - 1)]
    const q = points[Math.min(points.length - 1, i + 1)]
    const dx = q[0] - p[0]
    const dy = q[1] - p[1]
    const l = Math.hypot(dx, dy) || 1
    const h = w / 2 + extra
    a.push(`${r1(x - (dy / l) * h)} ${r1(y + (dx / l) * h)}`)
    b.push(`${r1(x + (dy / l) * h)} ${r1(y - (dx / l) * h)}`)
  }
  const cap = (p) => r1(p[2] / 2 + extra)
  const end = points[points.length - 1]
  return `M${a.join('L')}A${cap(end)} ${cap(end)} 0 0 0 ${b[b.length - 1]}L${b.reverse().join('L')}A${cap(points[0])} ${cap(points[0])} 0 0 0 ${a[0]}Z`
}

export function createHelix({ root, svg, strip, still }) {
  const $ = (name) => svg.querySelector(`[data-part="${name}"]`)
  const parts = { back1: $('back1'), back2: $('back2'), front1: $('front1'), front2: $('front2'), gap: $('gap'), teeth: $('teeth') }
  const rungs = [...svg.querySelectorAll('[data-pair]')].map((el) => ({
    el,
    id: el.dataset.pair,
    a: el.children[0],
    ah: el.children[1],
    b: el.children[2],
    bh: el.children[3],
    hollowA: el.dataset.a === 'hollow',
    hollowB: el.dataset.b === 'hollow',
    flat: el.dataset.flat !== undefined,
  }))
  const ends = [...svg.querySelectorAll('[data-ends]')]
  rungs.forEach((r, i) => (r.ends = ends[i]))
  const flip = root.dir === 'rtl' ? -1 : 1
  let g = null // the measured page
  let frame = 0
  let lens = null
  let whole = null
  let last = 0
  let facing = null
  let chosen = null

  function measure() {
    const box = root.getBoundingClientRect()
    const at = (sel) => {
      const el = root.querySelector(sel)
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height }
    }
    const probe = at('[data-probe]')
    const top = at('[data-open="top"]')
    const hero = at('[data-zone="top"]')
    const foot = at('[data-zone="foot"]')
    const open = at('[data-open="foot"]')
    const ladder = at('[data-zone="ladder"]')
    const vh = window.innerHeight
    const narrow = probe.w < 100
    const amp = probe.w / 2 - (narrow ? 8 : 14)
    const pitch = narrow ? 360 : Math.max(430, amp * 6.2)
    const pad = narrow ? 24 : 84
    const mid = top.x + top.w / 2
    const edge = strip.getBoundingClientRect()
    const room = flip > 0 ? edge.left - box.left : box.width - (edge.right - box.left) // clear of the strip
    // the open strands stand clear of the widest line between them, and inside the page
    const reach = (sel) => {
      // the words themselves, not the boxes they stand in
      const walk = document.createTreeWalker(root.querySelector(sel), NodeFilter.SHOW_TEXT)
      const range = document.createRange()
      const middle = box.left + mid
      let half = 0
      while (walk.nextNode()) {
        range.selectNodeContents(walk.currentNode)
        for (const r of range.getClientRects()) half = Math.max(half, middle - r.left, r.right - middle)
      }
      return Math.min((flip > 0 ? mid : box.width - mid) - (narrow ? 15 : 34), (flip > 0 ? room - mid : room - (box.width - mid)) - (narrow ? 13 : 26), Math.max(half + pad, narrow ? 120 : 240))
    }
    g = {
      vh,
      narrow,
      width: box.width,
      height: box.height,
      cx: probe.x + probe.w / 2,
      mid,
      amp,
      pitch,
      lens: pitch / 4,
      thick: narrow ? [2.6, 7.5] : [4, 12],
      top0: narrow ? 26 : 44,
      topText: top.y + top.h + 24,
      topEnd: hero.y + hero.h,
      topW: reach('[data-open="top"]'),
      ladder: ladder ? ladder.y : null,
      foot0: foot.y,
      footText: open.y - 10,
      footEnd: open.y + open.h + (narrow ? 14 : 26),
      footW: reach('[data-open="foot"]'),
    }
    g.zip0 = Math.max(0, g.topEnd - vh)
    // a page too short to scroll that far closes its zip by the time it ends
    const end = Math.max(0, document.documentElement.scrollHeight - vh)
    g.zip1 = Math.min(g.zip0 + vh * 0.85, end * 0.85)
    if (g.zip1 < g.zip0 + 40) g.zip0 = Math.max(0, g.zip1 - 40)
    if (end < 40) g.zip0 = g.zip1 = -1
    const marks = new Map()
    for (const el of root.querySelectorAll('[data-mark]')) {
      const r = el.getBoundingClientRect()
      marks.set(el.dataset.mark, { y: r.height || r.width ? r.top - box.top + r.height / 2 : null, row: el.closest('li') })
    }
    for (const r of rungs) {
      const m = marks.get(r.id)
      r.y = m ? m.y : null
      r.row = m ? m.row : null
      r.shown = undefined
    }
    // the stubs that carry a link stand level with it
    g.links = [...root.querySelectorAll('[data-link]')].map((el) => {
      const r = el.getBoundingClientRect()
      const left = el.dataset.link === 'a' ? flip > 0 : flip < 0
      return { y: r.top - box.top + r.height / 2, left, x: (left ? r.left : r.right) - box.left }
    })
    drawStrip()
    draw(true)
  }

  // Where the strands are at height y: centre, half distance, depth of the skill strand (-1 back, 1 front), how open
  function shape(y, now) {
    const { amp } = g
    let open = 0
    let width = g.topW
    // the zip: the lower the page has been scrolled, the closer under the words the strands meet
    const from = g.topText
    const to = mix(g.topEnd, Math.min(g.topEnd, from + (g.narrow ? 130 : 230)), now.zip)
    if (y < to) {
      open = 1 - smooth((y - from) / Math.max(60, to - from))
      width = g.topW + (g.narrow ? 3 : 14) * Math.sin(y / 120 + 0.6) * open
    } else if (y > g.foot0) {
      open = smooth((y - g.foot0) / Math.max(60, g.footText - g.foot0))
      width = g.footW + (g.narrow ? 3 : 14) * Math.sin((y - g.footEnd) / 130) * open
    }
    let turn = smooth((y - to + (g.narrow ? 60 : 70)) / (g.narrow ? 120 : 190))
    const flat = g.ladder ?? g.foot0 + 130
    turn *= 1 - smooth((y - flat + 190) / 170)
    // the strands wind up about eye level as the zip closes, and turn from there on
    const angle = now.zip * (now.raw(y) + now.twist * Math.exp(-((y - now.lens) ** 2) / (2 * g.lens * g.lens)))
    return {
      c: mix(g.cx, g.mid, open),
      s: amp * (1 - turn + turn * Math.cos(angle)) + (width - amp) * open,
      d: turn * Math.sin(angle),
      open,
    }
  }

  function draw(force) {
    frame = 0
    if (!g) return
    const time = performance.now()
    const top = -root.getBoundingClientRect().top
    const eye = top + g.vh * 0.46
    const zip = still || g.zip1 < 0 ? 1 : smooth((top - g.zip0) / (g.zip1 - g.zip0))
    // A rung travels up through the turning strands: they turn once in TURN pixels, and are g.pitch pixels long.
    const run = still ? eye : Math.max(0, top - g.zip1)
    const raw = (y) => TAU * ((y - eye) / g.pitch + (still ? run / g.pitch : run * (1 / g.pitch - 1 / TURN)))

    // the pair nearest eye level
    let near = null
    for (const r of rungs) {
      if (r.y === null || r.flat) continue
      const d = Math.abs(r.y - eye)
      if (d < g.vh * 0.2 && (!near || d < Math.abs(near.y - eye))) near = r
    }
    if (near !== facing) {
      facing?.row?.removeAttribute('data-facing')
      facing?.el.removeAttribute('data-facing')
      near?.row?.setAttribute('data-facing', '')
      near?.el.setAttribute('data-facing', '')
      facing = near
    }
    // The strands give a little round that pair, so that it faces the reader flat on with the skill on its own side.
    // `lens` is the height this happens at, `whole` how many turns have gone by there; both follow with a short delay.
    const aim = near ? near.y : eye
    const ease = 1 - Math.exp(-(time - last) / 90)
    if (force || lens === null || Math.abs(aim - lens) > g.vh) lens = aim
    else lens += (aim - lens) * ease
    const count = run ? Math.round(raw(aim) / TAU) : 0
    if (force || whole === null || Math.abs(count - whole) > 1.5) whole = count
    else whole += (count - whole) * ease
    const moving = Math.abs(aim - lens) > 0.3 || Math.abs(count - whole) > 0.002
    if (!moving) {
      lens = aim
      whole = count
    }
    last = time
    const now = { zip, raw, lens, twist: still ? 0 : TAU * whole - raw(lens) }

    /* strands */
    const y0 = Math.max(g.top0, top - g.vh * 0.6)
    const y1 = Math.min(g.footEnd, top + g.vh * 1.6)
    const step = g.narrow ? 5 : 7
    const runs = { back1: [], back2: [], front1: [], front2: [] }
    const gaps = []
    let was = null
    for (let y = y0; y1 > y0; y = Math.min(y1, y + step)) {
      const p = shape(y, now)
      const w = (d) => mix(g.thick[0], g.thick[1], (d + 1) / 2)
      const one = [p.c - flip * p.s, y, w(p.d)]
      const two = [p.c + flip * p.s, y, w(-p.d)]
      const lead = p.d >= 0 ? 1 : 2
      if (lead !== was) {
        const before = was && [runs[`front${was}`], runs[`back${3 - was}`]].map((l) => l[l.length - 1])
        for (const k of Object.keys(runs)) runs[k].push([])
        if (before) {
          // carry the last point over, so a strand has no break where it changes layer
          const [f, b] = before.map((l) => l[l.length - 1])
          runs[`front${lead}`].at(-1).push(b)
          runs[`back${3 - lead}`].at(-1).push(f)
        }
        was = lead
      }
      runs[`front${lead}`].at(-1).push(lead === 1 ? one : two)
      runs[`back${3 - lead}`].at(-1).push(lead === 1 ? two : one)
      // page colour round the front strand where the two cross, so one is seen to pass over the other
      if (Math.abs(p.s) < g.thick[1] * 1.9 && p.open < 0.5) {
        if (!gaps.length || gaps.at(-1).at(-1)[1] < y - step * 1.5) gaps.push([])
        gaps.at(-1).push(lead === 1 ? one : two)
      }
      if (y >= y1) break
    }
    for (const k of Object.keys(runs)) parts[k].setAttribute('d', runs[k].map((l) => ribbon(l)).join(''))
    parts.gap.setAttribute('d', gaps.map((l) => ribbon(l, g.narrow ? 2.5 : 4)).join(''))

    /* the loose teeth of the open ends */
    let teeth = ''
    const tooth = (y, i) => {
      const p = shape(y, now)
      if (p.open < 0.04) return
      const len = (g.narrow ? 11 + ((i * 7) % 4) : 26 + ((i * 7) % 4) * 6) * smooth(p.open * 2.2)
      teeth += `M${r1(p.c - p.s)} ${r1(y)}h${r1(len)}M${r1(p.c + p.s)} ${r1(y)}h${r1(-len)}`
    }
    const every = g.narrow ? 26 : 38
    for (let i = 0, y = g.top0 + 22; y < g.topEnd - 8; i++, y += every) if (y > y0 && y < y1) tooth(y, i)
    for (let i = 0, y = g.foot0 + 12; y < g.footEnd - 10; i++, y += every) if (y > y0 && y < y1 && !g.links.some((l) => Math.abs(l.y - y) < every * 0.6)) tooth(y, i)
    for (const l of g.links) {
      if (l.y < y0 || l.y > y1) continue
      const p = shape(l.y, now)
      const x = l.left ? p.c - p.s : p.c + p.s
      teeth += `M${r1(x)} ${r1(l.y)}H${r1(l.x + (l.left ? -8 : 8))}`
    }
    parts.teeth.setAttribute('d', teeth)

    /* rungs */
    for (const r of rungs) {
      const show = r.y !== null && r.y > y0 && r.y < y1
      if (show !== r.shown) r.el.style.display = r.ends.style.display = show ? '' : 'none'
      r.shown = show
      if (!show) continue
      const p = shape(r.y, now)
      const f = Math.abs(p.s) / g.amp
      const lit = r === facing || r.el.dataset.chosen !== undefined
      const t = (g.narrow ? 3.5 : 5) + (g.narrow ? 4.5 : 7) * Math.min(1, f) + (lit ? (g.narrow ? 1.5 : 3) : 0)
      // before the zip has closed, the two halves do not meet
      const split = (1 - zip) * g.amp * 0.42 + 0.8
      const half = Math.max(0, Math.abs(p.s) - split) * Math.sign(p.s) * flip
      const xa = p.c - flip * p.s
      const xb = p.c + flip * p.s
      r.el.style.opacity = lit ? 1 : r1(0.55 + 0.45 * Math.min(1, f))
      line(r.a, xa, xa + half, r.y, t)
      line(r.b, xb, xb - half, r.y, t)
      const inset = Math.min(2, Math.abs(half) / 4) * Math.sign(half)
      if (r.hollowA) line(r.ah, xa, xa + half - inset, r.y, Math.max(0, t - 3.4))
      if (r.hollowB) line(r.bh, xb, xb - half + inset, r.y, Math.max(0, t - 3.4))
      const size = (g.narrow ? 4 : 6.5) * mix(0.75, 1, Math.min(1, f)) + (r === facing ? (g.narrow ? 1 : 2) : 0)
      // an end that has gone behind the other strand is not drawn over it
      dot(r.ends.children[0], xa, r.y, (lit || r.hollowA) && (f > 0.22 || p.d > 0) ? size : 0)
      dot(r.ends.children[1], xb, r.y, (lit || r.hollowB) && (f > 0.22 || p.d < 0) ? size : 0)
    }

    /* the strip */
    if (g.strip) {
      const k = g.strip / g.height
      strip.querySelector('[data-part="here"]').setAttribute('transform', `translate(0 ${r1(clamp(top, 0, g.height) * k)})`)
    }
    if (moving && !still) ask()
  }

  const line = (el, x1, x2, y, w) => {
    el.setAttribute('d', `M${r1(x1)} ${r1(y)}H${r1(x2)}`)
    el.setAttribute('stroke-width', r1(w))
  }
  const dot = (el, x, y, size) => {
    el.style.display = size ? '' : 'none'
    if (!size) return
    el.setAttribute('cx', r1(x))
    el.setAttribute('cy', r1(y))
    el.setAttribute('r', r1(size))
  }

  // The whole strand in miniature. It does not turn: it is the map.
  function drawStrip() {
    const box = strip.getBoundingClientRect()
    g.strip = box.height
    if (!box.height) return
    const k = box.height / g.height
    const c = box.width / 2
    const a = Math.min(8, c - 3)
    const wide = c - 2
    const flat = (g.ladder ?? g.foot0) * k
    const from = g.topEnd * k
    const to = g.foot0 * k
    // as many turns as the page has, as long as they can still be told apart
    const turns = Math.max(1, Math.round((flat - from) / Math.max(g.pitch * k, a * 3.2)))
    const pitch = (flat - from) / turns
    const at = (y) => {
      const open = y < from ? 1 - smooth((y - from * 0.45) / (from * 0.55)) : y > to ? smooth((y - to) / Math.max(4, (box.height - to) * 0.5)) : 0
      return a * (y > from && y < flat ? Math.cos((TAU * (y - from)) / pitch) : 1) + (wide - a) * open
    }
    let one = ''
    let two = ''
    const start = g.top0 * k
    const end = Math.min(box.height, g.footEnd * k)
    for (let y = start; y <= end; y += 1.5) {
      const s = at(y) * flip
      one += `${one ? 'L' : 'M'}${r1(c - s)} ${r1(y)}`
      two += `${two ? 'L' : 'M'}${r1(c + s)} ${r1(y)}`
    }
    let ticks = ''
    for (const r of rungs) if (r.y !== null) ticks += `M${r1(c - at(r.y * k))} ${r1(r.y * k)}H${r1(c + at(r.y * k))}`
    const set = (name, d) => strip.querySelector(`[data-part="${name}"]`).setAttribute('d', d)
    set('s1', one)
    set('s2', two)
    set('ticks', ticks)
    const here = strip.querySelector('[data-part="here"]')
    here.setAttribute('width', box.width)
    here.setAttribute('height', Math.max(10, r1(g.vh * k)))
    mark()
  }

  // ticks on the strip for every rung that carries the chosen skill
  function mark() {
    const box = strip.getBoundingClientRect()
    const k = box.height / g.height
    let d = ''
    for (const r of rungs) if (r.y !== null && !r.flat && chosen !== null && r.el.dataset.skill === chosen) d += `M0 ${r1(r.y * k)}H${r1(box.width)}`
    for (const name of ['mark', 'markline']) strip.querySelector(`[data-part="${name}"]`).setAttribute('d', d)
  }

  const ask = () => {
    if (!frame) frame = requestAnimationFrame(() => draw(false))
  }
  let sizing = 0
  const resized = () => {
    cancelAnimationFrame(sizing)
    sizing = requestAnimationFrame(measure)
  }
  const watch = new ResizeObserver(resized)
  watch.observe(root)
  for (const el of root.querySelectorAll('[data-open], [data-zone]')) watch.observe(el)
  window.addEventListener('scroll', ask, { passive: true })
  window.addEventListener('resize', resized)
  measure()

  return {
    choose(id) {
      chosen = id === null ? null : String(id)
      if (!g) return
      mark()
      ask()
    },
    measure,
    // where on the page a height on the strip stands
    jump(y) {
      const box = strip.getBoundingClientRect()
      const to = ((y - box.top) / box.height) * g.height - g.vh / 2
      window.scrollTo({ top: to + root.getBoundingClientRect().top + window.scrollY })
    },
    stop() {
      cancelAnimationFrame(frame)
      cancelAnimationFrame(sizing)
      watch.disconnect()
      window.removeEventListener('scroll', ask)
      window.removeEventListener('resize', resized)
      facing?.row?.removeAttribute('data-facing')
      facing?.el.removeAttribute('data-facing')
    },
  }
}
