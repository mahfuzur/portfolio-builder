// One tile, turned. A tile is [turn, base, arc]: two quarter-circle arcs, both centred on one corner,
// in a second glaze. `turn` says which corner: 0 top left, 1 top right, 2 bottom right, 3 bottom left.
// Every pattern on the wall is a small rule that gives a turn and two glazes to the tile at (x, y).

// inner and outer radius of the two arcs, as parts of the tile's side
export const ARCS = [
  [0.26, 0.48],
  [0.74, 1],
]

const mod = (a, n) => ((a % n) + n) % n

// four tiles whose arcs share the middle of their block: a ring
const ring = (x, y) => [
  [2, 3],
  [1, 0],
][mod(y, 2)][mod(x, 2)]
// four tiles whose arcs turn their backs on it: a star
const star = (x, y) => [
  [0, 1],
  [3, 2],
][mod(y, 2)][mod(x, 2)]

export const PATTERNS = {
  // cobalt stars four tiles across, each point drawn out to touch the next, and a pale ring where four stars meet
  about: (x, y) => {
    const X = mod(x + 1, 4)
    const Y = mod(y + 1, 4)
    const corner = Y < 2 ? (X < 2 ? 0 : 1) : X < 2 ? 3 : 2
    const meets = (X === 0 || X === 3) && (Y === 0 || Y === 3)
    return meets ? [corner, 'plain', 'washBlue'] : [corner, 'cobalt', 'plain']
  },
  // each ribbon runs over one row and under the next, all the way across
  experience: (x, y) => {
    const X = mod(x, 4)
    return [[2, 3, 1, 0][X], 'turquoise', mod(X < 2 ? y : y - 1, 2) ? 'cobalt' : 'plain']
  },
  // half circles laid like roof tiles, every row half a step along
  projects: (x, y) => [mod(x + y, 2) ? 3 : 2, mod(y, 2) ? 'cobalt' : 'turquoise', 'plain'],
  // strands folding left and right over each other
  skills: (x, y) => [[1, 3, 2, 0][mod(x + 3, 4)], 'cobalt', mod(y, 2) ? 'plain' : 'saffron'],
  // stars and rings by turns, two by two
  education: (x, y) =>
    mod(Math.floor(x / 2) + Math.floor(y / 2), 2) ? [ring(x, y), 'saffron', 'plain'] : [star(x, y), 'turquoise', 'plain'],
  contact: (x, y) => [ring(x, y), 'saffron', 'plain'],
  // the opening wall: rings and loose ribbons in thin washes, so the six medallions stand forward
  opening: (x, y) => {
    const X = mod(x, 4)
    const Y = mod(y, 4)
    const corner = Y < 2 ? (X < 2 ? 0 : 1) : X < 2 ? 3 : 2
    const inner = X > 0 && X < 3 && Y > 0 && Y < 3
    const rim = X === 0 || X === 3
    const t = inner ? corner : (X === 0 || X === 3) && (Y === 0 || Y === 3) ? (corner + 2) % 4 : rim ? [3, 2, 1, 0][corner] : [1, 0, 3, 2][corner]
    return [t, 'plain', t % 2 ? 'washBlue' : 'washGreen']
  },
}

// the wall before it is set: every tile the same way round, arcs only just showing
export const UNSET = [0, 'plain', 'relief']
