// The ground at dusk behind the board: sky, a hedge and poplars along the far side, mown grass.
// Nothing here stands for a real place; the trees come from a small fixed sequence.
import s from './scoreboard.module.css'

const W = 1600
const wave = (n) => Math.abs((Math.sin(n * 12.9898) * 43758.5453) % 1)
const r = (n) => Math.round(n * 10) / 10

function hedge(base, low, high, step, seed) {
  let d = `M0 ${base}`
  for (let x = 0; x <= W; x += step) {
    const h = low + wave(x / step + seed) * (high - low)
    d += `Q${r(x + step * 0.1)} ${r(base - h)} ${r(x + step * 0.55)} ${r(base - h * 0.96)}T${x + step} ${r(base - low * 0.7)}`
  }
  return `${d}L${W} ${base + 40}L0 ${base + 40}Z`
}
const poplars = [22, 41, 58, 1498, 1519, 1546, 1571].map((x, i) => {
  const h = 92 + wave(i + 3) * 62
  return `M${x - 9} 150Q${x - 13} ${r(150 - h * 0.45)} ${x} ${r(150 - h)}Q${x + 13} ${r(150 - h * 0.45)} ${x + 9} 150Z`
})

export default function Scene() {
  return (
    <div className={s.scene} aria-hidden="true">
      <svg className={s.trees} viewBox={`0 0 ${W} 150`} preserveAspectRatio="xMidYMax slice">
        <path d={hedge(150, 26, 58, 64, 7)} fill="#2a3836" opacity=".55" />
        <path d={poplars.join('')} fill="#18221f" />
        <path d={hedge(150, 12, 30, 40, 2)} fill="#141d1a" />
      </svg>
      <div className={s.grass} />
    </div>
  )
}

export function Lamps() {
  return (
    <div className={s.lamps} aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <svg key={i} viewBox="0 0 80 46" width="80" height="46">
          <path d="M40 46V20q0-9 9-9h6" fill="none" stroke="#59646a" strokeWidth="4" />
          <path d="M44 24q1-16 14-16t14 16z" fill="#8b969b" />
          <path d="M44 24q1-16 14-16 4 0 6.500 1.500-9 3-10 14.500z" fill="#aab4b8" />
          <ellipse cx="58" cy="24.500" rx="13" ry="3" fill="#ffe9b8" />
        </svg>
      ))}
    </div>
  )
}
