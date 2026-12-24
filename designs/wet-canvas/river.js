import { hash, seeded } from './strokes'
import { farShore, line, MOTIFS, sky, spring } from './motifs'

/*
 * The mural: one river, one scene for the years of study and one for each job.
 * Every scene is painted on its own canvas, but in coordinates shared with its neighbours,
 * so strokes run over the joins and the wall reads as a single wide picture.
 */
export const RATIO = 1.27

// the surface of the river, u scenes along
export const riverY = (u) => 0.8 + 0.022 * Math.sin(u * 2.7 + 0.6) + 0.012 * Math.sin(u * 5.1)

// Gives every chapter its picture. `tags` maps a company name to a motif; any other job gets one
// from a hash of its title, moved on by one when its neighbours already have it.
export function castScenes(chapters, tags = {}) {
  const names = Object.keys(MOTIFS)
  const used = []
  return chapters.map((c, i) => {
    const seed = hash(`${c.title}|${c.sub}|${i}`)
    const last = i === chapters.length - 1
    if (c.kind === 'study') return { draw: spring, seed, label: 'a spring coming down between rocks, where the river starts' }
    if (c.kind === 'early') return { draw: farShore(c.jobs.length), seed, last, label: 'a far shore with a small house for each early job' }
    let k = names.indexOf(tags[c.sub] || tags[c.title])
    if (k < 0) {
      k = hash(c.title + c.sub) % names.length
      // no motif comes back until most of the others have been used
      for (let n = 0; n < names.length && used.slice(-7).includes(k); n++) k = (k + 1) % names.length
    }
    used.push(k)
    const [draw, label] = MOTIFS[names[k]]
    return { draw, seed, last, label: `${label}${last ? ', under a rising sun' : ''}` }
  })
}

function paintScene(P, scene, i) {
  const rand = seeded(scene.seed)
  const skies = [P.NAP, P.CEL, P.NAP, [P.celadon, P.NAP[1]]]
  const list = sky(scene.last ? P.CEL : skies[(scene.seed + i) % 4], (scene.seed % 97) / 11)
  // the present always has the sun in it
  if (scene.last) list.push(line([[0.83, 0.13], [0.875, 0.095], [0.905, 0.135], [0.87, 0.175], [0.84, 0.15], [0.87, 0.13]], 0.05, P.OCHRE, 0.35, 0.4, { dry: 0.1, body: 1.25 }))
  return [...list, ...scene.draw(P, rand)]
}

// from and to are in scenes; the ends stop just short of the wall's end, so they stay ragged
function water(P, from, to) {
  const a = from + 0.03
  const b = to - 0.03
  const pts = (dy) => {
    const n = Math.max(3, Math.ceil((to - from) * 6))
    return Array.from({ length: n + 1 }, (_, j) => {
      const u = a + ((b - a) * j) / n
      return [u, riverY(u) + dy]
    })
  }
  const long = { steady: true, dry: 0.4 }
  const d = 1.15
  return [
    line([[a + 0.02, 0.75], [(a + b) / 2, 0.746], [b - 0.03, 0.75]], 0.026, P.CEL, 0, d, { ...long, seed: 3 }),
    line(pts(0.075), 0.062, P.DEEP, 0.06, d, { ...long, seed: 5 }),
    line(pts(0.032), 0.042, P.PRU, 0.14, d, { ...long, seed: 7 }),
    line(pts(0.142), 0.026, P.MID, 0.24, d, { ...long, dry: 1, load: 0.72, seed: 9 }),
    line(pts(0.012), 0.005, P.LINEN, 0.34, d, { ...long, dry: 1, load: 0.62, seed: 2 }),
  ]
}

const shift = (list, dx, at) => list.map((s, k) => ({ ...s, p: s.p.map(([x, y]) => [x + dx, y]), at: s.at + at, seed: (s.seed ?? k * 1.37 + 0.4) % 11 }))

/*
 * One canvas of the wall: the scene at place `at` of the scenes, listed in wall order from the left.
 * What the neighbours paint over the join comes with it, in the same order on both canvases.
 */
export function wallScene(P, scenes, at) {
  const one = (j) => (scenes[j] ? shift(paintScene(P, scenes[j], scenes[j].index), j - at, j === at ? 0.1 : 0) : [])
  const quick = (list, start) => list.map((s) => ({ ...s, at: start + s.at * 0.02, d: 0.05 }))
  // at the two ends of the wall the paint stops short of the edge, a little differently in every stroke
  const ragged = (list) =>
    list.map((s, k) => {
      const e = 0.045 + ((k * 7) % 5) * 0.007
      return { ...s, p: s.p.map(([x, y]) => [Math.min(at === scenes.length - 1 ? 1 - e : 9, Math.max(at === 0 ? e : -9, x)), y]) }
    })
  return [
    ...quick(one(at - 1), 0),
    ...ragged(one(at)),
    ...quick(one(at + 1), 2),
    ...shift(water(P, 0, scenes.length), -at, 1.25),
  ]
}

/*
 * One chapter by itself, with the boat in it, for screens that stack them. `ratio` is width over height:
 * on an upright canvas the scene stands in the lower part, under more sky.
 */
export function chapterScene(P, scene, i, n, ratio) {
  const k = Math.min(1, (ratio * 1.16) / RATIO)
  const wide = (RATIO * k) / ratio
  const place = (list) =>
    list.map((s) => ({ ...s, p: s.p.map(([x, y]) => [0.5 + (x - 0.5) * wide, 1 - (1 - y) * k]), r: s.r * k }))
  const cy = riverY(i + 0.5) + 0.035
  const size = 0.23
  const moored = boatlet(P).map((s) => ({
    ...s,
    p: s.p.map(([x, y]) => [0.5 + ((x - 0.5) * size * BOAT) / RATIO, cy + (y - 0.86) * size]),
    r: s.r * size,
    at: s.at * 0.6 + 2.2,
  }))
  const above = 1 - k
  const heaven = above > 0.05 ? [line([[-0.05, above * 0.62], [0.5, above * 0.5], [1.05, above * 0.66]], above * 0.5 + 0.05, i % 2 ? P.CEL : P.NAP, 0, 0.6, { dry: 0.9, seed: i + 1.3 })] : []
  // the river enters and leaves off the edge of the canvas, except at its two ends
  const from = i === 0 ? i : i - 1
  const to = i === n - 1 ? i + 1 : i + 2
  return [...heaven, ...place([...paintScene(P, scene, i), ...shift(water(P, from, to), -i, 1.1), ...moored])]
}

/* The small sailing boat that keeps pace. Its canvas is as high as it is wide. */
export const BOAT = 1
export const boatlet = (P) => [
  line([[0.52, 0.2], [0.68, 0.44], [0.82, 0.68]], 0.07, P.LINEN, 0, 0.3, { dry: 0.1, body: 1.2 }),
  line([[0.53, 0.3], [0.58, 0.5], [0.64, 0.68]], 0.085, P.LINEN, 0.12, 0.3, { dry: 0.1, body: 1.2 }),
  line([[0.52, 0.4], [0.53, 0.68]], 0.05, P.LINEN, 0.2, 0.2, { dry: 0.1, body: 1.2 }),
  line([[0.44, 0.26], [0.33, 0.5], [0.22, 0.68]], 0.05, P.NAP, 0.25, 0.3, { dry: 0.1, body: 1.2 }),
  line([[0.43, 0.42], [0.36, 0.67]], 0.06, P.NAP, 0.35, 0.2, { dry: 0.1, body: 1.2 }),
  line([[0.48, 0.82], [0.48, 0.08]], 0.014, P.INKS, 0.45, 0.25, { dry: 0 }),
  line([[0.5, 0.1], [0.58, 0.115], [0.66, 0.1]], 0.026, P.VER, 0.6, 0.15, { dry: 0, taper: true }),
  line([[0.1, 0.77], [0.26, 0.87], [0.5, 0.89], [0.74, 0.87], [0.92, 0.75]], 0.062, P.INKS, 0.55, 0.3, { dry: 0.1, body: 1.2 }),
  line([[0.16, 0.79], [0.3, 0.85], [0.52, 0.865]], 0.014, P.VER, 0.8, 0.2, { taper: true, dry: 0.1 }),
]
