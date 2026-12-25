// What a brick prints on the leaflet. The live leaflet and the plain page share it.
import { host } from '../../lib/format'
import { inkOn } from './colors'
import s from './brick.module.css'

const Link = ({ href, children, ...rest }) => {
  const out = /^https?:/.test(href)
  return (
    <a href={href} {...(out && { target: '_blank', rel: 'noreferrer' })} {...rest}>
      {children}
    </a>
  )
}

export function Entry({ e, small, dead }) {
  const Head = small ? 'h4' : 'h3'
  return (
    <div className={s.entry}>
      <Head className={s.entryHead}>
        <span dir="auto">{e.title}</span>
        {e.when && <span className={s.when} dir="ltr">{e.when}</span>}
      </Head>
      {e.sub && (
        <p className={s.sub} dir="auto">
          {e.sub}
        </p>
      )}
      {e.text.map((t, i) => (
        <p key={i} dir="auto">
          {t}
        </p>
      ))}
      {e.points.length > 0 && (
        <ul className={s.points}>
          {e.points.map((t, i) => (
            <li key={i} dir="auto">
              {t}
            </li>
          ))}
        </ul>
      )}
      {e.tags.length > 0 && (
        <p className={s.tags} dir="auto">
          {e.tags.join(' · ')}
        </p>
      )}
      {e.links.map((l, i) => (
        <p key={i} className={s.way}>
          {l.label && <span>{l.label}</span>}
          {l.href && !dead ? <Link href={l.href}>{l.text}</Link> : <bdi>{l.text}</bdi>}
        </p>
      ))}
      {e.url && (
        <p className={s.way}>
          {dead ? (
            <bdi>{host(e.url)}</bdi>
          ) : (
            <Link href={e.url} aria-label={`${e.title}: ${host(e.url)}`}>
              {host(e.url)}
            </Link>
          )}
        </p>
      )}
    </div>
  )
}

export function Part({ part, dead }) {
  return (
    <>
      {part.heading && <h3 className={s.entryHead}>{part.heading}</h3>}
      {part.entries.map((e, i) => (
        <Entry key={i} e={e} small={Boolean(part.heading)} dead={dead} />
      ))}
    </>
  )
}

// a stud with the number of the step, in the colour of its brick
export const Stud = ({ n, bg, ink }) => (
  <span className={s.stud} style={{ '--bg': bg, '--on': ink }} aria-hidden="true">
    {n}
  </span>
)

// Skills: one row for each colour band, one chip for each brick.
// Bricks from `shown` on are not in the wall yet: they are there for screen readers only.
export function Bands({ parts, colors, shown = Infinity, fresh = 0 }) {
  const bands = []
  for (const p of parts) {
    const last = bands[bands.length - 1]
    if (last && last[0].band === p.band) last.push(p)
    else bands.push([p])
  }
  return (
    <ol className={s.bands}>
      {bands.map((band) => (
        <li key={band[0].band} className={band[0].number > shown ? s.unseen : undefined}>
          {band[0].group && (
            <h3 className={s.group} dir="auto">
              {band[0].group}
            </h3>
          )}
          <ol className={s.chips}>
            {band.map((p) => (
              <li
                key={p.number}
                data-line={p.number}
                className={`${s.chip} ${p.number > shown ? s.unseen : ''}`}
                data-fresh={p.number === fresh || undefined}
                style={{ '--bg': colors[p.color], '--on': inkOn(colors[p.color]) }}
                dir="auto"
              >
                {p.entries.map((e) => e.title).join(' · ')}
              </li>
            ))}
          </ol>
        </li>
      ))}
    </ol>
  )
}
