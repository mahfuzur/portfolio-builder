// Uneven ink. Every letter stands in a cell of the same size, so a tile of paper-coloured cells
// laid over the copy thins the ink letter by letter without touching the text itself.
export const COLS = 41
const ROWS = 17
const STRENGTHS = [0.1, 0.17, 0.26, 0.36]

function random(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function inkTile(paper) {
  const rand = random(25)
  const paths = STRENGTHS.map(() => '')
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const r = rand()
      // most letters print well, a few barely
      const n = r < 0.5 ? -1 : r < 0.72 ? 0 : r < 0.88 ? 1 : r < 0.97 ? 2 : 3
      if (n >= 0) paths[n] += `M${x} ${y}h1v1h-1z`
    }
  const body = paths.map((d, i) => `<path fill-opacity="${STRENGTHS[i]}" d="${d}"/>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${COLS} ${ROWS}" preserveAspectRatio="none" fill="${paper}" shape-rendering="crispEdges">${body}</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}
