// Grows a specimen from words: the same words always give the same drawing.
import { TAU, chance, hash, mix, range, sheet } from './pen'
import { LEAVES } from './leaves'
import { SHELLS } from './shells'
import { SEEDS } from './seeds'
import { feather } from './feathers'

export const PLATE = { w: 460, h: 640 }

// three paints for each plate: a main wash that runs from one colour to another, a second and a third
const PAINTS = {
  leaf: [
    [['moss', 'ochre'], ['ochre', 'rust'], ['moss', 'moss']],
    [['moss', 'sky'], ['ochre', 'moss'], ['rust', 'ochre']],
    [['ochre', 'moss'], ['rust', 'ochre'], ['moss', 'ochre']],
    [['rust', 'ochre'], ['moss', 'ochre'], ['rust', 'moss']],
    [['moss', 'moss'], ['rust', 'rust'], ['ochre', 'moss']],
  ],
  shell: [
    [['ochre', 'sky'], ['rust', 'ochre'], ['sky', 'moss']],
    [['sky', 'ochre'], ['rust', 'rust'], ['ochre', 'rust']],
    [['sky', 'sky'], ['ochre', 'rust'], ['moss', 'sky']],
    [['ochre', 'ochre'], ['moss', 'moss'], ['sky', 'moss']],
    [['rust', 'ochre'], ['sky', 'sky'], ['moss', 'ochre']],
  ],
  feather: [
    [['sky', 'moss'], ['ink', 'rust'], ['ochre', 'rust']],
    [['ochre', 'rust'], ['ink', 'ink'], ['sky', 'sky']],
    [['moss', 'ochre'], ['rust', 'ink'], ['sky', 'moss']],
    [['rust', 'ochre'], ['ink', 'moss'], ['ochre', 'ochre']],
    [['sky', 'sky'], ['ink', 'ink'], ['rust', 'ochre']],
  ],
  seed: [
    [['ochre', 'moss'], ['rust', 'ochre'], ['ochre', 'rust']],
    [['moss', 'ochre'], ['ochre', 'rust'], ['rust', 'ochre']],
    [['moss', 'sky'], ['rust', 'rust'], ['ochre', 'moss']],
  ],
}
const KINDS = { leaf: LEAVES, shell: SHELLS, seed: SEEDS }

// `seed` is the owner's own word: changing it grows another set of specimens
export function grow(kind, words, { share = 1, seed = '', small = false } = {}) {
  const n = hash(`${seed}${kind} ${words}`)
  const r = chance(n)
  const draw = r.pick(KINDS[kind])
  const paints = r.pick(PAINTS[kind])
  const s = sheet(n)
  const { name, order } = draw(s, r)
  const box = { x: PLATE.w / 2, y: 304, w: 342, h: 532 }
  const out = s.finish(small ? { box, share, wobble: 4, eps: 2.4, small } : { box, share })
  // the part names in the order they should be used, each only once and only when it was drawn
  const parts = [...new Set(order)].filter((p) => out.spots[p])
  return { ...out, name, parts, paints, seed: n, view: around(box.x, box.y, out) }
}

// a thumbnail's frame: close around the drawing
const around = (x, y, { width, height }) => [x - width / 2 - 14, y - height / 2 - 14, width + 28, height + 28].map(Math.round).join(' ')

// up to nine feathers on one plate, in rows
export function growFeathers(items, { seed = '', w = PLATE.w, h = PLATE.h } = {}) {
  const n = items.length
  const cols = n <= 1 ? 1 : n === 2 || n === 4 ? 2 : 3
  const rows = Math.ceil(n / cols)
  const cw = w / cols
  const ch = h / rows
  const cells = items.map((item, i) => {
    const row = Math.floor(i / cols)
    const inRow = Math.min(cols, n - row * cols)
    const x = (i % cols) * cw + cw / 2 + ((cols - inRow) * cw) / 2
    const s = sheet(hash(`${seed}feather ${item.word}`))
    const { name } = feather(s, `f${i}`, item.word, item.family, seed, rows > 2 ? 0.72 : rows > 1 ? 0.45 : 0.1)
    const label = 48
    const top = row * ch
    const box = { x, y: top + (ch - label) / 2 + 2, w: cw * 0.94, h: Math.min(ch - label - 10, 380) }
    const out = s.finish({ box, wide: rows < 2 })
    const f = chance(hash(`${seed}family ${item.family}`))
    return { ...out, name, paints: f.pick(PAINTS.feather), view: around(x, box.y, out), x, y: box.y + out.height / 2 + 4, w: cw }
  })
  return { cells, cols, rows }
}

// the loose pool of sky every specimen floats on
export function pool(seed) {
  const r = chance(seed ^ 0x51f0)
  const c = [230 + r.between(-34, 34), 300 + r.between(-50, 40)]
  const knots = range(9).map(() => r.between(0.72, 1.16))
  const rx = r.between(128, 158)
  const ry = r.between(168, 214)
  const pts = range(55).map((i) => {
    const t = (i / 54) * 9
    const f = t % 1
    const k = mix(knots[Math.floor(t) % 9], knots[(Math.floor(t) + 1) % 9], f * f * (3 - 2 * f))
    const a = (i / 54) * TAU
    return `${Math.round(c[0] + Math.cos(a) * rx * k)} ${Math.round(c[1] + Math.sin(a) * ry * k)}`
  })
  return `M${pts.join('L')}z`
}
