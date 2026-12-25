// What is under the lens right now: the tree, seen by one camera, as a flat list of bodies to draw.
import { PAPER, ROD } from './place'
import { TYPE } from './scope'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const lerp = (a, b, t) => a + (b - a) * t
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const BLOT = { experience: 0, projects: 1, skills: 2, education: 3, about: 4 }

// How far the camera has come from the power above a node to the node itself, 0 to 1.
const near = (node, s) => clamp(Math.log(node.parent.fs / s) / Math.max(1e-3, Math.log(node.parent.fs / node.fs)))

// cam: { x, y, s }. path: the nodes being left or entered. born: part key -> 0..1, how far a colony has grown.
export function scene(root, cam, path, born, soak) {
  const out = []
  const on = (n) => path.has(n)
  const open = (n) => (on(n) ? near(n, cam.s) : 0)

  const put = (type, x, y, r, { h = 0, a = 0, seed = 0, fade = 1, tone = 0, soak = 1, twin, k = 0 } = {}) => {
    if (fade <= 0.004 || r <= 0) return
    const X = (x - cam.x) / cam.s
    const Y = (y - cam.y) / cam.s
    const R = r / cam.s
    const H = (h * r) / cam.s
    let grow = type === TYPE.paper ? 1.2 : type === TYPE.blot ? 1.45 : 1.28
    let bx = X
    let by = Y
    let w = type === TYPE.paper ? Math.max(H, R) * grow : (R + H) * grow
    const b = [0, 0, 0, 0]
    let ab = 0
    if (twin) {
      b[0] = (twin.x - cam.x) / cam.s
      b[1] = (twin.y - cam.y) / cam.s
      b[3] = twin.r / cam.s
      b[2] = h * b[3]
      ab = twin.a || 0
      bx = (X + b[0]) / 2
      by = (Y + b[1]) / 2
      w = Math.max(w, (b[3] + b[2]) * grow) + Math.hypot(X - b[0], Y - b[1]) / 2
    }
    if (Math.abs(bx) - w > 1 || Math.abs(by) - w > 1) return
    out.push([bx, by, w, w, X, Y, H, R, ...b, a, k / cam.s, type, seed, fade, tone, soak, ab])
  }

  const isRod = (n) => n.shape === 'rod'

  // the bodies inside an entry. `grown` lets them come up after the cell has parted from its twin
  const bodies = (node, x, y, a, fade, grown) => {
    if (node.kind !== 'entry') return
    const t = smooth(0.1, 1, open(node))
    const c = Math.cos(a)
    const s = Math.sin(a)
    const most = Math.max(0, ...node.kids.map((k) => (k.group ? open(k) : 0)))
    for (const k of node.kids) {
      const px = lerp(k.far.x, k.p.x, t)
      const py = lerp(k.far.y, k.p.y, t)
      const r = lerp(k.far.r, k.p.r, t) * (k.core ? 1 : grown)
      put(k.group ? TYPE.cluster : TYPE[k.shape], x + (px * c - py * s) * node.fs, y + (px * s + py * c) * node.fs, r * node.fs, { a: a + k.p.a, seed: k.seed, fade: on(k) ? fade : fade * (1 - smooth(0.1, 0.8, most)), tone: k.shape === 'grain' ? k.seed : 0 })
      if (k.group && open(k) > 0) bodies(k, k.x, k.y, k.rot, smooth(0.3, 0.8, open(k)), 1)
    }
  }

  // one finished cell of a colony, or a cluster cell with a nucleus for each thing in it
  const leaf = (kid, x, y, r, a, fade, grown) => {
    const into = open(kid)
    if (kid.group) {
      put(TYPE[kid.shape], x, y, r, { h: isRod(kid) ? ROD : 0, a, seed: kid.seed, fade: fade * (1 - 0.7 * smooth(0.5, 1, into)) })
      const f = fade * (1 - smooth(0.25, 0.6, into))
      for (let i = 0; i < Math.min(kid.many, 24); i++) {
        const an = i * 2.39996
        const d = Math.sqrt((i + 0.5) / Math.min(kid.many, 24)) * 0.62 * r
        put(kid.shape === 'cell' || isRod(kid) ? TYPE.core : TYPE.grain, x + Math.cos(an) * d * (isRod(kid) ? 2 : 1), y + Math.sin(an) * d * (isRod(kid) ? 0.7 : 1), r * 0.13 * grown, { seed: i / 24, fade: f })
      }
      if (into > 0) colony(kid, smooth(0.4, 0.8, into))
      return
    }
    put(TYPE[kid.shape], x, y, r, { h: isRod(kid) ? ROD : 0, a, seed: kid.seed, fade })
    bodies(kid, x, y, a, fade, grown)
  }

  const colony = (node, fade) => {
    const g = born[node.key] ?? 1
    const most = Math.max(0, ...node.kids.map(open))
    const dim = (kid) => fade * (on(kid) ? 1 : 1 - 0.9 * smooth(0.1, 0.9, most))
    const at = (q) => [node.x + q.x * node.fs, node.y + q.y * node.fs, q.r * node.fs]
    const kind = node.kids[0].shape

    if (kind === 'crystal') {
      // crystals do not divide: each comes out of the dry mount on its own
      node.kids.forEach((kid, i) => {
        const t = smooth(0, 0.6, g * (1 + 0.5) - (i / node.kids.length) * 0.5 - 0.1)
        const [x, y, r] = at(kid.p)
        if (t > 0) leaf(kid, x, y, r * t, kid.p.a, dim(kid), smooth(0.7, 1, g))
      })
      return
    }

    // the first cell swells, pinches and parts, and its daughters do the same until each entry has its own
    const swell = node.line.depth ? smooth(0, 0.24, g) : smooth(0, 1, g)
    const step = clamp((g - 0.2) / 0.74) * node.line.depth
    const centre = kind !== 'cluster'
    const grow = (q, gen, part) => {
      if (!q.pair) {
        const [x, y, r] = at(q)
        return leaf(q.kid, x, y, r * (gen ? 1 : lerp(0.25, 1, swell)), q.a || 0, dim(q.kid), smooth(0.86, 1, g))
      }
      const t = clamp(step - gen)
      const [x, y, r0] = at(q)
      const r = r0 * (gen ? 1 : lerp(0.25, 1, swell))
      const h = kind === 'rod' ? ROD : 0
      const [m, n] = q.pair
      if (t <= 0) {
        put(TYPE[kind], x, y, r, { h, a: q.a, seed: q.seed, fade })
        if (centre) put(TYPE.core, x, y, r * 0.34, { seed: q.seed, fade })
        return
      }
      if (t >= 1) {
        grow(m, gen + 1)
        grow(n, gen + 1)
        return
      }
      const go = smooth(0.05, 1, t)
      const end = (z) => {
        const [zx, zy, zr] = at(z)
        return { x: lerp(x, zx, go), y: lerp(y, zy, go), r: lerp(r, zr, smooth(0, 0.8, t)), a: lerp(q.a || 0, z.a || 0, go) }
      }
      const one = end(m)
      const two = end(n)
      put(TYPE[kind], one.x, one.y, one.r, { h, a: one.a, seed: q.seed, fade, twin: two, k: Math.min(Math.min(one.r, two.r) * 1.5, Math.hypot(one.x - two.x, one.y - two.y) * 1.1) * (1 - smooth(0.55, 1, t)) })
      if (centre)
        for (const z of [one, two]) {
          // the nuclei part before the cell does
          const ahead = 1 + 0.35 * Math.sin(Math.PI * t)
          put(TYPE.core, x + (z.x - x) * ahead, y + (z.y - y) * ahead, z.r * 0.33, { seed: q.seed, fade })
        }
    }
    grow(node.line, 0)
  }

  for (const part of root.kids) {
    const into = open(part)
    if (part.paper) {
      put(TYPE.paper, part.x, part.y, PAPER.h, { h: PAPER.w / PAPER.h, seed: 0.3 })
      continue
    }
    const wash = smooth(0, 1, into)
    put(TYPE.blot, part.x, part.y, part.wr, { seed: part.seed, tone: BLOT[part.part], fade: part.alone ? 1 : 1 - 0.86 * wash, soak })
    if (part.alone) colony(part, soak)
    else if (into > 0) colony(part, smooth(0.15, 0.6, into))
  }
  // the end label is always there: it carries the name
  put(TYPE.paper, -Math.sign(root.dir || 1) * PAPER.x, 0, PAPER.h, { h: PAPER.w / PAPER.h, seed: 0.7 })
  return out
}
