// The seat of an old railway carriage: a woven pile fabric, drawn loop by loop into one small tile.
const N = 32
const CELL = 4

function loop(x, y) {
  const u = Math.abs(x - 15.5)
  const v = Math.abs(y - 15.5)
  const middle = u + v
  const corner = 31 - middle
  if (middle < 3) return 'gold'
  if (middle < 7) return 'red'
  if (middle < 9) return 'pale'
  if (corner < 4) return 'red'
  if (corner < 7) return 'teal'
  if (corner < 9) return 'pale'
  if ((x + y) % 8 === 0 || (x - y + 32) % 8 === 7) return 'teal'
  return (x + y) % 2 ? 'dark' : 'base'
}

const COLOURS = { base: '#201c19', dark: '#1a1714', teal: '#1d3f43', red: '#5a231c', gold: '#8a6a22', pale: '#37302a' }

function draw() {
  const paths = {}
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) (paths[loop(x, y)] ||= []).push(`M${x * CELL + 2} ${y * CELL + 0.9}v2.2`)
  const size = N * CELL
  const strokes = Object.entries(paths).map(([k, d]) => `<path d='${d.join('')}' stroke='${COLOURS[k]}'/>`)
  return `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}' viewBox='0 0 ${size} ${size}'><rect width='${size}' height='${size}' fill='#14110f'/><g stroke-width='3.1' stroke-linecap='round' fill='none'>${strokes.join('')}</g></svg>`
}

export const moquette = `url("data:image/svg+xml,${encodeURIComponent(draw()).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/')}")`
export const FABRIC = '#1b1714'
