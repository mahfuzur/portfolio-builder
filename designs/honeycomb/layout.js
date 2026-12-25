// Where every cell sits. All cells of the page share one lattice, so "the six around it" is always true.
//
// A site is [x, r]: r is the row, x counts half cells from the left. Even rows have their cells at odd x, odd
// rows at even x, so the neighbours of a site are x±2 in its own row and x±1 in the rows above and below.
import { widthOf } from './model'

const AROUND = [[2, 0], [1, 1], [-1, 1], [-2, 0], [-1, -1], [1, -1]]
const ANGLE = [0, 60, 120, 180, 240, 300]
const WALK = [[-1, 1], [1, 1], [2, 0], [1, -1], [-1, -1], [-2, 0]]
const key = (x, r) => r * 64 + x
const steps = ([ax, ar], [bx, br]) => {
  const dr = Math.abs(ar - br)
  return dr + Math.max(0, (Math.abs(ax - bx) - dr) / 2)
}

// The order comb is wound in: the centre, then ring after ring, each from its upper left corner and down that side first.
function spiral(rings) {
  const out = [[0, 0]]
  for (let k = 1; k <= rings; k++) {
    let [x, r] = [-k, -k]
    for (const [dx, dr] of WALK)
      for (let i = 0; i < k; i++) {
        out.push([x, r])
        x += dx
        r += dr
      }
  }
  return out
}

// A set of sites that knows what is taken.
class Comb {
  constructor() {
    this.at = new Map()
    this.of = new Map()
  }
  put(id, site) {
    this.at.set(key(...site), id)
    this.of.set(id, site)
  }
  free([x, r]) {
    return !this.at.has(key(x, r))
  }
  near([x, r]) {
    return AROUND.map(([dx, dr]) => [x + dx, r + dr])
  }
  touching([x, r], test) {
    let n = 0
    for (const [dx, dr] of AROUND) {
      const id = this.at.get(key(x + dx, r + dr))
      if (id && test(id)) n++
    }
    return n
  }
}

const least = (list, cost) => {
  let best = null
  let low = Infinity
  for (const x of list) {
    const c = cost(x)
    if (c < low) [best, low] = [x, c]
  }
  return best
}

// Jobs wound round the newest, each project on a free site beside its job. Projects that belong to no job
// gather by the others, away from the jobs. `order` is the way the comb is filled, `inside` its limits.
function growWork(jobs, projects, order, inside, across) {
  const comb = new Comb()
  const isJob = (id) => id.startsWith('experience')
  const isProject = (id) => id.startsWith('projects')
  const next = () => order.find((s) => comb.free(s))
  const linked = jobs.some((j) => projects.some((p) => p.job === j.id))
  if (across) comb.put('caption-experience', next())
  const waiting = []
  let captioned = false
  for (const job of jobs) {
    comb.put(job.id, next())
    const mine = projects.filter((p) => p.job === job.id)
    mine.forEach((p, i) => {
      const open = comb.near(comb.of.get(job.id)).filter((s) => comb.free(s) && inside(s))
      const site = i < 4 && (across ? least(open, (s) => order.findIndex((o) => key(...o) === key(...s))) : least(open, ([x, r]) => -x * 10 + r))
      if (site) comb.put(p.id, site)
      else waiting.push(p)
      if (across && site && !captioned) {
        const spot = least(comb.near(site).filter((s) => comb.free(s) && inside(s)), (s) => order.findIndex((o) => key(...o) === key(...s)))
        if (spot) {
          comb.put('caption-projects', spot)
          captioned = true
        }
      }
    })
  }
  if (!linked) return { comb, waiting: projects }
  const known = new Set(jobs.map((j) => j.id))
  waiting.push(...projects.filter((p) => !p.job || !known.has(p.job)))
  for (const p of waiting) {
    if (across) {
      comb.put(p.id, next())
      continue
    }
    const placed = [...comb.of].filter(([id]) => isProject(id)).map(([, s]) => s)
    const mid = [placed.reduce((n, s) => n + s[0], 0) / placed.length, placed.reduce((n, s) => n + s[1], 0) / placed.length]
    const edge = placed.flatMap((s) => comb.near(s)).filter((s) => comb.free(s) && inside(s))
    comb.put(p.id, least(edge.length ? edge : order.filter((s) => comb.free(s)), (s) => comb.touching(s, isJob) * 5 + steps(s, mid) - s[0] * 0.2))
  }
  if (!across) {
    const beside = (test, not, side) => {
      const spots = [...comb.of].filter(([id]) => test(id)).flatMap(([, s]) => comb.near(s)).filter((s) => comb.free(s) && inside(s))
      return least(spots, (s) => comb.touching(s, not) * 6 - comb.touching(s, test) + side * s[0] * 0.5 + s[1] * 0.6)
    }
    comb.put('caption-experience', beside(isJob, isProject, 1) || next())
    comb.put('caption-projects', beside(isProject, isJob, -1) || next())
  }
  return { comb, waiting: [] }
}

// A cluster of its own: the caption in the middle and the cells round it, begun at one of six corners.
function flower(ids, first) {
  const ring = spiral(1).slice(1)
  const rest = spiral(6).slice(7)
  const sites = [[0, 0], ...ring.slice(first), ...ring.slice(0, first), ...rest]
  return ids.map((id, i) => [id, sites[i]])
}

const LETTER = 0.55 // the width of an average letter of the name, in ems

// The largest size, in cell widths, at which the name takes no more than `most` lines of `width`.
function nameSize(name, width, most, top, low) {
  const words = name.replace(/-(?=\S)/g, '- ').split(/\s+/).map(widthOf)
  // one line, when it can still be a large one
  const single = width / (widthOf(name) * LETTER)
  if (single >= top * 0.75) return { size: Math.min(single, top), lines: 1 }
  for (let size = top; size > low; size -= 0.01) {
    const room = width / (size * LETTER)
    let lines = 1
    let used = 0
    if (words.some((w) => w > room)) continue
    for (const w of words) {
      if (used && used + 1 + w > room) {
        lines++
        used = w
      } else used += (used ? 1 : 0) + w
    }
    if (lines <= most) return { size, lines }
  }
  return { size: low, lines: Math.ceil((widthOf(name) * low * LETTER) / width) + 1 }
}

const linesOf = (text, width, size) => Math.ceil((widthOf(text) * size * 0.47) / width + 0.25)

const KINDS = {
  wide: { cols: 11, caps: [[4, 5, 4], [3, 4, 5, 4, 3]], text: 3.8, under: 3.8, name: [2, 0.6, 0.3] },
  middle: { cols: 7, caps: [[4, 5, 4], [3, 4, 5, 4, 3]], text: 3.8, under: 3.8, name: [2, 0.6, 0.3] },
  narrow: { cols: 3, caps: [[2, 3, 2], [2, 3, 2, 3], [2, 3, 2, 3, 2]], text: 1.9, under: 1.9, name: [4, 0.42, 0.19] },
}

// The smallest cap that holds the name with its sentence, and also what lies under it.
function planCap(m, kind) {
  const { caps, text, under, name } = KINDS[kind]
  const [most, top, low] = name
  const { size, lines } = nameSize(m.name, text, most, top, low)
  const body = kind === 'narrow' ? 0.128 : 0.142
  const head = lines * size * 1.02 + 0.1
  const front =
    head +
    (m.role ? linesOf(m.role, text, 0.125) * 0.17 : 0) +
    (m.where ? 0.17 : 0) +
    (m.line ? linesOf(m.line, text, body) * body * 1.42 + 0.1 : 0) +
    (m.rest.length ? 0.4 : 0) +
    (kind === 'narrow' ? 0.42 : 0.26)
  const beneath = m.rest.length ? head + m.rest.reduce((n, p) => n + linesOf(p, under, body) * body * 1.45 + 0.07, 0) + 0.42 : 0
  const need = Math.max(front, beneath)
  const rows = caps.find((c) => c.length * 0.866 - 0.32 >= need) || caps[caps.length - 1]
  return { rows, size }
}

export function plan(m, shown, kind) {
  const { cols } = KINDS[kind]
  const last = cols * 2 - 1
  const inField = ([x]) => x >= 1 && x <= last
  const field = new Comb()
  const cap = planCap(m, kind)
  const narrow = kind === 'narrow'

  // the cap: its middle row, five cells across (three on a phone), always falls on an even row
  const top = !narrow && cap.rows.length === 5 ? 0 : 1
  const capSites = cap.rows.flatMap((n, i) => Array.from({ length: n }, (_, c) => [cols - n + 1 + c * 2, top + i]))
  capSites.forEach((s, i) => field.put(`cap-${i}`, s))
  const capEnd = top + cap.rows.length - 1
  const capMid = top + (cap.rows.length - 1) / 2
  let floor = capEnd // the lowest row in use

  const isCap = (id) => id.startsWith('cap-')
  const isOther = (id) => !isCap(id)
  const settle = (pairs) => {
    for (const [id, s] of pairs) {
      field.put(id, s)
      floor = Math.max(floor, s[1])
    }
  }

  // notes about the person are set against the cap, since they are about the same thing
  const notes = shown.about.map((c) => c.id)
  if (notes.length) {
    const rim = []
    for (const s of capSites) for (const n of field.near(s)) if (field.free(n) && inField(n) && !rim.some((o) => key(...o) === key(...n))) rim.push(n)
    const turn = ([x, r]) => (Math.atan2((r - capMid) * 0.866, (x - cols) / 2) * 180) / Math.PI
    const below = rim.filter(([, r]) => r > capEnd).sort((a, b) => a[0] - b[0])
    const right = rim.filter(([x, r]) => x > cols && r >= 0 && r <= capEnd).sort((a, b) => turn(a) - turn(b))
    const spots = narrow ? below : right.length >= notes.length ? right.slice(Math.ceil((right.length - notes.length) / 2)) : right
    const here = notes.slice(0, spots.length)
    settle(here.map((id, i) => [id, spots[i]]))
    const others = notes.slice(here.length)
    for (const id of others) {
      const free = [...field.of].filter(([n]) => n.startsWith('about')).flatMap(([, s]) => field.near(s)).filter((s) => field.free(s) && inField(s) && s[1] >= 0)
      settle([[id, least(free, ([x, r]) => (narrow ? r * 10 + Math.abs(x - cols) : r + Math.abs(x - last) * 0.2))]])
    }
    // the sites are chosen; now fill them in reading order
    const chosen = others.map((id) => field.of.get(id)).sort((a, b) => a[1] - b[1] || a[0] - b[0])
    settle(others.map((id, i) => [id, chosen[i]]))
  }

  if (narrow) {
    // one cluster under another. Each is wound to and fro down the strip, so what follows always touches what came before
    const strip = (from) => {
      const out = []
      for (let r = from; r < from + 60; r++) {
        const row = r % 2 ? [2, 4] : [1, 3, 5]
        out.push(...((r - from) % 2 ? row.reverse() : row).map((x) => [x, r]))
      }
      return out
    }
    const list = (ids) => {
      const order = strip(floor + 2)
      settle(ids.map((id, i) => [id, order[i]]))
    }
    let left = shown.projects
    if (shown.experience.length) {
      const from = floor + 2
      const { comb, waiting } = growWork(shown.experience, shown.projects, strip(from), (s) => inField(s) && s[1] >= from, true)
      settle(comb.of)
      left = waiting
    }
    if (left.length) list(['caption-projects', ...left.map((p) => p.id)])
    if (shown.education.length) list(['caption-education', ...shown.education.map((c) => c.id)])
    for (const g of shown.skills) list([`caption-${g.id}`, ...g.items.map((c) => c.id)])
    if (shown.contact.length) list(['caption-contact', ...shown.contact.map((c) => c.id)])
  } else {
    // finds the cheapest place on the field for one of several shapes, clear of what is there
    const fit = (shapes, cost) => {
      let best = null
      let low = Infinity
      for (const shape of shapes)
        for (let r = -4; r <= floor + 12; r++)
          for (let x = 1; x <= last; x++) {
            if ((x + r) % 2 === 0) continue
            const sites = shape.map(([, [dx, dr]]) => [x + dx, r + dr])
            if (sites.some((s) => s[1] < 0 || !inField(s) || !field.free(s))) continue
            // the small cells of a skill never reach their neighbours, so they count for less
            const touch = sites.reduce((n, s, i) => n + field.touching(s, isOther) * (shape[i][0].startsWith('skills') ? 0.3 : 1), 0)
            const deep = Math.max(...sites.map((s) => s[1]))
            const high = Math.min(...sites.map((s) => s[1]))
            const mid = sites.reduce((n, s) => n + s[0], 0) / sites.length
            const c = cost({ r, deep, high, touch, mid, over: Math.max(0, deep - floor) })
            if (c < low) [best, low] = [shape.map(([id, [dx, dr]]) => [id, [x + dx, r + dr]]), c]
          }
      return best
    }
    const petals = (ids) => (ids.length === 1 ? [flower(ids, 0)] : [0, 1, 2, 3, 4, 5].map((i) => flower(ids, i)))

    if (shown.education.length) settle(fit(petals(['caption-education', ...shown.education.map((c) => c.id)]), ({ touch, deep, mid }) => touch * 50 + deep * 10 - mid))

    // the work hangs from the lower edge of the cap
    const width = Math.min(cols, 8)
    const limits = ([x]) => Math.abs(x) <= width - 1
    const order = spiral(9).filter(limits)
    let left = shown.projects
    if (shown.experience.length) {
      const { comb, waiting } = growWork(shown.experience, shown.projects, order, limits, false)
      left = waiting
      if (waiting.length || !shown.projects.length) {
        const spots = [...comb.of.values()].flatMap((s) => comb.near(s)).filter((s) => comb.free(s) && limits(s))
        comb.put('caption-experience', least(spots, ([x, r]) => r * 2 + x * 0.5 + Math.abs(x) * 0.3))
      }
      const aside = left.length ? cols * 0.55 : cols
      // a short list hangs under the middle of the cap; a very short one leaves a row of outline between
      const few = shown.experience.length < 7
      const under = capEnd + (comb.of.size < 4 ? 2 : 1)
      settle(fit([[...comb.of]], ({ touch, deep, high, mid }) => touch * 40 + deep * 10 + Math.abs(mid - aside) * 3 + (few && high < under ? 500 : 0)))
    }
    if (left.length) settle(fit(petals(['caption-projects', ...left.map((p) => p.id)]), ({ touch, deep, mid }) => touch * 60 + deep * 10 + Math.abs(mid - cols * 1.5) * 2))

    // skills go wherever there is still room between the others, the largest group first
    const sided = { left: 0, right: 0 }
    for (const g of [...shown.skills].sort((a, b) => b.items.length - a.items.length)) {
      const spot = fit(petals([`caption-${g.id}`, ...g.items.map((c) => c.id)]), ({ touch, r, mid, over }) => touch * 45 + over * 30 + r * 2 + (mid < cols ? sided.left : sided.right) * 3 - Math.abs(mid - cols) * 0.8)
      const mid = spot.reduce((n, [, s]) => n + s[0], 0) / spot.length
      sided[mid < cols ? 'left' : 'right'] += spot.length
      settle(spot)
    }

    // contact lies along the bottom
    const ids = shown.contact.length ? ['caption-contact', ...shown.contact.map((c) => c.id)] : []
    let row = floor + 1
    const clear = (r) => Array.from({ length: cols }, (_, c) => [r % 2 ? c * 2 + 2 : c * 2 + 1, r]).filter(inField)
    if (ids.length) {
      const wide = Math.min(ids.length, cols - 1)
      const middle = (r) => {
        const sites = clear(r)
        return sites.slice(Math.floor((sites.length - wide) / 2)).slice(0, wide)
      }
      if (middle(row).some((s) => field.touching(s, () => true))) row++
      for (let i = 0; i < ids.length; i += wide) {
        const sites = middle(row++)
        settle(ids.slice(i, i + wide).map((id, n) => [id, sites[n]]))
      }
    }
  }

  // read from the right, the whole comb is turned round; the cells themselves are the same either way
  const flip = (x) => (m.rtl ? cols * 2 - x : x)
  const sites = {}
  for (const [id, [x, r]] of field.of) if (!isCap(id)) sites[id] = [flip(x), r]

  // the wall a project shares with its job
  const walls = {}
  for (const p of shown.projects) {
    const a = p.job && sites[p.job]
    const b = sites[p.id]
    if (!a || !b) continue
    const i = AROUND.findIndex(([dx, dr]) => a[0] + dx === b[0] && a[1] + dr === b[1])
    if (i >= 0) walls[p.id] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ANGLE[i]]
  }

  // which cells lie around which
  const by = new Map(Object.entries(sites).map(([id, s]) => [key(...s), id]))
  const around = {}
  for (const [id, [x, r]] of Object.entries(sites)) around[id] = AROUND.map(([dx, dr]) => by.get(key(x + dx, r + dr))).filter(Boolean)

  const rows = [...field.of.values()].map((s) => s[1])
  const first = Math.min(...rows)
  return {
    cols,
    sites,
    walls,
    around,
    first,
    rows: Math.max(...rows) - first + 1,
    cap: { sites: capSites.map(([x, r]) => [x - cols, r - capMid]), mid: capMid, rows: cap.rows.length, size: cap.size },
  }
}
