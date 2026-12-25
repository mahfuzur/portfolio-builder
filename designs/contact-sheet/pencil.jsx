// The grease pencil. A frame's cell is 38 wide and 35 high, in millimetres of film; marks may run past it.
import { random } from './scenes'
import s from './contact-sheet.module.css'

const n = (v) => Math.round(v * 100) / 100
// a soft line through points
const smooth = (p) => {
  let d = `M${n(p[0][0])} ${n(p[0][1])}`
  for (let i = 1; i < p.length - 1; i++) d += `Q${n(p[i][0])} ${n(p[i][1])} ${n((p[i][0] + p[i + 1][0]) / 2)} ${n((p[i][1] + p[i + 1][1]) / 2)}`
  return d + `L${n(p[p.length - 1][0])} ${n(p[p.length - 1][1])}`
}

function ring(r) {
  const from = -2.5 + r() * 0.9
  const turns = Math.PI * 2 * (1.07 + r() * 0.1)
  const tilt = (r() - 0.5) * 0.1
  const wob = [r() * 6, r() * 6]
  const pts = []
  for (let i = 0; i <= 40; i++) {
    const k = i / 40
    const a = from + k * turns
    const c = Math.cos(a)
    const q = Math.sin(a)
    // between an ellipse and the frame's own corners
    const grow = 0.955 + k * 0.085 + Math.sin(a * 2 + wob[0]) * 0.016 + Math.sin(a * 3 + wob[1]) * 0.012
    const x = Math.sign(c) * Math.pow(Math.abs(c), 0.72) * 19.4 * grow
    const y = Math.sign(q) * Math.pow(Math.abs(q), 0.72) * 14.2 * grow
    pts.push([19 + x - y * tilt, 17.5 + y + x * tilt])
  }
  return smooth(pts)
}

const star = (r, cx, cy, size) => {
  const turn = -Math.PI / 2 + (r() - 0.5) * 0.5
  const pts = [0, 2, 4, 1, 3, 5.12].map((k) => {
    const a = turn + (k * 2 * Math.PI) / 5
    const R = size * (0.92 + r() * 0.18)
    return `${n(cx + Math.cos(a) * R)} ${n(cy + Math.sin(a) * R)}`
  })
  return `M${pts.join('L')}`
}

const cross = (r) => {
  const j = () => (r() - 0.5) * 3
  return `M${n(3 + j())} ${n(7 + j())}Q${n(18 + j())} ${n(16 + j())} ${n(35 + j())} ${n(28.5 + j())}M${n(34.5 + j())} ${n(6.5 + j())}Q${n(20 + j())} ${n(18 + j())} ${n(3.5 + j())} ${n(28.5 + j())}`
}

export default function Marks({ frame }) {
  const { item, struck, mark } = frame
  if (!item && !struck) return null
  const r = random(mark)
  const circle = item ? ring(r) : ''
  return (
    <svg className={s.marks} viewBox="0 0 38 35" aria-hidden="true">
      {circle && <path d={circle} strokeWidth="1.05" />}
      {circle && <path d={circle} strokeWidth="0.5" transform={`translate(${n(0.35 + r() * 0.3)} ${n(-0.45 + r() * 0.3)})`} opacity="0.7" />}
      {(struck || item?.crossed) && <path d={cross(r)} strokeWidth="1.15" />}
      {item?.starred && <path d={star(r, 24.4, 10, 2.9) + star(r, 30.6, 9.4, 2.7)} strokeWidth="0.75" />}
    </svg>
  )
}
