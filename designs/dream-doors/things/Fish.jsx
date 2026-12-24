import { clamp } from '../engine'

// The fish is one curve: 23 points down a spine that a travelling wave bends.
const N = 22
const girth = (t) => 36 * Math.pow(Math.sin(Math.PI * Math.pow(clamp(t * 0.965 + 0.006), 0.6)), 0.85) * (1 - 0.1 * t)
const len = 250

export function poseFish(parts, phase, bend) {
  const mid = []
  for (let i = 0; i <= N; i++) {
    const t = i / N
    const amp = 2 + 24 * t * t
    mid.push([len / 2 - t * len, Math.sin(phase - t * 4.6) * amp + bend * t * t * 34])
  }
  const up = [], down = []
  const side = (i, k) => {
    const a = mid[Math.max(0, i - 1)], b = mid[Math.min(N, i + 1)]
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1
    const w = girth(i / N) * k
    return [mid[i][0] + (dy / l) * w, mid[i][1] - (dx / l) * w]
  }
  const f = (p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)
  for (let i = 0; i <= N; i++) {
    up.push(side(i, -1))
    down.push(side(i, 0.86))
  }
  // up is towards the back of the fish (negative y)
  parts.body.setAttribute('d', 'M' + up.map(f).join('L') + 'L' + down.reverse().map(f).join('L') + 'Z')
  const e = mid[N], e2 = mid[N - 2]
  const ax = e[0], ay = e[1], tilt = (e[1] - e2[1]) * 1.4
  parts.tail.setAttribute('d', `M${f(e2)}Q${ax - 10} ${ay - 8 + tilt * 0.4} ${ax - 46} ${ay - 44 + tilt}Q${ax - 26} ${ay + tilt * 0.7} ${ax - 42} ${ay + 40 + tilt}Q${ax - 10} ${ay + 8 + tilt * 0.4} ${f(e2)}Z`)
  const at = (i, k) => side(i, k)
  parts.dorsal.setAttribute('d', `M${f(at(8, -0.8))}Q${f(at(10, -1.9))} ${f(at(13, -2.1))}Q${f(at(13, -1.4))} ${f(at(14, -0.7))}ZM${f(at(17, -0.7))}L${f(at(19, -2.3))}L${f(at(19, -0.6))}Z`)
  parts.belly.setAttribute('d', `M${f(at(6, 0.7))}Q${f(at(9, 1.7))} ${f(at(11, 1.75))}Q${f(at(10, 1.2))} ${f(at(9, 0.6))}ZM${f(at(14, 0.6))}Q${f(at(16, 1.9))} ${f(at(17, 2.1))}L${f(at(16, 0.6))}Z`)
  parts.line.setAttribute('d', 'M' + mid.slice(5).map(f).join('L'))
  parts.gill.setAttribute('d', `M${f(at(4, -0.62))}Q${f(at(6, 0))} ${f(at(4, 0.62))}`)
  let d = ''
  for (let i = 6; i < 19; i++)
    for (const k of [-0.62, -0.28, 0.06, 0.38]) d += `M${f(at(i, k - 0.15))}Q${f(at(i + 1, k))} ${f(at(i, k + 0.15))}`
  parts.scales.setAttribute('d', d)
  const eye = at(2, -0.3)
  parts.eye.setAttribute('transform', `translate(${f(eye)})`)
}

// one pose worked out ahead, so there is a fish before any script runs
const still = {}
poseFish(
  Object.fromEntries(['tail', 'dorsal', 'belly', 'body', 'scales', 'line', 'gill', 'eye'].map((k) => [k, { setAttribute: (name, v) => (still[k] = { [name]: v }) }])),
  0.9,
  0
)

export function Fish() {
  return (
    <>
      <path data-p="tail" {...still.tail} fill="url(#dd-fin)" />
      <path data-p="dorsal" {...still.dorsal} fill="#b0573a" />
      <path data-p="belly" {...still.belly} fill="#eda574" />
      <path data-p="body" {...still.body} fill="url(#dd-fish)" />
      <path data-p="scales" {...still.scales} fill="none" stroke="#7a3a34" strokeWidth="1.300" opacity="0.38" />
      <path data-p="line" {...still.line} fill="none" stroke="#ffd9b8" strokeWidth="1.400" opacity="0.7" />
      <path data-p="gill" {...still.gill} fill="none" stroke="#7a3a34" strokeWidth="2" opacity="0.6" />
      <g data-p="eye" {...still.eye}>
        <circle r="7.500" fill="#fff3df" />
        <circle r="4" cx="1" fill="#17163a" />
        <circle r="1.300" cx="2.500" cy="-1.500" fill="#fff" />
      </g>
    </>
  )
}
