import { CRAB, FISH, TAILS, fishAt, pathOf, rayAt, starAt } from './shapes'

// The silhouettes in the key: the same outlines as in the tank, in one colour.
const fish = fishAt(FISH[0])
const ray = rayAt(0, 0.9, 0.24)
const frond = (x, h, lean) => {
  const leaves = []
  for (let i = 1; i < 6; i++) {
    const u = i / 6
    const cx = x + lean * u ** 1.5 * h, cy = 38 - u * h
    for (const k of [-1, 1]) leaves.push(<ellipse key={`${i}${k}`} cx={cx + k * 4.4} cy={cy - 2} rx="4.6" ry="2" transform={`rotate(${k * -28} ${cx + k * 4.4} ${cy - 2})`} />)
  }
  return (
    <g key={x}>
      <path d={`M${x} 39Q${x} ${38 - h * 0.6} ${x + lean * h} ${38 - h}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      {leaves}
    </g>
  )
}

export default function Mark({ kind, className }) {
  return (
    <svg className={className} viewBox="0 0 64 40" aria-hidden="true" focusable="false" fill="currentColor">
      {kind === 'work' && [ray.far, ray.near, ray.tail].map((p, i) => <path key={i} d={pathOf(p, 27, 43, 21)} />)}
      {kind === 'projects' && (
        <>
          {[fish.body, fish.dorsal, fish.anal].map((p, i) => <path key={i} d={pathOf(p, 40, 37, 20)} />)}
          <path d={TAILS.fork} transform={`translate(${37 + fish.tail.x * 40} 20) scale(40)`} />
          <circle cx={37 + fish.eye[0] * 40} cy={20 + fish.eye[1] * 40} r="1.7" fill="var(--placard)" />
        </>
      )}
      {kind === 'skills' && [frond(20, 27, -0.2), frond(32, 34, 0.04), frond(44, 25, 0.24)]}
      {kind === 'education' && <path d={pathOf(starAt(0.12), 19, 32, 21)} />}
      {kind === 'contact' && (
        <g transform="translate(30 38) scale(.42)">
          <path d={CRAB.shell} />
          <path d={CRAB.spire} />
          <path d={CRAB.head} />
          <path d={CRAB.claw} transform="translate(46 -16)" />
          <path d={CRAB.legs.map(([a, b, c, d, e, f]) => `M${a} ${b}L${c} ${d}L${e} ${f}`).join('')} fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
          <path d="M44-28L47-48M52-26L60-44" stroke="currentColor" strokeWidth="3" />
          <circle cx="47" cy="-50" r="4" />
          <circle cx="60" cy="-46" r="4" />
          <path d={CRAB.stripes[1]} fill="var(--placard)" opacity=".55" />
        </g>
      )}
    </svg>
  )
}
