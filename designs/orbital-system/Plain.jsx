import { About, Item, Links } from './Parts'
import s from './orbital.module.css'

// Every section in full, one under another. It is the whole page when nothing can be drawn,
// and what a screen reader walks through when the moving picture is on. `skip` leaves out the one that is open.
export function Sections({ model, quiet, skip }) {
  const tab = quiet ? -1 : undefined
  return (
    <>
      {model.hasAbout && skip !== 'about' && (
        <section id="about" aria-labelledby="os-about">
          <h2 id="os-about">About</h2>
          <About model={model} whole tab={tab} />
        </section>
      )}
      {model.bodies
        .filter((b) => b.id !== skip)
        .map((b) => (
          <section key={b.id} id={b.id} aria-labelledby={`os-${b.id}`}>
            <h2 id={`os-${b.id}`} style={{ '--c': b.color }}>
              {b.label}
            </h2>
            {b.links ? <Links links={b.links} tab={tab} /> : b.all.map((it, i) => <Item key={i} item={it} whole tab={tab} />)}
          </section>
        ))}
    </>
  )
}

const TURNS = [-2.35, 2.75, -0.35, 0.72, -1.75]

// The system standing still, with each body a link to its section below.
function Diagram({ model }) {
  const c = model.colors
  const rings = model.bodies.filter((b) => b.kind !== 'comet')
  const comet = model.bodies.find((b) => b.kind === 'comet')
  const gap = 270 / Math.max(1, rings.length)
  const n = (v) => Math.round(v * 10) / 10
  return (
    <svg className={s.diagram} viewBox="0 0 840 760" role="img" aria-label="A star with the sections of this page as bodies in orbit around it">
      <g fill="none" stroke={c.orbit}>
        {rings.map((b, i) => (
          <circle key={b.id} cx="400" cy="380" r={n(90 + gap * (i + 0.6))} />
        ))}
      </g>
      <circle cx="400" cy="380" r="64" fill={c.star} />
      <circle cx="400" cy="380" r="52" fill="#fff" opacity="0.25" />
      {rings.map((b, i) => {
        const r = 90 + gap * (i + 0.6)
        const x = n(400 + Math.cos(TURNS[i]) * r)
        const y = n(380 + Math.sin(TURNS[i]) * r)
        const size = b.kind === 'belt' ? 7 : n(12 + 18 * b.size)
        return (
          <a key={b.id} href={`#${b.id}`}>
            {b.kind === 'belt' &&
              b.clumps.flat().map((g, j) => <circle key={j} cx={n(400 + Math.cos(TURNS[i] + g.angle) * (r + g.off * 9))} cy={n(380 + Math.sin(TURNS[i] + g.angle) * (r + g.off * 9))} r={n(4 * g.size)} fill={b.color} />)}
            {b.kind === 'ringed' && <ellipse cx={x} cy={y} rx={n(size * 1.7)} ry={n(size * 0.6)} fill="none" stroke={c.star} strokeWidth="4" transform={`rotate(-20 ${x} ${y})`} />}
            {b.kind !== 'belt' && <circle cx={x} cy={y} r={size} fill={b.color} />}
            <text x={x} y={n(y < 380 ? y - size - 14 : y + size + 28)} textAnchor="middle" fill={c.text}>
              {b.label}
            </text>
          </a>
        )
      })}
      {comet && (
        <a href="#contact">
          <path d="M700 150 L806 74 L786 60 Z" fill={c.contact} opacity="0.5" />
          <circle cx="700" cy="150" r="8" fill={c.contact} />
          <text x="700" y="184" textAnchor="middle" fill={c.text}>
            {comet.label}
          </text>
        </a>
      )}
    </svg>
  )
}

export default function Plain({ model }) {
  return (
    <main className={s.plain}>
      <header>
        <h1 dir="auto">{model.name}</h1>
        {model.sentence && <p dir="auto">{model.sentence}</p>}
      </header>
      {model.bodies.length > 0 && <Diagram model={model} />}
      <Sections model={model} />
    </main>
  )
}
