// Line drawings and the torn edge. The ornaments are used as masks over gold, so the light
// can run along them the way it runs along the rules.

const uri = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
const n1 = (v) => Math.round(v * 10) / 10

const leaf = (x, y, len, angle, fat = 0.34) =>
  `<path transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(angle)})" d="M0 0Q${n1(len * 0.45)} ${n1(-len * fat)} ${len} 0Q${n1(len * 0.45)} ${n1(len * fat)} 0 0M0 0H${n1(len * 0.7)}"/>`

// one half of a sprig, growing to the right from the middle
const branch = [0, 1, 2, 3].map((i) => leaf(12 + i * 11, 18 - Math.sin(i / 1.6) * 2.4, 13 - i * 1.3, -38 + i * 5) + leaf(16 + i * 11, 18 - Math.sin(i / 1.6) * 2.4, 12 - i * 1.3, 40 - i * 5)).join('')
const half = `<path d="M5 18C20 18 34 14 56 16.4"/>${branch}${leaf(55, 16.2, 9, 3)}`

// a stem along a curve, with paired leaves that get smaller towards the tip
function stem([ax, ay], [bx, by], [cx, cy], pairs, size) {
  let d = `<path d="M${ax} ${ay}Q${bx} ${by} ${cx} ${cy}"/>`
  for (let i = 0; i < pairs; i++) {
    const t = 0.3 + (0.66 * i) / (pairs - 1)
    const x = (1 - t) ** 2 * ax + 2 * t * (1 - t) * bx + t * t * cx
    const y = (1 - t) ** 2 * ay + 2 * t * (1 - t) * by + t * t * cy
    const dir = (Math.atan2((1 - t) * (by - ay) + t * (cy - by), (1 - t) * (bx - ax) + t * (cx - bx)) * 180) / Math.PI
    const len = Math.round(size * (1 - t * 0.5))
    d += leaf(x, y, len, dir - 46, 0.36) + leaf(x, y, len, dir + 46, 0.36)
  }
  const tip = (Math.atan2(cy - by, cx - bx) * 180) / Math.PI
  return d + leaf(cx, cy, Math.round(size * 0.5), tip, 0.36)
}

// berries on a bare stalk
const berries = (x, y, tipX, tipY) =>
  `<path d="M${x} ${y}Q${x} ${(y + tipY) / 2} ${tipX} ${tipY}"/><circle cx="${tipX}" cy="${tipY - 4}" r="4"/><circle cx="${n1(tipX + (tipX - x) * 0.32)}" cy="${tipY + 9}" r="3.4"/><circle cx="${n1(tipX - (tipX - x) * 0.3)}" cy="${tipY + 5}" r="3"/>`

const bunch = [
  stem([110, 190], [109, 110], [110, 26], 7, 34),
  stem([107, 190], [96, 116], [46, 62], 6, 30),
  stem([113, 190], [124, 116], [174, 62], 6, 30),
  berries(105, 182, 74, 34),
  berries(115, 182, 146, 34),
  // where it is tied, and the ends of the stems below
  '<path d="M100 187q10 5 20 0M100 192q10 5 20 0M101 189C84 172 66 180 72 192c4 8 20 5 29-2M119 189c17-17 35-9 29 3-4 8-20 5-29-2M103 194c-4 12-12 18-20 21M117 194c4 12 12 18 20 21M107 196l-9 32M110 196v36M113 196l9 32"/>',
].join('')

const star = (cx, cy, R, r, points) =>
  Array.from({ length: points * 2 }, (_, i) => {
    const a = (Math.PI * i) / points - Math.PI / 2
    const d = i % 2 ? r : i % 4 ? R * 0.62 : R
    return `${i ? 'L' : 'M'}${n1(cx + d * Math.cos(a))} ${n1(cy + d * Math.sin(a))}`
  }).join('') + 'Z'

const DRAWN = {
  sprig: `<g transform="translate(66 0)">${half}<g transform="scale(-1 1)">${half}</g><circle cx="0" cy="18" r="2.6"/></g>`,
  fork: `<path d="M12 18c0-2 1.6-2.9 3.6-2.7C36 16.6 58 17 76 16.6c4-.2 6-5.6 11-5.6h31M12 18c0 2 1.6 2.9 3.6 2.7C36 19.4 58 19 76 19.4c4 .2 6 5.6 11 5.6h31M118 11c1.6 0 1.6 2.3 0 2.3H94v2.6h24c1.6 0 1.6 2.3 0 2.3H94v2.6h24c1.6 0 1.6 2.3 0 2.3M118 25c1.6 0 1.6-2 0-2"/><circle cx="17.5" cy="18" r=".8"/>`,
  star: `<path d="${star(66, 18, 15, 3.4, 8)}"/><circle cx="66" cy="18" r="1.3"/><circle cx="43" cy="18" r="1.5"/><circle cx="89" cy="18" r="1.5"/><circle cx="35" cy="18" r=".8"/><circle cx="97" cy="18" r=".8"/>`,
  glass: `<path d="M58 3h16c1.4 9-1.5 15.5-8 15.5S56.6 12 58 3ZM57.8 9.5c5 2 11.4-1.6 16.5 0M66 18.5V31M58.5 32.8c2.5-1.8 12.5-1.8 15 0Z"/>${leaf(82, 18, 15, -8)}${leaf(97, 16, 9, 6)}<g transform="translate(132 0) scale(-1 1)">${leaf(82, 18, 15, -8)}${leaf(97, 16, 9, 6)}</g>`,
  cherries: `<circle cx="57" cy="26" r="6.2"/><circle cx="75" cy="27" r="6.2"/><path d="M57.5 19.8C59 12 63 7 69 3.5M74.5 20.8C74 14 72 8 69 3.5M53.5 25c.2-1.6 1.2-2.7 2.7-3M71.5 26c.2-1.6 1.2-2.7 2.7-3"/>${leaf(69, 3.5, 17, 14)}`,
}

// how wide each is, so the rules can come up close to it
export const ACROSS = { sprig: 132, fork: 118, star: 72, glass: 84, cherries: 50 }

export const ORNAMENTS = Object.fromEntries(
  Object.entries(DRAWN).map(([k, d]) => [
    k,
    uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${66 - ACROSS[k] / 2} 0 ${ACROSS[k]} 36" fill="none" stroke="#000" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round">${d}</svg>`),
  ]),
)

// a tied bunch of herbs, for the foot of a panel with room to spare
export const BUNCH = uri(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 236" fill="none" stroke="#000" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">${bunch}</svg>`,
)

// A repeatable run of numbers from 0 to 1, so the build and the browser cut the same edge.
function numbers(seed) {
  let a = seed
  return () => {
    a = (a * 16807) % 2147483647
    return a / 2147483647
  }
}

// A deckled edge: a slow wander, a finer tremble, and now and then a deeper nick.
function edge(count, next) {
  const phase = next() * 9
  return Array.from({ length: count }, (_, i) => {
    const slow = (Math.sin(i * 0.55 + phase) + Math.sin(i * 0.21 + phase * 2) + 2) * 0.9
    return n1(slow + next() * 2 + (next() > 0.9 ? 1.8 : 0))
  })
}

// The same tear twice: the card, and the paler core of the paper showing just outside it.
export function deckle(inset) {
  const next = numbers(4021)
  const across = 64
  const down = 130
  const [top, right, bottom, left] = [across, down, across, down].map((c) => edge(c, next))
  const at = (i, c) => `${Math.round((10000 * (i + 0.5)) / c) / 100}%`
  const px = (v) => `${n1(v + inset)}px`
  const far = (v) => `calc(100% - ${n1(v + inset)}px)`
  return `polygon(${[
    ...top.map((v, i) => `${at(i, across)} ${px(v)}`),
    ...right.map((v, i) => `${far(v)} ${at(i, down)}`),
    ...bottom.map((v, i) => `${at(across - 1 - i, across)} ${far(v)}`),
    ...left.map((v, i) => `${px(v)} ${at(down - 1 - i, down)}`),
  ].join(',')})`
}
