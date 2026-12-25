import { clip, contact, edge, EDGE, fossil, hollow, KINDS, PATTERNS, TILE } from './draw'
import s from './rock-strata.module.css'

const cx = (...names) => names.filter(Boolean).join(' ')

export const Name = ({ url, children }) => (url ? <a href={url}>{children}</a> : children)

// The pattern tiles, drawn once and used by every bed, the far cliff's key and the swatches.
export function Patterns({ id }) {
  return (
    <svg className={s.defs} width="0" height="0" aria-hidden="true">
      <defs>
        {Object.entries(PATTERNS).map(([name, strokes]) => (
          <pattern key={name} id={`${id}-${name}`} width={TILE.w} height={TILE.h} patternUnits="userSpaceOnUse">
            {strokes.map((p, i) => (
              <path key={i} className={name === 'basement' ? s.markLight : s.mark} d={p.d} strokeWidth={p.w} />
            ))}
          </pattern>
        ))}
      </defs>
    </svg>
  )
}

export const Fill = ({ id, rock }) => (
  <svg width="100%" height="100%" aria-hidden="true">
    <rect width="100%" height="100%" fill={`url(#${id}-${rock})`} />
  </svg>
)

// The rock of one bed: flat colour with a rough upper edge, and its pattern set a little way behind it.
export function Rock({ id, rock, kind, seed }) {
  const pts = edge(kind, seed)
  return (
    <>
      <div className={cx(s.rock, s[rock])} style={{ clipPath: clip(pts) }} aria-hidden="true">
        <div className={s.grain}>
          <Fill id={id} rock={rock} />
        </div>
      </div>
      <svg className={cx(s.contact, kind !== 'plain' && s.strong)} viewBox={`0 0 100 ${EDGE}`} preserveAspectRatio="none" aria-hidden="true">
        <path d={contact(pts)} />
      </svg>
    </>
  )
}

// The ruled scale: one block to a year, filled and open by turns, with the quarters ticked.
export function Scale({ bed, stretched }) {
  const { span, ticks } = bed
  if (!span) return <div className={cx(s.scale, s.unmeasured)} aria-hidden="true" />
  const at = (y) => (1000 * (span.to - y)) / (span.to - span.from)
  const blocks = []
  let quarters = ''
  for (let y = Math.floor(span.from + 1e-6); y < span.to; y++) {
    const a = Math.max(0, at(y + 1))
    const b = Math.min(1000, at(y))
    if (b - a > 0.5) blocks.push({ y, a, b })
    for (const q of [0.25, 0.5, 0.75]) if (at(y + q) > 0 && at(y + q) < 1000) quarters += `M0 ${at(y + q).toFixed(1)}h${q === 0.5 ? 10 : 6}`
  }
  return (
    <div className={cx(s.scale, stretched && s.loosely)}>
      <svg className={s.ladder} viewBox="0 0 10 1000" preserveAspectRatio="none" aria-hidden="true">
        {blocks.map(({ y, a, b }) => (
          <rect key={y} className={y % 2 ? s.odd : s.even} x="0" y={a.toFixed(1)} width="10" height={(b - a).toFixed(1)} />
        ))}
        <path d={quarters} />
      </svg>
      {ticks.map((t) => (
        <a key={t.year} id={`${bed.id}-${t.year}`} href={`#${bed.id}-${t.year}`} className={cx(s.tick, t.at < 0.09 && s.under)} style={{ top: `${(t.at * 100).toFixed(2)}%` }}>
          {t.year}
        </a>
      ))}
    </div>
  )
}

// The slice of the range chart that runs beside one bed.
export function Ranges({ bars, i, active }) {
  if (!bars.length) return null
  return (
    <div className={s.ranges} aria-hidden="true">
      {bars.map((k) => {
        const first = Math.min(...k.used)
        const last = Math.max(...k.used)
        const here = k.used.includes(i)
        const lit = active === null ? undefined : k.used.includes(active)
        if (!k.used.length)
          return (
            <span key={k.id} className={s.unknown} data-lit={active === null ? undefined : false}>
              {i === 0 && <b>{k.name}</b>}
            </span>
          )
        if (here)
          return (
            <span key={k.id} className={cx(s.bar, i === first && s.top, i === last && s.foot)} data-lit={lit}>
              <b>{k.name}</b>
            </span>
          )
        return <span key={k.id} className={i > first && i < last ? s.through : undefined} data-lit={lit} />
      })}
    </div>
  )
}

export function Glyph({ kind, name }) {
  const f = fossil(kind, name)
  return (
    <>
      <path className={s.bone} d={f.body} />
      <path className={s.fine} d={f.fine} />
      <path className={s.line} d={f.lines} />
    </>
  )
}

export function Fossil({ p, rock, depth }) {
  const kind = p.n % KINDS.length
  const seed = `${p.name}${p.n}`
  return (
    <li className={s.fossil} data-fossil="" data-depth={depth}>
      <svg className={cx(s.glyph, rock && s[rock])} viewBox="-8 -8 136 136" aria-hidden="true">
        <path className={s.hollow} d={hollow(seed)} />
        <g className={s.ahead}>
          <g transform={`rotate(${((p.n * 47) % 50) - 25} 60 60)`}>
            <Glyph kind={kind} name={p.name} />
          </g>
        </g>
      </svg>
      <div className={s.label}>
        <h3>
          <Name url={p.url}>{p.name}</Name>
        </h3>
        {(p.when || p.keywords.length > 0) && (
          <p className={s.range}>
            {p.when && <bdi dir="ltr">{p.when}</bdi>}
            {p.when && p.keywords.length > 0 && ' · '}
            {p.keywords.join(' · ')}
          </p>
        )}
        {p.description && <p>{p.description}</p>}
        <Points items={p.highlights} />
      </div>
    </li>
  )
}

// Projects a bed has no room to draw are named in its text.
export const Others = ({ list, title }) =>
  list.length > 0 && (
    <div className={s.others}>
      <h3>{title}</h3>
      <ul>
        {list.map((p, i) => (
          <li key={i}>
            <b>
              <Name url={p.url}>{p.name}</Name>
            </b>
            {p.when && (
              <span className={s.range}>
                {' '}
                <bdi dir="ltr">{p.when}</bdi>
              </span>
            )}
            {p.description && <p>{p.description}</p>}
          </li>
        ))}
      </ul>
    </div>
  )

export const Points = ({ items }) =>
  items.length > 0 && (
    <ul className={s.points}>
      {items.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ul>
  )

export const Paragraphs = ({ items }) =>
  items.map((t, i) => <p key={i}>{t}</p>)

export { cx }
