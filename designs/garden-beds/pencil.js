// The coloured pencils: a steady random hand, wobbly lines, and the edges and textures of the plan
// (timber, soil, gravel, hedge, paper), each made as a small picture for the stylesheet to stretch or repeat.

export const f = (n) => Math.round(n * 10) / 10

// the same seed always draws the same line, in the build and in the browser
export function random(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// a straight line as a hand draws it
function line(rand, x1, y1, x2, y2, amp = 0.9, step = 26) {
  const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / step))
  let d = `M${f(x1)} ${f(y1)}`
  for (let i = 1; i <= n; i++) {
    const t = i / n
    const m = t - 0.5 / n
    const wob = () => (rand() - 0.5) * 2 * amp
    d += `Q${f(x1 + (x2 - x1) * m + wob())} ${f(y1 + (y2 - y1) * m + wob())} ${f(x1 + (x2 - x1) * t)} ${f(y1 + (y2 - y1) * t + (i < n ? wob() * 0.4 : 0))}`
  }
  return d
}

const picture = (w, h, body) =>
  `url("data:image/svg+xml,${`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`
    .replace(/"/g, "'")
    .replace(/%/g, '%25')
    .replace(/#/g, '%23')
    .replace(/</g, '%3C')
    .replace(/>/g, '%3E')
    .replace(/\s+/g, ' ')}")`

// diagonal pencil strokes that carry on across the edges of a tile
function hatch(rand, w, h, n, len, colors, width = 1.4) {
  let out = ''
  for (let i = 0; i < n; i++) {
    const x = rand() * w
    const y = rand() * h
    const l = len * (0.5 + rand())
    const dx = l * 0.72 + rand() * 3
    const dy = -l * (0.55 + rand() * 0.14)
    const c = colors[i % colors.length]
    for (const ox of [0, x + dx > w ? -w : null])
      for (const oy of [0, y + dy < 0 ? h : null])
        if (ox !== null && oy !== null) out += `<path d='M${f(x + ox)} ${f(y + oy)}q${f(dx / 2 + 1)} ${f(dy / 2 + 1)} ${f(dx)} ${f(dy)}' stroke='${c}' stroke-width='${f(width * (0.7 + rand() * 0.7))}'/>`
  }
  return out
}
const strokes = (body, opacity = 1) => `<g fill='none' stroke-linecap='round' opacity='${opacity}'>${body}</g>`

// Pictures cut in nine by border-image. `cut` is the width of the edge that is never stretched.
function timber(rand, { wood, woodDark, edge }) {
  const [w, b] = [260, 14]
  const plank = (x, y, pw, ph) => {
    const flat = pw > ph
    let g = ''
    for (let i = 1; i < 4; i++) g += flat ? line(rand, x + 6, y + (ph * i) / 4, x + pw - 6, y + (ph * i) / 4, 1, 40) : line(rand, x + (pw * i) / 4, y + 6, x + (pw * i) / 4, y + ph - 6, 1, 40)
    const box = line(rand, x, y, x + pw, y) + line(rand, x + pw, y, x + pw, y + ph) + line(rand, x + pw, y + ph, x, y + ph) + line(rand, x, y + ph, x, y)
    return `<rect x='${x}' y='${y}' width='${pw}' height='${ph}' fill='${wood}'/><path d='${g}' stroke='${woodDark}' stroke-width='1' fill='none' opacity='.65'/><path d='${box}' stroke='${edge}' stroke-width='1.5' fill='none' stroke-linecap='round'/>`
  }
  const nail = (x, y) => `<circle cx='${x}' cy='${y}' r='1.3' fill='${edge}'/>`
  return picture(
    w,
    w,
    plank(1, b, b - 2, w - 2 * b) + plank(w - b + 1, b, b - 2, w - 2 * b) + plank(1, 1, w - 2, b - 1.5) + plank(1, w - b + 0.5, w - 2, b - 1.5) + nail(7, 5) + nail(7, 10) + nail(w - 7, 5) + nail(w - 7, 10) + nail(7, w - 5) + nail(7, w - 10) + nail(w - 7, w - 5) + nail(w - 7, w - 10)
  )
}

function glazing(rand, { edge }) {
  const [w, b] = [260, 12]
  const box = (i) => line(rand, i, i, w - i, i) + line(rand, w - i, i, w - i, w - i) + line(rand, w - i, w - i, i, w - i) + line(rand, i, w - i, i, i)
  const corner = (x, y, dx, dy) => `M${x} ${y}L${x + dx * b} ${y + dy * b}`
  return picture(
    w,
    w,
    `<path fill='#fbf7ea' fill-rule='evenodd' d='M0 0H${w}V${w}H0ZM${b} ${b}V${w - b}H${w - b}V${b}Z'/><path d='${box(1)}${box(b - 1)}${corner(1, 1, 1, 1)}${corner(w - 1, 1, -1, 1)}${corner(1, w - 1, 1, -1)}${corner(w - 1, w - 1, -1, -1)}' fill='none' stroke='${edge}' stroke-width='1.4' stroke-linecap='round'/>`
  )
}

// a sheet with a drawn outline: the sign, the note, the slips, the shed door
function sheet(rand, { fill, edge, width = 1.4, b = 10, twice = false, shade = '' }) {
  const w = 240
  const box = (i) => line(rand, i, i, w - i, i, 1.1) + line(rand, w - i, i, w - i, w - i, 1.1) + line(rand, w - i, w - i, i, w - i, 1.1) + line(rand, i, w - i, i, i, 1.1)
  return picture(
    w,
    w,
    `<rect x='2' y='2' width='${w - 4}' height='${w - 4}' fill='${fill}'/>${shade ? `<path d='${line(rand, 5, w - 3.6, w - 4, w - 3.6)}${line(rand, w - 3.6, 5, w - 3.6, w - 4)}' stroke='${shade}' stroke-width='3' fill='none' opacity='.55'/>` : ''}<path d='${box(2)}' stroke='${edge}' stroke-width='${width}' fill='none' stroke-linecap='round'/>${twice ? `<path d='${box(b - 2.5)}' stroke='${edge}' stroke-width='1' fill='none' opacity='.7'/>` : ''}`
  )
}

// a wooden marker lying by its row, its point towards the plants' first one
function marker(rand, { flip }) {
  const [w, h] = [200, 60]
  const shape = `M2 30L14 3.5Q100 1.5 194 3Q199 30 194 57Q100 58.5 14 56.5Z`
  const g = line(rand, 16, 17, 190, 17, 1, 40) + line(rand, 12, 31, 193, 31, 1, 40) + line(rand, 16, 45, 190, 45, 1, 40)
  return picture(w, h, `<g${flip ? ` transform='translate(${w} 0) scale(-1 1)'` : ''}><path d='${shape}' fill='#ecd3a2'/><path d='${g}' stroke='#cfa968' stroke-width='1.1' fill='none' opacity='.6'/><path d='${shape}' fill='none' stroke='#7b5730' stroke-width='1.5' stroke-linejoin='round'/></g>`)
}

// a clipped hedge: a band of small round heads that repeats along each side of the plot
function hedge(rand, { leaf, deep, edge }) {
  const w = 132
  const b = 28
  const step = 19
  const spots = []
  for (let i = 0; i < 6; i++) {
    const t = b - step / 2 + i * step
    if (i > 0 && i < 5) spots.push([t, b / 2], [t, w - b / 2], [b / 2, t], [w - b / 2, t])
  }
  // the heads that straddle a cut have to match on both sides of it
  for (const t of [b - step / 2, w - b + step / 2]) spots.push([t, b / 2], [t, w - b / 2], [b / 2, t], [w - b / 2, t])
  const lobes = (x, y, r) => {
    let d = ''
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.35
      const c = ((i + 1) / 9) * Math.PI * 2 + 0.35
      d += `${i ? '' : `M${f(x + r * Math.cos(a))} ${f(y + r * Math.sin(a))}`}Q${f(x + r * 1.28 * Math.cos((a + c) / 2))} ${f(y + r * 1.28 * Math.sin((a + c) / 2))} ${f(x + r * Math.cos(c))} ${f(y + r * Math.sin(c))}`
    }
    return d + 'Z'
  }
  const head = ([x, y]) =>
    `<path d='${lobes(x, y, 9.6)}' fill='${deep}' stroke='${edge}' stroke-width='1.2'/><path d='${lobes(x - 0.8, y - 0.8, 6)}' fill='${leaf}'/><path d='M${x - 4} ${y + 1}q2 -4 5 -4M${x} ${y + 5}q4 0 5 -4M${x - 5} ${y - 4}q2 -2 4 -2' stroke='${edge}' stroke-width='.9' fill='none' opacity='.55'/>`
  return picture(w, w, spots.map(head).join(''))
}

const TILES = {
  soil: (rand, c) => picture(280, 280, `<rect width='280' height='280' fill='${c.soil}'/>${strokes(hatch(rand, 280, 280, 210, 26, [c.soilDark, c.soilLight, c.soilDark, c.soilMid], 1.7), 0.5)}${Array.from({ length: 26 }, () => `<circle cx='${f(6 + rand() * 268)}' cy='${f(6 + rand() * 268)}' r='${f(0.8 + rand() * 1.5)}' fill='${rand() > 0.45 ? c.soilLight : '#c9b796'}' opacity='.6'/>`).join('')}`),
  gravel: (rand, c) =>
    picture(
      220,
      220,
      Array.from({ length: 120 }, () => {
        const [x, y, r] = [6 + rand() * 208, 6 + rand() * 208, 1.3 + rand() * 2.2]
        return `<ellipse cx='${f(x)}' cy='${f(y)}' rx='${f(r * 1.25)}' ry='${f(r)}' transform='rotate(${f(rand() * 180)} ${f(x)} ${f(y)})' fill='${rand() > 0.5 ? c.stone : c.stoneLight}' stroke='${c.stoneEdge}' stroke-width='.8'/>`
      }).join('')
    ),
  squares: (rand, c) => picture(24, 24, `<path d='M0 .5H24M.5 0V24' stroke='${c.rule}' stroke-width='1' fill='none'/>`),
  boards: (rand, c) => picture(66, 200, `<rect width='66' height='200' fill='${c.door}'/><path d='${line(rand, 1, 0, 1, 200)}${line(rand, 23, 0, 23, 200)}${line(rand, 45, 0, 45, 200)}' stroke='${c.doorEdge}' stroke-width='1.6' fill='none'/>${strokes(hatch(rand, 66, 200, 34, 18, [c.doorLight], 1.2), 0.35)}`),
  roof: (rand, c) =>
    picture(
      88,
      36,
      `<rect width='88' height='36' fill='${c.roof}'/>${[0, 18].map((y, k) => [0, 1, 2, 3, 4].map((i) => `<path d='M${i * 22 - (k ? 11 : 0)} ${y}v11q11 9 22 0v-11' fill='none' stroke='${c.roofDark}' stroke-width='1.3'/>`).join('')).join('')}${strokes(hatch(rand, 88, 36, 26, 11, [c.roofDark, c.roofLight], 1), 0.4)}`
    ),
  glass: (rand, c) => picture(84, 84, `<rect width='84' height='84' fill='${c.glass}'/>${strokes(hatch(rand, 84, 84, 22, 22, ['#ffffff', c.glassDark], 1.6), 0.5)}<path d='${line(rand, 0, 1, 84, 1)}${line(rand, 1, 0, 1, 84)}' stroke='#fbf7ea' stroke-width='3' fill='none'/>`),
  // the tooth of the paper: where the pencil skipped, the paper shows. It lies over everything that is drawn.
  tooth: (rand, c) =>
    picture(
      240,
      240,
      `<filter id='t' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.5 .62' numOctaves='2' seed='4' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${c.r} 0 0 0 0 ${c.g} 0 0 0 0 ${c.b} 1.25 0 0 0 -.6'/></filter><rect width='240' height='240' filter='url(#t)'/>`
    ),
}

const parse = (hex) => {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
}
const mix = (a, b, t) => {
  const [x, y] = [parse(a), parse(b)]
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`
}
const light = (hex) => {
  const [r, g, b] = parse(hex).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contrast = (a, b) => {
  const [x, y] = [light(a), light(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}

// Everything the stylesheet needs, mixed from six pencils.
export function pencils({ paper, soil, leaf, deep, tomato, marigold }) {
  const edge = mix(deep, '#1a1a12', 0.35)
  const [r, g, b] = parse(paper).map((v) => f((v / 255) * 100) / 100)
  const c = {
    soil,
    soilDark: mix(soil, '#1f140c', 0.35),
    soilMid: mix(soil, '#7a4a30', 0.4),
    soilLight: mix(soil, paper, 0.24),
    stone: mix(paper, '#8a7a5c', 0.24),
    stoneLight: mix(paper, '#ffffff', 0.45),
    stoneEdge: mix(paper, '#6d5a3c', 0.42),
    rule: mix(paper, leaf, 0.24),
    door: mix(soil, '#1d1a17', 0.45),
    doorEdge: mix(soil, '#0e0b09', 0.75),
    doorLight: mix(soil, paper, 0.18),
    roof: mix(tomato, soil, 0.34),
    roofDark: mix(tomato, soil, 0.8),
    roofLight: mix(tomato, paper, 0.4),
    glass: mix(mix(paper, leaf, 0.2), '#dfeeee', 0.55),
    glassDark: mix(paper, deep, 0.32),
    r,
    g,
    b,
  }
  const wood = { wood: '#d3a86c', woodDark: '#a87a45', edge: '#6d4c2f' }
  const slip = mix(paper, '#fffdf4', 0.72)
  const r_ = (n) => random(n)
  return {
    '--paper': paper,
    '--soil': soil,
    '--leaf': leaf,
    '--deep': deep,
    '--tomato': tomato,
    '--marigold': marigold,
    '--slip': slip,
    '--chalk': mix(paper, '#ffffff', 0.55),
    '--g1': leaf,
    '--g2': deep,
    '--g3': mix(leaf, '#d6e07a', 0.42),
    '--g4': mix(leaf, deep, 0.5),
    '--g5': mix(leaf, '#eef0a8', 0.62),
    '--ink': edge,
    '--unripe': mix(leaf, '#e6e58c', 0.55),
    '--tile-soil': TILES.soil(r_(3), c),
    '--tile-gravel': TILES.gravel(r_(9), c),
    '--tile-squares': TILES.squares(r_(1), c),
    '--tile-boards': TILES.boards(r_(5), c),
    '--tile-roof': TILES.roof(r_(6), c),
    '--tile-glass': TILES.glass(r_(7), c),
    '--tile-tooth': TILES.tooth(r_(8), c),
    '--edge-timber': timber(r_(21), wood),
    '--edge-glass': glazing(r_(22), { edge: mix(deep, paper, 0.25) }),
    '--edge-hedge': hedge(r_(23), { leaf, deep: mix(leaf, deep, 0.6), edge }),
    '--edge-sign': sheet(r_(24), { fill: deep, edge: mix(deep, '#0c140d', 0.5), width: 2, twice: false }),
    '--edge-slip': sheet(r_(25), { fill: slip, edge: mix(paper, '#5b4636', 0.72), shade: mix(paper, '#5b4636', 0.4) }),
    '--edge-door': sheet(r_(26), { fill: 'none', edge: c.doorEdge, width: 3 }),
    '--mark': marker(r_(27), {}),
    '--mark-flip': marker(r_(27), { flip: true }),
  }
}
