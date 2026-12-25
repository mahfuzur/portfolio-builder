// The brick wall, drawn once as an SVG tile and used as a repeating background.
// Everything here is worked out from a fixed seed, so the build and the browser draw the same wall.

export function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const BRICK = [42, 26, 28] // #2a1a1c
const COURSES = 12
const ACROSS = 7
const BW = 98
const BH = 33
export const TILE = { w: BW * ACROSS, h: BH * COURSES }

const n = (v) => Math.round(v * 10) / 10

function brick(rnd, x, y, w, h) {
  const j = () => (rnd() - 0.5) * 2.4
  const p = [
    [x + j(), y + j()],
    [x + w + j(), y + j()],
    [x + w + j(), y + h + j()],
    [x + j(), y + h + j()],
  ]
  const chip = rnd() < 0.16 ? Math.floor(rnd() * 4) : -1
  let d = ''
  p.forEach(([px, py], i) => {
    if (i === chip) {
      // a corner knocked off: come in along one edge, leave along the other
      const sx = i === 0 || i === 3 ? 1 : -1
      const sy = i < 2 ? 1 : -1
      const a = 6 + rnd() * 9
      const b = 5 + rnd() * 7
      const one = [px + sx * a, py]
      const two = [px, py + sy * b]
      const mid = [px + sx * a * 0.55, py + sy * b * 0.7]
      const pts = i % 2 === 0 ? [two, mid, one] : [one, mid, two]
      pts.forEach((q) => (d += `${d ? 'L' : 'M'}${n(q[0])} ${n(q[1])}`))
    } else d += `${d ? 'L' : 'M'}${n(px)} ${n(py)}`
  })
  const k = 0.82 + rnd() * 0.42
  const warm = (rnd() - 0.5) * 7
  const fill = `rgb(${BRICK.map((c, i) => Math.round(c * k + (i === 0 ? warm : 0))).join(',')})`
  // a light top edge and a dark bottom edge give the brick its thickness when light falls on it
  return (
    `<path d="${d}Z" fill="${fill}"/>` +
    `<path d="M${n(x + 2)} ${n(y + 1.4)}H${n(x + w - 3)}" stroke="#5a4142" stroke-opacity=".5" stroke-width="1"/>` +
    `<path d="M${n(x + 2)} ${n(y + h - 1)}H${n(x + w - 2)}" stroke="#0e0708" stroke-opacity=".7" stroke-width="1.6"/>`
  )
}

function draw() {
  const rnd = seeded(178)
  let out = ''
  for (let c = 0; c < COURSES; c++) {
    for (let i = 0; i < ACROSS; i++) {
      const x = i * BW + (c % 2 ? BW / 2 : 0) + 3.5
      const y = c * BH + 3
      const one = brick(rnd, x, y, BW - 7, BH - 6)
      out += one
      if (x + BW > TILE.w) out += `<g transform="translate(${-TILE.w})">${one}</g>`
    }
  }
  let pits = ''
  for (let i = 0; i < 90; i++) pits += `<circle cx="${n(rnd() * TILE.w)}" cy="${n(rnd() * TILE.h)}" r="${n(0.5 + rnd() * 1.3)}"/>`
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE.w}" height="${TILE.h}">` +
    `<filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="4" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -1.6 1"/></filter>` +
    `<rect width="100%" height="100%" fill="#3d2a2b"/>${out}<g fill="#0d0607" fill-opacity=".6">${pits}</g>` +
    `<rect width="100%" height="100%" filter="url(#g)" opacity=".34"/></svg>`
  return `url("data:image/svg+xml,${svg.replace(/"/g, "'").replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E')}")`
}

export const BRICKS = draw()

// The outline of a patch of paint put on by hand: nearly straight, never quite.
export function painted(seed) {
  const rnd = seeded(seed * 97 + 13)
  const a = () => n(rnd() * 5)
  const at = (i, k) => `${n((i / k) * 100 + (i ? (rnd() - 0.5) * 6 : 0))}%`
  const pts = []
  for (let i = 0; i < 6; i++) pts.push(`${at(i, 6)} ${a()}px`)
  for (let i = 0; i < 5; i++) pts.push(`calc(100% - ${a()}px) ${at(i, 5)}`)
  for (let i = 6; i > 0; i--) pts.push(`${i === 6 ? '100%' : at(i, 6)} calc(100% - ${a()}px)`)
  for (let i = 5; i > 0; i--) pts.push(`${a()}px ${i === 5 ? '100%' : at(i, 5)}`)
  return `polygon(${pts.join(',')})`
}
