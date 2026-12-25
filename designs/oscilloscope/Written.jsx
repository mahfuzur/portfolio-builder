import { Blocks, Links } from './Blocks'
import { plot } from './signal'
import s from './scope.module.css'

const W = 900
const H = 170

const groups = (items) => {
  const out = []
  for (const it of items) {
    if (out.at(-1)?.[0].group === it.group) out.at(-1).push(it)
    else out.push([it])
  }
  return out
}

// Every channel written out under its own still trace. Shown without scripts, without canvas, and on paper.
export default function Written({ channels }) {
  return channels.map((ch) => {
    const w = ch.to - ch.from
    const { ys } = plot(ch, { c: ch.from + w / 2, w, x: ch.from }, W, H, 0)
    let d = `M0 ${ys[0].toFixed(1)}`
    // only where the line bends
    for (let x = 1; x < ys.length; x++) if (x === ys.length - 1 || Math.abs(ys[x + 1] - 2 * ys[x] + ys[x - 1]) > 0.0015) d += `L${x} ${ys[x].toFixed(1)}`
    return (
      <section key={ch.id}>
        <h2>
          <span className={s.dim}>CH{ch.no}</span> {ch.name}
        </h2>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
          <path d={d} />
        </svg>
        {ch.id === 'contact' ? (
          <Links items={ch.items} />
        ) : ch.id === 'skills' ? (
          <ul>
            {groups(ch.items).map((g, i) => (
              <li key={i}>
                {g[0].groupName && <h3 dir="auto">{g[0].groupName}</h3>}
                <p dir="auto">{g.map((it) => it.title).join(', ')}</p>
              </li>
            ))}
          </ul>
        ) : (
          <ol>
            {(ch.id === 'about' ? ch.items : [...ch.items].reverse()).map((it, i) => (
              <li key={i}>
                <h3 dir="auto">{it.title}</h3>
                {it.meta && (
                  <p className={s.dim} dir="auto">
                    {it.meta}
                  </p>
                )}
                <Blocks blocks={[...it.short, ...it.full]} />
              </li>
            ))}
          </ol>
        )}
      </section>
    )
  })
}
