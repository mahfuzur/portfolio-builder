// Pieces used by both the live page and the plain one.
import { mix } from './palette'
import { N, slotPaint } from './world'
import s from './voxel.module.css'

// a single cube seen from the corner; without paint, only its outline
export function Cube({ paint, size = 24, className }) {
  const top = '12,1 22.5,7 12,13 1.5,7'
  const left = '1.5,7 12,13 12,25 1.5,19'
  const right = '22.5,7 12,13 12,25 22.5,19'
  return (
    <svg className={className} width={size} height={(size * 26) / 24} viewBox="0 0 24 26" aria-hidden="true" focusable="false">
      {paint ? (
        <>
          <polygon points={top} fill={mix(paint, '#ffffff', 0.22)} />
          <polygon points={left} fill={paint} />
          <polygon points={right} fill={mix(paint, '#22303c', 0.24)} />
        </>
      ) : (
        <path d="M12 1 22.5 7v12L12 25 1.5 19V7zM1.5 7 12 13 22.5 7M12 13v12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      )}
    </svg>
  )
}

const Links = ({ items }) => (
  <ul className={s.links}>
    {items.map((l, i) => (
      <li key={i}>
        <a href={l.href}>
          <span>{l.name}</span>
          <b dir="auto">{l.text}</b>
        </a>
      </li>
    ))}
  </ul>
)
const Points = ({ items }) => (
  <ul className={s.points}>
    {items.map((t, i) => (
      <li key={i} dir="auto">{t}</li>
    ))}
  </ul>
)

export function Entry({ e, paint, fresh }) {
  return (
    <article className={s.entry} data-fresh={fresh || undefined} style={{ '--bullet': paint }}>
      {(e.title || e.when) && (
        <h3 dir="auto">
          {e.url && e.title ? <a href={e.url}>{e.title}</a> : e.title}
          {e.when && <span className={s.when}>{e.when}</span>}
        </h3>
      )}
      {e.sub && <p className={s.sub} dir="auto">{e.sub}</p>}
      {e.text.map((t, i) => (
        <p key={i} dir="auto">{t}</p>
      ))}
      {e.points.length > 0 && <Points items={e.points} />}
      {e.tags.length > 0 && (
        <ul className={s.tags}>
          {e.tags.map((t, i) => (
            <li key={i} dir="auto">{t}</li>
          ))}
        </ul>
      )}
      {e.rows.length > 0 && (
        <ul className={s.rows}>
          {e.rows.map((r, i) => (
            <li key={i}>
              <span dir="auto">{r.url ? <a href={r.url}>{r.title}</a> : r.title}</span>
              {r.when && <span className={s.when}>{r.when}</span>}
              {r.text && <p dir="auto">{r.text}</p>}
              {r.points?.length > 0 && <Points items={r.points} />}
            </li>
          ))}
        </ul>
      )}
      {e.links.length > 0 && <Links items={e.links} />}
    </article>
  )
}

// The slab drawn flat, seen square on from the front: every region side by side, finished.
export function Flat({ world, name, only, sky, className }) {
  const list = only === undefined ? world.regions : [world.regions[only]]
  const paths = new Map()
  let highest = 3
  list.forEach((r, i) => {
    const front = new Map() // column and height -> nearest cube
    const see = (x, y, z, c) => {
      const k = `${x},${y}`
      const was = front.get(k)
      if (!was || was.z < z) front.set(k, { x, y, z, c })
      highest = Math.max(highest, y)
    }
    r.cells.forEach((c) => see(c.x - r.ox, c.y, c.z - r.oz, c.c))
    r.slots.forEach((q) => q.cells.forEach(([x, y, z, c]) => see(x - r.ox, y, z - r.oz, slotPaint(c, world.paints))))
    if (r.board) for (let x = 1; x < r.board.w - 1; x++) for (let y = 1; y < r.board.h - 1; y++) see(r.board.x - r.ox + x, r.board.y + y, r.board.z + 0.5, '#fbf6e9')
    for (let y = -2; y <= highest; y++)
      for (let x = 0; x < N; x++) {
        const c = front.get(`${x},${y}`)
        if (!c) continue
        // what lies further back is paler
        const paint = mix(c.c, sky, Math.round((1 - c.z / N) * 4) * 0.09)
        let run = 1
        while (x + run < N) {
          const d = front.get(`${x + run},${y}`)
          if (!d || mix(d.c, sky, Math.round((1 - d.z / N) * 4) * 0.09) !== paint) break
          run++
        }
        paths.set(paint, (paths.get(paint) || '') + `M${x + i * N} ${-y}h${run}v1h-${run}z`)
        x += run - 1
      }
  })
  // the name on the signboard, one word to a line
  const board = world.regions[0].board
  const words = name ? name.replace(/-(?=\S)/g, '- ').split(/\s+/).slice(0, 4) : []
  const type = Math.min((board.w - 2.4) / (Math.max(1, ...words.map((w) => w.length)) * 0.8), 3.6 / Math.max(1, words.length), 1.7)
  return (
    <svg className={className} viewBox={`-1 ${-highest - 1} ${list.length * N + 2} ${highest + 5}`} aria-hidden="true" focusable="false" shapeRendering="crispEdges">
      {[...paths].map(([c, d]) => (
        <path key={c} d={d} fill={c} />
      ))}
      {words.map((w, i) => (
        <text key={i} x={board.x + board.w / 2} y={-board.y - board.h / 2 + 1 + (i - (words.length - 1) / 2) * type * 1.05} fontSize={type} textAnchor="middle" dominantBaseline="central">
          {w}
        </text>
      ))}
    </svg>
  )
}
