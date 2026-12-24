import { clamp, lerp, smooth } from '../engine'

// Every facet of the paper exists twice: once in the envelope, once in the bird.
// Same corners, different places, so folding is only a walk between the two.
const C = [0, 10]
const TL = [-100, -66], TR = [100, -66], BR = [100, 66], BL = [-100, 66]
const FACETS = [
  { id: 'far', a: [TL, TR, C], b: [[-8, -2], [52, 4], [70, -122]], ca: '#efd3b6', cb: '#d9ac9c', wing: 2 },
  { id: 'back', a: [TL, TR, BR, BL], b: [[-34, 0], [34, -6], [64, 20], [-4, 44]], ca: '#f6e0c4', cb: '#f7dfc4' },
  { id: 'tail', a: [TL, C, BL], b: [[-142, -34], [-26, 0], [-66, 24]], ca: '#fff6e6', cb: '#f1cdb2' },
  { id: 'neck', a: [TR, C, BR], b: [[106, -52], [28, -6], [64, 20]], ca: '#f7e2c8', cb: '#fff8ea' },
  { id: 'belly', a: [BL, C, BR], b: [[-66, 24], [8, 10], [-4, 44]], ca: '#fffaf0', cb: '#e3b9a3' },
  { id: 'beak', a: [C, C, C], b: [[106, -52], [89, -34], [140, -40]], ca: '#fff3df', cb: '#e8b48f' },
  { id: 'near', a: [TL, TR, C], b: [[-36, 1], [40, -2], [-64, -134]], ca: '#fff0da', cb: '#fffdf6', wing: 2 },
]
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
for (const f of FACETS) {
  f.ra = rgb(f.ca)
  f.rb = rgb(f.cb)
}

export function Bird() {
  return (
    <g data-paper="">
      {FACETS.map((f) => (
        <polygon key={f.id} data-f={f.id} points={f.a.map((p) => p.join(',')).join(' ')} fill={f.ca} stroke="#c99b86" strokeWidth="1" strokeLinejoin="round" />
      ))}
      <path data-f="crease" fill="none" stroke="#c99b86" strokeWidth="1" />
      <g data-f="seal">
        <circle r="17" fill="#a92614" cy="2" />
        <circle r="16" fill="var(--red)" />
        <circle r="10.500" fill="none" stroke="#a92614" strokeWidth="1.600" />
      </g>
    </g>
  )
}

// m: 0 envelope, 1 bird. flap: 1 wings up, 0 wings flat
export function foldBird(paper, m, flap) {
  const part = (id) => paper.querySelector(`[data-f="${id}"]`)
  const e = (d) => smooth(clamp(m * 1.5 - d))
  for (let i = 0; i < FACETS.length; i++) {
    const f = FACETS[i]
    const k = e(i * 0.045)
    const pts = f.a.map((p, j) => {
      let [bx, by] = f.b[j]
      if (j === f.wing) {
        bx += (f.id === 'near' ? 1 : -1) * (1 - flap) * 9
        by *= flap
      }
      const lift = Math.sin(Math.PI * k) * (j - 1) * 6
      return [lerp(p[0], bx, k), lerp(p[1], by, k) - lift]
    })
    part(f.id).setAttribute('points', pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' '))
    part(f.id).setAttribute('fill', `rgb(${f.ra.map((v, c) => Math.round(lerp(v, f.rb[c], k))).join(',')})`)
    if (f.id === 'near') part('crease').setAttribute('d', k > 0.6 ? `M${lerp(pts[0][0], pts[1][0], 0.62)} ${pts[0][1]}L${pts[2][0].toFixed(1)} ${pts[2][1].toFixed(1)}` : '')
  }
  const k = e(0.1)
  part('seal').setAttribute('transform', `translate(${lerp(0, 100, k).toFixed(1)} ${lerp(10, -41, k).toFixed(1)}) scale(${lerp(1, 0.17, k).toFixed(3)})`)
}
