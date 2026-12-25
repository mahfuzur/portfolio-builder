// How a poster gets its look: two flat colours and one large shape, all picked from the title.
// The pairs are made so that the ink reads on both colours, wherever the title crosses the shape.
const DARK = '#17121f'
const LIGHT = '#f1ebf7'
export const PAIRS = {
  coral: { ground: '#f08a6b', shape: '#f9dcc2', ink: DARK },
  pine: { ground: '#1c4a52', shape: '#2a736f', ink: LIGHT },
  lilac: { ground: '#b9a3e6', shape: '#f0825f', ink: DARK },
  berry: { ground: '#7d2650', shape: '#b23a4b', ink: LIGHT },
  moss: { ground: '#a9bd6c', shape: '#eef0c4', ink: DARK },
  indigo: { ground: '#3b3187', shape: '#7c46ad', ink: LIGHT },
  blush: { ground: '#f3b3bd', shape: '#e0607f', ink: DARK },
  rust: { ground: '#93391f', shape: '#571d3e', ink: LIGHT },
  sky: { ground: '#8db9ea', shape: '#f7ecd9', ink: DARK },
  violet: { ground: '#4c2a6c', shape: '#b0365f', ink: LIGHT },
  bone: { ground: '#e9dfcf', shape: '#e87a55', ink: DARK },
  forest: { ground: '#28543a', shape: '#173a4f', ink: LIGHT },
}
export const SHAPES = ['arc', 'bar', 'ring', 'steps']
const NAMES = Object.keys(PAIRS)

// FNV-1a: the same title always gives the same number, on the server and in the browser
export function hash(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  h ^= h >>> 15
  h = Math.imul(h, 2246822519)
  return (h ^ (h >>> 13)) >>> 0
}

// `taken` holds the looks of the posters before this one, so that neighbours never match
export function look(title, taken = []) {
  const h = hash(title)
  const near = taken.slice(-4)
  let c = h % NAMES.length
  while (near.some((l) => l.color === NAMES[c])) c = (c + 1) % NAMES.length
  let k = (h >>> 8) % SHAPES.length
  if (near.length && near[near.length - 1].shape === SHAPES[k]) k = (k + 1) % SHAPES.length
  return { color: NAMES[c], shape: SHAPES[k], turn: (h >>> 16) % 4 }
}
