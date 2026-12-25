// The oiled paper: fibres laid down when it was made, and the seam where two sheets were joined.
import s from './shadow.module.css'

const random = (seed) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

const FIBRES = (() => {
  const r = random(114)
  const line = (long) => {
    const x = r() * 1200
    const y = r() * 700
    const a = r() * Math.PI * 2
    const l = long * (0.5 + r())
    const b = a + (r() - 0.5) * 1.6
    const p = (n) => n.toFixed(0)
    return `M${p(x)} ${p(y)}q${p(Math.cos(a) * l)} ${p(Math.sin(a) * l)} ${p(Math.cos(a) * l + Math.cos(b) * l)} ${p(Math.sin(a) * l + Math.sin(b) * l)}`
  }
  return {
    pale: Array.from({ length: 70 }, () => line(26)).join(''),
    dark: Array.from({ length: 80 }, () => line(16)).join(''),
    flecks: Array.from({ length: 60 }, () => line(3)).join(''),
  }
})()

export default function Paper() {
  return (
    <div className={s.sheet} aria-hidden="true">
      <div className={s.lamp} />
      <svg className={s.fibres} viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" fill="none" strokeLinecap="round">
        <path d={FIBRES.pale} stroke="#fff6d8" strokeOpacity=".34" strokeWidth="1.3" />
        <path d={FIBRES.dark} stroke="#7a3f12" strokeOpacity=".2" strokeWidth="1" />
        <path d={FIBRES.flecks} stroke="#5a2c0c" strokeOpacity=".32" strokeWidth="2" />
      </svg>
      <div className={s.grain} />
      <div className={s.seam} />
      <div className={s.flare} data-flare="" />
    </div>
  )
}
